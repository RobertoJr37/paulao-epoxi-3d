export type DevCalibrationTargetId =
  | 'left_hand'
  | 'right_hand'
  | 'fingers'
  | 'equipped_tool'
  | 'placed_mixer'
  | 'workbench_offset'
  | 'pouring_resin'
  | 'bucket_transfer_pose'
  | 'floor_pour_pose'
  | 'run_pose'
  | 'kneel_work_pose';

export type DevStaticCalibrationPoseId =
  | 'bucket_transfer_pose'
  | 'floor_pour_pose'
  | 'run_pose'
  | 'kneel_work_pose';

export interface DevStaticPoseFreezeState {
  enabled: boolean;
  poseId: DevStaticCalibrationPoseId | null;
  timelineProgress01: number;
}

export type DevHandTargetId = 'left_hand' | 'right_hand';

export interface DevCalibrationVec3 {
  x: number;
  y: number;
  z: number;
}

export interface DevHandFingerPose {
  /** Quando true, sobrescreve a curvatura dos dedos/polegar da animação no final do frame */
  enabled: boolean;
  /** 0% (totalmente esticado/reto) a 100% (pegada firme fechada) para Index, Middle, Ring e Pinky (1..3) */
  fingersCurlPct: number;
  /** 0% (totalmente esticado) a 100% (dobrado/fechado) para Thumb (1..3) */
  thumbCurlPct: number;
  /** Abertura/abdução lateral do polegar em graus (-45° a +45°) */
  thumbSpreadDeg: number;
}

export interface DevWorkbenchPosture {
  /** Flexão anatômica dos joelhos/quadris (0% em pé a 100% agachado, pés travados em y = 0) */
  crouchKneesPct: number;
  /** Inclinação frontal/posterior da coluna em graus (-30° a +60°) */
  spineLeanDeg: number;
}

export interface DevKneelWorkPose {
  /** Abaixamento vertical do quadril em metros (-0.65 a +0.10) */
  pelvisDropY: number;
  /** Inclinação do quadril da perna traseira ajoelhada em graus (-45° a +90°) */
  backLegHipPitch: number;
  /** Flexão do joelho da perna traseira ajoelhada em graus (0° a 145°) */
  backLegKneeBend: number;
  /** Inclinação do quadril da perna dianteira de apoio em graus (-125° a +30°) */
  frontLegHipPitch: number;
  /** Flexão do joelho da perna dianteira de apoio em graus (0° a 145°) */
  frontLegKneeBend: number;
  /** Inclinação do pé dianteiro apoiado plano no piso em graus (-60° a +60°) */
  frontFootPitch: number;
  /** Inclinação frontal do tronco em direção ao piso em graus (-20° a +75°) */
  spineForwardPitch: number;
  /** Alcance da mão direita de trabalho até o piso (0.00 a 1.50) */
  workHandReach: number;
}

export interface DevCalibrationTransform {
  pos: DevCalibrationVec3;
  rotDeg: DevCalibrationVec3;
  /** Altura / abertura lateral do cotovelo no IK do braço (-100% baixo a +100% alto e para fora) */
  elbowHeightPct?: number;
  fingerPose?: DevHandFingerPose;
  posture?: DevWorkbenchPosture;
  kneelPose?: DevKneelWorkPose;
}

export type WorkbenchDosage3PArmBoneKey =
  | 'spine2'
  | 'leftArm'
  | 'leftForeArm'
  | 'leftHand'
  | 'rightArm'
  | 'rightForeArm'
  | 'rightHand';

export interface WorkbenchDosage3PStand {
  x: number;
  y: number;
  z: number;
  yawOffsetDeg: number;
}

export interface WorkbenchDosage3PCamera {
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  fov: number;
}

export type WorkbenchDosage3PArmsPose = Record<WorkbenchDosage3PArmBoneKey, DevCalibrationVec3>;

export interface WorkbenchDosage3PPourHandsPose {
  leftFingersCurlPct: number;
  leftThumbCurlPct: number;
  leftThumbSpreadDeg: number;
  rightFingersCurlPct: number;
  rightThumbCurlPct: number;
  rightThumbSpreadDeg: number;
}

export interface WorkbenchDosage3PCalibration {
  stand: WorkbenchDosage3PStand;
  camera: WorkbenchDosage3PCamera;
  armsPose: WorkbenchDosage3PArmsPose;
  pourIkOffsets: WorkbenchDosage3PArmsPose;
  pourHardenerIkOffsets: WorkbenchDosage3PArmsPose;
  pourArmsPose: WorkbenchDosage3PArmsPose;
  freezePourPreview: boolean;
  freezePourProgress: number;
  leftSupportOffset: DevCalibrationVec3;
  rightHandleOffset: DevCalibrationVec3;
  /** Offset em metros no referencial local da bancada aplicado no ponto final do despejo em 3ª pessoa: x = lateral (+ Paulão / - balde), y = altura (- abaixa), z = profundidade frente/trás */
  pourGallonOffset: DevCalibrationVec3;
  pourHandsPose: WorkbenchDosage3PPourHandsPose;
  pourHardenerOffset: DevCalibrationVec3;
  pourHardenerArmsPose: WorkbenchDosage3PArmsPose;
  pourHardenerHandsPose: WorkbenchDosage3PPourHandsPose;
  pourSpoutOffset: DevCalibrationVec3;
  hardenerRestOffset: DevCalibrationVec3;
}

export type FloorMixing1PPreviewMode = 'off' | 'mix_b1' | 'double_pot' | 'mix_b2' | 'solvent';

export interface FloorMixing1PCalibration {
  schemaVersion?: number;
  previewMode: FloorMixing1PPreviewMode;
  camera: {
    mixOffsetX: number;
    mixEyeY: number;
    mixEyeZ: number;
    mixTargetY: number;
    mixFov: number;
    solventEyeX: number;
    solventEyeY: number;
    solventEyeZ: number;
    solventTargetY: number;
  };
  mixerGrip: {
    offsetX: number;
    offsetY: number;
    forwardOffset: number;
    halfWidth: number;
    handPitchDeg: number;
    handYawDeg: number;
    handRollDeg: number;
    fingersCurlPct: number;
    thumbCurlPct: number;
    thumbSpreadDeg: number;
  };
  bucketGrip: {
    offsetY: number;
    forwardOffset: number;
    halfWidth: number;
  };
  arms1P: {
    shoulderBack: number;
    shoulderDown: number;
    bodyYawDeg: number;
  };
  buckets: {
    yellowX: number;
    yellowZ: number;
    blueX: number;
    blueZ: number;
    solventX: number;
    solventZ: number;
    pourPosX: number;
    pourPosY: number;
    pourTiltDeg: number;
  };
}

