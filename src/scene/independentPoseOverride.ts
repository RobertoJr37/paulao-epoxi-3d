import * as THREE from 'three';
import {
  getRawUniversalItemContextCalibration,
  getUniversalCalibratorState,
  registerUniversalInterpolatedEntryResolver,
  type DevCalibrationVec3,
  type UniversalActionKeyframePose,
  type UniversalCalibrationContextId,
  type UniversalContextCalibrationEntry,
} from './devCalibration';

const PRIMER_CYCLE_SPEED_DEFAULT = 0.60;
const PRIMER_CAST_OUT_SEC = 0.35;
const PRIMER_SWEEP_ANGULAR_SPEED = 5.0;

const _indepEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _indepQuat = new THREE.Quaternion();
const _basePosFallback = new THREE.Vector3(0, 0, 0);
const _baseQuatFallback = new THREE.Quaternion();

const _indepResult: {
  active: boolean;
  contextId: UniversalCalibrationContextId;
  entry: UniversalContextCalibrationEntry | null;
  phase01: number;
} = { active: false, contextId: '3p_right_hand', entry: null, phase01: 0 };

const _interpolatedEntry: UniversalContextCalibrationEntry = {
  objectPos: { x: 0, y: 0, z: 0 },
  objectRotDeg: { x: 0, y: 0, z: 0 },
  objectScale: 1,
  leftArmPos: { x: 0, y: 0, z: 0 },
  leftArmRotDeg: { x: 0, y: 0, z: 0 },
  rightArmPos: { x: 0, y: 0, z: 0 },
  rightArmRotDeg: { x: 0, y: 0, z: 0 },
  bodyPose: {
    headNeck: { pitch: 0, yaw: 0, roll: 0 },
    torsoPelvis: { torsoPitch: 0, torsoYaw: 0, torsoRoll: 0, pelvisDropY: 0 },
    leftArmJoints: {
      shoulder: { x: 0, y: 0, z: 0 },
      elbowFlex: 0,
      wrist: { x: 0, y: 0, z: 0 },
    },
    rightArmJoints: {
      shoulder: { x: 0, y: 0, z: 0 },
      elbowFlex: 0,
      wrist: { x: 0, y: 0, z: 0 },
    },
    leftFingers: { gripClosePct: 0, thumbPct: 0, indexPct: 0, middleRingPinkyPct: 0 },
    rightFingers: { gripClosePct: 0, thumbPct: 0, indexPct: 0, middleRingPinkyPct: 0 },
    leftLeg: { hipPitch: 0, hipRoll: 0, hipYaw: 0, kneeFlex: 0, anklePitch: 0 },
    rightLeg: { hipPitch: 0, hipRoll: 0, hipYaw: 0, kneeFlex: 0, anklePitch: 0 },
  },
  actionDynamics: {
    pattern: 'sweep_back_forth',
    amplitude: 1,
    speed: PRIMER_CYCLE_SPEED_DEFAULT,
    workOffsetPos: { x: 0, y: 0, z: 0 },
    workOffsetRotDeg: { x: 0, y: 0, z: 0 },
    smoothing: 0.85,
  },
  independentPoseOverride: true,
};

let _activeInterpValid = false;
let _activeInterpItemId = '';
let _activeInterpContextId: UniversalCalibrationContextId = '3p_right_hand';

let _pacedActive = false;
let _pacedElapsedSec = 0;
let _lastPacedNowMs = 0;
let _pacedReach01 = 1;

let _simActive = false;
let _simElapsedSec = 0;
let _lastSimNowMs = 0;

function safeFinite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function lerpAngleDeg(a: number, b: number, t: number): number {
  let diff = ((((b - a + 180) % 360) + 360) % 360) - 180;
  if (diff < -180) diff += 360;
  return a + diff * t;
}

function lerpVec3ZeroGc(
  out: DevCalibrationVec3,
  a: DevCalibrationVec3,
  b: DevCalibrationVec3,
  t: number
): void {
  const ax = safeFinite(a.x, 0);
  const ay = safeFinite(a.y, 0);
  const az = safeFinite(a.z, 0);
  out.x = ax + (safeFinite(b.x, ax) - ax) * t;
  out.y = ay + (safeFinite(b.y, ay) - ay) * t;
  out.z = az + (safeFinite(b.z, az) - az) * t;
}

