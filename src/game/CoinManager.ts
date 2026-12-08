import * as THREE from 'three';
import { LANE_X, shouldMagnetAttractCoin } from './rules';
import type { LaneIndex } from './types';

interface PooledCoin {
  active: boolean;
  isAerial: boolean;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
}

interface ParticleSlot {
  active: boolean;
  age: number;
  life: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
}

const COIN_POOL_SIZE = 72;
const PARTICLE_POOL_SIZE = 96;

export class CoinManager {
  readonly group = new THREE.Group();
  private coins: PooledCoin[] = [];
  private particles: ParticleSlot[] = [];
  private particleMesh: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();
  private colorScratch = new THREE.Color();
  private particleCursor = 0;

  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];

  constructor(contactShadowTex: THREE.Texture) {
    const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.09, 20);
    coinGeo.rotateX(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.27, 0.035, 8, 20);
    const shadowGeo = new THREE.CircleGeometry(0.34, 12);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.18,
      metalness: 0.92,
      emissive: 0x78350f,
      emissiveIntensity: 0.22,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.22,
      metalness: 0.95,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.28,
    });

    this.sharedGeos.push(coinGeo, rimGeo, shadowGeo);
    this.sharedMats.push(goldMat, rimMat, shadowMat);

    for (let i = 0; i < COIN_POOL_SIZE; i++) {
      const coinGroup = new THREE.Group();
      const disc = new THREE.Mesh(coinGeo, goldMat);
      disc.position.y = 0.72;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(0, 0.72, 0.048);
      const rimBack = new THREE.Mesh(rimGeo, rimMat);
      rimBack.position.set(0, 0.72, -0.048);
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      coinGroup.add(disc, rim, rimBack, shadow);
      coinGroup.visible = false;
      this.group.add(coinGroup);
      this.coins.push({
        active: false,
        isAerial: false,
        lane: 1,
        x: 0,
        y: 0.72,
        z: -200,
        mesh: coinGroup,
      });
    }

    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.sharedGeos.push(pGeo);
    this.sharedMats.push(pMat);
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        age: 0,
        life: 0.4,
        px: 0,
        py: -50,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0,
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, this.colorScratch.setHex(0xfacc15));
    }
    this.group.add(this.particleMesh);
  }

  spawnTrail(
    lane: LaneIndex,
    startZ: number,
    count: number,
    heightY = 0.78,
    stepZ = 2.35,
    isAerial = false,
    isBlocked?: (x: number, y: number, z: number) => boolean,
  ): void {
    let spawned = 0;
    const clampedCount = Math.min(7, Math.max(3, count));
    const laneX = LANE_X[lane];
    for (let step = 0; step < clampedCount; step++) {
      const z = startZ - step * stepZ;
      if (isBlocked?.(laneX, heightY, z)) continue;
      const slot = this.coins.find((c) => !c.active);
      if (!slot) break;
      slot.active = true;
      slot.isAerial = isAerial;
      slot.lane = lane;
      slot.x = laneX;
      slot.y = heightY;
      slot.z = z;
      slot.mesh.position.set(slot.x, 0, slot.z);
      slot.mesh.children[0].position.y = slot.y;
      slot.mesh.children[1].position.y = slot.y;
      slot.mesh.children[2].position.y = slot.y;
      if (slot.mesh.children[3]) {
        slot.mesh.children[3].visible = !isAerial && heightY < 2.0;
      }
      slot.mesh.visible = true;
      spawned++;
      if (spawned >= clampedCount) break;
    }
  }

  spawnPositions(
    coords: readonly { lane: LaneIndex; x: number; y: number; z: number }[],
    isAerial = false,
    isBlocked?: (x: number, y: number, z: number) => boolean,
  ): void {
    let idx = 0;
    for (const c of this.coins) {
      while (idx < coords.length && isBlocked?.(coords[idx].x, coords[idx].y, coords[idx].z)) {
        idx++;
      }
      if (idx >= coords.length) break;
      if (c.active) continue;
      const pt = coords[idx++];
      c.active = true;
      c.isAerial = isAerial;
      c.lane = pt.lane;
      c.x = pt.x;
      c.y = pt.y;
      c.z = pt.z;
      c.mesh.position.set(c.x, 0, c.z);
      c.mesh.children[0].position.y = c.y;
      c.mesh.children[1].position.y = c.y;
      c.mesh.children[2].position.y = c.y;
      if (c.mesh.children[3]) {
        c.mesh.children[3].visible = !isAerial && c.y < 1.85;
      }
      c.mesh.visible = true;
    }
  }

  retireAerialCoins(): number {
    let retired = 0;
    for (const c of this.coins) {
      if (!c.active || !c.isAerial) continue;
      if (c.mesh.visible && c.z > -22 && c.z < 5) {
        this.emitBurst(c.x, c.y, c.z, 4, 0xfef08a);
      }
      c.active = false;
      c.isAerial = false;
      c.z = -200;
      c.mesh.visible = false;
      c.mesh.position.set(0, -50, -200);
      retired++;
    }
    return retired;
  }

  getActiveAerialCoinCount(): number {
    let count = 0;
    for (const c of this.coins) {
      if (c.active && c.isAerial) count++;
    }
    return count;
  }

  getActiveAerialCoinLanes(): LaneIndex[] {
    const lanes = new Set<LaneIndex>();
    for (const c of this.coins) {
      if (c.active && c.isAerial) lanes.add(c.lane);
    }
    return Array.from(lanes).sort();
  }

  emitBurst(x: number, y: number, z: number, count: number, hexColor: number): void {
    this.colorScratch.setHex(hexColor);
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 2.5 + Math.random() * 4.5;
      slot.active = true;
      slot.age = 0;
      slot.life = 0.35 + Math.random() * 0.25;
      slot.px = x;
      slot.py = y;
      slot.pz = z;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 2.5 + Math.random() * 4.2;
      slot.vz = Math.sin(angle) * speed;
      slot.scale = 0.8 + Math.random() * 0.7;
      this.particleMesh.setColorAt(this.particleCursor, this.colorScratch);
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  emitGoldTrailParticle(x: number, y: number): void {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    this.colorScratch.setHex(0xfef08a);
    slot.active = true;
    slot.age = 0;
    slot.life = 0.45;
    slot.px = x + (Math.random() - 0.5) * 0.55;
    slot.py = y + 0.3 + Math.random() * 0.9;
    slot.pz = 0.2;
    slot.vx = (Math.random() - 0.5) * 0.8;
    slot.vy = 0.8 + Math.random() * 1.1;
    slot.vz = 4.2;
    slot.scale = 0.65;
    this.particleMesh.setColorAt(this.particleCursor, this.colorScratch);
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  update(
    speed: number,
    dt: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    magnetActive: boolean,
    el100Active: boolean,
    onCoinCollected: (x: number, y: number) => void,
  ): void {
    const travel = speed * dt;
    for (const c of this.coins) {
      if (!c.active) continue;
      c.z += travel;

      // Dedicated IMÁN attracts standard non-aerial coins across all 3 lanes; EL FÉNIX & CHARGY never magnetize
      const canMagnetPull = shouldMagnetAttractCoin(c.y, c.isAerial, playerY, magnetActive, el100Active);
      const pullMinZ = -13;
      if (canMagnetPull && c.z > pullMinZ && c.z < 2.8) {
        c.x = THREE.MathUtils.damp(c.x, playerX, 13.5, dt);
        c.y = THREE.MathUtils.damp(c.y, playerY + 0.85, 13.5, dt);
      }

      c.mesh.position.set(c.x, 0, c.z);
      const bob = Math.sin(elapsed * 5 + c.z * 0.3) * 0.08;
      c.mesh.children[0].position.y = c.y + bob;
      c.mesh.children[1].position.y = c.y + bob;
      c.mesh.children[2].position.y = c.y + bob;
      c.mesh.children[0].rotation.y = elapsed * 3.8;
      c.mesh.children[1].rotation.y = elapsed * 3.8;
      c.mesh.children[2].rotation.y = elapsed * 3.8;

      if (c.z > 10) {
        c.active = false;
        c.isAerial = false;
        c.mesh.visible = false;
        continue;
      }

      if (!c.mesh.visible) continue;

      const dx = Math.abs(playerX - c.x);
      const dy = Math.abs(playerY + 0.85 - c.y);
      const dz = Math.abs(c.z);
      const collectRadius = canMagnetPull ? 1.55 : 0.98;
      if (dx < collectRadius && dy < 1.18 && dz < collectRadius) {
        c.active = false;
        c.isAerial = false;
        c.mesh.visible = false;
        this.emitBurst(c.x, c.y, 0, 7, 0xfacc15);
        onCoinCollected(c.x, c.y);
      }
    }

    let anyChanged = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      const t = 1 - p.age / p.life;
      const s = p.scale * t;
      this.dummy.position.set(p.px, p.py, p.pz);
      this.dummy.rotation.set(p.age * 8, p.age * 6, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  reset(): void {
    for (const c of this.coins) {
      c.active = false;
      c.isAerial = false;
      c.z = -200;
      c.mesh.visible = false;
    }
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles[i].active = false;
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
  }
}
