import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AudioManager } from './AudioManager';
import { applyCharacterAnimation } from './CharacterAnimations';
import { createCharacterRig, type CharacterRig } from './ChevoCharacter';
import { CoinManager } from './CoinManager';
import { ConstructionScene } from './ConstructionScene';
import { ExtraObstacleManager } from './ExtraObstacleManager';
import { ObstacleManager } from './ObstacleManager';
import { PowerUpManager } from './PowerUpManager';
import { createProceduralTextures, type ProceduralTextureSet } from './ProceduralTextures';
import {
  EL_100_FLIGHT_Y,
  EXTRA_DURATION_SECONDS,
  EXTRA_RECOVER_ANIM_SECONDS,
  GRAVITY,
  INITIAL_BOOST_TIME_ADVANCE_SECONDS,
  INITIAL_BOOST_VISUAL_SECONDS,
  INITIAL_BOOST_WINDOW_SECONDS,
  JUMP_VELOCITY,
  LANE_HOP_DURATION,
  LANE_HOP_HEIGHT,
  LANE_X,
  TRUCK_HEIGHT,
  TRUCK_LENGTH,
  WALL_RECOVERY_WINDOW_SECONDS,
  type SlideState,
  type WallImpactState,
  applyPowerUpPickup,
  buildPowerUpHudState,
  calculateDistanceBonusCoins,
  calculateForwardSpeed,
  calculateRunScore0To100,
  canAttemptWallImpact,
  canTriggerSlide,
  chooseProgressiveCoinLane,
  computeDoubleTruckArcCoins,
  computeLateralHopState,
  computeLogJumpCoinArc,
  computeRampCoinPositions,
  computeRampLeadInCoins,
  computeTruckSideCoins,
  createWallImpactState,
  getCoinHalvesValue,
  getPlayerBounds,
  getStickerInfoForScore,
  halvesToCoins,
  qualifiesForInfinitoSticker,
  qualifiesForSecret67Sticker,
  resolveWallImpact,
  roundUpCoinsFromHalves,
  shouldSpawnEl100AerialCoins,
  startSlide,
  tickPowerUpSlots,
  tickSlideState,
  tickWallImpactState,
} from './rules';
import { ScenarioManager } from './ScenarioManager';
import type {
  ActivePowerUpSlot,
  ActivePowerUpState,
  AnimationState,
  GameState,
  LaneIndex,
  PowerUpType,
  QualityMode,
  RunStats,
  ScenarioId,
  SkinId,
} from './types';

export interface InitialBoostHudState {
  windowRemaining: number;
  used: boolean;
  boostActive: boolean;
}

export interface EngineCallbacks {
  onHudTick: (
    distance: number,
    runCoins: number,
    powerUps: ActivePowerUpState,
    boostInfo?: InitialBoostHudState,
  ) => void;
  onGameOver: (stats: RunStats) => void;
  onStateChange: (state: GameState) => void;
  onTouchChevo?: () => void;
  onBuildingSelected?: (buildingId: string | null) => void;
}