function lerpAnglesVec3ZeroGc(
  out: DevCalibrationVec3,
  a: DevCalibrationVec3,
  b: DevCalibrationVec3,
  t: number
): void {
  const ax = safeFinite(a.x, 0);
  const ay = safeFinite(a.y, 0);
  const az = safeFinite(a.z, 0);
  out.x = lerpAngleDeg(ax, safeFinite(b.x, ax), t);
  out.y = lerpAngleDeg(ay, safeFinite(b.y, ay), t);
  out.z = lerpAngleDeg(az, safeFinite(b.z, az), t);
}

function interpolateKeyframeZeroGc(
  base: UniversalContextCalibrationEntry,
  end: UniversalActionKeyframePose,
  rawT: number
): void {
  const t = THREE.MathUtils.clamp(Number.isFinite(rawT) ? rawT : 0, 0, 1);
  lerpVec3ZeroGc(_interpolatedEntry.objectPos, base.objectPos, end.objectPos, t);
  lerpAnglesVec3ZeroGc(_interpolatedEntry.objectRotDeg, base.objectRotDeg, end.objectRotDeg, t);
  _interpolatedEntry.objectScale = base.objectScale;

  lerpVec3ZeroGc(_interpolatedEntry.leftArmPos, base.leftArmPos, end.leftArmPos, t);
  lerpAnglesVec3ZeroGc(_interpolatedEntry.leftArmRotDeg, base.leftArmRotDeg, end.leftArmRotDeg, t);

  lerpVec3ZeroGc(_interpolatedEntry.rightArmPos, base.rightArmPos, end.rightArmPos, t);
  lerpAnglesVec3ZeroGc(_interpolatedEntry.rightArmRotDeg, base.rightArmRotDeg, end.rightArmRotDeg, t);

  const bBody = base.bodyPose;
  const eBody = end.bodyPose;
  const oBody = _interpolatedEntry.bodyPose;

  oBody.headNeck.pitch = lerpAngleDeg(bBody.headNeck.pitch, eBody.headNeck.pitch, t);
  oBody.headNeck.yaw = lerpAngleDeg(bBody.headNeck.yaw, eBody.headNeck.yaw, t);
  oBody.headNeck.roll = lerpAngleDeg(bBody.headNeck.roll, eBody.headNeck.roll, t);

  oBody.torsoPelvis.torsoPitch = lerpAngleDeg(bBody.torsoPelvis.torsoPitch, eBody.torsoPelvis.torsoPitch, t);
  const rawTorsoYaw = lerpAngleDeg(bBody.torsoPelvis.torsoYaw, eBody.torsoPelvis.torsoYaw, t);
  oBody.torsoPelvis.torsoYaw =
    Math.abs(eBody.torsoPelvis.torsoYaw - bBody.torsoPelvis.torsoYaw) <= 180
      ? THREE.MathUtils.clamp(
          rawTorsoYaw,
          Math.min(bBody.torsoPelvis.torsoYaw, eBody.torsoPelvis.torsoYaw),
          Math.max(bBody.torsoPelvis.torsoYaw, eBody.torsoPelvis.torsoYaw)
        )
      : rawTorsoYaw;
  oBody.torsoPelvis.torsoRoll = lerpAngleDeg(bBody.torsoPelvis.torsoRoll, eBody.torsoPelvis.torsoRoll, t);
  oBody.torsoPelvis.pelvisDropY =
    bBody.torsoPelvis.pelvisDropY + (eBody.torsoPelvis.pelvisDropY - bBody.torsoPelvis.pelvisDropY) * t;

  lerpAnglesVec3ZeroGc(oBody.leftArmJoints.shoulder, bBody.leftArmJoints.shoulder, eBody.leftArmJoints.shoulder, t);
  oBody.leftArmJoints.elbowFlex = THREE.MathUtils.clamp(
    bBody.leftArmJoints.elbowFlex + (eBody.leftArmJoints.elbowFlex - bBody.leftArmJoints.elbowFlex) * t,
    Math.min(bBody.leftArmJoints.elbowFlex, eBody.leftArmJoints.elbowFlex),
    Math.max(bBody.leftArmJoints.elbowFlex, eBody.leftArmJoints.elbowFlex)
  );
  lerpAnglesVec3ZeroGc(oBody.leftArmJoints.wrist, bBody.leftArmJoints.wrist, eBody.leftArmJoints.wrist, t);

  lerpAnglesVec3ZeroGc(oBody.rightArmJoints.shoulder, bBody.rightArmJoints.shoulder, eBody.rightArmJoints.shoulder, t);
  oBody.rightArmJoints.elbowFlex =
    bBody.rightArmJoints.elbowFlex + (eBody.rightArmJoints.elbowFlex - bBody.rightArmJoints.elbowFlex) * t;
  lerpAnglesVec3ZeroGc(oBody.rightArmJoints.wrist, bBody.rightArmJoints.wrist, eBody.rightArmJoints.wrist, t);

  oBody.leftFingers.gripClosePct =
    bBody.leftFingers.gripClosePct + (eBody.leftFingers.gripClosePct - bBody.leftFingers.gripClosePct) * t;
  oBody.leftFingers.thumbPct =
    bBody.leftFingers.thumbPct + (eBody.leftFingers.thumbPct - bBody.leftFingers.thumbPct) * t;
  oBody.leftFingers.indexPct =
    bBody.leftFingers.indexPct + (eBody.leftFingers.indexPct - bBody.leftFingers.indexPct) * t;
  oBody.leftFingers.middleRingPinkyPct =
    bBody.leftFingers.middleRingPinkyPct +
    (eBody.leftFingers.middleRingPinkyPct - bBody.leftFingers.middleRingPinkyPct) * t;

  oBody.rightFingers.gripClosePct =
    bBody.rightFingers.gripClosePct + (eBody.rightFingers.gripClosePct - bBody.rightFingers.gripClosePct) * t;
  oBody.rightFingers.thumbPct =
    bBody.rightFingers.thumbPct + (eBody.rightFingers.thumbPct - bBody.rightFingers.thumbPct) * t;
  oBody.rightFingers.indexPct =
    bBody.rightFingers.indexPct + (eBody.rightFingers.indexPct - bBody.rightFingers.indexPct) * t;
  oBody.rightFingers.middleRingPinkyPct =
    bBody.rightFingers.middleRingPinkyPct +
    (eBody.rightFingers.middleRingPinkyPct - bBody.rightFingers.middleRingPinkyPct) * t;

  oBody.leftLeg.hipPitch = lerpAngleDeg(bBody.leftLeg.hipPitch, eBody.leftLeg.hipPitch, t);
  oBody.leftLeg.hipRoll = lerpAngleDeg(bBody.leftLeg.hipRoll, eBody.leftLeg.hipRoll, t);
  oBody.leftLeg.hipYaw = lerpAngleDeg(bBody.leftLeg.hipYaw, eBody.leftLeg.hipYaw, t);
  oBody.leftLeg.kneeFlex = bBody.leftLeg.kneeFlex + (eBody.leftLeg.kneeFlex - bBody.leftLeg.kneeFlex) * t;
  oBody.leftLeg.anklePitch = lerpAngleDeg(bBody.leftLeg.anklePitch, eBody.leftLeg.anklePitch, t);

  oBody.rightLeg.hipPitch = lerpAngleDeg(bBody.rightLeg.hipPitch, eBody.rightLeg.hipPitch, t);
  oBody.rightLeg.hipRoll = lerpAngleDeg(bBody.rightLeg.hipRoll, eBody.rightLeg.hipRoll, t);
  oBody.rightLeg.hipYaw = lerpAngleDeg(bBody.rightLeg.hipYaw, eBody.rightLeg.hipYaw, t);
  oBody.rightLeg.kneeFlex = bBody.rightLeg.kneeFlex + (eBody.rightLeg.kneeFlex - bBody.rightLeg.kneeFlex) * t;
  oBody.rightLeg.anklePitch = lerpAngleDeg(bBody.rightLeg.anklePitch, eBody.rightLeg.anklePitch, t);

  _interpolatedEntry.actionDynamics = base.actionDynamics;
  _interpolatedEntry.independentPoseOverride = base.independentPoseOverride;
  _interpolatedEntry.actionEndPose = base.actionEndPose;
}

