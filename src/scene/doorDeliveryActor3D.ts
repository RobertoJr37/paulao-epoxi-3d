import * as THREE from 'three';
import {
  cloneNormalizedDeliveryGlb,
  computeVisibleMeshesBox3,
  DELIVERY_GLB_TARGET_SPECS,
  type DeliveryGlbRole,
} from './glbModelManager.ts';
import type { CardboardBoxEntity, SupplyOrderItemId } from './jobsiteLogistics3D.ts';

export type DoorDeliveryPhase =
  | 'idle'
  | 'opening_door'
  | 'arriving_door'
  | 'waiting_selection'
  | 'moving_to_zone'
  | 'unloading'
  | 'returning_to_door'
  | 'exiting_door';

export type DeliveryDropZoneId = 'door' | 'workbench' | 'storage';

export interface DeliveryDropZoneSpec {
  id: DeliveryDropZoneId;
  keyNumber: 1 | 2 | 3;
  label: string;
  shortLabel: string;
  centerWorld: { x: number; z: number };
  size: { w: number; d: number };
  inwardDir: { x: number; z: number };
}

export interface DeliveryZoneSelectionHudState {
  visible: boolean;
  phase: DoorDeliveryPhase;
  isHeavyOrder: boolean;
  boxCount: number;
  hoveredZoneId: DeliveryDropZoneId | null;
  selectedZoneId: DeliveryDropZoneId | null;
  zones: ReadonlyArray<{
    id: DeliveryDropZoneId;
    keyNumber: 1 | 2 | 3;
    label: string;
  }>;
}

export interface RoomDropZoneLayoutContext {
  doorCenter: { x: number; z: number };
  inwardDir: { x: number; z: number };
  roomBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  workstationPos: { x: number; z: number };
  tarpBounds?: { minX: number; maxX: number; minZ: number; maxZ: number } | null;
  trashBinPos?: { x: number; z: number } | null;
  obstacleBoxes: ReadonlyArray<THREE.Box3>;
}

export interface DoorDeliveryStartParams {
  items: ReadonlyArray<SupplyOrderItemId>;
  /** Centro exato do vão da porta de correr no plano da parede (lx = 0, lz = 0). */
  doorCenterWorldPos: { x: number; z: number };
  /** Vetor unitário apontando do vão da porta PARA DENTRO da sala. */
  inwardDir: { x: number; z: number };
  floorBaseY: number;
  /** Zonas demarcadas válidas e livres de obstáculos para escolha do jogador. */
  dropZones: ReadonlyArray<DeliveryDropZoneSpec>;
  /** Colisores estáticos da sala/móveis para desvio automático de rota. */
  obstacleBoxes: ReadonlyArray<THREE.Box3>;
  /** Limites internos caminháveis da sala. */
  roomBounds?: { minX: number; maxX: number; minZ: number; maxZ: number } | null;
  forceHeavy?: boolean;
  /** Caso definido, pula a espera manual e entrega diretamente nesta zona. */
  autoSelectZoneId?: DeliveryDropZoneId;
  /** Intervalo inicial antes de abrir a porta de correr (padrão ~0.6s). */
  openDelaySec?: number;
  /** Lê o progresso atual de abertura da folha da porta (0 = fechada, 1 = aberta). */
  getDoorOpen01?: () => number;
  /** Aciona a abertura suave automática da porta de correr. */
  onOpenDoor?: () => void;
  /** Disparado quando o entregador chega na porta e aguarda a indicação do Paulão. */
  onWaitingSelection?: () => void;
  /** Deposita as caixas entregues no chão da zona escolhida. */
  onDepositBoxes?: (zone: DeliveryDropZoneSpec) => void;
  /** Aciona o fechamento suave automático da porta de correr após saída completa. */
  onCloseDoor?: () => void;
}

export interface DoorDeliveryActorController {
  root: THREE.Group;
  getPhase: () => DoorDeliveryPhase;
  isActive: () => boolean;
  isWaitingForZoneSelection: () => boolean;
  getHudState: () => DeliveryZoneSelectionHudState;
  subscribeHudState: (listener: (state: DeliveryZoneSelectionHudState) => void) => () => void;
  startOrderDelivery: (params: DoorDeliveryStartParams) => void;
  selectDropZone: (zoneId: DeliveryDropZoneId) => DeliveryDropZoneSpec | null;
  raycastDropZone: (raycaster: THREE.Raycaster) => DeliveryDropZoneId | null;
  setHoveredDropZone: (zoneId: DeliveryDropZoneId | null) => void;
  fillSolidColliderBoxes: (outBoxes: THREE.Box3[]) => void;
  computePaulaoPathNudge: (paulaoPos: THREE.Vector3, outNudgeXZ: THREE.Vector2) => boolean;
  update: (deltaSec: number) => void;
  refreshVisualsFromGlb: () => void;
  resetToIdleHidden: (parkPos?: { x: number; y: number; z: number }) => void;
  dispose: () => void;
}

const GLB_BOX_VISUAL_NAME = 'normalized_delivery_box_glb_visual';
const _groundTmpBox = new THREE.Box3();
const _actorWorldQuat = new THREE.Quaternion();
const _actorRightAxis = new THREE.Vector3();
const _actorUpAxis = new THREE.Vector3();
const _parentWorldQuat = new THREE.Quaternion();
const _parentWorldQuatInv = new THREE.Quaternion();
const _pitchQuat = new THREE.Quaternion();
const _yawQuat = new THREE.Quaternion();
const _deltaWorldQuat = new THREE.Quaternion();
const _localDeltaQuat = new THREE.Quaternion();
const _ikShoulderPos = new THREE.Vector3();
const _ikElbowPos = new THREE.Vector3();
const _ikHandPos = new THREE.Vector3();
const _ikToTarget = new THREE.Vector3();
const _ikDirToTarget = new THREE.Vector3();
const _ikBendDir = new THREE.Vector3();
const _ikElbowTarget = new THREE.Vector3();
const _ikHandTarget = new THREE.Vector3();
const _ikCurDir = new THREE.Vector3();
const _ikNextDir = new THREE.Vector3();
const _ikPoleWorld = new THREE.Vector3();
const _ikStepQuat = new THREE.Quaternion();
const _ikIdentityQuat = new THREE.Quaternion();
const _ikLeftShoulderLocal = new THREE.Vector3();
const _ikRightShoulderLocal = new THREE.Vector3();
const _ikLeftAnchorLocal = new THREE.Vector3();
const _ikRightAnchorLocal = new THREE.Vector3();
const _ikLeftWorldTarget = new THREE.Vector3();
const _ikRightWorldTarget = new THREE.Vector3();

interface MixamoDeliveryArmBones {
  leftArm: THREE.Object3D | null;
  rightArm: THREE.Object3D | null;
  leftForeArm: THREE.Object3D | null;
  rightForeArm: THREE.Object3D | null;
  leftHand: THREE.Object3D | null;
  rightHand: THREE.Object3D | null;
}

function normalizeMixamoBoneKey(rawName: string): string {
  return String(rawName || '')
    .toLowerCase()
    .replace(/^mixamorig\d*[:._-]*/i, '')
    .replace(/[^a-z0-9]/g, '');
}

function findMixamoArmBones(modelRoot: THREE.Object3D): MixamoDeliveryArmBones {
  const result: MixamoDeliveryArmBones = {
    leftArm: null,
    rightArm: null,
    leftForeArm: null,
    rightForeArm: null,
    leftHand: null,
    rightHand: null,
  };

  modelRoot.traverse((obj) => {
    if (!obj.name) return;
    const isBoneLike =
      (obj as THREE.Bone).isBone === true || obj.type === 'Bone' || /mixamorig/i.test(obj.name);
    if (!isBoneLike) return;
    const key = normalizeMixamoBoneKey(obj.name);
    if (
      !key ||
      key.includes('thumb') ||
      key.includes('index') ||
      key.includes('middle') ||
      key.includes('ring') ||
      key.includes('pinky') ||
      key.includes('finger')
    ) {
      return;
    }

    if (
      !result.leftHand &&
      (key === 'lefthand' ||
        key === 'handl' ||
        key === 'lhand' ||
        key === 'leftwrist' ||
        key === 'wristl')
    ) {
      result.leftHand = obj;
      return;
    }
    if (
      !result.rightHand &&
      (key === 'righthand' ||
        key === 'handr' ||
        key === 'rhand' ||
        key === 'rightwrist' ||
        key === 'wristr')
    ) {
      result.rightHand = obj;
      return;
    }
    if (key.includes('hand')) {
      return;
    }

    if (
      !result.leftForeArm &&
      (key === 'leftforearm' ||
        key === 'leftlowerarm' ||
        key === 'forearml' ||
        key === 'lowerarml' ||
        key === 'lforearm')
    ) {
      result.leftForeArm = obj;
      return;
    }
    if (
      !result.rightForeArm &&
      (key === 'rightforearm' ||
        key === 'rightlowerarm' ||
        key === 'forearmr' ||
        key === 'lowerarmr' ||
        key === 'rforearm')
    ) {
      result.rightForeArm = obj;
      return;
    }
    if (
      !result.leftArm &&
      (key === 'leftarm' ||
        key === 'leftupperarm' ||
        key === 'upperarml' ||
        key === 'arml' ||
        key === 'lupperarm')
    ) {
      result.leftArm = obj;
      return;
    }
    if (
      !result.rightArm &&
      (key === 'rightarm' ||
        key === 'rightupperarm' ||
        key === 'upperarmr' ||
        key === 'armr' ||
        key === 'rupperarm')
    ) {
      result.rightArm = obj;
    }
  });

  return result;
}

function scoreClipLegMotionEnergy(clip: THREE.AnimationClip): number {
  let energy = 0;
  for (let i = 0; i < clip.tracks.length; i++) {
    const tr = clip.tracks[i];
    const nameLower = tr.name.toLowerCase();
    if (!/(upleg|leg|thigh|calf|foot|knee)/.test(nameLower)) continue;
    if (!nameLower.endsWith('.quaternion')) continue;
    const vals = tr.values;
    const step = tr.getValueSize();
    if (vals.length < step * 2) continue;
    for (let k = step; k < vals.length; k += step) {
      let diff = 0;
      for (let c = 0; c < step; c++) {
        diff += Math.abs(vals[k + c] - vals[k - step + c]);
      }
      energy += diff;
    }
  }
  return energy;
}

/**
 * Garante que o clipe de caminhada aconteça "in-place" (sem deslocar o Hips para fora do colisor),
 * mantendo o balanço vertical natural em Y.
 */
function ensureInPlaceWalkClip(clip: THREE.AnimationClip): THREE.AnimationClip {
  let needsSanitize = false;
  for (let i = 0; i < clip.tracks.length; i++) {
    const tr = clip.tracks[i];
    const lower = tr.name.toLowerCase();
    if (!lower.endsWith('.position') || !/(hips|pelvis|root)/.test(lower)) continue;
    const vals = tr.values;
    if (vals.length < 6) continue;
    let minX = vals[0];
    let maxX = vals[0];
    let minZ = vals[2];
    let maxZ = vals[2];
    for (let k = 3; k < vals.length; k += 3) {
      if (vals[k] < minX) minX = vals[k];
      if (vals[k] > maxX) maxX = vals[k];
      if (vals[k + 2] < minZ) minZ = vals[k + 2];
      if (vals[k + 2] > maxZ) maxZ = vals[k + 2];
    }
    const spanXZ = Math.hypot(maxX - minX, maxZ - minZ);
    if (spanXZ > 0.14) {
      needsSanitize = true;
      break;
    }
  }

  if (!needsSanitize) return clip;

  const cloned = clip.clone();
  for (let i = 0; i < cloned.tracks.length; i++) {
    const tr = cloned.tracks[i];
    const lower = tr.name.toLowerCase();
    if (!lower.endsWith('.position') || !/(hips|pelvis|root)/.test(lower)) continue;
    const vals = tr.values;
    if (vals.length < 6) continue;
    const baseX = vals[0];
    const baseZ = vals[2];
    for (let k = 0; k < vals.length; k += 3) {
      vals[k] = baseX;
      vals[k + 2] = baseZ;
    }
  }
  return cloned;
}

