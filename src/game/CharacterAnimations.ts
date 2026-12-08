import * as THREE from 'three';
import type { CharacterRig } from './ChevoCharacter';
import { computeSideGallopPose } from './rules';
import type { AnimationState } from './types';

export interface AnimPoseContext {
  state: AnimationState;
  elapsed: number;
  runCycleDistance: number;
  squashX: number;
  squashY: number;
  laneTilt: number;
  laneBias?: number;
  gallopBlend?: number;
  lateralHopArc?: number;
  lateralHopDir?: -1 | 0 | 1;
  crashProgress: number;
  transitionAlpha?: number;
  slideBlend?: number;
  isWallRecovering?: boolean;
}

interface PoseTargets {
  pivotY: number;
  pivotRotX: number;
  pivotRotY: number;
  pivotRotZ: number;
  torsoY: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  lArm: [number, number, number];
  rArm: [number, number, number];
  lForearmX: number;
  rForearmX: number;
  lLeg: [number, number, number];
  rLeg: [number, number, number];
  lShinX: number;
  rShinX: number;
  lFootX: number;
  rFootX: number;
}

function createZeroPose(): PoseTargets {
  return {
    pivotY: 0,
    pivotRotX: 0,
    pivotRotY: 0,
    pivotRotZ: 0,
    torsoY: 0.74,
    torsoRotX: 0,
    torsoRotY: 0,
    torsoRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    lArm: [0, 0, 0],
    rArm: [0, 0, 0],
    lForearmX: 0,
    rForearmX: 0,
    lLeg: [0, 0, 0],
    rLeg: [0, 0, 0],
    lShinX: 0,
    rShinX: 0,
    lFootX: 0,
    rFootX: 0,
  };
}

function lerpTuple(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    THREE.MathUtils.lerp(a[0], b[0], t),
    THREE.MathUtils.lerp(a[1], b[1], t),
    THREE.MathUtils.lerp(a[2], b[2], t),
  ];
}

function computeSlidePose(laneTilt: number): PoseTargets {
  // Low forward-leaning crouch-slide: drops hips low, leans torso sharply forward (+X in rig local space),
  // pitches head up to look down the track, tucks lead knee under chest, and trails rear leg cleanly above ground.
  const p = createZeroPose();
  p.pivotY = -0.36;
  p.pivotRotX = 0;
  p.pivotRotY = -laneTilt * 0.14;
  p.pivotRotZ = laneTilt * 0.16;
  p.torsoY = 0.74;
  p.torsoRotX = 1.05;
  p.torsoRotZ = laneTilt * 0.2;
  p.headRotX = -0.78;
  p.headRotY = 0;
  p.lLeg = [-1.32, 0, 0.12];
  p.lShinX = 2.15;
  p.rLeg = [0.55, 0, -0.14];
  p.rShinX = 1.02;
  p.lArm = [0.85, 0, 0.28];
  p.lForearmX = -0.65;
  p.rArm = [0.75, 0, -0.28];
  p.rForearmX = -0.65;
  return p;
}