function updatePacedReach01(
  rawReach01: number,
  isActionActive: boolean,
  speedScale: number
): number {
  const safeRaw = THREE.MathUtils.clamp(Number.isFinite(rawReach01) ? rawReach01 : 1, 0, 1);
  if (!isActionActive) {
    _pacedActive = false;
    _pacedElapsedSec = 0;
    _lastPacedNowMs = 0;
    _pacedReach01 = 1;
    return 1;
  }

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!_pacedActive) {
    _pacedActive = true;
    _pacedElapsedSec = 0;
    _lastPacedNowMs = nowMs;
    _pacedReach01 = safeRaw;
    return _pacedReach01;
  }

  const dt = THREE.MathUtils.clamp((nowMs - _lastPacedNowMs) * 0.001, 0.0, 0.05);
  _lastPacedNowMs = nowMs;
  _pacedElapsedSec += dt;

  if (_pacedElapsedSec < PRIMER_CAST_OUT_SEC) {
    const alpha = 1 - Math.exp(-10.0 * dt);
    _pacedReach01 += (safeRaw - _pacedReach01) * alpha;
  } else {
    const sweepTime = _pacedElapsedSec - PRIMER_CAST_OUT_SEC;
    _pacedReach01 =
      0.5 + 0.5 * Math.cos(sweepTime * PRIMER_SWEEP_ANGULAR_SPEED * speedScale);
  }

  return _pacedReach01;
}

