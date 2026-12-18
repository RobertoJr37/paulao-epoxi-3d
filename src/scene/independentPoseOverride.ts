import * as THREE from 'three';
import {
  getUniversalItemContextCalibration,
  type UniversalCalibrationContextId,
  type UniversalContextCalibrationEntry,
} from './devCalibration';

const TORSO_PROFILE_LEFT_YAW_DEG = 30.0;
const TORSO_PUSH_LEAN_DEG = 5.0;
const TORSO_PULL_RETURN_DEG = 6.0;
const TORSO_PUSH_YAW_DEG = 2.0;
const TORSO_PULL_YAW_DEG = 1.5;
const LEFT_LEG_PROFILE_ADDUCT_DEG = -6.0;
const LEFT_LEG_PROFILE_YAW_DEG = 8.0;
const LEFT_LEG_PROFILE_BACK_PITCH_DEG = 6.0;
const WRIST_PUSH_FWD_METERS = 0.24;
const WRIST_PUSH_LEFT_METERS = 0.02;
const WRIST_PUSH_UP_METERS = -0.02;
const WRIST_PULL_BACK_METERS = 0.20;
const WRIST_PULL_LEFT_METERS = 0.03;
const WRIST_PULL_UP_METERS = 0.0;
const WRIST_PITCH_EXTRA_DOWN_DEG = 1.5;
const WRIST_PITCH_PUSH_ADJ_DEG = -1.0;
const POLE_BASE_YAW_LEFT_DEG = -6.0;
const POLE_PULL_YAW_LEFT_DEG = -12.0;
const POLE_REAR_SLIDE_METERS = 0.45;
const REAR_GRIP_OFFSET_LOCAL_X = 0.21;
const REAR_GRIP_OFFSET_LOCAL_Y = 0.02;
const REAR_GRIP_OFFSET_LOCAL_Z = -0.45;
const PRIMER_CYCLE_SPEED_SCALE = 0.60;
const PRIMER_CAST_OUT_SEC = 0.35;
const PRIMER_SWEEP_ANGULAR_SPEED = 5.0;
const MAX_DRUM_FLOOR_TRIM_RAD = 0.16;
const DRUM_RADIUS_METERS = 0.048;

const _localAxisX = new THREE.Vector3(1, 0, 0);
const _indepEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _indepQuat = new THREE.Quaternion();
const _drumCompQuat = new THREE.Quaternion();
const _basePosFallback = new THREE.Vector3(0, 0, 0);
const _baseQuatFallback = new THREE.Quaternion();

const _pivotWorldQ = new THREE.Quaternion();
const _charLeftWorld = new THREE.Vector3();
const _charUpWorld = new THREE.Vector3();
const _pitchCompWorldQ = new THREE.Quaternion();
const _yawCompWorldQ = new THREE.Quaternion();
const _preRightHandPos = new THREE.Vector3();
const _preRightHandQuat = new THREE.Quaternion();
const _preLeftHandPos = new THREE.Vector3();
const _preLeftHandQuat = new THREE.Quaternion();
const _strokeDeltaWorld = new THREE.Vector3();
const _gripOffsetWorld = new THREE.Vector3();
const _rightTargetWorld = new THREE.Vector3();
const _achievedRightHandPos = new THREE.Vector3();
const _leftTargetWorld = new THREE.Vector3();
const _desiredRightHandWorldQ = new THREE.Quaternion();
const _desiredLeftHandWorldQ = new THREE.Quaternion();

const _ikShoulderPos = new THREE.Vector3();
const _ikElbowPos = new THREE.Vector3();
const _ikHandPos = new THREE.Vector3();
const _ikToTarget = new THREE.Vector3();
const _ikDirToTarget = new THREE.Vector3();
const _ikCurUpper = new THREE.Vector3();
const _ikCurChord = new THREE.Vector3();
const _ikCurPole = new THREE.Vector3();
const _ikPullGoalPole = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikPoleProj = new THREE.Vector3();
const _ikElbowTarget = new THREE.Vector3();
const _ikUpperDir = new THREE.Vector3();
const _ikLowerDir = new THREE.Vector3();
const _ikSegStart = new THREE.Vector3();
const _ikSegEnd = new THREE.Vector3();
const _ikSegCurDir = new THREE.Vector3();
const _ikDeltaWorldQ = new THREE.Quaternion();
const _ikBoneWorldQ = new THREE.Quaternion();
const _ikParentWorldQ = new THREE.Quaternion();