function resolveDeliveryAnimationClips(
  rawClips: ReadonlyArray<THREE.AnimationClip>
): { walkClip: THREE.AnimationClip | null; idleClip: THREE.AnimationClip | null } {
  const valid = rawClips.filter((c) => c && c.duration > 0.01);
  if (valid.length === 0) {
    return { walkClip: null, idleClip: null };
  }
  if (valid.length === 1) {
    const only = ensureInPlaceWalkClip(valid[0]);
    return { walkClip: only, idleClip: valid[0] };
  }

  const walkRegex = /walk|caminh|andar|passo|stride|march|run|move|locomot/i;
  const idleRegex = /idle|look|olhar|olhando|around|redor|relax|wait|espera|stand|parad|breath|turn/i;

  let walkCandidate = valid.find((c) => walkRegex.test(c.name || '')) ?? null;
  let idleCandidate =
    valid.find((c) => c !== walkCandidate && idleRegex.test(c.name || '')) ?? null;

  if (walkCandidate && !idleCandidate) {
    idleCandidate = valid.find((c) => c !== walkCandidate) ?? walkCandidate;
  } else if (!walkCandidate && idleCandidate) {
    walkCandidate = valid.find((c) => c !== idleCandidate) ?? idleCandidate;
  } else if (!walkCandidate && !idleCandidate) {
    // Fallback seguro para nomes genéricos (ex.: Tripo3D "Animation_0" / "Animation_1"):
    // detecta o clipe com maior movimentação de pernas como caminhada e o outro como olhar ao redor.
    let bestWalkIdx = 0;
    let bestEnergy = -1;
    for (let i = 0; i < valid.length; i++) {
      const energy = scoreClipLegMotionEnergy(valid[i]);
      if (energy > bestEnergy) {
        bestEnergy = energy;
        bestWalkIdx = i;
      }
    }
    walkCandidate = valid[bestWalkIdx];
    idleCandidate = valid.find((_, idx) => idx !== bestWalkIdx) ?? valid[0];
  }

  return {
    walkClip: walkCandidate ? ensureInPlaceWalkClip(walkCandidate) : null,
    idleClip: idleCandidate,
  };
}

/**
 * Valida e adapta todas as trilhas do clipe para garantir que cada nodeName
 * encontre o nó/osso correspondente dentro da raiz clonada por SkeletonUtils.clone.
 */
function bindClipTracksToAnimRoot(
  clip: THREE.AnimationClip,
  animRoot: THREE.Object3D
): { clip: THREE.AnimationClip; matched: number; total: number } {
  const exactMap = new Map<string, THREE.Object3D>();
  const sanitizedMap = new Map<string, THREE.Object3D>();
  const keyMap = new Map<string, THREE.Object3D>();

  const indexNode = (obj: THREE.Object3D) => {
    if (!obj.name) return;
    if (!exactMap.has(obj.name)) exactMap.set(obj.name, obj);
    const san = THREE.PropertyBinding.sanitizeNodeName(obj.name);
    if (san && !sanitizedMap.has(san)) sanitizedMap.set(san, obj);
    const key = normalizeMixamoBoneKey(obj.name);
    if (key && !keyMap.has(key)) keyMap.set(key, obj);
  };

  animRoot.traverse((obj) => {
    indexNode(obj);
    const sk = obj as THREE.SkinnedMesh;
    if (sk.isSkinnedMesh && sk.skeleton) {
      for (const bone of sk.skeleton.bones) {
        if (bone) indexNode(bone);
      }
    }
  });

  let workingClip: THREE.AnimationClip | null = null;
  let matched = 0;
  const total = clip.tracks.length;

  for (let i = 0; i < total; i++) {
    const tr = clip.tracks[i];
    const parsed = THREE.PropertyBinding.parseTrackName(tr.name);
    const rawNodeName = parsed?.nodeName || '';

    if (THREE.PropertyBinding.findNode(animRoot, rawNodeName)) {
      matched += 1;
      continue;
    }

    // Tenta resolver sem prefixo de caminho (ex.: "Armature/mixamorigHips" ou "mixamorig:Hips")
    const tail = rawNodeName.split(/[/:]/).pop() || rawNodeName;
    const candidate =
      exactMap.get(tail) ??
      sanitizedMap.get(THREE.PropertyBinding.sanitizeNodeName(rawNodeName)) ??
      sanitizedMap.get(THREE.PropertyBinding.sanitizeNodeName(tail)) ??
      keyMap.get(normalizeMixamoBoneKey(rawNodeName)) ??
      keyMap.get(normalizeMixamoBoneKey(tail)) ??
      null;

    if (candidate && candidate.name) {
      if (!workingClip) workingClip = clip.clone();
      const propPart = parsed.objectName
        ? `.${parsed.objectName}${parsed.objectIndex ? `[${parsed.objectIndex}]` : ''}.${parsed.propertyName}${parsed.propertyIndex ? `[${parsed.propertyIndex}]` : ''}`
        : `.${parsed.propertyName}${parsed.propertyIndex ? `[${parsed.propertyIndex}]` : ''}`;
      workingClip.tracks[i].name = `${candidate.name}${propPart}`;
      matched += 1;
    }
  }

  return {
    clip: workingClip ?? clip,
    matched,
    total,
  };
}

function applyWorldDeltaToMixamoBone(
  bone: THREE.Object3D | null,
  pitchForwardRad: number,
  yawAroundUpRad: number
): void {
  if (!bone || !bone.parent) return;
  if (Math.abs(pitchForwardRad) < 1e-4 && Math.abs(yawAroundUpRad) < 1e-4) return;

  _pitchQuat.setFromAxisAngle(_actorRightAxis, -pitchForwardRad);
  _yawQuat.setFromAxisAngle(_actorUpAxis, yawAroundUpRad);
  _deltaWorldQuat.copy(_yawQuat).multiply(_pitchQuat);

  bone.parent.getWorldQuaternion(_parentWorldQuat);
  _parentWorldQuatInv.copy(_parentWorldQuat).invert();
  _localDeltaQuat
    .copy(_parentWorldQuatInv)
    .multiply(_deltaWorldQuat)
    .multiply(_parentWorldQuat);
  bone.quaternion.premultiply(_localDeltaQuat);
  bone.updateMatrixWorld(true);
}

function solveTwoBoneArmIkWorld(
  shoulderBone: THREE.Object3D | null,
  elbowBone: THREE.Object3D | null,
  handBone: THREE.Object3D | null,
  targetWorldPos: THREE.Vector3,
  poleDirWorld: THREE.Vector3,
  blend: number
): void {
  if (
    !shoulderBone ||
    !shoulderBone.parent ||
    !elbowBone ||
    !elbowBone.parent ||
    !handBone ||
    blend <= 1e-4
  ) {
    return;
  }

  shoulderBone.getWorldPosition(_ikShoulderPos);
  elbowBone.getWorldPosition(_ikElbowPos);
  handBone.getWorldPosition(_ikHandPos);

  const l1 = _ikShoulderPos.distanceTo(_ikElbowPos);
  const l2 = _ikElbowPos.distanceTo(_ikHandPos);
  if (l1 < 1e-4 || l2 < 1e-4) return;

  _ikToTarget.subVectors(targetWorldPos, _ikShoulderPos);
  const rawDist = _ikToTarget.length();
  if (rawDist < 1e-4) return;
  _ikDirToTarget.copy(_ikToTarget).divideScalar(rawDist);

  const minReach = Math.abs(l1 - l2) + 0.015;
  const maxReach = l1 + l2 - 0.005;
  const d = THREE.MathUtils.clamp(rawDist, minReach, maxReach);

  const cosAlpha = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  _ikBendDir
    .copy(poleDirWorld)
    .addScaledVector(_ikDirToTarget, -poleDirWorld.dot(_ikDirToTarget));
  if (_ikBendDir.lengthSq() < 1e-6) {
    _ikBendDir.set(0, -1, 0).addScaledVector(_ikDirToTarget, _ikDirToTarget.y);
    if (_ikBendDir.lengthSq() < 1e-6) {
      _ikBendDir.set(1, 0, 0).cross(_ikDirToTarget);
    }
  }
  _ikBendDir.normalize();

  _ikElbowTarget
    .copy(_ikShoulderPos)
    .addScaledVector(_ikDirToTarget, l1 * cosAlpha)
    .addScaledVector(_ikBendDir, l1 * sinAlpha);
  _ikHandTarget.copy(_ikShoulderPos).addScaledVector(_ikDirToTarget, d);

  _ikCurDir.subVectors(_ikElbowPos, _ikShoulderPos);
  _ikNextDir.subVectors(_ikElbowTarget, _ikShoulderPos);
  if (_ikCurDir.lengthSq() > 1e-8 && _ikNextDir.lengthSq() > 1e-8) {
    _ikCurDir.normalize();
    _ikNextDir.normalize();
    _ikStepQuat.setFromUnitVectors(_ikCurDir, _ikNextDir);
    if (blend < 0.999) {
      _ikIdentityQuat.identity();
      _ikStepQuat.slerp(_ikIdentityQuat, 1 - blend);
    }
    shoulderBone.parent.getWorldQuaternion(_parentWorldQuat);
    _parentWorldQuatInv.copy(_parentWorldQuat).invert();
    _localDeltaQuat.copy(_parentWorldQuatInv).multiply(_ikStepQuat).multiply(_parentWorldQuat);
    shoulderBone.quaternion.premultiply(_localDeltaQuat);
    shoulderBone.updateMatrixWorld(true);
  }

  elbowBone.getWorldPosition(_ikElbowPos);
  handBone.getWorldPosition(_ikHandPos);
  _ikCurDir.subVectors(_ikHandPos, _ikElbowPos);
  _ikNextDir.subVectors(_ikHandTarget, _ikElbowPos);
  if (_ikCurDir.lengthSq() > 1e-8 && _ikNextDir.lengthSq() > 1e-8) {
    _ikCurDir.normalize();
    _ikNextDir.normalize();
    _ikStepQuat.setFromUnitVectors(_ikCurDir, _ikNextDir);
    if (blend < 0.999) {
      _ikIdentityQuat.identity();
      _ikStepQuat.slerp(_ikIdentityQuat, 1 - blend);
    }
    elbowBone.parent.getWorldQuaternion(_parentWorldQuat);
    _parentWorldQuatInv.copy(_parentWorldQuat).invert();
    _localDeltaQuat.copy(_parentWorldQuatInv).multiply(_ikStepQuat).multiply(_parentWorldQuat);
    elbowBone.quaternion.premultiply(_localDeltaQuat);
    elbowBone.updateMatrixWorld(true);
  }
}

function disposeSubtreeResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (!m) continue;
        if (!m.userData?.__sharedGlbMaterial) {
          const std = m as THREE.MeshBasicMaterial;
          if (std.map && !std.map.userData?.__shared) {
            std.map.dispose();
          }
          m.dispose();
        }
      }
    }
  });
}

function forceSubtreeVisible(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const n = (obj.name || '').toLowerCase();
    if (n.includes('hitbox')) return;
    obj.visible = true;
  });
}

export function getDeliveryBoxRoleForItem(itemId: SupplyOrderItemId): DeliveryGlbRole {
  return itemId === 'resin_a' ? 'delivery_box_12kg' : 'delivery_box_5kg';
}

/**
 * Classifica se um pedido é pesado (usa carrinho de carga + caixas apoiadas via Box3)
 * ou leve (ex.: 1 caixa de 5 kg carregada diretamente pelo entregador, sem carrinho).
 */
export function isHeavyDeliveryOrder(
  items: ReadonlyArray<SupplyOrderItemId>,
  forceHeavy = false
): boolean {
  if (forceHeavy) return true;
  if (items.length >= 2) return true;
  if (items.length === 1 && items[0] === 'resin_a') return true;
  return false;
}

/**
 * Apoia qualquer objeto 3D exatamente sobre `targetSurfaceY` calculando THREE.Box3()
 * apenas sobre malhas visíveis, retornando o topo final (`max.y`) para empilhamento exato.
 */
export function groundObjectOnSurfaceViaBox3(
  obj: THREE.Object3D,
  targetSurfaceY: number
): number {
  obj.updateMatrixWorld(true);
  computeVisibleMeshesBox3(obj, _groundTmpBox);
  if (_groundTmpBox.isEmpty() || !Number.isFinite(_groundTmpBox.min.y)) {
    obj.position.y = targetSurfaceY;
    return targetSurfaceY;
  }
  const deltaY = targetSurfaceY - _groundTmpBox.min.y;
  obj.position.y += deltaY;
  obj.updateMatrixWorld(true);
  return _groundTmpBox.max.y + deltaY;
}

/**
 * Aplica (ou remove ao abrir/reciclar) o modelo .glb normalizado (`caixa_5kg` / `caixa_12KG`)
 * em uma caixa entregue na área escolhida, preservando 100% do fluxo de abertura e descarte.
 */
export function syncNormalizedGlbOnCardboardBox(
  box: CardboardBoxEntity,
  forceRestoreProcedural = false
): void {
  const existingVisual = box.root.getObjectByName(GLB_BOX_VISUAL_NAME);
  const shouldShowGlb =
    !forceRestoreProcedural &&
    (box.status === 'sealed_floor' ||
      box.status === 'sealed_carried' ||
      box.status === 'sealed_on_cart') &&
    box.openProgress01 <= 0.05;

  if (!shouldShowGlb) {
    if (existingVisual) {
      existingVisual.removeFromParent();
    }
    for (const child of box.root.children) {
      child.visible = true;
    }
    box.root.userData.__usingDeliveryBoxGlb = false;
    return;
  }

  const role = getDeliveryBoxRoleForItem(box.itemId);
  const cloned = cloneNormalizedDeliveryGlb(role);
  if (!cloned) {
    if (existingVisual) {
      existingVisual.removeFromParent();
    }
    for (const child of box.root.children) {
      child.visible = true;
    }
    box.root.userData.__usingDeliveryBoxGlb = false;
    return;
  }

  if (existingVisual) {
    existingVisual.removeFromParent();
  }

  for (const child of box.root.children) {
    child.visible = false;
  }

  cloned.group.name = GLB_BOX_VISUAL_NAME;
  cloned.group.position.set(0, 0, 0);
  forceSubtreeVisible(cloned.group);
  box.root.add(cloned.group);
  box.root.userData.__usingDeliveryBoxGlb = true;
}