function updateSimulatedPhase01(isSimActive: boolean, speedScale: number): number {
  if (!isSimActive) {
    _simActive = false;
    _simElapsedSec = 0;
    _lastSimNowMs = 0;
    return 0;
  }
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!_simActive) {
    _simActive = true;
    _simElapsedSec = 0;
    _lastSimNowMs = nowMs;
    return 0;
  }
  const dt = THREE.MathUtils.clamp((nowMs - _lastSimNowMs) * 0.001, 0.0, 0.05);
  _lastSimNowMs = nowMs;
  _simElapsedSec += dt;
  return 0.5 - 0.5 * Math.cos(_simElapsedSec * PRIMER_SWEEP_ANGULAR_SPEED * speedScale);
}

registerUniversalInterpolatedEntryResolver((itemId, contextId) => {
  if (_activeInterpValid && itemId === _activeInterpItemId && contextId === _activeInterpContextId) {
    return _interpolatedEntry;
  }
  return null;
});

export function resolveIndependentPoseContext(
  itemId: string | null,
  leftItemId: string | null,
  isActionActive: boolean,
  isLivePreview: boolean,
  livePreviewCtx: UniversalCalibrationContextId,
  actionReach01?: number
): typeof _indepResult {
  _activeInterpValid = false;

  if (!itemId) {
    updatePacedReach01(1, false, PRIMER_CYCLE_SPEED_DEFAULT);
    updateSimulatedPhase01(false, PRIMER_CYCLE_SPEED_DEFAULT);
    _indepResult.active = false;
    _indepResult.contextId = '3p_right_hand';
    _indepResult.entry = null;
    _indepResult.phase01 = 0;
    return _indepResult;
  }

  const ctx: UniversalCalibrationContextId = isLivePreview
    ? livePreviewCtx
    : isActionActive && leftItemId !== 'primer_gallon'
      ? '3p_two_hands'
      : '3p_right_hand';

  const rawEntry = getRawUniversalItemContextCalibration(itemId, ctx);
  const speedScale = THREE.MathUtils.clamp(
    safeFinite(rawEntry.actionDynamics?.speed, PRIMER_CYCLE_SPEED_DEFAULT),
    0.1,
    3.0
  );

  if (rawEntry.independentPoseOverride === true) {
    const univState = getUniversalCalibratorState();
    const hasEndPose = Boolean(rawEntry.actionEndPose);
    let phase01: number | null = null;

    if (isLivePreview) {
      updatePacedReach01(1, false, speedScale);
      if (hasEndPose && ctx === '3p_two_hands') {
        if (univState.editingKeyframe === 'end') {
          updateSimulatedPhase01(false, speedScale);
          phase01 = 1;
        } else if (
          typeof univState.devActionPhaseOverride === 'number' &&
          Number.isFinite(univState.devActionPhaseOverride)
        ) {
          updateSimulatedPhase01(false, speedScale);
          phase01 = THREE.MathUtils.clamp(univState.devActionPhaseOverride, 0, 1);
        } else if (univState.simulateActionR2) {
          phase01 = updateSimulatedPhase01(true, speedScale);
        } else {
          updateSimulatedPhase01(false, speedScale);
        }
      } else {
        updateSimulatedPhase01(false, speedScale);
      }
    } else {
      updateSimulatedPhase01(false, speedScale);
      const reach01 = updatePacedReach01(
        typeof actionReach01 === 'number' && Number.isFinite(actionReach01) ? actionReach01 : 1,
        isActionActive,
        speedScale
      );
      if (hasEndPose && isActionActive) {
        phase01 = THREE.MathUtils.clamp(1 - reach01, 0, 1);
      }
    }

    if (phase01 !== null && rawEntry.actionEndPose) {
      interpolateKeyframeZeroGc(rawEntry, rawEntry.actionEndPose, phase01);
      _activeInterpValid = true;
      _activeInterpItemId = itemId;
      _activeInterpContextId = ctx;
      _indepResult.active = true;
      _indepResult.contextId = ctx;
      _indepResult.entry = _interpolatedEntry;
      _indepResult.phase01 = phase01;
      return _indepResult;
    }

    _indepResult.active = true;
    _indepResult.contextId = ctx;
    _indepResult.entry = rawEntry;
    _indepResult.phase01 = 0;
    return _indepResult;
  }

  updatePacedReach01(1, false, speedScale);
  updateSimulatedPhase01(false, speedScale);
  _indepResult.active = false;
  _indepResult.contextId = ctx;
  _indepResult.entry = null;
  _indepResult.phase01 = 0;
  return _indepResult;
}

