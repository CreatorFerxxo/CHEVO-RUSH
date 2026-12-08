import * as THREE from 'three';
import type { ProceduralTextureSet } from './ProceduralTextures';
import type { ScenarioId } from './types';

const SEGMENT_LENGTH = 16;
const SEGMENT_COUNT = 8;

interface CloudSlot {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  speedMult: number;
}

interface StudentAnimRef {
  group: THREE.Group;
  head: THREE.Object3D;
  armR: THREE.Object3D;
  armL: THREE.Object3D;
  variant: 'phone' | 'chat' | 'buy' | 'sarcastic';
  phase: number;
}

export class ScenarioManager {
  readonly group = new THREE.Group();
  private cloudsGroup = new THREE.Group();
  private cloudSlots: CloudSlot[] = [];
  private cloudGeos: THREE.BufferGeometry[] = [];
  private cloudMats: THREE.Material[] = [];

  private textures: ProceduralTextureSet;
  private currentScenario: ScenarioId = 'ruta_uane';
  private segments: THREE.Group[] = [];
  private ceilingObjects: THREE.Object3D[] = [];
  private studentAnims: StudentAnimRef[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private flightAtmosphere = false;

  constructor(textures: ProceduralTextureSet, initialScenario: ScenarioId = 'ruta_uane') {
    this.textures = textures;
    this.initClouds();
    this.group.add(this.cloudsGroup);
    this.buildScenario(initialScenario);
  }

  private initClouds(): void {
    const puffGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.92,
    });
    this.cloudGeos.push(puffGeo);
    this.cloudMats.push(cloudMat);

    const configs = [
      // Upper-left & upper-right sky corners well above EL_100_FLIGHT_Y (8.8m)
      { x: -14.8, y: 14.8, z: -24, s: 1.5, spd: 0.25 },
      { x: 15.0, y: 15.4, z: -34, s: 1.6, spd: 0.28 },
      { x: -17.0, y: 16.2, z: -52, s: 1.75, spd: 0.23 },
      { x: 16.5, y: 15.8, z: -64, s: 1.7, spd: 0.3 },
      { x: -14.2, y: 14.6, z: -82, s: 1.55, spd: 0.27 },
      { x: 14.4, y: 15.2, z: -96, s: 1.65, spd: 0.26 },
      // High top-sky framing (strictly above Chevo in Phoenix mode)
      { x: -8.6, y: 18.2, z: -42, s: 1.6, spd: 0.22 },
      { x: 9.0, y: 18.6, z: -74, s: 1.65, spd: 0.24 },
      { x: -6.2, y: 19.5, z: -104, s: 1.8, spd: 0.24 },
      { x: 6.8, y: 19.0, z: -116, s: 1.55, spd: 0.29 },
    ];

