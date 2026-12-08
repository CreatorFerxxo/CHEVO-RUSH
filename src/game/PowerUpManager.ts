import * as THREE from 'three';
import type { ProceduralTextureSet } from './ProceduralTextures';
import { LANE_X } from './rules';
import type { LaneIndex, PowerUpType } from './types';

interface PooledPowerUp {
  active: boolean;
  type: PowerUpType;
  x: number;
  baseY: number;
  z: number;
  mesh: THREE.Group;
}

export class PowerUpManager {
  readonly group = new THREE.Group();
  private items: PooledPowerUp[] = [];
  private materials: THREE.Material[] = [];
  private distanceToNextPowerUp = 52;

  constructor(textures: ProceduralTextureSet) {
    // 1. CHARGY ("PONTE LAS PILAS") Portable Battery
    const pbBodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.45,
    });
    const pbLabelMat = new THREE.MeshBasicMaterial({ map: textures.powerBankLabel });
    const pbLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const tipMetalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.2,
      metalness: 0.9,
    });
    const examenMat = new THREE.MeshBasicMaterial({
      map: textures.examenPaper,
      side: THREE.DoubleSide,
    });
    const el100Mat = new THREE.MeshBasicMaterial({
      map: textures.el100Badge,
      side: THREE.DoubleSide,
    });
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.8,
    });
    const fenixCrimsonMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.25,
    });
    const fenixFlameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.2,
    });
    const magnetRedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.35,
    });
    const magnetRingMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.85,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.35,
    });

    this.materials.push(
      pbBodyMat,
      pbLabelMat,
      pbLedMat,
      cableMat,
      tipMetalMat,
      examenMat,
      el100Mat,
      starMat,
      fenixCrimsonMat,
      fenixFlameMat,
      magnetRedMat,
      magnetRingMat,
      ringMat,
      shadowMat,
    );

    const buildChargy = (): THREE.Group => {
      const g = new THREE.Group();
      const bodyWrap = new THREE.Group();
      bodyWrap.position.y = 1.05;

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.02, 0.24), pbBodyMat);
      chassis.castShadow = true;
      bodyWrap.add(chassis);

      const labelFront = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.88), pbLabelMat);
      labelFront.position.z = 0.125;
      const labelBack = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.88), pbLabelMat);
      labelBack.rotation.y = Math.PI;
      labelBack.position.z = -0.125;
      bodyWrap.add(labelFront, labelBack);

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.26), pbLedMat);
      ledBar.position.y = 0.38;
      bodyWrap.add(ledBar);

      const cableLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), cableMat);
      cableLeft.position.set(-0.16, 0.62, 0);
      cableLeft.rotation.z = 0.25;
      const usbCTip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.05), tipMetalMat);
      usbCTip.position.set(-0.21, 0.78, 0);

      const cableRight = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), cableMat);
      cableRight.position.set(0.16, 0.62, 0);
      cableRight.rotation.z = -0.25;
      const lightningTip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.04), tipMetalMat);
      lightningTip.position.set(0.21, 0.78, 0);
      bodyWrap.add(cableLeft, usbCTip, cableRight, lightningTip);

      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      g.add(bodyWrap, shadow);
      return g;
    };

    const buildExamen = (): THREE.Group => {
      const g = new THREE.Group();
      const sheetWrap = new THREE.Group();
      sheetWrap.position.y = 1.08;

      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.08), examenMat);
      sheet.rotation.z = -0.08;
      sheetWrap.add(sheet);

      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMat);
      badge.position.set(0.38, 0.45, 0.06);
      sheetWrap.add(badge);

      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      g.add(sheetWrap, shadow);
      return g;
    };

    const buildFenix = (): THREE.Group => {
      const g = new THREE.Group();
      const wrap = new THREE.Group();
      wrap.position.y = 1.15;

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), el100Mat);
      disc.rotation.x = Math.PI / 2;

      const featherGeoPrimary = new THREE.BoxGeometry(0.52, 0.14, 0.05);
      const featherGeoSecondary = new THREE.BoxGeometry(0.4, 0.11, 0.045);
      const featherGeoTip = new THREE.BoxGeometry(0.28, 0.09, 0.04);

      for (const side of [-1, 1]) {
        const f1 = new THREE.Mesh(featherGeoPrimary, fenixCrimsonMat);
        f1.position.set(side * 0.56, 0.18, -0.02);
        f1.rotation.z = side * -0.42;

        const f2 = new THREE.Mesh(featherGeoSecondary, fenixFlameMat);
        f2.position.set(side * 0.52, 0.02, -0.02);
        f2.rotation.z = side * -0.18;

        const f3 = new THREE.Mesh(featherGeoTip, starMat);
        f3.position.set(side * 0.44, -0.14, -0.02);
        f3.rotation.z = side * 0.08;

        wrap.add(f1, f2, f3);
      }

      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), starMat);
      crest.position.set(0, 0.58, 0);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 24), ringMat);
      wrap.add(disc, crest, ring);

      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.58, 16), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      g.add(wrap, shadow);
      return g;
    };

    const buildMagnet = (): THREE.Group => {
      const g = new THREE.Group();
      const wrap = new THREE.Group();
      wrap.position.y = 1.12;

      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.095, 10, 18, Math.PI),
        magnetRedMat,
      );
      arc.rotation.z = Math.PI;
      arc.position.y = -0.08;
      arc.castShadow = true;

      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.36, 12), magnetRedMat);
        arm.position.set(side * 0.32, 0.1, 0);
        arm.castShadow = true;
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 12), tipMetalMat);
        tip.position.set(side * 0.32, 0.33, 0);
        wrap.add(arm, tip);
      }

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 22), magnetRingMat);
      ring.position.y = 0.05;
      wrap.add(arc, ring);

      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      g.add(wrap, shadow);
      return g;
    };

    for (let i = 0; i < 2; i++) {
      const pb = buildChargy();
      pb.visible = false;
      this.group.add(pb);
      this.items.push({ active: false, type: 'powerbank', x: 0, baseY: 0, z: -200, mesh: pb });

      const ex = buildExamen();
      ex.visible = false;
      this.group.add(ex);
      this.items.push({ active: false, type: 'examen', x: 0, baseY: 0, z: -200, mesh: ex });

      const fenix = buildFenix();
      fenix.visible = false;
      this.group.add(fenix);
      this.items.push({ active: false, type: 'el100', x: 0, baseY: 0, z: -200, mesh: fenix });

      const mag = buildMagnet();
      mag.visible = false;
      this.group.add(mag);
      this.items.push({ active: false, type: 'magnet', x: 0, baseY: 0, z: -200, mesh: mag });
    }
  }

  hasActiveNearZ(z: number, halfMargin = 7.5): boolean {
    for (const item of this.items) {
      if (!item.active) continue;
      if (Math.abs(item.z - z) <= halfMargin) return true;
    }
    return false;
  }

  hasActiveNearPos(x: number, y: number, z: number, radiusZ = 2.0, radiusX = 1.15): boolean {
    for (const item of this.items) {
      if (!item.active) continue;
      if (
        Math.abs(item.x - x) <= radiusX &&
        Math.abs(item.baseY + 1.08 - y) <= 1.6 &&
        Math.abs(item.z - z) <= radiusZ
      ) {
        return true;
      }
    }
    return false;
  }

  trySpawnInOpenLane(
    openLane: LaneIndex,
    spawnZ: number,
    travelDelta: number,
    baseY = 0,
    isBlocked?: (x: number, y: number, z: number) => boolean,
  ): void {
    this.distanceToNextPowerUp -= travelDelta;
    if (this.distanceToNextPowerUp > 0) return;

    const x = LANE_X[openLane];
    const candidateZ = spawnZ - 4;
    if (
      this.hasActiveNearPos(x, baseY + 1.08, candidateZ, 2.5, 1.2) ||
      isBlocked?.(x, baseY + 1.08, candidateZ)
    ) {
      return;
    }

    const roll = Math.random();
    const wantType: PowerUpType =
      roll < 0.28 ? 'powerbank' : roll < 0.56 ? 'magnet' : roll < 0.8 ? 'examen' : 'el100';
    const slot = this.items.find((item) => !item.active && item.type === wantType);
    if (slot) {
      slot.active = true;
      slot.x = x;
      slot.baseY = baseY;
      slot.z = candidateZ;
      slot.mesh.position.set(slot.x, baseY, slot.z);
      slot.mesh.visible = true;
      this.distanceToNextPowerUp = 64 + Math.random() * 38;
    }
  }

  update(
    speed: number,
    dt: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    onCollected: (type: PowerUpType, x: number, y: number) => void,
  ): void {
    const travel = speed * dt;
    for (const item of this.items) {
      if (!item.active) continue;
      item.z += travel;
      item.mesh.position.z = item.z;
      const visual = item.mesh.children[0];
      if (visual) {
        visual.rotation.y = elapsed * 2.4;
        visual.position.y = 1.08 + Math.sin(elapsed * 4.5) * 0.14;
      }

      if (item.z > 10) {
        item.active = false;
        item.mesh.visible = false;
        continue;
      }

      const targetY = item.baseY + 1.08;
      const dx = Math.abs(playerX - item.x);
      const dy = Math.abs(playerY + 0.85 - targetY);
      const dz = Math.abs(item.z);
      if (dx < 0.98 && dy < 1.3 && dz < 0.98) {
        item.active = false;
        item.mesh.visible = false;
        onCollected(item.type, item.x, targetY);
      }
    }
  }

  reset(): void {
    for (const item of this.items) {
      item.active = false;
      item.mesh.visible = false;
    }
    this.distanceToNextPowerUp = 48;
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
