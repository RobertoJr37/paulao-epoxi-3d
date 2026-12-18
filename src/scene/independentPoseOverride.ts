import * as THREE from 'three';
import {
  getUniversalItemContextCalibration,
  type UniversalCalibrationContextId,
  type UniversalContextCalibrationEntry,
} from './devCalibration';

const _indepEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _indepQuat = new THREE.Quaternion();
const _worldSweepDir = new THREE.Vector3();
const _localSweepOffset = new THREE.Vector3();
const _parentWorldQuatInv = new THREE.Quaternion();
const _basePosFallback = new THREE.Vector3(0, 0, 0);
const _baseQuatFallback = new THREE.Quaternion();
const _indepResult: {
  active: boolean;
  contextId: UniversalCalibrationContextId;
  entry: UniversalContextCalibrationEntry | null;
} = { active: false, contextId: '3p_right_hand', entry: null };

let _lastActionReach01 = 1;
let _activeEntryRef: UniversalContextCalibrationEntry | null = null;
let _baseLeftElbowFlex = 0;
let _baseRightElbowFlex = 0;
let _baseLeftArmPosZ = 0;
let _baseRightArmPosZ = 0;
let _baseTorsoPitch = 0;

function restoreActiveEntryBasePose(): void {
  if (!_activeEntryRef) return;
  _activeEntryRef.bodyPose.leftArmJoints.elbowFlex = _baseLeftElbowFlex;
  _activeEntryRef.bodyPose.rightArmJoints.elbowFlex = _baseRightElbowFlex;
  _activeEntryRef.leftArmPos.z = _baseLeftArmPosZ;
  _activeEntryRef.rightArmPos.z = _baseRightArmPosZ;
  _activeEntryRef.bodyPose.torsoPelvis.torsoPitch = _baseTorsoPitch;
  _activeEntryRef = null;
}

function safeFinite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function resolveIndependentPoseContext(
  itemId: string | null,
  leftItemId: string | null,
  isActionActive: boolean,
  isLivePreview: boolean,
  livePreviewCtx: UniversalCalibrationContextId
): typeof _indepResult {
  restoreActiveEntryBasePose();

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
      const pull01 = 1 - THREE.MathUtils.clamp(_lastActionReach01, 0, 1);
      _activeEntryRef = entry;
      _baseLeftElbowFlex = safeFinite(entry.bodyPose.leftArmJoints.elbowFlex, 0);
      _baseRightElbowFlex = safeFinite(entry.bodyPose.rightArmJoints.elbowFlex, 0);
      _baseLeftArmPosZ = safeFinite(entry.leftArmPos.z, 0);
      _baseRightArmPosZ = safeFinite(entry.rightArmPos.z, 0);
      _baseTorsoPitch = safeFinite(entry.bodyPose.torsoPelvis.torsoPitch, 0);

      if (pull01 > 0) {
        entry.bodyPose.leftArmJoints.elbowFlex = _baseLeftElbowFlex + 34 * pull01;
        entry.bodyPose.rightArmJoints.elbowFlex = _baseRightElbowFlex + 34 * pull01;
        entry.leftArmPos.z = _baseLeftArmPosZ - 0.24 * pull01;
        entry.rightArmPos.z = _baseRightArmPosZ - 0.24 * pull01;
        entry.bodyPose.torsoPelvis.torsoPitch = _baseTorsoPitch - 8 * pull01;
      }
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

export function applyIndependentObjectPostPass(
  mesh: THREE.Object3D,
  entry: UniversalContextCalibrationEntry,
  actionReach01: number,
  isActionActive: boolean,
  characterRoot?: THREE.Object3D,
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

  if (isActionActive && mesh.parent) {
    const reach01 = THREE.MathUtils.clamp(Number.isFinite(actionReach01) ? actionReach01 : 1, 0, 1);
    _lastActionReach01 = reach01;
    const amp = safeFinite(entry.actionDynamics?.amplitude, 1) || 1;
    const sweepMeters = (reach01 - 1.0) * 0.78 * amp;
    if (Math.abs(sweepMeters) > 1e-4) {
      if (characterRoot) {
        characterRoot.getWorldDirection(_worldSweepDir);
        _worldSweepDir.y = 0;
        if (_worldSweepDir.lengthSq() > 1e-6) {
          _worldSweepDir.normalize();
        } else {
          _worldSweepDir.set(0, 0, 1);
        }
      } else {
        _worldSweepDir.set(0, 0, 1);
      }
      _worldSweepDir.multiplyScalar(sweepMeters);
      mesh.parent.getWorldQuaternion(_parentWorldQuatInv).invert();
      _localSweepOffset.copy(_worldSweepDir).applyQuaternion(_parentWorldQuatInv);
      mesh.position.add(_localSweepOffset);
    }
  } else {
    _lastActionReach01 = 1;
  }
}