export interface Tool3PWorkOffset {
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

export type Tool3PWorkOffsetKey = 'spiritLevelWorkOffset' | 'sanderWorkOffset';

export type DevCalibrationState = Record<DevCalibrationTargetId, DevCalibrationTransform> & {
  workbenchDosage3P: WorkbenchDosage3PCalibration;
  floorMixing1P: FloorMixing1PCalibration;
  spiritLevelWorkOffset: Tool3PWorkOffset;
  sanderWorkOffset: Tool3PWorkOffset;
};

export interface DevCalibrationTargetMeta {
  id: DevCalibrationTargetId;
  label: string;
  hint: string;
}

export const DEV_CALIBRATION_TARGETS: readonly DevCalibrationTargetMeta[] = [
  {
    id: 'left_hand',
    label: 'Mão Esquerda (mixamorigLeftHand / ForeArm)',
    hint: 'Posição move o alvo de IK, Cotovelo ajusta o pole vector e Rot Y divide 60% antebraço / 40% pulso.',
  },
  {
    id: 'right_hand',
    label: 'Mão Direita (mixamorigRightHand / ForeArm)',
    hint: 'Posição move o alvo de IK, Cotovelo ajusta o pole vector e Rot Y divide 60% antebraço / 40% pulso.',
  },
  {
    id: 'fingers',
    label: 'Dedos / Polegares (Esquerda e Direita)',
    hint: 'Ajuste fino adicional aplicado simultaneamente em todos os dedos (E/D).',
  },
  {
    id: 'equipped_tool',
    label: 'Ferramenta Equipada (Misturador / Rodo / Rolo)',
    hint: 'Move e rotaciona a ferramenta 3D atualmente na mão do Paulão.',
  },
  {
    id: 'placed_mixer',
    label: 'Misturador Pousado (Chão / Bancada)',
    hint: 'Ajusta posição e rotação do misturador pousado no piso ou prateleira.',
  },
  {
    id: 'workbench_offset',
    label: 'Offset do Paulão na Bancada (Empurrar / Puxar)',
    hint: 'Ajusta posição e rotação do Paulão ao empurrar ou puxar a bancada.',
  },
  {
    id: 'pouring_resin',
    label: 'Derramar Resina (Balde -> Balde / Piso)',
    hint: 'Ajusta joelhos/agachamento, inclinação do tronco e posição/rotação do balde ao derramar resina.',
  },
  {
    id: 'bucket_transfer_pose',
    label: 'Transferência de Balde -> Balde',
    hint: 'Congela a inclinação do Double Potting para ajustar posição, rotação do balde, joelhos e tronco.',
  },
  {
    id: 'floor_pour_pose',
    label: 'Despejar no Chão',
    hint: 'Congela a postura agachada de despejo no piso para ajustar posição, ângulo do balde, joelhos e coluna.',
  },
  {
    id: 'run_pose',
    label: 'Pose de Corrida do Paulão',
    hint: 'Congela o Paulão no meio da passada de corrida para calibrar postura, altura e encaixe de ferramentas/baldes.',
  },
  {
    id: 'kneel_work_pose',
    label: 'Pose Meio-Ajoelhada (Trabalho no Piso)',
    hint: 'Congela o Paulão meio-ajoelhado (joelho na joelheira + pé plano à frente) para calibrar trabalho no piso (Lixadeira, Fita, Espátula, Nível e Martelo).',
  },
] as const;

const LEGACY_STORAGE_KEY_V1 = 'epoxipro_dev_calibration_v1';
const LEGACY_STORAGE_KEY_V2 = 'epoxipro_dev_calibration_v2';
const LEGACY_STORAGE_KEY_V3 = 'epoxipro_dev_calibration_v3';
const STORAGE_KEY = 'epoxipro_dev_calibration_v4';
const DOSAGE3P_FINAL_MIGRATION_FLAG = 'epoxi_dosage3p_final_v2';
const DEG_TO_RAD = Math.PI / 180;
export const DEV_STATIC_TIMELINE_FRAME_STEP = 1 / 30;

let handSurfaceClampEnabled = false;

function createDefaultFingerPose(): DevHandFingerPose {
  return {
    enabled: false,
    fingersCurlPct: 0,
    thumbCurlPct: 0,
    thumbSpreadDeg: 0,
  };
}

function createDefaultWorkbenchPosture(): DevWorkbenchPosture {
  return {
    crouchKneesPct: 0,
    spineLeanDeg: 0,
  };
}

export function createDefaultKneelWorkPose(): DevKneelWorkPose {
  return {
    pelvisDropY: -0.37,
    backLegHipPitch: 15,
    backLegKneeBend: 87,
    frontLegHipPitch: -98,
    frontLegKneeBend: 86,
    frontFootPitch: -4,
    spineForwardPitch: 24,
    workHandReach: 1,
  };
}

function createZeroTransform(
  withFingerPose: boolean = false,
  withPosture: boolean = false
): DevCalibrationTransform {
  const base: DevCalibrationTransform = {
    pos: { x: 0, y: 0, z: 0 },
    rotDeg: { x: 0, y: 0, z: 0 },
  };
  if (withFingerPose) {
    base.elbowHeightPct = 0;
    base.fingerPose = createDefaultFingerPose();
  }
  if (withPosture) {
    base.posture = createDefaultWorkbenchPosture();
  }
  return base;
}

export function createDefaultWorkbenchDosage3P(): WorkbenchDosage3PCalibration {
  const defaultArmsPose: WorkbenchDosage3PArmsPose = {
    spine2: { x: 0, y: 0, z: 0 },
    leftArm: { x: 0, y: 0, z: 0 },
    leftForeArm: { x: 0, y: 0, z: 0 },
    leftHand: { x: 0, y: 0, z: 0 },
    rightArm: { x: 0, y: 0, z: 0 },
    rightForeArm: { x: 0, y: 0, z: 0 },
    rightHand: { x: 0, y: 0, z: 0 },
  };
  const defaultPourIkOffsets: WorkbenchDosage3PArmsPose = {
    spine2: { x: -48, y: -16, z: 5 },
    leftArm: { x: 89, y: 65, z: 6 },
    leftForeArm: { x: -45, y: 22, z: 4 },
    leftHand: { x: -176, y: -13, z: 7 },
    rightArm: { x: 14, y: 12, z: -29 },
    rightForeArm: { x: -59, y: 9, z: 1 },
    rightHand: { x: 163, y: -33, z: -128 },
  };
  const defaultPourHardenerIkOffsets: WorkbenchDosage3PArmsPose = {
    spine2: { x: -48, y: -15, z: 6 },
    leftArm: { x: 78, y: 56, z: 6 },
    leftForeArm: { x: -48, y: 21, z: 12 },
    leftHand: { x: -20, y: -47, z: 9 },
    rightArm: { x: 24, y: 34, z: 16 },
    rightForeArm: { x: -47, y: -43, z: 2 },
    rightHand: { x: -75, y: 167, z: 57 },
  };
  const defaultPourArmsPose: WorkbenchDosage3PArmsPose = {
    spine2: { x: 12, y: -35, z: 2 },
    leftArm: { x: -42, y: -44, z: 0 },
    leftForeArm: { x: 36, y: 6, z: 0 },
    leftHand: { x: -1, y: 57, z: 8 },
    rightArm: { x: -160, y: -58, z: 13 },
    rightForeArm: { x: -70, y: 108, z: -83 },
    rightHand: { x: 16, y: -88, z: -1 },
  };
  const defaultPourHardenerArmsPose: WorkbenchDosage3PArmsPose = {
    spine2: { x: 14, y: -35, z: 2 },
    leftArm: { x: -85, y: -44, z: 0 },
    leftForeArm: { x: 36, y: 6, z: 0 },
    leftHand: { x: 2, y: 55, z: 20 },
    rightArm: { x: -160, y: -65, z: 13 },
    rightForeArm: { x: -69, y: 123, z: -63 },
    rightHand: { x: 14, y: -111, z: 3 },
  };
  const defaultPourHandsPose: WorkbenchDosage3PPourHandsPose = {
    leftFingersCurlPct: 3,
    leftThumbCurlPct: 3,
    leftThumbSpreadDeg: 28,
    rightFingersCurlPct: 2,
    rightThumbCurlPct: 96,
    rightThumbSpreadDeg: -16,
  };
  const defaultPourHardenerHandsPose: WorkbenchDosage3PPourHandsPose = {
    leftFingersCurlPct: 100,
    leftThumbCurlPct: 0,
    leftThumbSpreadDeg: 42,
    rightFingersCurlPct: 32,
    rightThumbCurlPct: 91,
    rightThumbSpreadDeg: -14,
  };
  return {
    stand: { x: 0.61, y: 0.13, z: 0.59, yawOffsetDeg: 38 },
    camera: {
      eyeX: -0.55,
      eyeY: 1.58,
      eyeZ: 0.41,
      targetX: 0.24,
      targetY: 0.54,
      targetZ: 0.01,
      fov: 48,
    },
    armsPose: defaultArmsPose,
    pourIkOffsets: defaultPourIkOffsets,
    pourHardenerIkOffsets: defaultPourHardenerIkOffsets,
    pourArmsPose: defaultPourArmsPose,
    freezePourPreview: false,
    freezePourProgress: 0.85,
    leftSupportOffset: { x: 0, y: 0, z: 0 },
    rightHandleOffset: { x: 0, y: 0, z: 0 },
    pourGallonOffset: { x: 0.135, y: -0.01, z: 0.11 },
    pourHandsPose: defaultPourHandsPose,
    pourHardenerOffset: { x: 0.125, y: 0.025, z: 0.14 },
    pourHardenerArmsPose: defaultPourHardenerArmsPose,
    pourHardenerHandsPose: defaultPourHardenerHandsPose,
    pourSpoutOffset: { x: 0.002, y: -0.028, z: 0.012 },
    hardenerRestOffset: { x: -0.005, y: 0.165, z: 0 },
  };
}

export function createDefaultFloorMixing1P(): FloorMixing1PCalibration {
  return {
    schemaVersion: 3,
    previewMode: 'off',
    camera: {
      mixOffsetX: 0.03,
      mixEyeY: 1.01,
      mixEyeZ: -1.87,
      mixTargetY: 0.4,
      mixFov: 38,
      solventEyeX: -2.34,
      solventEyeY: 1.18,
      solventEyeZ: -1.72,
      solventTargetY: 0.46,
    },
    mixerGrip: {
      offsetX: -0.02,
      offsetY: 0.23,
      forwardOffset: -0.09,
      halfWidth: 0.26,
      handPitchDeg: 0,
      handYawDeg: 0,
      handRollDeg: 0,
      fingersCurlPct: 72,
      thumbCurlPct: 55,
      thumbSpreadDeg: 20,
    },
    bucketGrip: {
      offsetY: -0.085,
      forwardOffset: -0.04,
      halfWidth: 0.165,
    },
    arms1P: {
      shoulderBack: 0.1,
      shoulderDown: 0.14,
      bodyYawDeg: 59,
    },
    buckets: {
      yellowX: -1.44,
      yellowZ: -1.56,
      blueX: -1.88,
      blueZ: -1.56,
      solventX: -2.34,
      solventZ: -1.42,
      pourPosX: -1.33,
      pourPosY: 0.43,
      pourTiltDeg: 62,
    },
  };
}

export function createDefaultTool3PWorkOffset(): Tool3PWorkOffset {
  return {
    posX: 0,
    posY: 0,
    posZ: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
  };
}

export function createDefaultDevCalibrationState(): DevCalibrationState {
  return {
    left_hand: {
      pos: { x: -0.19, y: 0.285, z: 0.2 },
      rotDeg: { x: 30, y: 101.5, z: -11 },
      elbowHeightPct: -45,
      fingerPose: {
        enabled: true,
        fingersCurlPct: 50,
        thumbCurlPct: 0,
        thumbSpreadDeg: 45,
      },
    },
    right_hand: {
      pos: { x: 0.455, y: -1, z: 0.075 },
      rotDeg: { x: 58, y: 180, z: 11 },
      elbowHeightPct: 25,
      fingerPose: {
        enabled: true,
        fingersCurlPct: 5,
        thumbCurlPct: 0,
        thumbSpreadDeg: -45,
      },
    },
    fingers: createZeroTransform(false, false),
    equipped_tool: createZeroTransform(false, false),
    placed_mixer: createZeroTransform(false, false),
    workbench_offset: createZeroTransform(false, true),
    pouring_resin: {
      pos: { x: -0.175, y: 0, z: 0 },
      rotDeg: { x: 15, y: 0, z: 0 },
      posture: {
        crouchKneesPct: 0,
        spineLeanDeg: 0,
      },
    },
    bucket_transfer_pose: createZeroTransform(false, true),
    floor_pour_pose: {
      pos: { x: 0.15, y: -0.105, z: -0.08 },
      rotDeg: { x: -9, y: -3, z: 2 },
      posture: {
        crouchKneesPct: 58,
        spineLeanDeg: -14,
      },
    },
    run_pose: createZeroTransform(false, true),
    kneel_work_pose: {
      pos: { x: -0.06, y: -0.41, z: 0 },
      rotDeg: { x: 0, y: 0, z: 0 },
      kneelPose: createDefaultKneelWorkPose(),
    },
    workbenchDosage3P: createDefaultWorkbenchDosage3P(),
    floorMixing1P: createDefaultFloorMixing1P(),
    spiritLevelWorkOffset: createDefaultTool3PWorkOffset(),
    sanderWorkOffset: createDefaultTool3PWorkOffset(),
  };
}

function sanitizeNumber(v: unknown, min: number, max: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function loadFromStorage(): DevCalibrationState {
  const defaults = createDefaultDevCalibrationState();
  if (typeof window === 'undefined') return defaults;
  try {
    // Limpa offsets antigos (v1/v2/v3) para aplicar os novos valores calibrados padrão de despejo/transferência
    window.localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY_V2);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY_V3);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const hasDosage3PFinalMigration = Boolean(
      window.localStorage.getItem(DOSAGE3P_FINAL_MIGRATION_FLAG)
    );
    if (!raw) {
      if (!hasDosage3PFinalMigration) {
        try {
          window.localStorage.setItem(DOSAGE3P_FINAL_MIGRATION_FLAG, '1');
        } catch {
          // Mantém silencioso
        }
      }
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<
      Record<DevCalibrationTargetId, Partial<DevCalibrationTransform>>
    > & {
      handSurfaceClampEnabled?: boolean;
      workbenchDosage3P?: Partial<{
        stand: Partial<WorkbenchDosage3PStand>;
        camera: Partial<WorkbenchDosage3PCamera>;
        armsPose: Partial<Record<WorkbenchDosage3PArmBoneKey, Partial<DevCalibrationVec3>>>;
        pourIkOffsets: Partial<Record<WorkbenchDosage3PArmBoneKey, Partial<DevCalibrationVec3>>>;
        pourHardenerIkOffsets: Partial<Record<WorkbenchDosage3PArmBoneKey, Partial<DevCalibrationVec3>>>;
        pourArmsPose: Partial<Record<WorkbenchDosage3PArmBoneKey, Partial<DevCalibrationVec3>>>;
        freezePourPreview: boolean;
        freezePourProgress: number;
        leftSupportOffset: Partial<DevCalibrationVec3>;
        rightHandleOffset: Partial<DevCalibrationVec3>;
        pourGallonOffset: Partial<DevCalibrationVec3>;
        pourHandsPose: Partial<WorkbenchDosage3PPourHandsPose>;
        pourHardenerOffset: Partial<DevCalibrationVec3>;
        pourHardenerArmsPose: Partial<Record<WorkbenchDosage3PArmBoneKey, Partial<DevCalibrationVec3>>>;
        pourHardenerHandsPose: Partial<WorkbenchDosage3PPourHandsPose>;
        pourSpoutOffset: Partial<DevCalibrationVec3>;
        hardenerRestOffset: Partial<DevCalibrationVec3>;
      }>;
      floorMixing1P?: Partial<{
        schemaVersion?: number;
        previewMode: FloorMixing1PPreviewMode;
        camera: Partial<FloorMixing1PCalibration['camera']>;
        mixerGrip: Partial<FloorMixing1PCalibration['mixerGrip']>;
        bucketGrip: Partial<FloorMixing1PCalibration['bucketGrip']>;
        arms1P: Partial<FloorMixing1PCalibration['arms1P']>;
        buckets: Partial<FloorMixing1PCalibration['buckets']>;
      }>;
      spiritLevelWorkOffset?: Partial<Tool3PWorkOffset>;
      sanderWorkOffset?: Partial<Tool3PWorkOffset>;
    };
    if (!parsed || typeof parsed !== 'object') return defaults;
    if (typeof parsed.handSurfaceClampEnabled === 'boolean') {
      handSurfaceClampEnabled = parsed.handSurfaceClampEnabled;
    }
    for (const meta of DEV_CALIBRATION_TARGETS) {
      const entry = parsed[meta.id];
      if (!entry || typeof entry !== 'object') continue;
      if (meta.id === 'kneel_work_pose') {
        const isLegacyUntouchedKneel =
          Math.abs(Number(entry.pos?.x ?? 0)) < 1e-4 &&
          Math.abs(Number(entry.pos?.y ?? 0)) < 1e-4 &&
          Math.abs(Number(entry.pos?.z ?? 0)) < 1e-4 &&
          Math.abs(Number(entry.rotDeg?.x ?? 0)) < 1e-2 &&
          Math.abs(Number(entry.rotDeg?.y ?? 0)) < 1e-2 &&
          Math.abs(Number(entry.rotDeg?.z ?? 0)) < 1e-2 &&
          (!entry.kneelPose ||
            (Math.abs(Number(entry.kneelPose.pelvisDropY ?? -0.44) - -0.44) < 1e-3 &&
              Math.abs(Number(entry.kneelPose.backLegHipPitch ?? 8) - 8) < 1e-2 &&
              Math.abs(Number(entry.kneelPose.backLegKneeBend ?? 88) - 88) < 1e-2 &&
              Math.abs(Number(entry.kneelPose.frontLegHipPitch ?? -82) - -82) < 1e-2));
        if (isLegacyUntouchedKneel) {
          continue;
        }
      }
      if (entry.pos && typeof entry.pos === 'object') {
        defaults[meta.id].pos.x = sanitizeNumber(entry.pos.x, -2, 2);
        defaults[meta.id].pos.y = sanitizeNumber(entry.pos.y, -2, 2);
        defaults[meta.id].pos.z = sanitizeNumber(entry.pos.z, -2, 2);
      }
      if (entry.rotDeg && typeof entry.rotDeg === 'object') {
        defaults[meta.id].rotDeg.x = sanitizeNumber(entry.rotDeg.x, -180, 180);
        defaults[meta.id].rotDeg.y = sanitizeNumber(entry.rotDeg.y, -180, 180);
        defaults[meta.id].rotDeg.z = sanitizeNumber(entry.rotDeg.z, -180, 180);
      }
      if (meta.id === 'left_hand' || meta.id === 'right_hand') {
        if (typeof entry.elbowHeightPct === 'number') {
          defaults[meta.id].elbowHeightPct = sanitizeNumber(entry.elbowHeightPct, -100, 100);
        }
        if (entry.fingerPose && typeof entry.fingerPose === 'object') {
          const fp = defaults[meta.id].fingerPose!;
          fp.enabled = Boolean(entry.fingerPose.enabled);
          fp.fingersCurlPct = sanitizeNumber(entry.fingerPose.fingersCurlPct, 0, 100);
          fp.thumbCurlPct = sanitizeNumber(entry.fingerPose.thumbCurlPct, 0, 100);
          fp.thumbSpreadDeg = sanitizeNumber(entry.fingerPose.thumbSpreadDeg, -45, 45);
        }
      }
      if (
        (meta.id === 'workbench_offset' ||
          meta.id === 'pouring_resin' ||
          meta.id === 'bucket_transfer_pose' ||
          meta.id === 'floor_pour_pose' ||
          meta.id === 'run_pose') &&
        entry.posture &&
        typeof entry.posture === 'object'
      ) {
        const p = defaults[meta.id].posture!;
        p.crouchKneesPct = sanitizeNumber(entry.posture.crouchKneesPct, 0, 100);
        p.spineLeanDeg = sanitizeNumber(entry.posture.spineLeanDeg, -30, 60);
      }
      if (meta.id === 'kneel_work_pose' && entry.kneelPose && typeof entry.kneelPose === 'object') {
        const k = defaults.kneel_work_pose.kneelPose!;
        const ek = entry.kneelPose;
        k.pelvisDropY = Math.round(sanitizeNumber(ek.pelvisDropY, -0.65, 0.15) * 1000) / 1000;
        k.backLegHipPitch = Math.round(sanitizeNumber(ek.backLegHipPitch, -45, 90) * 10) / 10;
        k.backLegKneeBend = Math.round(sanitizeNumber(ek.backLegKneeBend, 0, 145) * 10) / 10;
        k.frontLegHipPitch = Math.round(sanitizeNumber(ek.frontLegHipPitch, -125, 30) * 10) / 10;
        k.frontLegKneeBend = Math.round(sanitizeNumber(ek.frontLegKneeBend, 0, 145) * 10) / 10;
        k.frontFootPitch = Math.round(sanitizeNumber(ek.frontFootPitch, -60, 60) * 10) / 10;
        k.spineForwardPitch = Math.round(sanitizeNumber(ek.spineForwardPitch, -20, 75) * 10) / 10;
        k.workHandReach = Math.round(sanitizeNumber(ek.workHandReach, 0, 1.5) * 100) / 100;
      }
    }

    const rawWb3p = parsed.workbenchDosage3P;
    if (!hasDosage3PFinalMigration) {
      // Guarda de migração epoxi_dosage3p_final_v2:
      // Sobrescreve workbenchDosage3P com os defaults finais calibrados (Resina A + Endurecedor B) e freezePourPreview: false
      defaults.workbenchDosage3P = createDefaultWorkbenchDosage3P();
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(DOSAGE3P_FINAL_MIGRATION_FLAG, '1');
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              ...parsed,
              workbenchDosage3P: defaults.workbenchDosage3P,
            })
          );
        } catch {
          // Mantém silencioso
        }
      }
    } else if (rawWb3p && typeof rawWb3p === 'object') {
      const wb = defaults.workbenchDosage3P;
      const pickRounded = (rawVal: unknown, fallback: number, min: number, max: number, factor: number) => {
        const n = typeof rawVal === 'number' ? rawVal : Number(rawVal);
        if (!Number.isFinite(n)) return fallback;
        const clamped = Math.max(min, Math.min(max, n));
        const r = Math.round(clamped * factor) / factor;
        return Object.is(r, -0) ? 0 : r;
      };
      if (rawWb3p.stand && typeof rawWb3p.stand === 'object') {
        wb.stand.x = pickRounded(rawWb3p.stand.x, wb.stand.x, -2, 2, 100);
        wb.stand.y = pickRounded(rawWb3p.stand.y, wb.stand.y, -2, 2, 100);
        wb.stand.z = pickRounded(rawWb3p.stand.z, wb.stand.z, -2, 2, 100);
        wb.stand.yawOffsetDeg = pickRounded(rawWb3p.stand.yawOffsetDeg, wb.stand.yawOffsetDeg, -180, 180, 10);
      }
      if (rawWb3p.camera && typeof rawWb3p.camera === 'object') {
        wb.camera.eyeX = pickRounded(rawWb3p.camera.eyeX, wb.camera.eyeX, -3, 3, 100);
        wb.camera.eyeY = pickRounded(rawWb3p.camera.eyeY, wb.camera.eyeY, -3, 3, 100);
        wb.camera.eyeZ = pickRounded(rawWb3p.camera.eyeZ, wb.camera.eyeZ, -3, 3, 100);
        wb.camera.targetX = pickRounded(rawWb3p.camera.targetX, wb.camera.targetX, -3, 3, 100);
        wb.camera.targetY = pickRounded(rawWb3p.camera.targetY, wb.camera.targetY, -3, 3, 100);
        wb.camera.targetZ = pickRounded(rawWb3p.camera.targetZ, wb.camera.targetZ, -3, 3, 100);
        wb.camera.fov = pickRounded(rawWb3p.camera.fov, wb.camera.fov, 30, 75, 10);
      }
      const boneKeys: WorkbenchDosage3PArmBoneKey[] = [
        'spine2',
        'leftArm',
        'leftForeArm',
        'leftHand',
        'rightArm',
        'rightForeArm',
        'rightHand',
      ];
      if (rawWb3p.armsPose && typeof rawWb3p.armsPose === 'object') {
        for (const bone of boneKeys) {
          const srcBone = rawWb3p.armsPose[bone];
          if (!srcBone || typeof srcBone !== 'object') continue;
          wb.armsPose[bone].x = pickRounded(srcBone.x, wb.armsPose[bone].x, -180, 180, 10);
          wb.armsPose[bone].y = pickRounded(srcBone.y, wb.armsPose[bone].y, -180, 180, 10);
          wb.armsPose[bone].z = pickRounded(srcBone.z, wb.armsPose[bone].z, -180, 180, 10);
        }
      }
      if (rawWb3p.pourIkOffsets && typeof rawWb3p.pourIkOffsets === 'object') {
        for (const bone of boneKeys) {
          const srcBone = rawWb3p.pourIkOffsets[bone];
          if (!srcBone || typeof srcBone !== 'object') continue;
          wb.pourIkOffsets[bone].x = pickRounded(srcBone.x, wb.pourIkOffsets[bone].x, -180, 180, 10);
          wb.pourIkOffsets[bone].y = pickRounded(srcBone.y, wb.pourIkOffsets[bone].y, -180, 180, 10);
          wb.pourIkOffsets[bone].z = pickRounded(srcBone.z, wb.pourIkOffsets[bone].z, -180, 180, 10);
        }
      }
      if (rawWb3p.pourHardenerIkOffsets && typeof rawWb3p.pourHardenerIkOffsets === 'object') {
        for (const bone of boneKeys) {
          const srcBone = rawWb3p.pourHardenerIkOffsets[bone];
          if (!srcBone || typeof srcBone !== 'object') continue;
          wb.pourHardenerIkOffsets[bone].x = pickRounded(srcBone.x, wb.pourHardenerIkOffsets[bone].x, -180, 180, 10);
          wb.pourHardenerIkOffsets[bone].y = pickRounded(srcBone.y, wb.pourHardenerIkOffsets[bone].y, -180, 180, 10);
          wb.pourHardenerIkOffsets[bone].z = pickRounded(srcBone.z, wb.pourHardenerIkOffsets[bone].z, -180, 180, 10);
        }
      }
      const rawPourArmsPose =
        rawWb3p.pourArmsPose && typeof rawWb3p.pourArmsPose === 'object'
          ? rawWb3p.pourArmsPose
          : null;
      for (const bone of boneKeys) {
        const fallback = wb.pourArmsPose[bone];
        const srcBone = rawPourArmsPose ? rawPourArmsPose[bone] : null;
        if (srcBone && typeof srcBone === 'object') {
          wb.pourArmsPose[bone].x = pickRounded(srcBone.x, fallback.x, -180, 180, 10);
          wb.pourArmsPose[bone].y = pickRounded(srcBone.y, fallback.y, -180, 180, 10);
          wb.pourArmsPose[bone].z = pickRounded(srcBone.z, fallback.z, -180, 180, 10);
        } else {
          wb.pourArmsPose[bone].x = fallback.x;
          wb.pourArmsPose[bone].y = fallback.y;
          wb.pourArmsPose[bone].z = fallback.z;
        }
      }
      wb.freezePourPreview = false;
      if (rawWb3p.freezePourProgress !== undefined) {
        wb.freezePourProgress = pickRounded(
          rawWb3p.freezePourProgress,
          wb.freezePourProgress,
          0,
          1,
          100
        );
      }
      if (rawWb3p.leftSupportOffset && typeof rawWb3p.leftSupportOffset === 'object') {
        wb.leftSupportOffset.x = pickRounded(
          rawWb3p.leftSupportOffset.x,
          0,
          -0.35,
          0.35,
          1000
        );
        wb.leftSupportOffset.y = pickRounded(
          rawWb3p.leftSupportOffset.y,
          0,
          -0.35,
          0.35,
          1000
        );
        wb.leftSupportOffset.z = pickRounded(
          rawWb3p.leftSupportOffset.z,
          0,
          -0.35,
          0.35,
          1000
        );
      }
      if (rawWb3p.rightHandleOffset && typeof rawWb3p.rightHandleOffset === 'object') {
        wb.rightHandleOffset.x = pickRounded(
          rawWb3p.rightHandleOffset.x,
          0,
          -0.35,
          0.35,
          1000
        );
        wb.rightHandleOffset.y = pickRounded(
          rawWb3p.rightHandleOffset.y,
          0,
          -0.35,
          0.35,
          1000
        );
        wb.rightHandleOffset.z = pickRounded(
          rawWb3p.rightHandleOffset.z,
          0,
          -0.35,
          0.35,
          1000
        );
      }
      if (rawWb3p.pourGallonOffset && typeof rawWb3p.pourGallonOffset === 'object') {
        wb.pourGallonOffset.x = pickRounded(
          rawWb3p.pourGallonOffset.x,
          wb.pourGallonOffset.x,
          -0.45,
          0.45,
          1000
        );
        wb.pourGallonOffset.y = pickRounded(
          rawWb3p.pourGallonOffset.y,
          wb.pourGallonOffset.y,
          -0.45,
          0.45,
          1000
        );
        wb.pourGallonOffset.z = pickRounded(
          rawWb3p.pourGallonOffset.z,
          wb.pourGallonOffset.z,
          -0.45,
          0.45,
          1000
        );
      }
      if (rawWb3p.pourHandsPose && typeof rawWb3p.pourHandsPose === 'object') {
        wb.pourHandsPose.leftFingersCurlPct = pickRounded(
          rawWb3p.pourHandsPose.leftFingersCurlPct,
          wb.pourHandsPose.leftFingersCurlPct,
          0,
          100,
          1
        );
        wb.pourHandsPose.leftThumbCurlPct = pickRounded(
          rawWb3p.pourHandsPose.leftThumbCurlPct,
          wb.pourHandsPose.leftThumbCurlPct,
          0,
          100,
          1
        );
        wb.pourHandsPose.leftThumbSpreadDeg = pickRounded(
          rawWb3p.pourHandsPose.leftThumbSpreadDeg,
          wb.pourHandsPose.leftThumbSpreadDeg,
          -45,
          45,
          1
        );
        wb.pourHandsPose.rightFingersCurlPct = pickRounded(
          rawWb3p.pourHandsPose.rightFingersCurlPct,
          wb.pourHandsPose.rightFingersCurlPct,
          0,
          100,
          1
        );
        wb.pourHandsPose.rightThumbCurlPct = pickRounded(
          rawWb3p.pourHandsPose.rightThumbCurlPct,
          wb.pourHandsPose.rightThumbCurlPct,
          0,
          100,
          1
        );
        wb.pourHandsPose.rightThumbSpreadDeg = pickRounded(
          rawWb3p.pourHandsPose.rightThumbSpreadDeg,
          wb.pourHandsPose.rightThumbSpreadDeg,
          -45,
          45,
          1
        );
      }
      if (rawWb3p.pourHardenerOffset && typeof rawWb3p.pourHardenerOffset === 'object') {
        wb.pourHardenerOffset.x = pickRounded(
          rawWb3p.pourHardenerOffset.x,
          wb.pourHardenerOffset.x,
          -0.45,
          0.45,
          1000
        );
        wb.pourHardenerOffset.y = pickRounded(
          rawWb3p.pourHardenerOffset.y,
          wb.pourHardenerOffset.y,
          -0.45,
          0.45,
          1000
        );
        wb.pourHardenerOffset.z = pickRounded(
          rawWb3p.pourHardenerOffset.z,
          wb.pourHardenerOffset.z,
          -0.45,
          0.45,
          1000
        );
      }
      const rawPourHardenerArmsPose =
        rawWb3p.pourHardenerArmsPose && typeof rawWb3p.pourHardenerArmsPose === 'object'
          ? rawWb3p.pourHardenerArmsPose
          : null;
      if (rawPourHardenerArmsPose) {
        for (const bone of boneKeys) {
          const fallback = wb.pourHardenerArmsPose[bone];
          const srcBone = rawPourHardenerArmsPose[bone];
          if (srcBone && typeof srcBone === 'object') {
            wb.pourHardenerArmsPose[bone].x = pickRounded(srcBone.x, fallback.x, -180, 180, 10);
            wb.pourHardenerArmsPose[bone].y = pickRounded(srcBone.y, fallback.y, -180, 180, 10);
            wb.pourHardenerArmsPose[bone].z = pickRounded(srcBone.z, fallback.z, -180, 180, 10);
          }
        }
      }
      if (rawWb3p.pourHardenerHandsPose && typeof rawWb3p.pourHardenerHandsPose === 'object') {
        wb.pourHardenerHandsPose.leftFingersCurlPct = pickRounded(
          rawWb3p.pourHardenerHandsPose.leftFingersCurlPct,
          wb.pourHardenerHandsPose.leftFingersCurlPct,
          0,
          100,
          1
        );
        wb.pourHardenerHandsPose.leftThumbCurlPct = pickRounded(
          rawWb3p.pourHardenerHandsPose.leftThumbCurlPct,
          wb.pourHardenerHandsPose.leftThumbCurlPct,
          0,
          100,
          1
        );
        wb.pourHardenerHandsPose.leftThumbSpreadDeg = pickRounded(
          rawWb3p.pourHardenerHandsPose.leftThumbSpreadDeg,
          wb.pourHardenerHandsPose.leftThumbSpreadDeg,
          -45,
          45,
          1
        );
        wb.pourHardenerHandsPose.rightFingersCurlPct = pickRounded(
          rawWb3p.pourHardenerHandsPose.rightFingersCurlPct,
          wb.pourHardenerHandsPose.rightFingersCurlPct,
          0,
          100,
          1
        );
        wb.pourHardenerHandsPose.rightThumbCurlPct = pickRounded(
          rawWb3p.pourHardenerHandsPose.rightThumbCurlPct,
          wb.pourHardenerHandsPose.rightThumbCurlPct,
          0,
          100,
          1
        );
        wb.pourHardenerHandsPose.rightThumbSpreadDeg = pickRounded(
          rawWb3p.pourHardenerHandsPose.rightThumbSpreadDeg,
          wb.pourHardenerHandsPose.rightThumbSpreadDeg,
          -45,
          45,
          1
        );
      }
      if (rawWb3p.pourSpoutOffset && typeof rawWb3p.pourSpoutOffset === 'object') {
        wb.pourSpoutOffset.x = pickRounded(
          rawWb3p.pourSpoutOffset.x,
          wb.pourSpoutOffset.x,
          -0.12,
          0.12,
          1000
        );
        wb.pourSpoutOffset.y = pickRounded(
          rawWb3p.pourSpoutOffset.y,
          wb.pourSpoutOffset.y,
          -0.12,
          0.12,
          1000
        );
        wb.pourSpoutOffset.z = pickRounded(
          rawWb3p.pourSpoutOffset.z,
          wb.pourSpoutOffset.z,
          -0.12,
          0.12,
          1000
        );
      }
      if (rawWb3p.hardenerRestOffset && typeof rawWb3p.hardenerRestOffset === 'object') {
        wb.hardenerRestOffset.x = pickRounded(
          rawWb3p.hardenerRestOffset.x,
          wb.hardenerRestOffset.x,
          -0.25,
          0.25,
          1000
        );
        wb.hardenerRestOffset.y = pickRounded(
          rawWb3p.hardenerRestOffset.y,
          wb.hardenerRestOffset.y,
          -0.25,
          0.25,
          1000
        );
        wb.hardenerRestOffset.z = pickRounded(
          rawWb3p.hardenerRestOffset.z,
          wb.hardenerRestOffset.z,
          -0.25,
          0.25,
          1000
        );
      }
    }

    const rawFloor = parsed.floorMixing1P;
    if (rawFloor && typeof rawFloor === 'object' && rawFloor.schemaVersion === 3) {
      const fm = defaults.floorMixing1P;
      const pickRounded = (rawVal: unknown, fallback: number, min: number, max: number, factor: number) => {
        const n = typeof rawVal === 'number' ? rawVal : Number(rawVal);
        if (!Number.isFinite(n)) return fallback;
        const clamped = Math.max(min, Math.min(max, n));
        const r = Math.round(clamped * factor) / factor;
        return Object.is(r, -0) ? 0 : r;
      };

      fm.previewMode = 'off';

      if (rawFloor.camera && typeof rawFloor.camera === 'object') {
        fm.camera.mixOffsetX = pickRounded(rawFloor.camera.mixOffsetX, fm.camera.mixOffsetX, -10, 10, 100);
        fm.camera.mixEyeY = pickRounded(rawFloor.camera.mixEyeY, fm.camera.mixEyeY, -10, 10, 100);
        fm.camera.mixEyeZ = pickRounded(rawFloor.camera.mixEyeZ, fm.camera.mixEyeZ, -10, 10, 100);
        fm.camera.mixTargetY = pickRounded(rawFloor.camera.mixTargetY, fm.camera.mixTargetY, -10, 10, 100);
        fm.camera.mixFov = pickRounded(rawFloor.camera.mixFov, fm.camera.mixFov, 20, 120, 10);
        fm.camera.solventEyeX = pickRounded(rawFloor.camera.solventEyeX, fm.camera.solventEyeX, -10, 10, 100);
        fm.camera.solventEyeY = pickRounded(rawFloor.camera.solventEyeY, fm.camera.solventEyeY, -10, 10, 100);
        fm.camera.solventEyeZ = pickRounded(rawFloor.camera.solventEyeZ, fm.camera.solventEyeZ, -10, 10, 100);
        fm.camera.solventTargetY = pickRounded(rawFloor.camera.solventTargetY, fm.camera.solventTargetY, -10, 10, 100);
      }

      if (rawFloor.mixerGrip && typeof rawFloor.mixerGrip === 'object') {
        fm.mixerGrip.offsetX = pickRounded(rawFloor.mixerGrip.offsetX, fm.mixerGrip.offsetX, -2, 2, 1000);
        fm.mixerGrip.offsetY = pickRounded(rawFloor.mixerGrip.offsetY, fm.mixerGrip.offsetY, -2, 2, 1000);
        fm.mixerGrip.forwardOffset = pickRounded(rawFloor.mixerGrip.forwardOffset, fm.mixerGrip.forwardOffset, -2, 2, 1000);
        fm.mixerGrip.halfWidth = pickRounded(rawFloor.mixerGrip.halfWidth, fm.mixerGrip.halfWidth, 0, 2, 1000);
        fm.mixerGrip.handPitchDeg = pickRounded(rawFloor.mixerGrip.handPitchDeg, fm.mixerGrip.handPitchDeg, -180, 180, 10);
        fm.mixerGrip.handYawDeg = pickRounded(rawFloor.mixerGrip.handYawDeg, fm.mixerGrip.handYawDeg, -180, 180, 10);
        fm.mixerGrip.handRollDeg = pickRounded(rawFloor.mixerGrip.handRollDeg, fm.mixerGrip.handRollDeg, -180, 180, 10);
        fm.mixerGrip.fingersCurlPct = pickRounded(rawFloor.mixerGrip.fingersCurlPct, fm.mixerGrip.fingersCurlPct, 0, 100, 10);
        fm.mixerGrip.thumbCurlPct = pickRounded(rawFloor.mixerGrip.thumbCurlPct, fm.mixerGrip.thumbCurlPct, 0, 100, 10);
        fm.mixerGrip.thumbSpreadDeg = pickRounded(rawFloor.mixerGrip.thumbSpreadDeg, fm.mixerGrip.thumbSpreadDeg, -60, 60, 10);
      }

      if (rawFloor.bucketGrip && typeof rawFloor.bucketGrip === 'object') {
        fm.bucketGrip.offsetY = pickRounded(rawFloor.bucketGrip.offsetY, fm.bucketGrip.offsetY, -2, 2, 1000);
        fm.bucketGrip.forwardOffset = pickRounded(rawFloor.bucketGrip.forwardOffset, fm.bucketGrip.forwardOffset, -2, 2, 1000);
        fm.bucketGrip.halfWidth = pickRounded(rawFloor.bucketGrip.halfWidth, fm.bucketGrip.halfWidth, 0, 2, 1000);
      }

      if (rawFloor.arms1P && typeof rawFloor.arms1P === 'object') {
        fm.arms1P.shoulderBack = pickRounded(rawFloor.arms1P.shoulderBack, fm.arms1P.shoulderBack, -2, 2, 1000);
        fm.arms1P.shoulderDown = pickRounded(rawFloor.arms1P.shoulderDown, fm.arms1P.shoulderDown, -2, 2, 1000);
        fm.arms1P.bodyYawDeg = pickRounded(rawFloor.arms1P.bodyYawDeg, fm.arms1P.bodyYawDeg, -180, 180, 10);
      }

      if (rawFloor.buckets && typeof rawFloor.buckets === 'object') {
        fm.buckets.yellowX = pickRounded(rawFloor.buckets.yellowX, fm.buckets.yellowX, -20, 20, 100);
        fm.buckets.yellowZ = pickRounded(rawFloor.buckets.yellowZ, fm.buckets.yellowZ, -20, 20, 100);
        fm.buckets.blueX = pickRounded(rawFloor.buckets.blueX, fm.buckets.blueX, -20, 20, 100);
        fm.buckets.blueZ = pickRounded(rawFloor.buckets.blueZ, fm.buckets.blueZ, -20, 20, 100);
        fm.buckets.solventX = pickRounded(rawFloor.buckets.solventX, fm.buckets.solventX, -20, 20, 100);
        fm.buckets.solventZ = pickRounded(rawFloor.buckets.solventZ, fm.buckets.solventZ, -20, 20, 100);
        fm.buckets.pourPosX = pickRounded(rawFloor.buckets.pourPosX, fm.buckets.pourPosX, -20, 20, 100);
        fm.buckets.pourPosY = pickRounded(rawFloor.buckets.pourPosY, fm.buckets.pourPosY, -20, 20, 100);
        fm.buckets.pourTiltDeg = pickRounded(rawFloor.buckets.pourTiltDeg, fm.buckets.pourTiltDeg, -360, 360, 10);
      }
    } else {
      defaults.floorMixing1P = createDefaultFloorMixing1P();
      if (typeof window !== 'undefined' && raw) {
        try {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              ...parsed,
              floorMixing1P: defaults.floorMixing1P,
            })
          );
        } catch {
          // Mantém silencioso caso localStorage esteja restrito
        }
      }
    }

    if (!defaults.floorMixing1P) {
      defaults.floorMixing1P = createDefaultFloorMixing1P();
    }

    const sanitizeWorkOffset = (
      rawOffset: Partial<Tool3PWorkOffset> | undefined,
      dst: Tool3PWorkOffset
    ) => {
      if (!rawOffset || typeof rawOffset !== 'object') return;
      const pick = (v: unknown, min: number, max: number) => {
        const n = typeof v === 'number' ? v : Number(v);
        if (!Number.isFinite(n)) return 0;
        const clamped = Math.max(min, Math.min(max, n));
        const r = Math.round(clamped * 1000) / 1000;
        return Object.is(r, -0) ? 0 : r;
      };
      dst.posX = pick(rawOffset.posX, -0.8, 0.8);
      dst.posY = pick(rawOffset.posY, -0.8, 0.8);
      dst.posZ = pick(rawOffset.posZ, -0.8, 0.8);
      dst.rotX = pick(rawOffset.rotX, -3.14, 3.14);
      dst.rotY = pick(rawOffset.rotY, -3.14, 3.14);
      dst.rotZ = pick(rawOffset.rotZ, -3.14, 3.14);
    };
    sanitizeWorkOffset(parsed.spiritLevelWorkOffset, defaults.spiritLevelWorkOffset);
    sanitizeWorkOffset(parsed.sanderWorkOffset, defaults.sanderWorkOffset);
  } catch {
    // Mantém valores zerados caso localStorage esteja indisponível ou corrompido
  }
  return defaults;
}

const currentState: DevCalibrationState = loadFromStorage();
let stateVersion = 0;
const listeners = new Set<() => void>();

function persistToStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...currentState,
        handSurfaceClampEnabled,
      })
    );
  } catch {
    // Ignora quota/storage bloqueado
  }
}

let immediateUpdateCallback: (() => void) | null = null;
export function setDevCalibrationUpdateCallback(fn: (() => void) | null): void {
  immediateUpdateCallback = fn;
}

function emitChange(): void {
  stateVersion += 1;
  persistToStorage();
  for (const listener of listeners) {
    listener();
  }
  if (immediateUpdateCallback) {
    immediateUpdateCallback();
  }
}

/**
 * Leitura direta sem alocação para o loop de renderização (60fps).
 */
export function getDevCalibrationState(): DevCalibrationState {
  return currentState;
}

export function getDevCalibrationVersion(): number {
  return stateVersion;
}

export function getHandSurfaceClampEnabled(): boolean {
  return handSurfaceClampEnabled;
}

export function setHandSurfaceClampEnabled(enabled: boolean): void {
  handSurfaceClampEnabled = Boolean(enabled);
  emitChange();
}

function defaultTimelineProgressForPose(poseId: DevStaticCalibrationPoseId | null): number {
  return poseId === 'run_pose' ? 0.28 : 0.55;
}

const staticPoseFreezeState: DevStaticPoseFreezeState = {
  enabled: false,
  poseId: null,
  timelineProgress01: 0.28,
};

export function isStaticPoseTargetId(
  target: DevCalibrationTargetId
): target is DevStaticCalibrationPoseId {
  return (
    target === 'bucket_transfer_pose' ||
    target === 'floor_pour_pose' ||
    target === 'run_pose' ||
    target === 'kneel_work_pose'
  );
}

export function getDevStaticPoseFreezeState(): DevStaticPoseFreezeState {
  return staticPoseFreezeState;
}

export function setDevStaticPoseFreeze(
  enabled: boolean,
  poseId?: DevStaticCalibrationPoseId | null
): void {
  const nextPoseId =
    poseId === undefined ? staticPoseFreezeState.poseId : poseId;
  const nextEnabled = Boolean(enabled) && nextPoseId !== null;
  if (
    staticPoseFreezeState.enabled === nextEnabled &&
    staticPoseFreezeState.poseId === nextPoseId
  ) {
    return;
  }
  const poseChanged = staticPoseFreezeState.poseId !== nextPoseId;
  staticPoseFreezeState.enabled = nextEnabled;
  staticPoseFreezeState.poseId = nextEnabled ? nextPoseId : null;
  if (nextEnabled && poseChanged) {
    staticPoseFreezeState.timelineProgress01 = defaultTimelineProgressForPose(nextPoseId);
  }
  for (const listener of listeners) {
    listener();
  }
}

export function setDevStaticPoseTimeline(progress01: number): void {
  const clamped = Math.round(sanitizeNumber(progress01, 0, 1) * 10000) / 10000;
  if (Math.abs(staticPoseFreezeState.timelineProgress01 - clamped) < 1e-6) {
    return;
  }
  staticPoseFreezeState.timelineProgress01 = clamped;
  for (const listener of listeners) {
    listener();
  }
}

export function stepDevStaticPoseFrame(deltaFrames: number): void {
  const step = deltaFrames * DEV_STATIC_TIMELINE_FRAME_STEP;
  let next = staticPoseFreezeState.timelineProgress01 + step;
  if (staticPoseFreezeState.poseId === 'run_pose') {
    next = ((next % 1) + 1) % 1;
  } else {
    next = Math.max(0, Math.min(1, next));
  }
  setDevStaticPoseTimeline(next);
}

export function clearDevStaticPoseFreeze(): void {
  if (!staticPoseFreezeState.enabled && staticPoseFreezeState.poseId === null) {
    return;
  }
  staticPoseFreezeState.enabled = false;
  staticPoseFreezeState.poseId = null;
  for (const listener of listeners) {
    listener();
  }
}

export function isDevCalibrationNonZero(t: DevCalibrationTransform): boolean {
  const hasPosOrRot =
    Math.abs(t.pos.x) > 1e-6 ||
    Math.abs(t.pos.y) > 1e-6 ||
    Math.abs(t.pos.z) > 1e-6 ||
    Math.abs(t.rotDeg.x) > 1e-5 ||
    Math.abs(t.rotDeg.y) > 1e-5 ||
    Math.abs(t.rotDeg.z) > 1e-5;
  if (hasPosOrRot) return true;
  if (typeof t.elbowHeightPct === 'number' && Math.abs(t.elbowHeightPct) > 1e-4) return true;
  if (t.fingerPose && t.fingerPose.enabled) return true;
  if (
    t.posture &&
    (Math.abs(t.posture.crouchKneesPct) > 1e-4 || Math.abs(t.posture.spineLeanDeg) > 1e-4)
  ) {
    return true;
  }
  if (t.kneelPose) {
    const defK = createDefaultKneelWorkPose();
    const k = t.kneelPose;
    if (
      Math.abs(k.pelvisDropY - defK.pelvisDropY) > 1e-4 ||
      Math.abs(k.backLegHipPitch - defK.backLegHipPitch) > 1e-3 ||
      Math.abs(k.backLegKneeBend - defK.backLegKneeBend) > 1e-3 ||
      Math.abs(k.frontLegHipPitch - defK.frontLegHipPitch) > 1e-3 ||
      Math.abs(k.frontLegKneeBend - defK.frontLegKneeBend) > 1e-3 ||
      Math.abs(k.frontFootPitch - defK.frontFootPitch) > 1e-3 ||
      Math.abs(k.spineForwardPitch - defK.spineForwardPitch) > 1e-3 ||
      Math.abs(k.workHandReach - defK.workHandReach) > 1e-3
    ) {
      return true;
    }
  }
  return false;
}

