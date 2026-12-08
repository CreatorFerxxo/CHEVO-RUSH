import * as THREE from 'three';
import type { ProceduralTextureSet } from './ProceduralTextures';
import type { CharacterId, SkinId } from './types';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  glassesGroup: THREE.Group;
  tailGroup: THREE.Group | null;
  electricShield: THREE.Mesh;
  magnetFieldGroup: THREE.Group;
  examenAura: THREE.Mesh;
  el100WingsGroup: THREE.Group;
  goldAuraGroup: THREE.Group;
  dizzyStarsGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  turntableBase: THREE.Group;
  activeCharacter: CharacterId;
  activeSkin: SkinId;
  setActiveLook: (skinId: SkinId) => void;
  setTurntableVisible: (visible: boolean) => void;
  setPowerBankActive: (active: boolean, elapsed: number) => void;
  triggerShieldBreak: () => void;
  updateShieldBreak: (dt: number) => void;
  setMagnetActive: (active: boolean, elapsed: number) => void;
  setExamenActive: (active: boolean, elapsed: number) => void;
  setEl100Active: (active: boolean, elapsed: number) => void;
  setGlassesVisible: (visible: boolean) => void;
  setStumbleFlash: (flashing: boolean) => void;
  setDizzyActive: (active: boolean, elapsed: number) => void;
  updateGoldAura: (elapsed: number) => void;
  dispose: () => void;
}