export function applyCharacterAnimation(rig: CharacterRig, ctx: AnimPoseContext): void {
  const {
    state,
    elapsed,
    runCycleDistance,
    squashX,
    squashY,
    laneTilt,
    laneBias = 0,
    gallopBlend = 0,
    lateralHopArc = 0,
    lateralHopDir = 0,
    crashProgress,
    transitionAlpha = 0,
    slideBlend = 0,
  } = ctx;

  rig.bodyPivot.position.set(0, 0, 0);
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.glassesGroup.rotation.set(0, 0, 0);

  // Volume-preserving squash & stretch
  rig.bodyPivot.scale.set(squashX, squashY, squashX);
  rig.updateGoldAura(elapsed);

  if (rig.tailGroup) {
    rig.tailGroup.rotation.y = Math.sin(elapsed * 5.2) * 0.25;
  }

  const pose = createZeroPose();

  if (state === 'idle') {
    const breath = Math.sin(elapsed * 2.4);
    pose.torsoY = 0.74 + breath * 0.015;
    pose.headRotY = Math.sin(elapsed * 1.1) * 0.15;
    pose.headRotX = Math.sin(elapsed * 2.4) * 0.04;
    pose.lArm = [0.06 + breath * 0.03, 0, 0.12];
    pose.rArm = [-0.06 - breath * 0.03, 0, -0.12];
    pose.lForearmX = -0.18;
    pose.rForearmX = -0.18;
    pose.lShinX = 0.04;
    pose.rShinX = 0.04;
  } else if (state === 'inspect_collection') {
    const scan = Math.sin(elapsed * 0.95);
    const breath = Math.sin(elapsed * 2.2);
    pose.pivotY = 0;
    pose.torsoY = 0.74 + breath * 0.012;
    pose.torsoRotY = scan * 0.14;
    pose.torsoRotX = 0.05;
    pose.headRotY = scan * 0.34;
    pose.headRotX = -0.05 + Math.sin(elapsed * 1.6) * 0.05;
    pose.rArm = [-0.95 + Math.sin(elapsed * 1.4) * 0.06, -0.18, -0.14];
    pose.rForearmX = -1.28;
    pose.lArm = [0.1, 0, 0.14];
    pose.lForearmX = -0.26;
    pose.lShinX = 0.06;
    pose.rShinX = 0.06;
  } else if (state === 'prep') {
    const t = THREE.MathUtils.clamp(transitionAlpha, 0, 1);
    const wave = Math.sin(t * Math.PI);
    pose.pivotY = -0.04 * wave;
    pose.torsoRotX = 0.08 * t;
    pose.headRotY = Math.sin(t * Math.PI * 2) * 0.14;
    pose.rArm = [-1.25 * wave, 0, -0.22];
    pose.lArm = [-0.25 * wave, 0, 0.16];
    pose.rForearmX = -0.45 * wave;
    pose.lForearmX = -0.3;
    pose.lLeg = [0.18 * t, 0, 0];
    pose.rLeg = [-0.18 * t, 0, 0];
    pose.lShinX = 0.18 * t;
    pose.rShinX = 0.28 * t;
  } else if (state === 'lean') {
    const t = THREE.MathUtils.clamp(transitionAlpha, 0, 1);
    pose.pivotY = -0.06 * t;
    pose.torsoRotX = 0.26 * t;
    pose.headRotX = -0.16 * t;
    pose.lArm = [-0.85 * t, 0, 0.16];
    pose.rArm = [0.68 * t, 0, -0.16];
    pose.lForearmX = -0.95 * t;
    pose.rForearmX = -0.85 * t;
    pose.lLeg = [0.42 * t, 0, 0];
    pose.rLeg = [-0.48 * t, 0, 0];
    pose.lShinX = 0.52 * t;
    pose.rShinX = 0.24 * t;
  } else if (state === 'fly') {
    const hover = Math.sin(elapsed * 6.5) * 0.08;
    pose.pivotY = hover;
    pose.pivotRotX = 0.45;
    pose.pivotRotZ = laneTilt * 0.35;
    pose.pivotRotY = -laneTilt * 0.25;
    pose.headRotX = -0.35;
    pose.lArm = [-2.25, 0, 0.24];
    pose.rArm = [-2.25, 0, -0.24];
    pose.lForearmX = -0.22;
    pose.rForearmX = -0.22;
    pose.lLeg = [-0.28 + Math.sin(elapsed * 8) * 0.08, 0, 0.06];
    pose.rLeg = [-0.18 - Math.sin(elapsed * 8) * 0.08, 0, -0.06];
    pose.lShinX = 0.24;
    pose.rShinX = 0.24;
  } else if (state === 'run') {
    const phase = runCycleDistance * 1.15;
    const strideMult = rig.activeCharacter === 'cementito' ? 0.74 : 0.88;
    const swing = Math.sin(phase) * strideMult;
    const hop = THREE.MathUtils.clamp(lateralHopArc, 0, 1);
    const bounce = Math.abs(Math.cos(phase)) * 0.075 * (1 - hop * 0.65);
    const clampedGallop = THREE.MathUtils.clamp(gallopBlend, -1, 1);
    const gallopWeight = Math.abs(clampedGallop);
    const lateral = THREE.MathUtils.clamp(laneBias, -1, 1) * (1 - gallopWeight);

    pose.pivotY = bounce;
    pose.torsoRotX = 0.16 + hop * 0.08;
    pose.torsoRotZ =
      laneTilt * 0.26 - lateral * 0.05 + Math.sin(phase) * lateral * 0.04;
    pose.torsoRotY = -laneTilt * 0.12 + lateral * 0.1;
    pose.pivotRotZ = laneTilt * 0.22;
    pose.pivotRotY = -laneTilt * 0.26 + lateral * 0.18;

    const baseLLeg: [number, number, number] = [
      swing,
      0,
      -lateral * 0.06 + Math.max(0, Math.sin(phase)) * lateral * 0.07,
    ];
    const baseRLeg: [number, number, number] = [
      -swing,
      0,
      -lateral * 0.06 - Math.max(0, -Math.sin(phase)) * lateral * 0.07,
    ];
    let lShin = Math.max(0.12, -swing * 0.95 + 0.16);
    let rShin = Math.max(0.12, swing * 0.95 + 0.16);

    let baseLArm: [number, number, number] = [
      -swing * 0.82,
      lateral * 0.12,
      0.14 + Math.abs(lateral) * 0.08,
    ];
    let baseRArm: [number, number, number] = [
      swing * 0.82,
      lateral * 0.12,
      -0.14 - Math.abs(lateral) * 0.08,
    ];
    let lForearm = -0.95 + swing * 0.22;
    let rForearm = -0.95 - swing * 0.22;

    if (hop > 0.01 && lateralHopDir !== 0 && gallopWeight < 0.35) {
      // leftLeg sits at local -X (screen Right, dir=+1), rightLeg sits at local +X (screen Left, dir=-1)
      const movingRight = lateralHopDir > 0;
      const leadTargetLeg: [number, number, number] = [-0.58, 0, movingRight ? -0.28 : 0.28];
      const trailTargetLeg: [number, number, number] = [0.28, 0, movingRight ? -0.14 : 0.14];
      const hopLLeg = movingRight ? leadTargetLeg : trailTargetLeg;
      const hopRLeg = movingRight ? trailTargetLeg : leadTargetLeg;
      const hopLShin = movingRight ? 0.98 : 0.84;
      const hopRShin = movingRight ? 0.84 : 0.98;

      const hopBlendFactor = hop * (1 - gallopWeight / 0.35);
      pose.lLeg = lerpTuple(baseLLeg, hopLLeg, hopBlendFactor);
      pose.rLeg = lerpTuple(baseRLeg, hopRLeg, hopBlendFactor);
      lShin = THREE.MathUtils.lerp(lShin, hopLShin, hopBlendFactor);
      rShin = THREE.MathUtils.lerp(rShin, hopRShin, hopBlendFactor);

      const hopLArm: [number, number, number] = movingRight
        ? [-0.52, -0.14, 0.42]
        : [0.32, 0.18, 0.16];
      const hopRArm: [number, number, number] = movingRight
        ? [0.32, -0.18, -0.16]
        : [-0.52, 0.14, -0.42];
      baseLArm = lerpTuple(baseLArm, hopLArm, hopBlendFactor * 0.85);
      baseRArm = lerpTuple(baseRArm, hopRArm, hopBlendFactor * 0.85);
      lForearm = THREE.MathUtils.lerp(lForearm, -1.05, hopBlendFactor * 0.7);
      rForearm = THREE.MathUtils.lerp(rForearm, -1.05, hopBlendFactor * 0.7);
    } else {
      pose.lLeg = baseLLeg;
      pose.rLeg = baseRLeg;
    }

    pose.lShinX = lShin;
    pose.rShinX = rShin;
    pose.lArm = baseLArm;
    pose.rArm = baseRArm;
    pose.lForearmX = lForearm;
    pose.rForearmX = rForearm;
    pose.headRotX = -0.08 - hop * 0.04;
    pose.headRotY = -laneTilt * 0.18 + lateral * 0.14;

    if (gallopWeight > 0.005) {
      const gallopDir: -1 | 1 = clampedGallop < 0 ? -1 : 1;
      const gp = computeSideGallopPose(runCycleDistance, gallopDir);
      const isLeftLead = gallopDir === 1;

      const gLLeg: [number, number, number] = [
        isLeftLead ? gp.leadLegRotX : gp.trailLegRotX,
        0,
        isLeftLead ? gp.leadLegRotZ : gp.trailLegRotZ,
      ];
      const gRLeg: [number, number, number] = [
        isLeftLead ? gp.trailLegRotX : gp.leadLegRotX,
        0,
        isLeftLead ? gp.trailLegRotZ : gp.leadLegRotZ,
      ];
      const gLShin = isLeftLead ? gp.leadShinX : gp.trailShinX;
      const gRShin = isLeftLead ? gp.trailShinX : gp.leadShinX;
      const gLFoot = isLeftLead ? gp.leadFootX : gp.trailFootX;
      const gRFoot = isLeftLead ? gp.trailFootX : gp.leadFootX;
      const gLArm = isLeftLead ? gp.leadArm : gp.trailArm;
      const gRArm = isLeftLead ? gp.trailArm : gp.leadArm;
      const gLForearm = isLeftLead ? gp.leadForearmX : gp.trailForearmX;
      const gRForearm = isLeftLead ? gp.trailForearmX : gp.leadForearmX;

      pose.pivotY = THREE.MathUtils.lerp(pose.pivotY, gp.hopY, gallopWeight);
      pose.pivotRotY = THREE.MathUtils.lerp(
        pose.pivotRotY,
        gp.pivotRotY - laneTilt * 0.1,
        gallopWeight,
      );
      pose.pivotRotZ = THREE.MathUtils.lerp(pose.pivotRotZ, laneTilt * 0.12, gallopWeight);
      pose.torsoRotX = THREE.MathUtils.lerp(pose.torsoRotX, gp.torsoRotX, gallopWeight);
      pose.torsoRotY = THREE.MathUtils.lerp(pose.torsoRotY, gp.torsoRotY, gallopWeight);
      pose.torsoRotZ = THREE.MathUtils.lerp(pose.torsoRotZ, gp.torsoRotZ, gallopWeight);
      pose.headRotX = THREE.MathUtils.lerp(pose.headRotX, -0.04, gallopWeight);
      pose.headRotY = THREE.MathUtils.lerp(pose.headRotY, gp.headRotY, gallopWeight);

      pose.lLeg = lerpTuple(pose.lLeg, gLLeg, gallopWeight);
      pose.rLeg = lerpTuple(pose.rLeg, gRLeg, gallopWeight);
      pose.lShinX = THREE.MathUtils.lerp(pose.lShinX, gLShin, gallopWeight);
      pose.rShinX = THREE.MathUtils.lerp(pose.rShinX, gRShin, gallopWeight);
      pose.lFootX = THREE.MathUtils.lerp(pose.lFootX, gLFoot, gallopWeight);
      pose.rFootX = THREE.MathUtils.lerp(pose.rFootX, gRFoot, gallopWeight);
      pose.lArm = lerpTuple(pose.lArm, gLArm, gallopWeight);
      pose.rArm = lerpTuple(pose.rArm, gRArm, gallopWeight);
      pose.lForearmX = THREE.MathUtils.lerp(pose.lForearmX, gLForearm, gallopWeight);
      pose.rForearmX = THREE.MathUtils.lerp(pose.rForearmX, gRForearm, gallopWeight);
    }
  } else if (state === 'jump') {
    pose.torsoRotX = 0.08;
    pose.pivotRotZ = laneTilt * 0.2;
    pose.pivotRotY = -laneTilt * 0.18;
    pose.lLeg = [-0.72, 0, 0];
    pose.lShinX = 1.05;
    pose.rLeg = [0.42, 0, 0];
    pose.rShinX = 0.68;
    pose.lArm = [-1.25, 0, 0.32];
    pose.rArm = [-1.12, 0, -0.32];
    pose.lForearmX = -0.75;
    pose.rForearmX = -0.75;
    pose.headRotX = -0.12;
  } else if (state === 'slide') {
    Object.assign(pose, computeSlidePose(laneTilt));
  } else if (state === 'celebrate') {
    const hop = Math.abs(Math.sin(elapsed * 8.5)) * 0.16;
    pose.pivotY = hop;
    pose.torsoRotY =
      rig.activeSkin === 'chevo_dorado'
        ? elapsed * 6.0
        : Math.sin(elapsed * 6) * 0.24;
    pose.lArm = [-2.62 + Math.sin(elapsed * 12) * 0.16, 0, -0.44];
    pose.rArm = [-2.62 - Math.sin(elapsed * 12) * 0.16, 0, 0.44];
    pose.lForearmX = -0.14;
    pose.rForearmX = -0.14;
    pose.lLeg = [Math.sin(elapsed * 8.5) * 0.25, 0, 0];
    pose.rLeg = [-Math.sin(elapsed * 8.5) * 0.25, 0, 0];
    pose.lShinX = 0.22;
    pose.rShinX = 0.22;
  } else if (state === 'recover') {
    const t = THREE.MathUtils.clamp(transitionAlpha, 0, 1);
    const wobble = Math.sin(elapsed * 11) * 0.16 * (1 - t * 0.5);
    pose.torsoRotX = -0.06;
    pose.torsoRotZ = wobble * 0.4;
    pose.headRotY = Math.sin(elapsed * 9) * 0.32;
    pose.headRotZ = wobble * 0.5;
    rig.glassesGroup.rotation.z = 0.22 * (1 - t * 0.6);
    pose.lArm = [-0.45, 0, 0.42];
    pose.rArm = [-1.65 + Math.sin(elapsed * 8) * 0.15, 0, -0.28];
    pose.lForearmX = -0.4;
    pose.rForearmX = -0.85;
    pose.lLeg = [0.08, 0, 0.08];
    pose.rLeg = [-0.08, 0, -0.08];
    pose.lShinX = 0.12;
    pose.rShinX = 0.12;
  } else if (state === 'recover_glasses') {
    const phase = runCycleDistance * 1.15;
    const swing = Math.sin(phase) * 0.8;
    const bounce = Math.abs(Math.cos(phase)) * 0.065;
    const reachWave = Math.sin(THREE.MathUtils.clamp(transitionAlpha, 0, 1) * Math.PI);
    pose.pivotY = bounce;
    pose.torsoRotX = 0.12;
    pose.headRotX = -0.08 + reachWave * 0.16;
    pose.headRotY = -0.14 * reachWave;
    // Right arm lifts spare glasses cleanly up to the temple/face while running
    pose.rArm = [-1.95 * reachWave - 0.35, -0.25 * reachWave, -0.28];
    pose.rForearmX = -1.25 * reachWave - 0.35;
    pose.lArm = [-swing * 0.72, 0, 0.16];
    pose.lForearmX = -0.85;
    pose.lLeg = [swing, 0, 0];
    pose.rLeg = [-swing, 0, 0];
    pose.lShinX = Math.max(0.12, -swing * 0.9 + 0.15);
    pose.rShinX = Math.max(0.12, swing * 0.9 + 0.15);
  } else if (state === 'wall_stagger') {
    const phase = runCycleDistance * 1.1;
    const swing = Math.sin(phase) * 0.72;
    const wobble = Math.sin(elapsed * 16) * 0.22;
    pose.pivotY = 0.04 + Math.abs(Math.cos(phase)) * 0.05;
    pose.pivotRotZ = laneTilt * 0.18 + wobble * 0.32;
    pose.torsoRotX = -0.06;
    pose.torsoRotZ = wobble * 0.45;
    pose.headRotY = Math.sin(elapsed * 13) * 0.34;
    pose.headRotZ = wobble * 0.6;
    rig.glassesGroup.rotation.z = Math.sin(elapsed * 20) * 0.16;
    pose.lArm = [-0.45, 0, 0.58 + wobble * 0.25];
    pose.rArm = [-0.45, 0, -0.58 + wobble * 0.25];
    pose.lForearmX = -0.65;
    pose.rForearmX = -0.65;
    pose.lLeg = [swing, 0, 0.08];
    pose.rLeg = [-swing, 0, -0.08];
    pose.lShinX = Math.max(0.18, -swing * 0.75 + 0.2);
    pose.rShinX = Math.max(0.18, swing * 0.75 + 0.2);
  } else {
    // Crash stumble & knockback
    const p = THREE.MathUtils.clamp(crashProgress, 0, 1);
    pose.pivotY = Math.sin(p * Math.PI) * 0.22;
    pose.pivotRotX = -p * 0.85;
    pose.pivotRotZ = Math.sin(p * Math.PI * 1.5) * 0.26;
    rig.glassesGroup.rotation.z = p * 0.34;
    pose.lArm = [-1.05 * p, 0, 0.68];
    pose.rArm = [-0.78 * p, 0, -0.78];
    pose.lForearmX = -0.45 * p;
    pose.rForearmX = -0.45 * p;
    pose.lLeg = [0.4 * p, 0, 0];
    pose.rLeg = [-0.32 * p, 0, 0];
    pose.lShinX = 0.38 * p;
    pose.rShinX = 0.28 * p;
  }

  if (state !== 'wall_stagger' && state !== 'recover' && state !== 'crash') {
    if (ctx.isWallRecovering) {
      pose.headRotZ += Math.sin(elapsed * 11) * 0.08;
      rig.glassesGroup.rotation.z = Math.sin(elapsed * 14) * 0.07;
    } else {
      rig.glassesGroup.rotation.z = 0;
    }
  }

  // Smooth transition blending between run/jump and slide
  const blend = THREE.MathUtils.clamp(slideBlend, 0, 1);
  if (state !== 'slide' && blend > 0.01 && (state === 'run' || state === 'jump')) {
    const sPose = computeSlidePose(laneTilt);
    pose.pivotY = THREE.MathUtils.lerp(pose.pivotY, sPose.pivotY, blend);
    pose.pivotRotX = THREE.MathUtils.lerp(pose.pivotRotX, sPose.pivotRotX, blend);
    pose.pivotRotY = THREE.MathUtils.lerp(pose.pivotRotY, sPose.pivotRotY, blend);
    pose.pivotRotZ = THREE.MathUtils.lerp(pose.pivotRotZ, sPose.pivotRotZ, blend);
    pose.torsoRotX = THREE.MathUtils.lerp(pose.torsoRotX, sPose.torsoRotX, blend);
    pose.torsoRotZ = THREE.MathUtils.lerp(pose.torsoRotZ, sPose.torsoRotZ, blend);
    pose.headRotX = THREE.MathUtils.lerp(pose.headRotX, sPose.headRotX, blend);
    pose.headRotY = THREE.MathUtils.lerp(pose.headRotY, sPose.headRotY, blend);
    pose.lArm = lerpTuple(pose.lArm, sPose.lArm, blend);
    pose.rArm = lerpTuple(pose.rArm, sPose.rArm, blend);
    pose.lForearmX = THREE.MathUtils.lerp(pose.lForearmX, sPose.lForearmX, blend);
    pose.rForearmX = THREE.MathUtils.lerp(pose.rForearmX, sPose.rForearmX, blend);
    pose.lLeg = lerpTuple(pose.lLeg, sPose.lLeg, blend);
    pose.rLeg = lerpTuple(pose.rLeg, sPose.rLeg, blend);
    pose.lShinX = THREE.MathUtils.lerp(pose.lShinX, sPose.lShinX, blend);
    pose.rShinX = THREE.MathUtils.lerp(pose.rShinX, sPose.rShinX, blend);
    pose.lFootX = THREE.MathUtils.lerp(pose.lFootX, sPose.lFootX, blend);
    pose.rFootX = THREE.MathUtils.lerp(pose.rFootX, sPose.rFootX, blend);
  }

  rig.bodyPivot.position.y = pose.pivotY;
  rig.bodyPivot.rotation.set(pose.pivotRotX, pose.pivotRotY, pose.pivotRotZ);
  rig.torso.position.y = pose.torsoY;
  rig.torso.rotation.set(pose.torsoRotX, pose.torsoRotY, pose.torsoRotZ);
  rig.head.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);

  rig.leftArm.rotation.set(pose.lArm[0], pose.lArm[1], pose.lArm[2]);
  rig.rightArm.rotation.set(pose.rArm[0], pose.rArm[1], pose.rArm[2]);
  rig.leftForearm.rotation.set(pose.lForearmX, 0, 0);
  rig.rightForearm.rotation.set(pose.rForearmX, 0, 0);

  rig.leftLeg.rotation.set(pose.lLeg[0], pose.lLeg[1], pose.lLeg[2]);
  rig.rightLeg.rotation.set(pose.rLeg[0], pose.rLeg[1], pose.rLeg[2]);
  rig.leftShin.rotation.set(pose.lShinX, 0, 0);
  rig.rightShin.rotation.set(pose.rShinX, 0, 0);
  rig.leftFoot.rotation.set(pose.lFootX, 0, 0);
  rig.rightFoot.rotation.set(pose.rFootX, 0, 0);
}