const _gripPivotWorldPos = new THREE.Vector3();
const _drumWorldPos = new THREE.Vector3();
const _meshWorldScale = new THREE.Vector3();
const _meshWorldQuat = new THREE.Quaternion();
const _meshWorldAxisX = new THREE.Vector3();
const _gripToDrumWorld = new THREE.Vector3();

const _indepResult: {
  active: boolean;
  contextId: UniversalCalibrationContextId;
  entry: UniversalContextCalibrationEntry | null;
} = { active: false, contextId: '3p_right_hand', entry: null };

let _lastActionReach01 = 1;
let _pacedReach01 = 1;
let _pacedActive = false;
let _pacedElapsedSec = 0;
let _lastPacedNowMs = 0;
let _activeEntryRef: UniversalContextCalibrationEntry | null = null;
let _baseTorsoPitch = 0;
let _baseTorsoYaw = 0;
let _baseLeftLegSpread = 0;
let _baseLeftLegYaw = 0;
let _baseLeftLegPitch = 0;

function updatePacedReach01(rawReach01: number, isActionActive: boolean): number {
  const safeRaw = THREE.MathUtils.clamp(Number.isFinite(rawReach01) ? rawReach01 : 1, 0, 1);
  if (!isActionActive) {
    _pacedActive = false;
    _pacedElapsedSec = 0;
    _lastPacedNowMs = 0;
    _pacedReach01 = 1;
    _lastActionReach01 = 1;
    return 1;
  }

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!_pacedActive) {
    _pacedActive = true;
    _pacedElapsedSec = 0;
    _lastPacedNowMs = nowMs;
    _pacedReach01 = safeRaw;
    _lastActionReach01 = _pacedReach01;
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
      0.5 + 0.5 * Math.cos(sweepTime * PRIMER_SWEEP_ANGULAR_SPEED * PRIMER_CYCLE_SPEED_SCALE);
  }

  _lastActionReach01 = _pacedReach01;
  return _pacedReach01;
}

function restoreActiveEntryBasePose(): void {
  if (!_activeEntryRef) return;
  _activeEntryRef.bodyPose.torsoPelvis.torsoPitch = _baseTorsoPitch;
  _activeEntryRef.bodyPose.torsoPelvis.torsoYaw = _baseTorsoYaw;
  _activeEntryRef.bodyPose.leftLeg.hipRoll = _baseLeftLegSpread;
  _activeEntryRef.bodyPose.leftLeg.hipYaw = _baseLeftLegYaw;
  _activeEntryRef.bodyPose.leftLeg.hipPitch = _baseLeftLegPitch;
  _activeEntryRef = null;
}

function safeFinite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function aimBoneSegmentWorldZeroGc(
  bone: THREE.Object3D,
  childBone: THREE.Object3D,
  desiredDirWorld: THREE.Vector3
): void {
  bone.updateMatrixWorld(true);
  bone.getWorldPosition(_ikSegStart);
  childBone.getWorldPosition(_ikSegEnd);
  _ikSegCurDir.subVectors(_ikSegEnd, _ikSegStart);
  if (_ikSegCurDir.lengthSq() < 1e-6) return;
  _ikSegCurDir.normalize();
  _ikDeltaWorldQ.setFromUnitVectors(_ikSegCurDir, desiredDirWorld);
  bone.getWorldQuaternion(_ikBoneWorldQ);
  _ikDeltaWorldQ.multiply(_ikBoneWorldQ);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_ikParentWorldQ);
    bone.quaternion.copy(_ikParentWorldQ.invert()).multiply(_ikDeltaWorldQ);
  } else {
    bone.quaternion.copy(_ikDeltaWorldQ);
  }
  bone.updateMatrixWorld(true);
}