export function createCharacterRig(
  textures: ProceduralTextureSet,
  initialSkin: SkinId = 'chevo_clasico',
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Vestidor 3D Podium / Turntable Disc (grounded at y = 0)
  const turntableBase = new THREE.Group();
  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.3,
    metalness: 0.6,
  });
  const podiumRimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.85,
  });
  const podiumDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.08, 32), podiumMat);
  podiumDisc.position.y = -0.026;
  podiumDisc.receiveShadow = true;
  const podiumRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.03, 10, 36), podiumRimMat);
  podiumRing.rotation.x = Math.PI / 2;
  podiumRing.position.y = 0.018;
  turntableBase.add(podiumDisc, podiumRing);
  turntableBase.visible = false;
  root.add(turntableBase);

  // Contact shadow disc grounded on the floor
  const shadowGeo = new THREE.CircleGeometry(0.68, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.022;
  root.add(contactShadow);

  // Shared Dynamic Materials
  const skinToneMat = new THREE.MeshStandardMaterial({ color: 0xd49c76, roughness: 0.65, metalness: 0.02 });
  const cheekToneMat = new THREE.MeshStandardMaterial({ color: 0xc98965, roughness: 0.7, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.86, metalness: 0.04 });
  const glassesFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.24, metalness: 0.28 });
  const glassesLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const eyeDarkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 });

  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x182b4a, roughness: 0.64, metalness: 0.06 });
  const jacketRibMat = new THREE.MeshStandardMaterial({ color: 0x101d35, roughness: 0.72 });
  const sweaterMat = new THREE.MeshStandardMaterial({ color: 0x1b325f, roughness: 0.78 });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: textures.chevoShirtStripes,
    color: 0xffffff,
    roughness: 0.7,
  });
  const whiteCottonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x182b4a, roughness: 0.64, metalness: 0.06 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x1b325f, roughness: 0.74 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52 });
  const shoeStripeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.38 });
  const zipMetalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 });

  // Costume-specific materials
  const paletaVestSeamMat = new THREE.MeshStandardMaterial({ color: 0x3b2113, roughness: 0.78 });
  const paletaBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 });
  const paletaRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 });
  const loteriaMat = new THREE.MeshBasicMaterial({ map: textures.loteriaCard });
  const mazapanMat = new THREE.MeshBasicMaterial({ map: textures.mazapanFront });
  const mazapanBodyMat = new THREE.MeshStandardMaterial({ color: 0xead4ae, roughness: 0.82 });
  const potatoMat = new THREE.MeshStandardMaterial({ color: 0xb6864c, roughness: 0.88 });
  const potatoSpotMat = new THREE.MeshStandardMaterial({ color: 0x785026, roughness: 0.9 });

  const cementSackMat = new THREE.MeshStandardMaterial({
    map: textures.cementitoLabel,
    color: 0xffffff,
    roughness: 0.76,
  });
  const cementBodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
  const capRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const gloveWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

  const ratFurMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  const ratPinkMat = new THREE.MeshStandardMaterial({ color: 0xf4a8b8, roughness: 0.6 });

  // Torso Root (pivot at hips y = 0.74)
  const torso = new THREE.Group();
  torso.position.set(0, 0.74, 0);
  bodyPivot.add(torso);

  // =====================================================
  // 1. SCULPTED ORGANIC CHEVO TORSO + SKIN SUB-GROUPS
  // =====================================================
  const chevoTorsoGroup = new THREE.Group();
  torso.add(chevoTorsoGroup);

  // Organic tapered torso silhouette (capsule/lathe feel: broader rounded shoulders, gentle waist, rounded hips)
  const torsoMesh = new THREE.Group();
  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.258, 0.52, 20), jacketMat);
  chestCore.scale.set(1.08, 1.0, 0.72);
  chestCore.position.y = 0.32;
  chestCore.castShadow = true;

  const shoulderDome = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 14), jacketMat);
  shoulderDome.scale.set(1.09, 0.44, 0.72);
  shoulderDome.position.y = 0.54;
  shoulderDome.castShadow = true;

  const waistPelvis = new THREE.Mesh(new THREE.SphereGeometry(0.258, 18, 12), jacketMat);
  waistPelvis.scale.set(1.08, 0.46, 0.73);
  waistPelvis.position.y = 0.08;
  waistPelvis.castShadow = true;

  torsoMesh.add(chestCore, shoulderDome, waistPelvis);
  chevoTorsoGroup.add(torsoMesh);

  // Clásico Details: Curved padded stand collar + Navy V-neck sweater + Striped collared shirt + Quilted jacket seams
  const chevoClasicoGroup = new THREE.Group();

  const standCollarArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.052, 10, 18, Math.PI * 1.42),
    jacketMat,
  );
  standCollarArc.rotation.x = Math.PI / 2;
  standCollarArc.rotation.z = Math.PI * 0.79;
  standCollarArc.position.set(0, 0.635, -0.015);
  chevoClasicoGroup.add(standCollarArc);

  const sweaterFront = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.115, 0.46, 16, 1, false, -0.75, 1.5),
    sweaterMat,
  );
  sweaterFront.scale.set(1.08, 1.0, 0.75);
  sweaterFront.position.set(0, 0.32, 0.11);
  chevoClasicoGroup.add(sweaterFront);

  const shirtNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.112, 0.12, 14), shirtMat);
  shirtNeck.position.set(0, 0.59, 0.03);
  const collarTabL = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.05, 4, 8), shirtMat);
  collarTabL.position.set(-0.068, 0.56, 0.148);
  collarTabL.rotation.z = -0.52;
  const collarTabR = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.05, 4, 8), shirtMat);
  collarTabR.position.set(0.068, 0.56, 0.148);
  collarTabR.rotation.z = 0.52;
  chevoClasicoGroup.add(shirtNeck, collarTabL, collarTabR);

  // Silver vertical chest zipper pocket
  const chestZip = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.16, 4, 6), zipMetalMat);
  chestZip.position.set(0.185, 0.42, 0.172);
  chevoClasicoGroup.add(chestZip);

  // Curved quilted front & back puffer seams wrapping torso naturally
  for (let r = 0; r < 4; r++) {
    const y = 0.14 + r * 0.115;
    const quiltFrontL = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.11, 4, 8), jacketRibMat);
    quiltFrontL.rotation.z = Math.PI / 2;
    quiltFrontL.position.set(-0.195, y, 0.162);
    const quiltFrontR = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.11, 4, 8), jacketRibMat);
    quiltFrontR.rotation.z = Math.PI / 2;
    quiltFrontR.position.set(0.195, y, 0.162);

    const chevBackL = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.18, 4, 8), jacketRibMat);
    chevBackL.rotation.z = Math.PI / 2 - 0.22;
    chevBackL.position.set(-0.11, y + 0.02, -0.175);
    const chevBackR = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.18, 4, 8), jacketRibMat);
    chevBackR.rotation.z = Math.PI / 2 + 0.22;
    chevBackR.position.set(0.11, y + 0.02, -0.175);
    chevoClasicoGroup.add(quiltFrontL, quiltFrontR, chevBackL, chevBackR);
  }
  chevoTorsoGroup.add(chevoClasicoGroup);

  // =====================================================
  // PALETA PAYASO (Strictly matching official character sheet)
  // - White long sleeves (sleeveMat = 0xf1f5f9) & white shirt collar peek
  // - Brown vest with rounded hem
  // - FRONT (+Z) ONLY: 2 puffy blue circles on upper chest + 1 big curved red smile on lower abdomen
  // - BACK (-Z): Clean plain brown vest with subtle center seam (ZERO blue circles or red mouth!)
  // =====================================================
  const paletaGroup = new THREE.Group();

  const paletaVestSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.278, 0.305, 0.17, 20), jacketMat);
  paletaVestSkirt.scale.set(1.08, 1.0, 0.74);
  paletaVestSkirt.position.y = 0.02;
  paletaVestSkirt.castShadow = true;

  const paletaShirtCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.118, 0.028, 10, 20),
    whiteCottonMat,
  );
  paletaShirtCollar.rotation.x = Math.PI / 2 + 0.18;
  paletaShirtCollar.position.set(0, 0.625, 0.02);

  // Subtle plain brown center back seam (faithful to back view on reference sheet)
  const backVestSeam = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.48, 4, 6), paletaVestSeamMat);
  backVestSeam.position.set(0, 0.32, -0.19);

  // FRONT ONLY: Two puffy blue circular pads on upper chest
  const bluePadGeo = new THREE.SphereGeometry(0.092, 18, 14);
  const bluePadL = new THREE.Mesh(bluePadGeo, paletaBlueMat);
  bluePadL.scale.set(1.0, 1.0, 0.44);
  bluePadL.position.set(-0.125, 0.445, 0.195);
  bluePadL.castShadow = true;

  const bluePadR = new THREE.Mesh(bluePadGeo, paletaBlueMat);
  bluePadR.scale.set(1.0, 1.0, 0.44);
  bluePadR.position.set(0.125, 0.445, 0.195);
  bluePadR.castShadow = true;

  // FRONT ONLY: Big curved smiling red mouth cushion on lower abdomen
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, 0.215, 0.198),
    new THREE.Vector3(-0.075, 0.165, 0.215),
    new THREE.Vector3(0, 0.15, 0.222),
    new THREE.Vector3(0.075, 0.165, 0.215),
    new THREE.Vector3(0.145, 0.215, 0.198),
  ]);
  const redMouthTube = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 20, 0.056, 12, false),
    paletaRedMat,
  );
  redMouthTube.castShadow = true;
  const mouthCapL = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), paletaRedMat);
  mouthCapL.position.set(-0.145, 0.215, 0.198);
  const mouthCapR = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), paletaRedMat);
  mouthCapR.position.set(0.145, 0.215, 0.198);

  paletaGroup.add(
    paletaVestSkirt,
    paletaShirtCollar,
    backVestSeam,
    bluePadL,
    bluePadR,
    redMouthTube,
    mouthCapL,
    mouthCapR,
  );
  chevoTorsoGroup.add(paletaGroup);

  // Lotería Festive Details
  const loteriaGroup = new THREE.Group();
  const lotFront = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.48), loteriaMat);
  lotFront.position.set(0, 0.33, 0.198);
  const lotBack = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.48), loteriaMat);
  lotBack.rotation.y = Math.PI;
  lotBack.position.set(0, 0.33, -0.198);
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.042, 8, 22), paletaRedMat);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1.16, 0.78, 1);
  sash.position.set(0, 0.08, 0);
  loteriaGroup.add(lotFront, lotBack, sash);
  chevoTorsoGroup.add(loteriaGroup);

  // Mazapán Rounded Costume Body
  const mazapanGroup = new THREE.Group();
  const mazDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.38, 22), mazapanBodyMat);
  mazDisc.rotation.x = Math.PI / 2;
  mazDisc.position.set(0, 0.32, 0);
  mazDisc.castShadow = true;
  const mazStickerF = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), mazapanMat);
  mazStickerF.position.set(0, 0.32, 0.195);
  const mazStickerB = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), mazapanMat);
  mazStickerB.rotation.y = Math.PI;
  mazStickerB.position.set(0, 0.32, -0.195);
  mazapanGroup.add(mazDisc, mazStickerF, mazStickerB);
  chevoTorsoGroup.add(mazapanGroup);

  // Chevo Papa (Irregular Tuber Potato Costume)
  const chevoPapaGroup = new THREE.Group();
  const tuberBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), potatoMat);
  tuberBody.scale.set(1.06, 1.18, 0.88);
  tuberBody.position.set(0, 0.32, 0);
  tuberBody.castShadow = true;
  const tuberLump = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), potatoMat);
  tuberLump.position.set(0.18, 0.45, -0.12);
  const spotCoords = [
    [-0.18, 0.42, 0.32],
    [0.16, 0.22, 0.33],
    [-0.14, 0.26, -0.32],
    [0.2, 0.48, -0.26],
  ];
  chevoPapaGroup.add(tuberBody, tuberLump);
  for (const [sx, sy, sz] of spotCoords) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), potatoSpotMat);
    spot.scale.set(1.2, 0.7, 0.6);
    spot.position.set(sx, sy, sz);
    chevoPapaGroup.add(spot);
  }
  chevoTorsoGroup.add(chevoPapaGroup);

  // =====================================================
  // 2. CEMENTITO CRUZ AZUL INDEPENDENT TORSO
  // =====================================================
  const cementitoTorsoGroup = new THREE.Group();
  const sackMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.38), cementSackMat);
  sackMesh.position.y = 0.42;
  sackMesh.castShadow = true;
  const cornerGeo = new THREE.ConeGeometry(0.11, 0.18, 6);
  const cornerOffsets = [
    [-0.3, 0.86, 0.25],
    [0.3, 0.86, -0.25],
    [-0.3, -0.02, -0.25],
    [0.3, -0.02, 0.25],
  ];
  cementitoTorsoGroup.add(sackMesh);
  for (const [cx, cy, rotZ] of cornerOffsets) {
    const c = new THREE.Mesh(cornerGeo, cementBodyMat);
    c.position.set(cx, cy, 0);
    c.rotation.z = rotZ;
    cementitoTorsoGroup.add(c);
  }
  for (const zSign of [1, -1]) {
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), eyeWhiteMat);
    eyeL.position.set(-0.12, 0.56, zSign * 0.195);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), eyeWhiteMat);
    eyeR.position.set(0.12, 0.56, zSign * 0.195);
    const pupL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeDarkMat);
    pupL.position.set(-0.12, 0.56, zSign * 0.232);
    const pupR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeDarkMat);
    pupR.position.set(0.12, 0.56, zSign * 0.232);
    cementitoTorsoGroup.add(eyeL, eyeR, pupL, pupR);
  }
  const cemSmile = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 14, Math.PI), mouthMat);
  cemSmile.rotation.z = Math.PI;
  cemSmile.position.set(0, 0.42, 0.2);
  cementitoTorsoGroup.add(cemSmile);

  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    capRedMat,
  );
  capCrown.position.set(0, 0.82, 0);
  const capBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.03, 16, 1, false, -0.9, 1.8),
    capRedMat,
  );
  capBrim.position.set(0, 0.84, 0.12);
  capBrim.rotation.x = 0.15;
  cementitoTorsoGroup.add(capCrown, capBrim);
  torso.add(cementitoTorsoGroup);

  // =====================================================
  // 3. RATITA PAPA INDEPENDENT TORSO
  // =====================================================
  const ratitaTorsoGroup = new THREE.Group();
  const ratPotato = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 14), potatoMat);
  ratPotato.scale.set(1.05, 1.15, 0.92);
  ratPotato.position.set(0, 0.34, 0);
  ratPotato.castShadow = true;
  ratitaTorsoGroup.add(ratPotato);
  for (const [sx, sy, sz] of spotCoords) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), potatoSpotMat);
    spot.position.set(sx * 0.92, sy, sz * 0.92);
    ratitaTorsoGroup.add(spot);
  }
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.18, -0.34);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.05, -0.22),
    new THREE.Vector3(-0.06, 0.22, -0.4),
    new THREE.Vector3(0.02, 0.42, -0.48),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.026, 8, false), ratPinkMat);
  tailGroup.add(tailMesh);
  ratitaTorsoGroup.add(tailGroup);
  torso.add(ratitaTorsoGroup);

  // =====================================================
  // SCULPTED HEAD GROUP (Chevo Likeness + Ratita Mouse Head)
  // =====================================================
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  torso.add(head);

  const chevoHeadGroup = new THREE.Group();
  head.add(chevoHeadGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.104, 0.13, 14), skinToneMat);
  neck.position.y = 0.03;
  chevoHeadGroup.add(neck);

  // Smooth oval cranium + fuller cheeks + rounded chin matching reference sheet
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), skinToneMat);
  cranium.scale.set(1.0, 1.09, 0.96);
  cranium.position.y = 0.27;
  cranium.castShadow = true;

  const jawFill = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), cheekToneMat);
  jawFill.scale.set(1.14, 0.74, 0.88);
  jawFill.position.set(0, 0.17, 0.072);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), skinToneMat);
  chin.scale.set(1.05, 0.72, 0.85);
  chin.position.set(0, 0.112, 0.125);
  chevoHeadGroup.add(cranium, jawFill, chin);

  // Rounded ears
  const earGeo = new THREE.SphereGeometry(0.05, 12, 10);
  const earL = new THREE.Mesh(earGeo, skinToneMat);
  earL.scale.set(0.75, 1.18, 0.7);
  earL.position.set(-0.24, 0.258, -0.01);
  const earR = new THREE.Mesh(earGeo, skinToneMat);
  earR.scale.set(0.75, 1.18, 0.7);
  earR.position.set(0.24, 0.258, -0.01);
  chevoHeadGroup.add(earL, earR);

  // Sculpted organic short hair (zero boxes!)
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.248, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat,
  );
  hairTop.scale.set(1.01, 1.06, 0.97);
  hairTop.position.set(0, 0.312, -0.018);
  hairTop.rotation.x = -0.22;
  hairTop.castShadow = true;

  const hairBackFade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.165, 0.2, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9),
    hairMat,
  );
  hairBackFade.position.set(0, 0.245, -0.032);

  const sideBurnL = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.06, 4, 8), hairMat);
  sideBurnL.position.set(-0.218, 0.295, 0.038);
  const sideBurnR = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.06, 4, 8), hairMat);
  sideBurnR.position.set(0.218, 0.295, 0.038);

  const crownPatch = new THREE.Mesh(new THREE.CircleGeometry(0.048, 12), skinToneMat);
  crownPatch.position.set(0.012, 0.445, -0.17);
  crownPatch.rotation.x = -0.58;
  chevoHeadGroup.add(hairTop, hairBackFade, sideBurnL, sideBurnR, crownPatch);

  // Eyes, Expressive Brows, Nose & Smile
  const eyeGeo = new THREE.SphereGeometry(0.038, 12, 10);
  const eyeL = new THREE.Mesh(eyeGeo, eyeWhiteMat);
  eyeL.position.set(-0.08, 0.282, 0.212);
  const eyeR = new THREE.Mesh(eyeGeo, eyeWhiteMat);
  eyeR.position.set(0.08, 0.282, 0.212);

  const pupilGeo = new THREE.SphereGeometry(0.021, 10, 8);
  const pupilL = new THREE.Mesh(pupilGeo, eyeDarkMat);
  pupilL.position.set(-0.08, 0.282, 0.242);
  const pupilR = new THREE.Mesh(pupilGeo, eyeDarkMat);
  pupilR.position.set(0.08, 0.282, 0.242);

  const browGeo = new THREE.CapsuleGeometry(0.011, 0.072, 4, 8);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.rotation.z = Math.PI / 2 + 0.08;
  browL.position.set(-0.082, 0.354, 0.222);
  const browR = new THREE.Mesh(browGeo, hairMat);
  browR.rotation.z = Math.PI / 2 - 0.08;
  browR.position.set(0.082, 0.354, 0.222);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), cheekToneMat);
  nose.scale.set(1.05, 1.1, 1.25);
  nose.position.set(0, 0.224, 0.246);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 16, Math.PI), mouthMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.162, 0.224);
  chevoHeadGroup.add(eyeL, eyeR, pupilL, pupilR, browL, browR, nose, smile);

  // Signature Rectangular Black Glasses
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.282, 0.248);
  const buildRim = (xOffset: number) => {
    const rim = new THREE.Group();
    rim.position.x = xOffset;
    const topBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.118, 4, 8), glassesFrameMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.y = 0.044;
    const botBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.118, 4, 8), glassesFrameMat);
    botBar.rotation.z = Math.PI / 2;
    botBar.position.y = -0.044;
    const leftBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.072, 4, 8), glassesFrameMat);
    leftBar.position.x = -0.064;
    const rightBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.072, 4, 8), glassesFrameMat);
    rightBar.position.x = 0.064;
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.072), glassesLensMat);
    lens.position.z = 0.005;
    rim.add(topBar, botBar, leftBar, rightBar, lens);
    return rim;
  };
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.032, 4, 6), glassesFrameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.y = 0.024;
  const templeL = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.21, 4, 6), glassesFrameMat);
  templeL.rotation.x = Math.PI / 2;
  templeL.position.set(-0.164, 0.02, -0.105);
  const templeR = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.21, 4, 6), glassesFrameMat);
  templeR.rotation.x = Math.PI / 2;
  templeR.position.set(0.164, 0.02, -0.105);
  glassesGroup.add(buildRim(-0.092), buildRim(0.092), bridge, templeL, templeR);
  chevoHeadGroup.add(glassesGroup);

  // Ratita Cartoon Mouse Head
  const ratitaHeadGroup = new THREE.Group();
  const mouseSnout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), ratFurMat);
  mouseSnout.scale.set(1.04, 0.96, 1.12);
  mouseSnout.position.set(0, 0.22, 0.04);
  mouseSnout.castShadow = true;
  const mEarGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18);
  const mEarInnerGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.045, 16);
  const mEarL = new THREE.Mesh(mEarGeo, ratFurMat);
  mEarL.rotation.x = Math.PI / 2;
  mEarL.position.set(-0.19, 0.42, -0.02);
  const mEarR = new THREE.Mesh(mEarGeo, ratFurMat);
  mEarR.rotation.x = Math.PI / 2;
  mEarR.position.set(0.19, 0.42, -0.02);
  const mEarInL = new THREE.Mesh(mEarInnerGeo, ratPinkMat);
  mEarInL.rotation.x = Math.PI / 2;
  mEarInL.position.set(-0.19, 0.42, -0.015);
  const mEarInR = new THREE.Mesh(mEarInnerGeo, ratPinkMat);
  mEarInR.rotation.x = Math.PI / 2;
  mEarInR.position.set(0.19, 0.42, -0.015);

  const mEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeDarkMat);
  mEyeL.position.set(-0.08, 0.26, 0.22);
  const mEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeDarkMat);
  mEyeR.position.set(0.08, 0.26, 0.22);
  const mNose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), ratPinkMat);
  mNose.position.set(0, 0.19, 0.28);

  ratitaHeadGroup.add(mouseSnout, mEarL, mEarR, mEarInL, mEarInR, mEyeL, mEyeR, mNose);
  head.add(ratitaHeadGroup);

  // =====================================================
  // ARTICULATED ARMS (Shoulder -> UpperArm -> Elbow Forearm -> Hand)
  // =====================================================
  const handMeshes: THREE.Mesh[] = [];
  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.305, 0.53, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), sleeveMat);
    shoulderCap.castShadow = true;

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 6, 12), sleeveMat);
    upperArm.position.y = -0.11;
    upperArm.castShadow = true;

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.22, 0);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), sleeveMat);
    const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.13, 6, 12), sleeveMat);
    lowerArm.position.y = -0.105;
    lowerArm.castShadow = true;

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 8, 14), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.21;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), skinToneMat);
    hand.scale.set(0.95, 1.12, 0.85);
    hand.position.y = -0.265;
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), skinToneMat);
    thumb.position.set(-side * 0.044, -0.248, 0.036);
    handMeshes.push(hand, thumb);

    forearm.add(elbowCap, lowerArm, cuff, hand, thumb);
    arm.add(shoulderCap, upperArm, forearm);
    return { arm, forearm };
  };
  const { arm: leftArm, forearm: leftForearm } = buildArm(-1);
  const { arm: rightArm, forearm: rightForearm } = buildArm(1);
  torso.add(leftArm, rightArm);

  // =====================================================
  // ARTICULATED LEGS (Hip -> Thigh -> Knee Shin -> Rounded Sneaker / Clown Shoe)
  // =====================================================
  const sneakerMeshes: THREE.Group[] = [];
  const clownShoeMeshes: THREE.Group[] = [];
  const shoeStripeMeshes: THREE.Mesh[] = [];

  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0.74, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.094, 12, 10), pantsMat);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.17, 6, 12), pantsMat);
    thigh.position.y = -0.145;
    thigh.castShadow = true;

    const shin = new THREE.Group();
    shin.position.set(0, -0.29, 0);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), pantsMat);
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.17, 6, 12), pantsMat);
    calf.position.y = -0.14;
    calf.castShadow = true;

    // 1. Ankle foot pivot + Rounded Athletic Sneaker (Clásico, Lotería, Dorado, etc.)
    const foot = new THREE.Group();
    foot.position.set(0, -0.37, 0);

    const sneakerGroup = new THREE.Group();
    sneakerGroup.position.set(0, 0, 0.045);

    const sneakerBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.125, 6, 12), shoeMat);
    sneakerBody.rotation.x = Math.PI / 2;
    sneakerBody.scale.set(1.12, 1.0, 0.88);
    sneakerBody.position.set(0, -0.005, 0);
    sneakerBody.castShadow = true;

    const sneakerSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.132, 4, 12), shoeSoleMat);
    sneakerSole.rotation.x = Math.PI / 2;
    sneakerSole.scale.set(1.15, 1.0, 0.38);
    sneakerSole.position.set(0, -0.052, 0);

    sneakerGroup.add(sneakerBody, sneakerSole);
    for (let s = 0; s < 3; s++) {
      const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.07, 4, 6), shoeStripeMat);
      stripe.position.set(side * 0.074, 0.004, -0.045 + s * 0.04);
      stripe.rotation.x = 0.25;
      shoeStripeMeshes.push(stripe);
      sneakerGroup.add(stripe);
    }
    sneakerMeshes.push(sneakerGroup);

    // 2. Oversized Rounded Red Clown Shoe with White Sole & Crossed White Laces (Chevo Paleta Payaso)
    const clownGroup = new THREE.Group();
    clownGroup.position.set(0, 0, 0.068);

    const clownToe = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12), paletaRedMat);
    clownToe.scale.set(1.06, 0.85, 1.18);
    clownToe.position.set(0, 0.008, 0.055);
    clownToe.castShadow = true;

    const clownHeel = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.12, 6, 12), paletaRedMat);
    clownHeel.rotation.x = Math.PI / 2;
    clownHeel.position.set(0, -0.005, -0.025);
    clownHeel.castShadow = true;

    const clownSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.18, 4, 14), whiteCottonMat);
    clownSole.rotation.x = Math.PI / 2;
    clownSole.scale.set(1.14, 1.0, 0.36);
    clownSole.position.set(0, -0.054, 0.025);

    const lace1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.085, 4, 6), whiteCottonMat);
    lace1.rotation.z = Math.PI / 2;
    lace1.rotation.y = 0.35;
    lace1.position.set(0, 0.075, -0.015);
    const lace2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.085, 4, 6), whiteCottonMat);
    lace2.rotation.z = Math.PI / 2;
    lace2.rotation.y = -0.35;
    lace2.position.set(0, 0.075, -0.015);

    clownGroup.add(clownToe, clownHeel, clownSole, lace1, lace2);
    clownGroup.visible = false;
    clownShoeMeshes.push(clownGroup);

    foot.add(sneakerGroup, clownGroup);
    shin.add(kneeCap, calf, foot);
    leg.add(hipCap, thigh, shin);
    return { leg, shin, foot };
  };
  const { leg: leftLeg, shin: leftShin, foot: leftFoot } = buildLeg(-1);
  const { leg: rightLeg, shin: rightShin, foot: rightFoot } = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // =====================================================
  // AURAS: CHARGY BLUE SHIELD, RED MAGNET FIELD, CHEVO EXAMEN HALO, EL 100 WINGS
  // =====================================================
  const electricShieldGroup = new THREE.Group();
  electricShieldGroup.position.y = 0.96;

  const electricShieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.52,
  });
  const electricShield = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 18, 14),
    electricShieldMat,
  );
  const electricCoreMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const electricCore = new THREE.Mesh(new THREE.SphereGeometry(0.96, 16, 12), electricCoreMat);
  const electricArcMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.85,
  });
  const electricArc1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.024, 6, 28), electricArcMat);
  electricArc1.rotation.x = Math.PI * 0.36;
  const electricArc2 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.022, 6, 28), electricArcMat);
  electricArc2.rotation.y = Math.PI * 0.42;
  electricShieldGroup.add(electricShield, electricCore, electricArc1, electricArc2);
  electricShieldGroup.visible = false;
  bodyPivot.add(electricShieldGroup);

  let shieldBreakTimer = 0;

  // Distinct Red Magnetic Field (IMÁN) — Crimson concentric magnetic rings + polarity sparks
  const magnetFieldGroup = new THREE.Group();
  magnetFieldGroup.position.y = 0.92;
  const magnetWaveMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const magnetRingOuter = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.035, 8, 32), magnetWaveMat);
  magnetRingOuter.rotation.x = Math.PI / 2;
  const magnetRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.03, 8, 28), magnetWaveMat);
  magnetRingInner.rotation.x = Math.PI / 2;
  const magnetOrbitMat = new THREE.MeshBasicMaterial({
    color: 0xfca5a5,
    transparent: true,
    opacity: 0.85,
  });
  const magnetPulseHalo = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.025, 6, 28),
    magnetOrbitMat,
  );
  magnetPulseHalo.rotation.y = Math.PI * 0.35;
  magnetFieldGroup.add(magnetRingOuter, magnetRingInner, magnetPulseHalo);
  magnetFieldGroup.visible = false;
  bodyPivot.add(magnetFieldGroup);

  const examenAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.045, 10, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.8,
    }),
  );
  examenAura.rotation.x = Math.PI / 2;
  examenAura.position.y = 0.12;
  examenAura.visible = false;
  bodyPivot.add(examenAura);

  // EL FÉNIX · Fiery Phoenix Feathered Wings, Tail Fan & Ember Halo
  const el100WingsGroup = new THREE.Group();
  const fenixPrimaryMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });
  const fenixFlameMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const fenixGoldMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const fenixHaloMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.85,
  });

  const buildPhoenixWing = (side: -1 | 1): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.22, 0.38, -0.22);

    const upperFeather = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.05), fenixPrimaryMat);
    upperFeather.position.set(side * 0.46, 0.14, 0);
    upperFeather.rotation.z = side * 0.26;

    const midFeather = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.13, 0.045), fenixFlameMat);
    midFeather.position.set(side * 0.42, 0.01, -0.02);
    midFeather.rotation.z = side * 0.1;

    const lowerFeather = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.04), fenixGoldMat);
    lowerFeather.position.set(side * 0.34, -0.11, -0.04);
    lowerFeather.rotation.z = side * -0.08;

    const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), fenixGoldMat);
    wingTip.position.set(side * 0.92, 0.25, 0);
    wingTip.rotation.z = side * -1.25;

    wg.add(upperFeather, midFeather, lowerFeather, wingTip);
    return wg;
  };

  const wingL = buildPhoenixWing(-1);
  const wingR = buildPhoenixWing(1);

  const tailFan = new THREE.Group();
  tailFan.position.set(0, 0.08, -0.24);
  for (const offset of [-0.16, 0, 0.16]) {
    const plume = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.46, 0.04),
      offset === 0 ? fenixGoldMat : fenixFlameMat,
    );
    plume.position.set(offset, -0.18, -0.08);
    plume.rotation.x = 0.52;
    plume.rotation.z = offset * -1.1;
    tailFan.add(plume);
  }

  const jetRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 24), fenixHaloMat);
  jetRing.position.set(0, 0.35, -0.25);
  el100WingsGroup.add(wingL, wingR, tailFan, jetRing);
  el100WingsGroup.visible = false;
  torso.add(el100WingsGroup);

  // Chevo Dorado Orbiting Gold Particles
  const goldAuraGroup = new THREE.Group();
  const goldSparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const goldSparkGeo = new THREE.OctahedronGeometry(0.075, 0);
  for (let i = 0; i < 8; i++) {
    const spark = new THREE.Mesh(goldSparkGeo, goldSparkMat);
    const angle = (i / 8) * Math.PI * 2;
    spark.position.set(Math.cos(angle) * 0.72, 0.4 + (i % 4) * 0.36, Math.sin(angle) * 0.72);
    goldAuraGroup.add(spark);
  }
  goldAuraGroup.visible = false;
  bodyPivot.add(goldAuraGroup);

  // Orbiting dizzy stars above head during wall-impact recovery
  const dizzyStarsGroup = new THREE.Group();
  dizzyStarsGroup.position.set(0, 0.62, 0);
  const dizzyStarMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const dizzyStarGeo = new THREE.OctahedronGeometry(0.085, 0);
  for (let i = 0; i < 3; i++) {
    const star = new THREE.Mesh(dizzyStarGeo, dizzyStarMat);
    const angle = (i / 3) * Math.PI * 2;
    star.position.set(Math.cos(angle) * 0.44, 0.05 * Math.sin(i * 2), Math.sin(angle) * 0.44);
    dizzyStarsGroup.add(star);
  }
  dizzyStarsGroup.visible = false;
  head.add(dizzyStarsGroup);

  const rig: CharacterRig = {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    leftFoot,
    rightFoot,
    glassesGroup,
    tailGroup,
    electricShield,
    magnetFieldGroup,
    examenAura,
    el100WingsGroup,
    goldAuraGroup,
    dizzyStarsGroup,
    contactShadow,
    turntableBase,
    activeCharacter: 'chevo',
    activeSkin: initialSkin,
    setActiveLook: (skinId: SkinId) => {
      rig.activeSkin = skinId;
      const isCementito = skinId === 'cementito_default';
      const isRatita = skinId === 'ratita_default';
      const isPaleta = skinId === 'chevo_paleta';
      rig.activeCharacter = isCementito ? 'cementito' : isRatita ? 'ratita' : 'chevo';

      chevoTorsoGroup.visible = !isCementito && !isRatita;
      cementitoTorsoGroup.visible = isCementito;
      ratitaTorsoGroup.visible = isRatita;

      chevoHeadGroup.visible = !isCementito && !isRatita;
      ratitaHeadGroup.visible = isRatita;

      chevoClasicoGroup.visible = skinId === 'chevo_clasico' || skinId === 'chevo_dorado';
      paletaGroup.visible = isPaleta;
      loteriaGroup.visible = skinId === 'chevo_loteria';
      mazapanGroup.visible = skinId === 'chevo_mazapan';
      chevoPapaGroup.visible = skinId === 'chevo_papa';
      goldAuraGroup.visible = skinId === 'chevo_dorado';

      for (const sm of sneakerMeshes) sm.visible = !isPaleta;
      for (const cm of clownShoeMeshes) cm.visible = isPaleta;

      skinToneMat.color.setHex(0xd49c76);
      skinToneMat.metalness = 0.02;
      skinToneMat.roughness = 0.65;
      cheekToneMat.color.setHex(0xc98965);
      cheekToneMat.metalness = 0.02;
      hairMat.color.setHex(0x1a1715);
      hairMat.metalness = 0.04;
      glassesFrameMat.color.setHex(0x0f172a);
      glassesFrameMat.metalness = 0.28;
      glassesLensMat.color.setHex(0x1e293b);
      glassesLensMat.opacity = 0.34;

      jacketMat.metalness = 0.06;
      jacketMat.roughness = 0.64;
      sweaterMat.metalness = 0.02;
      sweaterMat.roughness = 0.78;
      sleeveMat.metalness = 0.06;
      sleeveMat.roughness = 0.64;
      cuffMat.metalness = 0.02;
      cuffMat.roughness = 0.74;
      pantsMat.metalness = 0.02;
      pantsMat.roughness = 0.82;
      shoeMat.metalness = 0.05;
      shoeMat.roughness = 0.4;

      for (const st of shoeStripeMeshes) {
        st.visible = !isCementito && !isRatita && !isPaleta && skinId !== 'chevo_dorado';
      }
      for (const hm of handMeshes) {
        hm.material = isCementito ? gloveWhiteMat : isRatita ? ratFurMat : skinToneMat;
      }

      if (skinId === 'chevo_clasico') {
        jacketMat.color.setHex(0x182b4a);
        jacketRibMat.color.setHex(0x101d35);
        sweaterMat.color.setHex(0x1b325f);
        cuffMat.color.setHex(0x1b325f);
        sleeveMat.color.setHex(0x182b4a);
        pantsMat.color.setHex(0x262930);
        shoeMat.color.setHex(0xf8fafc);
        torsoMesh.visible = true;
      } else if (skinId === 'chevo_paleta') {
        // Strictly matches Ficha_de_Personaje_Chevo_Paleta_Payaso_bc6282e5.png
        jacketMat.color.setHex(0x522e1c);
        sleeveMat.color.setHex(0xf1f5f9);
        sleeveMat.roughness = 0.72;
        cuffMat.color.setHex(0xe2e8f0);
        pantsMat.color.setHex(0x262930);
        shoeMat.color.setHex(0xdc2626);
        torsoMesh.visible = true;
      } else if (skinId === 'chevo_loteria') {
        jacketMat.color.setHex(0x0f766e);
        sleeveMat.color.setHex(0x0d9488);
        cuffMat.color.setHex(0xdc2626);
        pantsMat.color.setHex(0x1e293b);
        shoeMat.color.setHex(0xf59e0b);
        torsoMesh.visible = true;
      } else if (skinId === 'chevo_mazapan') {
        sleeveMat.color.setHex(0xead4ae);
        cuffMat.color.setHex(0xdc2626);
        sweaterMat.color.setHex(0xdc2626);
        pantsMat.color.setHex(0x9a6b3e);
        shoeMat.color.setHex(0xdc2626);
        torsoMesh.visible = false;
      } else if (skinId === 'chevo_papa') {
        sleeveMat.color.setHex(0xb6864c);
        cuffMat.color.setHex(0x785026);
        sweaterMat.color.setHex(0x785026);
        pantsMat.color.setHex(0x5c3d24);
        shoeMat.color.setHex(0x92400e);
        torsoMesh.visible = false;
      } else if (skinId === 'chevo_dorado') {
        skinToneMat.color.setHex(0xfde047);
        skinToneMat.metalness = 0.88;
        skinToneMat.roughness = 0.16;
        cheekToneMat.color.setHex(0xfacc15);
        cheekToneMat.metalness = 0.88;
        hairMat.color.setHex(0xd97706);
        hairMat.metalness = 0.85;
        glassesFrameMat.color.setHex(0xfacc15);
        glassesFrameMat.metalness = 0.95;
        glassesLensMat.color.setHex(0xfef08a);
        glassesLensMat.opacity = 0.55;

        jacketMat.color.setHex(0xfacc15);
        jacketMat.metalness = 0.92;
        jacketMat.roughness = 0.15;
        jacketRibMat.color.setHex(0xeab308);
        sweaterMat.color.setHex(0xfef08a);
        sweaterMat.metalness = 0.88;
        cuffMat.color.setHex(0xfef08a);
        cuffMat.metalness = 0.88;
        sleeveMat.color.setHex(0xfacc15);
        sleeveMat.metalness = 0.92;
        sleeveMat.roughness = 0.15;
        pantsMat.color.setHex(0xeab308);
        pantsMat.metalness = 0.9;
        pantsMat.roughness = 0.18;
        shoeMat.color.setHex(0xfef08a);
        shoeMat.metalness = 0.92;
        shoeMat.roughness = 0.12;
        torsoMesh.visible = true;
      } else if (skinId === 'cementito_default') {
        sleeveMat.color.setHex(0xe2e8f0);
        cuffMat.color.setHex(0x1d4ed8);
        sweaterMat.color.setHex(0x1d4ed8);
        pantsMat.color.setHex(0x2563eb);
        shoeMat.color.setHex(0xffffff);
      } else if (skinId === 'ratita_default') {
        sleeveMat.color.setHex(0xb6864c);
        cuffMat.color.setHex(0x94a3b8);
        sweaterMat.color.setHex(0x94a3b8);
        pantsMat.color.setHex(0x94a3b8);
        shoeMat.color.setHex(0xf8fafc);
      }

      const wideArms =
        skinId === 'chevo_mazapan' ||
        skinId === 'chevo_papa' ||
        skinId === 'cementito_default' ||
        skinId === 'ratita_default';
      leftArm.position.set(wideArms ? -0.43 : -0.305, isCementito ? 0.48 : 0.53, 0);
      rightArm.position.set(wideArms ? 0.43 : 0.305, isCementito ? 0.48 : 0.53, 0);
      head.position.y = isCementito ? 0.85 : 0.64;
    },
    setTurntableVisible: (visible: boolean) => {
      turntableBase.visible = visible;
    },
    setPowerBankActive: (active: boolean, elapsed: number) => {
      if (shieldBreakTimer > 0) return;
      electricShieldGroup.visible = active;
      if (active) {
        electricShieldGroup.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.03);
        electricShieldMat.opacity = 0.48 + Math.sin(elapsed * 12) * 0.12;
        electricCoreMat.opacity = 0.15 + Math.sin(elapsed * 10) * 0.05;
        electricArcMat.opacity = 0.85;
        electricShield.rotation.y = elapsed * 3.2;
        electricShield.rotation.z = elapsed * 1.9;
        electricArc1.rotation.z = elapsed * 5.2;
        electricArc2.rotation.x = -elapsed * 4.5;
      }
    },
    triggerShieldBreak: () => {
      shieldBreakTimer = 0.42;
      electricShieldGroup.visible = true;
      electricShieldGroup.scale.setScalar(1.08);
    },
    updateShieldBreak: (dt: number) => {
      if (shieldBreakTimer <= 0) return;
      shieldBreakTimer = Math.max(0, shieldBreakTimer - dt);
      const t = 1 - shieldBreakTimer / 0.42;
      const expand = 1.05 + t * 0.95;
      electricShieldGroup.scale.setScalar(expand);
      electricShieldMat.opacity = 0.6 * (1 - t);
      electricCoreMat.opacity = 0.25 * (1 - t);
      electricArcMat.opacity = 0.9 * (1 - t);
      electricArc1.rotation.z += dt * 16;
      electricArc2.rotation.x -= dt * 16;
      if (shieldBreakTimer <= 0) {
        electricShieldGroup.visible = false;
        electricShieldGroup.scale.setScalar(1);
      }
    },
    setMagnetActive: (active: boolean, elapsed: number) => {
      magnetFieldGroup.visible = active;
      if (active) {
        const wave = ((elapsed * 2.2) % 1);
        magnetRingOuter.scale.setScalar(0.75 + wave * 0.55);
        magnetRingInner.scale.setScalar(0.6 + ((wave + 0.5) % 1) * 0.55);
        magnetWaveMat.opacity = 0.35 + (1 - wave) * 0.45;
        magnetPulseHalo.rotation.z = elapsed * 4.8;
        magnetPulseHalo.rotation.x = Math.sin(elapsed * 3.1) * 0.45;
      }
    },
    setExamenActive: (active: boolean, elapsed: number) => {
      examenAura.visible = active;
      if (active) {
        examenAura.rotation.z = elapsed * 4.2;
        examenAura.position.y = 0.12 + Math.sin(elapsed * 6) * 0.05;
      }
    },
    setEl100Active: (active: boolean, elapsed: number) => {
      el100WingsGroup.visible = active;
      if (active) {
        wingL.rotation.z = 0.08 + Math.sin(elapsed * 14) * 0.24;
        wingR.rotation.z = -0.08 - Math.sin(elapsed * 14) * 0.24;
        wingL.rotation.y = Math.cos(elapsed * 14) * 0.16;
        wingR.rotation.y = -Math.cos(elapsed * 14) * 0.16;
        tailFan.rotation.x = Math.sin(elapsed * 11) * 0.12;
        jetRing.rotation.z = elapsed * 5.0;
      }
    },
    setGlassesVisible: (visible: boolean) => {
      glassesGroup.visible = visible;
    },
    setStumbleFlash: (flashing: boolean) => {
      bodyPivot.visible = !flashing;
    },
    setDizzyActive: (active: boolean, elapsed: number) => {
      dizzyStarsGroup.visible = active;
      if (active) {
        dizzyStarsGroup.rotation.y = elapsed * 7.2;
        dizzyStarsGroup.position.y = 0.62 + Math.sin(elapsed * 9) * 0.04;
        dizzyStarsGroup.children.forEach((star, idx) => {
          star.rotation.z = elapsed * 5 + idx;
        });
      }
    },
    updateGoldAura: (elapsed: number) => {
      if (!goldAuraGroup.visible) return;
      goldAuraGroup.rotation.y = elapsed * 1.8;
      goldAuraGroup.children.forEach((child, idx) => {
        child.rotation.x = elapsed * 3 + idx;
        child.rotation.y = elapsed * 2.5 + idx;
      });
    },
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
    },
  };

  rig.setActiveLook(initialSkin);
  return rig;
}
