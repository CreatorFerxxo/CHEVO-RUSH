import * as THREE from 'three';
import { getBuildingsForZone } from './ConstructionConfig';
import type { ProceduralTextureSet } from './ProceduralTextures';
import type { BuildingSpec, ScenarioId } from './types';

interface BuildingNode {
  spec: BuildingSpec;
  root: THREE.Group;
  hitProxy: THREE.Mesh;
  selectRing: THREE.Mesh;
  stageGroups: THREE.Group[]; // index 0 = unfinished plot, 1..5 = cumulative architectural stages
  scaffoldGroup: THREE.Group;
  currentStage: number;
  animTimer: number;
  animDuration: number;
  animTargetStage: number;
}

const SLOT_X: readonly [number, number, number] = [-4.2, 0, 4.2];
const SLOT_Z: readonly [number, number, number] = [-0.6, -2.1, -0.6];

export class ConstructionScene {
  readonly group = new THREE.Group();
  readonly hitProxies: THREE.Mesh[] = [];

  private textures: ProceduralTextureSet;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private baseGroup = new THREE.Group();
  private buildings: BuildingNode[] = [];

  private activeZone: ScenarioId = 'ruta_uane';
  private selectedBuildingId: string | null = null;
  private zoneCelebrateTimer = 0;

  // Shared Materials
  private concreteMat!: THREE.MeshStandardMaterial;
  private rebarMat!: THREE.MeshStandardMaterial;
  private coneMat!: THREE.MeshStandardMaterial;
  private redUaneMat!: THREE.MeshStandardMaterial;
  private creamWallMat!: THREE.MeshStandardMaterial;
  private brownTileMat!: THREE.MeshStandardMaterial;
  private glassGreenMat!: THREE.MeshPhysicalMaterial;
  private glassLightMat!: THREE.MeshPhysicalMaterial;
  private blackMetalMat!: THREE.MeshStandardMaterial;
  private brickMat!: THREE.MeshStandardMaterial;
  private turfMat!: THREE.MeshStandardMaterial;
  private woodMat!: THREE.MeshStandardMaterial;
  private greenLeafMat!: THREE.MeshStandardMaterial;
  private whiteBarkMat!: THREE.MeshStandardMaterial;
  private goldMat!: THREE.MeshStandardMaterial;
  private whiteMat!: THREE.MeshStandardMaterial;
  private scaffoldMat!: THREE.MeshStandardMaterial;
  private uaneSignMat!: THREE.MeshBasicMaterial;
  private oxxoSignMat!: THREE.MeshBasicMaterial;
  private cafeSignMat!: THREE.MeshBasicMaterial;
  private vendingMat!: THREE.MeshBasicMaterial;
  private skylightMat!: THREE.MeshBasicMaterial;

