import * as THREE from 'three';
import { getNextExtraDelaySeconds } from './rules';

export class ExtraObstacleManager {
  readonly group = new THREE.Group();
  private barGroup = new THREE.Group();
  private haloMesh: THREE.Mesh;
  private coreMesh: THREE.Mesh;
  private coreMat: THREE.MeshStandardMaterial;
  private haloMat: THREE.MeshBasicMaterial;
  private capMat: THREE.MeshStandardMaterial;
  private curtainMat: THREE.MeshBasicMaterial;
  private geometries: THREE.BufferGeometry[] = [];

  private active = false;
  private triggeredThisSpawn = false;
  private z = -200;
  private nextSpawnTimer = 0;

  constructor() {
    this.nextSpawnTimer = getNextExtraDelaySeconds();

    this.coreMat = new THREE.MeshStandardMaterial({
      color: 0xff1e2d,
      emissive: 0xff1111,
      emissiveIntensity: 1.8,
      roughness: 0.22,
      metalness: 0.25,
    });
    this.haloMat = new THREE.MeshBasicMaterial({
      color: 0xff3b3b,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.capMat = new THREE.MeshStandardMaterial({
      color: 0x450a0a,
      emissive: 0x991b1b,
      emissiveIntensity: 0.6,
      roughness: 0.35,
      metalness: 0.55,
    });

    const coreGeo = new THREE.CylinderGeometry(0.16, 0.16, 7.6, 16);
    coreGeo.rotateZ(Math.PI / 2);
    const haloGeo = new THREE.CylinderGeometry(0.34, 0.34, 7.7, 16);
    haloGeo.rotateZ(Math.PI / 2);
    const capGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.34, 14);
    capGeo.rotateZ(Math.PI / 2);
    const ringGeo = new THREE.TorusGeometry(0.26, 0.05, 8, 18);
    ringGeo.rotateY(Math.PI / 2);
    const curtainGeo = new THREE.PlaneGeometry(7.6, 5.2);
    const floorStripGeo = new THREE.PlaneGeometry(7.6, 0.75);
    this.geometries.push(coreGeo, haloGeo, capGeo, ringGeo, curtainGeo, floorStripGeo);

    this.coreMesh = new THREE.Mesh(coreGeo, this.coreMat);
    this.coreMesh.position.y = 1.05;

    this.haloMesh = new THREE.Mesh(haloGeo, this.haloMat);
    this.haloMesh.position.y = 1.05;

    const upperBar = new THREE.Mesh(coreGeo, this.coreMat);
    upperBar.position.y = 4.65;
    upperBar.scale.set(1, 0.65, 0.65);

    this.curtainMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const curtain = new THREE.Mesh(curtainGeo, this.curtainMat);
    curtain.position.y = 2.6;

    const floorStrip = new THREE.Mesh(floorStripGeo, this.haloMat);
    floorStrip.rotation.x = -Math.PI / 2;
    floorStrip.position.y = 0.04;

    const capL = new THREE.Mesh(capGeo, this.capMat);
    capL.position.set(-3.8, 1.05, 0);
    const capR = new THREE.Mesh(capGeo, this.capMat);
    capR.position.set(3.8, 1.05, 0);

    this.barGroup.add(this.coreMesh, this.haloMesh, upperBar, curtain, floorStrip, capL, capR);

    // Glowing warning bands spaced across the 3 lanes
    for (const bx of [-2.2, 0, 2.2]) {
      const band = new THREE.Mesh(ringGeo, this.coreMat);
      band.position.set(bx, 1.05, 0);
      this.barGroup.add(band);
    }

    this.barGroup.visible = false;
    this.group.add(this.barGroup);
  }

  isActive(): boolean {
    return this.active;
  }

  triggerForTest(z = -24): void {
    this.active = true;
    this.triggeredThisSpawn = false;
    this.z = z;
    this.barGroup.position.set(0, 0, z);
    this.barGroup.visible = true;
  }

  update(
    speed: number,
    dt: number,
    elapsed: number,
    canSpawnAtZ: (spawnZ: number) => boolean,
    onCrossedPlayer: () => void,
  ): void {
    if (!this.active) {
      this.nextSpawnTimer -= dt;
      if (this.nextSpawnTimer <= 0) {
        const spawnZ = -88;
        if (canSpawnAtZ(spawnZ)) {
          this.active = true;
          this.triggeredThisSpawn = false;
          this.z = spawnZ;
          this.barGroup.position.set(0, 0, spawnZ);
          this.barGroup.visible = true;
          this.nextSpawnTimer = getNextExtraDelaySeconds();
        } else {
          // Wait briefly until an obstacle-free window opens
          this.nextSpawnTimer = 0.25;
        }
      }
      return;
    }

    this.z += speed * dt;
    this.barGroup.position.z = this.z;

    const pulse = 1 + Math.sin(elapsed * 12) * 0.14;
    this.haloMesh.scale.set(1, pulse, pulse);
    this.coreMat.emissiveIntensity = 1.55 + Math.sin(elapsed * 10) * 0.45;
    this.haloMat.opacity = 0.28 + Math.sin(elapsed * 12) * 0.1;

    if (!this.triggeredThisSpawn && this.z >= -0.35) {
      this.triggeredThisSpawn = true;
      onCrossedPlayer();
    }

    if (this.z > 10) {
      this.active = false;
      this.triggeredThisSpawn = false;
      this.z = -200;
      this.barGroup.visible = false;
    }
  }

  reset(): void {
    this.active = false;
    this.triggeredThisSpawn = false;
    this.z = -200;
    this.barGroup.visible = false;
    this.nextSpawnTimer = getNextExtraDelaySeconds();
  }

  dispose(): void {
    this.coreMat.dispose();
    this.haloMat.dispose();
    this.capMat.dispose();
    this.curtainMat.dispose();
    for (const g of this.geometries) g.dispose();
  }
}