// =========================================================================
// Cálculo dinâmico de 3 zonas livres de obstáculos + roteamento limpo
// =========================================================================

function isPointClearOfBoxes(
  x: number,
  z: number,
  pad: number,
  boxes: ReadonlyArray<THREE.Box3>,
  extraTarp?: { minX: number; maxX: number; minZ: number; maxZ: number } | null,
  trashPos?: { x: number; z: number } | null
): boolean {
  if (extraTarp) {
    if (
      x >= extraTarp.minX - pad &&
      x <= extraTarp.maxX + pad &&
      z >= extraTarp.minZ - pad &&
      z <= extraTarp.maxZ + pad
    ) {
      return false;
    }
  }
  if (trashPos && Math.hypot(x - trashPos.x, z - trashPos.z) < pad + 0.55) {
    return false;
  }
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.isEmpty()) continue;
    // Ignora teto ou objetos suspensos acima de 1.9 m
    if (b.min.y > 1.85) continue;
    if (x >= b.min.x - pad && x <= b.max.x + pad && z >= b.min.z - pad && z <= b.max.z + pad) {
      return false;
    }
  }
  return true;
}

function segmentIntersectsBox2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: THREE.Box3,
  pad: number
): boolean {
  if (box.isEmpty() || box.min.y > 1.85) return false;
  const minX = box.min.x - pad;
  const maxX = box.max.x + pad;
  const minZ = box.min.z - pad;
  const maxZ = box.max.z + pad;

  const dx = bx - ax;
  const dz = bz - az;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ax < minX || ax > maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ax) * inv;
    let t2 = (maxX - ax) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < minZ || az > maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - az) * inv;
    let t2 = (maxZ - az) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return tMax >= tMin;
}

function isSegmentClearOfObstacles(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  boxes: ReadonlyArray<THREE.Box3>,
  pad: number
): boolean {
  for (let i = 0; i < boxes.length; i++) {
    if (segmentIntersectsBox2D(ax, az, bx, bz, boxes[i], pad)) {
      return false;
    }
  }
  return true;
}

function clampToBounds(
  x: number,
  z: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  margin: number
): { x: number; z: number } {
  const safeMinX = Math.min(bounds.minX + margin, (bounds.minX + bounds.maxX) * 0.5);
  const safeMaxX = Math.max(bounds.maxX - margin, (bounds.minX + bounds.maxX) * 0.5);
  const safeMinZ = Math.min(bounds.minZ + margin, (bounds.minZ + bounds.maxZ) * 0.5);
  const safeMaxZ = Math.max(bounds.maxZ - margin, (bounds.minZ + bounds.maxZ) * 0.5);
  return {
    x: THREE.MathUtils.clamp(x, safeMinX, safeMaxX),
    z: THREE.MathUtils.clamp(z, safeMinZ, safeMaxZ),
  };
}

/**
 * Calcula dinamicamente as 3 zonas livres de obstáculos na sala ativa:
 *  1. Na Porta
 *  2. Perto da Bancada
 *  3. Canto de Estoque
 */
export function computeDeliveryDropZonesForRoom(
  ctx: RoomDropZoneLayoutContext
): DeliveryDropZoneSpec[] {
  const dirLen = Math.hypot(ctx.inwardDir.x, ctx.inwardDir.z) || 1;
  const fx = ctx.inwardDir.x / dirLen;
  const fz = ctx.inwardDir.z / dirLen;
  const rx = -fz;
  const rz = fx;
  const bounds = ctx.roomBounds;
  const roomCx = (bounds.minX + bounds.maxX) * 0.5;
  const roomCz = (bounds.minZ + bounds.maxZ) * 0.5;

  const pickBestCandidate = (
    candidates: Array<{ x: number; z: number }>,
    avoidPoints: Array<{ x: number; z: number; minDist: number }>,
    pad = 0.48
  ): { x: number; z: number } => {
    let best = clampToBounds(candidates[0].x, candidates[0].z, bounds, 0.65);
    let bestScore = -Infinity;

    for (let i = 0; i < candidates.length; i++) {
      const c = clampToBounds(candidates[i].x, candidates[i].z, bounds, 0.65);
      const clearStrict = isPointClearOfBoxes(
        c.x,
        c.z,
        pad,
        ctx.obstacleBoxes,
        ctx.tarpBounds,
        ctx.trashBinPos
      );
      const clearLoose = isPointClearOfBoxes(
        c.x,
        c.z,
        0.26,
        ctx.obstacleBoxes,
        ctx.tarpBounds,
        ctx.trashBinPos
      );
      let tooClosePenalty = 0;
      for (const ap of avoidPoints) {
        const d = Math.hypot(c.x - ap.x, c.z - ap.z);
        if (d < ap.minDist) {
          tooClosePenalty += (ap.minDist - d) * 6;
        }
      }
      const score = (clearStrict ? 100 : clearLoose ? 40 : -50) - tooClosePenalty - i * 1.2;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  };

  // 1. NA PORTA: área de recebimento logo dentro do vão da porta
  const doorPoint = pickBestCandidate(
    [
      { x: ctx.doorCenter.x + fx * 1.18, z: ctx.doorCenter.z + fz * 1.18 },
      { x: ctx.doorCenter.x + fx * 1.38 + rx * 0.35, z: ctx.doorCenter.z + fz * 1.38 + rz * 0.35 },
      { x: ctx.doorCenter.x + fx * 1.38 - rx * 0.35, z: ctx.doorCenter.z + fz * 1.38 - rz * 0.35 },
      { x: ctx.doorCenter.x + fx * 0.95, z: ctx.doorCenter.z + fz * 0.95 },
    ],
    [],
    0.34
  );

  // 2. PERTO DA BANCADA: lateral livre próxima à bancada (sem invadir lona, galões nem balança)
  const wbX = ctx.workstationPos.x;
  const wbZ = ctx.workstationPos.z;
  const tarp = ctx.tarpBounds;
  const wbCandidates: Array<{ x: number; z: number }> = tarp
    ? [
        { x: tarp.maxX + 0.72, z: (tarp.minZ + tarp.maxZ) * 0.5 },
        { x: tarp.minX - 0.72, z: (tarp.minZ + tarp.maxZ) * 0.5 },
        { x: wbX, z: tarp.maxZ + 0.78 },
        { x: wbX, z: tarp.minZ - 0.78 },
        { x: tarp.maxX + 0.65, z: tarp.maxZ + 0.55 },
        { x: tarp.minX - 0.65, z: tarp.maxZ + 0.55 },
        { x: roomCx, z: roomCz },
      ]
    : [
        { x: wbX + 1.55, z: wbZ + 0.35 },
        { x: wbX - 1.55, z: wbZ + 0.35 },
        { x: wbX, z: wbZ + 1.45 },
        { x: roomCx, z: roomCz },
      ];

  const workbenchPoint = pickBestCandidate(
    wbCandidates,
    [{ x: doorPoint.x, z: doorPoint.z, minDist: 1.35 }],
    0.44
  );

  // 3. CANTO DE ESTOQUE: canto lateral livre de armazenamento longe da bancada e da porta
  const storageCandidates: Array<{ x: number; z: number }> = [
    { x: bounds.maxX - 0.88, z: bounds.maxZ - 0.88 },
    { x: bounds.minX + 0.88, z: bounds.maxZ - 0.88 },
    { x: bounds.maxX - 0.88, z: bounds.minZ + 0.92 },
    { x: bounds.minX + 0.88, z: bounds.minZ + 0.92 },
    { x: bounds.maxX - 0.92, z: roomCz },
    { x: bounds.minX + 0.92, z: roomCz },
    { x: roomCx + rx * 1.45, z: roomCz + rz * 1.45 },
    { x: roomCx - rx * 1.45, z: roomCz - rz * 1.45 },
  ];

  const storagePoint = pickBestCandidate(
    storageCandidates,
    [
      { x: doorPoint.x, z: doorPoint.z, minDist: 1.55 },
      { x: workbenchPoint.x, z: workbenchPoint.z, minDist: 1.55 },
    ],
    0.44
  );

  return [
    {
      id: 'door',
      keyNumber: 1,
      label: 'Na Porta',
      shortLabel: '1 · Na Porta',
      centerWorld: doorPoint,
      size: { w: 1.18, d: 1.02 },
      inwardDir: { x: fx, z: fz },
    },
    {
      id: 'workbench',
      keyNumber: 2,
      label: 'Perto da Bancada',
      shortLabel: '2 · Perto da Bancada',
      centerWorld: workbenchPoint,
      size: { w: 1.18, d: 1.02 },
      inwardDir: { x: fx, z: fz },
    },
    {
      id: 'storage',
      keyNumber: 3,
      label: 'Canto de Estoque',
      shortLabel: '3 · Canto de Estoque',
      centerWorld: storagePoint,
      size: { w: 1.18, d: 1.02 },
      inwardDir: { x: fx, z: fz },
    },
  ];
}

function buildCleanDeliveryPath(
  start: { x: number; z: number },
  target: { x: number; z: number },
  obstacles: ReadonlyArray<THREE.Box3>,
  roomBounds: { minX: number; maxX: number; minZ: number; maxZ: number } | null | undefined,
  clearancePad: number
): Array<{ x: number; z: number }> {
  const directDist = Math.hypot(target.x - start.x, target.z - start.z);
  if (directDist <= 0.15) {
    return [{ x: target.x, z: target.z }];
  }
  if (isSegmentClearOfObstacles(start.x, start.z, target.x, target.z, obstacles, clearancePad)) {
    return [
      { x: start.x, z: start.z },
      { x: target.x, z: target.z },
    ];
  }

  const roomCx = roomBounds ? (roomBounds.minX + roomBounds.maxX) * 0.5 : (start.x + target.x) * 0.5;
  const roomCz = roomBounds ? (roomBounds.minZ + roomBounds.maxZ) * 0.5 : (start.z + target.z) * 0.5;

  const dx = target.x - start.x;
  const dz = target.z - start.z;
  const perpX = -dz / Math.max(0.001, directDist);
  const perpZ = dx / Math.max(0.001, directDist);
  const midX = (start.x + target.x) * 0.5;
  const midZ = (start.z + target.z) * 0.5;

  const candidateMids: Array<{ x: number; z: number }> = [
    { x: roomCx, z: roomCz },
    { x: start.x, z: target.z },
    { x: target.x, z: start.z },
    { x: midX + perpX * 1.1, z: midZ + perpZ * 1.1 },
    { x: midX - perpX * 1.1, z: midZ - perpZ * 1.1 },
    { x: midX + perpX * 1.75, z: midZ + perpZ * 1.75 },
    { x: midX - perpX * 1.75, z: midZ - perpZ * 1.75 },
  ];

  let bestMid: { x: number; z: number } | null = null;
  let bestLen = Infinity;

  for (let i = 0; i < candidateMids.length; i++) {
    const raw = candidateMids[i];
    const m = roomBounds ? clampToBounds(raw.x, raw.z, roomBounds, 0.52) : raw;
    if (
      isSegmentClearOfObstacles(start.x, start.z, m.x, m.z, obstacles, clearancePad) &&
      isSegmentClearOfObstacles(m.x, m.z, target.x, target.z, obstacles, clearancePad)
    ) {
      const len =
        Math.hypot(m.x - start.x, m.z - start.z) + Math.hypot(target.x - m.x, target.z - m.z);
      if (len < bestLen) {
        bestLen = len;
        bestMid = m;
      }
    }
  }

  if (bestMid) {
    return [
      { x: start.x, z: start.z },
      bestMid,
      { x: target.x, z: target.z },
    ];
  }

  // Fallback seguro passando pelo centro livre da sala
  const safeCenter = roomBounds
    ? clampToBounds(roomCx, roomCz, roomBounds, 0.55)
    : { x: roomCx, z: roomCz };
  return [
    { x: start.x, z: start.z },
    safeCenter,
    { x: target.x, z: target.z },
  ];
}

// =========================================================================
// Marcações Visuais 3D no Chão (Verde-Esmeralda / Dourado + Legenda Flutuante)
// =========================================================================

interface ZoneVisualNode {
  id: DeliveryDropZoneId;
  group: THREE.Group;
  fillMesh: THREE.Mesh;
  fillMat: THREE.MeshBasicMaterial;
  borderMat: THREE.MeshBasicMaterial;
  cornerMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelMat: THREE.SpriteMaterial;
  labelTexture: THREE.CanvasTexture;
  baseLabelY: number;
}

function createZoneArrowMarkerSprite(
  keyNum: 1 | 2 | 3
): { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width * 0.5;

    // Medallion superior com o número da zona (sem texto descritivo na cena 3D)
    const circleY = 66;
    const radius = 50;

    ctx.beginPath();
    ctx.arc(cx, circleY, radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 15, 28, 0.94)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#34d399';
    ctx.stroke();

    // Anel interno dourado sutil
    ctx.beginPath();
    ctx.arc(cx, circleY, radius - 4, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    // Número grande centralizado
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(keyNum), cx, circleY + 3);

    // Seta nítida apontando para baixo na direção exata da zona no chão
    ctx.beginPath();
    ctx.moveTo(cx - 16, 128);
    ctx.lineTo(cx + 16, 128);
    ctx.lineTo(cx + 16, 178);
    ctx.lineTo(cx + 46, 178);
    ctx.lineTo(cx, 240);
    ctx.lineTo(cx - 46, 178);
    ctx.lineTo(cx - 16, 178);
    ctx.closePath();

    ctx.fillStyle = '#34d399';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0a0f1c';
    ctx.stroke();

    // Realce central dourado dentro da seta para leitura imediata
    ctx.beginPath();
    ctx.moveTo(cx - 7, 136);
    ctx.lineTo(cx + 7, 136);
    ctx.lineTo(cx + 7, 186);
    ctx.lineTo(cx + 25, 186);
    ctx.lineTo(cx, 222);
    ctx.lineTo(cx - 25, 186);
    ctx.lineTo(cx - 7, 186);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.54, 0.72, 1);
  sprite.renderOrder = 12;
  return { sprite, mat, texture };
}