export function applyIndependentTwoHandPullIK(
  _characterPivot: THREE.Object3D,
  _leftArmBone: THREE.Object3D | null | undefined,
  _leftForeArmBone: THREE.Object3D | null | undefined,
  _leftHandBone: THREE.Object3D | null | undefined,
  _rightArmBone: THREE.Object3D | null | undefined,
  _rightForeArmBone: THREE.Object3D | null | undefined,
  _rightHandBone: THREE.Object3D | null | undefined,
  _entry: UniversalContextCalibrationEntry,
  _actionReach01: number
): void {
  // Desativado: sem deltas hardcoded externos; toda a puxada 0%->100% vem dos keyframes calibrados (actionEndPose).
}

export function applyIndependentObjectPostPass(
  mesh: THREE.Object3D,
  entry: UniversalContextCalibrationEntry,
  _actionReach01: number,
  _isActionActive: boolean,
  _characterRoot?: THREE.Object3D,
  frameId?: number
): void {
  if (typeof frameId === 'number' && mesh.userData.__indepPoseLastFrameId === frameId) {
    return;
  }
  mesh.userData.__indepPoseLastFrameId = frameId;

  const basePos = (mesh.userData.__baseSocketPos as THREE.Vector3 | undefined) ?? _basePosFallback;
  const baseQuat = (mesh.userData.__baseSocketQuat as THREE.Quaternion | undefined) ?? _baseQuatFallback;
  const rawBaseScale = mesh.userData.__baseSocketScale as number | THREE.Vector3 | undefined;
  const baseS =
    typeof rawBaseScale === 'number'
      ? Number.isFinite(rawBaseScale) && rawBaseScale > 0
        ? rawBaseScale
        : 1
      : rawBaseScale && Number.isFinite(rawBaseScale.x)
        ? rawBaseScale.x
        : 1;

  mesh.position.set(
    basePos.x + safeFinite(entry.objectPos?.x, 0),
    basePos.y + safeFinite(entry.objectPos?.y, 0),
    basePos.z + safeFinite(entry.objectPos?.z, 0)
  );
  _indepEuler.set(
    THREE.MathUtils.degToRad(safeFinite(entry.objectRotDeg?.x, 0)),
    THREE.MathUtils.degToRad(safeFinite(entry.objectRotDeg?.y, 0)),
    THREE.MathUtils.degToRad(safeFinite(entry.objectRotDeg?.z, 0)),
    'XYZ'
  );
  _indepQuat.setFromEuler(_indepEuler);
  mesh.quaternion.copy(baseQuat).multiply(_indepQuat);
  const s = safeFinite(entry.objectScale, 1);
  mesh.scale.setScalar(baseS * s);
}