    for (const cfg of configs) {
      const g = new THREE.Group();
      const c1 = new THREE.Mesh(puffGeo, cloudMat);
      c1.scale.set(1.5, 0.72, 1.0);
      const c2 = new THREE.Mesh(puffGeo, cloudMat);
      c2.position.set(1.05, -0.14, 0.12);
      c2.scale.set(1.05, 0.62, 0.85);
      const c3 = new THREE.Mesh(puffGeo, cloudMat);
      c3.position.set(-1.0, -0.16, -0.1);
      c3.scale.set(1.1, 0.6, 0.82);
      g.add(c1, c2, c3);
      g.position.set(cfg.x, cfg.y, cfg.z);
      g.scale.setScalar(cfg.s);
      this.cloudsGroup.add(g);
      this.cloudSlots.push({
        group: g,
        baseX: cfg.x,
        baseY: cfg.y,
        speedMult: cfg.spd,
      });
    }
  }

  setFlightAtmosphere(flying: boolean): void {
    if (this.flightAtmosphere === flying) return;
    this.flightAtmosphere = flying;
    for (const ceil of this.ceilingObjects) {
      ceil.visible = !flying;
    }
    this.cloudsGroup.visible = flying || this.currentScenario !== 'zona_academica';
  }

  getScenarioHorizonHex(id: ScenarioId): number {
    switch (id) {
      case 'ruta_uane':
        return 0xc6e6fb;
      case 'oasis_universitario':
        return 0xbce6d8;
      case 'zona_academica':
        return 0xeae5db;
    }
  }

  setScenario(id: ScenarioId): void {
    if (this.currentScenario === id && this.segments.length > 0) return;
    this.buildScenario(id);
  }

  private clearActive(): void {
    for (const seg of this.segments) {
      this.group.remove(seg);
    }
    this.segments = [];
    this.ceilingObjects = [];
    this.studentAnims = [];
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries = [];
    this.materials = [];
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private buildScenario(id: ScenarioId): void {
    this.clearActive();
    this.currentScenario = id;
    this.cloudsGroup.visible = this.flightAtmosphere || id !== 'zona_academica';

    const tileFloorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.uaneTileFloor,
        bumpMap: this.textures.floorBump,
        bumpScale: 0.015,
        color: 0xffffff,
        roughness: 0.38,
        metalness: 0.04,
      }),
    );
    const patioFloorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.uanePatioPaver,
        bumpMap: this.textures.floorBump,
        bumpScale: 0.022,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.02,
      }),
    );
    const turfFloorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.uaneTurfField,
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    const rotundaGlassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3f8f7a,
        transparent: true,
        opacity: 0.62,
        roughness: 0.14,
        metalness: 0.18,
      }),
    );
    const brownWallMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.uaneBrownTileWall,
        color: 0xffffff,
        roughness: 0.72,
      }),
    );
    const coralWallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd63642, roughness: 0.76 }));
    const creamWallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf2ecdf, roughness: 0.84 }));
    const darkBorderMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2b2623, roughness: 0.7 }));
    const railGreyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.65 }),
    );
    const blackFrameMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 }));
    const glassMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbfe3f8,
        transparent: true,
        opacity: 0.44,
        roughness: 0.12,
        metalness: 0.15,
      }),
    );
    const mahoganyDoorMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x452417, roughness: 0.56 }));
    const skylightMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.uaneSkylight }));
    const ceilingMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f3e9, roughness: 0.9 }));
    const lightStripMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfffef5 }));
    const grassMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4a8230, roughness: 0.9 }));
    const palmGreenMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6f2f, roughness: 0.85 }));
    const whiteBarkMat = this.trackMat(
      new THREE.MeshStandardMaterial({ map: this.textures.whiteBark, color: 0xffffff, roughness: 0.88 }),
    );
    const lockerGreyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.45 }),
    );
    const whiteboardMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
    const deskWoodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b4e, roughness: 0.65 }));
    const oxxoMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.oxxoSign }));
    const cafeMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.cafeSign }));
    const vendingMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.vendingSign }));
    const uaneSignMat = this.trackMat(new THREE.MeshBasicMaterial({ map: this.textures.uaneRotundaSign }));

    // Minimalist Campus Greenery Shared Assets (strictly outside lanes: |x| >= 4.75)
    const shrubLightMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.85 }));
    const planterBoxMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2d8c8, roughness: 0.78 }));
    const soilMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.95 }));
    const planterBaseGeo = this.trackGeo(new THREE.BoxGeometry(0.95, 0.38, 2.2));
    const planterSoilGeo = this.trackGeo(new THREE.BoxGeometry(0.78, 0.08, 2.02));
    const potCylinderGeo = this.trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.42, 10));
    const bushPuffGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.42, 0));
    const gardenBedBorderGeo = this.trackGeo(new THREE.BoxGeometry(1.4, 0.22, 4.6));
    const gardenBedSoilGeo = this.trackGeo(new THREE.BoxGeometry(1.18, 0.08, 4.35));

    const addCampusPlanter = (seg: THREE.Group, x: number, z: number, rotY = 0) => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(planterBaseGeo, planterBoxMat);
      box.position.y = 0.19;
      const soil = new THREE.Mesh(planterSoilGeo, soilMat);
      soil.position.y = 0.37;
      const b1 = new THREE.Mesh(bushPuffGeo, palmGreenMat);
      b1.position.set(0, 0.62, -0.52);
      b1.scale.set(0.85, 0.72, 0.9);
      const b2 = new THREE.Mesh(bushPuffGeo, shrubLightMat);
      b2.position.set(0, 0.68, 0.06);
      b2.scale.set(0.95, 0.88, 0.95);
      const b3 = new THREE.Mesh(bushPuffGeo, palmGreenMat);
      b3.position.set(0, 0.58, 0.6);
      b3.scale.set(0.78, 0.68, 0.82);
      g.add(box, soil, b1, b2, b3);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      seg.add(g);
    };

    const addPottedPlant = (seg: THREE.Group, x: number, z: number, scale = 1) => {
      const g = new THREE.Group();
      const pot = new THREE.Mesh(potCylinderGeo, coralWallMat);
      pot.position.y = 0.21;
      const leafMain = new THREE.Mesh(bushPuffGeo, shrubLightMat);
      leafMain.position.y = 0.64;
      leafMain.scale.set(0.78, 1.05, 0.78);
      const leafTop = new THREE.Mesh(bushPuffGeo, palmGreenMat);
      leafTop.position.set(0.12, 0.82, -0.06);
      leafTop.scale.set(0.45, 0.65, 0.45);
      g.add(pot, leafMain, leafTop);
      g.position.set(x, 0, z);
      g.scale.setScalar(scale);
      seg.add(g);
    };

    const addGardenBed = (seg: THREE.Group, x: number, z: number) => {
      const g = new THREE.Group();
      const border = new THREE.Mesh(gardenBedBorderGeo, creamWallMat);
      border.position.y = 0.11;
      const soil = new THREE.Mesh(gardenBedSoilGeo, soilMat);
      soil.position.y = 0.2;
      g.add(border, soil);
      for (let idx = 0; idx < 4; idx++) {
        const bz = -1.55 + idx * 1.02;
        const bush = new THREE.Mesh(bushPuffGeo, idx % 2 === 0 ? shrubLightMat : palmGreenMat);
        bush.position.set((idx % 2 === 0 ? -0.14 : 0.12), 0.46, bz);
        bush.scale.set(0.95, 0.68 + (idx % 2) * 0.22, 0.92);
        g.add(bush);
      }
      g.position.set(x, 0, z);
      seg.add(g);
    };

    // Shared Student NPC Materials & Geometries (decorative margins only, zero gameplay hitbox)
    const studentSkinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd6a07b, roughness: 0.72 }));
    const studentSkinMatAlt = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc28a66, roughness: 0.72 }));
    const hoodieNavyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.75 }));
    const hoodieRedMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.75 }));
    const hoodieTealMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.75 }));
    const jeansMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    const phoneGlowMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    const snackCupMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));

    const sHeadGeo = this.trackGeo(new THREE.SphereGeometry(0.165, 10, 8));
    const sHairGeo = this.trackGeo(new THREE.SphereGeometry(0.172, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const sTorsoGeo = this.trackGeo(new THREE.BoxGeometry(0.38, 0.52, 0.22));
    const sArmGeo = this.trackGeo(new THREE.BoxGeometry(0.11, 0.42, 0.11));
    const sLegGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.58, 0.14));
    const sPhoneGeo = this.trackGeo(new THREE.BoxGeometry(0.1, 0.16, 0.02));
    const sCupGeo = this.trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 8));

    const addSideStudent = (
      seg: THREE.Group,
      x: number,
      y: number,
      z: number,
      rotY: number,
      variant: 'phone' | 'chat' | 'buy' | 'sarcastic',
      shirtIndex: number,
      phase: number,
    ) => {
      const g = new THREE.Group();
      const torsoMat =
        shirtIndex % 3 === 0 ? hoodieNavyMat : shirtIndex % 3 === 1 ? hoodieRedMat : hoodieTealMat;
      const skin = shirtIndex % 2 === 0 ? studentSkinMat : studentSkinMatAlt;

      const legL = new THREE.Mesh(sLegGeo, jeansMat);
      legL.position.set(-0.09, 0.29, 0);
      const legR = new THREE.Mesh(sLegGeo, jeansMat);
      legR.position.set(0.09, 0.29, 0);

      const torso = new THREE.Mesh(sTorsoGeo, torsoMat);
      torso.position.set(0, 0.84, 0);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.26, 0);
      const head = new THREE.Mesh(sHeadGeo, skin);
      const hair = new THREE.Mesh(sHairGeo, blackFrameMat);
      hair.position.y = 0.03;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.02), blackFrameMat);
      eyeL.position.set(-0.055, 0.02, 0.155);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.02), blackFrameMat);
      eyeR.position.set(0.055, 0.02, 0.155);
      // Sarcastic half-smirk
      const smirk = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), blackFrameMat);
      smirk.position.set(0.015, -0.055, 0.155);
      smirk.rotation.z = variant === 'sarcastic' ? 0.2 : 0.05;
      headGroup.add(head, hair, eyeL, eyeR, smirk);

      const armL = new THREE.Mesh(sArmGeo, torsoMat);
      armL.position.set(-0.26, 0.85, 0.04);
      const armR = new THREE.Mesh(sArmGeo, torsoMat);
      armR.position.set(0.26, 0.85, 0.04);

      if (variant === 'phone') {
        armL.rotation.x = -0.78;
        armR.rotation.x = -0.82;
        armL.position.set(-0.2, 0.88, 0.16);
        armR.position.set(0.2, 0.88, 0.16);
        headGroup.rotation.x = 0.28;
        const phone = new THREE.Mesh(sPhoneGeo, phoneGlowMat);
        phone.position.set(0, 0.94, 0.32);
        phone.rotation.x = -0.65;
        g.add(phone);
      } else if (variant === 'buy') {
        armR.rotation.x = -0.95;
        armR.position.set(0.22, 0.92, 0.18);
        const cup = new THREE.Mesh(sCupGeo, snackCupMat);
        cup.position.set(0.24, 0.98, 0.34);
        g.add(cup);
      } else if (variant === 'sarcastic') {
        // Arms folded / hand on hip sarcastic campus onlooker
        armL.rotation.z = 0.48;
        armL.position.set(-0.24, 0.84, 0.12);
        armR.rotation.x = -0.6;
        armR.rotation.z = -0.35;
        armR.position.set(0.22, 0.88, 0.14);
      } else {
        armR.rotation.x = -0.55;
        armR.rotation.z = -0.25;
      }

      g.add(legL, legR, torso, headGroup, armL, armR);
      g.position.set(x, y, z);
      g.rotation.y = rotY;
      seg.add(g);
      this.studentAnims.push({
        group: g,
        head: headGroup,
        armR,
        armL,
        variant,
        phase,
      });
    };

    const floorGeo = this.trackGeo(new THREE.PlaneGeometry(8.8, SEGMENT_LENGTH));
    const wallGeo = this.trackGeo(new THREE.BoxGeometry(0.45, 5.6, SEGMENT_LENGTH));
    const railBarGeo = this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, SEGMENT_LENGTH, 8));
    railBarGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const seg = new THREE.Group();

      if (id === 'ruta_uane') {
        // MAP 1: RUTA UANE (El Gran Pasillo)
        const outdoorGrass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(34, SEGMENT_LENGTH)), grassMat);
        outdoorGrass.rotation.x = -Math.PI / 2;
        outdoorGrass.position.y = -0.04;
        seg.add(outdoorGrass);

        const walkway = new THREE.Mesh(floorGeo, patioFloorMat);
        walkway.rotation.x = -Math.PI / 2;
        walkway.receiveShadow = true;
        seg.add(walkway);

        for (const side of [-1, 1]) {
          const curb = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.14, SEGMENT_LENGTH)), creamWallMat);
          curb.position.set(side * 4.5, 0.06, 0);
          seg.add(curb);
        }

        if (i === 0 || i % 4 === 3) {
          const rotGlass = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(2.25, 2.25, 5.5, 22)), rotundaGlassMat);
          rotGlass.position.set(7.1, 2.75, -1.5);
          const rotCrown = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(2.38, 2.38, 1.1, 22)), coralWallMat);
          rotCrown.position.set(7.1, 5.9, -1.5);
          const rotCore = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 5.5, 12)), creamWallMat);
          rotCore.position.set(7.1, 2.75, -1.5);
          const sign = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(2.1, 0.68)), uaneSignMat);
          sign.rotation.y = -Math.PI * 0.25;
          sign.position.set(5.45, 5.9, 0.15);
          seg.add(rotGlass, rotCrown, rotCore, sign);
        }

        const mod = i % 4;
        if (mod === 0 || mod === 2) {
          for (const side of [-1, 1]) {
            if (i === 0 && side === 1) continue;
            const bldg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.2, 6.2, SEGMENT_LENGTH - 2.6)), creamWallMat);
            bldg.position.set(side * 8.6, 3.1, 0);
            const roofRed = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.35, 0.65, SEGMENT_LENGTH - 2.4)), coralWallMat);
            roofRed.position.set(side * 8.6, 6.2, 0);
            const win1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 1.15, SEGMENT_LENGTH - 3.6)), blackFrameMat);
            win1.position.set(side * 6.96, 1.9, 0);
            const win2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 1.15, SEGMENT_LENGTH - 3.6)), blackFrameMat);
            win2.position.set(side * 6.96, 4.4, 0);
            const redPillar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.75, 6.2, 1.2)), coralWallMat);
            redPillar.position.set(side * 6.9, 3.1, -3.5);
            seg.add(bldg, roofRed, win1, win2, redPillar);
          }
          // Sarcastic student glancing at phone + chatting pair in side margin (|x| >= 5.25)
          addSideStudent(seg, -5.35, 0, -1.2, Math.PI * 0.45, 'phone', i, i * 0.9);
          addSideStudent(seg, -5.6, 0, 1.6, Math.PI * 0.6, 'sarcastic', i + 1, i * 1.3);
        } else if (mod === 1) {
          const oxxoBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 3.2, 5.4)), creamWallMat);
          oxxoBody.position.set(6.8, 1.6, 0);
          const oxxoBanner = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(4.2, 1.3)), oxxoMat);
          oxxoBanner.rotation.y = -Math.PI / 2;
          oxxoBanner.position.set(5.46, 2.75, 0);
          const oxxoGlass = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 1.8, 3.6)), glassMat);
          oxxoGlass.position.set(5.48, 1.0, 0);

          const cafeBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.4, 2.8, 4.6)), mahoganyDoorMat);
          cafeBody.position.set(-6.7, 1.4, 0);
          const cafeBanner = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(3.8, 1.2)), cafeMat);
          cafeBanner.rotation.y = Math.PI / 2;
          cafeBanner.position.set(-5.46, 2.45, 0);
          seg.add(oxxoBody, oxxoBanner, oxxoGlass, cafeBody, cafeBanner);

          // Student buying at OXXO Smart + 2 students chatting by Café
          addSideStudent(seg, 5.28, 0, 0.5, Math.PI * 0.5, 'buy', i, i * 0.7);
          addSideStudent(seg, -5.28, 0, -1.5, Math.PI * 0.15, 'chat', i + 1, i * 1.1);
          addSideStudent(seg, -5.32, 0, -0.55, Math.PI * 0.9, 'chat', i + 2, i * 1.5);
        } else {
          const hBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.4, 0.35, 1.4)), darkBorderMat);
          hBase.position.set(-5.6, 0.18, 0);
          const hL = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.55, 12, 10)), coralWallMat);
          hL.position.set(-5.6, 1.45, -0.32);
          const hR = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.55, 12, 10)), coralWallMat);
          hR.position.set(-5.6, 1.45, 0.32);
          const hTip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.76, 1.05, 12)), coralWallMat);
          hTip.rotation.x = Math.PI;
          hTip.position.set(-5.6, 0.88, 0);
          seg.add(hBase, hL, hR, hTip);
          addSideStudent(seg, 5.4, 0, 1.2, -Math.PI * 0.48, 'sarcastic', i, i * 1.2);
        }

        const treeSide = i % 2 === 0 ? -1 : 1;
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 3.4, 8)), whiteBarkMat);
        trunk.position.set(treeSide * 5.6, 1.7, 4.2);
        const crown = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(1.45, 0)), palmGreenMat);
        crown.position.set(treeSide * 5.6, 3.9, 4.2);
        const lampPole = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8)), blackFrameMat);
        lampPole.position.set(-treeSide * 4.9, 1.9, -2.8);
        const lampGlobe = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), lightStripMat);
        lampGlobe.position.set(-treeSide * 4.9, 3.9, -2.8);
        seg.add(trunk, crown, lampPole, lampGlobe);

        // Minimalist campus planters & shrubs outside curbs (never inside lanes)
        addCampusPlanter(seg, -4.95, 4.4);
        addCampusPlanter(seg, 4.95, -4.6);
        if (i % 2 === 0) {
          addPottedPlant(seg, -4.9, -5.2, 0.95);
          addPottedPlant(seg, 4.9, 5.1, 1.05);
        }
      } else if (id === 'oasis_universitario') {
        // MAP 2: OASIS UNIVERSITARIO
        const outerGrass = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(36, SEGMENT_LENGTH)), grassMat);
        outerGrass.rotation.x = -Math.PI / 2;
        outerGrass.position.y = -0.04;
        seg.add(outerGrass);

        const runnerSurface = new THREE.Mesh(floorGeo, i % 3 === 1 ? patioFloorMat : turfFloorMat);
        runnerSurface.rotation.x = -Math.PI / 2;
        runnerSurface.receiveShadow = true;
        seg.add(runnerSurface);

        const padSide = i % 2 === 0 ? -1 : 1;
        const sidePad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.2, 0.1, 6.2)), patioFloorMat);
        sidePad.position.set(padSide * 6.6, 0.05, 0);
        seg.add(sidePad);

        if (i % 3 === 0) {
          const tblTop = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 18)), blackFrameMat);
          tblTop.position.set(padSide * 6.5, 0.82, 0);
          const tblPed = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8)), blackFrameMat);
          tblPed.position.set(padSide * 6.5, 0.4, 0);
          const seatL = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12)), blackFrameMat);
          seatL.position.set(padSide * 6.5, 0.52, -1.15);
          const seatR = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12)), blackFrameMat);
          seatR.position.set(padSide * 6.5, 0.52, 1.15);
          seg.add(tblTop, tblPed, seatL, seatR);

          addSideStudent(seg, padSide * 5.45, 0.06, 0.65, -padSide * Math.PI * 0.45, 'sarcastic', i, i * 0.8);
          addSideStudent(seg, -padSide * 5.35, 0, -1.8, padSide * Math.PI * 0.42, 'phone', i + 1, i * 1.4);
        } else if (i % 3 === 1) {
          const vm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.3, 2.35, 1.2)), vendingMat);
          vm.position.set(-padSide * 6.2, 1.18, 0);
          const shade = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.1, 0.16, 2.4)), coralWallMat);
          shade.position.set(-padSide * 6.2, 2.52, 0);
          seg.add(vm, shade);

          addSideStudent(seg, -padSide * 5.32, 0, 0.85, -padSide * Math.PI * 0.6, 'buy', i, i * 1.0);
        } else {
          const benchSeat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.9, 0.12, 2.2)), deskWoodMat);
          benchSeat.position.set(padSide * 6.2, 0.54, 0);
          const benchLegs = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.75, 0.52, 1.9)), blackFrameMat);
          benchLegs.position.set(padSide * 6.2, 0.26, 0);
          seg.add(benchSeat, benchLegs);

          addSideStudent(seg, padSide * 5.35, 0.06, -0.8, -padSide * Math.PI * 0.3, 'chat', i, i * 0.9);
          addSideStudent(seg, padSide * 5.45, 0.06, 0.25, -padSide * Math.PI * 0.7, 'chat', i + 2, i * 1.3);
        }

        for (const side of [-1, 1]) {
          const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.26, 0.36, 4.2, 8)), whiteBarkMat);
          trunk.position.set(side * 5.8, 2.1, (side === -1 ? 1 : -1) * 3.8);
          const foliage = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(1.9, 0)), palmGreenMat);
          foliage.position.set(side * 5.8, 4.8, (side === -1 ? 1 : -1) * 3.8);
          seg.add(trunk, foliage);
        }

        const rearBldg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 5.4, SEGMENT_LENGTH - 3)), creamWallMat);
        rearBldg.position.set(11.4, 2.7, 0);
        const rearCrown = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.95, 0.58, SEGMENT_LENGTH - 2.8)), coralWallMat);
        rearCrown.position.set(11.4, 5.4, 0);
        seg.add(rearBldg, rearCrown);

        // Oasis garden beds & campus planters in green side margins (|x| >= 5.05)
        addGardenBed(seg, -padSide * 5.25, -4.4);
        addPottedPlant(seg, padSide * 5.05, 5.0, 1.1);
      } else {
        // MAP 3: ZONA ACADÉMICA
        const floor = new THREE.Mesh(floorGeo, tileFloorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        seg.add(floor);

        const subZone = i % 4;

        if (subZone === 0) {
          const bandGeo = this.trackGeo(new THREE.BoxGeometry(0.46, 0.04, SEGMENT_LENGTH));
          const bandL = new THREE.Mesh(bandGeo, darkBorderMat);
          bandL.position.set(-4.05, 0.02, 0);
          const bandR = new THREE.Mesh(bandGeo, darkBorderMat);
          bandR.position.set(4.05, 0.02, 0);
          const leftWall = new THREE.Mesh(wallGeo, brownWallMat);
          leftWall.position.set(-4.6, 2.8, 0);
          const rightWall = new THREE.Mesh(wallGeo, coralWallMat);
          rightWall.position.set(4.6, 2.8, 0);
          seg.add(bandL, bandR, leftWall, rightWall);

          const ledgeGeo = this.trackGeo(new THREE.BoxGeometry(0.75, 0.28, SEGMENT_LENGTH));
          for (const side of [-1, 1]) {
            const ledge = new THREE.Mesh(ledgeGeo, creamWallMat);
            ledge.position.set(side * 4.25, 3.35, 0);
            const railTop = new THREE.Mesh(railBarGeo, railGreyMat);
            railTop.position.set(side * 3.95, 4.18, 0);
            const railMid = new THREE.Mesh(railBarGeo, railGreyMat);
            railMid.position.set(side * 3.95, 3.82, 0);
            seg.add(ledge, railTop, railMid);
          }

          // Balcony spectator strictly above/outside runner lanes
          addSideStudent(seg, -4.18, 3.49, 0.4, Math.PI * 0.46, 'sarcastic', i, i * 0.9);
          addSideStudent(seg, 4.18, 3.49, -1.6, -Math.PI * 0.48, 'phone', i + 1, i * 1.4);

          const sky = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(7.6, SEGMENT_LENGTH)), skylightMat);
          sky.rotation.x = Math.PI / 2;
          sky.position.y = 6.2;
          sky.visible = !this.flightAtmosphere;
          this.ceilingObjects.push(sky);
          seg.add(sky);
        } else if (subZone === 1) {
          const leftWall = new THREE.Mesh(wallGeo, brownWallMat);
          leftWall.position.set(-4.5, 2.8, 0);
          const rightWall = new THREE.Mesh(wallGeo, brownWallMat);
          rightWall.position.set(4.5, 2.8, 0);
          const ceiling = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(9.2, SEGMENT_LENGTH)), ceilingMat);
          ceiling.rotation.x = Math.PI / 2;
          ceiling.position.y = 5.4;
          const tube = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 0.08, 0.35)), lightStripMat);
          tube.position.set(0, 5.32, 0);
          ceiling.visible = !this.flightAtmosphere;
          tube.visible = !this.flightAtmosphere;
          this.ceilingObjects.push(ceiling, tube);
          seg.add(leftWall, rightWall, ceiling, tube);

          for (const side of [-1, 1]) {
            const redPillar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.62, 5.4, 0.65)), coralWallMat);
            redPillar.position.set(side * 4.22, 2.7, -SEGMENT_LENGTH * 0.45);
            seg.add(redPillar);
          }
          const door = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 2.65, 1.35)), mahoganyDoorMat);
          door.position.set(-4.24, 1.325, 1.5);
          const doorWin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 1.1, 0.42)), glassMat);
          doorWin.position.set(-4.23, 1.65, 1.5);
          const officeWinFrame = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 1.7, 2.8)), blackFrameMat);
          officeWinFrame.position.set(4.24, 2.35, 1.2);
          const officeGlass = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 1.5, 2.55)), glassMat);
          officeGlass.position.set(4.22, 2.35, 1.2);
          seg.add(door, doorWin, officeWinFrame, officeGlass);
        } else if (subZone === 2) {
          const leftWall = new THREE.Mesh(wallGeo, brownWallMat);
          leftWall.position.set(-4.5, 2.8, 0);
          const rightWall = new THREE.Mesh(wallGeo, creamWallMat);
          rightWall.position.set(4.8, 2.8, 0);
          const ceiling = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(9.6, SEGMENT_LENGTH)), ceilingMat);
          ceiling.rotation.x = Math.PI / 2;
          ceiling.position.y = 5.4;
          const tube = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.2, 0.08, 0.4)), lightStripMat);
          tube.position.set(0, 5.32, 0);
          ceiling.visible = !this.flightAtmosphere;
          tube.visible = !this.flightAtmosphere;
          this.ceilingObjects.push(ceiling, tube);
          seg.add(leftWall, rightWall, ceiling, tube);

          const locker = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 2.25, 2.4)), lockerGreyMat);
          locker.position.set(-3.95, 1.125, -1.8);
          seg.add(locker);

          for (let st = 0; st < 5; st++) {
            const step = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.1, 0.24, 0.55)), creamWallMat);
            step.position.set(4.0, 0.12 + st * 0.24, 2.2 - st * 0.52);
            const nosing = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.12, 0.04, 0.12)), darkBorderMat);
            nosing.position.set(4.0, 0.25 + st * 0.24, 2.45 - st * 0.52);
            seg.add(step, nosing);
          }
          const stairRail = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 8)), railGreyMat);
          stairRail.rotation.x = Math.PI / 2 - 0.42;
          stairRail.position.set(3.48, 1.35, 1.1);
          seg.add(stairRail);
        } else {
          const leftWall = new THREE.Mesh(wallGeo, brownWallMat);
          leftWall.position.set(-4.5, 2.8, 0);
          const rightWall = new THREE.Mesh(wallGeo, brownWallMat);
          rightWall.position.set(4.5, 2.8, 0);
          const ceiling = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(9.2, SEGMENT_LENGTH)), ceilingMat);
          ceiling.rotation.x = Math.PI / 2;
          ceiling.position.y = 5.4;
          const tube = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.0, 0.08, 0.4)), lightStripMat);
          tube.position.set(0, 5.32, 0);
          ceiling.visible = !this.flightAtmosphere;
          tube.visible = !this.flightAtmosphere;
          this.ceilingObjects.push(ceiling, tube);
          seg.add(leftWall, rightWall, ceiling, tube);

          for (const side of [-1, 1]) {
            const boardFrame = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 1.45, 3.8)), railGreyMat);
            boardFrame.position.set(side * 4.24, 2.65, 0);
            const board = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.12, 1.32, 3.65)), whiteboardMat);
            board.position.set(side * 4.22, 2.65, 0);
            seg.add(boardFrame, board);
          }

          const deskTop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.75, 0.08, 1.25)), deskWoodMat);
          deskTop.position.set(-3.78, 0.74, 2.8);
          const deskLeg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 0.72, 1.05)), blackFrameMat);
          deskLeg.position.set(-3.78, 0.36, 2.8);
          seg.add(deskTop, deskLeg);
        }
      }

      seg.position.z = 7 - i * SEGMENT_LENGTH;
      this.segments.push(seg);
      this.group.add(seg);
    }
  }

  update(speed: number, dt: number, elapsed = 0): void {
    const travel = speed * dt;
    const frontRecycleLimit = 18;
    let minZ = Infinity;
    for (const seg of this.segments) {
      seg.position.z += travel;
      if (seg.position.z < minZ) minZ = seg.position.z;
    }
    for (const seg of this.segments) {
      if (seg.position.z > frontRecycleLimit) {
        seg.position.z = minZ - SEGMENT_LENGTH;
        minZ = seg.position.z;
      }
    }

    // Drift sky clouds cleanly in upper corners & top sky margin without obscuring lanes
    if (this.cloudsGroup.visible) {
      const cloudTravel = travel * (this.flightAtmosphere ? 0.46 : 0.2);
      for (const slot of this.cloudSlots) {
        slot.group.position.z += cloudTravel * slot.speedMult * 3.0;
        slot.group.position.x = slot.baseX + Math.sin(elapsed * 0.25 + slot.baseY) * 0.45;
        slot.group.position.y =
          (this.flightAtmosphere ? slot.baseY + 0.5 : slot.baseY) +
          Math.cos(elapsed * 0.4 + slot.baseX) * 0.14;
        if (slot.group.position.z > 14) {
          slot.group.position.z = -112 - Math.random() * 14;
        }
      }
    }

    // Subtle idle sarcastic reactions on UANE side students
    for (const s of this.studentAnims) {
      const t = elapsed * 2.4 + s.phase;
      if (s.variant === 'phone') {
        s.head.rotation.y = Math.sin(t * 0.6) * 0.08;
      } else if (s.variant === 'sarcastic') {
        s.head.rotation.y = Math.sin(t * 0.85) * 0.18;
        s.head.rotation.z = Math.sin(t * 0.45) * 0.06;
      } else if (s.variant === 'chat') {
        s.armR.rotation.x = -0.55 + Math.sin(t * 1.4) * 0.16;
        s.head.rotation.y = Math.sin(t * 0.9) * 0.22;
      } else {
        s.armR.rotation.x = -0.95 + Math.sin(t * 0.8) * 0.08;
      }
    }
  }

  reset(): void {
    for (let i = 0; i < this.segments.length; i++) {
      this.segments[i].position.z = 7 - i * SEGMENT_LENGTH;
    }
  }

  dispose(): void {
    this.clearActive();
    for (const g of this.cloudGeos) g.dispose();
    for (const m of this.cloudMats) m.dispose();
  }
}
