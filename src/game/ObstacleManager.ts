import * as THREE from 'three';
import type { ProceduralTextureSet } from './ProceduralTextures';
import {
  DEFAULT_RAMP_LENGTH,
  ELEVATED_DECK_Y,
  LANE_X,
  TRUCK_HEIGHT,
  TRUCK_LENGTH,
  boundsOverlapWithPadding,
  boxesIntersect,
  calculateSpawnSpacing,
  generateObstaclePattern,
  getObstacleBounds,
  getRampSurfaceYAtProgress,
} from './rules';
import type { Box3Bounds, LaneIndex, ObstacleType, ScenarioId } from './types';

export interface ActiveObstacle {
  active: boolean;
  type: ObstacleType;
  lane: LaneIndex;
  z: number;
  elevatedLength: number;
  startY: number;
  endY: number;
  rampLength: number;
  baseY: number;
  walkableRoof: boolean;
  countedDodged: boolean;
  glanced: boolean;
  mesh: THREE.Group;
}

export interface SpawnedPieceSummary {
  type: ObstacleType;
  lane: LaneIndex;
  z: number;
  elevatedLength: number;
  startY: number;
  endY: number;
  rampLength: number;
  baseY: number;
  walkableRoof: boolean;
}

const POOL_SIZE_PER_TYPE = 8;
const BASE_RAMP_HYPOT = Math.hypot(DEFAULT_RAMP_LENGTH, ELEVATED_DECK_Y);
const BASE_DECK_LEN = 18;

export class ObstacleManager {
  readonly group = new THREE.Group();
  private pool: ActiveObstacle[] = [];
  private materials: THREE.Material[] = [];
  private distanceToNextSpawn = 0;
  private rampCooldownMeters = 0;
  private isFirstSpawn = true;