const START_TRANSITION_DURATION = 2.6;
const LOSS_TRANSITION_DURATION = 2.8;

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio: AudioManager;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private isSoftwareGl: boolean;
  private qualityMode: QualityMode = 'high';

  private textures: ProceduralTextureSet;
  private characterRig: CharacterRig;
  private scenario: ScenarioManager;
  private constructionScene: ConstructionScene;
  private obstacles: ObstacleManager;
  private extraObstacles: ExtraObstacleManager;
  private coins: CoinManager;
  private powerUps: PowerUpManager;

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private elapsed = 0;

  // Game State
  private gameState: GameState = 'title';
  private activeScenario: ScenarioId = 'ruta_uane';
  private unlockedScenarios: ScenarioId[] = ['ruta_uane'];
  private bestDistance = 0;
  private distance = 0;
  private elapsedRunSeconds = 0;
  private runCoinHalves = 0;
  private itemsCollected = 0;
  private powerUpsUsed = 0;
  private powerBanksUsed = 0;
  private examsCollected = 0;
  private el100Collected = 0;
  private obstaclesDodged = 0;
  private stumbles = 0;
  private coinPatternCounter = 0;
  private aerialCoinSpawnDist = 0;
  private el100CoinLane: LaneIndex = 1;
  private el100CoinBurstInLane = 0;

  // Transition & Choreography Timers
  private transitionTimer = 0;
  private pendingRunStats: RunStats | null = null;
  private buildingStages: Record<string, number> = {};
  private skipBuildAnimations = false;

  // Showcase Stages (Collection Gallery, Shop Treasury, Vestidor Studio)
  private showcaseGroup = new THREE.Group();
  private collectionBackdrop = new THREE.Group();
  private shopBackdrop = new THREE.Group();
  private vestidorBackdrop = new THREE.Group();
  private showcaseGeos: THREE.BufferGeometry[] = [];
  private showcaseMats: THREE.Material[] = [];

  // Vestidor Turntable & Shop Reward Celebration
  private vestidorAngle = 0.08;
  private vestidorDragging = false;
  private vestidorLastX = 0;
  private vestidorCelebrateTimer = 0;
  private shopCelebrateTimer = 0;

  // Raycaster for 3D Building / Chevo Selection
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private badgeWorldScratch = new THREE.Vector3();
  private badgeRightScratch = new THREE.Vector3();
  private badgeUpScratch = new THREE.Vector3();
  private pointerDownX = 0;
  private pointerDownY = 0;

  // Player Physics & Input Buffering
  private currentLane: LaneIndex = 1;
  private playerX = 0;
  private playerY = 0;
  private velocityY = 0;
  private isGrounded = true;
  private currentSupportY = 0;
  private slideState: SlideState = { slideTimer: 0, cooldownTimer: 0 };
  private slideBlend = 0;
  private jumpBufferTimer = 0;
  private slideBufferTimer = 0;
  private coyoteTimer = 0;
  private runCycleDistance = 0;
  private laneBias = 0;
  private lateralGallopEnabled = true;
  private gallopBlend = 0;
  private laneHopActive = false;
  private laneHopTimer = 0;
  private laneHopFromX = 0;
  private laneHopDir: -1 | 0 | 1 = 0;
  private squashX = 1;
  private squashY = 1;

  // Juice, Hitstop, Stumble, Initial Boost & Stacked PowerUps
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private crashTimer = 0;
  private celebrateTimer = 0;
  private stumbleTimer = 0;
  private landingGraceTimer = 0;
  private activePowerUps: ActivePowerUpSlot[] = [];
  private wasEl100Active = false;
  private extraRemaining = 0;
  private extraVisualIntensity = 0;
  private recoverGlassesTimer = 0;
  private initialBoostWindowRemaining = INITIAL_BOOST_WINDOW_SECONDS;
  private initialBoostUsed = false;
  private initialBoostVisualTimer = 0;
  private initialBoostSpeedOffset = 0;
  private shieldBreaks = 0;
  private wallImpactState: WallImpactState = createWallImpactState();
  private activeCoinLane: LaneIndex = 1;
  private currentRunId = '';
  private hudSyncAccum = 0;
  private goldTrailAccum = 0;

  // Touch Gesture Tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  // Camera Scratch Vectors (Zero-GC)
  private camLookTarget = new THREE.Vector3(0, 1.02, -10.5);

  constructor(
    container: HTMLElement,
    initialSkin: SkinId,
    initialScenario: ScenarioId,
    unlockedScenarios: ScenarioId[],
    bestDistance: number,
    qualityMode: QualityMode,
    audio: AudioManager,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.activeScenario = initialScenario;
    this.unlockedScenarios = [...unlockedScenarios];
    this.bestDistance = bestDistance;
    this.qualityMode = qualityMode;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(container.clientWidth || 390, container.clientHeight || 844);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || 390;
    const height = container.clientHeight || 844;
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 150);
    this.camera.position.set(0, 1.55, 4.6);
    this.camera.lookAt(0, 0.78, 0);

    const hemi = new THREE.HemisphereLight(0xfff7ed, 0x475569, 0.92);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff4de, 1.45);
    this.keyLight.position.set(4.5, 9.5, 6.0);
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 35;
    this.keyLight.shadow.camera.left = -8;
    this.keyLight.shadow.camera.right = 8;
    this.keyLight.shadow.camera.top = 12;
    this.keyLight.shadow.camera.bottom = -8;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-4, 5, -10);
    this.scene.add(rimLight);

    this.applyQualitySettings();

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAnisotropy);
    this.scenario = new ScenarioManager(this.textures, initialScenario);
    this.applyScenarioAtmosphere(initialScenario);

    this.characterRig = createCharacterRig(this.textures, initialSkin);
    this.characterRig.setTurntableVisible(false);
    this.characterRig.contactShadow.visible = false;

    this.constructionScene = new ConstructionScene(this.textures);
    this.positionConstructionForTitle();

    this.obstacles = new ObstacleManager(this.textures);
    this.extraObstacles = new ExtraObstacleManager();
    this.coins = new CoinManager(this.textures.contactShadow);
    this.powerUps = new PowerUpManager(this.textures);

    this.initShowcaseBackdrops();

    this.scene.add(
      this.scenario.group,
      this.constructionScene.group,
      this.showcaseGroup,
      this.characterRig.root,
      this.obstacles.group,
      this.extraObstacles.group,
      this.coins.group,
      this.powerUps.group,
    );

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private initShowcaseBackdrops(): void {
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.showcaseGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      this.showcaseMats.push(m);
      return m;
    };

    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.72 }),
    );
    const darkMarbleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.2 }),
    );
    const creamPedestalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65, metalness: 0.08 }),
    );
    const amberGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      }),
    );
    const skyGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        roughness: 0.12,
        metalness: 0.35,
        transparent: true,
        opacity: 0.55,
      }),
    );
    const frameSlateMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.55 }),
    );

    // 1. Museum / Gallery Hall for ChevoColección
    const galleryFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.8, 5.1, 0.22, 32)), darkMarbleMat);
    galleryFloor.position.set(0, -0.14, 0);
    const galleryRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.6, 0.06, 12, 48)), goldMat);
    galleryRing.rotation.x = Math.PI / 2;
    galleryRing.position.set(0, 0.01, -0.3);
    const archBack = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.35, 0.1, 12, 40, Math.PI)), goldMat);
    archBack.position.set(0, 0.2, -2.4);
    this.collectionBackdrop.add(galleryFloor, galleryRing, archBack);

    for (const px of [-1.85, 1.85]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 1.05, 16)), creamPedestalMat);
      col.position.set(px, 0.52, -1.35);
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.12, 0.95)), goldMat);
      cap.position.set(px, 1.08, -1.35);
      const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.62, 0.08)), amberGlowMat);
      plaque.position.set(px, 1.52, -1.35);
      plaque.rotation.y = px < 0 ? 0.35 : -0.35;
      this.collectionBackdrop.add(col, cap, plaque);
    }
    this.collectionBackdrop.visible = false;

    // 2. Treasury Showcase for Chevoboleta / Tienda
    const shopFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.8, 5.1, 0.22, 32)), darkMarbleMat);
    shopFloor.position.set(0, -0.14, 0);
    const shopRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.7, 0.07, 12, 42)), amberGlowMat);
    shopRing.rotation.x = Math.PI / 2;
    shopRing.position.set(0, 0.01, 0);
    this.shopBackdrop.add(shopFloor, shopRing);

    const coinGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16));
    for (const [sx, sz, stacks] of [
      [-1.55, -0.85, 5],
      [-1.15, -1.15, 3],
      [1.45, -0.9, 6],
      [1.82, -0.55, 4],
    ] as const) {
      for (let c = 0; c < stacks; c++) {
        const coin = new THREE.Mesh(coinGeo, goldMat);
        coin.position.set(sx, 0.05 + c * 0.1, sz);
        this.shopBackdrop.add(coin);
      }
    }
    const chestBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.55, 0.68)), frameSlateMat);
    chestBase.position.set(1.55, 0.28, -1.45);
    chestBase.rotation.y = -0.35;
    const chestTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.14, 0.72)), goldMat);
    chestTrim.position.set(1.55, 0.58, -1.45);
    chestTrim.rotation.y = -0.35;
    this.shopBackdrop.add(chestBase, chestTrim);
    this.shopBackdrop.visible = false;

    // 3. Dressing-Room Studio for Vestidor 3D
    const vestFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.8, 5.1, 0.22, 32)), darkMarbleMat);
    vestFloor.position.set(0, -0.14, 0);
    const mirrorOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 3.1, 0.14)), frameSlateMat);
    mirrorOuter.position.set(0, 1.55, -2.25);
    const mirrorTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 2.9, 0.16)), goldMat);
    mirrorTrim.position.set(0, 1.55, -2.24);
    const mirrorGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 2.72, 0.18)), skyGlassMat);
    mirrorGlass.position.set(0, 1.55, -2.22);
    this.vestidorBackdrop.add(vestFloor, mirrorOuter, mirrorTrim, mirrorGlass);
    for (const bx of [-1.75, 1.75]) {
      const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 1.85, 12)), frameSlateMat);
      bollard.position.set(bx, 0.92, -1.55);
      const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), amberGlowMat);
      lamp.position.set(bx, 1.92, -1.55);
      this.vestidorBackdrop.add(bollard, lamp);
    }
    this.vestidorBackdrop.visible = false;

    this.showcaseGroup.add(this.collectionBackdrop, this.shopBackdrop, this.vestidorBackdrop);
    this.showcaseGroup.visible = false;
  }

  private setShowcaseMode(mode: 'none' | 'collection' | 'shop' | 'vestidor'): void {
    this.showcaseGroup.visible = mode !== 'none';
    this.collectionBackdrop.visible = mode === 'collection';
    this.shopBackdrop.visible = mode === 'shop';
    this.vestidorBackdrop.visible = mode === 'vestidor';
  }

  private applyQualitySettings(): void {
    const high = this.qualityMode === 'high' && !this.isSoftwareGl;
    this.renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio, 2) : 1);
    this.renderer.shadowMap.enabled = high;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.keyLight.castShadow = high;
  }

  setQualityMode(mode: QualityMode): void {
    if (this.qualityMode === mode) return;
    this.qualityMode = mode;
    this.applyQualitySettings();
    this.handleResize();
  }

  private applyScenarioAtmosphere(scenarioId: ScenarioId): void {
    const horizonHex = this.scenario.getScenarioHorizonHex(scenarioId);
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.FogExp2(
      horizonHex,
      scenarioId === 'zona_academica' ? 0.011 : 0.0085,
    );
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.handleWindowBlur);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  };

  private handleWindowBlur = (): void => {
    this.touchActive = false;
    this.vestidorDragging = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.gameState === 'playing') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.moveLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.moveLane(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        this.triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (e.repeat) return;
        this.triggerSlide();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        this.pauseGame();
      }
    } else if (this.gameState === 'paused') {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        this.resumeGame();
      }
    } else if (this.gameState === 'vestidor') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.rotateVestidor(-0.4);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.rotateVestidor(0.4);
      }
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (e.touches.length === 0) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.pointerDownX = this.touchStartX;
    this.pointerDownY = this.touchStartY;
    this.touchActive = true;
    if (this.gameState === 'vestidor') {
      this.vestidorDragging = true;
      this.vestidorLastX = e.touches[0].clientX;
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (e.touches.length === 0) return;
    if (this.gameState === 'vestidor' && this.vestidorDragging) {
      e.preventDefault();
      const x = e.touches[0].clientX;
      this.vestidorAngle += (x - this.vestidorLastX) * 0.012;
      this.vestidorLastX = x;
      return;
    }
    if (!this.touchActive || this.gameState !== 'playing') return;
    e.preventDefault();
    const dx = e.touches[0].clientX - this.touchStartX;
    const dy = e.touches[0].clientY - this.touchStartY;
    const threshold = 26;
    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.moveLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.triggerJump();
      } else {
        this.triggerSlide();
      }
      this.touchActive = false;
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    this.touchActive = false;
    this.vestidorDragging = false;
    if (e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      const dist = Math.hypot(t.clientX - this.pointerDownX, t.clientY - this.pointerDownY);
      if (dist < 18) {
        if (this.gameState === 'construir') {
          this.tryPickBuildingAtClientPos(t.clientX, t.clientY);
        } else if (this.gameState === 'title') {
          this.tryPickChevoAtClientPos(t.clientX, t.clientY);
        }
      }
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.touchActive = true;
    if (this.gameState === 'vestidor') {
      this.vestidorDragging = true;
      this.vestidorLastX = e.clientX;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (this.gameState === 'vestidor' && this.vestidorDragging) {
      this.vestidorAngle += (e.clientX - this.vestidorLastX) * 0.012;
      this.vestidorLastX = e.clientX;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.vestidorDragging = false;
    if (this.gameState === 'construir') {
      const dist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      if (dist < 16) {
        this.tryPickBuildingAtClientPos(e.clientX, e.clientY);
      }
      this.touchActive = false;
      return;
    }
    if (this.gameState === 'title') {
      const dist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      this.touchActive = false;
      if (dist < 16) {
        this.tryPickChevoAtClientPos(e.clientX, e.clientY);
      }
      return;
    }
    if (!this.touchActive || this.gameState !== 'playing') {
      this.touchActive = false;
      return;
    }
    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    this.touchActive = false;
    const threshold = 28;
    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.moveLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.triggerJump();
      } else {
        this.triggerSlide();
      }
    }
  };

  private tryPickChevoAtClientPos(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.characterRig.bodyPivot, true);
    if (hits.length > 0) {
      this.audio.playClick();
      if (this.callbacks.onTouchChevo) {
        this.callbacks.onTouchChevo();
      } else {
        this.enterVestidor();
      }
    }
  }

  private tryPickBuildingAtClientPos(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.constructionScene.hitProxies, false);
    if (hits.length > 0) {
      const buildingId = hits[0].object.userData?.buildingId as string | undefined;
      if (buildingId) {
        this.constructionScene.setSelectedBuilding(buildingId);
        this.audio.playClick();
        this.callbacks.onBuildingSelected?.(buildingId);
        return;
      }
    }
    this.constructionScene.setSelectedBuilding(null);
    this.callbacks.onBuildingSelected?.(null);
  }

  moveLane(delta: -1 | 1): void {
    if (this.gameState !== 'playing') return;
    const isFlying = this.activePowerUps.some((s) => s.type === 'el100');
    const next = Math.max(0, Math.min(2, this.currentLane + delta)) as LaneIndex;
    if (next !== this.currentLane) {
      this.currentLane = next;
      this.laneHopActive = true;
      this.laneHopTimer = 0;
      this.laneHopFromX = this.playerX;
      this.laneHopDir = delta;
      this.audio.playLaneSwitch();
      if (this.isGrounded && !isFlying && this.slideState.slideTimer <= 0) {
        this.squashX = 0.9;
        this.squashY = 1.12;
      }
      return;
    }

    // Attempted push into outer track wall from lane 0 (-1) or lane 2 (+1)
    if (canAttemptWallImpact(this.currentLane, delta, true, isFlying)) {
      const res = resolveWallImpact(this.wallImpactState, this.currentLane, delta);
      this.wallImpactState = res.nextState;
      if (res.outcome === 'rebound') {
        const reboundDir = (delta === -1 ? 1 : -1) as -1 | 1;
        this.currentLane = res.reboundLane;
        this.laneHopActive = true;
        this.laneHopTimer = 0;
        this.laneHopFromX = this.playerX;
        this.laneHopDir = reboundDir;
        this.stumbles += 1;
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.52);
        this.squashX = 1.24;
        this.squashY = 0.78;
        this.coins.emitBurst(
          delta === -1 ? -3.25 : 3.25,
          Math.max(0.9, this.playerY + 0.95),
          0,
          18,
          0xf97316,
        );
        this.audio.playStumble();
        document.body.dataset.wallRecovery = 'true';
        document.body.dataset.wallRecoveryRemaining = this.wallImpactState.recoveryTimer.toFixed(1);
        this.callbacks.onHudTick(
          this.distance,
          halvesToCoins(this.runCoinHalves),
          {
            ...buildPowerUpHudState(this.activePowerUps, this.extraRemaining),
            wallRecoveryRemaining: this.wallImpactState.recoveryTimer,
            wallRecoveryDuration: WALL_RECOVERY_WINDOW_SECONDS,
          },
          {
            windowRemaining: this.initialBoostWindowRemaining,
            used: this.initialBoostUsed,
            boostActive: this.initialBoostVisualTimer > 0,
          },
        );
      } else if (res.outcome === 'gameover') {
        this.handleCrash(0);
      }
    }
  }

  hitWallForTest(side: -1 | 1): void {
    if (this.gameState !== 'playing') return;
    this.moveLane(side);
  }

  triggerJump(): void {
    if (this.gameState !== 'playing') return;
    this.jumpBufferTimer = 0.13;
  }

  triggerSlide(): void {
    if (this.gameState !== 'playing') return;
    if (canTriggerSlide(this.slideState)) {
      this.slideBufferTimer = 0.12;
    }
  }

  grantPowerUpForTest(type: PowerUpType): void {
    if (this.gameState !== 'playing') return;
    this.onPowerUpPickup(type, this.playerX, this.playerY);
  }

  fastForwardPowerUpForTest(type: PowerUpType, targetRemainingSec: number): void {
    this.activePowerUps = this.activePowerUps.map((slot) =>
      slot.type === type ? { ...slot, remaining: Math.max(0.05, targetRemainingSec) } : slot,
    );
  }

  spawnExtraForTest(immediate = false): void {
    if (this.gameState !== 'playing') return;
    if (immediate) {
      this.activateExtraEffect();
    } else {
      this.extraObstacles.triggerForTest(-22);
    }
  }

  fastForwardExtraForTest(targetRemainingSec: number): void {
    if (this.extraRemaining > 0) {
      this.extraRemaining = Math.max(0.05, targetRemainingSec);
    }
  }

  activateInitialBoost(): boolean {
    if (this.gameState !== 'playing' || this.initialBoostUsed || this.initialBoostWindowRemaining <= 0) {
      return false;
    }
    this.initialBoostUsed = true;
    this.initialBoostWindowRemaining = 0;
    this.initialBoostVisualTimer = INITIAL_BOOST_VISUAL_SECONDS;
    this.initialBoostSpeedOffset = Math.max(this.initialBoostSpeedOffset, 10);
    this.celebrateTimer = 0.65;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.32);
    this.coins.emitBurst(this.playerX, this.playerY + 0.85, 0, 22, 0xfacc15);
    this.audio.playInitialBoost();
    document.body.dataset.initialBoost = 'true';
    this.callbacks.onHudTick(
      this.distance,
      halvesToCoins(this.runCoinHalves),
      buildPowerUpHudState(this.activePowerUps, this.extraRemaining),
      {
        windowRemaining: 0,
        used: true,
        boostActive: true,
      },
    );
    return true;
  }

  setSkin(skinId: SkinId, celebratePreview = false): void {
    this.characterRig.setActiveLook(skinId);
    if (celebratePreview) {
      this.vestidorCelebrateTimer = 0.85;
    }
  }

  private positionConstructionForTitle(): void {
    this.constructionScene.group.position.set(2.35, 0.03, -6.8);
    this.constructionScene.group.rotation.y = -0.24;
    this.constructionScene.group.scale.setScalar(0.88);
    this.constructionScene.loadZone(this.activeScenario, this.buildingStages, null, true);
  }

  setScenario(scenarioId: ScenarioId): void {
    this.activeScenario = scenarioId;
    this.scenario.setScenario(scenarioId);
    this.applyScenarioAtmosphere(scenarioId);
    if (this.gameState === 'title') {
      this.constructionScene.loadZone(scenarioId, this.buildingStages, null, true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  setTitlePreviewMap(scenarioId: ScenarioId): void {
    this.scenario.setScenario(scenarioId);
    this.applyScenarioAtmosphere(scenarioId);
    if (this.gameState === 'title') {
      this.constructionScene.loadZone(scenarioId, this.buildingStages, null, true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  setLateralGallopEnabled(enabled: boolean): void {
    this.lateralGallopEnabled = Boolean(enabled);
    document.body.dataset.lateralGallop = String(this.lateralGallopEnabled);
    if (!this.lateralGallopEnabled) {
      this.gallopBlend = 0;
    }
  }

  setBuildingStages(stages: Record<string, number>): void {
    this.buildingStages = { ...stages };
    if (this.gameState === 'title') {
      this.constructionScene.loadZone(this.activeScenario, this.buildingStages, null, true);
    }
  }

  setSkipBuildAnimations(skip: boolean): void {
    this.skipBuildAnimations = skip;
  }

  setProgressData(bestDistance: number, unlockedScenarios: ScenarioId[]): void {
    this.bestDistance = bestDistance;
    this.unlockedScenarios = [...unlockedScenarios];
  }

  rotateVestidor(deltaRad: number): void {
    this.vestidorAngle += deltaRad;
  }

  enterVestidor(): void {
    this.gameState = 'vestidor';
    document.body.dataset.state = 'vestidor';
    this.constructionScene.group.visible = false;
    this.constructionScene.group.position.set(0, 0, 0);
    this.constructionScene.group.rotation.y = 0;
    this.constructionScene.group.scale.setScalar(1);
    this.setRunnerSceneVisibility(false);
    this.setShowcaseMode('vestidor');
    this.scene.background = new THREE.Color(0x162238);
    this.scene.fog = new THREE.FogExp2(0x162238, 0.014);
    this.vestidorAngle = 0.25;
    this.vestidorCelebrateTimer = 0;
    this.characterRig.root.visible = true;
    this.characterRig.contactShadow.visible = true;
    this.characterRig.setTurntableVisible(true);
    this.characterRig.setStumbleFlash(false);
    this.characterRig.root.position.set(0, 0, 0);
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('vestidor');
    this.stepSimulation(0.016, 0.016);
    this.renderer.render(this.scene, this.camera);
  }

  enterCollection(): void {
    this.gameState = 'collection';
    document.body.dataset.state = 'collection';
    this.constructionScene.group.visible = false;
    this.setRunnerSceneVisibility(false);
    this.setShowcaseMode('collection');
    this.scene.background = new THREE.Color(0x1b182e);
    this.scene.fog = new THREE.FogExp2(0x1b182e, 0.014);
    this.vestidorAngle = 0.34;
    this.characterRig.root.visible = true;
    this.characterRig.contactShadow.visible = true;
    this.characterRig.setTurntableVisible(true);
    this.characterRig.setStumbleFlash(false);
    this.characterRig.root.position.set(0, 0, 0);
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('collection');
    this.stepSimulation(0.016, 0.016);
    this.renderer.render(this.scene, this.camera);
  }

  enterShop(): void {
    this.gameState = 'shop';
    document.body.dataset.state = 'shop';
    this.constructionScene.group.visible = false;
    this.setRunnerSceneVisibility(false);
    this.coins.reset();
    this.coins.group.visible = true;
    this.setShowcaseMode('shop');
    this.scene.background = new THREE.Color(0x132033);
    this.scene.fog = new THREE.FogExp2(0x132033, 0.014);
    this.vestidorAngle = 0.22;
    this.shopCelebrateTimer = 0;
    this.characterRig.root.visible = true;
    this.characterRig.contactShadow.visible = true;
    this.characterRig.setTurntableVisible(true);
    this.characterRig.setStumbleFlash(false);
    this.characterRig.root.position.set(0, 0, 0);
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('shop');
    this.stepSimulation(0.016, 0.016);
    this.renderer.render(this.scene, this.camera);
  }

  triggerShopCelebrate(): void {
    if (this.gameState !== 'shop') return;
    this.shopCelebrateTimer = 1.75;
    this.coins.emitBurst(0, 1.35, 0.25, 28, 0xfacc15);
    this.audio.playCoin(true);
  }

  enterSettings(): void {
    this.gameState = 'settings';
    document.body.dataset.state = 'settings';
    this.constructionScene.group.visible = false;
    this.setRunnerSceneVisibility(false);
    this.setShowcaseMode('none');
    this.characterRig.root.visible = false;
    this.scene.background = new THREE.Color(0x0f172a);
    this.scene.fog = new THREE.FogExp2(0x0f172a, 0.012);
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('settings');
    this.renderer.render(this.scene, this.camera);
  }

  enterConstruir(
    zoneId: ScenarioId,
    buildingStages: Record<string, number>,
    selectedBuildingId: string | null,
    _animateFromTitle = false,
  ): void {
    this.buildingStages = { ...buildingStages };
    this.gameState = 'construir';
    document.body.dataset.state = 'construir';
    this.setShowcaseMode('none');
    this.setRunnerSceneVisibility(false);
    this.constructionScene.group.visible = true;
    this.constructionScene.loadZone(zoneId, buildingStages, selectedBuildingId);
    this.applyScenarioAtmosphere(zoneId);
    this.constructionScene.group.position.set(0, 0, 0);
    this.constructionScene.group.rotation.y = 0;
    this.constructionScene.group.scale.setScalar(1);
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.82;
    const hasSelection = this.constructionScene.hasSelectedBuilding();
    const focus = this.constructionScene.getSelectedBuildingWorldFocus();
    this.camera.position.set(
      hasSelection ? focus.x * 0.92 : 0,
      isPortrait ? (hasSelection ? 3.8 : 6.0) : 4.2,
      isPortrait ? (hasSelection ? 11.8 : 19.2) : 8.8,
    );
    this.camera.fov = isPortrait ? 68 : 52;
    this.camera.updateProjectionMatrix();
    this.camLookTarget.set(
      hasSelection ? focus.x * 0.78 : 0,
      isPortrait ? (hasSelection ? 0.25 : 0.4) : 0.52,
      hasSelection ? focus.z : -1.0,
    );
    this.camera.lookAt(this.camLookTarget);
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('construir');
    this.renderer.render(this.scene, this.camera);
  }

  selectBuildingInConstruir(buildingId: string | null): void {
    this.constructionScene.setSelectedBuilding(buildingId);
    this.stepSimulation(0.016, 0.016);
    this.renderer.render(this.scene, this.camera);
  }

  triggerBuildingUpgradeAnim(
    zoneId: ScenarioId,
    buildingId: string,
    newStage: number,
    buildingStages: Record<string, number>,
    durationSec: number,
    zoneCompleted: boolean,
  ): void {
    this.constructionScene.loadZone(zoneId, buildingStages, buildingId);
    this.constructionScene.triggerBuildAnimation(buildingId, newStage, durationSec, zoneCompleted);
  }

  skipBuildingAnim(): void {
    this.constructionScene.finishAllAnimationsImmediate();
  }

  private setRunnerSceneVisibility(visible: boolean): void {
    this.scenario.group.visible = visible;
    this.characterRig.root.visible = visible;
    this.obstacles.group.visible = visible;
    this.extraObstacles.group.visible = visible;
    this.coins.group.visible = visible;
    this.powerUps.group.visible = visible;
  }

  startNewRun(skipTransition = false): void {
    this.distance = 0;
    this.elapsedRunSeconds = 0;
    this.runCoinHalves = 0;
    this.itemsCollected = 0;
    this.powerUpsUsed = 0;
    this.powerBanksUsed = 0;
    this.examsCollected = 0;
    this.el100Collected = 0;
    this.obstaclesDodged = 0;
    this.stumbles = 0;
    this.coinPatternCounter = 0;
    this.aerialCoinSpawnDist = 0;
    this.el100CoinLane = 1;
    this.el100CoinBurstInLane = 0;
    this.currentLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.currentSupportY = 0;
    this.slideState = { slideTimer: 0, cooldownTimer: 0 };
    this.slideBlend = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.coyoteTimer = 0;
    this.runCycleDistance = 0;
    this.laneBias = 0;
    this.gallopBlend = 0;
    this.laneHopActive = false;
    this.laneHopTimer = 0;
    this.laneHopFromX = 0;
    this.laneHopDir = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.crashTimer = 0;
    this.celebrateTimer = 0;
    this.stumbleTimer = 0;
    this.landingGraceTimer = 0;
    this.activePowerUps = [];
    this.wasEl100Active = false;
    this.extraRemaining = 0;
    this.extraVisualIntensity = 0;
    this.recoverGlassesTimer = 0;
    this.initialBoostWindowRemaining = INITIAL_BOOST_WINDOW_SECONDS;
    this.initialBoostUsed = false;
    this.initialBoostVisualTimer = 0;
    this.initialBoostSpeedOffset = 0;
    this.shieldBreaks = 0;
    this.wallImpactState = createWallImpactState();
    this.activeCoinLane = 1;
    this.currentRunId = `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const hostEl = this.container.parentElement ?? document.documentElement;
    hostEl.style.setProperty('--extra-intensity', '0');
    document.body.dataset.anim = 'run';
    document.body.dataset.lane = '1';
    document.body.dataset.laneBias = '0.00';
    document.body.dataset.lateralGallop = String(this.lateralGallopEnabled);
    document.body.dataset.gallopActive = 'false';
    document.body.dataset.gallopSide = 'center';
    document.body.dataset.gallopWeight = '0.00';
    document.body.dataset.gallopLeadFoot = 'none';
    document.body.dataset.gallopHopY = '0.000';
    document.body.dataset.lateralHop = 'false';
    document.body.dataset.lateralHopProgress = '0.00';
    document.body.dataset.lateralHopY = '0.000';
    document.body.dataset.playerX = '0.000';
    document.body.dataset.sliding = 'false';
    document.body.dataset.el100 = 'false';
    document.body.dataset.magnet = 'false';
    document.body.dataset.shield = 'false';
    document.body.dataset.initialBoost = 'false';
    document.body.dataset.shieldBreaks = '0';
    document.body.dataset.wallRecovery = 'false';
    document.body.dataset.wallRecoveryRemaining = '0.0';
    document.body.dataset.extra = 'false';
    document.body.dataset.glasses = 'true';
    document.body.dataset.runCoins = '0';
    document.body.dataset.aerialCoins = '0';
    document.body.dataset.aerialCoinLanes = '';
    document.body.dataset.el100CoinLane = '1';
    document.body.dataset.logsActive = '0';
    document.body.dataset.rampsActive = '0';
    this.hudSyncAccum = 0;
    this.transitionTimer = 0;
    this.pendingRunStats = null;

    this.setShowcaseMode('none');
    this.constructionScene.group.visible = false;
    this.constructionScene.group.position.set(0, 0, 0);
    this.constructionScene.group.rotation.y = 0;
    this.constructionScene.group.scale.setScalar(1);
    this.setRunnerSceneVisibility(true);
    this.characterRig.contactShadow.visible = true;
    this.characterRig.setTurntableVisible(false);
    this.characterRig.setGlassesVisible(true);
    this.characterRig.setStumbleFlash(false);
    this.characterRig.setDizzyActive(false, 0);
    this.scenario.setScenario(this.activeScenario);
    this.scenario.setFlightAtmosphere(false);
    this.applyScenarioAtmosphere(this.activeScenario);
    this.scenario.reset();
    this.obstacles.reset();
    this.extraObstacles.reset();
    this.coins.reset();
    this.powerUps.reset();
    this.characterRig.root.position.set(0, 0, 0);
    this.characterRig.setPowerBankActive(false, 0);
    this.characterRig.setMagnetActive(false, 0);
    this.characterRig.setExamenActive(false, 0);
    this.characterRig.setEl100Active(false, 0);
    this.camera.rotation.z = 0;

    if (skipTransition) {
      this.characterRig.root.rotation.y = Math.PI;
      this.gameState = 'playing';
      document.body.dataset.state = 'playing';
      this.audio.setTrack('gameplay');
      this.callbacks.onStateChange('playing');
      this.callbacks.onHudTick(
        0,
        0,
        {
          ...buildPowerUpHudState(this.activePowerUps, 0),
          wallRecoveryRemaining: 0,
          wallRecoveryDuration: WALL_RECOVERY_WINDOW_SECONDS,
        },
        {
          windowRemaining: INITIAL_BOOST_WINDOW_SECONDS,
          used: false,
          boostActive: false,
        },
      );
    } else {
      this.characterRig.root.rotation.y = 0.08;
      this.gameState = 'starting';
      document.body.dataset.state = 'starting';
      this.audio.setTrack('gameplay');
      this.callbacks.onStateChange('starting');
    }
  }

  returnToTitle(): void {
    this.gameState = 'title';
    document.body.dataset.state = 'title';
    this.distance = 0;
    this.elapsedRunSeconds = 0;
    this.runCoinHalves = 0;
    this.currentLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.activePowerUps = [];
    this.wasEl100Active = false;
    this.extraRemaining = 0;
    this.extraVisualIntensity = 0;
    this.recoverGlassesTimer = 0;
    this.initialBoostWindowRemaining = INITIAL_BOOST_WINDOW_SECONDS;
    this.initialBoostUsed = false;
    this.initialBoostVisualTimer = 0;
    this.initialBoostSpeedOffset = 0;
    this.el100CoinLane = 1;
    this.el100CoinBurstInLane = 0;
    this.shieldBreaks = 0;
    this.wallImpactState = createWallImpactState();
    this.activeCoinLane = 1;
    this.slideState = { slideTimer: 0, cooldownTimer: 0 };
    this.slideBlend = 0;
    this.laneBias = 0;
    this.vestidorAngle = 0.06;
    const hostEl = this.container.parentElement ?? document.documentElement;
    hostEl.style.setProperty('--extra-intensity', '0');
    document.body.dataset.anim = 'idle';
    document.body.dataset.lane = '1';
    document.body.dataset.laneBias = '0.00';
    document.body.dataset.sliding = 'false';
    document.body.dataset.el100 = 'false';
    document.body.dataset.magnet = 'false';
    document.body.dataset.shield = 'false';
    document.body.dataset.initialBoost = 'false';
    document.body.dataset.shieldBreaks = '0';
    document.body.dataset.wallRecovery = 'false';
    document.body.dataset.wallRecoveryRemaining = '0.0';
    document.body.dataset.extra = 'false';
    document.body.dataset.glasses = 'true';
    document.body.dataset.runCoins = '0';
    document.body.dataset.aerialCoins = '0';
    document.body.dataset.aerialCoinLanes = '';
    document.body.dataset.el100CoinLane = '1';
    document.body.dataset.logsActive = '0';
    document.body.dataset.rampsActive = '0';
    this.crashTimer = 0;
    this.celebrateTimer = 0;
    this.stumbleTimer = 0;
    this.landingGraceTimer = 0;
    this.transitionTimer = 0;
    this.shopCelebrateTimer = 0;
    this.pendingRunStats = null;
    this.setShowcaseMode('none');
    this.setRunnerSceneVisibility(true);
    this.characterRig.contactShadow.visible = false;
    this.characterRig.setTurntableVisible(false);
    this.positionConstructionForTitle();
    this.characterRig.setGlassesVisible(true);
    this.characterRig.setStumbleFlash(false);
    this.characterRig.setDizzyActive(false, 0);
    this.scenario.setScenario(this.activeScenario);
    this.scenario.setFlightAtmosphere(false);
    this.applyScenarioAtmosphere(this.activeScenario);
    this.obstacles.reset();
    this.extraObstacles.reset();
    this.coins.reset();
    this.powerUps.reset();
    this.scenario.reset();
    this.characterRig.root.position.set(0, 0, 0);
    this.characterRig.setPowerBankActive(false, 0);
    this.characterRig.setMagnetActive(false, 0);
    this.characterRig.setExamenActive(false, 0);
    this.characterRig.setEl100Active(false, 0);
    this.camera.rotation.z = 0;
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('title');
  }

  pauseGame(): void {
    if (this.gameState !== 'playing') return;
    this.gameState = 'paused';
    document.body.dataset.state = 'paused';
    this.audio.setTrack('lobby');
    this.callbacks.onStateChange('paused');
  }

  resumeGame(): void {
    if (this.gameState !== 'paused') return;
    this.lastTimeMs = performance.now();
    this.gameState = 'playing';
    document.body.dataset.state = 'playing';
    this.audio.setTrack('gameplay');
    this.callbacks.onStateChange('playing');
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const realDt = Math.min(Math.max(rawDt, 0.001), 0.25);
    this.elapsed += dt;

    this.stepSimulation(dt, realDt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(dt: number, realDt: number): void {
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.9);

    // 1. INTEGRATED INTERACTIVE 3D SHOWCASE ('title' left-framed glance, 'vestidor' 360 turntable)
    if (this.gameState === 'title' || this.gameState === 'vestidor') {
      if (this.gameState === 'title') {
        const glanceTarget = Math.sin(this.elapsed * 0.72) * 0.28;
        this.vestidorAngle = THREE.MathUtils.damp(this.vestidorAngle, glanceTarget, 5, dt);
      } else if (!this.vestidorDragging) {
        this.vestidorAngle += dt * 0.32;
      }

      if (this.vestidorCelebrateTimer > 0) {
        this.vestidorCelebrateTimer = Math.max(0, this.vestidorCelebrateTimer - dt);
      }
      this.characterRig.root.position.set(0, 0, 0);
      this.characterRig.root.rotation.y = this.vestidorAngle;
      applyCharacterAnimation(this.characterRig, {
        state: this.vestidorCelebrateTimer > 0 ? 'celebrate' : 'idle',
        elapsed: this.elapsed,
        runCycleDistance: 0,
        squashX: 1,
        squashY: 1,
        laneTilt: 0,
        crashProgress: 0,
      });

      const aspect = this.camera.aspect || 1;
      const isPortrait = aspect < 0.82;
      if (this.gameState === 'title') {
        this.constructionScene.update(dt, this.elapsed);
        const targetCamX = isPortrait ? 0.54 : 1.15;
        const targetCamY = isPortrait ? 1.26 : 1.32;
        const targetCamZ = isPortrait ? 4.95 : 4.25;
        const targetFov = isPortrait ? 55 : 48;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 8, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 8, dt);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 8, dt);
        this.camera.updateProjectionMatrix();
        this.camLookTarget.set(
          isPortrait ? 0.56 : 1.15,
          isPortrait ? 0.78 : 0.8,
          isPortrait ? -1.5 : -1.4,
        );
        this.camera.lookAt(this.camLookTarget);
        this.camera.updateMatrixWorld();

        // Project upper-right beside Chevo's head onto viewport CSS vars using camera-aligned right/up axes
        this.badgeRightScratch.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
        this.badgeUpScratch.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
        this.badgeWorldScratch
          .set(0, 1.72, 0)
          .addScaledVector(this.badgeRightScratch, 0.36)
          .addScaledVector(this.badgeUpScratch, 0.12);
        this.badgeWorldScratch.project(this.camera);
        const pctX = THREE.MathUtils.clamp((this.badgeWorldScratch.x * 0.5 + 0.5) * 100, 12, 72);
        const pctY = THREE.MathUtils.clamp((-this.badgeWorldScratch.y * 0.5 + 0.5) * 100, 12, 68);
        const badgeHost = this.container.parentElement ?? document.documentElement;
        badgeHost.style.setProperty('--chevo-badge-x', `${pctX.toFixed(2)}%`);
        badgeHost.style.setProperty('--chevo-badge-y', `${pctY.toFixed(2)}%`);
      } else {
        const targetCamY = 1.5;
        const targetCamZ = isPortrait ? 5.25 : 4.4;
        const targetFov = isPortrait ? 58 : 49;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 0, 6, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 6, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 6, dt);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
        this.camLookTarget.set(0, 0.68, 0);
        this.camera.lookAt(this.camLookTarget);
      }
      return;
    }

    // 1B. COLLECTION HALL & SHOP TREASURY ('collection' & 'shop')
    if (this.gameState === 'collection' || this.gameState === 'shop') {
      const isCollection = this.gameState === 'collection';
      if (!isCollection && this.shopCelebrateTimer > 0) {
        this.shopCelebrateTimer = Math.max(0, this.shopCelebrateTimer - dt);
      }
      if (!isCollection) {
        // Advance reward coin burst particles while keeping coins non-collectible
        this.coins.update(0, dt, this.elapsed, 0, -50, false, false, () => {});
      }

      const idleSweep = isCollection
        ? Math.sin(this.elapsed * 0.55) * 0.25 + 0.34
        : Math.sin(this.elapsed * 0.65) * 0.14 + 0.16;
      this.characterRig.root.position.set(0, 0, 0);
      this.characterRig.root.rotation.y = idleSweep;
      applyCharacterAnimation(this.characterRig, {
        state: isCollection
          ? 'inspect_collection'
          : this.shopCelebrateTimer > 0
            ? 'celebrate'
            : 'idle',
        elapsed: this.elapsed,
        runCycleDistance: 0,
        squashX: 1,
        squashY: 1,
        laneTilt: 0,
        crashProgress: 0,
      });

      const aspect = this.camera.aspect || 1;
      const isWideSplit = aspect >= 1.1;
      const targetCamX = isWideSplit ? 1.15 : 0;
      const targetCamY = isWideSplit ? 1.48 : 1.18;
      const targetCamZ = isWideSplit ? 4.45 : 5.35;
      const targetFov = isWideSplit ? 47 : 56;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 7, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 7, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 7, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
      this.camLookTarget.set(
        isWideSplit ? 1.15 : 0,
        isWideSplit ? 0.85 : 0.18,
        0,
      );
      this.camera.lookAt(this.camLookTarget);
      return;
    }

    // 1C. SETTINGS SCREEN ('settings' — no Chevo rendered)
    if (this.gameState === 'settings') {
      return;
    }

    // 2. 3D ZONE CONSTRUCTION SCREEN ('construir')
    if (this.gameState === 'construir') {
      this.constructionScene.update(dt, this.elapsed);

      const focus = this.constructionScene.getSelectedBuildingWorldFocus();
      const hasSelection = this.constructionScene.hasSelectedBuilding();
      const aspect = this.camera.aspect || 1;
      const isPortrait = aspect < 0.82;
      const isShortLandscape = !isPortrait && aspect > 1.75;
      const targetCamX = hasSelection ? focus.x * 0.92 : 0;
      const targetCamY = isPortrait
        ? hasSelection
          ? 3.8
          : 6.0
        : isShortLandscape
          ? 4.25
          : 4.15;
      const targetCamZ = isPortrait
        ? hasSelection
          ? 11.8
          : 19.2
        : isShortLandscape
          ? 9.6
          : 8.6;
      const targetFov = isPortrait ? 68 : 52;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 5, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
      this.camLookTarget.set(
        hasSelection ? focus.x * 0.78 : 0,
        isPortrait ? (hasSelection ? 0.25 : 0.4) : isShortLandscape ? 0.56 : 0.52,
        hasSelection ? focus.z : -1.0,
      );
      this.camera.lookAt(this.camLookTarget);
      return;
    }

    // 3. START TRANSITION CHOREOGRAPHY ('starting')
    if (this.gameState === 'starting') {
      this.transitionTimer += realDt;
      const t = this.transitionTimer;
      const aspect = this.camera.aspect || 1;
      const isPortrait = aspect < 0.82;
      const chaseY = isPortrait ? 3.85 : 3.72;
      const chaseZ = isPortrait ? 6.2 : 5.35;
      const chaseFov = isPortrait ? 68 : 58;

      if (t < 0.85) {
        const p = t / 0.85;
        this.characterRig.root.rotation.y = THREE.MathUtils.lerp(0.08, 0.0, p);
        applyCharacterAnimation(this.characterRig, {
          state: 'idle',
          elapsed: this.elapsed,
          runCycleDistance: 0,
          squashX: 1,
          squashY: 1,
          laneTilt: 0,
          crashProgress: 0,
        });
        this.camera.position.set(
          THREE.MathUtils.lerp(isPortrait ? 0.68 : 1.08, 0.45, p),
          THREE.MathUtils.lerp(1.38, 1.75, p),
          THREE.MathUtils.lerp(isPortrait ? 5.45 : 4.55, 3.25, p),
        );
        this.camera.fov = THREE.MathUtils.lerp(52, 46, p);
        this.camera.updateProjectionMatrix();
        this.camLookTarget.set(0, 1.15, 0);
        this.camera.lookAt(this.camLookTarget);
      } else if (t < 1.75) {
        const p = (t - 0.85) / 0.9;
        this.characterRig.root.rotation.y = THREE.MathUtils.lerp(0, Math.PI * 0.45, p);
        applyCharacterAnimation(this.characterRig, {
          state: 'prep',
          elapsed: this.elapsed,
          runCycleDistance: 0,
          squashX: 1,
          squashY: 1,
          laneTilt: 0,
          crashProgress: 0,
          transitionAlpha: p,
        });
        this.camera.position.set(
          THREE.MathUtils.lerp(0.45, 2.1, p),
          THREE.MathUtils.lerp(1.75, 2.55, p),
          THREE.MathUtils.lerp(3.25, 3.85, p),
        );
        this.camera.fov = THREE.MathUtils.lerp(46, 56, p);
        this.camera.updateProjectionMatrix();
        this.camLookTarget.set(0, THREE.MathUtils.lerp(1.15, 1.2, p), THREE.MathUtils.lerp(0, -4.5, p));
        this.camera.lookAt(this.camLookTarget);
      } else {
        const p = Math.min(1, (t - 1.75) / (START_TRANSITION_DURATION - 1.75));
        this.characterRig.root.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.45, Math.PI, p);
        applyCharacterAnimation(this.characterRig, {
          state: 'lean',
          elapsed: this.elapsed,
          runCycleDistance: 0,
          squashX: 1,
          squashY: 1,
          laneTilt: 0,
          crashProgress: 0,
          transitionAlpha: p,
        });
        this.camera.position.set(
          THREE.MathUtils.lerp(2.1, 0, p),
          THREE.MathUtils.lerp(2.55, chaseY, p),
          THREE.MathUtils.lerp(3.85, chaseZ, p),
        );
        this.camera.fov = THREE.MathUtils.lerp(56, chaseFov, p);
        this.camera.updateProjectionMatrix();
        this.camLookTarget.set(
          0,
          THREE.MathUtils.lerp(1.2, 1.02, p),
          THREE.MathUtils.lerp(-4.5, -10.5, p),
        );
        this.camera.lookAt(this.camLookTarget);
      }

      if (t >= START_TRANSITION_DURATION) {
        this.characterRig.root.rotation.y = Math.PI;
        this.gameState = 'playing';
        document.body.dataset.state = 'playing';
        this.callbacks.onStateChange('playing');
        this.callbacks.onHudTick(0, 0, buildPowerUpHudState(this.activePowerUps), {
          windowRemaining: this.initialBoostWindowRemaining,
          used: this.initialBoostUsed,
          boostActive: false,
        });
      }
      return;
    }

    if (this.gameState === 'paused') {
      return;
    }

    // 4. LOSS TRANSITION CHOREOGRAPHY ('crashing' -> 'gameover')
    if (this.gameState === 'crashing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= realDt;
        this.updateCamera(dt, false, false);
        return;
      }

      this.transitionTimer += realDt;
      const t = this.transitionTimer;

      if (t < 0.9) {
        this.crashTimer = Math.min(1, t / 0.85);
        this.characterRig.root.rotation.y = Math.PI;
        applyCharacterAnimation(this.characterRig, {
          state: 'crash',
          elapsed: this.elapsed,
          runCycleDistance: this.runCycleDistance,
          squashX: this.squashX,
          squashY: this.squashY,
          laneTilt: 0,
          crashProgress: this.crashTimer,
        });
        this.updateCamera(dt, false, false);
      } else if (t < 1.9) {
        const p = (t - 0.9) / 1.0;
        this.characterRig.root.rotation.y = THREE.MathUtils.lerp(Math.PI, Math.PI - 0.55, p);
        applyCharacterAnimation(this.characterRig, {
          state: 'recover',
          elapsed: this.elapsed,
          runCycleDistance: this.runCycleDistance,
          squashX: 1,
          squashY: 1,
          laneTilt: 0,
          crashProgress: 1,
          transitionAlpha: p,
        });
        this.updateCamera(dt, false, false);
      } else {
        const p = Math.min(1, (t - 1.9) / (LOSS_TRANSITION_DURATION - 1.9));
        this.characterRig.root.rotation.y = Math.PI - 0.55;
        applyCharacterAnimation(this.characterRig, {
          state: 'recover',
          elapsed: this.elapsed,
          runCycleDistance: this.runCycleDistance,
          squashX: 1,
          squashY: 1,
          laneTilt: 0,
          crashProgress: 1,
          transitionAlpha: 1,
        });
        const aspect = this.camera.aspect || 1;
        const isPortrait = aspect < 0.82;
        const baseZ = isPortrait ? 5.65 : 4.85;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerX * 0.5, 4, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.35, 4, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, baseZ + 0.9 * p, 4, dt);
        this.camLookTarget.set(this.playerX * 0.5, 1.15, -2.5);
        this.camera.lookAt(this.camLookTarget);
      }

      if (t >= LOSS_TRANSITION_DURATION) {
        this.gameState = 'gameover';
        document.body.dataset.state = 'gameover';
        this.callbacks.onStateChange('gameover');
        if (this.pendingRunStats) {
          this.callbacks.onGameOver(this.pendingRunStats);
          this.pendingRunStats = null;
        }
      }
      return;
    }

    if (this.gameState === 'gameover') {
      applyCharacterAnimation(this.characterRig, {
        state: 'recover',
        elapsed: this.elapsed,
        runCycleDistance: this.runCycleDistance,
        squashX: 1,
        squashY: 1,
        laneTilt: 0,
        crashProgress: 1,
      });
      return;
    }

    // =====================================================
    // 5. ACTIVE GAMEPLAY ('playing')
    // =====================================================
    this.characterRig.root.rotation.y = Math.PI;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt, false, false);
      return;
    }

    this.elapsedRunSeconds += dt;
    if (this.celebrateTimer > 0) this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.landingGraceTimer > 0) this.landingGraceTimer = Math.max(0, this.landingGraceTimer - dt);
    this.wallImpactState = tickWallImpactState(this.wallImpactState, dt);
    const isWallRecovering = this.wallImpactState.recoveryTimer > 0;
    const isWallStaggering = this.wallImpactState.staggerTimer > 0;

    if (!this.initialBoostUsed && this.initialBoostWindowRemaining > 0) {
      this.initialBoostWindowRemaining = Math.max(0, this.initialBoostWindowRemaining - dt);
    }
    if (this.initialBoostUsed && this.initialBoostSpeedOffset < INITIAL_BOOST_TIME_ADVANCE_SECONDS) {
      this.initialBoostSpeedOffset = Math.min(
        INITIAL_BOOST_TIME_ADVANCE_SECONDS,
        this.initialBoostSpeedOffset + (INITIAL_BOOST_TIME_ADVANCE_SECONDS / 0.55) * dt,
      );
    }
    if (this.initialBoostVisualTimer > 0) {
      this.initialBoostVisualTimer = Math.max(0, this.initialBoostVisualTimer - dt);
    }

    // Tick stacked power-ups (max 2 active) & CHEVO SIN ENFOQUE negative timer
    this.activePowerUps = tickPowerUpSlots(this.activePowerUps, dt);
    const hasPowerBank = this.activePowerUps.some((s) => s.type === 'powerbank');
    const hasMagnet = this.activePowerUps.some((s) => s.type === 'magnet');
    const hasExamen = this.activePowerUps.some((s) => s.type === 'examen');
    const el100Slot = this.activePowerUps.find((s) => s.type === 'el100');
    const hasEl100 = Boolean(el100Slot);

    if (this.extraRemaining > 0) {
      this.extraRemaining -= dt;
      if (this.extraRemaining <= 0) {
        this.extraRemaining = 0;
        this.recoverGlassesTimer = EXTRA_RECOVER_ANIM_SECONDS;
        this.characterRig.setGlassesVisible(true);
        this.audio.playGlassesRecover();
      }
    } else if (this.recoverGlassesTimer > 0) {
      this.recoverGlassesTimer = Math.max(0, this.recoverGlassesTimer - dt);
    }
    const extraActive = this.extraRemaining > 0;
    // Progressive fade-in and fade-out intensity for smooth CHEVO SIN ENFOQUE blur/distortion
    this.extraVisualIntensity = extraActive
      ? Math.min(1, this.extraVisualIntensity + dt * 2.2)
      : Math.max(0, this.extraVisualIntensity - dt * 1.8);
    const hostEl = this.container.parentElement ?? document.documentElement;
    hostEl.style.setProperty('--extra-intensity', this.extraVisualIntensity.toFixed(3));

    // Grant safe landing grace & retire any leftover aerial coins cleanly when EL FÉNIX ends
    if (this.wasEl100Active && !hasEl100) {
      this.landingGraceTimer = 1.35;
      this.isGrounded = false;
      this.velocityY = -4.0;
      this.aerialCoinSpawnDist = 0;
      this.el100CoinBurstInLane = 0;
      this.coins.retireAerialCoins();
    }
    this.wasEl100Active = hasEl100;
    this.scenario.setFlightAtmosphere(hasEl100);

    this.characterRig.setPowerBankActive(hasPowerBank, this.elapsed);
    this.characterRig.updateShieldBreak(dt);
    this.characterRig.setMagnetActive(hasMagnet, this.elapsed);
    this.characterRig.setExamenActive(hasExamen, this.elapsed);
    this.characterRig.setEl100Active(hasEl100, this.elapsed);
    this.characterRig.setDizzyActive(isWallRecovering, this.elapsed);
    this.characterRig.setGlassesVisible(!extraActive);
    this.characterRig.setStumbleFlash(
      this.stumbleTimer > 0 && Math.floor(this.stumbleTimer * 18) % 2 === 1,
    );

    const forwardSpeed = calculateForwardSpeed(
      this.elapsedRunSeconds,
      hasPowerBank,
      this.activeScenario,
      this.distance,
      this.initialBoostSpeedOffset,
    );
    const travel = forwardSpeed * dt;
    this.distance += travel;
    this.runCycleDistance += travel;

    const targetX = LANE_X[this.currentLane];
    const wasHopActive = this.laneHopActive;
    const hopStep = computeLateralHopState({
      active: this.laneHopActive,
      timer: this.laneHopTimer,
      duration: LANE_HOP_DURATION,
      fromX: this.laneHopFromX,
      targetX,
      direction: this.laneHopDir,
      dt,
    });
    this.playerX = hopStep.x;
    this.laneHopActive = hopStep.active;
    this.laneHopTimer = hopStep.timer;
    const activeHopDir = hopStep.direction;
    if (!hopStep.active) {
      this.laneHopDir = 0;
    }
    const laneTilt = hopStep.tilt;

    // Support height (ground y=0 OR elevated tree ramp/deck/walkable truck roof)
    this.currentSupportY = hasEl100
      ? EL_100_FLIGHT_Y
      : this.obstacles.getElevatedSurfaceY(this.playerX, this.playerY);

    if (hasEl100) {
      this.playerY = THREE.MathUtils.damp(this.playerY, EL_100_FLIGHT_Y, 7, dt);
      this.velocityY = 0;
      this.isGrounded = false;
      this.slideState = { slideTimer: 0, cooldownTimer: 0 };
      if (shouldSpawnEl100AerialCoins(el100Slot?.remaining ?? 0)) {
        this.aerialCoinSpawnDist -= travel;
        if (this.aerialCoinSpawnDist <= 0) {
          // Spawn aerial coins strictly in ONE lane at a time; switch lanes after each 2-burst streak
          this.coins.spawnTrail(this.el100CoinLane, -54, 5, EL_100_FLIGHT_Y + 0.1, 2.2, true);
          this.el100CoinBurstInLane += 1;
          if (this.el100CoinBurstInLane >= 2) {
            this.el100CoinBurstInLane = 0;
            const otherLanes = ([0, 1, 2] as const).filter((l) => l !== this.el100CoinLane);
            this.el100CoinLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
            this.aerialCoinSpawnDist = 18.0;
          } else {
            this.aerialCoinSpawnDist = 13.5;
          }
        }
      }
    } else {
      if (this.isGrounded) {
        this.coyoteTimer = 0.1;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.slideBufferTimer > 0) this.slideBufferTimer = Math.max(0, this.slideBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.isGrounded = false;
        this.slideState = { slideTimer: 0, cooldownTimer: Math.max(this.slideState.cooldownTimer, 0.12) };
        this.velocityY = JUMP_VELOCITY;
        this.squashX = 0.84;
        this.squashY = 1.2;
        this.audio.playJump();
      }

      if (this.slideBufferTimer > 0 && canTriggerSlide(this.slideState)) {
        this.slideBufferTimer = 0;
        if (!this.isGrounded) {
          this.velocityY = Math.min(this.velocityY, -22);
        }
        this.slideState = startSlide(this.slideState);
        this.squashX = 1.12;
        this.squashY = 0.88;
        this.audio.playSlide();
      }

      this.slideState = tickSlideState(this.slideState, dt);

      // Snap smoothly onto ascending or descending ramp/deck, or detach when stepping off edge
      if (this.isGrounded && Math.abs(this.playerY - this.currentSupportY) <= 0.55) {
        this.playerY = this.currentSupportY;
      } else if (this.isGrounded && this.playerY > this.currentSupportY + 0.55) {
        this.isGrounded = false;
      }

      if (!this.isGrounded) {
        this.velocityY -= GRAVITY * dt;
        this.playerY += this.velocityY * dt;
        if (this.playerY <= this.currentSupportY) {
          this.playerY = this.currentSupportY;
          this.velocityY = 0;
          this.isGrounded = true;
          this.squashX = 1.22;
          this.squashY = 0.78;
        }
      }
    }

    const isSliding = !hasEl100 && this.slideState.slideTimer > 0;
    this.slideBlend = THREE.MathUtils.damp(this.slideBlend, isSliding ? 1 : 0, 18, dt);

    const visualHopY =
      this.isGrounded && !isSliding && !hasEl100 ? hopStep.hopArc * LANE_HOP_HEIGHT : 0;
    if (wasHopActive && !hopStep.active && this.isGrounded && !isSliding && !hasEl100) {
      this.squashX = 1.12;
      this.squashY = 0.88;
    }

    const totalVisualY = this.playerY + visualHopY;
    this.characterRig.root.position.set(this.playerX, totalVisualY, 0);
    this.characterRig.contactShadow.position.y = -totalVisualY + 0.018;
    const shadowScale = Math.max(0.35, 1 - totalVisualY * 0.16);
    this.characterRig.contactShadow.scale.set(shadowScale, shadowScale, 1);

    if (this.characterRig.activeSkin === 'chevo_dorado' || hasEl100) {
      this.goldTrailAccum += dt;
      if (this.goldTrailAccum >= 0.065) {
        this.goldTrailAccum = 0;
        this.coins.emitGoldTrailParticle(this.playerX, this.playerY);
      }
    }

    const animState: AnimationState = hasEl100
      ? 'fly'
      : !this.isGrounded
        ? 'jump'
        : isSliding
          ? 'slide'
          : isWallStaggering
            ? 'wall_stagger'
            : this.celebrateTimer > 0
              ? 'celebrate'
              : this.recoverGlassesTimer > 0
                ? 'recover_glasses'
                : 'run';

    const targetLaneBias =
      animState === 'run' && this.isGrounded
        ? this.currentLane === 0
          ? -1
          : this.currentLane === 2
            ? 1
            : 0
        : 0;
    this.laneBias = THREE.MathUtils.damp(this.laneBias, targetLaneBias, 10, dt);

    const targetGallopSide =
      this.lateralGallopEnabled &&
      animState === 'run' &&
      this.isGrounded &&
      !hasEl100 &&
      !isSliding &&
      !isWallStaggering &&
      this.recoverGlassesTimer <= 0 &&
      this.celebrateTimer <= 0
        ? this.currentLane === 0
          ? -1
          : this.currentLane === 2
            ? 1
            : 0
        : 0;
    this.gallopBlend = THREE.MathUtils.damp(this.gallopBlend, targetGallopSide, 9, dt);
    const gallopWeight = Math.min(1, Math.abs(this.gallopBlend));

    document.body.dataset.anim = animState;
    document.body.dataset.lane = String(this.currentLane);
    document.body.dataset.laneBias = this.laneBias.toFixed(2);
    document.body.dataset.lateralGallop = String(this.lateralGallopEnabled);
    document.body.dataset.gallopActive = String(gallopWeight > 0.25);
    document.body.dataset.gallopSide =
      gallopWeight <= 0.25 ? 'center' : this.gallopBlend < 0 ? 'left' : 'right';
    document.body.dataset.gallopWeight = gallopWeight.toFixed(2);
    document.body.dataset.gallopLeadFoot =
      gallopWeight <= 0.25 ? 'none' : this.gallopBlend < 0 ? 'right' : 'left';
    document.body.dataset.lateralHop = String(this.laneHopActive && visualHopY > 0.01);
    document.body.dataset.lateralHopProgress = hopStep.progress.toFixed(2);
    document.body.dataset.lateralHopY = visualHopY.toFixed(3);
    document.body.dataset.playerX = this.playerX.toFixed(3);
    document.body.dataset.sliding = String(isSliding);
    document.body.dataset.el100 = String(hasEl100);
    document.body.dataset.magnet = String(hasMagnet);
    document.body.dataset.shield = String(hasPowerBank);
    document.body.dataset.initialBoost = String(this.initialBoostUsed);
    document.body.dataset.shieldBreaks = String(this.shieldBreaks);
    document.body.dataset.wallRecovery = String(isWallRecovering);
    document.body.dataset.wallRecoveryRemaining = this.wallImpactState.recoveryTimer.toFixed(1);
    document.body.dataset.extra = String(extraActive);
    document.body.dataset.glasses = String(!extraActive);
    document.body.dataset.runCoins = String(halvesToCoins(this.runCoinHalves));
    document.body.dataset.aerialCoins = String(this.coins.getActiveAerialCoinCount());
    document.body.dataset.aerialCoinLanes = this.coins.getActiveAerialCoinLanes().join(',');
    document.body.dataset.el100CoinLane = String(this.el100CoinLane);
    document.body.dataset.logsActive = String(this.obstacles.getActiveLogCount());
    document.body.dataset.rampsActive = String(this.obstacles.getActiveRampCount());
    document.body.dataset.speed = forwardSpeed.toFixed(2);
    document.body.dataset.playerY = this.playerY.toFixed(2);

    applyCharacterAnimation(this.characterRig, {
      state: animState,
      elapsed: this.elapsed,
      runCycleDistance: this.runCycleDistance,
      squashX: this.squashX,
      squashY: this.squashY,
      laneTilt,
      laneBias: this.laneBias,
      gallopBlend: this.gallopBlend,
      lateralHopArc: this.isGrounded && !isSliding && !hasEl100 ? hopStep.hopArc : 0,
      lateralHopDir: activeHopDir,
      crashProgress: 0,
      transitionAlpha:
        this.recoverGlassesTimer > 0
          ? 1 - this.recoverGlassesTimer / EXTRA_RECOVER_ANIM_SECONDS
          : 0,
      slideBlend: this.slideBlend,
      isWallRecovering,
    });
    document.body.dataset.gallopHopY = this.characterRig.bodyPivot.position.y.toFixed(3);

    this.scenario.update(forwardSpeed, dt, this.elapsed);
    const isCoinBlocked = (x: number, y: number, z: number) =>
      this.obstacles.isPointBlockedByObstacle(x, y, z) || this.powerUps.hasActiveNearPos(x, y, z);
    const isPowerUpBlocked = (x: number, y: number, z: number) =>
      this.obstacles.isPointBlockedByObstacle(x, y, z, 0.65, 1.3);

    this.obstacles.update(
      forwardSpeed,
      dt,
      this.elapsedRunSeconds,
      this.activeScenario,
      (blockedLanes, spawnZ, _spacingMeters, spawnedPieces) => {
        const allLanes: LaneIndex[] = [0, 1, 2];
        const openLanes = allLanes.filter((l) => !blockedLanes.includes(l));
        this.coinPatternCounter += 1;

        const ramps = spawnedPieces.filter((p) => p.type === 'tree_ramp');
        const decks = spawnedPieces.filter((p) => p.type === 'tree_deck');
        const trucks = spawnedPieces.filter((p) => p.type === 'truck');
        const logs = spawnedPieces.filter((p) => p.type === 'log');

        if (ramps.length > 0 || decks.length > 0 || trucks.length > 0) {
          // Spawn coins along ONE smooth progressive lane per sequence (never parallel multi-lane guesswork)
          const routeCandidates = Array.from(
            new Set([
              ...decks.map((d) => d.lane),
              ...ramps.map((r) => r.lane),
            ]),
          ) as LaneIndex[];
          if (routeCandidates.length > 0) {
            const featuredLane = chooseProgressiveCoinLane(this.activeCoinLane, routeCandidates);
            this.activeCoinLane = featuredLane;
            for (const ramp of ramps) {
              if (ramp.lane !== featuredLane) continue;
              this.coins.spawnPositions(
                computeRampCoinPositions(ramp.lane, ramp.z, ramp.rampLength, ramp.startY, ramp.endY, 4),
                false,
                isCoinBlocked,
              );
              if (ramp.startY === 0 && ramp.endY > 0.5) {
                this.coins.spawnPositions(
                  computeRampLeadInCoins(ramp.lane, ramp.z, ramp.rampLength, 4),
                  false,
                  isCoinBlocked,
                );
              }
            }
            for (const deck of decks) {
              if (deck.lane !== featuredLane) continue;
              const count = Math.min(12, Math.max(4, Math.floor(deck.elevatedLength / 3.0)));
              this.coins.spawnTrail(
                deck.lane,
                deck.z - 1.5,
                count,
                deck.baseY + 0.78,
                2.6,
                false,
                isCoinBlocked,
              );
            }
          } else if (trucks.length > 0) {
            const walkableTrucks = trucks.filter((t) => t.walkableRoof);
            if (
              trucks.length === 2 &&
              Math.abs(trucks[0].lane - trucks[1].lane) === 1 &&
              walkableTrucks.length > 0 &&
              Math.random() < 0.65
            ) {
              const fromTruck = walkableTrucks[0];
              const toTruck = trucks.find((t) => t.lane !== fromTruck.lane) ?? fromTruck;
              this.coins.spawnPositions(
                computeDoubleTruckArcCoins(fromTruck.lane, toTruck.lane, fromTruck.z),
                false,
                isCoinBlocked,
              );
              this.activeCoinLane = toTruck.lane;
            } else if (walkableTrucks.length > 0) {
              const chosenTruckLane = chooseProgressiveCoinLane(
                this.activeCoinLane,
                walkableTrucks.map((t) => t.lane),
              );
              this.activeCoinLane = chosenTruckLane;
              const chosenTruck = walkableTrucks.find((t) => t.lane === chosenTruckLane) ?? walkableTrucks[0];
              this.coins.spawnTrail(
                chosenTruck.lane,
                chosenTruck.z + TRUCK_LENGTH * 0.35,
                4,
                TRUCK_HEIGHT + 0.78,
                2.1,
                false,
                isCoinBlocked,
              );
            } else if (openLanes.length > 0) {
              const sideLane = chooseProgressiveCoinLane(this.activeCoinLane, openLanes);
              this.activeCoinLane = sideLane;
              this.coins.spawnPositions(
                computeTruckSideCoins(sideLane, trucks[0].z, TRUCK_LENGTH),
                false,
                isCoinBlocked,
              );
            }
          }

          if (decks[0]) {
            this.powerUps.trySpawnInOpenLane(
              decks[0].lane,
              decks[0].z - decks[0].elevatedLength * 0.5,
              22,
              decks[0].baseY,
              isPowerUpBlocked,
            );
          } else if (openLanes.length > 0) {
            this.powerUps.trySpawnInOpenLane(openLanes[0], spawnZ, 20, 0, isPowerUpBlocked);
          }
        } else {
          // Single-lane coin flow: either ONE jump arc over a progressive log OR ONE clean progressive ground line
          const groundLogs = logs.filter((l) => Math.abs(l.baseY) < 0.1);
          const candidateLog =
            groundLogs.find((l) => Math.abs(l.lane - this.activeCoinLane) <= 1) ?? groundLogs[0];
          if (candidateLog && Math.random() < 0.45) {
            this.activeCoinLane = candidateLog.lane;
            this.coins.spawnPositions(
              computeLogJumpCoinArc(candidateLog.lane, candidateLog.z, forwardSpeed, candidateLog.baseY),
              false,
              isCoinBlocked,
            );
          } else if (this.coinPatternCounter % 3 !== 0) {
            const pool = openLanes.length > 0 ? openLanes : allLanes;
            const coinLane = chooseProgressiveCoinLane(this.activeCoinLane, pool);
            this.activeCoinLane = coinLane;
            const heightY = openLanes.length === 0 ? 1.55 : 0.78;
            this.coins.spawnTrail(
              coinLane,
              spawnZ - 4.5,
              3 + Math.floor(Math.random() * 3),
              heightY,
              2.35,
              false,
              isCoinBlocked,
            );
          }

          if (openLanes.length > 0) {
            this.powerUps.trySpawnInOpenLane(openLanes[0], spawnZ, 20, 0, isPowerUpBlocked);
          }
        }
      },
      () => {
        this.obstaclesDodged += 1;
      },
      false,
    );

    this.extraObstacles.update(
      forwardSpeed,
      dt,
      this.elapsed,
      (spawnZ) =>
        !this.obstacles.hasEntityNearZ(spawnZ, 9.5) && !this.powerUps.hasActiveNearZ(spawnZ, 7.5),
      () => {
        this.activateExtraEffect();
      },
    );

    this.coins.update(
      forwardSpeed,
      dt,
      this.elapsed,
      this.playerX,
      this.playerY,
      hasMagnet,
      hasEl100,
      () => {
        this.runCoinHalves += getCoinHalvesValue(hasExamen, extraActive);
        this.itemsCollected += 1;
        this.audio.playCoin(hasExamen);
      },
    );

    this.powerUps.update(forwardSpeed, dt, this.elapsed, this.playerX, this.playerY, (type, px, py) => {
      this.onPowerUpPickup(type, px, py);
    });

    if (this.landingGraceTimer <= 0) {
      const playerBounds = getPlayerBounds(this.playerX, this.playerY, isSliding);
      const hitObstacle = this.obstacles.checkCollision(playerBounds, this.playerY);
      if (hitObstacle) {
        const lateralOffset = Math.abs(this.playerX - LANE_X[hitObstacle.lane]);
        const isGlancingCone = hitObstacle.type === 'cone' && lateralOffset > 0.36;
        if (isGlancingCone && !hitObstacle.glanced && this.stumbleTimer <= 0) {
          hitObstacle.glanced = true;
          this.stumbles += 1;
          this.stumbleTimer = 0.9;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
          this.squashX = 1.24;
          this.squashY = 0.76;
          this.audio.playStumble();
        } else if (hasPowerBank && this.stumbleTimer <= 0) {
          // CHARGY blue electric shield absorbs 1 obstacle collision cleanly
          this.activePowerUps = this.activePowerUps.filter((s) => s.type !== 'powerbank');
          this.characterRig.setPowerBankActive(false, this.elapsed);
          this.characterRig.triggerShieldBreak();
          this.shieldBreaks += 1;
          document.body.dataset.shield = 'false';
          document.body.dataset.shieldBreaks = String(this.shieldBreaks);
          this.landingGraceTimer = 0.85;
          this.stumbleTimer = 0.75;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
          this.squashX = 1.18;
          this.squashY = 0.84;
          this.coins.emitBurst(this.playerX, this.playerY + 1.0, 0, 24, 0x38bdf8);
          this.audio.playShieldBreak();
          if (hitObstacle.type !== 'tree_deck') {
            this.obstacles.deactivateObstacle(hitObstacle);
          }
          this.callbacks.onHudTick(
            this.distance,
            halvesToCoins(this.runCoinHalves),
            {
              ...buildPowerUpHudState(this.activePowerUps, this.extraRemaining),
              wallRecoveryRemaining: this.wallImpactState.recoveryTimer,
              wallRecoveryDuration: WALL_RECOVERY_WINDOW_SECONDS,
            },
            {
              windowRemaining: this.initialBoostWindowRemaining,
              used: this.initialBoostUsed,
              boostActive: this.initialBoostVisualTimer > 0,
            },
          );
        } else if (this.stumbleTimer <= 0) {
          this.handleCrash(hitObstacle.z);
          return;
        }
      }
    }

    this.updateCamera(
      dt,
      this.initialBoostVisualTimer > 0,
      hasEl100,
      this.extraVisualIntensity,
    );

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.09) {
      this.hudSyncAccum = 0;
      this.callbacks.onHudTick(
        this.distance,
        halvesToCoins(this.runCoinHalves),
        {
          ...buildPowerUpHudState(this.activePowerUps, this.extraRemaining),
          wallRecoveryRemaining: this.wallImpactState.recoveryTimer,
          wallRecoveryDuration: WALL_RECOVERY_WINDOW_SECONDS,
        },
        {
          windowRemaining: this.initialBoostWindowRemaining,
          used: this.initialBoostUsed,
          boostActive: this.initialBoostVisualTimer > 0,
        },
      );
    }
  }

  private activateExtraEffect(): void {
    this.extraRemaining = EXTRA_DURATION_SECONDS;
    this.recoverGlassesTimer = 0;
    this.characterRig.setGlassesVisible(false);
    document.body.dataset.extra = 'true';
    document.body.dataset.glasses = 'false';
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.4);
    this.coins.emitBurst(this.playerX, this.playerY + 1.4, 0, 18, 0xef4444);
    this.audio.playExtraTriggered();
    this.callbacks.onHudTick(
      this.distance,
      halvesToCoins(this.runCoinHalves),
      buildPowerUpHudState(this.activePowerUps, this.extraRemaining),
      {
        windowRemaining: this.initialBoostWindowRemaining,
        used: this.initialBoostUsed,
        boostActive: this.initialBoostVisualTimer > 0,
      },
    );
  }

  private onPowerUpPickup(type: PowerUpType, x: number, y: number): void {
    this.activePowerUps = applyPowerUpPickup(this.activePowerUps, type);
    this.powerUpsUsed += 1;
    this.itemsCollected += 1;

    if (type === 'powerbank') {
      this.powerBanksUsed += 1;
      this.celebrateTimer = 0.75;
      this.coins.emitBurst(x, y, 0, 20, 0x38bdf8);
      this.audio.playPowerBank();
    } else if (type === 'magnet') {
      this.celebrateTimer = 0.75;
      this.coins.emitBurst(x, y, 0, 20, 0xef4444);
      this.audio.playMagnet();
    } else if (type === 'el100') {
      this.el100Collected += 1;
      this.el100CoinLane = this.currentLane;
      this.el100CoinBurstInLane = 0;
      this.aerialCoinSpawnDist = 0;
      this.celebrateTimer = 0.9;
      this.runCoinHalves += 30;
      this.coins.emitBurst(x, y, 0, 24, 0xf97316);
      this.audio.playEl100();
    } else {
      this.examsCollected += 1;
      this.celebrateTimer = 0.85;
      this.runCoinHalves += 20;
      this.coins.emitBurst(x, y, 0, 20, 0xfacc15);
      this.audio.playExamen();
    }
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.3);
    this.callbacks.onHudTick(
      this.distance,
      halvesToCoins(this.runCoinHalves),
      buildPowerUpHudState(this.activePowerUps, this.extraRemaining),
      {
        windowRemaining: this.initialBoostWindowRemaining,
        used: this.initialBoostUsed,
        boostActive: this.initialBoostVisualTimer > 0,
      },
    );
  }

  private handleCrash(obstacleZ: number): void {
    this.gameState = 'crashing';
    document.body.dataset.state = 'crashing';
    document.body.dataset.extra = 'false';
    document.body.dataset.glasses = 'true';
    document.body.dataset.magnet = 'false';
    document.body.dataset.shield = 'false';
    document.body.dataset.initialBoost = 'false';
    document.body.dataset.wallRecovery = 'false';
    document.body.dataset.wallRecoveryRemaining = '0.0';
    this.wallImpactState = createWallImpactState();
    this.extraRemaining = 0;
    this.extraVisualIntensity = 0;
    this.initialBoostVisualTimer = 0;
    this.initialBoostSpeedOffset = 0;
    this.initialBoostWindowRemaining = 0;
    this.recoverGlassesTimer = 0;
    const hostEl = this.container.parentElement ?? document.documentElement;
    hostEl.style.setProperty('--extra-intensity', '0');
    this.scenario.setFlightAtmosphere(false);
    this.characterRig.setPowerBankActive(false, 0);
    this.characterRig.setMagnetActive(false, 0);
    this.characterRig.setEl100Active(false, 0);
    this.characterRig.setDizzyActive(false, 0);
    this.camera.rotation.z = 0;
    this.crashTimer = 0;
    this.transitionTimer = 0;
    this.hitstopTimer = 0.055;
    this.cameraTrauma = 1.0;
    this.characterRig.setGlassesVisible(true);
    this.characterRig.setStumbleFlash(false);
    this.coins.emitBurst(this.playerX, Math.max(0.8, this.playerY + 0.5), obstacleZ, 24, 0xef4444);
    this.audio.playCrash();
    this.audio.setTrack('lobby');

    const finalDistance = Math.floor(this.distance);
    const durationSeconds = Math.max(0, Math.round(this.elapsedRunSeconds));
    const isNewRecord = finalDistance > this.bestDistance;
    const updatedBest = Math.max(this.bestDistance, finalDistance);
    this.bestDistance = updatedBest;

    const collectedCoins = halvesToCoins(this.runCoinHalves);
    const distanceBonusCoins = calculateDistanceBonusCoins(finalDistance);
    const totalCoinsEarned = roundUpCoinsFromHalves(this.runCoinHalves) + distanceBonusCoins;

    const scoreInput = {
      distance: finalDistance,
      collectedCoins,
      durationSeconds,
      itemsCollected: this.itemsCollected,
      powerUpsUsed: this.powerUpsUsed,
      obstaclesDodged: this.obstaclesDodged,
      stumbles: this.stumbles,
    };
    const score0To100 = calculateRunScore0To100(scoreInput);
    const isInfinito = qualifiesForInfinitoSticker(scoreInput);
    const stickerInfo = getStickerInfoForScore(score0To100, isInfinito);
    const unlockedSecret67ThisRun = qualifiesForSecret67Sticker({
      score0To100,
      isInfinito,
    });

    this.pendingRunStats = {
      runId:
        this.currentRunId ||
        `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      scenarioId: this.activeScenario,
      distance: finalDistance,
      durationSeconds,
      collectedCoins,
      distanceBonusCoins,
      totalCoinsEarned,
      bestDistance: updatedBest,
      isNewRecord,
      itemsCollected: this.itemsCollected,
      powerUpsUsed: this.powerUpsUsed,
      powerBanksUsed: this.powerBanksUsed,
      examsCollected: this.examsCollected,
      el100Collected: this.el100Collected,
      obstaclesDodged: this.obstaclesDodged,
      stumbles: this.stumbles,
      score0To100,
      stickerId: stickerInfo.stickerId,
      stickerBucket: stickerInfo.bucket,
      stickerImage: stickerInfo.imageUrl,
      stickerRankLabel: stickerInfo.rankLabel,
      uaneClassification: stickerInfo.classification,
      stickerQuote: stickerInfo.quote,
      stickerExplanation: stickerInfo.explanation,
      isInfinito,
      isNewSticker: false,
      unlockedSecret67ThisRun,
      newlyUnlockedScenarios: [],
    };

    this.callbacks.onHudTick(
      finalDistance,
      collectedCoins,
      {
        ...buildPowerUpHudState([], 0),
        wallRecoveryRemaining: 0,
        wallRecoveryDuration: WALL_RECOVERY_WINDOW_SECONDS,
      },
      {
        windowRemaining: 0,
        used: this.initialBoostUsed,
        boostActive: false,
      },
    );
    this.callbacks.onStateChange('crashing');
  }

  finishRunForTest(overrides?: {
    distance?: number;
    durationSeconds?: number;
    itemsCollected?: number;
    powerUpsUsed?: number;
    obstaclesDodged?: number;
    stumbles?: number;
    runCoins?: number;
  }): void {
    if (overrides?.distance !== undefined) this.distance = overrides.distance;
    if (overrides?.durationSeconds !== undefined) this.elapsedRunSeconds = overrides.durationSeconds;
    if (overrides?.itemsCollected !== undefined) this.itemsCollected = overrides.itemsCollected;
    if (overrides?.powerUpsUsed !== undefined) this.powerUpsUsed = overrides.powerUpsUsed;
    if (overrides?.obstaclesDodged !== undefined) this.obstaclesDodged = overrides.obstaclesDodged;
    if (overrides?.stumbles !== undefined) this.stumbles = overrides.stumbles;
    if (overrides?.runCoins !== undefined) this.runCoinHalves = Math.round(overrides.runCoins * 2);
    this.handleCrash(0);
  }

  private updateCamera(
    dt: number,
    speedBoost: boolean,
    flying: boolean,
    extraIntensity = 0,
  ): void {
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.82;
    const targetCamX = this.playerX * (isPortrait ? 0.78 : 0.65);
    const baseY = flying ? (isPortrait ? 3.55 : 3.25) : isPortrait ? 3.85 : 3.72;
    const targetCamY = baseY + this.playerY * (flying ? 0.84 : 0.6);
    const baseCamZ = isPortrait ? 6.2 : 5.35;
    const targetCamZ = flying ? baseCamZ + 2.2 : speedBoost ? baseCamZ + 0.75 : baseCamZ;
    const baseFov = isPortrait ? 68 : 58;
    const extraFovWobble = extraIntensity > 0.005 ? Math.sin(this.elapsed * 3.1) * 3.6 * extraIntensity : 0;
    const targetFov = (speedBoost ? baseFov + 8 : flying ? baseFov + 7 : baseFov) + extraFovWobble;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 9, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 9, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 7, dt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    const shake = this.cameraTrauma * this.cameraTrauma;
    const shakeX = (Math.random() - 0.5) * 0.42 * shake;
    const shakeY = (Math.random() - 0.5) * 0.34 * shake;

    this.camLookTarget.set(
      this.playerX * 0.45 + shakeX,
      (flying ? 1.15 : 1.02) + this.playerY * (flying ? 0.66 : 0.42) + shakeY,
      flying ? -14.5 : -10.5,
    );
    this.camera.lookAt(this.camLookTarget);
    this.camera.rotation.z =
      extraIntensity > 0.005 ? Math.sin(this.elapsed * 2.4) * 0.056 * extraIntensity : 0;
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleWindowBlur);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('touchstart', this.handleTouchStart);
    canvas.removeEventListener('touchmove', this.handleTouchMove);
    canvas.removeEventListener('touchend', this.handleTouchEnd);
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    for (const g of this.showcaseGeos) g.dispose();
    for (const m of this.showcaseMats) m.dispose();
    this.characterRig.dispose();
    this.scenario.dispose();
    this.constructionScene.dispose();
    this.obstacles.dispose();
    this.extraObstacles.dispose();
    this.coins.dispose();
    this.powerUps.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (canvas.parentElement) {
      canvas.parentElement.removeChild(canvas);
    }
  }
}