function solveArmPullTwoBoneIKZeroGc(
  side: 'Left' | 'Right',
  armBone: THREE.Object3D,
  foreBone: THREE.Object3D,
  handBone: THREE.Object3D,
  targetWristWorld: THREE.Vector3,
  desiredHandWorldQuat: THREE.Quaternion,
  pull01: number
): void {
  armBone.getWorldPosition(_ikShoulderPos);
  foreBone.getWorldPosition(_ikElbowPos);
  handBone.getWorldPosition(_ikHandPos);

  const l1 = Math.max(0.08, _ikShoulderPos.distanceTo(_ikElbowPos));
  const l2 = Math.max(0.08, _ikElbowPos.distanceTo(_ikHandPos));

  _ikToTarget.subVectors(targetWristWorld, _ikShoulderPos);
  const rawDist = _ikToTarget.length();
  if (rawDist <= 0.03) return;

  const maxReach = (l1 + l2) * 0.996;
  const minReach = Math.abs(l1 - l2) + 0.02;
  const d = THREE.MathUtils.clamp(rawDist, minReach, maxReach);
  _ikDirToTarget.copy(_ikToTarget).divideScalar(rawDist);

  if (side === 'Left') {
    _ikPullGoalPole.set(0.58, -0.44, -0.68);
  } else {
    _ikPullGoalPole.set(-0.32, -0.58, -0.75);
  }
  _ikPullGoalPole.normalize().applyQuaternion(_pivotWorldQ);

  _ikCurUpper.subVectors(_ikElbowPos, _ikShoulderPos);
  _ikCurChord.subVectors(_ikHandPos, _ikShoulderPos);
  const curChordLen = _ikCurChord.length();
  if (curChordLen > 1e-4) {
    _ikCurChord.divideScalar(curChordLen);
    _ikCurPole
      .copy(_ikCurUpper)
      .addScaledVector(_ikCurChord, -_ikCurUpper.dot(_ikCurChord));
    if (_ikCurPole.lengthSq() > 1e-5) {
      _ikCurPole.normalize();
      const poleBlend = side === 'Left' ? 0.55 + 0.30 * pull01 : 0.35 + 0.25 * pull01;
      _ikPole.copy(_ikCurPole).lerp(_ikPullGoalPole, poleBlend);
      if (_ikPole.lengthSq() > 1e-5) {
        _ikPole.normalize();
      } else {
        _ikPole.copy(_ikPullGoalPole);
      }
    } else {
      _ikPole.copy(_ikPullGoalPole);
    }
  } else {
    _ikPole.copy(_ikPullGoalPole);
  }

  _ikPoleProj
    .copy(_ikPole)
    .addScaledVector(_ikDirToTarget, -_ikPole.dot(_ikDirToTarget));
  if (_ikPoleProj.lengthSq() < 1e-5) {
    _ikPoleProj
      .copy(_ikPullGoalPole)
      .addScaledVector(_ikDirToTarget, -_ikPullGoalPole.dot(_ikDirToTarget));
  }
  if (_ikPoleProj.lengthSq() < 1e-5) {
    _ikPoleProj.set(0, -1, 0);
  } else {
    _ikPoleProj.normalize();
  }

  const cosAlpha = THREE.MathUtils.clamp(
    (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d),
    -1,
    1
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  _ikElbowTarget
    .copy(_ikShoulderPos)
    .addScaledVector(_ikDirToTarget, l1 * cosAlpha)
    .addScaledVector(_ikPoleProj, l1 * sinAlpha);

  _ikUpperDir.subVectors(_ikElbowTarget, _ikShoulderPos);
  if (_ikUpperDir.lengthSq() > 1e-6) {
    _ikUpperDir.normalize();
    aimBoneSegmentWorldZeroGc(armBone, foreBone, _ikUpperDir);

    foreBone.getWorldPosition(_ikElbowPos);
    _ikLowerDir.subVectors(targetWristWorld, _ikElbowPos);
    if (_ikLowerDir.lengthSq() > 1e-6) {
      _ikLowerDir.normalize();
      aimBoneSegmentWorldZeroGc(foreBone, handBone, _ikLowerDir);
    }

    foreBone.updateWorldMatrix(true, false);
    foreBone.getWorldQuaternion(_ikParentWorldQ).invert();
    handBone.quaternion.copy(_ikParentWorldQ).multiply(desiredHandWorldQuat);
    handBone.updateMatrixWorld(true);
  }
}

export function resolveIndependentPoseContext(
  itemId: string | null,
  leftItemId: string | null,
  isActionActive: boolean,
  isLivePreview: boolean,
  livePreviewCtx: UniversalCalibrationContextId,
  actionReach01?: number
): typeof _indepResult {
  restoreActiveEntryBasePose();

  if (typeof actionReach01 === 'number' && Number.isFinite(actionReach01)) {
    updatePacedReach01(actionReach01, isActionActive);
  } else {
    updatePacedReach01(1, isActionActive);
  }

  if (!itemId) {
    _indepResult.active = false;
    _indepResult.contextId = '3p_right_hand';
    _indepResult.entry = null;
    return _indepResult;
  }

  const ctx: UniversalCalibrationContextId = isLivePreview
    ? livePreviewCtx
    : isActionActive && leftItemId !== 'primer_gallon'
      ? '3p_two_hands'
      : '3p_right_hand';

  const entry = getUniversalItemContextCalibration(itemId, ctx);
  if (entry?.independentPoseOverride === true) {
    if (!isLivePreview && isActionActive && ctx === '3p_two_hands') {
      const reach01 = THREE.MathUtils.clamp(_lastActionReach01, 0, 1);
      const pull01 = 1 - reach01;
      const push01 = reach01;
      _activeEntryRef = entry;
      _baseTorsoPitch = safeFinite(entry.bodyPose.torsoPelvis.torsoPitch, 0);
      _baseTorsoYaw = safeFinite(entry.bodyPose.torsoPelvis.torsoYaw, 0);
      _baseLeftLegSpread = safeFinite(entry.bodyPose.leftLeg.hipRoll, 0);
      _baseLeftLegYaw = safeFinite(entry.bodyPose.leftLeg.hipYaw, 0);
      _baseLeftLegPitch = safeFinite(entry.bodyPose.leftLeg.hipPitch, 0);
      entry.bodyPose.torsoPelvis.torsoPitch =
        _baseTorsoPitch + TORSO_PUSH_LEAN_DEG * push01 - TORSO_PULL_RETURN_DEG * pull01;
      entry.bodyPose.torsoPelvis.torsoYaw =
        _baseTorsoYaw +
        TORSO_PROFILE_LEFT_YAW_DEG +
        TORSO_PUSH_YAW_DEG * push01 -
        TORSO_PULL_YAW_DEG * pull01;
      const rightLegRoll = safeFinite(entry.bodyPose.rightLeg.hipRoll, 0);
      entry.bodyPose.leftLeg.hipRoll = Math.min(
        _baseLeftLegSpread + LEFT_LEG_PROFILE_ADDUCT_DEG,
        -rightLegRoll
      );
      entry.bodyPose.leftLeg.hipYaw = _baseLeftLegYaw + LEFT_LEG_PROFILE_YAW_DEG;
      entry.bodyPose.leftLeg.hipPitch = _baseLeftLegPitch + LEFT_LEG_PROFILE_BACK_PITCH_DEG;
    }
    _indepResult.active = true;
    _indepResult.contextId = ctx;
    _indepResult.entry = entry;
    return _indepResult;
  }

  _indepResult.active = false;
  _indepResult.contextId = ctx;
  _indepResult.entry = null;
  return _indepResult;
}

export function applyIndependentTwoHandPullIK(
  characterPivot: THREE.Object3D,
  leftArmBone: THREE.Object3D | null | undefined,
  leftForeArmBone: THREE.Object3D | null | undefined,
  leftHandBone: THREE.Object3D | null | undefined,
  rightArmBone: THREE.Object3D | null | undefined,
  rightForeArmBone: THREE.Object3D | null | undefined,
  rightHandBone: THREE.Object3D | null | undefined,
  entry: UniversalContextCalibrationEntry,
  actionReach01: number
): void {
  if (
    !leftArmBone ||
    !leftForeArmBone ||
    !leftHandBone ||
    !rightArmBone ||
    !rightForeArmBone ||
    !rightHandBone
  ) {
    return;
  }

  const reach01 = _pacedActive
    ? _pacedReach01
    : THREE.MathUtils.clamp(Number.isFinite(actionReach01) ? actionReach01 : 1, 0, 1);
  const pull01 = 1 - reach01;
  const push01 = reach01;

  characterPivot.updateMatrixWorld(true);
  characterPivot.getWorldQuaternion(_pivotWorldQ);
  _charLeftWorld.set(1, 0, 0).applyQuaternion(_pivotWorldQ);
  if (_charLeftWorld.lengthSq() > 1e-6) {
    _charLeftWorld.normalize();
  } else {
    _charLeftWorld.set(1, 0, 0);
  }
  _charUpWorld.set(0, 1, 0).applyQuaternion(_pivotWorldQ);
  if (_charUpWorld.lengthSq() > 1e-6) {
    _charUpWorld.normalize();
  } else {
    _charUpWorld.set(0, 1, 0);
  }

  rightHandBone.getWorldPosition(_preRightHandPos);
  rightHandBone.getWorldQuaternion(_preRightHandQuat);
  leftHandBone.getWorldPosition(_preLeftHandPos);
  leftHandBone.getWorldQuaternion(_preLeftHandQuat);

  const amp = THREE.MathUtils.clamp(
    safeFinite(entry.actionDynamics?.amplitude, 1) || 1,
    0.5,
    1.35
  );
  const strokeX = (WRIST_PUSH_LEFT_METERS * push01 + WRIST_PULL_LEFT_METERS * pull01) * amp;
  const strokeY = (WRIST_PUSH_UP_METERS * push01 + WRIST_PULL_UP_METERS * pull01) * amp;
  const strokeZ = (WRIST_PUSH_FWD_METERS * push01 - WRIST_PULL_BACK_METERS * pull01) * amp;

  _strokeDeltaWorld.set(strokeX, strokeY, strokeZ).applyQuaternion(_pivotWorldQ);
  _rightTargetWorld.copy(_preRightHandPos).add(_strokeDeltaWorld);

  const wristPitchCompRad = THREE.MathUtils.degToRad(
    (TORSO_PULL_RETURN_DEG + WRIST_PITCH_EXTRA_DOWN_DEG) * pull01 -
      (TORSO_PUSH_LEAN_DEG + WRIST_PITCH_PUSH_ADJ_DEG) * push01
  );
  const wristYawCompRad = THREE.MathUtils.degToRad(
    POLE_BASE_YAW_LEFT_DEG + POLE_PULL_YAW_LEFT_DEG * pull01
  );
  _pitchCompWorldQ.setFromAxisAngle(_charLeftWorld, wristPitchCompRad);
  _yawCompWorldQ.setFromAxisAngle(_charUpWorld, wristYawCompRad);
  _pitchCompWorldQ.premultiply(_yawCompWorldQ);

  _desiredRightHandWorldQ.multiplyQuaternions(_pitchCompWorldQ, _preRightHandQuat);
  _desiredLeftHandWorldQ.multiplyQuaternions(_pitchCompWorldQ, _preLeftHandQuat);
  // Offset rigido e travado da pegada traseira (mao esquerda atras na ponta do cabo, mao direita a frente)
  _gripOffsetWorld
    .set(REAR_GRIP_OFFSET_LOCAL_X, REAR_GRIP_OFFSET_LOCAL_Y, REAR_GRIP_OFFSET_LOCAL_Z)
    .applyQuaternion(_pivotWorldQ)
    .applyQuaternion(_pitchCompWorldQ);

  solveArmPullTwoBoneIKZeroGc(
    'Right',
    rightArmBone,
    rightForeArmBone,
    rightHandBone,
    _rightTargetWorld,
    _desiredRightHandWorldQ,
    pull01
  );

  rightHandBone.getWorldPosition(_achievedRightHandPos);
  _leftTargetWorld.copy(_achievedRightHandPos).add(_gripOffsetWorld);

  solveArmPullTwoBoneIKZeroGc(
    'Left',
    leftArmBone,
    leftForeArmBone,
    leftHandBone,
    _leftTargetWorld,
    _desiredLeftHandWorldQ,
    pull01
  );
}

export function applyIndependentObjectPostPass(
  mesh: THREE.Object3D,
  entry: UniversalContextCalibrationEntry,
  actionReach01: number,
  isActionActive: boolean,
  characterRoot?: THREE.Object3D,
  frameId?: number
): void {
  if (typeof frameId === 'number' && mesh.userData.__indepPoseLastFrameId === frameId) {
    restoreActiveEntryBasePose();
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

  // Cabo 100% travado na pegada das maos (sweepMeters = 0 estrito: sem deslocamento linear solto)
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

  if (isActionActive && mesh.parent) {
    // Escala a pegada no cabo: desliza o cabo +Y local (mao direita mais a frente perto do tambor, mao esquerda na ponta traseira)
    mesh.translateY(POLE_REAR_SLIDE_METERS);
    const reach01 = _pacedActive
      ? _pacedReach01
      : THREE.MathUtils.clamp(Number.isFinite(actionReach01) ? actionReach01 : 1, 0, 1);
    _lastActionReach01 = reach01;
    const pull01 = 1 - reach01;

    if (pull01 > 1e-4) {
      let drumObj = mesh.userData.__cachedPrimerDrum as THREE.Object3D | null | undefined;
      if (drumObj === undefined) {
        drumObj = mesh.getObjectByName('primer_roller_drum') ?? null;
        mesh.userData.__cachedPrimerDrum = drumObj;
      }
      if (drumObj) {
        mesh.updateWorldMatrix(true, false);
        drumObj.updateWorldMatrix(true, false);
        _gripPivotWorldPos.setFromMatrixPosition(mesh.matrixWorld);
        _drumWorldPos.setFromMatrixPosition(drumObj.matrixWorld);
        _meshWorldScale.setFromMatrixScale(drumObj.matrixWorld);

        const floorY = characterRoot ? safeFinite(characterRoot.position.y, 0) : 0;
        const targetDrumY =
          floorY + DRUM_RADIUS_METERS * Math.max(0.25, Math.abs(_meshWorldScale.y));
        const deltaDrumY = targetDrumY - _drumWorldPos.y;

        // Pequena compensacao angular somente no eixo local X do tambor para mante-lo rente ao piso ao puxar
        if (Math.abs(deltaDrumY) > 0.002) {
          mesh.getWorldQuaternion(_meshWorldQuat);
          _meshWorldAxisX.set(1, 0, 0).applyQuaternion(_meshWorldQuat);
          if (_meshWorldAxisX.lengthSq() > 1e-6) {
            _meshWorldAxisX.normalize();
            _gripToDrumWorld.subVectors(_drumWorldPos, _gripPivotWorldPos);
            const dYdTheta =
              _meshWorldAxisX.z * _gripToDrumWorld.x -
              _meshWorldAxisX.x * _gripToDrumWorld.z;
            if (Math.abs(dYdTheta) > 0.15) {
              const compRad =
                THREE.MathUtils.clamp(
                  deltaDrumY / dYdTheta,
                  -MAX_DRUM_FLOOR_TRIM_RAD,
                  MAX_DRUM_FLOOR_TRIM_RAD
                ) * pull01;
              _drumCompQuat.setFromAxisAngle(_localAxisX, compRad);
              mesh.quaternion.multiply(_drumCompQuat);
            }
          }
        }
      }
    }
  } else {
    _lastActionReach01 = 1;
  }

  restoreActiveEntryBasePose();
}