export function setDevCalibrationAxis(
  target: DevCalibrationTargetId,
  group: 'pos' | 'rotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const clamped = group === 'pos' ? sanitizeNumber(value, -2, 2) : sanitizeNumber(value, -180, 180);
  const rounded = group === 'pos' ? Math.round(clamped * 10000) / 10000 : Math.round(clamped * 100) / 100;
  currentState[target][group][axis] = Object.is(rounded, -0) ? 0 : rounded;
  emitChange();
}

export function setDevHandElbowHeight(
  target: DevHandTargetId,
  elbowHeightPct: number
): void {
  const r = Math.round(sanitizeNumber(elbowHeightPct, -100, 100) * 10) / 10;
  currentState[target].elbowHeightPct = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setDevHandFingerPose(
  target: DevHandTargetId,
  patch: Partial<DevHandFingerPose>
): void {
  if (!currentState[target].fingerPose) {
    currentState[target].fingerPose = createDefaultFingerPose();
  }
  const fp = currentState[target].fingerPose!;
  if (typeof patch.enabled === 'boolean') {
    fp.enabled = patch.enabled;
  }
  if (typeof patch.fingersCurlPct === 'number') {
    fp.fingersCurlPct = Math.round(sanitizeNumber(patch.fingersCurlPct, 0, 100) * 10) / 10;
  }
  if (typeof patch.thumbCurlPct === 'number') {
    fp.thumbCurlPct = Math.round(sanitizeNumber(patch.thumbCurlPct, 0, 100) * 10) / 10;
  }
  if (typeof patch.thumbSpreadDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.thumbSpreadDeg, -45, 45) * 10) / 10;
    fp.thumbSpreadDeg = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export type DevPostureTargetId =
  | 'workbench_offset'
  | 'pouring_resin'
  | 'bucket_transfer_pose'
  | 'floor_pour_pose'
  | 'run_pose';

export function setDevPosture(
  target: DevPostureTargetId,
  patch: Partial<DevWorkbenchPosture>
): void {
  if (!currentState[target].posture) {
    currentState[target].posture = createDefaultWorkbenchPosture();
  }
  const p = currentState[target].posture!;
  if (typeof patch.crouchKneesPct === 'number') {
    p.crouchKneesPct = Math.round(sanitizeNumber(patch.crouchKneesPct, 0, 100) * 10) / 10;
  }
  if (typeof patch.spineLeanDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.spineLeanDeg, -30, 60) * 10) / 10;
    p.spineLeanDeg = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function setDevWorkbenchPosture(patch: Partial<DevWorkbenchPosture>): void {
  setDevPosture('workbench_offset', patch);
}

export function setDevKneelWorkPose(patch: Partial<DevKneelWorkPose>): void {
  if (!currentState.kneel_work_pose.kneelPose) {
    currentState.kneel_work_pose.kneelPose = createDefaultKneelWorkPose();
  }
  const k = currentState.kneel_work_pose.kneelPose;
  if (typeof patch.pelvisDropY === 'number') {
    const r = Math.round(sanitizeNumber(patch.pelvisDropY, -0.65, 0.15) * 1000) / 1000;
    k.pelvisDropY = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.backLegHipPitch === 'number') {
    const r = Math.round(sanitizeNumber(patch.backLegHipPitch, -45, 90) * 10) / 10;
    k.backLegHipPitch = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.backLegKneeBend === 'number') {
    const r = Math.round(sanitizeNumber(patch.backLegKneeBend, 0, 145) * 10) / 10;
    k.backLegKneeBend = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.frontLegHipPitch === 'number') {
    const r = Math.round(sanitizeNumber(patch.frontLegHipPitch, -125, 30) * 10) / 10;
    k.frontLegHipPitch = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.frontLegKneeBend === 'number') {
    const r = Math.round(sanitizeNumber(patch.frontLegKneeBend, 0, 145) * 10) / 10;
    k.frontLegKneeBend = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.frontFootPitch === 'number') {
    const r = Math.round(sanitizeNumber(patch.frontFootPitch, -60, 60) * 10) / 10;
    k.frontFootPitch = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.spineForwardPitch === 'number') {
    const r = Math.round(sanitizeNumber(patch.spineForwardPitch, -20, 75) * 10) / 10;
    k.spineForwardPitch = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.workHandReach === 'number') {
    const r = Math.round(sanitizeNumber(patch.workHandReach, 0, 1.5) * 100) / 100;
    k.workHandReach = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function resetDevCalibrationTarget(target: DevCalibrationTargetId): void {
  const t = currentState[target];
  t.pos.x = 0;
  t.pos.y = 0;
  t.pos.z = 0;
  t.rotDeg.x = 0;
  t.rotDeg.y = 0;
  t.rotDeg.z = 0;
  if (typeof t.elbowHeightPct === 'number') {
    t.elbowHeightPct = 0;
  }
  if (t.fingerPose) {
    t.fingerPose.enabled = false;
    t.fingerPose.fingersCurlPct = 0;
    t.fingerPose.thumbCurlPct = 0;
    t.fingerPose.thumbSpreadDeg = 0;
  }
  if (t.posture) {
    t.posture.crouchKneesPct = 0;
    t.posture.spineLeanDeg = 0;
  }
  if (target === 'kneel_work_pose') {
    t.kneelPose = createDefaultKneelWorkPose();
  }
  emitChange();
}

export function resetAllDevCalibration(): void {
  for (const meta of DEV_CALIBRATION_TARGETS) {
    const t = currentState[meta.id];
    t.pos.x = 0;
    t.pos.y = 0;
    t.pos.z = 0;
    t.rotDeg.x = 0;
    t.rotDeg.y = 0;
    t.rotDeg.z = 0;
    if (typeof t.elbowHeightPct === 'number') {
      t.elbowHeightPct = 0;
    }
    if (t.fingerPose) {
      t.fingerPose.enabled = false;
      t.fingerPose.fingersCurlPct = 0;
      t.fingerPose.thumbCurlPct = 0;
      t.fingerPose.thumbSpreadDeg = 0;
    }
    if (t.posture) {
      t.posture.crouchKneesPct = 0;
      t.posture.spineLeanDeg = 0;
    }
    if (meta.id === 'kneel_work_pose') {
      t.kneelPose = createDefaultKneelWorkPose();
    }
  }
  currentState.workbenchDosage3P = createDefaultWorkbenchDosage3P();
  currentState.floorMixing1P = createDefaultFloorMixing1P();
  currentState.spiritLevelWorkOffset.posX = 0;
  currentState.spiritLevelWorkOffset.posY = 0;
  currentState.spiritLevelWorkOffset.posZ = 0;
  currentState.spiritLevelWorkOffset.rotX = 0;
  currentState.spiritLevelWorkOffset.rotY = 0;
  currentState.spiritLevelWorkOffset.rotZ = 0;
  currentState.sanderWorkOffset.posX = 0;
  currentState.sanderWorkOffset.posY = 0;
  currentState.sanderWorkOffset.posZ = 0;
  currentState.sanderWorkOffset.rotX = 0;
  currentState.sanderWorkOffset.rotY = 0;
  currentState.sanderWorkOffset.rotZ = 0;
  emitChange();
}

export function setTool3PWorkOffsetAxis(
  target: Tool3PWorkOffsetKey,
  axis: keyof Tool3PWorkOffset,
  value: number
): void {
  const isPos = axis === 'posX' || axis === 'posY' || axis === 'posZ';
  const clamped = isPos ? sanitizeNumber(value, -0.8, 0.8) : sanitizeNumber(value, -3.14, 3.14);
  const rounded = Math.round(clamped * 1000) / 1000;
  currentState[target][axis] = Object.is(rounded, -0) ? 0 : rounded;
  emitChange();
}

export function resetTool3PWorkOffset(target: Tool3PWorkOffsetKey): void {
  const dst = currentState[target];
  dst.posX = 0;
  dst.posY = 0;
  dst.posZ = 0;
  dst.rotX = 0;
  dst.rotY = 0;
  dst.rotZ = 0;
  emitChange();
}

export function isTool3PWorkOffsetModified(target: Tool3PWorkOffsetKey): boolean {
  const o = currentState[target];
  return (
    Math.abs(o.posX) > 1e-4 ||
    Math.abs(o.posY) > 1e-4 ||
    Math.abs(o.posZ) > 1e-4 ||
    Math.abs(o.rotX) > 1e-4 ||
    Math.abs(o.rotY) > 1e-4 ||
    Math.abs(o.rotZ) > 1e-4
  );
}

export const WORKBENCH_DOSAGE_3P_ARM_BONES: ReadonlyArray<{
  key: WorkbenchDosage3PArmBoneKey;
  label: string;
}> = [
  { key: 'spine2', label: 'spine2 (Tronco Superior)' },
  { key: 'leftArm', label: 'leftArm (Ombro Esq.)' },
  { key: 'leftForeArm', label: 'leftForeArm (Antebraço Esq.)' },
  { key: 'leftHand', label: 'leftHand (Mão Esq.)' },
  { key: 'rightArm', label: 'rightArm (Ombro Dir.)' },
  { key: 'rightForeArm', label: 'rightForeArm (Antebraço Dir.)' },
  { key: 'rightHand', label: 'rightHand (Mão Dir.)' },
] as const;

export function getWorkbenchDosage3P(): WorkbenchDosage3PCalibration {
  return currentState.workbenchDosage3P;
}

export function getFloorMixing1P(): FloorMixing1PCalibration {
  return currentState.floorMixing1P;
}

export function updateFloorMixing1P(updater: (cur: FloorMixing1PCalibration) => void): void {
  updater(currentState.floorMixing1P);
  persistToStorage();
  emitChange();
}

export function resetFloorMixing1P(): void {
  currentState.floorMixing1P = createDefaultFloorMixing1P();
  persistToStorage();
  emitChange();
}

export function isFloorMixing1PModified(): boolean {
  const cur = currentState.floorMixing1P;
  const def = createDefaultFloorMixing1P();
  if (cur.previewMode !== def.previewMode) return true;

  if (
    Math.abs(cur.camera.mixOffsetX - def.camera.mixOffsetX) > 1e-4 ||
    Math.abs(cur.camera.mixEyeY - def.camera.mixEyeY) > 1e-4 ||
    Math.abs(cur.camera.mixEyeZ - def.camera.mixEyeZ) > 1e-4 ||
    Math.abs(cur.camera.mixTargetY - def.camera.mixTargetY) > 1e-4 ||
    Math.abs(cur.camera.mixFov - def.camera.mixFov) > 1e-3 ||
    Math.abs(cur.camera.solventEyeX - def.camera.solventEyeX) > 1e-4 ||
    Math.abs(cur.camera.solventEyeY - def.camera.solventEyeY) > 1e-4 ||
    Math.abs(cur.camera.solventEyeZ - def.camera.solventEyeZ) > 1e-4 ||
    Math.abs(cur.camera.solventTargetY - def.camera.solventTargetY) > 1e-4
  ) {
    return true;
  }

  if (
    Math.abs(cur.mixerGrip.offsetX - def.mixerGrip.offsetX) > 1e-4 ||
    Math.abs(cur.mixerGrip.offsetY - def.mixerGrip.offsetY) > 1e-4 ||
    Math.abs(cur.mixerGrip.forwardOffset - def.mixerGrip.forwardOffset) > 1e-4 ||
    Math.abs(cur.mixerGrip.halfWidth - def.mixerGrip.halfWidth) > 1e-4 ||
    Math.abs(cur.mixerGrip.handPitchDeg - def.mixerGrip.handPitchDeg) > 1e-3 ||
    Math.abs(cur.mixerGrip.handYawDeg - def.mixerGrip.handYawDeg) > 1e-3 ||
    Math.abs(cur.mixerGrip.handRollDeg - def.mixerGrip.handRollDeg) > 1e-3 ||
    Math.abs(cur.mixerGrip.fingersCurlPct - def.mixerGrip.fingersCurlPct) > 1e-3 ||
    Math.abs(cur.mixerGrip.thumbCurlPct - def.mixerGrip.thumbCurlPct) > 1e-3 ||
    Math.abs(cur.mixerGrip.thumbSpreadDeg - def.mixerGrip.thumbSpreadDeg) > 1e-3
  ) {
    return true;
  }

  if (
    Math.abs(cur.bucketGrip.offsetY - def.bucketGrip.offsetY) > 1e-4 ||
    Math.abs(cur.bucketGrip.forwardOffset - def.bucketGrip.forwardOffset) > 1e-4 ||
    Math.abs(cur.bucketGrip.halfWidth - def.bucketGrip.halfWidth) > 1e-4
  ) {
    return true;
  }

  if (
    Math.abs(cur.arms1P.shoulderBack - def.arms1P.shoulderBack) > 1e-4 ||
    Math.abs(cur.arms1P.shoulderDown - def.arms1P.shoulderDown) > 1e-4 ||
    Math.abs(cur.arms1P.bodyYawDeg - def.arms1P.bodyYawDeg) > 1e-3
  ) {
    return true;
  }

  if (
    Math.abs(cur.buckets.yellowX - def.buckets.yellowX) > 1e-4 ||
    Math.abs(cur.buckets.yellowZ - def.buckets.yellowZ) > 1e-4 ||
    Math.abs(cur.buckets.blueX - def.buckets.blueX) > 1e-4 ||
    Math.abs(cur.buckets.blueZ - def.buckets.blueZ) > 1e-4 ||
    Math.abs(cur.buckets.solventX - def.buckets.solventX) > 1e-4 ||
    Math.abs(cur.buckets.solventZ - def.buckets.solventZ) > 1e-4 ||
    Math.abs(cur.buckets.pourPosX - def.buckets.pourPosX) > 1e-4 ||
    Math.abs(cur.buckets.pourPosY - def.buckets.pourPosY) > 1e-4 ||
    Math.abs(cur.buckets.pourTiltDeg - def.buckets.pourTiltDeg) > 1e-3
  ) {
    return true;
  }

  return false;
}

export function isWorkbenchDosage3PModified(): boolean {
  const cur = currentState.workbenchDosage3P;
  const def = createDefaultWorkbenchDosage3P();
  if (
    Math.abs(cur.stand.x - def.stand.x) > 1e-4 ||
    Math.abs(cur.stand.y - def.stand.y) > 1e-4 ||
    Math.abs(cur.stand.z - def.stand.z) > 1e-4 ||
    Math.abs(cur.stand.yawOffsetDeg - def.stand.yawOffsetDeg) > 1e-3
  ) {
    return true;
  }
  if (
    Math.abs(cur.camera.eyeX - def.camera.eyeX) > 1e-4 ||
    Math.abs(cur.camera.eyeY - def.camera.eyeY) > 1e-4 ||
    Math.abs(cur.camera.eyeZ - def.camera.eyeZ) > 1e-4 ||
    Math.abs(cur.camera.targetX - def.camera.targetX) > 1e-4 ||
    Math.abs(cur.camera.targetY - def.camera.targetY) > 1e-4 ||
    Math.abs(cur.camera.targetZ - def.camera.targetZ) > 1e-4 ||
    Math.abs(cur.camera.fov - def.camera.fov) > 1e-3
  ) {
    return true;
  }
  for (const { key } of WORKBENCH_DOSAGE_3P_ARM_BONES) {
    const a = cur.armsPose[key];
    const b = def.armsPose[key];
    if (
      Math.abs(a.x - b.x) > 1e-3 ||
      Math.abs(a.y - b.y) > 1e-3 ||
      Math.abs(a.z - b.z) > 1e-3
    ) {
      return true;
    }
    const ia = cur.pourIkOffsets[key];
    const ib = def.pourIkOffsets[key];
    if (
      Math.abs(ia.x - ib.x) > 1e-3 ||
      Math.abs(ia.y - ib.y) > 1e-3 ||
      Math.abs(ia.z - ib.z) > 1e-3
    ) {
      return true;
    }
    const hia = cur.pourHardenerIkOffsets[key];
    const hib = def.pourHardenerIkOffsets[key];
    if (
      Math.abs(hia.x - hib.x) > 1e-3 ||
      Math.abs(hia.y - hib.y) > 1e-3 ||
      Math.abs(hia.z - hib.z) > 1e-3
    ) {
      return true;
    }
    const pa = cur.pourArmsPose[key];
    const pb = def.pourArmsPose[key];
    if (
      Math.abs(pa.x - pb.x) > 1e-3 ||
      Math.abs(pa.y - pb.y) > 1e-3 ||
      Math.abs(pa.z - pb.z) > 1e-3
    ) {
      return true;
    }
    const ha = cur.pourHardenerArmsPose[key];
    const hb = def.pourHardenerArmsPose[key];
    if (
      Math.abs(ha.x - hb.x) > 1e-3 ||
      Math.abs(ha.y - hb.y) > 1e-3 ||
      Math.abs(ha.z - hb.z) > 1e-3
    ) {
      return true;
    }
  }
  if (
    cur.freezePourPreview !== def.freezePourPreview ||
    Math.abs(cur.freezePourProgress - def.freezePourProgress) > 1e-3 ||
    Math.abs(cur.leftSupportOffset.x - def.leftSupportOffset.x) > 1e-4 ||
    Math.abs(cur.leftSupportOffset.y - def.leftSupportOffset.y) > 1e-4 ||
    Math.abs(cur.leftSupportOffset.z - def.leftSupportOffset.z) > 1e-4 ||
    Math.abs(cur.rightHandleOffset.x - def.rightHandleOffset.x) > 1e-4 ||
    Math.abs(cur.rightHandleOffset.y - def.rightHandleOffset.y) > 1e-4 ||
    Math.abs(cur.rightHandleOffset.z - def.rightHandleOffset.z) > 1e-4 ||
    Math.abs(cur.pourGallonOffset.x - def.pourGallonOffset.x) > 1e-4 ||
    Math.abs(cur.pourGallonOffset.y - def.pourGallonOffset.y) > 1e-4 ||
    Math.abs(cur.pourGallonOffset.z - def.pourGallonOffset.z) > 1e-4 ||
    Math.abs(cur.pourHandsPose.leftFingersCurlPct - def.pourHandsPose.leftFingersCurlPct) > 1e-3 ||
    Math.abs(cur.pourHandsPose.leftThumbCurlPct - def.pourHandsPose.leftThumbCurlPct) > 1e-3 ||
    Math.abs(cur.pourHandsPose.leftThumbSpreadDeg - def.pourHandsPose.leftThumbSpreadDeg) > 1e-3 ||
    Math.abs(cur.pourHandsPose.rightFingersCurlPct - def.pourHandsPose.rightFingersCurlPct) > 1e-3 ||
    Math.abs(cur.pourHandsPose.rightThumbCurlPct - def.pourHandsPose.rightThumbCurlPct) > 1e-3 ||
    Math.abs(cur.pourHandsPose.rightThumbSpreadDeg - def.pourHandsPose.rightThumbSpreadDeg) > 1e-3 ||
    Math.abs(cur.pourHardenerOffset.x - def.pourHardenerOffset.x) > 1e-4 ||
    Math.abs(cur.pourHardenerOffset.y - def.pourHardenerOffset.y) > 1e-4 ||
    Math.abs(cur.pourHardenerOffset.z - def.pourHardenerOffset.z) > 1e-4 ||
    Math.abs(cur.pourHardenerHandsPose.leftFingersCurlPct - def.pourHardenerHandsPose.leftFingersCurlPct) > 1e-3 ||
    Math.abs(cur.pourHardenerHandsPose.leftThumbCurlPct - def.pourHardenerHandsPose.leftThumbCurlPct) > 1e-3 ||
    Math.abs(cur.pourHardenerHandsPose.leftThumbSpreadDeg - def.pourHardenerHandsPose.leftThumbSpreadDeg) > 1e-3 ||
    Math.abs(cur.pourHardenerHandsPose.rightFingersCurlPct - def.pourHardenerHandsPose.rightFingersCurlPct) > 1e-3 ||
    Math.abs(cur.pourHardenerHandsPose.rightThumbCurlPct - def.pourHardenerHandsPose.rightThumbCurlPct) > 1e-3 ||
    Math.abs(cur.pourHardenerHandsPose.rightThumbSpreadDeg - def.pourHardenerHandsPose.rightThumbSpreadDeg) > 1e-3 ||
    Math.abs(cur.pourSpoutOffset.x - def.pourSpoutOffset.x) > 1e-4 ||
    Math.abs(cur.pourSpoutOffset.y - def.pourSpoutOffset.y) > 1e-4 ||
    Math.abs(cur.pourSpoutOffset.z - def.pourSpoutOffset.z) > 1e-4 ||
    Math.abs(cur.hardenerRestOffset.x - def.hardenerRestOffset.x) > 1e-4 ||
    Math.abs(cur.hardenerRestOffset.y - def.hardenerRestOffset.y) > 1e-4 ||
    Math.abs(cur.hardenerRestOffset.z - def.hardenerRestOffset.z) > 1e-4
  ) {
    return true;
  }
  return false;
}

export function setWorkbenchDosage3PStand(patch: Partial<WorkbenchDosage3PStand>): void {
  const s = currentState.workbenchDosage3P.stand;
  if (typeof patch.x === 'number') {
    const r = Math.round(sanitizeNumber(patch.x, -2, 2) * 100) / 100;
    s.x = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.y === 'number') {
    const r = Math.round(sanitizeNumber(patch.y, -2, 2) * 100) / 100;
    s.y = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.z === 'number') {
    const r = Math.round(sanitizeNumber(patch.z, -2, 2) * 100) / 100;
    s.z = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.yawOffsetDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.yawOffsetDeg, -180, 180) * 10) / 10;
    s.yawOffsetDeg = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function setWorkbenchDosage3PCamera(patch: Partial<WorkbenchDosage3PCamera>): void {
  const c = currentState.workbenchDosage3P.camera;
  const roundCam = (v: number) => {
    const r = Math.round(sanitizeNumber(v, -3, 3) * 100) / 100;
    return Object.is(r, -0) ? 0 : r;
  };
  if (typeof patch.eyeX === 'number') c.eyeX = roundCam(patch.eyeX);
  if (typeof patch.eyeY === 'number') c.eyeY = roundCam(patch.eyeY);
  if (typeof patch.eyeZ === 'number') c.eyeZ = roundCam(patch.eyeZ);
  if (typeof patch.targetX === 'number') c.targetX = roundCam(patch.targetX);
  if (typeof patch.targetY === 'number') c.targetY = roundCam(patch.targetY);
  if (typeof patch.targetZ === 'number') c.targetZ = roundCam(patch.targetZ);
  if (typeof patch.fov === 'number') {
    const n = Number(patch.fov);
    if (Number.isFinite(n)) {
      c.fov = Math.round(Math.max(30, Math.min(75, n)) * 10) / 10;
    }
  }
  emitChange();
}

export function setWorkbenchDosage3PArmBoneAxis(
  bone: WorkbenchDosage3PArmBoneKey,
  axis: 'x' | 'y' | 'z',
  valueDeg: number
): void {
  const r = Math.round(sanitizeNumber(valueDeg, -180, 180) * 10) / 10;
  currentState.workbenchDosage3P.armsPose[bone][axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PArmBone(
  bone: WorkbenchDosage3PArmBoneKey,
  patch: Partial<DevCalibrationVec3>
): void {
  const b = currentState.workbenchDosage3P.armsPose[bone];
  if (typeof patch.x === 'number') {
    const r = Math.round(sanitizeNumber(patch.x, -180, 180) * 10) / 10;
    b.x = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.y === 'number') {
    const r = Math.round(sanitizeNumber(patch.y, -180, 180) * 10) / 10;
    b.y = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.z === 'number') {
    const r = Math.round(sanitizeNumber(patch.z, -180, 180) * 10) / 10;
    b.z = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function setWorkbenchDosage3PPourIkOffsetBoneAxis(
  bone: WorkbenchDosage3PArmBoneKey,
  axis: 'x' | 'y' | 'z',
  valueDeg: number
): void {
  const r = Math.round(sanitizeNumber(valueDeg, -180, 180) * 10) / 10;
  currentState.workbenchDosage3P.pourIkOffsets[bone][axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PPourIkOffsetBone(
  bone: WorkbenchDosage3PArmBoneKey,
  patch: Partial<DevCalibrationVec3>
): void {
  const b = currentState.workbenchDosage3P.pourIkOffsets[bone];
  if (typeof patch.x === 'number') {
    const r = Math.round(sanitizeNumber(patch.x, -180, 180) * 10) / 10;
    b.x = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.y === 'number') {
    const r = Math.round(sanitizeNumber(patch.y, -180, 180) * 10) / 10;
    b.y = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.z === 'number') {
    const r = Math.round(sanitizeNumber(patch.z, -180, 180) * 10) / 10;
    b.z = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function setWorkbenchDosage3PPourArmBoneAxis(
  bone: WorkbenchDosage3PArmBoneKey,
  axis: 'x' | 'y' | 'z',
  valueDeg: number
): void {
  const r = Math.round(sanitizeNumber(valueDeg, -180, 180) * 10) / 10;
  currentState.workbenchDosage3P.pourArmsPose[bone][axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PPourArmBone(
  bone: WorkbenchDosage3PArmBoneKey,
  patch: Partial<DevCalibrationVec3>
): void {
  const b = currentState.workbenchDosage3P.pourArmsPose[bone];
  if (typeof patch.x === 'number') {
    const r = Math.round(sanitizeNumber(patch.x, -180, 180) * 10) / 10;
    b.x = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.y === 'number') {
    const r = Math.round(sanitizeNumber(patch.y, -180, 180) * 10) / 10;
    b.y = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.z === 'number') {
    const r = Math.round(sanitizeNumber(patch.z, -180, 180) * 10) / 10;
    b.z = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function copyWorkbenchDosage3PArmsPoseToPour(): void {
  const src = currentState.workbenchDosage3P.armsPose;
  const dst = currentState.workbenchDosage3P.pourArmsPose;
  for (const { key } of WORKBENCH_DOSAGE_3P_ARM_BONES) {
    dst[key].x = src[key].x;
    dst[key].y = src[key].y;
    dst[key].z = src[key].z;
  }
  emitChange();
}

export function setWorkbenchDosage3PFreezePourPreview(enabled: boolean): void {
  currentState.workbenchDosage3P.freezePourPreview = Boolean(enabled);
  emitChange();
}

export function setWorkbenchDosage3PFreezePourProgress(progress01: number): void {
  const r = Math.round(sanitizeNumber(progress01, 0, 1) * 100) / 100;
  currentState.workbenchDosage3P.freezePourProgress = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PLeftSupportOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const r = Math.round(sanitizeNumber(value, -0.35, 0.35) * 1000) / 1000;
  currentState.workbenchDosage3P.leftSupportOffset[axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PRightHandleOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const r = Math.round(sanitizeNumber(value, -0.35, 0.35) * 1000) / 1000;
  currentState.workbenchDosage3P.rightHandleOffset[axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PPourGallonOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const r = Math.round(sanitizeNumber(value, -0.45, 0.45) * 1000) / 1000;
  currentState.workbenchDosage3P.pourGallonOffset[axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PPourHandsPose(
  patch: Partial<WorkbenchDosage3PPourHandsPose>
): void {
  const h = currentState.workbenchDosage3P.pourHandsPose;
  if (typeof patch.leftFingersCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.leftFingersCurlPct, 0, 100));
    h.leftFingersCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.leftThumbCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.leftThumbCurlPct, 0, 100));
    h.leftThumbCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.leftThumbSpreadDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.leftThumbSpreadDeg, -45, 45));
    h.leftThumbSpreadDeg = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.rightFingersCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.rightFingersCurlPct, 0, 100));
    h.rightFingersCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.rightThumbCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.rightThumbCurlPct, 0, 100));
    h.rightThumbCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.rightThumbSpreadDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.rightThumbSpreadDeg, -45, 45));
    h.rightThumbSpreadDeg = Object.is(r, -0) ? 0 : r;
  }
  currentState.workbenchDosage3P.pourHandsPose = h;
  emitChange();
}

export function setWorkbenchDosage3PPourHardenerArmBoneAxis(
  bone: WorkbenchDosage3PArmBoneKey,
  axis: 'x' | 'y' | 'z',
  valueDeg: number
): void {
  const r = Math.round(sanitizeNumber(valueDeg, -180, 180) * 10) / 10;
  currentState.workbenchDosage3P.pourHardenerArmsPose[bone][axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PPourHardenerArmBone(
  bone: WorkbenchDosage3PArmBoneKey,
  patch: Partial<DevCalibrationVec3>
): void {
  const b = currentState.workbenchDosage3P.pourHardenerArmsPose[bone];
  if (typeof patch.x === 'number') {
    const r = Math.round(sanitizeNumber(patch.x, -180, 180) * 10) / 10;
    b.x = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.y === 'number') {
    const r = Math.round(sanitizeNumber(patch.y, -180, 180) * 10) / 10;
    b.y = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.z === 'number') {
    const r = Math.round(sanitizeNumber(patch.z, -180, 180) * 10) / 10;
    b.z = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function copyWorkbenchDosage3PArmsPoseToHardenerPour(): void {
  const src = currentState.workbenchDosage3P.armsPose;
  const dst = currentState.workbenchDosage3P.pourHardenerArmsPose;
  for (const { key } of WORKBENCH_DOSAGE_3P_ARM_BONES) {
    dst[key].x = src[key].x;
    dst[key].y = src[key].y;
    dst[key].z = src[key].z;
  }
  emitChange();
}

export function setWorkbenchDosage3PPourHardenerOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const r = Math.round(sanitizeNumber(value, -0.45, 0.45) * 1000) / 1000;
  currentState.workbenchDosage3P.pourHardenerOffset[axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PPourHardenerHandsPose(
  patch: Partial<WorkbenchDosage3PPourHandsPose>
): void {
  const h = currentState.workbenchDosage3P.pourHardenerHandsPose;
  if (typeof patch.leftFingersCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.leftFingersCurlPct, 0, 100));
    h.leftFingersCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.leftThumbCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.leftThumbCurlPct, 0, 100));
    h.leftThumbCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.leftThumbSpreadDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.leftThumbSpreadDeg, -45, 45));
    h.leftThumbSpreadDeg = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.rightFingersCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.rightFingersCurlPct, 0, 100));
    h.rightFingersCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.rightThumbCurlPct === 'number') {
    const r = Math.round(sanitizeNumber(patch.rightThumbCurlPct, 0, 100));
    h.rightThumbCurlPct = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.rightThumbSpreadDeg === 'number') {
    const r = Math.round(sanitizeNumber(patch.rightThumbSpreadDeg, -45, 45));
    h.rightThumbSpreadDeg = Object.is(r, -0) ? 0 : r;
  }
  emitChange();
}

export function copyWorkbenchResinPourToHardener(): void {
  const wb = currentState.workbenchDosage3P;
  wb.pourHardenerOffset = {
    x: wb.pourGallonOffset.x,
    y: wb.pourGallonOffset.y,
    z: wb.pourGallonOffset.z,
  };
  for (const { key } of WORKBENCH_DOSAGE_3P_ARM_BONES) {
    wb.pourHardenerArmsPose[key].x = wb.pourArmsPose[key].x;
    wb.pourHardenerArmsPose[key].y = wb.pourArmsPose[key].y;
    wb.pourHardenerArmsPose[key].z = wb.pourArmsPose[key].z;
  }
  wb.pourHardenerHandsPose = {
    leftFingersCurlPct: wb.pourHandsPose.leftFingersCurlPct,
    leftThumbCurlPct: wb.pourHandsPose.leftThumbCurlPct,
    leftThumbSpreadDeg: wb.pourHandsPose.leftThumbSpreadDeg,
    rightFingersCurlPct: wb.pourHandsPose.rightFingersCurlPct,
    rightThumbCurlPct: wb.pourHandsPose.rightThumbCurlPct,
    rightThumbSpreadDeg: wb.pourHandsPose.rightThumbSpreadDeg,
  };
  emitChange();
}

export function resetWorkbenchDosage3PIkOffsets(): void {
  currentState.workbenchDosage3P.leftSupportOffset = { x: 0, y: 0, z: 0 };
  currentState.workbenchDosage3P.rightHandleOffset = { x: 0, y: 0, z: 0 };
  currentState.workbenchDosage3P.pourGallonOffset = { x: 0, y: 0, z: 0 };
  emitChange();
}

export function setWorkbenchDosage3PPourSpoutOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const r = Math.round(sanitizeNumber(value, -0.12, 0.12) * 1000) / 1000;
  currentState.workbenchDosage3P.pourSpoutOffset[axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function setWorkbenchDosage3PHardenerRestOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const r = Math.round(sanitizeNumber(value, -0.25, 0.25) * 1000) / 1000;
  currentState.workbenchDosage3P.hardenerRestOffset[axis] = Object.is(r, -0) ? 0 : r;
  emitChange();
}

export function resetWorkbenchDosage3P(): void {
  currentState.workbenchDosage3P = createDefaultWorkbenchDosage3P();
  emitChange();
}

export function subscribeDevCalibration(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function round4(n: number): number {
  const r = Math.round(n * 10000) / 10000;
  return Object.is(r, -0) ? 0 : r;
}

export function buildDevCalibrationExportJson(): string {
  const payload: Record<string, unknown> = {
    handSurfaceClampEnabled,
  };

  for (const meta of DEV_CALIBRATION_TARGETS) {
    const t = currentState[meta.id];
    const rx = round4(t.rotDeg.x * DEG_TO_RAD);
    const ry = round4(t.rotDeg.y * DEG_TO_RAD);
    const rz = round4(t.rotDeg.z * DEG_TO_RAD);
    const posObj = {
      x: round4(t.pos.x),
      y: round4(t.pos.y),
      z: round4(t.pos.z),
    };
    const rotDegObj = {
      x: round4(t.rotDeg.x),
      y: round4(t.rotDeg.y),
      z: round4(t.rotDeg.z),
    };
    const rotRadObj = { x: rx, y: ry, z: rz };

    if (meta.id === 'left_hand' || meta.id === 'right_hand') {
      const fp = t.fingerPose ?? createDefaultFingerPose();
      payload[meta.id] = {
        ikOffset: posObj,
        elbowHeightPct: round4(t.elbowHeightPct ?? 0),
        pos: posObj,
        rotDeg: rotDegObj,
        rotRad: rotRadObj,
        foreArmRollRad: round4(ry * 0.6),
        handWristRotRad: {
          x: rx,
          y: round4(ry * 0.4),
          z: rz,
        },
        fingerPose: {
          enabled: fp.enabled,
          fingersCurlPct: round4(fp.fingersCurlPct),
          thumbCurlPct: round4(fp.thumbCurlPct),
          thumbSpreadDeg: round4(fp.thumbSpreadDeg),
          thumbSpreadRad: round4(fp.thumbSpreadDeg * DEG_TO_RAD),
        },
      };
    } else if (
      meta.id === 'workbench_offset' ||
      meta.id === 'pouring_resin' ||
      meta.id === 'bucket_transfer_pose' ||
      meta.id === 'floor_pour_pose' ||
      meta.id === 'run_pose'
    ) {
      const p = t.posture ?? createDefaultWorkbenchPosture();
      payload[meta.id] = {
        pos: posObj,
        rotDeg: rotDegObj,
        rotRad: rotRadObj,
        posture: {
          crouchKneesPct: round4(p.crouchKneesPct),
          spineLeanDeg: round4(p.spineLeanDeg),
          spineLeanRad: round4(p.spineLeanDeg * DEG_TO_RAD),
        },
      };
    } else if (meta.id === 'kneel_work_pose') {
      const k = t.kneelPose ?? createDefaultKneelWorkPose();
      payload[meta.id] = {
        pos: posObj,
        rotDeg: rotDegObj,
        rotRad: rotRadObj,
        kneelPose: {
          pelvisDropY: round4(k.pelvisDropY),
          backLegHipPitch: round4(k.backLegHipPitch),
          backLegKneeBend: round4(k.backLegKneeBend),
          frontLegHipPitch: round4(k.frontLegHipPitch),
          frontLegKneeBend: round4(k.frontLegKneeBend),
          frontFootPitch: round4(k.frontFootPitch),
          spineForwardPitch: round4(k.spineForwardPitch),
          workHandReach: round4(k.workHandReach),
        },
      };
    } else {
      payload[meta.id] = {
        pos: posObj,
        rotDeg: rotDegObj,
        rotRad: rotRadObj,
      };
    }
  }

  payload.socketPoses = devSocketPoseCalibrationState.poses;
  payload.epiCalibration = devEpiCalibrationState;
  payload.workbenchDosage3P = currentState.workbenchDosage3P;
  payload.floorMixing1P = currentState.floorMixing1P;
  payload.spiritLevelWorkOffset = currentState.spiritLevelWorkOffset;
  payload.sanderWorkOffset = currentState.sanderWorkOffset;

  return JSON.stringify(payload, null, 2);
}

// ============================================================================
// Calibrador Interativo de Encaixes e Poses (Painel F9)
// ============================================================================

export type DevSocketPoseId =
  | 'carry_box_2h'
  | 'hold_item_left'
  | 'hold_item_right'
  | 'push_cart'
  | 'toggle_door'
  | 'toggle_window';

export interface DevSocketPoseMetadata {
  id: DevSocketPoseId;
  label: string;
  hint: string;
  offsetSectionTitle: string;
}

export const DEV_SOCKET_POSE_TARGETS: ReadonlyArray<DevSocketPoseMetadata> = [
  {
    id: 'carry_box_2h',
    label: 'Carregar Caixa (2 Mãos)',
    hint: 'Ajusta os braços do Paulão e o encaixe da caixa de papelão carregada à frente do tronco.',
    offsetSectionTitle: 'Encaixe da Caixa nas Mãos (Offset Local)',
  },
  {
    id: 'hold_item_left',
    label: 'Pegar / Segurar Item (Mão Esquerda)',
    hint: 'Ajusta o braço esquerdo e o soquete de encaixe do item/balde/galão na Mão Esquerda.',
    offsetSectionTitle: 'Encaixe do Objeto na Mão Esquerda (Offset Local)',
  },
  {
    id: 'hold_item_right',
    label: 'Pegar / Segurar Item (Mão Direita)',
    hint: 'Ajusta o braço direito e o soquete de encaixe do item/balde/ferramenta na Mão Direita.',
    offsetSectionTitle: 'Encaixe do Objeto na Mão Direita (Offset Local)',
  },
  {
    id: 'push_cart',
    label: 'Empurrar Carrinho',
    hint: 'Ajusta a pegada nas hastes do carrinho de carga e a distância/alinhamento do carrinho à frente do Paulão.',
    offsetSectionTitle: 'Alinhamento / Encaixe do Carrinho de Carga',
  },
  {
    id: 'toggle_door',
    label: 'Abrir / Fechar Porta',
    hint: 'Ajusta o alcance do braço à maçaneta e o alinhamento/distância do Paulão em relação à porta.',
    offsetSectionTitle: 'Alinhamento / Distância do Paulão à Maçaneta da Porta',
  },
  {
    id: 'toggle_window',
    label: 'Abrir / Fechar Janela',
    hint: 'Ajusta a postura de alcance ao trilho da folha de vidro e o alinhamento/distância do Paulão à janela.',
    offsetSectionTitle: 'Alinhamento / Distância do Paulão ao Trilho da Janela',
  },
];

export type DevSocketPoseArmJointKey =
  | 'leftShoulderRotDeg'
  | 'rightShoulderRotDeg'
  | 'leftElbowRotDeg'
  | 'rightElbowRotDeg';

export interface DevSocketPoseCalibrationEntry {
  leftShoulderRotDeg: DevCalibrationVec3;
  rightShoulderRotDeg: DevCalibrationVec3;
  leftElbowRotDeg: DevCalibrationVec3;
  rightElbowRotDeg: DevCalibrationVec3;
  offsetPos: DevCalibrationVec3;
  offsetRotDeg: DevCalibrationVec3;
}

export interface DevSocketPoseCalibrationState {
  activePoseId: DevSocketPoseId;
  previewLocked: boolean;
  poses: Record<DevSocketPoseId, DevSocketPoseCalibrationEntry>;
}

export const DEV_SOCKET_POSE_STORAGE_KEY = 'epoxipro_dev_socket_poses_v2';

export function createDefaultSocketPoseEntry(): DevSocketPoseCalibrationEntry {
  return {
    leftShoulderRotDeg: { x: 0, y: 0, z: 0 },
    rightShoulderRotDeg: { x: 0, y: 0, z: 0 },
    leftElbowRotDeg: { x: 0, y: 0, z: 0 },
    rightElbowRotDeg: { x: 0, y: 0, z: 0 },
    offsetPos: { x: 0, y: 0, z: 0 },
    offsetRotDeg: { x: 0, y: 0, z: 0 },
  };
}

export function createDefaultDevSocketPoseState(): DevSocketPoseCalibrationState {
  return {
    activePoseId: 'carry_box_2h',
    previewLocked: false,
    poses: {
      carry_box_2h: createDefaultSocketPoseEntry(),
      hold_item_left: createDefaultSocketPoseEntry(),
      hold_item_right: createDefaultSocketPoseEntry(),
      push_cart: createDefaultSocketPoseEntry(),
      toggle_door: {
        leftShoulderRotDeg: { x: 7, y: -26, z: 0 },
        rightShoulderRotDeg: { x: 14.5, y: 24.5, z: -57.5 },
        leftElbowRotDeg: { x: 1, y: 0.5, z: 0 },
        rightElbowRotDeg: { x: 34, y: -3.5, z: -21.5 },
        offsetPos: { x: 0.107, y: 0.11, z: 0.066 },
        offsetRotDeg: { x: 9.5, y: -20, z: 37.5 },
      },
      toggle_window: {
        leftShoulderRotDeg: { x: -42, y: -12, z: 8 },
        rightShoulderRotDeg: { x: -52, y: 12, z: -8 },
        leftElbowRotDeg: { x: 28, y: 0, z: 0 },
        rightElbowRotDeg: { x: 32, y: 0, z: 0 },
        offsetPos: { x: 0, y: 0, z: 0 },
        offsetRotDeg: { x: 0, y: 0, z: 0 },
      },
    },
  };
}

function sanitizeVec3(
  raw: unknown,
  fallback: DevCalibrationVec3,
  min: number,
  max: number
): DevCalibrationVec3 {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const obj = raw as Record<string, unknown>;
  const clampNum = (val: unknown, fb: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fb;
    return Math.round(Math.min(max, Math.max(min, n)) * 10000) / 10000;
  };
  return {
    x: clampNum(obj.x, fallback.x),
    y: clampNum(obj.y, fallback.y),
    z: clampNum(obj.z, fallback.z),
  };
}

function loadDevSocketPoseStateFromStorage(): DevSocketPoseCalibrationState {
  const defaults = createDefaultDevSocketPoseState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(DEV_SOCKET_POSE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    const rawPoses = (parsed.poses ?? parsed) as Record<string, unknown>;
    const validIds: DevSocketPoseId[] = [
      'carry_box_2h',
      'hold_item_left',
      'hold_item_right',
      'push_cart',
      'toggle_door',
      'toggle_window',
    ];
    for (const id of validIds) {
      const entryRaw = rawPoses?.[id];
      if (entryRaw && typeof entryRaw === 'object') {
        const e = entryRaw as Record<string, unknown>;
        const defEntry = defaults.poses[id];
        defaults.poses[id] = {
          leftShoulderRotDeg: sanitizeVec3(
            e.leftShoulderRotDeg,
            defEntry.leftShoulderRotDeg,
            -180,
            180
          ),
          rightShoulderRotDeg: sanitizeVec3(
            e.rightShoulderRotDeg,
            defEntry.rightShoulderRotDeg,
            -180,
            180
          ),
          leftElbowRotDeg: sanitizeVec3(e.leftElbowRotDeg, defEntry.leftElbowRotDeg, -180, 180),
          rightElbowRotDeg: sanitizeVec3(
            e.rightElbowRotDeg,
            defEntry.rightElbowRotDeg,
            -180,
            180
          ),
          offsetPos: sanitizeVec3(e.offsetPos, defEntry.offsetPos, -2.5, 2.5),
          offsetRotDeg: sanitizeVec3(e.offsetRotDeg, defEntry.offsetRotDeg, -180, 180),
        };
      }
    }
    if (
      typeof parsed.activePoseId === 'string' &&
      validIds.includes(parsed.activePoseId as DevSocketPoseId)
    ) {
      defaults.activePoseId = parsed.activePoseId as DevSocketPoseId;
    }
  } catch {
    // Ignore storage read errors
  }
  return defaults;
}

function saveDevSocketPoseStateToStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload = {
      activePoseId: devSocketPoseCalibrationState.activePoseId,
      poses: devSocketPoseCalibrationState.poses,
    };
    window.localStorage.setItem(DEV_SOCKET_POSE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

const devSocketPoseCalibrationState: DevSocketPoseCalibrationState =
  loadDevSocketPoseStateFromStorage();

export function getDevSocketPoseState(): DevSocketPoseCalibrationState {
  return devSocketPoseCalibrationState;
}

export function getDevSocketPoseEntry(poseId: DevSocketPoseId): DevSocketPoseCalibrationEntry {
  return devSocketPoseCalibrationState.poses[poseId];
}

export function setDevSocketPoseActiveId(poseId: DevSocketPoseId): void {
  if (devSocketPoseCalibrationState.activePoseId === poseId) return;
  devSocketPoseCalibrationState.activePoseId = poseId;
  saveDevSocketPoseStateToStorage();
  emitChange();
}

export function setDevSocketPosePreviewLocked(locked: boolean): void {
  const next = Boolean(locked);
  if (devSocketPoseCalibrationState.previewLocked === next) return;
  devSocketPoseCalibrationState.previewLocked = next;
  emitChange();
}

export function setDevSocketPoseArmAxis(
  poseId: DevSocketPoseId,
  joint: DevSocketPoseArmJointKey,
  axis: 'x' | 'y' | 'z',
  valueDeg: number
): void {
  const entry = devSocketPoseCalibrationState.poses[poseId];
  if (!entry) return;
  const clamped = Math.round(Math.min(180, Math.max(-180, valueDeg)) * 100) / 100;
  entry[joint][axis] = clamped;
  saveDevSocketPoseStateToStorage();
  emitChange();
}

export function setDevSocketPoseOffsetAxis(
  poseId: DevSocketPoseId,
  field: 'offsetPos' | 'offsetRotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const entry = devSocketPoseCalibrationState.poses[poseId];
  if (!entry) return;
  const clamped =
    field === 'offsetPos'
      ? Math.round(Math.min(2.5, Math.max(-2.5, value)) * 10000) / 10000
      : Math.round(Math.min(180, Math.max(-180, value)) * 100) / 100;
  entry[field][axis] = clamped;
  saveDevSocketPoseStateToStorage();
  emitChange();
}

export function resetDevSocketPoseEntry(poseId: DevSocketPoseId): void {
  const defaults = createDefaultDevSocketPoseState();
  devSocketPoseCalibrationState.poses[poseId] = defaults.poses[poseId];
  saveDevSocketPoseStateToStorage();
  emitChange();
}

export function resetAllDevSocketPoses(): void {
  const defaults = createDefaultDevSocketPoseState();
  devSocketPoseCalibrationState.poses = defaults.poses;
  saveDevSocketPoseStateToStorage();
  emitChange();
}

export function reloadDevSocketPosesFromStorage(): void {
  const loaded = loadDevSocketPoseStateFromStorage();
  devSocketPoseCalibrationState.activePoseId = loaded.activePoseId;
  devSocketPoseCalibrationState.poses = loaded.poses;
  emitChange();
}

export function buildDevSocketPoseExportJson(): string {
  const DEG_TO_RAD = Math.PI / 180;
  const round4 = (n: number) => Math.round(n * 10000) / 10000;
  const toRadVec = (v: DevCalibrationVec3) => ({
    x: round4(v.x * DEG_TO_RAD),
    y: round4(v.y * DEG_TO_RAD),
    z: round4(v.z * DEG_TO_RAD),
  });
  const formattedPoses: Record<string, unknown> = {};
  for (const meta of DEV_SOCKET_POSE_TARGETS) {
    const p = devSocketPoseCalibrationState.poses[meta.id];
    formattedPoses[meta.id] = {
      label: meta.label,
      armsDeg: {
        leftShoulderRotDeg: { ...p.leftShoulderRotDeg },
        rightShoulderRotDeg: { ...p.rightShoulderRotDeg },
        leftElbowRotDeg: { ...p.leftElbowRotDeg },
        rightElbowRotDeg: { ...p.rightElbowRotDeg },
      },
      armsRad: {
        leftShoulderRotRad: toRadVec(p.leftShoulderRotDeg),
        rightShoulderRotRad: toRadVec(p.rightShoulderRotDeg),
        leftElbowRotRad: toRadVec(p.leftElbowRotDeg),
        rightElbowRotRad: toRadVec(p.rightElbowRotDeg),
      },
      offsetPos: {
        posX: round4(p.offsetPos.x),
        posY: round4(p.offsetPos.y),
        posZ: round4(p.offsetPos.z),
      },
      offsetRotDeg: {
        rotX: round4(p.offsetRotDeg.x),
        rotY: round4(p.offsetRotDeg.y),
        rotZ: round4(p.offsetRotDeg.z),
      },
      offsetRotRad: toRadVec(p.offsetRotDeg),
    };
  }
  return JSON.stringify(
    {
      activePoseId: devSocketPoseCalibrationState.activePoseId,
      socketPoses: formattedPoses,
    },
    null,
    2
  );
}

// ============================================================================
// Calibrador Universal de Objetos, Encaixes e Ações (Painel F9 - Data-Driven)
// ============================================================================

export type UniversalCalibrationContextId =
  | '3p_left_hand'
  | '3p_right_hand'
  | '3p_two_hands'
  | '1p_idle'
  | '1p_action_r2';

export interface UniversalCalibrationContextMeta {
  id: UniversalCalibrationContextId;
  label: string;
  shortLabel: string;
  isFirstPerson: boolean;
}

export const UNIVERSAL_CALIBRATION_CONTEXTS: ReadonlyArray<UniversalCalibrationContextMeta> = [
  {
    id: '3p_left_hand',
    label: '3ª Pessoa — Mão Esquerda',
    shortLabel: '3ªP · Mão Esq.',
    isFirstPerson: false,
  },
  {
    id: '3p_right_hand',
    label: '3ª Pessoa — Mão Direita',
    shortLabel: '3ªP · Mão Dir.',
    isFirstPerson: false,
  },
  {
    id: '3p_two_hands',
    label: '3ª Pessoa — Duas Mãos',
    shortLabel: '3ªP · 2 Mãos',
    isFirstPerson: false,
  },
  {
    id: '1p_idle',
    label: '1ª Pessoa — Repouso (Idle)',
    shortLabel: '1ªP · Idle',
    isFirstPerson: true,
  },
  {
    id: '1p_action_r2',
    label: '1ª Pessoa — Ação (R2)',
    shortLabel: '1ªP · Ação R2',
    isFirstPerson: true,
  },
];

export type UniversalItemCategory =
  | 'long_pole'
  | 'hand_tool'
  | 'power_tool'
  | 'gallon'
  | 'bucket'
  | 'cardboard_box'
  | 'spray_bottle'
  | 'generic';

export type UniversalActionPatternId =
  | 'sweep_back_forth'
  | 'lateral_spread'
  | 'continuous_roll'
  | 'vibration_suction'
  | 'tilt_pour';

export interface UniversalActionPatternMeta {
  id: UniversalActionPatternId;
  label: string;
  hint: string;
}

export const UNIVERSAL_ACTION_PATTERNS: ReadonlyArray<UniversalActionPatternMeta> = [
  {
    id: 'sweep_back_forth',
    label: 'Arraste / Vaivém',
    hint: 'Movimento longitudinal de vaivém para frente e para trás (rodos, aspirador).',
  },
  {
    id: 'lateral_spread',
    label: 'Espalhamento Lateral / Espátula',
    hint: 'Arco lateral de desempeno e espalhamento (desempenadeira, espátula, trincha).',
  },
  {
    id: 'continuous_roll',
    label: 'Rotação Contínua / Rolo',
    hint: 'Deslocamento com rotação sincronizada contínua do cilindro (rolo fura-bolhas).',
  },
  {
    id: 'vibration_suction',
    label: 'Vibração / Sucção',
    hint: 'Microvibração de alta frequência com pressão controlada (lixadeira, misturador, vapo).',
  },
  {
    id: 'tilt_pour',
    label: 'Inclinação / Despejo',
    hint: 'Inclinação progressiva controlada para despejo ou abertura (baldes, galões, caixas).',
  },
];

export interface UniversalActionDynamicsConfig {
  pattern: UniversalActionPatternId;
  amplitude: number;
  speed: number;
  workOffsetPos: DevCalibrationVec3;
  workOffsetRotDeg: DevCalibrationVec3;
  smoothing: number;
}

export interface UniversalHeadNeckPose {
  pitch: number;
  yaw: number;
  roll: number;
}

export interface UniversalTorsoPelvisPose {
  torsoPitch: number;
  torsoYaw: number;
  torsoRoll: number;
  pelvisDropY: number;
}

export interface UniversalArmJointsPose {
  shoulder: DevCalibrationVec3;
  elbowFlex: number;
  wrist: DevCalibrationVec3;
}

export interface UniversalHandFingersPose {
  /** Slider rápido de fechamento geral da pegada (0–100%) */
  gripClosePct: number;
  /** Polegar (0–100%) */
  thumbPct: number;
  /** Indicador (0–100%) */
  indexPct: number;
  /** Médio / Anelar / Mínimo (0–100%) */
  middleRingPinkyPct: number;
}

export interface UniversalLegFootPose {
  hipPitch: number;
  hipRoll: number;
  hipYaw: number;
  /** Flexão anatômica do joelho (>= 0°) */
  kneeFlex: number;
  anklePitch: number;
}

export interface UniversalFullBodyPose {
  headNeck: UniversalHeadNeckPose;
  torsoPelvis: UniversalTorsoPelvisPose;
  leftArmJoints: UniversalArmJointsPose;
  rightArmJoints: UniversalArmJointsPose;
  leftFingers: UniversalHandFingersPose;
  rightFingers: UniversalHandFingersPose;
  leftLeg: UniversalLegFootPose;
  rightLeg: UniversalLegFootPose;
}

export type UniversalPosturePresetId =
  | 'neutral'
  | 'squeegee_floor_2h'
  | 'trowel_crouch'
  | 'carry_bucket_gallon'
  | 'industrial_vacuum';

export interface UniversalPosturePresetMeta {
  id: UniversalPosturePresetId;
  label: string;
  shortLabel: string;
  hint: string;
  bodyPose: UniversalFullBodyPose;
}

export type UniversalGizmoTargetId =
  | 'object'
  | 'head'
  | 'torso'
  | 'left_arm'
  | 'right_arm'
  | 'left_forearm'
  | 'right_forearm'
  | 'left_hand'
  | 'right_hand'
  | 'left_leg'
  | 'right_leg';

export type UniversalGizmoMode = 'translate' | 'rotate';

export interface UniversalGizmoTargetMeta {
  id: UniversalGizmoTargetId;
  label: string;
  shortLabel: string;
  recommendedMode: UniversalGizmoMode;
}

export const UNIVERSAL_GIZMO_TARGETS: ReadonlyArray<UniversalGizmoTargetMeta> = [
  { id: 'object', label: 'Ferramenta / Objeto Atual', shortLabel: 'Objeto', recommendedMode: 'translate' },
  { id: 'head', label: 'Cabeça & Pescoço', shortLabel: 'Cabeça', recommendedMode: 'rotate' },
  { id: 'torso', label: 'Tronco & Quadril', shortLabel: 'Tronco', recommendedMode: 'rotate' },
  { id: 'left_arm', label: 'Braço Esquerdo (Ombro)', shortLabel: 'Braço E', recommendedMode: 'rotate' },
  { id: 'right_arm', label: 'Braço Direito (Ombro)', shortLabel: 'Braço D', recommendedMode: 'rotate' },
  { id: 'left_forearm', label: 'Antebraço Esquerdo (Cotovelo)', shortLabel: 'Antebr. E', recommendedMode: 'rotate' },
  { id: 'right_forearm', label: 'Antebraço Direito (Cotovelo)', shortLabel: 'Antebr. D', recommendedMode: 'rotate' },
  { id: 'left_hand', label: 'Mão Esquerda (Pulso / IK)', shortLabel: 'Mão E', recommendedMode: 'rotate' },
  { id: 'right_hand', label: 'Mão Direita (Pulso / IK)', shortLabel: 'Mão D', recommendedMode: 'rotate' },
  { id: 'left_leg', label: 'Perna Esquerda (Quadril)', shortLabel: 'Perna E', recommendedMode: 'rotate' },
  { id: 'right_leg', label: 'Perna Direita (Quadril)', shortLabel: 'Perna D', recommendedMode: 'rotate' },
];

export interface UniversalActionKeyframePose {
  objectPos: DevCalibrationVec3;
  objectRotDeg: DevCalibrationVec3;
  leftArmPos: DevCalibrationVec3;
  leftArmRotDeg: DevCalibrationVec3;
  rightArmPos: DevCalibrationVec3;
  rightArmRotDeg: DevCalibrationVec3;
  bodyPose: UniversalFullBodyPose;
}

export type UniversalEditingKeyframe = 'base' | 'end';

export interface UniversalContextCalibrationEntry {
  objectPos: DevCalibrationVec3;
  objectRotDeg: DevCalibrationVec3;
  objectScale: number;
  leftArmPos: DevCalibrationVec3;
  leftArmRotDeg: DevCalibrationVec3;
  rightArmPos: DevCalibrationVec3;
  rightArmRotDeg: DevCalibrationVec3;
  bodyPose: UniversalFullBodyPose;
  actionDynamics: UniversalActionDynamicsConfig;
  independentPoseOverride?: boolean;
  actionEndPose?: UniversalActionKeyframePose;
}

export type UniversalItemContextMap = Record<
  UniversalCalibrationContextId,
  UniversalContextCalibrationEntry
>;

export interface UniversalCalibratableItemDescriptor {
  id: string;
  label: string;
  category: UniversalItemCategory;
}

export const UNIVERSAL_ITEM_CALIBRATION_STORAGE_KEY = 'epoxipro_universal_item_calibration_v1';

const DEFAULT_PATTERN_BY_CATEGORY: Record<UniversalItemCategory, UniversalActionPatternId> = {
  long_pole: 'sweep_back_forth',
  hand_tool: 'lateral_spread',
  power_tool: 'vibration_suction',
  gallon: 'tilt_pour',
  bucket: 'tilt_pour',
  cardboard_box: 'tilt_pour',
  spray_bottle: 'lateral_spread',
  generic: 'lateral_spread',
};

const SEED_CALIBRATABLE_ITEMS: ReadonlyArray<UniversalCalibratableItemDescriptor> = [
  { id: 'rodo_nivelador', label: 'Rodo Nivelador (Lâmina Lisa)', category: 'long_pole' },
  { id: 'rodo_dentado', label: 'Rodo Dentado (Calibrado 2mm)', category: 'long_pole' },
  { id: 'rolo_quebra_bolhas', label: 'Rolo Fura-Bolhas (Acabamento)', category: 'long_pole' },
  { id: 'rolo_primer', label: 'Rolo de Primer Anti-Gota (23cm)', category: 'long_pole' },
  { id: 'desempenadeira', label: 'Desempenadeira de Aço Inox', category: 'hand_tool' },
  { id: 'espatula_acabamento', label: 'Espátula / Trincha de Acabamento', category: 'hand_tool' },
  { id: 'aspirador', label: 'Aspirador Industrial de Pó', category: 'long_pole' },
  { id: 'orbital_sander', label: 'Lixadeira Orbital Diamantada', category: 'power_tool' },
  { id: 'drill_mixer', label: 'Misturador Elétrico Duplo (Haste)', category: 'power_tool' },
  { id: 'misturador_espiral', label: 'Haste Misturadora Espiral', category: 'hand_tool' },
  { id: 'soprador_termico', label: 'Soprador Térmico Industrial', category: 'power_tool' },
  { id: 'pressure_washer', label: 'Lavadora de Alta Pressão (Vapo)', category: 'power_tool' },
  { id: 'degreaser_bottle', label: 'Borrifador de Desengraxante Químico', category: 'spray_bottle' },
  { id: 'rubber_mallet', label: 'Martelo de Borracha (Teste de Som Oco)', category: 'hand_tool' },
  { id: 'laser_meter', label: 'Trena a Laser Digital', category: 'hand_tool' },
  { id: 'spirit_level', label: 'Régua de Nível de Alumínio', category: 'hand_tool' },
  { id: 'balde_resina', label: 'Galão Resina Epóxi (Componente A)', category: 'gallon' },
  { id: 'catalyst_bottle', label: 'Galão Endurecedor (Componente B)', category: 'gallon' },
  { id: 'primer_gallon', label: 'Galão de Primer Epóxi Selador', category: 'gallon' },
  { id: 'mixing_bucket', label: 'Balde Graduado de Mistura 1 (20L)', category: 'bucket' },
  { id: 'bucket_2', label: 'Balde Graduado Double Potting 2 (20L)', category: 'bucket' },
  { id: 'cardboard_box', label: 'Caixa de Papelão (Entrega / Reposição)', category: 'cardboard_box' },
];

export function inferUniversalItemCategory(itemId: string): UniversalItemCategory {
  const id = itemId.trim().toLowerCase();
  if (id.includes('rodo') || id.includes('rolo') || id.includes('aspirador') || id.includes('vassoura')) {
    return 'long_pole';
  }
  if (id.includes('galao') || id.includes('gallon') || id === 'balde_resina' || id === 'catalyst_bottle') {
    return 'gallon';
  }
  if (id.includes('bucket') || id.includes('balde')) {
    return 'bucket';
  }
  if (id.includes('box') || id.includes('caixa')) {
    return 'cardboard_box';
  }
  if (id.includes('spray') || id.includes('degreaser') || id.includes('borrifador')) {
    return 'spray_bottle';
  }
  if (
    id.includes('sander') ||
    id.includes('drill') ||
    id.includes('mixer') ||
    id.includes('soprador') ||
    id.includes('washer') ||
    id.includes('vapo')
  ) {
    return 'power_tool';
  }
  if (
    id.includes('desempenadeira') ||
    id.includes('espatula') ||
    id.includes('trincha') ||
    id.includes('mallet') ||
    id.includes('laser') ||
    id.includes('level')
  ) {
    return 'hand_tool';
  }
  return 'generic';
}

export function formatDynamicItemLabel(itemId: string): string {
  const clean = itemId.replace(/[_-]+/g, ' ').trim();
  if (!clean) return 'Item Personalizado';
  return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function createDefaultFullBodyPose(): UniversalFullBodyPose {
  return {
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
    leftFingers: {
      gripClosePct: 0,
      thumbPct: 0,
      indexPct: 0,
      middleRingPinkyPct: 0,
    },
    rightFingers: {
      gripClosePct: 0,
      thumbPct: 0,
      indexPct: 0,
      middleRingPinkyPct: 0,
    },
    leftLeg: {
      hipPitch: 0,
      hipRoll: 0,
      hipYaw: 0,
      kneeFlex: 0,
      anklePitch: 0,
    },
    rightLeg: {
      hipPitch: 0,
      hipRoll: 0,
      hipYaw: 0,
      kneeFlex: 0,
      anklePitch: 0,
    },
  };
}

export const UNIVERSAL_POSTURE_PRESETS: ReadonlyArray<UniversalPosturePresetMeta> = [
  {
    id: 'neutral',
    label: 'Neutro (em pé relaxado)',
    shortLabel: 'Neutro',
    hint: 'Em pé relaxado com todas as articulações em repouso anatômico.',
    bodyPose: createDefaultFullBodyPose(),
  },
  {
    id: 'squeegee_floor_2h',
    label: 'Base Rodo / Piso (2 Mãos)',
    shortLabel: 'Base Rodo (2M)',
    hint: 'Tronco inclinado ~18°, joelhos semiflexionados, perna direita à frente e mãos em pegada firme de cabo.',
    bodyPose: {
      headNeck: { pitch: 14, yaw: 0, roll: 0 },
      torsoPelvis: { torsoPitch: 18, torsoYaw: -6, torsoRoll: 0, pelvisDropY: -0.06 },
      leftArmJoints: {
        shoulder: { x: -26, y: 14, z: -8 },
        elbowFlex: 34,
        wrist: { x: -6, y: 8, z: 0 },
      },
      rightArmJoints: {
        shoulder: { x: -32, y: -12, z: 8 },
        elbowFlex: 42,
        wrist: { x: -8, y: -8, z: 0 },
      },
      leftFingers: {
        gripClosePct: 82,
        thumbPct: 75,
        indexPct: 84,
        middleRingPinkyPct: 86,
      },
      rightFingers: {
        gripClosePct: 85,
        thumbPct: 78,
        indexPct: 86,
        middleRingPinkyPct: 88,
      },
      leftLeg: { hipPitch: 12, hipRoll: 6, hipYaw: -8, kneeFlex: 22, anklePitch: -10 },
      rightLeg: { hipPitch: -26, hipRoll: -6, hipYaw: 6, kneeFlex: 30, anklePitch: -6 },
    },
  },
  {
    id: 'trowel_crouch',
    label: 'Desempenadeira / Agachado',
    shortLabel: 'Desempenadeira',
    hint: 'Base mais baixa agachada, tronco inclinado e mão direita em posição de espalhamento rente ao piso.',
    bodyPose: {
      headNeck: { pitch: 18, yaw: -4, roll: 0 },
      torsoPelvis: { torsoPitch: 34, torsoYaw: -10, torsoRoll: 4, pelvisDropY: -0.26 },
      leftArmJoints: {
        shoulder: { x: -24, y: 18, z: -14 },
        elbowFlex: 48,
        wrist: { x: 8, y: 6, z: 0 },
      },
      rightArmJoints: {
        shoulder: { x: -52, y: -16, z: 10 },
        elbowFlex: 28,
        wrist: { x: -18, y: -12, z: 8 },
      },
      leftFingers: {
        gripClosePct: 35,
        thumbPct: 30,
        indexPct: 35,
        middleRingPinkyPct: 40,
      },
      rightFingers: {
        gripClosePct: 88,
        thumbPct: 82,
        indexPct: 90,
        middleRingPinkyPct: 90,
      },
      leftLeg: { hipPitch: -54, hipRoll: 10, hipYaw: -10, kneeFlex: 74, anklePitch: -22 },
      rightLeg: { hipPitch: -62, hipRoll: -10, hipYaw: 8, kneeFlex: 82, anklePitch: -20 },
    },
  },
  {
    id: 'carry_bucket_gallon',
    label: 'Carregar Balde / Galão',
    shortLabel: 'Balde / Galão',
    hint: 'Postura firme de transporte com contrapeso leve e dedos fechados na alça lateral.',
    bodyPose: {
      headNeck: { pitch: 4, yaw: 0, roll: 0 },
      torsoPelvis: { torsoPitch: 5, torsoYaw: 0, torsoRoll: -4, pelvisDropY: -0.02 },
      leftArmJoints: {
        shoulder: { x: -8, y: 6, z: -10 },
        elbowFlex: 16,
        wrist: { x: 0, y: 0, z: 0 },
      },
      rightArmJoints: {
        shoulder: { x: -10, y: -4, z: 12 },
        elbowFlex: 20,
        wrist: { x: 6, y: -4, z: -6 },
      },
      leftFingers: {
        gripClosePct: 70,
        thumbPct: 65,
        indexPct: 72,
        middleRingPinkyPct: 75,
      },
      rightFingers: {
        gripClosePct: 94,
        thumbPct: 88,
        indexPct: 95,
        middleRingPinkyPct: 96,
      },
      leftLeg: { hipPitch: -6, hipRoll: 6, hipYaw: -5, kneeFlex: 12, anklePitch: -5 },
      rightLeg: { hipPitch: -8, hipRoll: -6, hipYaw: 5, kneeFlex: 14, anklePitch: -5 },
    },
  },
  {
    id: 'industrial_vacuum',
    label: 'Aspirador Industrial',
    shortLabel: 'Aspirador',
    hint: 'Pegada de mangueira/tubo com base estável e leve rotação de tronco.',
    bodyPose: {
      headNeck: { pitch: 12, yaw: -3, roll: 0 },
      torsoPelvis: { torsoPitch: 12, torsoYaw: -8, torsoRoll: 0, pelvisDropY: -0.04 },
      leftArmJoints: {
        shoulder: { x: -28, y: 22, z: -12 },
        elbowFlex: 46,
        wrist: { x: -4, y: 14, z: 0 },
      },
      rightArmJoints: {
        shoulder: { x: -22, y: -10, z: 12 },
        elbowFlex: 54,
        wrist: { x: -10, y: -8, z: 4 },
      },
      leftFingers: {
        gripClosePct: 78,
        thumbPct: 74,
        indexPct: 80,
        middleRingPinkyPct: 82,
      },
      rightFingers: {
        gripClosePct: 86,
        thumbPct: 82,
        indexPct: 88,
        middleRingPinkyPct: 88,
      },
      leftLeg: { hipPitch: 8, hipRoll: 8, hipYaw: -8, kneeFlex: 18, anklePitch: -8 },
      rightLeg: { hipPitch: -18, hipRoll: -8, hipYaw: 6, kneeFlex: 22, anklePitch: -6 },
    },
  },
];

function cloneFullBodyPose(pose: UniversalFullBodyPose): UniversalFullBodyPose {
  return {
    headNeck: { ...pose.headNeck },
    torsoPelvis: { ...pose.torsoPelvis },
    leftArmJoints: {
      shoulder: { ...pose.leftArmJoints.shoulder },
      elbowFlex: pose.leftArmJoints.elbowFlex,
      wrist: { ...pose.leftArmJoints.wrist },
    },
    rightArmJoints: {
      shoulder: { ...pose.rightArmJoints.shoulder },
      elbowFlex: pose.rightArmJoints.elbowFlex,
      wrist: { ...pose.rightArmJoints.wrist },
    },
    leftFingers: { ...pose.leftFingers },
    rightFingers: { ...pose.rightFingers },
    leftLeg: { ...pose.leftLeg },
    rightLeg: { ...pose.rightLeg },
  };
}

function sanitizeRange(val: unknown, fb: number, min: number, max: number, precision = 100): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fb;
  const clamped = Math.round(Math.min(max, Math.max(min, n)) * precision) / precision;
  return Object.is(clamped, -0) ? 0 : clamped;
}

function sanitizeFullBodyPose(
  raw: unknown,
  fallback: UniversalFullBodyPose
): UniversalFullBodyPose {
  if (!raw || typeof raw !== 'object') {
    return cloneFullBodyPose(fallback);
  }
  const obj = raw as Record<string, unknown>;
  const hn = (obj.headNeck ?? {}) as Record<string, unknown>;
  const tp = (obj.torsoPelvis ?? {}) as Record<string, unknown>;
  const la = (obj.leftArmJoints ?? {}) as Record<string, unknown>;
  const ra = (obj.rightArmJoints ?? {}) as Record<string, unknown>;
  const lf = (obj.leftFingers ?? {}) as Record<string, unknown>;
  const rf = (obj.rightFingers ?? {}) as Record<string, unknown>;
  const ll = (obj.leftLeg ?? {}) as Record<string, unknown>;
  const rl = (obj.rightLeg ?? {}) as Record<string, unknown>;

  return {
    headNeck: {
      pitch: sanitizeRange(hn.pitch, fallback.headNeck.pitch, -60, 60),
      yaw: sanitizeRange(hn.yaw, fallback.headNeck.yaw, -75, 75),
      roll: sanitizeRange(hn.roll, fallback.headNeck.roll, -45, 45),
    },
    torsoPelvis: {
      torsoPitch: sanitizeRange(tp.torsoPitch, fallback.torsoPelvis.torsoPitch, -35, 65),
      torsoYaw: sanitizeRange(tp.torsoYaw, fallback.torsoPelvis.torsoYaw, -60, 60),
      torsoRoll: sanitizeRange(tp.torsoRoll, fallback.torsoPelvis.torsoRoll, -40, 40),
      pelvisDropY: sanitizeRange(tp.pelvisDropY, fallback.torsoPelvis.pelvisDropY, -0.45, 0.25, 10000),
    },
    leftArmJoints: {
      shoulder: sanitizeVec3(la.shoulder, fallback.leftArmJoints.shoulder, -180, 180),
      elbowFlex: sanitizeRange(la.elbowFlex, fallback.leftArmJoints.elbowFlex, 0, 145),
      wrist: sanitizeVec3(la.wrist, fallback.leftArmJoints.wrist, -120, 120),
    },
    rightArmJoints: {
      shoulder: sanitizeVec3(ra.shoulder, fallback.rightArmJoints.shoulder, -180, 180),
      elbowFlex: sanitizeRange(ra.elbowFlex, fallback.rightArmJoints.elbowFlex, 0, 145),
      wrist: sanitizeVec3(ra.wrist, fallback.rightArmJoints.wrist, -120, 120),
    },
    leftFingers: {
      gripClosePct: sanitizeRange(lf.gripClosePct, fallback.leftFingers.gripClosePct, 0, 100, 10),
      thumbPct: sanitizeRange(lf.thumbPct, fallback.leftFingers.thumbPct, 0, 100, 10),
      indexPct: sanitizeRange(lf.indexPct, fallback.leftFingers.indexPct, 0, 100, 10),
      middleRingPinkyPct: sanitizeRange(lf.middleRingPinkyPct, fallback.leftFingers.middleRingPinkyPct, 0, 100, 10),
    },
    rightFingers: {
      gripClosePct: sanitizeRange(rf.gripClosePct, fallback.rightFingers.gripClosePct, 0, 100, 10),
      thumbPct: sanitizeRange(rf.thumbPct, fallback.rightFingers.thumbPct, 0, 100, 10),
      indexPct: sanitizeRange(rf.indexPct, fallback.rightFingers.indexPct, 0, 100, 10),
      middleRingPinkyPct: sanitizeRange(rf.middleRingPinkyPct, fallback.rightFingers.middleRingPinkyPct, 0, 100, 10),
    },
    leftLeg: {
      hipPitch: sanitizeRange(ll.hipPitch, fallback.leftLeg.hipPitch, -110, 70),
      hipRoll: sanitizeRange(ll.hipRoll, fallback.leftLeg.hipRoll, -45, 45),
      hipYaw: sanitizeRange(ll.hipYaw, fallback.leftLeg.hipYaw, -45, 45),
      kneeFlex: sanitizeRange(ll.kneeFlex, fallback.leftLeg.kneeFlex, 0, 140),
      anklePitch: sanitizeRange(ll.anklePitch, fallback.leftLeg.anklePitch, -45, 45),
    },
    rightLeg: {
      hipPitch: sanitizeRange(rl.hipPitch, fallback.rightLeg.hipPitch, -110, 70),
      hipRoll: sanitizeRange(rl.hipRoll, fallback.rightLeg.hipRoll, -45, 45),
      hipYaw: sanitizeRange(rl.hipYaw, fallback.rightLeg.hipYaw, -45, 45),
      kneeFlex: sanitizeRange(rl.kneeFlex, fallback.rightLeg.kneeFlex, 0, 140),
      anklePitch: sanitizeRange(rl.anklePitch, fallback.rightLeg.anklePitch, -45, 45),
    },
  };
}

export function createCategoryDefaultContextEntry(
  category: UniversalItemCategory,
  contextId: UniversalCalibrationContextId,
  itemId?: string
): UniversalContextCalibrationEntry {
  const defaultPattern: UniversalActionPatternId =
    itemId === 'rolo_quebra_bolhas'
      ? 'continuous_roll'
      : itemId === 'aspirador'
        ? 'sweep_back_forth'
        : DEFAULT_PATTERN_BY_CATEGORY[category] ?? 'lateral_spread';

  const isActionCtx = contextId === '1p_action_r2';
  const isHeatGunFp =
    itemId === 'soprador_termico' &&
    (contextId === '1p_idle' || contextId === '1p_action_r2');
  const isHeatGun3pRight =
    itemId === 'soprador_termico' &&
    contextId === '3p_right_hand';
  const isBucket2TwoHands =
    itemId === 'bucket_2' &&
    contextId === '3p_two_hands';
  const isBucket2RightHand =
    itemId === 'bucket_2' &&
    contextId === '3p_right_hand';
  const isRoloPrimerRightHand =
    itemId === 'rolo_primer' &&
    contextId === '3p_right_hand';
  const isRoloPrimerTwoHands =
    itemId === 'rolo_primer' &&
    contextId === '3p_two_hands';

  if (isRoloPrimerRightHand) {
    return {
      objectPos: { x: 0.581, y: 0.1476, z: -0.4305 },
      objectRotDeg: { x: 75.69, y: 24.2, z: -125.43 },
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
          wrist: { x: -25.6, y: -1.08, z: -13.21 },
        },
        leftFingers: { gripClosePct: 0, thumbPct: 0, indexPct: 0, middleRingPinkyPct: 0 },
        rightFingers: { gripClosePct: 0, thumbPct: 0, indexPct: 0, middleRingPinkyPct: 0 },
        leftLeg: { hipPitch: 0, hipRoll: 0, hipYaw: 0, kneeFlex: 0, anklePitch: 0 },
        rightLeg: { hipPitch: 0, hipRoll: 0, hipYaw: 0, kneeFlex: 0, anklePitch: 0 },
      },
      actionDynamics: {
        pattern: 'sweep_back_forth',
        amplitude: 1,
        speed: 1,
        workOffsetPos: { x: 0, y: 0, z: 0 },
        workOffsetRotDeg: { x: 0, y: 0, z: 0 },
        smoothing: 0.85,
      },
      independentPoseOverride: true,
    };
  }

  if (isRoloPrimerTwoHands) {
    return {
      objectPos: { x: -0.231, y: -0.259, z: -0.2453 },
      objectRotDeg: { x: -160.91, y: 33, z: 40.5 },
      objectScale: 1.27,
      leftArmPos: { x: -1.9627, y: -0.8132, z: 0.5628 },
      leftArmRotDeg: { x: -36, y: 48.5, z: 0 },
      rightArmPos: { x: 1.406, y: -0.1657, z: 1.1285 },
      rightArmRotDeg: { x: 3.5, y: 118, z: -28.5 },
      bodyPose: {
        headNeck: { pitch: -3, yaw: 0, roll: -4 },
        torsoPelvis: { torsoPitch: 40.15, torsoYaw: 57, torsoRoll: 19.5, pelvisDropY: 0.25 },
        leftArmJoints: {
          shoulder: { x: -69.5, y: -159.5, z: -180 },
          elbowFlex: 47,
          wrist: { x: 29.5, y: 11, z: 18.5 },
        },
        rightArmJoints: {
          shoulder: { x: 1.97, y: 7.99, z: 1 },
          elbowFlex: 0,
          wrist: { x: 4.52, y: -0.09, z: 8.79 },
        },
        leftFingers: { gripClosePct: 4, thumbPct: 8, indexPct: 2, middleRingPinkyPct: 2.1 },
        rightFingers: { gripClosePct: 1, thumbPct: 2, indexPct: 1, middleRingPinkyPct: 0 },
        leftLeg: { hipPitch: 23.5, hipRoll: -27, hipYaw: -42, kneeFlex: 2, anklePitch: 2.5 },
        rightLeg: { hipPitch: -6.77, hipRoll: 2.5, hipYaw: 1, kneeFlex: 2, anklePitch: 3 },
      },
      actionDynamics: {
        pattern: 'sweep_back_forth',
        amplitude: 1.05,
        speed: 0.58,
        workOffsetPos: { x: -0.01, y: 0, z: -0.005 },
        workOffsetRotDeg: { x: 0, y: 0, z: 0 },
        smoothing: 0.86,
      },
      independentPoseOverride: true,
      actionEndPose: {
        objectPos: { x: -0.231, y: -0.259, z: -0.2453 },
        objectRotDeg: { x: -160.91, y: 33, z: 40.5 },
        leftArmPos: { x: -1.9627, y: -0.8132, z: 0.5628 },
        leftArmRotDeg: { x: -36, y: 48.5, z: 0 },
        rightArmPos: { x: 1.406, y: -0.1657, z: 1.1285 },
        rightArmRotDeg: { x: 3.5, y: 118, z: -28.5 },
        bodyPose: {
          headNeck: { pitch: -3, yaw: 0, roll: -4 },
          torsoPelvis: { torsoPitch: 30, torsoYaw: 64, torsoRoll: 21, pelvisDropY: 0.23 },
          leftArmJoints: {
            shoulder: { x: -69.5, y: -159.5, z: -180 },
            elbowFlex: 47,
            wrist: { x: 29.5, y: 11, z: 18.5 },
          },
          rightArmJoints: {
            shoulder: { x: 1.97, y: 7.99, z: 1 },
            elbowFlex: 0,
            wrist: { x: 4.52, y: -0.09, z: 8.79 },
          },
          leftFingers: { gripClosePct: 4, thumbPct: 8, indexPct: 2, middleRingPinkyPct: 2.1 },
          rightFingers: { gripClosePct: 1, thumbPct: 2, indexPct: 1, middleRingPinkyPct: 0 },
          leftLeg: { hipPitch: 23.5, hipRoll: -27, hipYaw: -42, kneeFlex: 2, anklePitch: 2.5 },
          rightLeg: { hipPitch: -6.77, hipRoll: 2.5, hipYaw: 1, kneeFlex: 2, anklePitch: 3 },
        },
      },
    };
  }

  const defaultPose = createDefaultFullBodyPose();
  if (isBucket2TwoHands) {
    defaultPose.torsoPelvis = { torsoPitch: 12, torsoYaw: 1, torsoRoll: 0, pelvisDropY: 0 };
    defaultPose.leftFingers = { gripClosePct: 9.3, thumbPct: 9, indexPct: 17, middleRingPinkyPct: 2 };
    defaultPose.rightFingers = { gripClosePct: 1.3, thumbPct: 1.8, indexPct: 2, middleRingPinkyPct: 0 };
  } else if (isBucket2RightHand) {
    defaultPose.rightFingers = { gripClosePct: 7, thumbPct: 6.4, indexPct: 7, middleRingPinkyPct: 7.3 };
  }

  return {
    objectPos: isHeatGunFp
      ? { x: 0.03, y: -0.05, z: -0.04 }
      : isHeatGun3pRight
        ? { x: -0.020, y: 0.012, z: 0.088 }
        : isBucket2TwoHands
          ? { x: -0.035, y: 0, z: -0.08 }
          : isBucket2RightHand
            ? { x: -0.115, y: -0.05, z: 0 }
            : { x: 0, y: 0, z: 0 },
    objectRotDeg: isHeatGun3pRight
      ? { x: 4, y: 2, z: 0 }
      : { x: 0, y: 0, z: 0 },
    objectScale: isHeatGunFp ? 0.56 : isHeatGun3pRight ? 0.88 : 1,
    leftArmPos: isBucket2TwoHands ? { x: -0.045, y: 0.03, z: 0.064 } : { x: 0, y: 0, z: 0 },
    leftArmRotDeg: isBucket2TwoHands ? { x: -7, y: -46, z: -3 } : { x: 0, y: 0, z: 0 },
    rightArmPos: isBucket2TwoHands
      ? { x: 0.03, y: 0.01, z: 0.084 }
      : isBucket2RightHand
        ? { x: 0.04, y: -0.055, z: -0.075 }
        : { x: 0, y: 0, z: 0 },
    rightArmRotDeg: isBucket2TwoHands
      ? { x: 6, y: 49.5, z: -17 }
      : isBucket2RightHand
        ? { x: -5, y: -3, z: -2 }
        : { x: 0, y: 0, z: 0 },
    bodyPose: defaultPose,
    actionDynamics: {
      pattern: defaultPattern,
      amplitude: 1.0,
      speed: 1.0,
      workOffsetPos: { x: 0, y: isActionCtx && category === 'hand_tool' ? -0.01 : 0, z: 0 },
      workOffsetRotDeg: { x: 0, y: 0, z: 0 },
      smoothing: 0.85,
    },
    independentPoseOverride: false,
  };
}

export function createCategoryDefaultItemContextMap(
  category: UniversalItemCategory,
  itemId?: string
): UniversalItemContextMap {
  return {
    '3p_left_hand': createCategoryDefaultContextEntry(category, '3p_left_hand', itemId),
    '3p_right_hand': createCategoryDefaultContextEntry(category, '3p_right_hand', itemId),
    '3p_two_hands': createCategoryDefaultContextEntry(category, '3p_two_hands', itemId),
    '1p_idle': createCategoryDefaultContextEntry(category, '1p_idle', itemId),
    '1p_action_r2': createCategoryDefaultContextEntry(category, '1p_action_r2', itemId),
  };
}

const dynamicItemCatalog = new Map<string, UniversalCalibratableItemDescriptor>();
for (const seed of SEED_CALIBRATABLE_ITEMS) {
  dynamicItemCatalog.set(seed.id, { ...seed });
}

export const itemCalibrationRegistry: Record<string, UniversalItemContextMap> = {};
for (const seed of SEED_CALIBRATABLE_ITEMS) {
  itemCalibrationRegistry[seed.id] = createCategoryDefaultItemContextMap(seed.category, seed.id);
}

export interface UniversalCalibratorRuntimeState {
  activeItemId: string;
  activeContextId: UniversalCalibrationContextId;
  liveContextPreview: boolean;
  simulateActionR2: boolean;
  panelOpen: boolean;
  gizmoTarget: UniversalGizmoTargetId;
  gizmoMode: UniversalGizmoMode;
  isGizmoDragging: boolean;
  editingKeyframe: UniversalEditingKeyframe;
  devActionPhaseOverride: number | null;
}

const universalRuntimeState: UniversalCalibratorRuntimeState = {
  activeItemId: 'rodo_nivelador',
  activeContextId: '1p_action_r2',
  liveContextPreview: false,
  simulateActionR2: false,
  panelOpen: false,
  gizmoTarget: 'object',
  gizmoMode: 'translate',
  isGizmoDragging: false,
  editingKeyframe: 'base',
  devActionPhaseOverride: null,
};

function cloneActionKeyframeFromEntry(
  entry: UniversalContextCalibrationEntry
): UniversalActionKeyframePose {
  return {
    objectPos: { ...entry.objectPos },
    objectRotDeg: { ...entry.objectRotDeg },
    leftArmPos: { ...entry.leftArmPos },
    leftArmRotDeg: { ...entry.leftArmRotDeg },
    rightArmPos: { ...entry.rightArmPos },
    rightArmRotDeg: { ...entry.rightArmRotDeg },
    bodyPose: cloneFullBodyPose(entry.bodyPose),
  };
}

function sanitizeActionKeyframePose(
  raw: unknown,
  fallback: UniversalContextCalibrationEntry
): UniversalActionKeyframePose | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    objectPos: sanitizeVec3(obj.objectPos, fallback.objectPos, -2.5, 2.5),
    objectRotDeg: sanitizeVec3(obj.objectRotDeg, fallback.objectRotDeg, -180, 180),
    leftArmPos: sanitizeVec3(obj.leftArmPos, fallback.leftArmPos, -2.0, 2.0),
    leftArmRotDeg: sanitizeVec3(obj.leftArmRotDeg, fallback.leftArmRotDeg, -180, 180),
    rightArmPos: sanitizeVec3(obj.rightArmPos, fallback.rightArmPos, -2.0, 2.0),
    rightArmRotDeg: sanitizeVec3(obj.rightArmRotDeg, fallback.rightArmRotDeg, -180, 180),
    bodyPose: sanitizeFullBodyPose(obj.bodyPose, fallback.bodyPose),
  };
}

function sanitizeContextEntry(
  raw: unknown,
  fallback: UniversalContextCalibrationEntry
): UniversalContextCalibrationEntry {
  if (!raw || typeof raw !== 'object') {
    return JSON.parse(JSON.stringify(fallback)) as UniversalContextCalibrationEntry;
  }
  const obj = raw as Record<string, unknown>;
  const rawDyn = (obj.actionDynamics ?? {}) as Record<string, unknown>;
  const validPatterns: UniversalActionPatternId[] = [
    'sweep_back_forth',
    'lateral_spread',
    'continuous_roll',
    'vibration_suction',
    'tilt_pour',
  ];
  const pattern: UniversalActionPatternId =
    typeof rawDyn.pattern === 'string' &&
    validPatterns.includes(rawDyn.pattern as UniversalActionPatternId)
      ? (rawDyn.pattern as UniversalActionPatternId)
      : fallback.actionDynamics.pattern;

  const scaleVal = Number(obj.objectScale);
  const ampVal = Number(rawDyn.amplitude);
  const speedVal = Number(rawDyn.speed);
  const smoothVal = Number(rawDyn.smoothing);

  return {
    objectPos: sanitizeVec3(obj.objectPos, fallback.objectPos, -2.5, 2.5),
    objectRotDeg: sanitizeVec3(obj.objectRotDeg, fallback.objectRotDeg, -180, 180),
    objectScale: Number.isFinite(scaleVal)
      ? Math.round(Math.min(2.5, Math.max(0.25, scaleVal)) * 1000) / 1000
      : fallback.objectScale,
    leftArmPos: sanitizeVec3(obj.leftArmPos, fallback.leftArmPos, -2.0, 2.0),
    leftArmRotDeg: sanitizeVec3(obj.leftArmRotDeg, fallback.leftArmRotDeg, -180, 180),
    rightArmPos: sanitizeVec3(obj.rightArmPos, fallback.rightArmPos, -2.0, 2.0),
    rightArmRotDeg: sanitizeVec3(obj.rightArmRotDeg, fallback.rightArmRotDeg, -180, 180),
    bodyPose: sanitizeFullBodyPose(obj.bodyPose, fallback.bodyPose),
    actionDynamics: {
      pattern,
      amplitude: Number.isFinite(ampVal)
        ? Math.round(Math.min(2.5, Math.max(0, ampVal)) * 1000) / 1000
        : fallback.actionDynamics.amplitude,
      speed: Number.isFinite(speedVal)
        ? Math.round(Math.min(3.0, Math.max(0.1, speedVal)) * 1000) / 1000
        : fallback.actionDynamics.speed,
      workOffsetPos: sanitizeVec3(
        rawDyn.workOffsetPos,
        fallback.actionDynamics.workOffsetPos,
        -2.0,
        2.0
      ),
      workOffsetRotDeg: sanitizeVec3(
        rawDyn.workOffsetRotDeg,
        fallback.actionDynamics.workOffsetRotDeg,
        -180,
        180
      ),
      smoothing: Number.isFinite(smoothVal)
        ? Math.round(Math.min(1.0, Math.max(0.05, smoothVal)) * 1000) / 1000
        : fallback.actionDynamics.smoothing,
    },
    independentPoseOverride: Boolean(obj.independentPoseOverride),
    ...(obj.actionEndPose && typeof obj.actionEndPose === 'object'
      ? { actionEndPose: sanitizeActionKeyframePose(obj.actionEndPose, fallback) }
      : {}),
  };
}

function loadUniversalCalibrationFromStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(UNIVERSAL_ITEM_CALIBRATION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return;

    const rawCatalog = parsed.catalog as Record<string, UniversalCalibratableItemDescriptor> | undefined;
    if (rawCatalog && typeof rawCatalog === 'object') {
      for (const [id, desc] of Object.entries(rawCatalog)) {
        if (id && desc && typeof desc === 'object') {
          const cat = desc.category || inferUniversalItemCategory(id);
          dynamicItemCatalog.set(id, {
            id,
            label: typeof desc.label === 'string' && desc.label ? desc.label : formatDynamicItemLabel(id),
            category: cat,
          });
        }
      }
    }

    const needsHeatGun3pMigration = parsed.heatGun3pPivotV4 !== true;
    const needsBucket2TwoHandsMigration = parsed.bucket2TwoHandsPivotV1 !== true;
    const needsBucket2RightHandMigration = parsed.bucket2RightHandPivotV1 !== true;
    const needsRoloPrimerTwoHandsMigration = parsed.roloPrimerTwoHandsPivotV1 !== true;
    const needsRoloPrimerIndependentPoseMigration = parsed.roloPrimerIndependentPoseV12 !== true;
    let migratedHeatGun3p = false;
    let migratedBucket2TwoHands = false;
    let migratedBucket2RightHand = false;
    let migratedRoloPrimerTwoHands = false;
    let migratedRoloPrimerIndependentPose = false;

    const rawRegistry = (parsed.registry ?? parsed.itemCalibrationRegistry ?? parsed) as Record<
      string,
      unknown
    >;
    if (rawRegistry && typeof rawRegistry === 'object') {
      const validContexts: UniversalCalibrationContextId[] = [
        '3p_left_hand',
        '3p_right_hand',
        '3p_two_hands',
        '1p_idle',
        '1p_action_r2',
      ];
      for (const [itemId, ctxMapRaw] of Object.entries(rawRegistry)) {
        if (
          !itemId ||
          itemId === 'activeItemId' ||
          itemId === 'activeContextId' ||
          itemId === 'catalog' ||
          itemId === 'registry' ||
          itemId === 'heatGun3pPivotV2' ||
          itemId === 'heatGun3pPivotV3' ||
          itemId === 'heatGun3pPivotV4' ||
          itemId === 'bucket2TwoHandsPivotV1' ||
          itemId === 'bucket2RightHandPivotV1' ||
          itemId === 'roloPrimerTwoHandsPivotV1' ||
          itemId === 'roloPrimerIndependentPoseV3' ||
          itemId === 'roloPrimerIndependentPoseV4' ||
          itemId === 'roloPrimerIndependentPoseV5' ||
          itemId === 'roloPrimerIndependentPoseV6' ||
          itemId === 'roloPrimerIndependentPoseV7' ||
          itemId === 'roloPrimerIndependentPoseV8' ||
          itemId === 'roloPrimerIndependentPoseV9' ||
          itemId === 'roloPrimerIndependentPoseV10' ||
          itemId === 'roloPrimerIndependentPoseV11' ||
          itemId === 'roloPrimerIndependentPoseV12' ||
          !ctxMapRaw ||
          typeof ctxMapRaw !== 'object'
        ) {
          continue;
        }
        const existingDesc = dynamicItemCatalog.get(itemId);
        const category = existingDesc?.category ?? inferUniversalItemCategory(itemId);
        if (!existingDesc) {
          dynamicItemCatalog.set(itemId, {
            id: itemId,
            label: formatDynamicItemLabel(itemId),
            category,
          });
        }
        const defaults = createCategoryDefaultItemContextMap(category, itemId);
        const itemObj = ctxMapRaw as Record<string, unknown>;
        const shouldResetHeatGun3p = itemId === 'soprador_termico' && needsHeatGun3pMigration;
        const shouldResetBucket2TwoHands = itemId === 'bucket_2' && needsBucket2TwoHandsMigration;
        const shouldResetBucket2RightHand = itemId === 'bucket_2' && needsBucket2RightHandMigration;
        const shouldResetRoloPrimerTwoHands = itemId === 'rolo_primer' && needsRoloPrimerTwoHandsMigration;
        const shouldResetRoloPrimerIndependentPose =
          itemId === 'rolo_primer' && needsRoloPrimerIndependentPoseMigration;
        if (shouldResetHeatGun3p) {
          migratedHeatGun3p = true;
        }
        if (shouldResetBucket2TwoHands) {
          migratedBucket2TwoHands = true;
        }
        if (shouldResetBucket2RightHand) {
          migratedBucket2RightHand = true;
        }
        if (shouldResetRoloPrimerTwoHands) {
          migratedRoloPrimerTwoHands = true;
        }
        if (shouldResetRoloPrimerIndependentPose) {
          migratedRoloPrimerIndependentPose = true;
        }
        itemCalibrationRegistry[itemId] = {
          '3p_left_hand': sanitizeContextEntry(itemObj['3p_left_hand'], defaults['3p_left_hand']),
          '3p_right_hand':
            shouldResetHeatGun3p || shouldResetBucket2RightHand
              ? defaults['3p_right_hand']
              : sanitizeContextEntry(itemObj['3p_right_hand'], defaults['3p_right_hand']),
          '3p_two_hands':
            shouldResetBucket2TwoHands ||
            shouldResetRoloPrimerTwoHands ||
            shouldResetRoloPrimerIndependentPose
              ? defaults['3p_two_hands']
              : sanitizeContextEntry(itemObj['3p_two_hands'], defaults['3p_two_hands']),
          '1p_idle': sanitizeContextEntry(itemObj['1p_idle'], defaults['1p_idle']),
          '1p_action_r2': sanitizeContextEntry(itemObj['1p_action_r2'], defaults['1p_action_r2']),
        };
      }
    }

    if (typeof parsed.activeItemId === 'string' && dynamicItemCatalog.has(parsed.activeItemId)) {
      universalRuntimeState.activeItemId = parsed.activeItemId;
    }
    const validContexts: UniversalCalibrationContextId[] = [
      '3p_left_hand',
      '3p_right_hand',
      '3p_two_hands',
      '1p_idle',
      '1p_action_r2',
    ];
    if (
      typeof parsed.activeContextId === 'string' &&
      validContexts.includes(parsed.activeContextId as UniversalCalibrationContextId)
    ) {
      universalRuntimeState.activeContextId = parsed.activeContextId as UniversalCalibrationContextId;
    }

    if (
      migratedHeatGun3p ||
      migratedBucket2TwoHands ||
      migratedBucket2RightHand ||
      migratedRoloPrimerTwoHands ||
      migratedRoloPrimerIndependentPose
    ) {
      saveUniversalCalibrationToStorage();
    }
  } catch {
    // Ignore malformed storage
  }
}

loadUniversalCalibrationFromStorage();

function saveUniversalCalibrationToStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const catalogObj: Record<string, UniversalCalibratableItemDescriptor> = {};
    for (const [id, desc] of dynamicItemCatalog.entries()) {
      catalogObj[id] = desc;
    }
    const payload = {
      heatGun3pPivotV4: true,
      bucket2TwoHandsPivotV1: true,
      bucket2RightHandPivotV1: true,
      roloPrimerTwoHandsPivotV1: true,
      roloPrimerIndependentPoseV12: true,
      activeItemId: universalRuntimeState.activeItemId,
      activeContextId: universalRuntimeState.activeContextId,
      catalog: catalogObj,
      registry: itemCalibrationRegistry,
    };
    window.localStorage.setItem(UNIVERSAL_ITEM_CALIBRATION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Registra dinamicamente qualquer item interativo (existente ou novo adicionado futuramente,
 * ex.: espátula, trincha, rolo especial) e inicializa seus 5 contextos herdando o padrão seguro da sua categoria.
 */
export function registerUniversalCalibratableItem(
  itemId: string,
  options?: { label?: string; category?: UniversalItemCategory }
): UniversalCalibratableItemDescriptor {
  const cleanId = String(itemId || '').trim();
  if (!cleanId) {
    return dynamicItemCatalog.get('rodo_nivelador')!;
  }
  const existing = dynamicItemCatalog.get(cleanId);
  const category = options?.category ?? existing?.category ?? inferUniversalItemCategory(cleanId);
  const label = options?.label ?? existing?.label ?? formatDynamicItemLabel(cleanId);
  const descriptor: UniversalCalibratableItemDescriptor = {
    id: cleanId,
    label,
    category,
  };
  const isNew = !existing;
  dynamicItemCatalog.set(cleanId, descriptor);
  if (!itemCalibrationRegistry[cleanId]) {
    itemCalibrationRegistry[cleanId] = createCategoryDefaultItemContextMap(category, cleanId);
  }
  if (isNew) {
    saveUniversalCalibrationToStorage();
    emitChange();
  }
  return descriptor;
}

export function getUniversalCalibratableItems(): ReadonlyArray<UniversalCalibratableItemDescriptor> {
  return Array.from(dynamicItemCatalog.values());
}

export function getUniversalCalibratorState(): UniversalCalibratorRuntimeState {
  return universalRuntimeState;
}

export type UniversalInterpolatedEntryResolver = (
  itemId: string,
  contextId: UniversalCalibrationContextId
) => UniversalContextCalibrationEntry | null;

let activeInterpolatedEntryResolver: UniversalInterpolatedEntryResolver | null = null;

export function registerUniversalInterpolatedEntryResolver(
  resolver: UniversalInterpolatedEntryResolver | null
): void {
  activeInterpolatedEntryResolver = resolver;
}

function getRawUniversalEntry(
  itemId: string,
  contextId: UniversalCalibrationContextId
): UniversalContextCalibrationEntry {
  const cleanId = String(itemId || '').trim();
  if (!itemCalibrationRegistry[cleanId]) {
    const desc = registerUniversalCalibratableItem(cleanId);
    itemCalibrationRegistry[cleanId] = createCategoryDefaultItemContextMap(desc.category, cleanId);
  }
  return itemCalibrationRegistry[cleanId][contextId];
}

export function getRawUniversalItemContextCalibration(
  itemId: string,
  contextId: UniversalCalibrationContextId
): UniversalContextCalibrationEntry {
  return getRawUniversalEntry(itemId, contextId);
}

const _editingEndViewFallback = createDefaultFullBodyPose();
const _editingEndView: UniversalContextCalibrationEntry = {
  objectPos: { x: 0, y: 0, z: 0 },
  objectRotDeg: { x: 0, y: 0, z: 0 },
  objectScale: 1,
  leftArmPos: { x: 0, y: 0, z: 0 },
  leftArmRotDeg: { x: 0, y: 0, z: 0 },
  rightArmPos: { x: 0, y: 0, z: 0 },
  rightArmRotDeg: { x: 0, y: 0, z: 0 },
  bodyPose: _editingEndViewFallback,
  actionDynamics: {
    pattern: 'sweep_back_forth',
    amplitude: 1,
    speed: 1,
    workOffsetPos: { x: 0, y: 0, z: 0 },
    workOffsetRotDeg: { x: 0, y: 0, z: 0 },
    smoothing: 0.85,
  },
};

function isEditingEndKeyframeFor(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  rawEntry: UniversalContextCalibrationEntry
): rawEntry is UniversalContextCalibrationEntry & { actionEndPose: UniversalActionKeyframePose } {
  return (
    universalRuntimeState.editingKeyframe === 'end' &&
    contextId === '3p_two_hands' &&
    itemId === universalRuntimeState.activeItemId &&
    contextId === universalRuntimeState.activeContextId &&
    Boolean(rawEntry.actionEndPose)
  );
}

function getEditablePoseTarget(
  itemId: string,
  contextId: UniversalCalibrationContextId
): { rawEntry: UniversalContextCalibrationEntry; pose: UniversalActionKeyframePose } {
  const rawEntry = getRawUniversalEntry(itemId, contextId);
  if (isEditingEndKeyframeFor(itemId, contextId, rawEntry)) {
    return { rawEntry, pose: rawEntry.actionEndPose };
  }
  return { rawEntry, pose: rawEntry };
}

let forceUniversalBasePoseRead = false;

export function setUniversalForceBasePoseRead(force: boolean): void {
  forceUniversalBasePoseRead = force;
}

export function getUniversalItemContextCalibration(
  itemId: string,
  contextId: UniversalCalibrationContextId
): UniversalContextCalibrationEntry {
  const rawEntry = getRawUniversalEntry(itemId, contextId);
  if (forceUniversalBasePoseRead) {
    return rawEntry;
  }
  if (isEditingEndKeyframeFor(itemId, contextId, rawEntry)) {
    const endPose = rawEntry.actionEndPose;
    _editingEndView.objectPos = endPose.objectPos;
    _editingEndView.objectRotDeg = endPose.objectRotDeg;
    _editingEndView.objectScale = rawEntry.objectScale;
    _editingEndView.leftArmPos = endPose.leftArmPos;
    _editingEndView.leftArmRotDeg = endPose.leftArmRotDeg;
    _editingEndView.rightArmPos = endPose.rightArmPos;
    _editingEndView.rightArmRotDeg = endPose.rightArmRotDeg;
    _editingEndView.bodyPose = endPose.bodyPose;
    _editingEndView.actionDynamics = rawEntry.actionDynamics;
    _editingEndView.independentPoseOverride = rawEntry.independentPoseOverride;
    _editingEndView.actionEndPose = endPose;
    return _editingEndView;
  }
  if (activeInterpolatedEntryResolver) {
    const interpolated = activeInterpolatedEntryResolver(itemId, contextId);
    if (interpolated) return interpolated;
  }
  return rawEntry;
}

export function isUniversalBodyPoseNonZero(pose: UniversalFullBodyPose | null | undefined): boolean {
  if (!pose) return false;
  const eps = 1e-3;
  const vNonZero = (v: DevCalibrationVec3 | undefined) =>
    Boolean(v && (Math.abs(v.x) > eps || Math.abs(v.y) > eps || Math.abs(v.z) > eps));
  return (
    Math.abs(pose.headNeck.pitch) > eps ||
    Math.abs(pose.headNeck.yaw) > eps ||
    Math.abs(pose.headNeck.roll) > eps ||
    Math.abs(pose.torsoPelvis.torsoPitch) > eps ||
    Math.abs(pose.torsoPelvis.torsoYaw) > eps ||
    Math.abs(pose.torsoPelvis.torsoRoll) > eps ||
    Math.abs(pose.torsoPelvis.pelvisDropY) > 1e-4 ||
    vNonZero(pose.leftArmJoints.shoulder) ||
    Math.abs(pose.leftArmJoints.elbowFlex) > eps ||
    vNonZero(pose.leftArmJoints.wrist) ||
    vNonZero(pose.rightArmJoints.shoulder) ||
    Math.abs(pose.rightArmJoints.elbowFlex) > eps ||
    vNonZero(pose.rightArmJoints.wrist) ||
    pose.leftFingers.gripClosePct > eps ||
    pose.leftFingers.thumbPct > eps ||
    pose.leftFingers.indexPct > eps ||
    pose.leftFingers.middleRingPinkyPct > eps ||
    pose.rightFingers.gripClosePct > eps ||
    pose.rightFingers.thumbPct > eps ||
    pose.rightFingers.indexPct > eps ||
    pose.rightFingers.middleRingPinkyPct > eps ||
    Math.abs(pose.leftLeg.hipPitch) > eps ||
    Math.abs(pose.leftLeg.hipRoll) > eps ||
    Math.abs(pose.leftLeg.hipYaw) > eps ||
    Math.abs(pose.leftLeg.kneeFlex) > eps ||
    Math.abs(pose.leftLeg.anklePitch) > eps ||
    Math.abs(pose.rightLeg.hipPitch) > eps ||
    Math.abs(pose.rightLeg.hipRoll) > eps ||
    Math.abs(pose.rightLeg.hipYaw) > eps ||
    Math.abs(pose.rightLeg.kneeFlex) > eps ||
    Math.abs(pose.rightLeg.anklePitch) > eps
  );
}

export function isUniversalContextEntryModified(
  itemId: string,
  contextId: UniversalCalibrationContextId
): boolean {
  const entry = getRawUniversalEntry(itemId, contextId);
  const desc = dynamicItemCatalog.get(itemId);
  const def = createCategoryDefaultContextEntry(desc?.category ?? inferUniversalItemCategory(itemId), contextId, itemId);
  const hasVecDiff = (a: DevCalibrationVec3, b: DevCalibrationVec3) =>
    Math.abs(a.x - b.x) > 1e-4 || Math.abs(a.y - b.y) > 1e-4 || Math.abs(a.z - b.z) > 1e-4;
  return (
    Boolean(entry.actionEndPose) ||
    hasVecDiff(entry.objectPos, def.objectPos) ||
    hasVecDiff(entry.objectRotDeg, def.objectRotDeg) ||
    Math.abs(entry.objectScale - def.objectScale) > 1e-3 ||
    hasVecDiff(entry.leftArmPos, def.leftArmPos) ||
    hasVecDiff(entry.leftArmRotDeg, def.leftArmRotDeg) ||
    hasVecDiff(entry.rightArmPos, def.rightArmPos) ||
    hasVecDiff(entry.rightArmRotDeg, def.rightArmRotDeg) ||
    isUniversalBodyPoseNonZero(entry.bodyPose) ||
    entry.actionDynamics.pattern !== def.actionDynamics.pattern ||
    Math.abs(entry.actionDynamics.amplitude - def.actionDynamics.amplitude) > 1e-3 ||
    Math.abs(entry.actionDynamics.speed - def.actionDynamics.speed) > 1e-3 ||
    Math.abs(entry.actionDynamics.smoothing - def.actionDynamics.smoothing) > 1e-3 ||
    hasVecDiff(entry.actionDynamics.workOffsetPos, def.actionDynamics.workOffsetPos) ||
    hasVecDiff(entry.actionDynamics.workOffsetRotDeg, def.actionDynamics.workOffsetRotDeg)
  );
}

export function setUniversalCalibratorActiveItem(itemId: string): void {
  const desc = registerUniversalCalibratableItem(itemId);
  if (universalRuntimeState.activeItemId === desc.id) return;
  universalRuntimeState.activeItemId = desc.id;
  universalRuntimeState.editingKeyframe = 'base';
  universalRuntimeState.devActionPhaseOverride = null;
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalCalibratorActiveContext(
  contextId: UniversalCalibrationContextId
): void {
  if (universalRuntimeState.activeContextId === contextId) return;
  universalRuntimeState.activeContextId = contextId;
  universalRuntimeState.editingKeyframe = 'base';
  universalRuntimeState.devActionPhaseOverride = null;
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalPanelOpen(open: boolean): void {
  const next = Boolean(open);
  if (universalRuntimeState.panelOpen === next) return;
  universalRuntimeState.panelOpen = next;
  if (!next) {
    universalRuntimeState.isGizmoDragging = false;
  }
  emitChange();
}

export function setUniversalLiveContextPreview(enabled: boolean): void {
  const next = Boolean(enabled);
  if (universalRuntimeState.liveContextPreview === next) return;
  universalRuntimeState.liveContextPreview = next;
  if (!next) {
    universalRuntimeState.simulateActionR2 = false;
    universalRuntimeState.isGizmoDragging = false;
    universalRuntimeState.editingKeyframe = 'base';
    universalRuntimeState.devActionPhaseOverride = null;
  }
  emitChange();
}

export function setUniversalSimulateActionR2(enabled: boolean): void {
  const next = Boolean(enabled);
  if (universalRuntimeState.simulateActionR2 === next) return;
  universalRuntimeState.simulateActionR2 = next;
  if (next) {
    universalRuntimeState.editingKeyframe = 'base';
    universalRuntimeState.devActionPhaseOverride = null;
    if (!universalRuntimeState.liveContextPreview) {
      universalRuntimeState.liveContextPreview = true;
    }
  }
  emitChange();
}

export function setUniversalEditingKeyframe(keyframe: UniversalEditingKeyframe): void {
  const next: UniversalEditingKeyframe = keyframe === 'end' ? 'end' : 'base';
  if (next === 'end') {
    const rawEntry = getRawUniversalEntry(
      universalRuntimeState.activeItemId,
      universalRuntimeState.activeContextId
    );
    if (!rawEntry.actionEndPose) {
      rawEntry.actionEndPose = cloneActionKeyframeFromEntry(rawEntry);
      saveUniversalCalibrationToStorage();
    }
    universalRuntimeState.editingKeyframe = 'end';
    universalRuntimeState.devActionPhaseOverride = 1.0;
    universalRuntimeState.simulateActionR2 = false;
    universalRuntimeState.liveContextPreview = true;
  } else {
    universalRuntimeState.editingKeyframe = 'base';
    if (universalRuntimeState.devActionPhaseOverride === 1.0) {
      universalRuntimeState.devActionPhaseOverride = null;
    }
  }
  emitUniversalBodyChange(false);
}

export function setUniversalDevActionPhaseOverride(phase: number | null): void {
  if (phase === null || !Number.isFinite(phase)) {
    if (universalRuntimeState.devActionPhaseOverride === null) return;
    universalRuntimeState.devActionPhaseOverride = null;
    emitUniversalBodyChange(false);
    return;
  }
  const clamped = Math.round(Math.min(1, Math.max(0, phase)) * 1000) / 1000;
  universalRuntimeState.devActionPhaseOverride = clamped;
  universalRuntimeState.simulateActionR2 = false;
  if (!universalRuntimeState.liveContextPreview) {
    universalRuntimeState.liveContextPreview = true;
  }
  emitUniversalBodyChange(false);
}

export function copyBasePoseToActionEndPose(
  itemId: string,
  contextId: UniversalCalibrationContextId
): void {
  const rawEntry = getRawUniversalEntry(itemId, contextId);
  rawEntry.actionEndPose = cloneActionKeyframeFromEntry(rawEntry);
  emitUniversalBodyChange(true);
}

export function clearActionEndPose(
  itemId: string,
  contextId: UniversalCalibrationContextId
): void {
  const rawEntry = getRawUniversalEntry(itemId, contextId);
  if (!rawEntry.actionEndPose) return;
  delete rawEntry.actionEndPose;
  if (universalRuntimeState.editingKeyframe === 'end') {
    universalRuntimeState.editingKeyframe = 'base';
    universalRuntimeState.devActionPhaseOverride = null;
  }
  emitUniversalBodyChange(true);
}

export function setUniversalGizmoTarget(
  target: UniversalGizmoTargetId,
  autoSelectRecommendedMode = true
): void {
  const meta = UNIVERSAL_GIZMO_TARGETS.find((m) => m.id === target);
  if (!meta) return;
  const modeChanged = autoSelectRecommendedMode && universalRuntimeState.gizmoMode !== meta.recommendedMode;
  if (universalRuntimeState.gizmoTarget === target && !modeChanged) return;
  universalRuntimeState.gizmoTarget = target;
  if (autoSelectRecommendedMode) {
    universalRuntimeState.gizmoMode = meta.recommendedMode;
  }
  emitChange();
}

export function setUniversalGizmoMode(mode: UniversalGizmoMode): void {
  if (universalRuntimeState.gizmoMode === mode) return;
  universalRuntimeState.gizmoMode = mode;
  emitChange();
}

export function setUniversalGizmoDragging(dragging: boolean): void {
  const next = Boolean(dragging);
  if (universalRuntimeState.isGizmoDragging === next) return;
  universalRuntimeState.isGizmoDragging = next;
  if (!next) {
    saveUniversalCalibrationToStorage();
  }
  emitChange();
}

export function flushUniversalCalibrationStorage(): void {
  saveUniversalCalibrationToStorage();
}

export interface EquippedItemSnapshotForCalibrator {
  itemId: string | null;
  contextId?: UniversalCalibrationContextId;
}

let equippedItemSnapshotProvider: (() => EquippedItemSnapshotForCalibrator | null) | null = null;

export function registerUniversalEquippedItemProvider(
  provider: (() => EquippedItemSnapshotForCalibrator | null) | null
): void {
  equippedItemSnapshotProvider = provider;
}

const finiteOr = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export function selectCurrentlyEquippedItemInUniversalCalibrator(): EquippedItemSnapshotForCalibrator | null {
  if (!equippedItemSnapshotProvider) return null;
  const snap = equippedItemSnapshotProvider();
  if (!snap || !snap.itemId) return null;
  const desc = registerUniversalCalibratableItem(snap.itemId);
  universalRuntimeState.activeItemId = desc.id;
  if (snap.contextId) {
    universalRuntimeState.activeContextId = snap.contextId;
  }
  saveUniversalCalibrationToStorage();
  emitChange();
  return {
    itemId: desc.id,
    contextId: universalRuntimeState.activeContextId,
  };
}

export function setUniversalObjectTransformAxis(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  field: 'objectPos' | 'objectRotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const safeVal = finiteOr(value, 0);
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const clamped =
    field === 'objectPos'
      ? Math.round(Math.min(2.5, Math.max(-2.5, safeVal)) * 10000) / 10000
      : Math.round(Math.min(180, Math.max(-180, safeVal)) * 100) / 100;
  pose[field][axis] = Object.is(clamped, -0) ? 0 : clamped;
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalObjectScale(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  scale: number
): void {
  const entry = getRawUniversalEntry(itemId, contextId);
  const safeScale = finiteOr(scale, entry.objectScale || 1.0);
  const clamped = Math.round(Math.min(2.5, Math.max(0.25, safeScale)) * 1000) / 1000;
  entry.objectScale = clamped;
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalArmTransformAxis(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  field: 'leftArmPos' | 'leftArmRotDeg' | 'rightArmPos' | 'rightArmRotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const safeVal = finiteOr(value, 0);
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const isPos = field === 'leftArmPos' || field === 'rightArmPos';
  const clamped = isPos
    ? Math.round(Math.min(2.0, Math.max(-2.0, safeVal)) * 10000) / 10000
    : Math.round(Math.min(180, Math.max(-180, safeVal)) * 100) / 100;
  pose[field][axis] = Object.is(clamped, -0) ? 0 : clamped;
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalActionDynamicsPatch(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  patch: Partial<
    Pick<UniversalActionDynamicsConfig, 'pattern' | 'amplitude' | 'speed' | 'smoothing'>
  >
): void {
  const entry = getRawUniversalEntry(itemId, contextId);
  const dyn = entry.actionDynamics;
  if (patch.pattern) {
    dyn.pattern = patch.pattern;
  }
  if (typeof patch.amplitude === 'number' && Number.isFinite(patch.amplitude)) {
    dyn.amplitude = Math.round(Math.min(2.5, Math.max(0, patch.amplitude)) * 1000) / 1000;
  }
  if (typeof patch.speed === 'number' && Number.isFinite(patch.speed)) {
    dyn.speed = Math.round(Math.min(3.0, Math.max(0.1, patch.speed)) * 1000) / 1000;
  }
  if (typeof patch.smoothing === 'number' && Number.isFinite(patch.smoothing)) {
    dyn.smoothing = Math.round(Math.min(1.0, Math.max(0.05, patch.smoothing)) * 1000) / 1000;
  }
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalIndependentPoseOverride(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  enabled: boolean
): void {
  const entry = getRawUniversalEntry(itemId, contextId);
  entry.independentPoseOverride = Boolean(enabled);
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function setUniversalActionWorkOffsetAxis(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  field: 'workOffsetPos' | 'workOffsetRotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const safeVal = finiteOr(value, 0);
  const entry = getRawUniversalEntry(itemId, contextId);
  const clamped =
    field === 'workOffsetPos'
      ? Math.round(Math.min(2.0, Math.max(-2.0, safeVal)) * 10000) / 10000
      : Math.round(Math.min(180, Math.max(-180, safeVal)) * 100) / 100;
  entry.actionDynamics[field][axis] = Object.is(clamped, -0) ? 0 : clamped;
  saveUniversalCalibrationToStorage();
  emitChange();
}

function emitUniversalBodyChange(persist = true): void {
  if (persist) {
    saveUniversalCalibrationToStorage();
  }
  stateVersion += 1;
  for (const listener of listeners) {
    listener();
  }
  if (immediateUpdateCallback) {
    immediateUpdateCallback();
  }
}

export function setUniversalObjectTransformVec3(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  field: 'objectPos' | 'objectRotDeg',
  vec: DevCalibrationVec3,
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  if (field === 'objectPos') {
    pose.objectPos.x = sanitizeRange(vec.x, pose.objectPos.x, -2.5, 2.5, 10000);
    pose.objectPos.y = sanitizeRange(vec.y, pose.objectPos.y, -2.5, 2.5, 10000);
    pose.objectPos.z = sanitizeRange(vec.z, pose.objectPos.z, -2.5, 2.5, 10000);
  } else {
    pose.objectRotDeg.x = sanitizeRange(vec.x, pose.objectRotDeg.x, -180, 180, 100);
    pose.objectRotDeg.y = sanitizeRange(vec.y, pose.objectRotDeg.y, -180, 180, 100);
    pose.objectRotDeg.z = sanitizeRange(vec.z, pose.objectRotDeg.z, -180, 180, 100);
  }
  emitUniversalBodyChange(persist);
}

export function setUniversalArmTransformVec3(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  field: 'leftArmPos' | 'leftArmRotDeg' | 'rightArmPos' | 'rightArmRotDeg',
  vec: DevCalibrationVec3,
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const isPos = field === 'leftArmPos' || field === 'rightArmPos';
  if (isPos) {
    pose[field].x = sanitizeRange(vec.x, pose[field].x, -2.0, 2.0, 10000);
    pose[field].y = sanitizeRange(vec.y, pose[field].y, -2.0, 2.0, 10000);
    pose[field].z = sanitizeRange(vec.z, pose[field].z, -2.0, 2.0, 10000);
  } else {
    pose[field].x = sanitizeRange(vec.x, pose[field].x, -180, 180, 100);
    pose[field].y = sanitizeRange(vec.y, pose[field].y, -180, 180, 100);
    pose[field].z = sanitizeRange(vec.z, pose[field].z, -180, 180, 100);
  }
  emitUniversalBodyChange(persist);
}

export function setUniversalHeadNeckPatch(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  patch: Partial<UniversalHeadNeckPose>,
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const hn = pose.bodyPose.headNeck;
  if (typeof patch.pitch === 'number') hn.pitch = sanitizeRange(patch.pitch, hn.pitch, -60, 60);
  if (typeof patch.yaw === 'number') hn.yaw = sanitizeRange(patch.yaw, hn.yaw, -75, 75);
  if (typeof patch.roll === 'number') hn.roll = sanitizeRange(patch.roll, hn.roll, -45, 45);
  emitUniversalBodyChange(persist);
}

export function setUniversalTorsoPelvisPatch(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  patch: Partial<UniversalTorsoPelvisPose>,
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const tp = pose.bodyPose.torsoPelvis;
  if (typeof patch.torsoPitch === 'number') tp.torsoPitch = sanitizeRange(patch.torsoPitch, tp.torsoPitch, -35, 65);
  if (typeof patch.torsoYaw === 'number') tp.torsoYaw = sanitizeRange(patch.torsoYaw, tp.torsoYaw, -60, 60);
  if (typeof patch.torsoRoll === 'number') tp.torsoRoll = sanitizeRange(patch.torsoRoll, tp.torsoRoll, -40, 40);
  if (typeof patch.pelvisDropY === 'number') tp.pelvisDropY = sanitizeRange(patch.pelvisDropY, tp.pelvisDropY, -0.45, 0.25, 10000);
  emitUniversalBodyChange(persist);
}

export function setUniversalArmJointsPatch(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  side: 'left' | 'right',
  patch: {
    shoulder?: Partial<DevCalibrationVec3>;
    elbowFlex?: number;
    wrist?: Partial<DevCalibrationVec3>;
  },
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const joints = side === 'left' ? pose.bodyPose.leftArmJoints : pose.bodyPose.rightArmJoints;
  if (patch.shoulder) {
    if (typeof patch.shoulder.x === 'number') joints.shoulder.x = sanitizeRange(patch.shoulder.x, joints.shoulder.x, -180, 180);
    if (typeof patch.shoulder.y === 'number') joints.shoulder.y = sanitizeRange(patch.shoulder.y, joints.shoulder.y, -180, 180);
    if (typeof patch.shoulder.z === 'number') joints.shoulder.z = sanitizeRange(patch.shoulder.z, joints.shoulder.z, -180, 180);
  }
  if (typeof patch.elbowFlex === 'number') {
    joints.elbowFlex = sanitizeRange(patch.elbowFlex, joints.elbowFlex, 0, 145);
  }
  if (patch.wrist) {
    if (typeof patch.wrist.x === 'number') joints.wrist.x = sanitizeRange(patch.wrist.x, joints.wrist.x, -120, 120);
    if (typeof patch.wrist.y === 'number') joints.wrist.y = sanitizeRange(patch.wrist.y, joints.wrist.y, -120, 120);
    if (typeof patch.wrist.z === 'number') joints.wrist.z = sanitizeRange(patch.wrist.z, joints.wrist.z, -120, 120);
  }
  emitUniversalBodyChange(persist);
}

export function setUniversalFingersPatch(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  side: 'left' | 'right',
  patch: Partial<UniversalHandFingersPose>,
  syncAllFromGrip = false,
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const f = side === 'left' ? pose.bodyPose.leftFingers : pose.bodyPose.rightFingers;
  if (syncAllFromGrip && typeof patch.gripClosePct === 'number') {
    const g = sanitizeRange(patch.gripClosePct, f.gripClosePct, 0, 100, 10);
    f.gripClosePct = g;
    f.thumbPct = sanitizeRange(g * 0.92, f.thumbPct, 0, 100, 10);
    f.indexPct = g;
    f.middleRingPinkyPct = sanitizeRange(Math.min(100, g * 1.04), f.middleRingPinkyPct, 0, 100, 10);
  } else {
    if (typeof patch.gripClosePct === 'number') f.gripClosePct = sanitizeRange(patch.gripClosePct, f.gripClosePct, 0, 100, 10);
    if (typeof patch.thumbPct === 'number') f.thumbPct = sanitizeRange(patch.thumbPct, f.thumbPct, 0, 100, 10);
    if (typeof patch.indexPct === 'number') f.indexPct = sanitizeRange(patch.indexPct, f.indexPct, 0, 100, 10);
    if (typeof patch.middleRingPinkyPct === 'number') f.middleRingPinkyPct = sanitizeRange(patch.middleRingPinkyPct, f.middleRingPinkyPct, 0, 100, 10);
    if (
      typeof patch.thumbPct === 'number' ||
      typeof patch.indexPct === 'number' ||
      typeof patch.middleRingPinkyPct === 'number'
    ) {
      f.gripClosePct = sanitizeRange(
        (f.thumbPct + f.indexPct + f.middleRingPinkyPct) / 3,
        f.gripClosePct,
        0,
        100,
        10
      );
    }
  }
  emitUniversalBodyChange(persist);
}

export function setUniversalLegFootPatch(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  side: 'left' | 'right',
  patch: Partial<UniversalLegFootPose>,
  persist = true
): void {
  const { pose } = getEditablePoseTarget(itemId, contextId);
  const leg = side === 'left' ? pose.bodyPose.leftLeg : pose.bodyPose.rightLeg;
  if (typeof patch.hipPitch === 'number') leg.hipPitch = sanitizeRange(patch.hipPitch, leg.hipPitch, -110, 70);
  if (typeof patch.hipRoll === 'number') leg.hipRoll = sanitizeRange(patch.hipRoll, leg.hipRoll, -45, 45);
  if (typeof patch.hipYaw === 'number') leg.hipYaw = sanitizeRange(patch.hipYaw, leg.hipYaw, -45, 45);
  if (typeof patch.kneeFlex === 'number') leg.kneeFlex = sanitizeRange(patch.kneeFlex, leg.kneeFlex, 0, 140);
  if (typeof patch.anklePitch === 'number') leg.anklePitch = sanitizeRange(patch.anklePitch, leg.anklePitch, -45, 45);
  emitUniversalBodyChange(persist);
}

export function applyUniversalPosturePreset(
  itemId: string,
  contextId: UniversalCalibrationContextId,
  presetId: UniversalPosturePresetId
): void {
  const preset = UNIVERSAL_POSTURE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  const { pose } = getEditablePoseTarget(itemId, contextId);
  pose.bodyPose = cloneFullBodyPose(preset.bodyPose);
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function resetUniversalItemContext(
  itemId: string,
  contextId: UniversalCalibrationContextId
): void {
  const desc = registerUniversalCalibratableItem(itemId);
  itemCalibrationRegistry[desc.id][contextId] = createCategoryDefaultContextEntry(
    desc.category,
    contextId,
    desc.id
  );
  saveUniversalCalibrationToStorage();
  emitChange();
}

export function resetAllUniversalItemCalibrations(): void {
  for (const [id, desc] of dynamicItemCatalog.entries()) {
    itemCalibrationRegistry[id] = createCategoryDefaultItemContextMap(desc.category, id);
  }
  saveUniversalCalibrationToStorage();
  emitChange();
}

/**
 * Calcula em tempo real os deslocamentos cinemáticos da ação genérica (R2)
 * a partir do padrão de movimento selecionado, amplitude, velocidade e offset de trabalho.
 */
export function computeUniversalActionMotionDelta(
  dynamics: UniversalActionDynamicsConfig | null | undefined,
  phaseRad: number,
  elapsedTimeSec: number
): {
  posDelta: DevCalibrationVec3;
  rotDegDelta: DevCalibrationVec3;
  rollerSpinDeltaRad: number;
} {
  if (!dynamics) {
    return {
      posDelta: { x: 0, y: 0, z: 0 },
      rotDegDelta: { x: 0, y: 0, z: 0 },
      rollerSpinDeltaRad: 0,
    };
  }
  const amp = Math.min(2.5, Math.max(0, finiteOr(dynamics.amplitude, 1.0)));
  const spd = Math.min(3.0, Math.max(0.1, finiteOr(dynamics.speed, 1.0)));
  const safePhase = finiteOr(phaseRad, 0);
  const safeElapsed = finiteOr(elapsedTimeSec, 0);
  const p = safePhase * spd;
  let dx = finiteOr(dynamics.workOffsetPos?.x, 0);
  let dy = finiteOr(dynamics.workOffsetPos?.y, 0);
  let dz = finiteOr(dynamics.workOffsetPos?.z, 0);
  let rx = finiteOr(dynamics.workOffsetRotDeg?.x, 0);
  let ry = finiteOr(dynamics.workOffsetRotDeg?.y, 0);
  let rz = finiteOr(dynamics.workOffsetRotDeg?.z, 0);
  let rollerSpin = 0;

  switch (dynamics.pattern) {
    case 'sweep_back_forth': {
      dz += Math.sin(p) * 0.11 * amp;
      dx += Math.sin(p * 0.5) * 0.06 * amp;
      dy += (-0.015 + Math.abs(Math.sin(p)) * 0.01) * amp;
      rx += Math.sin(p) * 6.0 * amp;
      break;
    }
    case 'lateral_spread': {
      dx += Math.sin(p) * 0.14 * amp;
      dz += Math.cos(p) * 0.065 * amp;
      dy += (-0.02 + Math.sin(p * 2) * 0.008) * amp;
      ry += Math.cos(p) * 16.0 * amp;
      rz += -Math.sin(p) * 7.5 * amp;
      break;
    }
    case 'continuous_roll': {
      dz += Math.sin(p) * 0.13 * amp;
      dx += Math.sin(p * 0.5) * 0.075 * amp;
      dy += -0.018 * amp;
      rollerSpin = p * 2.8 * Math.max(0.2, amp);
      break;
    }
    case 'vibration_suction': {
      const hf = safeElapsed * 44 * spd;
      dx += Math.sin(hf) * 0.0045 * amp + Math.sin(p) * 0.035 * amp;
      dy += Math.cos(hf * 1.3) * 0.0035 * amp;
      dz += Math.cos(p * 0.8) * 0.045 * amp;
      rz += Math.sin(hf) * 1.4 * amp;
      break;
    }
    case 'tilt_pour': {
      const tiltWave = 0.5 + 0.5 * Math.sin(p);
      rx += -38.0 * tiltWave * amp;
      dy += 0.04 * tiltWave * amp;
      dz += 0.05 * tiltWave * amp;
      break;
    }
  }

  return {
    posDelta: { x: finiteOr(dx, 0), y: finiteOr(dy, 0), z: finiteOr(dz, 0) },
    rotDegDelta: { x: finiteOr(rx, 0), y: finiteOr(ry, 0), z: finiteOr(rz, 0) },
    rollerSpinDeltaRad: finiteOr(rollerSpin, 0),
  };
}

export function buildUniversalItemCalibrationJson(itemId: string): string {
  const desc = registerUniversalCalibratableItem(itemId);
  const ctxMap = itemCalibrationRegistry[desc.id];
  return JSON.stringify(
    {
      itemId: desc.id,
      label: desc.label,
      category: desc.category,
      contexts: ctxMap,
    },
    null,
    2
  );
}

export function buildUniversalFullCalibrationJson(): string {
  const catalogObj: Record<string, UniversalCalibratableItemDescriptor> = {};
  for (const [id, desc] of dynamicItemCatalog.entries()) {
    catalogObj[id] = desc;
  }
  return JSON.stringify(
    {
      activeItemId: universalRuntimeState.activeItemId,
      activeContextId: universalRuntimeState.activeContextId,
      catalog: catalogObj,
      itemCalibrationRegistry,
    },
    null,
    2
  );
}

// ============================================================================
// Calibração Manual F9: Primer, Desengraxante e Slots das Gavetas
// ============================================================================

export type StationPropCalibId = 'primer_gallon' | 'degreaser_bottle';

export interface StationContainerPropCalib {
  pos: DevCalibrationVec3;
  rotYDeg: number;
  scale: number;
}

export interface DrawerSlotsCalib {
  offset: DevCalibrationVec3;
  spacing: number;
  scale: number;
}

export interface StationPropsCalibState {
  primer_gallon: StationContainerPropCalib;
  degreaser_bottle: StationContainerPropCalib;
  drawer_slots: DrawerSlotsCalib;
}

export const STATION_PROPS_CALIB_STORAGE_KEY = 'epoxipro_station_props_calib_v2';

function createDefaultContainerPropCalib(id?: StationPropCalibId): StationContainerPropCalib {
  if (id === 'primer_gallon') {
    return {
      pos: { x: 0.046, y: 0.026, z: 0.082 },
      rotYDeg: 3,
      scale: 1.19,
    };
  }
  if (id === 'degreaser_bottle') {
    return {
      pos: { x: 0.004, y: 0, z: 0 },
      rotYDeg: 0,
      scale: 1.25,
    };
  }
  return {
    pos: { x: 0, y: 0, z: 0 },
    rotYDeg: 0,
    scale: 1,
  };
}

function createDefaultDrawerSlotsCalib(): DrawerSlotsCalib {
  return {
    offset: { x: -0.13, y: 0.022, z: 0 },
    spacing: 1,
    scale: 1,
  };
}

export function createDefaultStationPropsCalibState(): StationPropsCalibState {
  return {
    primer_gallon: createDefaultContainerPropCalib('primer_gallon'),
    degreaser_bottle: createDefaultContainerPropCalib('degreaser_bottle'),
    drawer_slots: createDefaultDrawerSlotsCalib(),
  };
}

function roundPropMetric(v: number, decimals = 3): number {
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
}

function loadStationPropsCalibFromStorage(): StationPropsCalibState {
  const defaults = createDefaultStationPropsCalibState();
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(STATION_PROPS_CALIB_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StationPropsCalibState> | null;
    if (!parsed || typeof parsed !== 'object') return defaults;

    for (const id of ['primer_gallon', 'degreaser_bottle'] as const) {
      const src = parsed[id];
      if (!src || typeof src !== 'object') continue;
      if (src.pos && typeof src.pos === 'object') {
        defaults[id].pos.x = roundPropMetric(sanitizeNumber(src.pos.x, -0.4, 0.4), 3);
        defaults[id].pos.y = roundPropMetric(sanitizeNumber(src.pos.y, -0.4, 0.4), 3);
        defaults[id].pos.z = roundPropMetric(sanitizeNumber(src.pos.z, -0.4, 0.4), 3);
      }
      if (typeof src.rotYDeg === 'number' && Number.isFinite(src.rotYDeg)) {
        defaults[id].rotYDeg = roundPropMetric(sanitizeNumber(src.rotYDeg, -180, 180), 1);
      }
      if (typeof src.scale === 'number' && Number.isFinite(src.scale)) {
        defaults[id].scale = roundPropMetric(
          Math.max(0.4, Math.min(2.0, src.scale)),
          2
        );
      }
    }

    const ds = parsed.drawer_slots;
    if (ds && typeof ds === 'object') {
      if (ds.offset && typeof ds.offset === 'object') {
        defaults.drawer_slots.offset.x = roundPropMetric(sanitizeNumber(ds.offset.x, -0.25, 0.25), 3);
        defaults.drawer_slots.offset.y = roundPropMetric(sanitizeNumber(ds.offset.y, -0.25, 0.25), 3);
        defaults.drawer_slots.offset.z = roundPropMetric(sanitizeNumber(ds.offset.z, -0.25, 0.25), 3);
      }
      if (typeof ds.spacing === 'number' && Number.isFinite(ds.spacing)) {
        defaults.drawer_slots.spacing = roundPropMetric(
          Math.max(0.4, Math.min(1.6, ds.spacing)),
          2
        );
      }
      if (typeof ds.scale === 'number' && Number.isFinite(ds.scale)) {
        defaults.drawer_slots.scale = roundPropMetric(
          Math.max(0.4, Math.min(1.8, ds.scale)),
          2
        );
      }
    }
  } catch {
    // Mantém valores padrão em caso de localStorage corrompido
  }
  return defaults;
}

const stationPropsCalibState: StationPropsCalibState = loadStationPropsCalibFromStorage();
let stationPropsCalibVersion = 0;

function persistStationPropsCalib(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      STATION_PROPS_CALIB_STORAGE_KEY,
      JSON.stringify(stationPropsCalibState)
    );
  } catch {
    // Ignora quota/storage bloqueado
  }
}

function emitStationPropsCalibChange(): void {
  stationPropsCalibVersion += 1;
  persistStationPropsCalib();
  emitChange();
}

export function getStationPropsCalibState(): StationPropsCalibState {
  return stationPropsCalibState;
}

export function getStationPropsCalibVersion(): number {
  return stationPropsCalibVersion;
}

export function isStationContainerPropCalibModified(id: StationPropCalibId): boolean {
  const c = stationPropsCalibState[id];
  const def = createDefaultContainerPropCalib(id);
  return (
    Math.abs(c.pos.x - def.pos.x) > 1e-4 ||
    Math.abs(c.pos.y - def.pos.y) > 1e-4 ||
    Math.abs(c.pos.z - def.pos.z) > 1e-4 ||
    Math.abs(c.rotYDeg - def.rotYDeg) > 1e-3 ||
    Math.abs(c.scale - def.scale) > 1e-3
  );
}

export function isDrawerSlotsCalibModified(): boolean {
  const d = stationPropsCalibState.drawer_slots;
  const def = createDefaultDrawerSlotsCalib();
  return (
    Math.abs(d.offset.x - def.offset.x) > 1e-4 ||
    Math.abs(d.offset.y - def.offset.y) > 1e-4 ||
    Math.abs(d.offset.z - def.offset.z) > 1e-4 ||
    Math.abs(d.spacing - def.spacing) > 1e-3 ||
    Math.abs(d.scale - def.scale) > 1e-3
  );
}

export function setStationContainerPropCalibAxis(
  id: StationPropCalibId,
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  stationPropsCalibState[id].pos[axis] = roundPropMetric(sanitizeNumber(value, -0.4, 0.4), 3);
  emitStationPropsCalibChange();
}

export function setStationContainerPropCalibRotY(
  id: StationPropCalibId,
  rotYDeg: number
): void {
  stationPropsCalibState[id].rotYDeg = roundPropMetric(sanitizeNumber(rotYDeg, -180, 180), 1);
  emitStationPropsCalibChange();
}

export function setStationContainerPropCalibScale(
  id: StationPropCalibId,
  scale: number
): void {
  const safe = Number.isFinite(scale) ? Math.max(0.4, Math.min(2.0, scale)) : 1;
  stationPropsCalibState[id].scale = roundPropMetric(safe, 2);
  emitStationPropsCalibChange();
}

export function resetStationContainerPropCalib(id: StationPropCalibId): void {
  stationPropsCalibState[id] = createDefaultContainerPropCalib(id);
  emitStationPropsCalibChange();
}

export function setDrawerSlotsCalibOffsetAxis(
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  stationPropsCalibState.drawer_slots.offset[axis] = roundPropMetric(
    sanitizeNumber(value, -0.25, 0.25),
    3
  );
  emitStationPropsCalibChange();
}

export function setDrawerSlotsCalibSpacing(spacing: number): void {
  const safe = Number.isFinite(spacing) ? Math.max(0.4, Math.min(1.6, spacing)) : 1;
  stationPropsCalibState.drawer_slots.spacing = roundPropMetric(safe, 2);
  emitStationPropsCalibChange();
}

export function setDrawerSlotsCalibScale(scale: number): void {
  const safe = Number.isFinite(scale) ? Math.max(0.4, Math.min(1.8, scale)) : 1;
  stationPropsCalibState.drawer_slots.scale = roundPropMetric(safe, 2);
  emitStationPropsCalibChange();
}

export function resetDrawerSlotsCalib(): void {
  stationPropsCalibState.drawer_slots = createDefaultDrawerSlotsCalib();
  emitStationPropsCalibChange();
}

export function resetAllStationPropsCalib(): void {
  stationPropsCalibState.primer_gallon = createDefaultContainerPropCalib('primer_gallon');
  stationPropsCalibState.degreaser_bottle = createDefaultContainerPropCalib('degreaser_bottle');
  stationPropsCalibState.drawer_slots = createDefaultDrawerSlotsCalib();
  emitStationPropsCalibChange();
}

export function buildStationPropsCalibExportJson(): string {
  return JSON.stringify(stationPropsCalibState, null, 2);
}

let previewDrawerHandler: ((drawerIndex: number) => void) | null = null;
export function registerStationPropsCalibPreviewDrawerHandler(
  fn: ((drawerIndex: number) => void) | null
): void {
  previewDrawerHandler = fn;
}

export function triggerStationPropsCalibPreviewDrawer(drawerIndex: number): void {
  previewDrawerHandler?.(drawerIndex);
}

// ============================================================================
// Calibração ao Vivo de EPIs (oculos_protecao e sapato_prego) — Aba EPIs F9
// ============================================================================

export type DevEpiItemId = 'oculos_protecao' | 'sapato_prego';

export interface DevEpiTransformEntry {
  pos: DevCalibrationVec3;
  rotDeg: DevCalibrationVec3;
  scale: number;
  strapsVisible?: boolean;
  strapOffsetY?: number;
  strapOffsetZ?: number;
  strapWidthScale?: number;
}

export type DevEpiCalibrationState = Record<DevEpiItemId, DevEpiTransformEntry>;

export const DEV_EPI_CALIB_STORAGE_KEY = 'epoxipro_dev_epi_calib_v1';

function createDefaultDevEpiEntry(id: DevEpiItemId): DevEpiTransformEntry {
  if (id === 'sapato_prego') {
    return {
      pos: { x: 0, y: 0.02, z: 0.01 },
      rotDeg: { x: 3, y: -2, z: 6 },
      scale: 1.4,
      strapsVisible: false,
      strapOffsetY: 0,
      strapOffsetZ: 0,
      strapWidthScale: 1,
    };
  }
  return {
    pos: { x: -0.013, y: -0.01, z: -0.04 },
    rotDeg: { x: -2, y: -8, z: -1 },
    scale: 1.6,
  };
}

export function createDefaultDevEpiCalibrationState(): DevEpiCalibrationState {
  return {
    oculos_protecao: createDefaultDevEpiEntry('oculos_protecao'),
    sapato_prego: createDefaultDevEpiEntry('sapato_prego'),
  };
}

function loadDevEpiCalibrationFromStorage(): DevEpiCalibrationState {
  const defaults = createDefaultDevEpiCalibrationState();
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(DEV_EPI_CALIB_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<DevEpiCalibrationState> | null;
    if (!parsed || typeof parsed !== 'object') return defaults;

    for (const id of ['oculos_protecao', 'sapato_prego'] as const) {
      const src = parsed[id];
      if (!src || typeof src !== 'object') continue;
      if (id === 'sapato_prego') {
        const isLegacyUntouchedSapato =
          Math.abs(Number(src.pos?.x ?? 0)) < 1e-4 &&
          Math.abs(Number(src.pos?.y ?? 0)) < 1e-4 &&
          Math.abs(Number(src.pos?.z ?? 0)) < 1e-4 &&
          Math.abs(Number(src.rotDeg?.x ?? 0)) < 1e-2 &&
          Math.abs(Number(src.rotDeg?.y ?? 0)) < 1e-2 &&
          Math.abs(Number(src.rotDeg?.z ?? 0)) < 1e-2 &&
          Math.abs(Number(src.scale ?? 1) - 1) < 1e-3;
        if (isLegacyUntouchedSapato) {
          continue;
        }
      }
      if (src.pos && typeof src.pos === 'object') {
        defaults[id].pos.x = roundPropMetric(sanitizeNumber(src.pos.x, -0.35, 0.35), 4);
        defaults[id].pos.y = roundPropMetric(sanitizeNumber(src.pos.y, -0.35, 0.35), 4);
        defaults[id].pos.z = roundPropMetric(sanitizeNumber(src.pos.z, -0.35, 0.35), 4);
      }
      if (src.rotDeg && typeof src.rotDeg === 'object') {
        defaults[id].rotDeg.x = roundPropMetric(sanitizeNumber(src.rotDeg.x, -180, 180), 1);
        defaults[id].rotDeg.y = roundPropMetric(sanitizeNumber(src.rotDeg.y, -180, 180), 1);
        defaults[id].rotDeg.z = roundPropMetric(sanitizeNumber(src.rotDeg.z, -180, 180), 1);
      }
      if (typeof src.scale === 'number' && Number.isFinite(src.scale)) {
        defaults[id].scale = roundPropMetric(Math.max(0.4, Math.min(2.2, src.scale)), 3);
      }
      if (id === 'sapato_prego') {
        if (typeof src.strapsVisible === 'boolean') {
          defaults.sapato_prego.strapsVisible = src.strapsVisible;
        }
        if (typeof src.strapOffsetY === 'number' && Number.isFinite(src.strapOffsetY)) {
          defaults.sapato_prego.strapOffsetY = roundPropMetric(
            sanitizeNumber(src.strapOffsetY, -0.15, 0.15),
            4
          );
        }
        if (typeof src.strapOffsetZ === 'number' && Number.isFinite(src.strapOffsetZ)) {
          defaults.sapato_prego.strapOffsetZ = roundPropMetric(
            sanitizeNumber(src.strapOffsetZ, -0.15, 0.15),
            4
          );
        }
        if (typeof src.strapWidthScale === 'number' && Number.isFinite(src.strapWidthScale)) {
          defaults.sapato_prego.strapWidthScale = roundPropMetric(
            Math.max(0.5, Math.min(1.8, src.strapWidthScale)),
            2
          );
        }
      }
    }
  } catch {
    // Mantém valores padrão
  }
  return defaults;
}

const devEpiCalibrationState: DevEpiCalibrationState = loadDevEpiCalibrationFromStorage();
let devEpiCalibVersion = 0;
let devEpiPreviewForceVisible = false;

function persistDevEpiCalibration(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      DEV_EPI_CALIB_STORAGE_KEY,
      JSON.stringify(devEpiCalibrationState)
    );
  } catch {
    // Ignora quota/storage bloqueado
  }
}

function emitDevEpiChange(): void {
  devEpiCalibVersion += 1;
  persistDevEpiCalibration();
  emitChange();
}

export function getDevEpiCalibrationState(): DevEpiCalibrationState {
  return devEpiCalibrationState;
}

export function getDevEpiCalibrationVersion(): number {
  return devEpiCalibVersion;
}

export function getDevEpiPreviewForceVisible(): boolean {
  return devEpiPreviewForceVisible;
}

export function setDevEpiPreviewForceVisible(enabled: boolean): void {
  const next = Boolean(enabled);
  if (devEpiPreviewForceVisible === next) return;
  devEpiPreviewForceVisible = next;
  devEpiCalibVersion += 1;
  for (const listener of listeners) {
    listener();
  }
  if (immediateUpdateCallback) {
    immediateUpdateCallback();
  }
}

export function isDevEpiItemModified(id: DevEpiItemId): boolean {
  const cur = devEpiCalibrationState[id];
  const def = createDefaultDevEpiEntry(id);
  if (
    Math.abs(cur.pos.x - def.pos.x) > 1e-5 ||
    Math.abs(cur.pos.y - def.pos.y) > 1e-5 ||
    Math.abs(cur.pos.z - def.pos.z) > 1e-5 ||
    Math.abs(cur.rotDeg.x - def.rotDeg.x) > 1e-3 ||
    Math.abs(cur.rotDeg.y - def.rotDeg.y) > 1e-3 ||
    Math.abs(cur.rotDeg.z - def.rotDeg.z) > 1e-3 ||
    Math.abs(cur.scale - def.scale) > 1e-4
  ) {
    return true;
  }
  if (id === 'sapato_prego') {
    if (
      Boolean(cur.strapsVisible ?? false) !== Boolean(def.strapsVisible ?? false) ||
      Math.abs((cur.strapOffsetY ?? 0) - (def.strapOffsetY ?? 0)) > 1e-5 ||
      Math.abs((cur.strapOffsetZ ?? 0) - (def.strapOffsetZ ?? 0)) > 1e-5 ||
      Math.abs((cur.strapWidthScale ?? 1) - (def.strapWidthScale ?? 1)) > 1e-3
    ) {
      return true;
    }
  }
  return false;
}

export function setDevEpiTransformAxis(
  id: DevEpiItemId,
  group: 'pos' | 'rotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  const clamped =
    group === 'pos'
      ? roundPropMetric(sanitizeNumber(value, -0.35, 0.35), 4)
      : roundPropMetric(sanitizeNumber(value, -180, 180), 1);
  devEpiCalibrationState[id][group][axis] = Object.is(clamped, -0) ? 0 : clamped;
  emitDevEpiChange();
}

export function setDevEpiScale(id: DevEpiItemId, scale: number): void {
  const safe = Number.isFinite(scale) ? Math.max(0.4, Math.min(2.2, scale)) : 1;
  devEpiCalibrationState[id].scale = roundPropMetric(safe, 3);
  emitDevEpiChange();
}

export function setDevSapatoStrapOption(patch: {
  strapsVisible?: boolean;
  strapOffsetY?: number;
  strapOffsetZ?: number;
  strapWidthScale?: number;
}): void {
  const s = devEpiCalibrationState.sapato_prego;
  if (typeof patch.strapsVisible === 'boolean') {
    s.strapsVisible = patch.strapsVisible;
  }
  if (typeof patch.strapOffsetY === 'number') {
    const r = roundPropMetric(sanitizeNumber(patch.strapOffsetY, -0.15, 0.15), 4);
    s.strapOffsetY = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.strapOffsetZ === 'number') {
    const r = roundPropMetric(sanitizeNumber(patch.strapOffsetZ, -0.15, 0.15), 4);
    s.strapOffsetZ = Object.is(r, -0) ? 0 : r;
  }
  if (typeof patch.strapWidthScale === 'number') {
    const safe = Number.isFinite(patch.strapWidthScale)
      ? Math.max(0.5, Math.min(1.8, patch.strapWidthScale))
      : 1;
    s.strapWidthScale = roundPropMetric(safe, 2);
  }
  emitDevEpiChange();
}

export function resetDevEpiCalibration(id: DevEpiItemId): void {
  devEpiCalibrationState[id] = createDefaultDevEpiEntry(id);
  emitDevEpiChange();
}

export function resetAllDevEpiCalibration(): void {
  devEpiCalibrationState.oculos_protecao = createDefaultDevEpiEntry('oculos_protecao');
  devEpiCalibrationState.sapato_prego = createDefaultDevEpiEntry('sapato_prego');
  emitDevEpiChange();
}

export function buildDevEpiCalibrationExportJson(): string {
  return JSON.stringify(
    {
      oculos_protecao: devEpiCalibrationState.oculos_protecao,
      sapato_prego: devEpiCalibrationState.sapato_prego,
    },
    null,
    2
  );
}

export function resetAllCalibrationsUniversal(): void {
  resetAllDevSocketPoses();
  resetAllUniversalItemCalibrations();
  resetAllStationPropsCalib();
  resetAllDevEpiCalibration();
  liveToolFineTuneState.byTool = {};
  liveToolFineTuneState.longHandleBodyYawDeg = 0;
  liveToolFineTuneState.poleGrip = createDefaultLivePoleGripConfig();
  persistLiveToolFineTuneToStorage();
  emitChange();
}

// =========================================================================================
// AJUSTE FINO DA FERRAMENTA ATIVA (AO VIVO) + PEGADA DUPLA NO CABO (RODOS / FURA-BOLHAS / PRIMER)
// =========================================================================================

export interface LivePoleGripConfig {
  snapBothHandsToPole: boolean;
  upperHandSlide: number;
  lowerHandSlide: number;
  polePitchDeg: number;
  bladeForwardDist: number;
  torsoYawDeg: number;
  spineLeanDeg: number;
  elbowPoleLeftDeg: number;
  elbowPoleRightDeg: number;
  swapTopHand: boolean;
}

export const DEFAULT_LIVE_POLE_GRIP_CONFIG: Readonly<LivePoleGripConfig> = {
  snapBothHandsToPole: true,
  upperHandSlide: 0.88,
  lowerHandSlide: 0.62,
  polePitchDeg: 62,
  bladeForwardDist: 0.68,
  torsoYawDeg: -28,
  spineLeanDeg: 18,
  elbowPoleLeftDeg: 0,
  elbowPoleRightDeg: 0,
  swapTopHand: false,
};

export function createDefaultLivePoleGripConfig(): LivePoleGripConfig {
  return { ...DEFAULT_LIVE_POLE_GRIP_CONFIG };
}

export interface LiveToolFineTuneEntry {
  pos: DevCalibrationVec3;
  rotDeg: DevCalibrationVec3;
  poleGrip?: LivePoleGripConfig;
}

export interface LiveToolFineTuneState {
  byTool: Record<string, LiveToolFineTuneEntry>;
  longHandleBodyYawDeg: number;
  poleGrip: LivePoleGripConfig;
}

export const LIVE_TOOL_FINE_TUNE_STORAGE_KEY = 'epoxipro_live_tool_fine_tune_v1';

const EMPTY_LIVE_TOOL_FINE_TUNE_ENTRY: LiveToolFineTuneEntry = {
  pos: { x: 0, y: 0, z: 0 },
  rotDeg: { x: 0, y: 0, z: 0 },
};

function sanitizePoleGripConfig(raw: unknown): LivePoleGripConfig {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const round2 = (v: unknown, min: number, max: number, fallback: number) => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    const clamped = Math.max(min, Math.min(max, n));
    const r = Math.round(clamped * 100) / 100;
    return Object.is(r, -0) ? 0 : r;
  };
  const roundDeg = (v: unknown, min: number, max: number, fallback: number) => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    const clamped = Math.max(min, Math.min(max, n));
    const r = Math.round(clamped);
    return Object.is(r, -0) ? 0 : r;
  };
  return {
    snapBothHandsToPole:
      typeof obj.snapBothHandsToPole === 'boolean'
        ? obj.snapBothHandsToPole
        : DEFAULT_LIVE_POLE_GRIP_CONFIG.snapBothHandsToPole,
    upperHandSlide: round2(obj.upperHandSlide, 0.55, 0.98, DEFAULT_LIVE_POLE_GRIP_CONFIG.upperHandSlide),
    lowerHandSlide: round2(obj.lowerHandSlide, 0.25, 0.82, DEFAULT_LIVE_POLE_GRIP_CONFIG.lowerHandSlide),
    polePitchDeg: roundDeg(obj.polePitchDeg, 35, 75, DEFAULT_LIVE_POLE_GRIP_CONFIG.polePitchDeg),
    bladeForwardDist: round2(
      obj.bladeForwardDist,
      0.45,
      1.15,
      DEFAULT_LIVE_POLE_GRIP_CONFIG.bladeForwardDist
    ),
    torsoYawDeg: roundDeg(obj.torsoYawDeg, -75, 75, DEFAULT_LIVE_POLE_GRIP_CONFIG.torsoYawDeg),
    spineLeanDeg: roundDeg(obj.spineLeanDeg, 0, 32, DEFAULT_LIVE_POLE_GRIP_CONFIG.spineLeanDeg),
    elbowPoleLeftDeg: roundDeg(
      obj.elbowPoleLeftDeg,
      -180,
      180,
      DEFAULT_LIVE_POLE_GRIP_CONFIG.elbowPoleLeftDeg
    ),
    elbowPoleRightDeg: roundDeg(
      obj.elbowPoleRightDeg,
      -180,
      180,
      DEFAULT_LIVE_POLE_GRIP_CONFIG.elbowPoleRightDeg
    ),
    swapTopHand:
      typeof obj.swapTopHand === 'boolean'
        ? obj.swapTopHand
        : DEFAULT_LIVE_POLE_GRIP_CONFIG.swapTopHand,
  };
}

function sanitizeLiveToolEntry(raw: unknown): LiveToolFineTuneEntry {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const posObj = (obj.pos ?? {}) as Record<string, unknown>;
  const rotObj = (obj.rotDeg ?? {}) as Record<string, unknown>;
  const roundPos = (v: unknown) => {
    const r = Math.round(sanitizeNumber(v, -0.5, 0.5) * 100) / 100;
    return Object.is(r, -0) ? 0 : r;
  };
  const roundDeg = (v: unknown) => {
    const r = Math.round(sanitizeNumber(v, -180, 180));
    return Object.is(r, -0) ? 0 : r;
  };
  const entry: LiveToolFineTuneEntry = {
    pos: {
      x: roundPos(posObj.x),
      y: roundPos(posObj.y),
      z: roundPos(posObj.z),
    },
    rotDeg: {
      x: roundDeg(rotObj.x),
      y: roundDeg(rotObj.y),
      z: roundDeg(rotObj.z),
    },
  };
  if (obj.poleGrip && typeof obj.poleGrip === 'object') {
    entry.poleGrip = sanitizePoleGripConfig(obj.poleGrip);
  }
  return entry;
}

function loadLiveToolFineTuneFromStorage(): LiveToolFineTuneState {
  const fallback: LiveToolFineTuneState = {
    byTool: {},
    longHandleBodyYawDeg: 0,
    poleGrip: createDefaultLivePoleGripConfig(),
  };
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(LIVE_TOOL_FINE_TUNE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawByTool = (parsed.byTool ?? {}) as Record<string, unknown>;
    const byTool: Record<string, LiveToolFineTuneEntry> = {};
    for (const [k, v] of Object.entries(rawByTool)) {
      if (typeof k === 'string' && k.length > 0) {
        byTool[k] = sanitizeLiveToolEntry(v);
      }
    }
    const rawYaw = Math.round(sanitizeNumber(parsed.longHandleBodyYawDeg, -90, 90));
    const poleGrip = sanitizePoleGripConfig(parsed.poleGrip);
    return {
      byTool,
      longHandleBodyYawDeg: Object.is(rawYaw, -0) ? 0 : rawYaw,
      poleGrip,
    };
  } catch {
    return fallback;
  }
}

const liveToolFineTuneState: LiveToolFineTuneState = loadLiveToolFineTuneFromStorage();

function persistLiveToolFineTuneToStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      LIVE_TOOL_FINE_TUNE_STORAGE_KEY,
      JSON.stringify(liveToolFineTuneState)
    );
  } catch {
    // Ignore storage quota / privacy errors
  }
}

/**
 * Leitura direta Zero-GC para o loop de renderização (60fps).
 */
export function getLiveToolFineTuneState(): LiveToolFineTuneState {
  return liveToolFineTuneState;
}

/**
 * Leitura direta Zero-GC por ferramenta (sem alocação em leitura).
 */
export function getLiveToolFineTuneEntry(
  toolId: string | null | undefined
): LiveToolFineTuneEntry {
  if (!toolId) return EMPTY_LIVE_TOOL_FINE_TUNE_ENTRY;
  return liveToolFineTuneState.byTool[toolId] ?? EMPTY_LIVE_TOOL_FINE_TUNE_ENTRY;
}

/**
 * Leitura direta Zero-GC da configuração de Pegada Dupla no Cabo para a ferramenta ativa.
 */
export function getLivePoleGripConfig(
  toolId?: string | null
): LivePoleGripConfig {
  if (toolId) {
    const toolGrip = liveToolFineTuneState.byTool[toolId]?.poleGrip;
    if (toolGrip) return toolGrip;
  }
  return liveToolFineTuneState.poleGrip;
}

export function getLiveEquippedToolId(): string | null {
  if (equippedItemSnapshotProvider) {
    const snap = equippedItemSnapshotProvider();
    if (snap && snap.itemId) return snap.itemId;
  }
  const g = globalThis as unknown as {
    __SIM_DEBUG__?: {
      paulao?: {
        group?: {
          userData?: {
            equippedTool3DId?: string | null;
            rightEquippedItemId?: string | null;
          };
        };
      };
    };
  };
  const ud = g.__SIM_DEBUG__?.paulao?.group?.userData;
  return ud?.equippedTool3DId || ud?.rightEquippedItemId || null;
}

export function setLiveToolFineTuneAxis(
  toolId: string,
  group: 'pos' | 'rotDeg',
  axis: 'x' | 'y' | 'z',
  value: number
): void {
  if (!toolId) return;
  if (!liveToolFineTuneState.byTool[toolId]) {
    liveToolFineTuneState.byTool[toolId] = {
      pos: { x: 0, y: 0, z: 0 },
      rotDeg: { x: 0, y: 0, z: 0 },
    };
  }
  const entry = liveToolFineTuneState.byTool[toolId];
  if (group === 'pos') {
    const r = Math.round(sanitizeNumber(value, -0.5, 0.5) * 100) / 100;
    entry.pos[axis] = Object.is(r, -0) ? 0 : r;
  } else {
    const r = Math.round(sanitizeNumber(value, -180, 180));
    entry.rotDeg[axis] = Object.is(r, -0) ? 0 : r;
  }
  persistLiveToolFineTuneToStorage();
  emitChange();
}

export function setLiveLongHandleBodyYawDeg(deg: number): void {
  const r = Math.round(sanitizeNumber(deg, -90, 90));
  const cleanYaw = Object.is(r, -0) ? 0 : r;
  liveToolFineTuneState.longHandleBodyYawDeg = cleanYaw;
  liveToolFineTuneState.poleGrip.torsoYawDeg = Math.max(-75, Math.min(75, cleanYaw));
  const activeId = getLiveEquippedToolId();
  if (activeId && liveToolFineTuneState.byTool[activeId]?.poleGrip) {
    liveToolFineTuneState.byTool[activeId].poleGrip!.torsoYawDeg =
      liveToolFineTuneState.poleGrip.torsoYawDeg;
  }
  persistLiveToolFineTuneToStorage();
  emitChange();
}

export function setLivePoleGripField<K extends keyof LivePoleGripConfig>(
  toolId: string | null,
  field: K,
  value: LivePoleGripConfig[K]
): void {
  const applyField = (cfg: LivePoleGripConfig) => {
    if (field === 'snapBothHandsToPole') {
      cfg.snapBothHandsToPole = Boolean(value);
      return;
    }
    if (field === 'swapTopHand') {
      cfg.swapTopHand = Boolean(value);
      return;
    }
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    if (field === 'upperHandSlide') {
      const r = Math.round(Math.max(0.55, Math.min(0.98, num)) * 100) / 100;
      cfg.upperHandSlide = r;
    } else if (field === 'lowerHandSlide') {
      const r = Math.round(Math.max(0.25, Math.min(0.82, num)) * 100) / 100;
      cfg.lowerHandSlide = r;
    } else if (field === 'polePitchDeg') {
      cfg.polePitchDeg = Math.round(Math.max(35, Math.min(75, num)));
    } else if (field === 'bladeForwardDist') {
      const r = Math.round(Math.max(0.45, Math.min(1.15, num)) * 100) / 100;
      cfg.bladeForwardDist = r;
    } else if (field === 'torsoYawDeg') {
      const r = Math.round(Math.max(-75, Math.min(75, num)));
      cfg.torsoYawDeg = Object.is(r, -0) ? 0 : r;
      liveToolFineTuneState.longHandleBodyYawDeg = cfg.torsoYawDeg;
    } else if (field === 'spineLeanDeg') {
      cfg.spineLeanDeg = Math.round(Math.max(0, Math.min(32, num)));
    } else if (field === 'elbowPoleLeftDeg') {
      const r = Math.round(Math.max(-180, Math.min(180, num)));
      cfg.elbowPoleLeftDeg = Object.is(r, -0) ? 0 : r;
    } else if (field === 'elbowPoleRightDeg') {
      const r = Math.round(Math.max(-180, Math.min(180, num)));
      cfg.elbowPoleRightDeg = Object.is(r, -0) ? 0 : r;
    }
  };

  applyField(liveToolFineTuneState.poleGrip);
  if (toolId) {
    if (!liveToolFineTuneState.byTool[toolId]) {
      liveToolFineTuneState.byTool[toolId] = {
        pos: { x: 0, y: 0, z: 0 },
        rotDeg: { x: 0, y: 0, z: 0 },
        poleGrip: { ...liveToolFineTuneState.poleGrip },
      };
    } else if (!liveToolFineTuneState.byTool[toolId].poleGrip) {
      liveToolFineTuneState.byTool[toolId].poleGrip = { ...liveToolFineTuneState.poleGrip };
    } else {
      applyField(liveToolFineTuneState.byTool[toolId].poleGrip!);
    }
  }
  persistLiveToolFineTuneToStorage();
  emitChange();
}

export function setLivePoleGripConfigBatch(
  toolId: string | null,
  patch: Partial<LivePoleGripConfig>
): void {
  const next = sanitizePoleGripConfig({
    ...getLivePoleGripConfig(toolId),
    ...patch,
  });
  liveToolFineTuneState.poleGrip = { ...next };
  liveToolFineTuneState.longHandleBodyYawDeg = next.torsoYawDeg;
  if (toolId) {
    if (!liveToolFineTuneState.byTool[toolId]) {
      liveToolFineTuneState.byTool[toolId] = {
        pos: { x: 0, y: 0, z: 0 },
        rotDeg: { x: 0, y: 0, z: 0 },
        poleGrip: { ...next },
      };
    } else {
      liveToolFineTuneState.byTool[toolId].poleGrip = { ...next };
    }
  }
  persistLiveToolFineTuneToStorage();
  emitChange();
}

export function resetLiveToolFineTune(toolId: string | null): void {
  if (toolId && liveToolFineTuneState.byTool[toolId]) {
    liveToolFineTuneState.byTool[toolId] = {
      pos: { x: 0, y: 0, z: 0 },
      rotDeg: { x: 0, y: 0, z: 0 },
      poleGrip: createDefaultLivePoleGripConfig(),
    };
  }
  liveToolFineTuneState.longHandleBodyYawDeg = 0;
  liveToolFineTuneState.poleGrip = createDefaultLivePoleGripConfig();
  persistLiveToolFineTuneToStorage();
  emitChange();
}

export function buildLiveToolFineTuneExportText(toolId: string | null): string {
  const entry = getLiveToolFineTuneEntry(toolId);
  const poleGrip = getLivePoleGripConfig(toolId);
  return JSON.stringify(
    {
      toolId: toolId ?? null,
      pos: {
        x: entry.pos.x,
        y: entry.pos.y,
        z: entry.pos.z,
      },
      rotDeg: {
        x: entry.rotDeg.x,
        y: entry.rotDeg.y,
        z: entry.rotDeg.z,
      },
      longHandleBodyYawDeg: liveToolFineTuneState.longHandleBodyYawDeg,
      poleGrip: {
        snapBothHandsToPole: poleGrip.snapBothHandsToPole,
        upperHandSlide: poleGrip.upperHandSlide,
        lowerHandSlide: poleGrip.lowerHandSlide,
        polePitchDeg: poleGrip.polePitchDeg,
        bladeForwardDist: poleGrip.bladeForwardDist,
        torsoYawDeg: poleGrip.torsoYawDeg,
        spineLeanDeg: poleGrip.spineLeanDeg,
        elbowPoleLeftDeg: poleGrip.elbowPoleLeftDeg,
        elbowPoleRightDeg: poleGrip.elbowPoleRightDeg,
        swapTopHand: poleGrip.swapTopHand,
      },
    },
    null,
    2
  );
}