  constructor(textures: ProceduralTextureSet) {
    this.textures = textures;
    this.initMaterials();
    this.buildBasePlatform();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private initMaterials(): void {
    this.concreteMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }));
    this.rebarMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.65 }));
    this.coneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 }));
    this.redUaneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd63642, roughness: 0.65 }));
    this.creamWallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf2ecdf, roughness: 0.8 }));
    this.brownTileMat = this.trackMat(
      new THREE.MeshStandardMaterial({ map: this.textures.uaneBrownTileWall, color: 0xffffff, roughness: 0.7 }),
    );
    this.glassGreenMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b8e78,
        transparent: true,
        opacity: 0.68,
        roughness: 0.14,
        metalness: 0.18,
      }),
    );
    this.glassLightMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.56,
        roughness: 0.12,
        metalness: 0.15,
      }),
    );
    this.blackMetalMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.38, metalness: 0.5 }));
    this.brickMat = this.trackMat(
      new THREE.MeshStandardMaterial({ map: this.textures.uanePatioPaver, color: 0xffffff, roughness: 0.78 }),
    );
    this.turfMat = this.trackMat(
      new THREE.MeshStandardMaterial({ map: this.textures.uaneTurfField, color: 0xffffff, roughness: 0.88 }),
    );
    this.woodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb47338, roughness: 0.62 }));
    this.greenLeafMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.85 }));
    this.whiteBarkMat = this.trackMat(
      new THREE.MeshStandardMaterial({ map: this.textures.whiteBark, color: 0xffffff, roughness: 0.85 }),
    );
    this.goldMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 }));
    this.whiteMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
    this.scaffoldMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.4 }));
    this.uaneSignMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.uaneRotundaSign }));
    this.oxxoSignMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.oxxoSign }));
    this.cafeSignMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.cafeSign }));
    this.vendingMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.vendingSign }));
    this.skylightMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.uaneSkylight }));
  }

  private buildBasePlatform(): void {
    const lawn = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(11.5, 12.2, 0.36, 40)),
      this.greenLeafMat,
    );
    lawn.position.y = -0.22;
    lawn.receiveShadow = true;

    const plaza = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(13.8, 0.12, 7.6)),
      this.creamWallMat,
    );
    plaza.position.set(0, -0.02, -0.8);
    plaza.receiveShadow = true;

    // Permanent UANE campus construction backdrop fence & red banner (does not block hitProxies)
    const wallLeft = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(4.4, 2.2, 0.25)),
      this.redUaneMat,
    );
    wallLeft.position.set(-4.5, 1.1, -4.55);
    const wallRight = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(4.4, 2.2, 0.25)),
      this.redUaneMat,
    );
    wallRight.position.set(4.5, 1.1, -4.55);
    const wallCenter = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(5.2, 3.85, 0.3)),
      this.redUaneMat,
    );
    wallCenter.position.set(0, 1.92, -4.55);
    const uaneBannerSign = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(3.8, 1.18)),
      this.uaneSignMat,
    );
    uaneBannerSign.position.set(0, 3.18, -4.38);

    const coneGeo = this.trackGeo(new THREE.ConeGeometry(0.18, 0.44, 10));
    const coneOffsets: readonly [number, number][] = [
      [-6.1, 2.5],
      [-2.1, 2.5],
      [2.1, 2.5],
      [6.1, 2.5],
    ];
    for (const [cx, cz] of coneOffsets) {
      const cone = new THREE.Mesh(coneGeo, this.coneMat);
      cone.position.set(cx, 0.24, cz);
      this.baseGroup.add(cone);
    }

    this.baseGroup.add(lawn, plaza, wallLeft, wallRight, wallCenter, uaneBannerSign);
    this.group.add(this.baseGroup);
  }

  private clearBuildings(): void {
    for (const node of this.buildings) {
      this.group.remove(node.root);
    }
    this.buildings = [];
    this.hitProxies.length = 0;
  }

  loadZone(
    zoneId: ScenarioId,
    buildingStages: Record<string, number>,
    selectedId: string | null,
    titlePreviewMode = false,
  ): void {
    const specs = getBuildingsForZone(zoneId);
    const hasBuiltStage = specs.some((spec) => Math.floor(buildingStages[spec.id] ?? 0) > 0);
    if (titlePreviewMode && !hasBuiltStage) {
      this.activeZone = zoneId;
      this.selectedBuildingId = null;
      this.group.visible = false;
      this.baseGroup.visible = false;
      return;
    }

    this.group.visible = true;
    this.baseGroup.visible = !titlePreviewMode;

    const rebuildNeeded = this.activeZone !== zoneId || this.buildings.length === 0;
    this.activeZone = zoneId;
    this.selectedBuildingId = selectedId;

    if (rebuildNeeded) {
      this.clearBuildings();
      specs.forEach((spec, idx) => {
        const node = this.createBuildingNode(spec, idx);
        this.buildings.push(node);
        this.group.add(node.root);
        this.hitProxies.push(node.hitProxy);
      });
    }

    for (const node of this.buildings) {
      const stage = Math.max(0, Math.min(5, Math.floor(buildingStages[node.spec.id] ?? 0)));
      if (node.animTimer <= 0) {
        node.currentStage = stage;
        this.applyStageVisibility(node, stage, titlePreviewMode);
      }
      node.selectRing.visible = !titlePreviewMode && node.spec.id === this.selectedBuildingId;
    }
  }

  setSelectedBuilding(buildingId: string | null): void {
    this.selectedBuildingId = buildingId;
    for (const node of this.buildings) {
      node.selectRing.visible = node.spec.id === buildingId;
    }
  }

  hasSelectedBuilding(): boolean {
    return this.selectedBuildingId !== null && this.buildings.some((b) => b.spec.id === this.selectedBuildingId);
  }

  getSelectedBuildingWorldFocus(): { x: number; y: number; z: number } {
    const node = this.buildings.find((b) => b.spec.id === this.selectedBuildingId);
    if (!node) return { x: 0, y: 1.5, z: -1.1 };
    return {
      x: node.root.position.x * 0.72,
      y: 1.65,
      z: node.root.position.z,
    };
  }

  triggerBuildAnimation(buildingId: string, newStage: number, durationSec: number, zoneCompleted: boolean): void {
    const node = this.buildings.find((b) => b.spec.id === buildingId);
    if (!node) return;
    node.currentStage = newStage;
    node.animTargetStage = newStage;
    node.animDuration = Math.max(0.2, durationSec);
    node.animTimer = node.animDuration;
    this.applyStageVisibility(node, newStage);
    if (zoneCompleted) {
      this.zoneCelebrateTimer = 3.4;
    }
  }

  finishAllAnimationsImmediate(): void {
    for (const node of this.buildings) {
      node.animTimer = 0;
      node.scaffoldGroup.visible = false;
      this.applyStageVisibility(node, node.currentStage);
      for (const g of node.stageGroups) {
        g.scale.set(1, 1, 1);
      }
    }
    this.zoneCelebrateTimer = 0;
  }

  update(dt: number, elapsed: number): void {
    if (this.zoneCelebrateTimer > 0) {
      this.zoneCelebrateTimer = Math.max(0, this.zoneCelebrateTimer - dt);
    }

    for (const node of this.buildings) {
      if (node.selectRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 4.5) * 0.04;
        node.selectRing.scale.set(pulse, pulse, 1);
      }

      if (node.animTimer > 0) {
        node.animTimer = Math.max(0, node.animTimer - dt);
        const progress = 1 - node.animTimer / node.animDuration;
        node.scaffoldGroup.visible = progress < 0.78;
        node.scaffoldGroup.position.y = Math.sin(elapsed * 22) * 0.06;

        const activeGroup = node.stageGroups[node.animTargetStage];
        if (activeGroup) {
          const pop = Math.min(1, progress * 1.45);
          const easeOut = 1 - Math.pow(1 - pop, 3);
          activeGroup.scale.set(easeOut, 0.35 + 0.65 * easeOut, easeOut);
        }

        if (node.animTimer <= 0) {
          node.scaffoldGroup.visible = false;
          if (activeGroup) activeGroup.scale.set(1, 1, 1);
        }
      }
    }
  }

  private applyStageVisibility(node: BuildingNode, stage: number, hideUnbuiltPlot = false): void {
    node.stageGroups[0].visible = !hideUnbuiltPlot && stage === 0;
    for (let s = 1; s <= 5; s++) {
      node.stageGroups[s].visible = stage >= s;
      if (node.animTimer <= 0) {
        node.stageGroups[s].scale.set(1, 1, 1);
      }
    }
  }

  private createBuildingNode(spec: BuildingSpec, index: number): BuildingNode {
    const root = new THREE.Group();
    root.position.set(SLOT_X[spec.slotIndex], 0.05, SLOT_Z[spec.slotIndex]);

    const selectRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(1.75, 1.98, 32)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          side: THREE.DoubleSide,
        }),
      ),
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.03;
    selectRing.visible = false;
    root.add(selectRing);

    const hitProxy = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(3.4, 4.6, 3.4)),
      this.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
    );
    hitProxy.position.y = 2.0;
    hitProxy.userData = { buildingId: spec.id, index };
    root.add(hitProxy);

    const scaffoldGroup = new THREE.Group();
    for (const sx of [-1.25, 1.25]) {
      for (const sz of [-1.05, 1.05]) {
        const pole = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6)), this.scaffoldMat);
        pole.position.set(sx, 1.4, sz);
        scaffoldGroup.add(pole);
      }
    }
    const barF = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 0.07, 0.07)), this.scaffoldMat);
    barF.position.set(0, 2.1, 1.05);
    const barB = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 0.07, 0.07)), this.scaffoldMat);
    barB.position.set(0, 2.1, -1.05);
    scaffoldGroup.add(barF, barB);
    scaffoldGroup.visible = false;
    root.add(scaffoldGroup);

    const stageGroups: THREE.Group[] = [];
    for (let i = 0; i <= 5; i++) {
      const g = new THREE.Group();
      stageGroups.push(g);
      root.add(g);
    }

    const lotPad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.9, 0.08, 2.6)), this.concreteMat);
    lotPad.position.y = 0.04;
    for (const [cx, cz] of [
      [-1.05, 0.95],
      [1.05, 0.95],
      [-1.05, -0.95],
      [1.05, -0.95],
    ]) {
      const cone = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.16, 0.42, 10)), this.coneMat);
      cone.position.set(cx, 0.25, cz);
      stageGroups[0].add(cone);
    }
    stageGroups[0].add(lotPad);

    this.populateBuildingStages(spec, stageGroups);

    return {
      spec,
      root,
      hitProxy,
      selectRing,
      stageGroups,
      scaffoldGroup,
      currentStage: 0,
      animTimer: 0,
      animDuration: 1.8,
      animTargetStage: 0,
    };
  }

  private populateBuildingStages(spec: BuildingSpec, stages: THREE.Group[]): void {
    const id = spec.id;

    // ---------------------------------------------------------
    // ZONA 1: RUTA UANE
    // ---------------------------------------------------------
    if (id === 'ruta_rotonda') {
      const base = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.45, 1.55, 0.24, 22)), this.concreteMat);
      base.position.y = 0.12;
      stages[1].add(base);
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6)), this.rebarMat);
        bar.position.set(Math.cos(ang) * 1.15, 0.55, Math.sin(ang) * 1.15);
        stages[1].add(bar);
      }

      const core = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 3.1, 12)), this.creamWallMat);
      core.position.y = 1.65;
      stages[2].add(core);
      for (let st = 0; st < 8; st++) {
        const ang = st * 0.65;
        const step = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 0.08, 0.26)), this.rebarMat);
        step.position.set(Math.cos(ang) * 0.55, 0.4 + st * 0.34, Math.sin(ang) * 0.55);
        step.rotation.y = -ang;
        stages[2].add(step);
      }

      const glassTower = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.22, 1.22, 2.95, 24)), this.glassGreenMat);
      glassTower.position.y = 1.65;
      const wing = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.35, 2.7, 1.2)), this.creamWallMat);
      wing.position.set(1.35, 1.45, -0.4);
      stages[3].add(glassTower, wing);

      const redCrown = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.32, 1.32, 0.65, 24)), this.redUaneMat);
      redCrown.position.y = 3.38;
      const wingRoof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.45, 0.36, 1.3)), this.redUaneMat);
      wingRoof.position.set(1.35, 2.95, -0.4);
      const doorFrame = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.9, 1.05, 0.16)), this.blackMetalMat);
      doorFrame.position.set(0, 0.72, 1.22);
      stages[4].add(redCrown, wingRoof, doorFrame);

      const signBand = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(1.15, 0.36)), this.uaneSignMat);
      signBand.position.set(0, 3.4, 1.33);
      const crest = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), this.goldMat);
      crest.position.set(0, 4.05, 0);
      const stepRing = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.7, 1.85, 0.12, 24)), this.brickMat);
      stepRing.position.y = 0.06;
      stages[5].add(signBand, crest, stepRing);
      return;
    }

    if (id === 'ruta_andador') {
      const pad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.9, 0.12, 2.5)), this.concreteMat);
      pad.position.y = 0.06;
      stages[1].add(pad);

      const paver = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.85, 0.14, 2.4)), this.brickMat);
      paver.position.y = 0.1;
      const lamp = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 8)), this.blackMetalMat);
      lamp.position.set(-1.1, 1.0, 0.75);
      const globe = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), this.goldMat);
      globe.position.set(-1.1, 2.02, 0.75);
      stages[2].add(paver, lamp, globe);

      // Café Azúcar Morena stand
      const cafeBox = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.1, 1.2, 0.9)), this.woodMat);
      cafeBox.position.set(-0.55, 0.72, -0.35);
      const cafeBanner = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(1.05, 0.38)), this.cafeSignMat);
      cafeBanner.position.set(-0.55, 1.22, 0.12);
      stages[3].add(cafeBox, cafeBanner);

      // OXXO Smart kiosk
      const oxxoBox = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.25, 1.4, 0.95)), this.creamWallMat);
      oxxoBox.position.set(0.68, 0.82, -0.4);
      const oxxoSign = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(1.22, 0.42)), this.oxxoSignMat);
      oxxoSign.position.set(0.68, 1.38, 0.09);
      stages[4].add(oxxoBox, oxxoSign);

      // Escultura de Corazón Rojo de tapitas
      const hLobeL = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.28, 12, 10)), this.redUaneMat);
      hLobeL.position.set(-0.14, 0.85, 0.65);
      const hLobeR = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.28, 12, 10)), this.redUaneMat);
      hLobeR.position.set(0.14, 0.85, 0.65);
      const hTip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.36, 0.56, 12)), this.redUaneMat);
      hTip.rotation.x = Math.PI;
      hTip.position.set(0, 0.52, 0.65);
      stages[5].add(hLobeL, hLobeR, hTip);
      return;
    }

    if (id === 'ruta_portico') {
      const slab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.9, 0.14, 2.5)), this.concreteMat);
      slab.position.y = 0.07;
      stages[1].add(slab);

      for (const cx of [-1.05, 1.05]) {
        const col = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.34, 2.25, 0.34)), this.redUaneMat);
        col.position.set(cx, 1.2, 0.75);
        stages[2].add(col);
      }
      const bldg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 2.2, 1.4)), this.creamWallMat);
      bldg.position.set(0, 1.2, -0.45);
      const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 0.28, 2.3)), this.creamWallMat);
      roof.position.set(0, 2.42, 0);
      stages[3].add(bldg, roof);

      const glassDoor = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.1, 1.5, 0.14)), this.glassLightMat);
      glassDoor.position.set(0, 0.9, 0.28);
      const winBand = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.2, 0.52, 0.14)), this.blackMetalMat);
      winBand.position.set(0, 1.88, 0.28);
      stages[4].add(glassDoor, winBand);

      const topRed = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.88, 0.34, 2.38)), this.redUaneMat);
      topRed.position.set(0, 2.7, 0);
      const crest = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), this.goldMat);
      crest.position.set(0, 3.25, 0);
      stages[5].add(topRed, crest);
      return;
    }

    // ---------------------------------------------------------
    // ZONA 2: OASIS UNIVERSITARIO
    // ---------------------------------------------------------
    if (id === 'oasis_plazoleta') {
      const base = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.9, 0.12, 2.5)), this.concreteMat);
      base.position.y = 0.06;
      stages[1].add(base);

      const turf = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.85, 0.14, 2.4)), this.turfMat);
      turf.position.y = 0.12;
      const paverCenter = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.5, 0.16, 1.5)), this.brickMat);
      paverCenter.position.y = 0.14;
      stages[2].add(turf, paverCenter);

      // Circular black picnic table & seats
      const tblTop = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18)), this.blackMetalMat);
      tblTop.position.set(0, 0.72, 0);
      const tblLeg = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 8)), this.blackMetalMat);
      tblLeg.position.set(0, 0.45, 0);
      stages[3].add(tblTop, tblLeg);

      for (const ang of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        const seat = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12)), this.blackMetalMat);
        seat.position.set(Math.cos(ang) * 0.78, 0.48, Math.sin(ang) * 0.78);
        stages[4].add(seat);
      }

      const pole = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8)), this.whiteMat);
      pole.position.set(0, 1.5, 0);
      const canopy = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.15, 0.45, 10)), this.redUaneMat);
      canopy.position.set(0, 2.35, 0);
      stages[5].add(pole, canopy);
      return;
    }

    if (id === 'oasis_vending') {
      const pad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 0.14, 2.3)), this.concreteMat);
      pad.position.y = 0.07;
      stages[1].add(pad);

      const shelter = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.4, 2.0, 0.3)), this.creamWallMat);
      shelter.position.set(0, 1.1, -0.8);
      const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.7, 0.18, 1.9)), this.redUaneMat);
      roof.position.set(0, 2.2, -0.1);
      stages[2].add(shelter, roof);

      // Two GA Vending machines
      for (const vx of [-0.6, 0.6]) {
        const vm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.85, 1.7, 0.72)), this.vendingMat);
        vm.position.set(vx, 0.98, -0.2);
        stages[3].add(vm);
      }

      const chargyStand = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 1.35, 0.35)), this.blackMetalMat);
      chargyStand.position.set(0, 0.8, 0.65);
      const led = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.38)), this.glassLightMat);
      led.position.set(0, 1.25, 0.65);
      stages[4].add(chargyStand, led);

      const star = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), this.goldMat);
      star.position.set(0, 2.65, 0);
      stages[5].add(star);
      return;
    }

    if (id === 'oasis_arboleda') {
      const pitL = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.65, 0.72, 0.16, 14)), this.concreteMat);
      pitL.position.set(-0.9, 0.08, 0);
      const pitR = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.65, 0.72, 0.16, 14)), this.concreteMat);
      pitR.position.set(0.9, 0.08, 0);
      stages[1].add(pitL, pitR);

      // Whitewashed-base campus tree trunks
      const trunkL = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 2.1, 10)), this.whiteBarkMat);
      trunkL.position.set(-0.9, 1.15, 0);
      const trunkR = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 2.1, 10)), this.whiteBarkMat);
      trunkR.position.set(0.9, 1.15, 0);
      stages[2].add(trunkL, trunkR);

      // Leafy green tree canopies
      const crownL = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.85, 0)), this.greenLeafMat);
      crownL.position.set(-0.9, 2.35, 0);
      const crownR = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.85, 0)), this.greenLeafMat);
      crownR.position.set(0.9, 2.35, 0);
      stages[3].add(crownL, crownR);

      // Elevated wooden walkway bridge connecting tree canopies
      const skyBridge = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.1, 0.16, 0.85)), this.woodMat);
      skyBridge.position.set(0, 1.85, 0);
      stages[4].add(skyBridge);

      const crest = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), this.goldMat);
      crest.position.set(0, 3.05, 0);
      stages[5].add(crest);
      return;
    }

    // ---------------------------------------------------------
    // ZONA 3: ZONA ACADÉMICA
    // ---------------------------------------------------------
    const slab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 0.16, 2.4)), this.concreteMat);
    slab.position.y = 0.08;
    stages[1].add(slab);

    for (const cx of [-1.1, 1.1]) {
      for (const cz of [-0.9, 0.9]) {
        const col = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.24, 2.1, 0.24)),
          id === 'academica_circulacion' ? this.blackMetalMat : this.redUaneMat,
        );
        col.position.set(cx, 1.15, cz);
        stages[2].add(col);
      }
    }

    const backWall = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.45, 2.15, 0.22)), this.brownTileMat);
    backWall.position.set(0, 1.2, -0.95);
    const roof = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(2.75, 0.24, 2.35)),
      id === 'academica_atrio' ? this.skylightMat : this.creamWallMat,
    );
    roof.position.set(0, 2.32, 0);
    stages[3].add(backWall, roof);

    if (id === 'academica_circulacion') {
      for (let st = 0; st < 5; st++) {
        const step = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.4, 0.24, 0.36)), this.creamWallMat);
        step.position.set(-0.3, 0.25 + st * 0.26, 0.7 - st * 0.34);
        const tread = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.42, 0.05, 0.14)), this.blackMetalMat);
        tread.position.set(-0.3, 0.39 + st * 0.26, 0.84 - st * 0.34);
        stages[4].add(step, tread);
      }
      const lockers = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 1.65, 1.45)), this.concreteMat);
      lockers.position.set(0.85, 0.96, 0);
      stages[4].add(lockers);
    } else if (id === 'academica_aulas') {
      const door = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.7, 1.55, 0.26)), this.woodMat);
      door.position.set(-0.62, 0.92, -0.92);
      const board = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.15, 0.72, 0.1)), this.whiteMat);
      board.position.set(0.45, 1.45, -0.82);
      const desk = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.95, 0.12, 0.55)), this.woodMat);
      desk.position.set(0.1, 0.65, 0.45);
      stages[4].add(door, board, desk);
    } else {
      // Atrio 2nd-floor balcony + rail
      const balcony = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.5, 0.22, 0.8)), this.creamWallMat);
      balcony.position.set(0, 1.55, -0.6);
      const rail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.5, 0.08, 0.08)), this.rebarMat);
      rail.position.set(0, 2.0, -0.24);
      stages[4].add(balcony, rail);
    }

    const fascia = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.85, 0.35, 2.45)), this.redUaneMat);
    fascia.position.set(0, 2.58, 0);
    const badge = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), this.goldMat);
    badge.position.set(0, 3.18, 0);
    stages[5].add(fascia, badge);
  }

  dispose(): void {
    this.clearBuildings();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