function buildZoneVisualNode(spec: DeliveryDropZoneSpec, floorBaseY: number): ZoneVisualNode {
  const group = new THREE.Group();
  group.name = `delivery_drop_zone_${spec.id}`;
  group.position.set(spec.centerWorld.x, floorBaseY, spec.centerWorld.z);

  const w = spec.size.w;
  const d = spec.size.d;

  const fillMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
  const fillMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fillMat);
  fillMesh.rotation.x = -Math.PI * 0.5;
  fillMesh.position.y = 0.011;
  fillMesh.renderOrder = 4;
  group.add(fillMesh);

  // Contorno nítido perimetral (4 faixas planas no piso)
  const borderMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  });
  const borderT = 0.042;
  const borderEdges: Array<{ bw: number; bd: number; x: number; z: number }> = [
    { bw: w, bd: borderT, x: 0, z: -d * 0.5 + borderT * 0.5 },
    { bw: w, bd: borderT, x: 0, z: d * 0.5 - borderT * 0.5 },
    { bw: borderT, bd: d - borderT * 2, x: -w * 0.5 + borderT * 0.5, z: 0 },
    { bw: borderT, bd: d - borderT * 2, x: w * 0.5 - borderT * 0.5, z: 0 },
  ];
  for (const edge of borderEdges) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(edge.bw, edge.bd), borderMat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(edge.x, 0.014, edge.z);
    m.renderOrder = 5;
    group.add(m);
  }

  // 4 cantoneiras douradas para leitura imediata de zona ativa
  const cornerMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    side: THREE.DoubleSide,
  });
  const cLen = 0.22;
  const cThick = 0.055;
  const signs: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  for (const [sx, sz] of signs) {
    const barX = new THREE.Mesh(new THREE.PlaneGeometry(cLen, cThick), cornerMat);
    barX.rotation.x = -Math.PI * 0.5;
    barX.position.set(sx * (w * 0.5 - cLen * 0.5), 0.017, sz * (d * 0.5 - cThick * 0.5));
    barX.renderOrder = 6;

    const barZ = new THREE.Mesh(new THREE.PlaneGeometry(cThick, cLen), cornerMat);
    barZ.rotation.x = -Math.PI * 0.5;
    barZ.position.set(sx * (w * 0.5 - cThick * 0.5), 0.017, sz * (d * 0.5 - cLen * 0.5));
    barZ.renderOrder = 6;
    group.add(barX, barZ);
  }

  // Malha de raycast dedicada (invisível, ligeiramente elevada para clique fácil)
  const hitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.14, d + 0.14),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
  );
  hitMesh.name = `delivery_drop_zone_hitbox_${spec.id}`;
  hitMesh.rotation.x = -Math.PI * 0.5;
  hitMesh.position.y = 0.025;
  hitMesh.userData.deliveryDropZoneId = spec.id;
  group.add(hitMesh);

  // Seta visual numerada elevada acima do carrinho e do entregador (sem oclusão)
  const { sprite: labelSprite, mat: labelMat, texture: labelTexture } =
    createZoneArrowMarkerSprite(spec.keyNumber);
  const baseLabelY = 2.18;
  labelSprite.position.set(0, baseLabelY, 0);
  labelSprite.userData.deliveryDropZoneId = spec.id;
  group.add(labelSprite);

  return {
    id: spec.id,
    group,
    fillMesh,
    fillMat,
    borderMat,
    cornerMat,
    hitMesh,
    labelSprite,
    labelMat,
    labelTexture,
    baseLabelY,
  };
}

// =========================================================================
// Fallbacks procedurais realistas (mesmas metas físicas dos .glb)
// =========================================================================

function buildProceduralDeliveryMan(): {
  group: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
} {
  const g = new THREE.Group();
  g.name = 'procedural_delivery_man_178';

  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.78 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.68 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.68 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });

  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.24), bootMat);
  bootL.position.set(-0.1, 0.07, 0.03);
  bootL.castShadow = true;

  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.24), bootMat);
  bootR.position.set(0.1, 0.07, 0.03);
  bootR.castShadow = true;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.74, 0.15), pantsMat);
  legL.position.set(-0.1, 0.51, 0);
  legL.castShadow = true;

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.74, 0.15), pantsMat);
  legR.position.set(0.1, 0.51, 0);
  legR.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.23), uniformMat);
  torso.position.set(0, 1.16, 0);
  torso.castShadow = true;

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.415, 0.44, 0.242), vestMat);
  vest.position.set(0, 1.17, 0);
  vest.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.422, 0.055, 0.248), stripeMat);
  stripe.position.set(0, 1.13, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), skinMat);
  head.position.set(0, 1.59, 0);
  head.castShadow = true;

  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.13, 0.08, 14), capMat);
  capCrown.position.set(0, 1.72, 0);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.02, 0.12), capMat);
  capBrim.position.set(0, 1.69, 0.12);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.26, 1.38, 0);
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.52, 10), uniformMat);
  leftArm.position.set(0, -0.25, 0);
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 1.38, 0);
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.52, 10), uniformMat);
  rightArm.position.set(0, -0.25, 0);
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);

  g.add(
    bootL,
    bootR,
    legL,
    legR,
    torso,
    vest,
    stripe,
    head,
    capCrown,
    capBrim,
    leftArmPivot,
    rightArmPivot
  );
  return { group: g, rightArmPivot, leftArmPivot };
}

function buildProceduralDeliveryCart(): { group: THREE.Group; deckTopY: number; loadCenterZ: number } {
  const g = new THREE.Group();
  g.name = 'procedural_delivery_cart_120';

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.42,
    metalness: 0.55,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.35,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });

  const wheelRadius = 0.075;
  const deckTopY = 0.165;

  const wheelCoords: Array<[number, number]> = [
    [-0.22, -0.26],
    [0.22, -0.26],
    [-0.22, 0.26],
    [0.22, 0.26],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.042, 14),
      wheelMat
    );
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(wx, wheelRadius, wz);
    wheel.castShadow = true;
    g.add(wheel);
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, 0.72), deckMat);
  deck.position.set(0, deckTopY - 0.018, 0.04);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.03, 10), steelMat);
  postL.position.set(-0.24, deckTopY + 0.515, -0.3);
  postL.castShadow = true;

  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.03, 10), steelMat);
  postR.position.set(0.24, deckTopY + 0.515, -0.3);
  postR.castShadow = true;

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 10), gripMat);
  handleBar.rotation.z = Math.PI * 0.5;
  handleBar.position.set(0, 1.19, -0.3);
  handleBar.castShadow = true;

  const midBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 10), steelMat);
  midBar.rotation.z = Math.PI * 0.5;
  midBar.position.set(0, 0.68, -0.3);

  g.add(postL, postR, handleBar, midBar);
  return { group: g, deckTopY, loadCenterZ: 0.06 };
}

function buildProceduralDeliveryBox(role: 'delivery_box_5kg' | 'delivery_box_12kg'): {
  group: THREE.Group;
  size: THREE.Vector3;
} {
  const spec = DELIVERY_GLB_TARGET_SPECS[role];
  const w = spec.maxWidthM;
  const h = spec.targetHeightM;
  const d = spec.maxDepthM;

  const g = new THREE.Group();
  g.name = `procedural_${role}`;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color: role === 'delivery_box_12kg' ? 0xc2915c : 0xd2a673,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  body.position.set(0, h * 0.5, 0);
  body.castShadow = true;
  body.receiveShadow = true;

  const tape = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.004, d + 0.004),
    new THREE.MeshStandardMaterial({ color: 0x8d5e34, roughness: 0.48 })
  );
  tape.position.set(0, h + 0.002, 0);

  const label = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.42, h * 0.24, 0.004),
    new THREE.MeshStandardMaterial({
      color: role === 'delivery_box_12kg' ? 0xf59e0b : 0x38bdf8,
      roughness: 0.5,
    })
  );
  label.position.set(0, h * 0.55, d * 0.5 + 0.002);

  g.add(body, tape, label);
  return { group: g, size: new THREE.Vector3(w, h, d) };
}

// =========================================================================
// Controlador Principal de Entrega na Porta + Zonas Demarcadas + Colisão
// =========================================================================