  constructor(textures: ProceduralTextureSet) {
    const cardboardMat = new THREE.MeshStandardMaterial({ color: 0xc28e5c, roughness: 0.85 });
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a5b25, roughness: 0.68 });
    const logBarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const logHeartwoodMat = new THREE.MeshStandardMaterial({ color: 0xd6a873, roughness: 0.72 });
    const logRingMat = new THREE.MeshStandardMaterial({ color: 0x8c5b32, roughness: 0.78 });
    const deckRailMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.82 });
    const barkMat = new THREE.MeshStandardMaterial({
      map: textures.whiteBark,
      color: 0xffffff,
      roughness: 0.85,
    });
    const metalDarkMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.42,
      metalness: 0.5,
    });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const yellowWarnMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const deskBookMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
    const truckNavyMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.4,
      metalness: 0.25,
    });
    const truckBlueMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.38,
      metalness: 0.22,
    });
    const truckRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.42,
      metalness: 0.18,
    });
    const truckGlassMat = new THREE.MeshStandardMaterial({
      color: 0xbfe3ff,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.34,
    });
    const truckCabInteriorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
    });
    const truckRimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.78,
    });
    const truckLogoMat = new THREE.MeshBasicMaterial({ map: textures.uaneTruckLogo });
    const driverSkinMat = new THREE.MeshStandardMaterial({ color: 0xdfab84, roughness: 0.7 });
    const driverHairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const turnSignalMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.35,
    });

    this.materials.push(
      cardboardMat,
      tapeMat,
      woodMat,
      logBarkMat,
      logHeartwoodMat,
      logRingMat,
      deckRailMat,
      leafMat,
      barkMat,
      metalDarkMat,
      coneMat,
      whiteMat,
      yellowWarnMat,
      deskBookMat,
      truckNavyMat,
      truckBlueMat,
      truckRedMat,
      truckGlassMat,
      truckCabInteriorMat,
      truckRimMat,
      truckLogoMat,
      driverSkinMat,
      driverHairMat,
      headlightMat,
      turnSignalMat,
      taillightMat,
      shadowMat,
    );

    const buildBox = (): THREE.Group => {
      const g = new THREE.Group();
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 0.95), cardboardMat);
      lower.position.y = 0.325;
      lower.castShadow = true;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.45, 0.72), cardboardMat);
      upper.position.set(0.06, 0.875, 0);
      upper.rotation.y = 0.14;
      upper.castShadow = true;
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.97), tapeMat);
      tape.position.y = 0.325;
      g.add(lower, upper, tape);
      return g;
    };

    const buildBench = (): THREE.Group => {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 0.72), woodMat);
      seat.position.y = 0.56;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.3, 0.1), metalDarkMat);
      back.position.set(0, 0.82, -0.31);
      back.castShadow = true;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.66), metalDarkMat);
      legL.position.set(-0.62, 0.28, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.66), metalDarkMat);
      legR.position.set(0.62, 0.28, 0);
      g.add(seat, back, legL, legR);
      return g;
    };

    const buildCone = (): THREE.Group => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), coneMat);
      base.position.y = 0.04;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 16), coneMat);
      body.position.y = 0.48;
      body.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.18, 16), whiteMat);
      stripe.position.y = 0.48;
      g.add(base, body, stripe);
      return g;
    };

    const buildBarrier = (): THREE.Group => {
      const g = new THREE.Group();
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.05, 10), metalDarkMat);
      postL.position.set(-0.76, 1.025, 0);
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.05, 10), metalDarkMat);
      postR.position.set(0.76, 1.025, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.38, 0.18), yellowWarnMat);
      bar.position.y = 1.48;
      bar.castShadow = true;
      const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.2), metalDarkMat);
      stripe1.position.set(-0.42, 1.48, 0);
      const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.2), metalDarkMat);
      stripe2.position.set(0.42, 1.48, 0);
      const topSign = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 0.12), coneMat);
      topSign.position.y = 1.88;
      g.add(postL, postR, bar, stripe1, stripe2, topSign);
      return g;
    };

    const buildDesk = (): THREE.Group => {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.15, 0.92), metalDarkMat);
      frame.position.y = 0.575;
      frame.castShadow = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 1.06), woodMat);
      top.position.y = 1.21;
      top.castShadow = true;
      const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.52), deskBookMat);
      book1.position.set(-0.18, 1.39, 0);
      const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.48), coneMat);
      book2.position.set(0.22, 1.63, 0.04);
      book2.rotation.y = -0.2;
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.16), metalDarkMat);
      monitor.position.set(0, 1.92, -0.1);
      g.add(frame, top, book1, book2, monitor);
      return g;
    };

    const buildTruck = (): THREE.Group => {
      const g = new THREE.Group();

      // Main cargo box (red & blue UANE institutional livery)
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.88, 6.2), truckBlueMat);
      cargo.position.set(0, 1.38, -1.2);
      cargo.castShadow = true;
      cargo.receiveShadow = true;

      const cargoLowerRed = new THREE.Mesh(new THREE.BoxGeometry(1.59, 0.56, 6.22), truckRedMat);
      cargoLowerRed.position.set(0, 0.74, -1.2);

      const cargoTopRed = new THREE.Mesh(new THREE.BoxGeometry(1.59, 0.22, 6.22), truckRedMat);
      cargoTopRed.position.set(0, 2.21, -1.2);

      const cargoWhiteTrim = new THREE.Mesh(new THREE.BoxGeometry(1.605, 0.08, 6.22), whiteMat);
      cargoWhiteTrim.position.set(0, 1.04, -1.2);

      // Visible UANE Logo panels on Left, Right, and Rear of cargo box
      const sideLogoGeo = new THREE.PlaneGeometry(2.7, 0.96);
      const sideLogoL = new THREE.Mesh(sideLogoGeo, truckLogoMat);
      sideLogoL.position.set(-0.805, 1.62, -1.2);
      sideLogoL.rotation.y = -Math.PI / 2;

      const sideLogoR = new THREE.Mesh(sideLogoGeo, truckLogoMat);
      sideLogoR.position.set(0.805, 1.62, -1.2);
      sideLogoR.rotation.y = Math.PI / 2;

      const rearLogo = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.52), truckLogoMat);
      rearLogo.position.set(0, 1.68, -4.315);
      rearLogo.rotation.y = Math.PI;

      // Front cab (+Z facing Chevo): hollow cockpit so driver & steering wheel are clearly visible
      const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 2.25), truckRedMat);
      cabBase.position.set(0, 0.86, 3.05);
      cabBase.castShadow = true;
      cabBase.receiveShadow = true;

      const cabHood = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 0.92), truckBlueMat);
      cabHood.position.set(0, 1.28, 3.74);

      const cabBackWall = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.96, 0.24), truckNavyMat);
      cabBackWall.position.set(0, 1.72, 2.04);

      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.24, 2.08), truckBlueMat);
      cabRoof.position.set(0, 2.18, 3.04);
      cabRoof.castShadow = true;

      // Front overhead visor + UANE institutional front logo above windshield
      const frontVisor = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.3, 0.22), truckRedMat);
      frontVisor.position.set(0, 2.14, 4.04);

      const frontLogo = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.28), truckLogoMat);
      frontLogo.position.set(0, 2.14, 4.165);

      // A-Pillars & B-Pillars framing windshield and side windows
      for (const side of [-1, 1]) {
        const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.84, 0.12), truckNavyMat);
        aPillar.position.set(side * 0.7, 1.68, 3.92);
        aPillar.rotation.x = -0.18;
        const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.84, 0.16), truckNavyMat);
        bPillar.position.set(side * 0.7, 1.68, 2.55);
        const sideMirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.04), metalDarkMat);
        sideMirrorArm.position.set(side * 0.79, 1.72, 3.78);
        const sideMirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.1), metalDarkMat);
        sideMirror.position.set(side * 0.83, 1.72, 3.8);
        g.add(aPillar, bPillar, sideMirrorArm, sideMirror);
      }

      // Translucent front windshield & side cab windows revealing the driver inside
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.74, 0.05), truckGlassMat);
      windshield.position.set(0, 1.68, 3.94);
      windshield.rotation.x = -0.18;

      const sideWindowGeo = new THREE.BoxGeometry(0.04, 0.66, 1.24);
      const sideWinL = new THREE.Mesh(sideWindowGeo, truckGlassMat);
      sideWinL.position.set(-0.71, 1.69, 3.24);
      const sideWinR = new THREE.Mesh(sideWindowGeo, truckGlassMat);
      sideWinR.position.set(0.71, 1.69, 3.24);

      // Cab interior: dashboard, seats, steering wheel & natural UANE driver behind windshield
      const dashboard = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.28, 0.44), truckCabInteriorMat);
      dashboard.position.set(0, 1.32, 3.68);

      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.42), truckCabInteriorMat);
      seatBase.position.set(-0.28, 1.28, 3.04);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), truckCabInteriorMat);
      seatBack.position.set(-0.28, 1.56, 2.84);

      const passengerSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.36), truckCabInteriorMat);
      passengerSeat.position.set(0.32, 1.42, 2.98);

      const steeringWheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.026, 8, 16),
        metalDarkMat,
      );
      steeringWheel.position.set(-0.28, 1.48, 3.48);
      steeringWheel.rotation.x = -0.58;

      // Driver figure seated naturally on driver side (-0.28) facing +Z
      const driverGroup = new THREE.Group();
      driverGroup.position.set(-0.28, 1.32, 3.08);
      const driverTorso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.22), truckBlueMat);
      driverTorso.position.set(0, 0.24, 0);
      const driverCollar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.23), truckRedMat);
      driverCollar.position.set(0, 0.42, 0.01);
      const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), driverSkinMat);
      driverHead.position.set(0, 0.58, 0.03);
      const driverHair = new THREE.Mesh(
        new THREE.SphereGeometry(0.146, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        driverHairMat,
      );
      driverHair.position.set(0, 0.59, 0.02);
      const driverCapBrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.16), truckRedMat);
      driverCapBrim.position.set(0, 0.65, 0.15);
      const eyeGeo = new THREE.SphereGeometry(0.02, 6, 6);
      const eyeL = new THREE.Mesh(eyeGeo, driverHairMat);
      eyeL.position.set(-0.048, 0.58, 0.155);
      const eyeR = new THREE.Mesh(eyeGeo, driverHairMat);
      eyeR.position.set(0.048, 0.58, 0.155);
      const armGeo = new THREE.BoxGeometry(0.09, 0.09, 0.34);
      const armL = new THREE.Mesh(armGeo, truckBlueMat);
      armL.position.set(-0.16, 0.28, 0.2);
      armL.rotation.x = 0.22;
      const armR = new THREE.Mesh(armGeo, truckBlueMat);
      armR.position.set(0.16, 0.28, 0.2);
      armR.rotation.x = 0.22;
      driverGroup.add(
        driverTorso,
        driverCollar,
        driverHead,
        driverHair,
        driverCapBrim,
        eyeL,
        eyeR,
        armL,
        armR,
      );

      // Front grille, radiator slats, bumper, headlights & rear taillights
      const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.1), metalDarkMat);
      grilleFrame.position.set(0, 0.86, 4.18);
      for (const gx of [-0.36, -0.18, 0, 0.18, 0.36]) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.03), truckRimMat);
        slat.position.set(gx, 0.86, 4.23);
        g.add(slat);
      }

      const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.22, 0.22), truckNavyMat);
      frontBumper.position.set(0, 0.48, 4.22);
      const licensePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.04), whiteMat);
      licensePlate.position.set(0, 0.48, 4.33);

      for (const side of [-1, 1]) {
        const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), headlightMat);
        headlight.position.set(side * 0.58, 0.86, 4.19);
        const turnLight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.08), turnSignalMat);
        turnLight.position.set(side * 0.72, 0.86, 4.19);
        const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), taillightMat);
        tailLight.position.set(side * 0.56, 0.72, -4.31);
        g.add(headlight, turnLight, tailLight);
      }

      // Chassis, Wheel Arches & Roof Deck
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 8.4), metalDarkMat);
      chassis.position.set(0, 0.42, -0.05);

      const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 8.35), yellowWarnMat);
      roofDeck.position.set(0, TRUCK_HEIGHT - 0.04, -0.1);
      roofDeck.receiveShadow = true;

      // 6 Realistic Wheels (front steer + dual rear axles) with metallic silver rims
      const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 16);
      wheelGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
      rimGeo.rotateZ(Math.PI / 2);
      for (const side of [-0.74, 0.74]) {
        for (const wz of [-3.35, -2.4, 3.2]) {
          const wheel = new THREE.Mesh(wheelGeo, metalDarkMat);
          wheel.position.set(side, 0.38, wz);
          const rim = new THREE.Mesh(rimGeo, truckRimMat);
          rim.position.set(side, 0.38, wz);
          g.add(wheel, rim);
        }
      }

      g.add(
        cargo,
        cargoLowerRed,
        cargoTopRed,
        cargoWhiteTrim,
        sideLogoL,
        sideLogoR,
        rearLogo,
        cabBase,
        cabHood,
        cabBackWall,
        cabRoof,
        frontVisor,
        frontLogo,
        windshield,
        sideWinL,
        sideWinR,
        dashboard,
        seatBase,
        seatBack,
        passengerSeat,
        steeringWheel,
        driverGroup,
        grilleFrame,
        frontBumper,
        licensePlate,
        chassis,
        roofDeck,
      );
      return g;
    };

    const buildTreeRamp = (): THREE.Group => {
      const g = new THREE.Group();
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.16, BASE_RAMP_HYPOT), woodMat);
      plank.castShadow = true;
      plank.receiveShadow = true;

      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, BASE_RAMP_HYPOT), deckRailMat);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, BASE_RAMP_HYPOT), deckRailMat);

      const yellowStripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.35), yellowWarnMat);
      yellowStripe.position.set(0, 0.09, 3.35);

      g.userData.rampParts = { plank, railL, railR, yellowStripe };
      g.add(plank, railL, railR, yellowStripe);
      return g;
    };

    const buildTreeDeck = (): THREE.Group => {
      const g = new THREE.Group();
      const platform = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.22, BASE_DECK_LEN), woodMat);
      platform.position.set(0, ELEVATED_DECK_Y - 0.11, -BASE_DECK_LEN * 0.5);
      platform.receiveShadow = true;
      platform.castShadow = true;
      g.add(platform);

      const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, BASE_DECK_LEN), deckRailMat);
      curbL.position.set(-0.82, ELEVATED_DECK_Y + 0.06, -BASE_DECK_LEN * 0.5);
      const curbR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, BASE_DECK_LEN), deckRailMat);
      curbR.position.set(0.82, ELEVATED_DECK_Y + 0.06, -BASE_DECK_LEN * 0.5);
      g.add(curbL, curbR);

      const supports: {
        fracZ: number;
        trunkL: THREE.Mesh;
        trunkR: THREE.Mesh;
        leafL: THREE.Mesh;
        leafR: THREE.Mesh;
      }[] = [];
      for (let idx = 0; idx < 7; idx++) {
        const fracZ = (idx + 0.5) / 7;
        const zPos = -fracZ * BASE_DECK_LEN;
        const trunkL = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, ELEVATED_DECK_Y + 0.3, 8),
          barkMat,
        );
        trunkL.position.set(-0.92, (ELEVATED_DECK_Y + 0.3) * 0.5, zPos);
        const trunkR = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, ELEVATED_DECK_Y + 0.3, 8),
          barkMat,
        );
        trunkR.position.set(0.92, (ELEVATED_DECK_Y + 0.3) * 0.5, zPos);
        const leafL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafMat);
        leafL.position.set(-1.12, ELEVATED_DECK_Y - 0.2, zPos);
        const leafR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafMat);
        leafR.position.set(1.12, ELEVATED_DECK_Y - 0.2, zPos);
        g.add(trunkL, trunkR, leafL, leafR);
        supports.push({ fracZ, trunkL, trunkR, leafL, leafR });
      }

      g.userData.deckParts = { platform, curbL, curbR, supports };
      return g;
    };

    const buildLog = (): THREE.Group => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.56, 14), logBarkMat);
      trunk.rotation.z = Math.PI / 2;
      trunk.position.y = 0.34;
      trunk.castShadow = true;
      trunk.receiveShadow = true;

      for (const side of [-1, 1]) {
        const endGrain = new THREE.Mesh(
          new THREE.CylinderGeometry(0.285, 0.285, 0.04, 14),
          logHeartwoodMat,
        );
        endGrain.rotation.z = Math.PI / 2;
        endGrain.position.set(side * 0.775, 0.34, 0);
        const innerRing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.048, 12),
          logRingMat,
        );
        innerRing.rotation.z = Math.PI / 2;
        innerRing.position.set(side * 0.778, 0.34, 0);
        g.add(endGrain, innerRing);
      }

      for (const bx of [-0.42, 0.15, 0.48]) {
        const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.024, 6, 14), logRingMat);
        ridge.rotation.y = Math.PI / 2;
        ridge.position.set(bx, 0.34, 0);
        g.add(ridge);
      }
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.32, 8), logBarkMat);
      branch.position.set(-0.28, 0.62, 0.12);
      branch.rotation.z = 0.42;
      branch.rotation.x = 0.28;
      branch.castShadow = true;
      const sprout = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), leafMat);
      sprout.position.set(-0.36, 0.77, 0.18);
      g.add(trunk, branch, sprout);
      return g;
    };

    const builders: Record<ObstacleType, () => THREE.Group> = {
      log: buildLog,
      box: buildBox,
      bench: buildBench,
      cone: buildCone,
      barrier: buildBarrier,
      desk: buildDesk,
      truck: buildTruck,
      tree_ramp: buildTreeRamp,
      tree_deck: buildTreeDeck,
    };

    const types: ObstacleType[] = [
      'log',
      'box',
      'bench',
      'cone',
      'barrier',
      'desk',
      'truck',
      'tree_ramp',
      'tree_deck',
    ];
    for (const type of types) {
      const poolCount =
        type === 'tree_ramp'
          ? 12
          : type === 'tree_deck'
            ? 8
            : type === 'log'
              ? 12
              : type === 'truck'
                ? 6
                : POOL_SIZE_PER_TYPE;
      for (let i = 0; i < poolCount; i++) {
        const mesh = builders[type]();
        if (type !== 'tree_ramp' && type !== 'tree_deck' && type !== 'truck') {
          const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16), shadowMat);
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.y = 0.015;
          mesh.add(shadow);
        }
        mesh.visible = false;
        this.group.add(mesh);
        this.pool.push({
          active: false,
          type,
          lane: 1,
          z: -200,
          elevatedLength: BASE_DECK_LEN,
          startY: 0,
          endY: ELEVATED_DECK_Y,
          rampLength: DEFAULT_RAMP_LENGTH,
          baseY: 0,
          walkableRoof: false,
          countedDodged: false,
          glanced: false,
          mesh,
        });
      }
    }
  }

  private configureRampMesh(obs: ActiveObstacle): void {
    const parts = obs.mesh.userData.rampParts as
      | {
          plank: THREE.Mesh;
          railL: THREE.Mesh;
          railR: THREE.Mesh;
          yellowStripe: THREE.Mesh;
        }
      | undefined;
    if (!parts) return;
    const dy = obs.endY - obs.startY;
    const midY = (obs.startY + obs.endY) * 0.5;
    const slopeAngle = Math.atan2(dy, obs.rampLength);
    const hypot = Math.hypot(obs.rampLength, dy);
    const scaleZ = hypot / BASE_RAMP_HYPOT;

    parts.plank.position.set(0, midY - 0.04, 0);
    parts.plank.rotation.x = slopeAngle;
    parts.plank.scale.set(1, 1, scaleZ);

    parts.railL.position.set(-0.78, midY + 0.08, 0);
    parts.railL.rotation.x = slopeAngle;
    parts.railL.scale.set(1, 1, scaleZ);

    parts.railR.position.set(0.78, midY + 0.08, 0);
    parts.railR.rotation.x = slopeAngle;
    parts.railR.scale.set(1, 1, scaleZ);

    parts.yellowStripe.visible = obs.startY < 0.05 && obs.endY > 0.5;
    parts.yellowStripe.position.set(0, obs.startY + 0.09, obs.rampLength * 0.5 - 0.25);
  }

  private configureDeckMesh(obs: ActiveObstacle): void {
    const parts = obs.mesh.userData.deckParts as
      | {
          platform: THREE.Mesh;
          curbL: THREE.Mesh;
          curbR: THREE.Mesh;
          supports: {
            fracZ: number;
            trunkL: THREE.Mesh;
            trunkR: THREE.Mesh;
            leafL: THREE.Mesh;
            leafR: THREE.Mesh;
          }[];
        }
      | undefined;
    if (!parts) return;
    const len = obs.elevatedLength;
    const topY = obs.baseY > 0 ? obs.baseY : ELEVATED_DECK_Y;
    const scaleZ = len / BASE_DECK_LEN;

    parts.platform.position.set(0, topY - 0.11, -len * 0.5);
    parts.platform.scale.set(1, 1, scaleZ);

    parts.curbL.position.set(-0.82, topY + 0.06, -len * 0.5);
    parts.curbL.scale.set(1, 1, scaleZ);

    parts.curbR.position.set(0.82, topY + 0.06, -len * 0.5);
    parts.curbR.scale.set(1, 1, scaleZ);

    const trunkScaleY = (topY + 0.3) / (ELEVATED_DECK_Y + 0.3);
    const activeCount = Math.min(parts.supports.length, Math.max(2, Math.round(len / 7)));
    for (let idx = 0; idx < parts.supports.length; idx++) {
      const s = parts.supports[idx];
      const show = idx < activeCount;
      s.trunkL.visible = show;
      s.trunkR.visible = show;
      s.leafL.visible = show;
      s.leafR.visible = show;
      if (!show) continue;
      const zPos = -((idx + 0.5) / activeCount) * len;
      s.trunkL.scale.set(1, trunkScaleY, 1);
      s.trunkL.position.set(-0.92, (topY + 0.3) * 0.5, zPos);
      s.trunkR.scale.set(1, trunkScaleY, 1);
      s.trunkR.position.set(0.92, (topY + 0.3) * 0.5, zPos);
      s.leafL.position.set(-1.12, topY - 0.2, zPos);
      s.leafR.position.set(1.12, topY - 0.2, zPos);
    }
  }

  private acquire(type: ObstacleType): ActiveObstacle | null {
    for (const item of this.pool) {
      if (!item.active && item.type === type) {
        return item;
      }
    }
    return null;
  }

  update(
    speed: number,
    dt: number,
    elapsedRunSeconds: number,
    scenarioId: ScenarioId,
    onPatternSpawned?: (
      blockedLanes: LaneIndex[],
      spawnZ: number,
      spacingMeters: number,
      spawnedPieces: SpawnedPieceSummary[],
    ) => void,
    onObstacleDodged?: () => void,
    sinEnfoqueActive = false,
  ): void {
    const travel = speed * dt;
    for (const obs of this.pool) {
      if (!obs.active) continue;
      obs.z += travel;
      obs.mesh.position.z = obs.z;

      const dodgeCheckZ = obs.type === 'truck' ? TRUCK_LENGTH * 0.5 + 1.0 : 1.35;
      if (
        !obs.countedDodged &&
        obs.type !== 'tree_ramp' &&
        obs.type !== 'tree_deck' &&
        obs.z > dodgeCheckZ
      ) {
        obs.countedDodged = true;
        onObstacleDodged?.();
      }

      const despawnZ =
        obs.type === 'tree_deck'
          ? obs.elevatedLength + 14
          : obs.type === 'tree_ramp'
            ? obs.rampLength + 12
            : obs.type === 'truck'
              ? TRUCK_LENGTH * 0.5 + 14
              : 14;
      if (obs.z > despawnZ) {
        obs.active = false;
        obs.mesh.visible = false;
      }
    }

    if (this.rampCooldownMeters > 0) {
      this.rampCooldownMeters = Math.max(0, this.rampCooldownMeters - travel);
    }

    this.distanceToNextSpawn -= travel;
    if (this.distanceToNextSpawn <= 0) {
      const spawnZ = this.isFirstSpawn ? -44 : -92;
      this.isFirstSpawn = false;
      const allowRamps = this.rampCooldownMeters <= 0;
      const pattern = generateObstaclePattern(
        elapsedRunSeconds,
        Math.random,
        scenarioId,
        sinEnfoqueActive,
        allowRamps,
      );
      const preExistingActive = this.pool.filter((obs) => obs.active);
      const blockedLanes: LaneIndex[] = [];
      const spawnedPieces: SpawnedPieceSummary[] = [];
      let minZOffset = 0;

      for (const spec of pattern) {
        const candidateZ = spawnZ + spec.zOffset;
        if (candidateZ > -18) continue;

        const baseY = spec.baseY ?? (spec.type === 'tree_deck' ? ELEVATED_DECK_Y : 0);
        const elevLen = spec.elevatedLength ?? BASE_DECK_LEN;
        const rampLen = spec.rampLength ?? DEFAULT_RAMP_LENGTH;
        const candBounds = getObstacleBounds(
          spec.lane,
          candidateZ,
          spec.type,
          elevLen,
          baseY,
          rampLen,
        );

        // Strict 3D bounds check against pre-existing obstacles so trucks, logs, and decks never intersect
        const overlapsExisting = preExistingActive.some((obs) => {
          const existBounds = getObstacleBounds(
            obs.lane,
            obs.z,
            obs.type,
            obs.elevatedLength,
            obs.baseY,
            obs.rampLength,
          );
          const padZ =
            (spec.type === 'log' && obs.type === 'truck') ||
            (spec.type === 'truck' && obs.type === 'log')
              ? 5.5
              : 1.6;
          return boundsOverlapWithPadding(candBounds, existBounds, 0.08, 0.12, padZ);
        });
        if (overlapsExisting) continue;

        // Also ensure no same-batch obstacle overlaps improperly (allow ramp<->deck & ramp<->truck connections)
        const overlapsBatch = spawnedPieces.some((piece) => {
          const sameLaneConnection =
            piece.lane === spec.lane &&
            ((spec.type === 'tree_ramp' &&
              (piece.type === 'tree_deck' || piece.type === 'truck')) ||
              (piece.type === 'tree_ramp' &&
                (spec.type === 'tree_deck' || spec.type === 'truck')));
          if (sameLaneConnection) return false;
          const pieceBounds = getObstacleBounds(
            piece.lane,
            piece.z,
            piece.type,
            piece.elevatedLength,
            piece.baseY,
            piece.rampLength,
          );
          const padZ =
            (spec.type === 'log' && piece.type === 'truck') ||
            (spec.type === 'truck' && piece.type === 'log')
              ? 5.5
              : 0.45;
          return boundsOverlapWithPadding(candBounds, pieceBounds, 0.08, 0.1, padZ);
        });
        if (overlapsBatch) continue;

        const item = this.acquire(spec.type);
        if (item) {
          item.active = true;
          item.lane = spec.lane;
          item.z = candidateZ;
          item.elevatedLength = elevLen;
          item.startY = spec.startY ?? 0;
          item.endY = spec.endY ?? ELEVATED_DECK_Y;
          item.rampLength = rampLen;
          item.baseY = baseY;
          item.walkableRoof = Boolean(spec.walkableRoof);
          item.countedDodged = false;
          item.glanced = false;

          const meshY = spec.type === 'tree_ramp' || spec.type === 'tree_deck' ? 0 : baseY;
          item.mesh.position.set(LANE_X[spec.lane], meshY, item.z);
          if (spec.type === 'tree_ramp') {
            this.configureRampMesh(item);
          } else if (spec.type === 'tree_deck') {
            this.configureDeckMesh(item);
          }
          item.mesh.visible = true;

          if (!blockedLanes.includes(spec.lane)) {
            blockedLanes.push(spec.lane);
          }
          spawnedPieces.push({
            type: item.type,
            lane: item.lane,
            z: item.z,
            elevatedLength: item.elevatedLength,
            startY: item.startY,
            endY: item.endY,
            rampLength: item.rampLength,
            baseY: item.baseY,
            walkableRoof: item.walkableRoof,
          });

          const backEdgeOffset =
            spec.type === 'tree_deck'
              ? spec.zOffset - elevLen
              : spec.type === 'tree_ramp'
                ? spec.zOffset - rampLen * 0.5
                : spec.type === 'truck'
                  ? spec.zOffset - TRUCK_LENGTH * 0.5
                  : spec.zOffset;
          if (backEdgeOffset < minZOffset) {
            minZOffset = backEdgeOffset;
          }
        }
      }

      const routeSpan = Math.max(0, -minZOffset);
      const baseSpacing = calculateSpawnSpacing(
        speed,
        elapsedRunSeconds,
        scenarioId,
        sinEnfoqueActive,
      );
      const nextSpacing = routeSpan > 2 ? Math.max(baseSpacing, routeSpan + 11) : baseSpacing;
      const spawnedRampRoute = spawnedPieces.some(
        (p) => p.type === 'tree_ramp' || p.type === 'tree_deck',
      );
      if (spawnedRampRoute) {
        this.rampCooldownMeters = routeSpan + Math.max(20, speed * 1.1);
      }

      if (onPatternSpawned) {
        onPatternSpawned(blockedLanes, spawnZ, nextSpacing, spawnedPieces);
      }
      this.distanceToNextSpawn = nextSpacing;
    }
  }

  getActiveLogCount(): number {
    let count = 0;
    for (const obs of this.pool) {
      if (obs.active && obs.type === 'log') count++;
    }
    return count;
  }

  getActiveRampCount(): number {
    let count = 0;
    for (const obs of this.pool) {
      if (obs.active && obs.type === 'tree_ramp') count++;
    }
    return count;
  }

  hasEntityNearZ(z: number, halfMargin = 9.5): boolean {
    for (const obs of this.pool) {
      if (!obs.active) continue;
      let minZ = obs.z - 1.2;
      let maxZ = obs.z + 1.2;
      if (obs.type === 'tree_deck') {
        minZ = obs.z - obs.elevatedLength;
        maxZ = obs.z;
      } else if (obs.type === 'tree_ramp') {
        minZ = obs.z - obs.rampLength * 0.5;
        maxZ = obs.z + obs.rampLength * 0.5;
      } else if (obs.type === 'truck') {
        minZ = obs.z - TRUCK_LENGTH * 0.5;
        maxZ = obs.z + TRUCK_LENGTH * 0.5;
      }
      if (z >= minZ - halfMargin && z <= maxZ + halfMargin) {
        return true;
      }
    }
    return false;
  }

  // Prevents coins or power-ups from spawning inside trucks, logs, desks, or underneath ramps
  isPointBlockedByObstacle(x: number, y: number, z: number, padX = 0.55, padZ = 1.0): boolean {
    const ptBounds: Box3Bounds = {
      minX: x - padX,
      maxX: x + padX,
      minY: y - 0.35,
      maxY: y + 0.35,
      minZ: z - padZ,
      maxZ: z + padZ,
    };

    for (const obs of this.pool) {
      if (!obs.active) continue;
      if (Math.abs(x - LANE_X[obs.lane]) > 1.25) continue;

      if (obs.type === 'tree_ramp') {
        const halfLen = obs.rampLength * 0.5;
        if (z >= obs.z - halfLen - padZ && z <= obs.z + halfLen + padZ) {
          const progress = THREE.MathUtils.clamp(
            (obs.z + halfLen - z) / obs.rampLength,
            0,
            1,
          );
          const rampY = getRampSurfaceYAtProgress(obs.startY, obs.endY, progress);
          // Allow items sitting above the ramp surface, block anything clipped inside/below it
          if (y < rampY + 0.25) return true;
        }
        continue;
      }

      const obsBounds = getObstacleBounds(
        obs.lane,
        obs.z,
        obs.type,
        obs.elevatedLength,
        obs.baseY,
        obs.rampLength,
      );
      if (
        (obs.type === 'tree_deck' || obs.type === 'truck') &&
        y >= obsBounds.maxY + 0.35
      ) {
        continue;
      }
      if (boxesIntersect(ptBounds, obsBounds)) {
        return true;
      }
    }
    return false;
  }

  // Returns walkable height above ground if Chevo is riding any ascending/descending ramp, deck, or any UANE truck roof
  getElevatedSurfaceY(playerX: number, playerY: number): number {
    let highestSurface = 0;
    for (const obs of this.pool) {
      if (!obs.active) continue;
      const isWalkable =
        obs.type === 'tree_ramp' ||
        obs.type === 'tree_deck' ||
        obs.type === 'truck';
      if (!isWalkable) continue;
      const laneX = LANE_X[obs.lane];
      if (Math.abs(playerX - laneX) > 1.02) continue;

      if (obs.type === 'tree_ramp') {
        const halfLen = obs.rampLength * 0.5;
        if (obs.z >= -halfLen - 0.15 && obs.z <= halfLen + 0.15) {
          const progress = THREE.MathUtils.clamp((obs.z + halfLen) / obs.rampLength, 0, 1);
          const rampY = getRampSurfaceYAtProgress(obs.startY, obs.endY, progress);
          if (playerY <= rampY + 0.75 && rampY > highestSurface) {
            highestSurface = rampY;
          }
        }
      } else if (obs.type === 'tree_deck') {
        const deckY = obs.baseY > 0 ? obs.baseY : ELEVATED_DECK_Y;
        if (obs.z >= -0.35 && obs.z <= obs.elevatedLength + 0.35) {
          if (playerY >= deckY - 0.65 && deckY > highestSurface) {
            highestSurface = deckY;
          }
        }
      } else if (obs.type === 'truck') {
        const halfTruck = TRUCK_LENGTH * 0.5;
        if (obs.z >= -halfTruck - 0.35 && obs.z <= halfTruck + 0.35) {
          if (playerY >= TRUCK_HEIGHT - 0.55 && TRUCK_HEIGHT > highestSurface) {
            highestSurface = TRUCK_HEIGHT;
          }
        }
      }
    }
    return highestSurface;
  }

  checkCollision(playerBounds: Box3Bounds, playerY: number): ActiveObstacle | null {
    for (const obs of this.pool) {
      if (!obs.active) continue;
      if (obs.z < -12 || obs.z > 24) continue;

      if (obs.type === 'tree_ramp') continue;
      if (obs.type === 'tree_deck') {
        const deckY = obs.baseY > 0 ? obs.baseY : ELEVATED_DECK_Y;
        if (playerY >= deckY - 0.65) continue;
      }
      if (obs.type === 'truck' && playerY >= TRUCK_HEIGHT - 0.55) {
        continue;
      }

      const obsBounds = getObstacleBounds(
        obs.lane,
        obs.z,
        obs.type,
        obs.elevatedLength,
        obs.baseY,
        obs.rampLength,
      );
      if (boxesIntersect(playerBounds, obsBounds)) {
        return obs;
      }
    }
    return null;
  }

  deactivateObstacle(obs: ActiveObstacle): void {
    obs.active = false;
    obs.mesh.visible = false;
  }

  reset(): void {
    for (const obs of this.pool) {
      obs.active = false;
      obs.countedDodged = false;
      obs.glanced = false;
      obs.mesh.visible = false;
    }
    this.distanceToNextSpawn = 0;
    this.rampCooldownMeters = 0;
    this.isFirstSpawn = true;
  }

  dispose(): void {
    for (const m of this.materials) m.dispose();
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  }
}