export function createDoorDeliveryActor3D(scene: THREE.Scene): DoorDeliveryActorController {
  const root = new THREE.Group();
  root.name = 'door_delivery_actor_root';
  root.visible = false;
  scene.add(root);

  const manContainer = new THREE.Group();
  manContainer.name = 'door_delivery_man_slot';
  root.add(manContainer);

  const cartContainer = new THREE.Group();
  cartContainer.name = 'door_delivery_cart_slot';
  cartContainer.visible = false;
  root.add(cartContainer);

  const leftGripAnchor = new THREE.Object3D();
  leftGripAnchor.name = 'cart_left_grip_anchor';
  leftGripAnchor.position.set(-0.21, 1.19, -0.3);
  cartContainer.add(leftGripAnchor);

  const rightGripAnchor = new THREE.Object3D();
  rightGripAnchor.name = 'cart_right_grip_anchor';
  rightGripAnchor.position.set(0.21, 1.19, -0.3);
  cartContainer.add(rightGripAnchor);

  const carriedBoxesContainer = new THREE.Group();
  carriedBoxesContainer.name = 'door_delivery_carried_boxes';
  root.add(carriedBoxesContainer);

  const dropZonesRoot = new THREE.Group();
  dropZonesRoot.name = 'delivery_drop_zones_root';
  dropZonesRoot.visible = false;
  scene.add(dropZonesRoot);

  let phase: DoorDeliveryPhase = 'idle';
  let phaseElapsed = 0;
  let pulseClock = 0;
  let openDelaySec = 0.6;
  let doorOpenTriggered = false;
  let isHeavy = false;
  let hasDepositedCurrentOrder = false;
  let activeFloorBaseY = 0;
  let activeItems: SupplyOrderItemId[] = [];
  let activeDropZones: DeliveryDropZoneSpec[] = [];
  let activeObstacles: THREE.Box3[] = [];
  let activeRoomBounds: { minX: number; maxX: number; minZ: number; maxZ: number } | null = null;
  let autoSelectZoneId: DeliveryDropZoneId | undefined;
  let hoveredZoneId: DeliveryDropZoneId | null = null;
  let selectedZoneSpec: DeliveryDropZoneSpec | null = null;

  let activeGetDoorOpen01: (() => number) | undefined;
  let activeOnOpenDoor: (() => void) | undefined;
  let activeOnWaitingSelection: (() => void) | undefined;
  let activeOnDeposit: ((zone: DeliveryDropZoneSpec) => void) | undefined;
  let activeOnCloseDoor: (() => void) | undefined;

  let zoneNodes: ZoneVisualNode[] = [];
  const hudListeners = new Set<(state: DeliveryZoneSelectionHudState) => void>();

  // Trajetória por waypoints (ida e volta)
  let activeWaypoints: Array<{ x: number; z: number }> = [];
  let outboundWaypoints: Array<{ x: number; z: number }> = [];
  let waypointSegIdx = 0;
  let waypointSegProgress = 0;
  let walkCyclePhase = 0;

  let procRightArm: THREE.Group | null = null;
  let procLeftArm: THREE.Group | null = null;
  let manMixer: THREE.AnimationMixer | null = null;
  let manMixerRoot: THREE.Object3D | null = null;
  let walkAction: THREE.AnimationAction | null = null;
  let idleAction: THREE.AnimationAction | null = null;
  let activeAnimMode: 'none' | 'walk' | 'idle' = 'none';
  let mixamoArmBones: MixamoDeliveryArmBones | null = null;
  let hasAnimatedGlbMan = false;
  let loadedManAssetInfo: {
    assetId: string;
    assetName: string;
    fileName: string;
    animationsCount: number;
    clipNames: string[];
    walkClipName: string | null;
    idleClipName: string | null;
    walkTracksBound: string;
    idleTracksBound: string;
    skinnedMeshCount: number;
  } | null = null;
  let smoothedMoveSpeedMps = 0;
  let cartArmBlend = 0;
  let handBoxArmBlend = 0;
  let hasPrevRootPos = false;
  const prevRootPosXZ = new THREE.Vector2();
  let cartDeckLocalY = 0.165;
  let cartLoadLocalZ = 0.06;
  let cartOffsetLocalZ = 0.64;

  // Vetores e Box3 pré-alocados (zero alocação por frame)
  const doorCenterVec = new THREE.Vector3(0, 0, 0);
  const exteriorPos = new THREE.Vector3(0, 0, -25);
  const doorWaitPos = new THREE.Vector3(0, 0, -24);
  const dirVec = new THREE.Vector3(0, 0, 1);
  const tmpBox = new THREE.Box3();
  const manColliderBox = new THREE.Box3();
  const cartColliderBox = new THREE.Box3();
  const cartWorldCenter = new THREE.Vector3();

  // Tempos e velocidades calibrados para movimentação natural e legível
  const DOOR_OPEN_FAILSAFE_SEC = 2.4;
  const ARRIVE_DOOR_DURATION_SEC = 1.9;
  const MOVE_TO_ZONE_SPEED_MPS = 1.25;
  const RETURN_TO_DOOR_SPEED_MPS = 1.4;
  const UNLOAD_DEPOSIT_AT_SEC = 0.4;
  const UNLOAD_DURATION_SEC = 1.05;
  const EXIT_DOOR_DURATION_SEC = 1.85;

  const getHudState = (): DeliveryZoneSelectionHudState => ({
    visible: phase === 'waiting_selection',
    phase,
    isHeavyOrder: isHeavy,
    boxCount: activeItems.length,
    hoveredZoneId,
    selectedZoneId: selectedZoneSpec?.id ?? null,
    zones: activeDropZones.map((z) => ({
      id: z.id,
      keyNumber: z.keyNumber,
      label: z.label,
    })),
  });

  const emitHudState = () => {
    const snap = getHudState();
    hudListeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        // ignore subscriber errors
      }
    });
  };

  const clearContainer = (container: THREE.Group) => {
    while (container.children.length > 0) {
      const child = container.children[0];
      container.remove(child);
      if (!child.name.startsWith('normalized_delivery_glb_')) {
        disposeSubtreeResources(child);
      }
    }
  };

  const clearDropZoneVisuals = () => {
    for (let i = 0; i < zoneNodes.length; i++) {
      const node = zoneNodes[i];
      node.group.removeFromParent();
      node.labelTexture.dispose();
      disposeSubtreeResources(node.group);
    }
    zoneNodes = [];
    dropZonesRoot.visible = false;
  };

  const buildDropZoneVisuals = (zones: ReadonlyArray<DeliveryDropZoneSpec>, floorBaseY: number) => {
    clearDropZoneVisuals();
    for (let i = 0; i < zones.length; i++) {
      const node = buildZoneVisualNode(zones[i], floorBaseY);
      dropZonesRoot.add(node.group);
      zoneNodes.push(node);
    }
    dropZonesRoot.visible = false;
  };

  const updateDropZoneVisualAppearance = () => {
    if (!dropZonesRoot.visible) return;
    const pulse01 = 0.5 + 0.5 * Math.sin(pulseClock * 3.6);

    for (let i = 0; i < zoneNodes.length; i++) {
      const node = zoneNodes[i];
      if (phase === 'waiting_selection') {
        node.group.visible = true;
        const isHovered = hoveredZoneId === node.id;
        node.fillMat.color.setHex(isHovered ? 0xfbbf24 : 0x10b981);
        node.fillMat.opacity = isHovered ? 0.36 : 0.16 + pulse01 * 0.12;
        node.borderMat.color.setHex(isHovered ? 0xfde047 : 0x34d399);
        node.borderMat.opacity = isHovered ? 1.0 : 0.72 + pulse01 * 0.25;
        node.cornerMat.color.setHex(isHovered ? 0xffffff : 0xfbbf24);
        node.cornerMat.opacity = isHovered ? 1.0 : 0.8 + pulse01 * 0.2;
        node.labelSprite.visible = true;
        node.labelSprite.position.y = node.baseLabelY + Math.sin(pulseClock * 3.0 + i * 0.9) * 0.055;
        const s = isHovered ? 1.14 : 1.0;
        node.labelSprite.scale.set(0.54 * s, 0.72 * s, 1);
        node.labelMat.color.setHex(isHovered ? 0xfef08a : 0xffffff);
      } else if (
        (phase === 'moving_to_zone' || phase === 'unloading') &&
        selectedZoneSpec &&
        node.id === selectedZoneSpec.id
      ) {
        // Oculta demais zonas e mantém destaque discreto apenas na zona escolhida
        node.group.visible = true;
        node.fillMat.color.setHex(0xfbbf24);
        node.fillMat.opacity = 0.14 + pulse01 * 0.06;
        node.borderMat.color.setHex(0xfbbf24);
        node.borderMat.opacity = 0.78;
        node.cornerMat.color.setHex(0x34d399);
        node.cornerMat.opacity = 0.85;
        node.labelSprite.visible = phase === 'moving_to_zone';
        node.labelSprite.position.y = node.baseLabelY + Math.sin(pulseClock * 3.0) * 0.04;
        node.labelSprite.scale.set(0.48, 0.64, 1);
        node.labelMat.color.setHex(0xfef08a);
      } else {
        node.group.visible = false;
      }
    }
  };

  const disposeManMixer = () => {
    if (manMixer) {
      manMixer.stopAllAction();
      if (manMixerRoot) {
        manMixer.uncacheRoot(manMixerRoot);
      }
      manMixer = null;
    }
    manMixerRoot = null;
    walkAction = null;
    idleAction = null;
    activeAnimMode = 'none';
    mixamoArmBones = null;
    hasAnimatedGlbMan = false;
    loadedManAssetInfo = null;
    smoothedMoveSpeedMps = 0;
    cartArmBlend = 0;
    handBoxArmBlend = 0;
    hasPrevRootPos = false;
  };

  const transitionDeliveryAnim = (targetMode: 'walk' | 'idle', immediate = false) => {
    if (!manMixer || !hasAnimatedGlbMan) return;
    if (activeAnimMode === targetMode && !immediate) return;

    const nextAction = targetMode === 'walk' ? (walkAction ?? idleAction) : (idleAction ?? walkAction);
    const prevAction =
      activeAnimMode === 'walk' ? walkAction : activeAnimMode === 'idle' ? idleAction : null;
    if (!nextAction) return;

    nextAction.enabled = true;
    nextAction.paused = false;
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);

    if (immediate || !prevAction || prevAction === nextAction) {
      if (walkAction && walkAction !== nextAction) walkAction.stop();
      if (idleAction && idleAction !== nextAction) idleAction.stop();
      nextAction.reset().setEffectiveWeight(1).play();
    } else {
      prevAction.enabled = true;
      nextAction.reset().setEffectiveWeight(1).play();
      prevAction.crossFadeTo(nextAction, 0.22, false);
    }

    activeAnimMode = targetMode;
  };

  const rebuildManAndCartVisuals = () => {
    disposeManMixer();
    clearContainer(manContainer);
    // Remove apenas modelos do carrinho preservando os alvos explícitos de empunhadura
    for (let i = cartContainer.children.length - 1; i >= 0; i--) {
      const child = cartContainer.children[i];
      if (child === leftGripAnchor || child === rightGripAnchor) continue;
      cartContainer.remove(child);
      if (!child.name.startsWith('normalized_delivery_glb_')) {
        disposeSubtreeResources(child);
      }
    }
    procRightArm = null;
    procLeftArm = null;

    const glbMan = cloneNormalizedDeliveryGlb('delivery_man');
    if (glbMan) {
      forceSubtreeVisible(glbMan.group);
      manContainer.add(glbMan.group);
      mixamoArmBones = findMixamoArmBones(glbMan.animRoot);

      const clipNames = glbMan.animations.map((c) => c.name || '(sem nome)');
      let walkClipName: string | null = null;
      let idleClipName: string | null = null;
      let walkTracksBound = '0/0';
      let idleTracksBound = '0/0';

      if (glbMan.animations.length > 0) {
        const { walkClip, idleClip } = resolveDeliveryAnimationClips(glbMan.animations);
        if (walkClip || idleClip) {
          // AnimationMixer instanciado DIRETAMENTE sobre a raiz retornada por SkeletonUtils.clone(gltf.scene)
          manMixerRoot = glbMan.animRoot;
          manMixer = new THREE.AnimationMixer(glbMan.animRoot);

          if (walkClip) {
            const boundWalk = bindClipTracksToAnimRoot(walkClip, glbMan.animRoot);
            walkClipName = boundWalk.clip.name || null;
            walkTracksBound = `${boundWalk.matched}/${boundWalk.total}`;
            walkAction = manMixer.clipAction(boundWalk.clip);
            walkAction.setLoop(THREE.LoopRepeat, Infinity);
          }
          if (idleClip) {
            if (idleClip === walkClip && walkAction) {
              idleAction = walkAction;
              idleClipName = walkClipName;
              idleTracksBound = walkTracksBound;
            } else {
              const boundIdle = bindClipTracksToAnimRoot(idleClip, glbMan.animRoot);
              idleClipName = boundIdle.clip.name || null;
              idleTracksBound = `${boundIdle.matched}/${boundIdle.total}`;
              idleAction = manMixer.clipAction(boundIdle.clip);
              idleAction.setLoop(THREE.LoopRepeat, Infinity);
            }
          }
          hasAnimatedGlbMan = true;

          // Ativa standing_relax imediatamente e atualiza o skeleton na pose inicial
          transitionDeliveryAnim('idle', true);
          manMixer.update(0.016);
          glbMan.animRoot.updateMatrixWorld(true);
          glbMan.animRoot.traverse((obj) => {
            const sm = obj as THREE.SkinnedMesh;
            if (sm.isSkinnedMesh && sm.skeleton) {
              sm.skeleton.update();
            }
          });
          glbMan.group.updateMatrixWorld(true);
          const posedBox = computeVisibleMeshesBox3(glbMan.group, tmpBox);
          if (!posedBox.isEmpty() && Number.isFinite(posedBox.min.y) && Math.abs(posedBox.min.y) < 0.35) {
            glbMan.group.position.y -= posedBox.min.y;
            glbMan.group.updateMatrixWorld(true);
          }
        }
      }

      loadedManAssetInfo = {
        assetId: glbMan.assetId,
        assetName: glbMan.assetName,
        fileName: glbMan.fileName,
        animationsCount: glbMan.animations.length,
        clipNames,
        walkClipName,
        idleClipName,
        walkTracksBound,
        idleTracksBound,
        skinnedMeshCount: glbMan.skinnedMeshCount,
      };
    } else {
      const proc = buildProceduralDeliveryMan();
      procRightArm = proc.rightArmPivot;
      procLeftArm = proc.leftArmPivot;
      manContainer.add(proc.group);
    }

    const glbCart = cloneNormalizedDeliveryGlb('delivery_cart');
    if (glbCart) {
      forceSubtreeVisible(glbCart.group);
      cartContainer.add(glbCart.group);
      const cartW = Math.max(0.32, glbCart.size.x);
      const cartH = Math.max(0.4, glbCart.size.y);
      const cartD = Math.max(0.3, glbCart.size.z);
      cartDeckLocalY = glbCart.box.min.y + THREE.MathUtils.clamp(cartH * 0.135, 0.11, 0.19);
      cartLoadLocalZ = cartD * 0.06;
      cartOffsetLocalZ = Math.max(0.56, Math.min(0.76, cartD * 0.5 + 0.32));

      const cartCenterX = (glbCart.box.min.x + glbCart.box.max.x) * 0.5;
      const gripHalfX = THREE.MathUtils.clamp(cartW * 0.36, 0.16, 0.25);
      const gripY = glbCart.box.max.y - Math.min(0.03, cartH * 0.025);
      const gripZ = glbCart.box.min.z + Math.min(0.04, cartD * 0.045);
      leftGripAnchor.position.set(cartCenterX - gripHalfX, gripY, gripZ);
      rightGripAnchor.position.set(cartCenterX + gripHalfX, gripY, gripZ);
    } else {
      const procCart = buildProceduralDeliveryCart();
      cartContainer.add(procCart.group);
      cartDeckLocalY = procCart.deckTopY;
      cartLoadLocalZ = procCart.loadCenterZ;
      cartOffsetLocalZ = 0.66;
      leftGripAnchor.position.set(-0.21, 1.19, -0.3);
      rightGripAnchor.position.set(0.21, 1.19, -0.3);
    }
    cartContainer.position.set(0, 0, cartOffsetLocalZ);
    cartContainer.rotation.set(0, 0, 0);
  };

  const rebuildCarriedBoxesVisuals = (items: ReadonlyArray<SupplyOrderItemId>, heavy: boolean) => {
    clearContainer(carriedBoxesContainer);
    carriedBoxesContainer.visible = true;

    const previewItems = items.slice(0, heavy ? 4 : 1);
    if (previewItems.length === 0) return;

    if (!heavy) {
      const role = getDeliveryBoxRoleForItem(previewItems[0]);
      const glbBox = cloneNormalizedDeliveryGlb(role);
      const boxGroup = glbBox
        ? glbBox.group
        : buildProceduralDeliveryBox(role as 'delivery_box_5kg' | 'delivery_box_12kg').group;

      forceSubtreeVisible(boxGroup);
      boxGroup.updateMatrixWorld(true);
      computeVisibleMeshesBox3(boxGroup, tmpBox);
      const minY = tmpBox.isEmpty() ? 0 : tmpBox.min.y;
      boxGroup.position.set(0, 0.98 - minY, 0.36);
      carriedBoxesContainer.add(boxGroup);
      return;
    }

    let currentStackTopY = cartDeckLocalY;
    for (let i = 0; i < previewItems.length; i++) {
      const role = getDeliveryBoxRoleForItem(previewItems[i]);
      const glbBox = cloneNormalizedDeliveryGlb(role);
      let boxGroup: THREE.Group;
      let boxH = DELIVERY_GLB_TARGET_SPECS[role].targetHeightM;
      let boxMinY = 0;

      if (glbBox) {
        boxGroup = glbBox.group;
        boxH = Math.max(0.15, glbBox.size.y);
        boxMinY = glbBox.box.min.y;
      } else {
        const proc = buildProceduralDeliveryBox(role as 'delivery_box_5kg' | 'delivery_box_12kg');
        boxGroup = proc.group;
        boxH = proc.size.y;
        boxMinY = 0;
      }

      forceSubtreeVisible(boxGroup);
      const colOffset = previewItems.length >= 4 && i === 3 ? 0.16 : 0;
      const zJitter = i === 0 ? 0 : i % 2 === 1 ? -0.02 : 0.02;
      const baseY = i === 3 ? cartDeckLocalY : currentStackTopY;
      boxGroup.position.set(
        colOffset,
        baseY - boxMinY + 0.002,
        cartOffsetLocalZ + cartLoadLocalZ + zJitter
      );
      carriedBoxesContainer.add(boxGroup);
      if (i < 3) {
        currentStackTopY = baseY + boxH + 0.002;
      }
    }
  };

  rebuildManAndCartVisuals();

  const applyStandingPose = (
    dt: number,
    walkingPhase: number,
    isMoving: boolean,
    carryingHandBox: boolean,
    pushingCart: boolean,
    movingBackward = false
  ) => {
    // Atualiza velocidade horizontal real para sincronizar timeScale da caminhada sem deslizar no piso
    const instantSpeed =
      hasPrevRootPos && dt > 1e-4
        ? Math.hypot(root.position.x - prevRootPosXZ.x, root.position.z - prevRootPosXZ.y) / dt
        : 0;
    prevRootPosXZ.set(root.position.x, root.position.z);
    hasPrevRootPos = true;
    smoothedMoveSpeedMps = THREE.MathUtils.damp(
      smoothedMoveSpeedMps,
      isMoving ? Math.max(0.35, instantSpeed) : 0,
      10,
      Math.max(dt, 0.001)
    );

    if (hasAnimatedGlbMan && manMixer) {
      manContainer.position.y = 0;

      if (isMoving) {
        transitionDeliveryAnim('walk', activeAnimMode === 'none');
        if (walkAction) {
          const baseWalkSpeedMps = 1.22;
          const speedScale = THREE.MathUtils.clamp(
            smoothedMoveSpeedMps / baseWalkSpeedMps,
            0.65,
            1.45
          );
          walkAction.timeScale = movingBackward ? -speedScale * 0.85 : speedScale;
        }
      } else {
        transitionDeliveryAnim('idle', activeAnimMode === 'none');
        if (idleAction) {
          idleAction.timeScale = 1.0;
        }
      }

      manMixer.update(Math.max(0, dt));

      // Travamento firme das mãos no carrinho (andando ou parado, com ou sem caixas) via 2-bone IK
      // e pose suave para caixa leve carregada à frente do corpo.
      const targetCartWeight = pushingCart ? 1 : 0;
      const targetHandBoxWeight =
        carryingHandBox && !pushingCart && !hasDepositedCurrentOrder
          ? isMoving
            ? 1
            : 0.65
          : 0;
      cartArmBlend = pushingCart
        ? dt <= 1e-4
          ? 1
          : THREE.MathUtils.damp(cartArmBlend, targetCartWeight, 14, dt)
        : THREE.MathUtils.damp(cartArmBlend, targetCartWeight, 9, Math.max(dt, 0.001));
      handBoxArmBlend = THREE.MathUtils.damp(
        handBoxArmBlend,
        targetHandBoxWeight,
        9,
        Math.max(dt, 0.001)
      );

      if (mixamoArmBones && (cartArmBlend > 0.005 || handBoxArmBlend > 0.005)) {
        root.updateMatrixWorld(true);
        root.getWorldQuaternion(_actorWorldQuat);
        _actorRightAxis.set(1, 0, 0).applyQuaternion(_actorWorldQuat).normalize();
        _actorUpAxis.set(0, 1, 0).applyQuaternion(_actorWorldQuat).normalize();

        const canUseCartIk =
          cartArmBlend > 0.005 &&
          Boolean(
            mixamoArmBones.leftArm &&
              mixamoArmBones.leftForeArm &&
              mixamoArmBones.leftHand &&
              mixamoArmBones.rightArm &&
              mixamoArmBones.rightForeArm &&
              mixamoArmBones.rightHand
          );

        if (canUseCartIk) {
          mixamoArmBones.leftArm!.getWorldPosition(_ikLeftShoulderLocal);
          mixamoArmBones.rightArm!.getWorldPosition(_ikRightShoulderLocal);
          root.worldToLocal(_ikLeftShoulderLocal);
          root.worldToLocal(_ikRightShoulderLocal);

          leftGripAnchor.getWorldPosition(_ikLeftWorldTarget);
          rightGripAnchor.getWorldPosition(_ikRightWorldTarget);
          root.worldToLocal(_ikLeftAnchorLocal.copy(_ikLeftWorldTarget));
          root.worldToLocal(_ikRightAnchorLocal.copy(_ikRightWorldTarget));

          const sameSide =
            _ikLeftShoulderLocal.x >= _ikRightShoulderLocal.x ===
            _ikLeftAnchorLocal.x >= _ikRightAnchorLocal.x;
          const leftTargetWorld = sameSide ? _ikLeftWorldTarget : _ikRightWorldTarget;
          const rightTargetWorld = sameSide ? _ikRightWorldTarget : _ikLeftWorldTarget;

          const leftOutSign = _ikLeftShoulderLocal.x >= _ikRightShoulderLocal.x ? 1 : -1;
          _ikPoleWorld
            .copy(_actorRightAxis)
            .multiplyScalar(leftOutSign * 0.45)
            .addScaledVector(_actorUpAxis, -0.89)
            .normalize();
          solveTwoBoneArmIkWorld(
            mixamoArmBones.leftArm,
            mixamoArmBones.leftForeArm,
            mixamoArmBones.leftHand,
            leftTargetWorld,
            _ikPoleWorld,
            cartArmBlend
          );

          _ikPoleWorld
            .copy(_actorRightAxis)
            .multiplyScalar(-leftOutSign * 0.45)
            .addScaledVector(_actorUpAxis, -0.89)
            .normalize();
          solveTwoBoneArmIkWorld(
            mixamoArmBones.rightArm,
            mixamoArmBones.rightForeArm,
            mixamoArmBones.rightHand,
            rightTargetWorld,
            _ikPoleWorld,
            cartArmBlend
          );
        } else if (cartArmBlend > 0.005 || handBoxArmBlend > 0.005) {
          const fallbackCartWeight = canUseCartIk ? 0 : cartArmBlend;
          const upperPitchRad = fallbackCartWeight * 0.62 + handBoxArmBlend * 0.72;
          const upperInwardRad = fallbackCartWeight * 0.08 + handBoxArmBlend * 0.22;
          const forePitchRad = fallbackCartWeight * 0.36 + handBoxArmBlend * 0.66;
          const foreInwardRad = fallbackCartWeight * 0.06 + handBoxArmBlend * 0.16;

          applyWorldDeltaToMixamoBone(mixamoArmBones.leftArm, upperPitchRad, -upperInwardRad);
          applyWorldDeltaToMixamoBone(mixamoArmBones.leftForeArm, forePitchRad, -foreInwardRad);
          applyWorldDeltaToMixamoBone(mixamoArmBones.rightArm, upperPitchRad, upperInwardRad);
          applyWorldDeltaToMixamoBone(mixamoArmBones.rightForeArm, forePitchRad, foreInwardRad);
        }
      }
      return;
    }

    // Fallback procedural (usado apenas se nenhum GLB `entregador` estiver carregado)
    manContainer.position.y = isMoving ? Math.abs(Math.sin(walkingPhase)) * 0.022 : 0;
    if (procLeftArm && procRightArm) {
      if (carryingHandBox) {
        procLeftArm.rotation.x = -1.05;
        procRightArm.rotation.x = -1.05;
        procLeftArm.rotation.z = 0.18;
        procRightArm.rotation.z = -0.18;
      } else if (pushingCart) {
        // Mira diretamente os alvos da barra do carrinho (no repouso em y = 1.19, z = 0.36 relativo ao entregador)
        root.updateMatrixWorld(true);
        leftGripAnchor.getWorldPosition(_ikLeftWorldTarget);
        rightGripAnchor.getWorldPosition(_ikRightWorldTarget);
        root.worldToLocal(_ikLeftAnchorLocal.copy(_ikLeftWorldTarget));
        root.worldToLocal(_ikRightAnchorLocal.copy(_ikRightWorldTarget));

        const aimProcArmToBar = (pivot: THREE.Group, targetLocal: THREE.Vector3) => {
          const dx = targetLocal.x - pivot.position.x;
          const dy = targetLocal.y - pivot.position.y;
          const dz = Math.max(0.08, targetLocal.z - pivot.position.z);
          pivot.rotation.x = -Math.atan2(dz, Math.max(0.04, -dy));
          pivot.rotation.z = Math.atan2(dx, Math.hypot(dy, dz));
        };
        aimProcArmToBar(procLeftArm, _ikLeftAnchorLocal);
        aimProcArmToBar(procRightArm, _ikRightAnchorLocal);
      } else if (isMoving) {
        procLeftArm.rotation.x = Math.sin(walkingPhase) * 0.35;
        procRightArm.rotation.x = -Math.sin(walkingPhase) * 0.35;
        procLeftArm.rotation.z = 0;
        procRightArm.rotation.z = 0;
      } else {
        procLeftArm.rotation.x = 0;
        procRightArm.rotation.x = 0;
        procLeftArm.rotation.z = 0;
        procRightArm.rotation.z = 0;
      }
    }
  };

  const showActiveHierarchy = () => {
    root.visible = true;
    manContainer.visible = true;
    forceSubtreeVisible(manContainer);
    cartContainer.visible = isHeavy;
    if (isHeavy) {
      forceSubtreeVisible(cartContainer);
    }
    if (!hasDepositedCurrentOrder) {
      carriedBoxesContainer.visible = true;
      forceSubtreeVisible(carriedBoxesContainer);
    }
  };

  const smoothRotateYawToward = (targetYaw: number, dt: number, speed = 8.5) => {
    const curr = root.rotation.y;
    const deltaYaw = Math.atan2(Math.sin(targetYaw - curr), Math.cos(targetYaw - curr));
    const blend = 1 - Math.exp(-speed * dt);
    root.rotation.y = curr + deltaYaw * blend;
  };

  const advanceAlongWaypoints = (
    waypoints: ReadonlyArray<{ x: number; z: number }>,
    speedMps: number,
    dt: number
  ): boolean => {
    if (waypoints.length <= 1) {
      if (waypoints.length === 1) {
        root.position.set(waypoints[0].x, activeFloorBaseY, waypoints[0].z);
      }
      return true;
    }

    let remainingStep = speedMps * dt;
    while (remainingStep > 1e-5 && waypointSegIdx < waypoints.length - 1) {
      const a = waypoints[waypointSegIdx];
      const b = waypoints[waypointSegIdx + 1];
      const segDx = b.x - a.x;
      const segDz = b.z - a.z;
      const segLen = Math.hypot(segDx, segDz);

      if (segLen < 1e-4) {
        waypointSegIdx += 1;
        waypointSegProgress = 0;
        continue;
      }

      const distLeftOnSeg = (1 - waypointSegProgress) * segLen;
      if (remainingStep >= distLeftOnSeg) {
        remainingStep -= distLeftOnSeg;
        root.position.set(b.x, activeFloorBaseY, b.z);
        smoothRotateYawToward(Math.atan2(segDx, segDz), dt, 9.0);
        waypointSegIdx += 1;
        waypointSegProgress = 0;
      } else {
        waypointSegProgress += remainingStep / segLen;
        remainingStep = 0;
        const nx = a.x + segDx * waypointSegProgress;
        const nz = a.z + segDz * waypointSegProgress;
        root.position.set(nx, activeFloorBaseY, nz);
        smoothRotateYawToward(Math.atan2(segDx, segDz), dt, 9.0);
      }
    }

    return waypointSegIdx >= waypoints.length - 1;
  };

  const resetToIdleHidden = (parkPos?: { x: number; y: number; z: number }) => {
    const wasWaiting = phase === 'waiting_selection' || phase !== 'idle';
    phase = 'idle';
    phaseElapsed = 0;
    doorOpenTriggered = false;
    hasDepositedCurrentOrder = false;
    activeItems = [];
    activeDropZones = [];
    activeObstacles = [];
    activeRoomBounds = null;
    autoSelectZoneId = undefined;
    hoveredZoneId = null;
    selectedZoneSpec = null;
    activeWaypoints = [];
    outboundWaypoints = [];
    waypointSegIdx = 0;
    waypointSegProgress = 0;
    activeGetDoorOpen01 = undefined;
    activeOnOpenDoor = undefined;
    activeOnWaitingSelection = undefined;
    activeOnDeposit = undefined;
    activeOnCloseDoor = undefined;
    isHeavy = false;
    clearContainer(carriedBoxesContainer);
    carriedBoxesContainer.position.set(0, 0, 0);
    carriedBoxesContainer.rotation.set(0, 0, 0);
    clearDropZoneVisuals();
    cartContainer.visible = false;
    cartContainer.position.set(0, 0, cartOffsetLocalZ);
    cartContainer.rotation.set(0, 0, 0);
    manContainer.position.set(0, 0, 0);
    root.visible = false;
    smoothedMoveSpeedMps = 0;
    cartArmBlend = 0;
    handBoxArmBlend = 0;
    hasPrevRootPos = false;
    manMixer?.stopAllAction();
    activeAnimMode = 'none';
    if (parkPos) {
      exteriorPos.set(parkPos.x, parkPos.y, parkPos.z);
      root.position.copy(exteriorPos);
    } else {
      root.position.copy(exteriorPos);
    }
    if (wasWaiting) {
      emitHudState();
    }
  };

  const selectDropZone = (zoneId: DeliveryDropZoneId): DeliveryDropZoneSpec | null => {
    if (phase !== 'waiting_selection') return null;
    const chosen = activeDropZones.find((z) => z.id === zoneId) ?? activeDropZones[0];
    if (!chosen) return null;

    selectedZoneSpec = chosen;
    hoveredZoneId = null;

    // Calcula ponto de parada do entregador ligeiramente recuado para que o carrinho/caixas fiquem dentro da zona
    const stopBackoff = isHeavy ? cartOffsetLocalZ * 0.72 : 0.34;
    const toZoneDx = chosen.centerWorld.x - root.position.x;
    const toZoneDz = chosen.centerWorld.z - root.position.z;
    const toZoneLen = Math.hypot(toZoneDx, toZoneDz);

    let stopX = chosen.centerWorld.x;
    let stopZ = chosen.centerWorld.z;
    if (toZoneLen > 0.28) {
      const ux = toZoneDx / toZoneLen;
      const uz = toZoneDz / toZoneLen;
      stopX = chosen.centerWorld.x - ux * Math.min(stopBackoff, toZoneLen * 0.5);
      stopZ = chosen.centerWorld.z - uz * Math.min(stopBackoff, toZoneLen * 0.5);
    } else {
      stopX = chosen.centerWorld.x - dirVec.x * (stopBackoff * 0.65);
      stopZ = chosen.centerWorld.z - dirVec.z * (stopBackoff * 0.65);
    }
    if (activeRoomBounds) {
      const clampedStop = clampToBounds(stopX, stopZ, activeRoomBounds, 0.45);
      stopX = clampedStop.x;
      stopZ = clampedStop.z;
    }

    const startPt = { x: root.position.x, z: root.position.z };
    const targetPt = { x: stopX, z: stopZ };

    if (chosen.id === 'door' && Math.hypot(targetPt.x - startPt.x, targetPt.z - startPt.z) < 0.55) {
      outboundWaypoints = [startPt, targetPt];
    } else {
      outboundWaypoints = buildCleanDeliveryPath(
        startPt,
        targetPt,
        activeObstacles,
        activeRoomBounds,
        isHeavy ? 0.46 : 0.34
      );
    }

    activeWaypoints = outboundWaypoints;
    waypointSegIdx = 0;
    waypointSegProgress = 0;
    phase = 'moving_to_zone';
    phaseElapsed = 0;
    updateDropZoneVisualAppearance();
    emitHudState();
    return chosen;
  };

  const startOrderDelivery = (params: DoorDeliveryStartParams) => {
    // Se já havia pedido pendente de descarga, deposita imediatamente na zona de porta antes do novo
    if (!hasDepositedCurrentOrder && activeOnDeposit) {
      const prevDeposit = activeOnDeposit;
      const fallbackZone = selectedZoneSpec ?? activeDropZones[0];
      hasDepositedCurrentOrder = true;
      activeOnDeposit = undefined;
      if (fallbackZone) {
        prevDeposit(fallbackZone);
      }
    }

    const dirLen = Math.hypot(params.inwardDir.x, params.inwardDir.z);
    const ix = dirLen > 1e-4 ? params.inwardDir.x / dirLen : 0;
    const iz = dirLen > 1e-4 ? params.inwardDir.z / dirLen : 1;
    dirVec.set(ix, 0, iz);

    activeFloorBaseY = params.floorBaseY;
    activeItems = [...params.items];
    activeDropZones = [...params.dropZones];
    activeObstacles = params.obstacleBoxes.map((b) => b.clone());
    activeRoomBounds = params.roomBounds ? { ...params.roomBounds } : null;
    autoSelectZoneId = params.autoSelectZoneId;
    hoveredZoneId = null;
    selectedZoneSpec = null;
    isHeavy = isHeavyDeliveryOrder(activeItems, Boolean(params.forceHeavy));
    hasDepositedCurrentOrder = false;
    openDelaySec = Math.max(0, params.openDelaySec ?? 0.6);
    doorOpenTriggered = false;
    activeGetDoorOpen01 = params.getDoorOpen01;
    activeOnOpenDoor = params.onOpenDoor;
    activeOnWaitingSelection = params.onWaitingSelection;
    activeOnDeposit = params.onDepositBoxes;
    activeOnCloseDoor = params.onCloseDoor;

    doorCenterVec.set(params.doorCenterWorldPos.x, activeFloorBaseY, params.doorCenterWorldPos.z);

    // Eixo centralizado EXATAMENTE no vão da porta de correr:
    // - `exteriorPos`: atrás da porta fechada
    // - `doorWaitPos`: parado logo na entrada da sala aguardando indicação do Paulão
    const outsideBackDist = isHeavy ? cartOffsetLocalZ + 1.05 : 1.2;
    const insideWaitDist = isHeavy ? 0.56 : 0.78;

    exteriorPos.set(
      doorCenterVec.x - ix * outsideBackDist,
      activeFloorBaseY,
      doorCenterVec.z - iz * outsideBackDist
    );
    doorWaitPos.set(
      doorCenterVec.x + ix * insideWaitDist,
      activeFloorBaseY,
      doorCenterVec.z + iz * insideWaitDist
    );

    cartContainer.visible = isHeavy;
    cartContainer.position.set(0, 0, cartOffsetLocalZ);
    cartContainer.rotation.set(0, 0, 0);
    manContainer.position.set(0, 0, 0);
    carriedBoxesContainer.position.set(0, 0, 0);
    carriedBoxesContainer.rotation.set(0, 0, 0);
    rebuildCarriedBoxesVisuals(activeItems, isHeavy);
    buildDropZoneVisuals(activeDropZones, activeFloorBaseY);

    root.position.copy(exteriorPos);
    root.rotation.set(0, Math.atan2(ix, iz), 0);
    root.visible = false;

    phase = 'opening_door';
    phaseElapsed = 0;
    walkCyclePhase = 0;
    smoothedMoveSpeedMps = 0;
    cartArmBlend = isHeavy ? 1 : 0;
    handBoxArmBlend = 0;
    prevRootPosXZ.set(exteriorPos.x, exteriorPos.z);
    hasPrevRootPos = true;
    manMixer?.stopAllAction();
    activeAnimMode = 'none';
    console.info('[DoorDeliveryActor] Entrega iniciada:', {
      asset: loadedManAssetInfo ?? 'procedural_fallback',
      usingAnimatedGlb: hasAnimatedGlbMan,
      isHeavyOrder: isHeavy,
      itemCount: activeItems.length,
    });
    applyStandingPose(0, 0, false, !isHeavy, isHeavy);
    emitHudState();
  };

  const raycastDropZone = (raycaster: THREE.Raycaster): DeliveryDropZoneId | null => {
    if (phase !== 'waiting_selection' || !dropZonesRoot.visible || zoneNodes.length === 0) {
      return null;
    }
    const targets: THREE.Object3D[] = [];
    for (let i = 0; i < zoneNodes.length; i++) {
      if (zoneNodes[i].group.visible) {
        targets.push(zoneNodes[i].hitMesh, zoneNodes[i].labelSprite);
      }
    }
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;
    const zoneId = hits[0].object.userData?.deliveryDropZoneId as DeliveryDropZoneId | undefined;
    return zoneId ?? null;
  };

  const setHoveredDropZone = (zoneId: DeliveryDropZoneId | null) => {
    const next = phase === 'waiting_selection' ? zoneId : null;
    if (next === hoveredZoneId) return;
    hoveredZoneId = next;
    updateDropZoneVisualAppearance();
    emitHudState();
  };

  /**
   * Exporta até 2 caixas de colisão sólidas (entregador + carrinho quando pesado)
   * exclusivamente enquanto visíveis na sala; ao sair atrás da porta, não bloqueia nada.
   */
  const fillSolidColliderBoxes = (outBoxes: THREE.Box3[]) => {
    if (!root.visible || phase === 'idle') return;
    // Enquanto ainda atrás da porta fechada, não colide dentro da sala
    if (phase === 'opening_door' && !doorOpenTriggered) return;

    const px = root.position.x;
    const py = root.position.y;
    const pz = root.position.z;
    const manHalf = 0.28;
    manColliderBox.min.set(px - manHalf, py, pz - manHalf);
    manColliderBox.max.set(px + manHalf, py + 1.78, pz + manHalf);
    outBoxes.push(manColliderBox);

    if (isHeavy && cartContainer.visible) {
      const yaw = root.rotation.y;
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      cartWorldCenter.set(
        px + fwdX * (cartOffsetLocalZ + 0.04),
        py,
        pz + fwdZ * (cartOffsetLocalZ + 0.04)
      );
      const absC = Math.abs(Math.cos(yaw));
      const absS = Math.abs(Math.sin(yaw));
      const halfW = 0.29 * absC + 0.37 * absS;
      const halfD = 0.29 * absS + 0.37 * absC;
      cartColliderBox.min.set(
        cartWorldCenter.x - halfW,
        py,
        cartWorldCenter.z - halfD
      );
      cartColliderBox.max.set(
        cartWorldCenter.x + halfW,
        py + 1.22,
        cartWorldCenter.z + halfD
      );
      outBoxes.push(cartColliderBox);
    }
  };

  /**
   * Caso o Paulão esteja bem no vão da porta ou diretamente na frente do entregador/carrinho
   * durante a entrada/deslocamento, calcula um empurrão suave para fora da trajetória.
   */
  const computePaulaoPathNudge = (
    paulaoPos: THREE.Vector3,
    outNudgeXZ: THREE.Vector2
  ): boolean => {
    outNudgeXZ.set(0, 0);
    if (phase === 'idle') return false;

    const px = paulaoPos.x;
    const pz = paulaoPos.z;
    let nudged = false;

    // 1. Corredor da soleira da porta durante abertura/entrada/saída
    if (phase === 'opening_door' || phase === 'arriving_door' || phase === 'exiting_door') {
      const rx = -dirVec.z;
      const rz = dirVec.x;
      const relX = px - doorCenterVec.x;
      const relZ = pz - doorCenterVec.z;
      const along = relX * dirVec.x + relZ * dirVec.z;
      const lateral = relX * rx + relZ * rz;
      const corridorDepth = isHeavy ? 1.55 : 1.25;
      const corridorHalfW = 0.72;

      if (along > -0.35 && along < corridorDepth && Math.abs(lateral) < corridorHalfW) {
        const sideSign = lateral >= 0 ? 1 : -1;
        const pushLateral = (corridorHalfW - Math.abs(lateral)) * 0.45 + 0.05;
        outNudgeXZ.x += rx * sideSign * pushLateral + dirVec.x * 0.03;
        outNudgeXZ.y += rz * sideSign * pushLateral + dirVec.z * 0.03;
        nudged = true;
      }
    }

    // 2. Separação suave contra o corpo do entregador e do carrinho em movimento
    if (root.visible) {
      const checkCircle = (cx: number, cz: number, minDist: number) => {
        const dx = px - cx;
        const dz = pz - cz;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          if (dist > 1e-4) {
            const push = (minDist - dist) * 0.55;
            outNudgeXZ.x += (dx / dist) * push;
            outNudgeXZ.y += (dz / dist) * push;
          } else {
            outNudgeXZ.x += -dirVec.z * 0.08;
            outNudgeXZ.y += dirVec.x * 0.08;
          }
          nudged = true;
        }
      };

      checkCircle(root.position.x, root.position.z, 0.64);
      if (isHeavy && cartContainer.visible) {
        const yaw = root.rotation.y;
        const cx = root.position.x + Math.sin(yaw) * (cartOffsetLocalZ + 0.04);
        const cz = root.position.z + Math.cos(yaw) * (cartOffsetLocalZ + 0.04);
        checkCircle(cx, cz, 0.72);
      }
    }

    if (nudged) {
      const mag = outNudgeXZ.length();
      if (mag > 0.14) {
        outNudgeXZ.multiplyScalar(0.14 / mag);
      }
    }
    return nudged;
  };

  const update = (deltaSec: number) => {
    if (phase === 'idle') {
      if (root.visible) root.visible = false;
      if (dropZonesRoot.visible) dropZonesRoot.visible = false;
      return;
    }

    const dt = Math.min(0.08, Math.max(0, deltaSec));
    phaseElapsed += dt;
    pulseClock += dt;

    const arriveYaw = Math.atan2(dirVec.x, dirVec.z);

    // FASE 1: Aguarda ~0.6s e abre automaticamente a folha da porta de correr
    if (phase === 'opening_door') {
      root.position.copy(exteriorPos);
      root.rotation.y = arriveYaw;

      if (!doorOpenTriggered && phaseElapsed >= openDelaySec) {
        doorOpenTriggered = true;
        activeOnOpenDoor?.();
      }

      const open01 = activeGetDoorOpen01 ? activeGetDoorOpen01() : 1;
      if (doorOpenTriggered && open01 >= 0.18 && !root.visible) {
        showActiveHierarchy();
      }
      applyStandingPose(dt, 0, false, !isHeavy, isHeavy);

      const readyByDoor = doorOpenTriggered && open01 >= 0.92;
      const readyByFailsafe = phaseElapsed >= openDelaySec + DOOR_OPEN_FAILSAFE_SEC;
      if (readyByDoor || readyByFailsafe) {
        showActiveHierarchy();
        prevRootPosXZ.set(root.position.x, root.position.z);
        hasPrevRootPos = true;
        phase = 'arriving_door';
        phaseElapsed = 0;
        emitHudState();
      }
      return;
    }

    // FASE 2: Entra frontalmente pelo vão da porta até a posição de espera na entrada
    if (phase === 'arriving_door') {
      if (!root.visible) showActiveHierarchy();
      const tRaw = Math.min(1, phaseElapsed / ARRIVE_DOOR_DURATION_SEC);
      const t = tRaw * tRaw * (3 - 2 * tRaw);
      root.position.lerpVectors(exteriorPos, doorWaitPos, t);
      root.rotation.y = arriveYaw;
      walkCyclePhase += dt * 7.2;
      applyStandingPose(dt, walkCyclePhase, true, !isHeavy, isHeavy);

      if (tRaw >= 1) {
        root.position.copy(doorWaitPos);
        phase = 'waiting_selection';
        phaseElapsed = 0;
        dropZonesRoot.visible = true;
        updateDropZoneVisualAppearance();
        emitHudState();

        if (autoSelectZoneId) {
          selectDropZone(autoSelectZoneId);
        } else {
          activeOnWaitingSelection?.();
        }
      }
      return;
    }

    // FASE 3: Aguarda na entrada exibindo as 3 áreas demarcadas no chão + barra inferior
    if (phase === 'waiting_selection') {
      root.position.copy(doorWaitPos);
      root.rotation.y = arriveYaw;
      applyStandingPose(dt, 0, false, !isHeavy, isHeavy);
      dropZonesRoot.visible = true;
      updateDropZoneVisualAppearance();
      return;
    }

    // FASE 4: Desloca-se por rota livre de móveis até a zona escolhida pelo Paulão
    if (phase === 'moving_to_zone') {
      if (!root.visible) showActiveHierarchy();
      dropZonesRoot.visible = true;
      updateDropZoneVisualAppearance();
      walkCyclePhase += dt * 7.6;

      const arrived = advanceAlongWaypoints(activeWaypoints, MOVE_TO_ZONE_SPEED_MPS, dt);
      applyStandingPose(dt, walkCyclePhase, !arrived, !isHeavy, isHeavy);
      if (arrived) {
        phase = 'unloading';
        phaseElapsed = 0;
        emitHudState();
      }
      return;
    }

    // FASE 5: Pausa de descarga (~1.05s) com inclinação suave do carrinho e descida da carga
    if (phase === 'unloading') {
      updateDropZoneVisualAppearance();
      manContainer.position.y = 0;

      if (selectedZoneSpec) {
        const dx = selectedZoneSpec.centerWorld.x - root.position.x;
        const dz = selectedZoneSpec.centerWorld.z - root.position.z;
        if (Math.hypot(dx, dz) > 0.1) {
          smoothRotateYawToward(Math.atan2(dx, dz), dt, 7.5);
        }
      }

      const MAX_CART_UNLOAD_TILT_RAD = 0.26;
      if (phaseElapsed < UNLOAD_DEPOSIT_AT_SEC) {
        const u = THREE.MathUtils.clamp(phaseElapsed / Math.max(0.01, UNLOAD_DEPOSIT_AT_SEC), 0, 1);
        const ease = u * u * (3 - 2 * u);

        if (isHeavy) {
          const tiltRad = MAX_CART_UNLOAD_TILT_RAD * ease;
          cartContainer.rotation.x = tiltRad;
          cartContainer.position.y = Math.sin(tiltRad) * 0.24;
          manContainer.position.z = ease * 0.15;

          carriedBoxesContainer.position.y = -Math.min(cartDeckLocalY * 0.85, 0.14) * ease;
          carriedBoxesContainer.position.z = 0.18 * ease;
          carriedBoxesContainer.rotation.x = 0.16 * ease;
        } else {
          carriedBoxesContainer.position.y = -0.42 * ease;
          carriedBoxesContainer.position.z = 0.14 * ease;
        }
      } else {
        if (!hasDepositedCurrentOrder) {
          hasDepositedCurrentOrder = true;
          const depositCb = activeOnDeposit;
          const targetZone = selectedZoneSpec ?? activeDropZones[0];
          activeOnDeposit = undefined;
          carriedBoxesContainer.visible = false;
          carriedBoxesContainer.position.set(0, 0, 0);
          carriedBoxesContainer.rotation.set(0, 0, 0);
          clearContainer(carriedBoxesContainer);
          if (targetZone) {
            depositCb?.(targetZone);
          }
        }

        if (isHeavy) {
          const r = THREE.MathUtils.clamp(
            (phaseElapsed - UNLOAD_DEPOSIT_AT_SEC) /
              Math.max(0.01, UNLOAD_DURATION_SEC - UNLOAD_DEPOSIT_AT_SEC),
            0,
            1
          );
          const retEase = r * r * (3 - 2 * r);
          const tiltRad = MAX_CART_UNLOAD_TILT_RAD * (1 - retEase);
          cartContainer.rotation.x = tiltRad;
          cartContainer.position.y = Math.sin(tiltRad) * 0.24;
          manContainer.position.z = (1 - retEase) * 0.15;
        }
      }

      applyStandingPose(dt, 0, false, !isHeavy && !hasDepositedCurrentOrder, isHeavy);

      if (procRightArm && !isHeavy) {
        if (hasDepositedCurrentOrder) {
          procRightArm.rotation.x = -0.35;
          procRightArm.rotation.z = -0.42 - Math.sin(phaseElapsed * 12) * 0.22;
        } else {
          procRightArm.rotation.x = -1.05;
          procRightArm.rotation.z = 0;
        }
      }

      if (phaseElapsed >= UNLOAD_DURATION_SEC) {
        cartContainer.rotation.x = 0;
        cartContainer.position.y = 0;
        manContainer.position.z = 0;
        dropZonesRoot.visible = false;
        // Trajeto reverso exato de volta para a entrada da porta
        const reversed: Array<{ x: number; z: number }> = [];
        for (let i = outboundWaypoints.length - 1; i >= 0; i--) {
          reversed.push(outboundWaypoints[i]);
        }
        if (reversed.length === 0) {
          reversed.push(
            { x: root.position.x, z: root.position.z },
            { x: doorWaitPos.x, z: doorWaitPos.z }
          );
        } else {
          const last = reversed[reversed.length - 1];
          if (Math.hypot(last.x - doorWaitPos.x, last.z - doorWaitPos.z) > 0.08) {
            reversed.push({ x: doorWaitPos.x, z: doorWaitPos.z });
          }
        }
        activeWaypoints = reversed;
        waypointSegIdx = 0;
        waypointSegProgress = 0;
        phase = 'returning_to_door';
        phaseElapsed = 0;
        emitHudState();
      }
      return;
    }

    // FASE 6: Retorna pelo mesmo caminho até a entrada da porta
    if (phase === 'returning_to_door') {
      walkCyclePhase += dt * 7.8;
      const backAtDoor = advanceAlongWaypoints(activeWaypoints, RETURN_TO_DOOR_SPEED_MPS, dt);
      applyStandingPose(dt, walkCyclePhase, true, false, isHeavy);
      if (backAtDoor) {
        root.position.copy(doorWaitPos);
        phase = 'exiting_door';
        phaseElapsed = 0;
        emitHudState();
      }
      return;
    }

    // FASE 7: Sai pelo centro do vão até atrás da porta -> oculta (remove colisão) e fecha porta
    if (phase === 'exiting_door') {
      const tRaw = Math.min(1, phaseElapsed / EXIT_DOOR_DURATION_SEC);
      const t = tRaw * tRaw * (3 - 2 * tRaw);
      root.position.lerpVectors(doorWaitPos, exteriorPos, t);

      if (isHeavy) {
        // Com carrinho: recua alinhado pelo eixo do vão puxando o carrinho suavemente
        smoothRotateYawToward(arriveYaw, dt, 10.0);
        walkCyclePhase += dt * 6.8;
        applyStandingPose(dt, walkCyclePhase, true, false, true, true);
      } else {
        const departYaw = Math.atan2(-dirVec.x, -dirVec.z);
        smoothRotateYawToward(departYaw, dt, 9.0);
        walkCyclePhase += dt * 7.2;
        applyStandingPose(dt, walkCyclePhase, true, false, false, false);
      }

      if (tRaw >= 1) {
        const closeDoorCb = activeOnCloseDoor;
        resetToIdleHidden({ x: exteriorPos.x, y: exteriorPos.y, z: exteriorPos.z });
        closeDoorCb?.();
      }
    }
  };

  const refreshVisualsFromGlb = () => {
    const wasVisible = root.visible;
    const wasHeavy = isHeavy;
    rebuildManAndCartVisuals();
    cartContainer.visible = wasVisible && wasHeavy;
    if (wasVisible && phase !== 'idle') {
      cartArmBlend = wasHeavy ? 1 : 0;
      if (
        !hasDepositedCurrentOrder &&
        activeItems.length > 0 &&
        (phase === 'opening_door' ||
          phase === 'arriving_door' ||
          phase === 'waiting_selection' ||
          phase === 'moving_to_zone' ||
          phase === 'unloading')
      ) {
        rebuildCarriedBoxesVisuals(activeItems, wasHeavy);
      }
      showActiveHierarchy();
      const shouldWalk =
        phase === 'arriving_door' ||
        phase === 'moving_to_zone' ||
        phase === 'returning_to_door' ||
        phase === 'exiting_door';
      transitionDeliveryAnim(shouldWalk ? 'walk' : 'idle', true);
    } else {
      root.visible = false;
    }
  };

  const dispose = () => {
    resetToIdleHidden();
    disposeManMixer();
    clearDropZoneVisuals();
    clearContainer(manContainer);
    clearContainer(cartContainer);
    clearContainer(carriedBoxesContainer);
    root.removeFromParent();
    dropZonesRoot.removeFromParent();
    hudListeners.clear();
  };

  return {
    root,
    getPhase: () => phase,
    isActive: () => phase !== 'idle',
    isWaitingForZoneSelection: () => phase === 'waiting_selection',
    getHudState,
    subscribeHudState: (listener) => {
      hudListeners.add(listener);
      listener(getHudState());
      return () => {
        hudListeners.delete(listener);
      };
    },
    startOrderDelivery,
    selectDropZone,
    raycastDropZone,
    setHoveredDropZone,
    fillSolidColliderBoxes,
    computePaulaoPathNudge,
    update,
    refreshVisualsFromGlb,
    resetToIdleHidden,
    dispose,
  };
}

export function measureVisibleSizeMeters(obj: THREE.Object3D): THREE.Vector3 {
  const b = computeVisibleMeshesBox3(obj, new THREE.Box3());
  return b.isEmpty() ? new THREE.Vector3() : b.getSize(new THREE.Vector3());
}
