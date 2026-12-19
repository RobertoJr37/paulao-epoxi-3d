import * as THREE from 'three';
import {
  createConfiguredGLTFLoader,
  loadGltfWithDracoFallback,
} from '../utils/gltfLoaderFactory.ts';
import { deleteGarageSuvGlbFromIndexedDB } from '../utils/paulaoGlbStorage.ts';
import {
  generateOldTileTexture,
  generateOldTileRoughnessTexture,
  generateOldTileBumpTexture,
  generateOldTileNormalTexture,
  generateCeramicGroutPuttyTexture,
  generateCeramicTelegraphBumpTexture,
  generateRoughConcreteTexture,
  generateBurntCementFloorTexture,
  generateOldWoodFloorTexture,
  generateFlakeEpoxyTexture,
  generateOcean3DPorcelainTexture,
  generateIndustrialBrickWallTexture,
  generateGrassLawnTexture,
  generateResinWavesNormal,
  generateGeometricRugTexture,
  generateDeckTexture,
  generateWoodSlatsTexture,
  generateCementTexture,
  generateContactShadowTexture,
  generateMarbleTexture,
  generateClassroomWhiteboardTexture,
  generateSupplyBagTexture,
  generateTrainingCenterSignTexture,
} from './textures.ts';
import type { DefectState, EnvironmentId, SubstrateType, WeatherType } from '../types.ts';
import {
  DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
  DIRT_MASK_RESOLUTION,
  eraseDirtAtUV,
  getSharedDirtMaskCanvasTexture,
  resetDirtMaskCanvas,
  sampleCanvasCleanedPercentage,
} from './floorCleaning.ts';
import {
  createWallWithDoorOpeningGeometry,
  createWallWithWindowOpeningGeometry,
  populateClosedRoomArchitecture,
  type ClosedRoomArchitectureController,
  type ServiceRoomWalkZone,
} from './roomArchitecture3D.ts';
import {
  CLOSED_ROOM_ARCHITECTURE_SPECS,
  type ClosedInteriorRoomId,
} from '../utils/ceramicArchitectureSpec.ts';
import {
  buildAmericanKitchen3D,
  type ArchitecturalFootprint2D,
} from './americanKitchen3D.ts';
import { buildApartmentJobsiteDetails3D } from './apartmentJobsiteDetails3D.ts';
import { buildDonaMartaRoomShell } from './customRooms.ts';

export interface SupportAreaSpec {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  doorMinX: number;
  doorMaxX: number;
  isExteriorRecess: boolean;
  workstationPos: { x: number; y: number; z: number };
  isOpen?: boolean;
  portalMinX?: number;
  portalMaxX?: number;
}

export interface EnvironmentRoomNodes {
  id: EnvironmentId;
  group: THREE.Group;
  moveisGroup: THREE.Group;
  floorBeforeMesh: THREE.Mesh;
  floorAfterMesh: THREE.Mesh;
  supportFloorMesh?: THREE.Mesh;
  backWallMesh: THREE.Mesh;
  sideWallMesh: THREE.Mesh;
  widthM: number;
  depthM: number;
  wallHeightM: number;
  areaM2: number;
  ladderCornerPos: THREE.Vector3;
  paulaoDefaultPos: THREE.Vector3;
  supportArea: SupportAreaSpec;
}

export interface InteractiveRoomTarget {
  id: string;
  category: 'bucket' | 'tool' | 'workbench' | 'furniture';
  label: string;
  box: THREE.Box3;
  object3D?: THREE.Object3D;
  interactionRadius?: number;
}

export type FloorRenovationState = 'CERAMICA_SUJA' | 'CERAMICA_LIMPA' | 'RESINA_APLICADA';

export interface RoomBuildResult {
  group: THREE.Group;
  environments: Record<EnvironmentId, EnvironmentRoomNodes>;
  getActiveEnvironment: () => EnvironmentRoomNodes;
  setActiveEnvironment: (id: EnvironmentId) => EnvironmentRoomNodes;
  // #region Authoritative Living Room Preset Hooks on RoomBuildResult
  applyLivingRoomPreset?: (preset: 'default' | 'dona_marta') => void;
  syncDirtMaskGeometryToActiveEnv?: () => void;
  applyFloorBeforeSurfaceMaterial?: () => void;
  // #endregion
  setSubstrate: (substrate: SubstrateType) => void;
  getSubstrate: () => SubstrateType;
  setFloorState: (state: FloorRenovationState) => void;
  getFloorState: () => FloorRenovationState;
  setWeather: (weather: WeatherType) => void;
  getWeather: () => WeatherType;
  setFloorDefects: (defectState: DefectState) => void;
  updateEnvironmentAnimation: (
    delta: number,
    elapsedTime: number,
    isDustRiskStage?: boolean
  ) => void;
  floorBeforeMesh: THREE.Mesh;
  floorAfterMesh: THREE.Mesh;
  backWallMesh: THREE.Mesh;
  laserGridGroup: THREE.Group;
  wineStainMesh: THREE.Mesh;
  aluminumSqueegee: THREE.Group;
  setSqueegeeLevelingProgress: (progress: number, customX?: number) => void;
  resetSqueegeeLeveling: () => void;
  startInteractiveResinApplication: () => void;
  stopInteractiveResinApplication: () => void;
  spreadResinAtBlade: (leftX: number, leftZ: number, rightX: number, rightZ: number) => void;
  startFloorCleaning: (resetMask?: boolean) => void;
  resetFloorDirtMask: () => void;
  clearFloorDirtMask: () => void;
  stopFloorCleaning: () => void;
  completeFloorCleaning: () => void;
  setCeramicSandingProgress: (progress01: number) => void;
  setPrimerProgress: (progress01: number) => void;
  isPrimerCoveredAtWorld: (wx: number, wz: number, sampleRadius?: number) => boolean;
  paintPrimerAtWorld: (
    wx: number,
    wz: number,
    radius?: number,
    mode?: 'pour' | 'roll'
  ) => { newlyCovered: number; pct: number };
  setCeramicGroutPuttyVisual: (progress01: number, excessFilm01?: number) => void;
  setCeramicTelegraphEffect: (intensity01: number) => void;
  setFloorWetness: (wetness01: number) => void;
  paintFloorWetnessAtUV: (
    uv: { x: number; y: number },
    radiusMeters?: number,
    sprayYawRad?: number,
    intensity?: number,
    options?: {
      fanAspect?: number;
      blockingBoxes?: ReadonlyArray<THREE.Box3>;
      sourceWorldXZ?: { x: number; z: number };
      maxDeposit?: number;
    }
  ) => void;
  dryFloorWetnessAtWorld: (
    worldX: number,
    worldZ: number,
    radiusMeters?: number,
    delta?: number,
    pushDirX?: number,
    pushDirZ?: number
  ) => void;
  vacuumWetFloorAt: (worldX: number, worldZ: number, radiusM?: number) => void;
  clearAllWetFloor: () => void;
  evaporateFloorWetness: (amount01: number) => void;
  setFloorWetnessImpact: (
    active: boolean,
    uv?: { x: number; y: number },
    elapsedTime?: number
  ) => void;
  getFloorWetnessMaskPercentage: () => number;
  getFloorWetnessAtWorld: (worldX: number, worldZ: number) => number;
  getFloorDirtinessAtWorld: (worldX: number, worldZ: number) => number;
  paintFloorCleanlinessAtWorld: (
    worldX: number,
    worldZ: number,
    radiusMeters?: number,
    amount?: number,
    blockingBoxes?: ReadonlyArray<THREE.Box3>,
    sourceWorldXZ?: { x: number; z: number }
  ) => void;
  setCeramicCleanliness: (clean01: number) => void;
  resetFloorCleanliness: () => void;
  paintDegreaserFoamAtWorld: (
    worldX: number,
    worldZ: number,
    radiusMeters?: number,
    amount?: number,
    sprayDirX?: number,
    sprayDirZ?: number,
    greaseReaction01?: number
  ) => { prevDepth: number; newDepth: number };
  rinseDegreaserFoamAtWorld: (
    worldX: number,
    worldZ: number,
    radiusMeters?: number,
    amount?: number,
    blockingBoxes?: ReadonlyArray<THREE.Box3>,
    sourceWorldXZ?: { x: number; z: number }
  ) => boolean;
  getDegreaserFoamCoverageStats: () => {
    remainingFoamPct: number;
    peakDepth: number;
    hasFoam: boolean;
  };
  clearDegreaserFoamMask: () => void;
  addSandingDustAtWorld: (worldX: number, worldZ: number, radiusPx?: number) => void;
  hasGeneratedSandingDust: () => boolean;
  vacuumAtUV: (uv: { x: number; y: number }, nozzleRadiusPx?: number) => void;
  getFloorCleanedPercentage: () => number;
  getDirtMaskMesh: () => THREE.Mesh;
  sunLight: THREE.DirectionalLight;
  ambientLight: THREE.AmbientLight;
  coveLight: THREE.PointLight;
  updateDoors: (openRatio: number) => void;
  setNightMode: (isNight: boolean) => void;
  setLaserVisible: (visible: boolean) => void;
  setWineVisible: (visible: boolean) => void;
  setRoomCleared: (cleared: boolean) => void;
  setCeilingVisible: (visible: boolean) => void;
  roofColliderBox: THREE.Box3;
  godRaysGroup: THREE.Group;
  isPositionUnderRoof: (pos: THREE.Vector3) => boolean;
  updateWeatherOcclusion: (paulaoPos: THREE.Vector3, cameraPos: THREE.Vector3) => boolean;
  getObstacleColliders: () => THREE.Box3[];
  getArchitecturalEquipmentFootprints: () => ArchitecturalFootprint2D[];
  getInteractiveTargets: () => InteractiveRoomTarget[];
  getFloorHeightAt: (x: number, z: number) => number;
  loadGarageSuvGLB: (url: string) => Promise<void>;
  isGarageSuvGLBLoaded: () => boolean;
  toggleActiveRoomDoor: () => boolean;
  setActiveRoomDoorOpen: (open: boolean) => boolean;
  toggleActiveRoomWindow: () => boolean;
  toggleActiveRoomWindowLeaf: (leaf: 'left' | 'right') => boolean;
  setActiveRoomWindowOpen: (open: boolean) => boolean;
  getActiveRoomArchState: () => {
    hasArch: boolean;
    isDoorOpen: boolean;
    doorOpen01: number;
    isWindowOpen: boolean;
    isLeftLeafOpen: boolean;
    isRightLeafOpen: boolean;
    windowOpen01: number;
    leftLeafOpen01: number;
    rightLeafOpen01: number;
    doorWorldPos: THREE.Vector3 | null;
    windowWorldPos: THREE.Vector3 | null;
    doorHandleWorldPos: THREE.Vector3 | null;
    windowLeftHandleWorldPos: THREE.Vector3 | null;
    windowRightHandleWorldPos: THREE.Vector3 | null;
    doorHandleObject: THREE.Object3D | null;
    leftHandleObject: THREE.Object3D | null;
    rightHandleObject: THREE.Object3D | null;
    doorGroup: THREE.Group | null;
    windowGroup: THREE.Group | null;
    doorStepWorldPos: THREE.Vector3 | null;
    serviceDeliveryAnchorWorldPos: THREE.Vector3 | null;
    serviceDeliveryInwardDir: { x: number; z: number } | null;
    serviceRoomWalkZone: ServiceRoomWalkZone | null;
    doorHitbox: THREE.Object3D | null;
    windowHitbox: THREE.Object3D | null;
    windowLeftHitbox: THREE.Object3D | null;
    windowRightHitbox: THREE.Object3D | null;
  };
  hasActiveCurtain: () => boolean;
  isActiveCurtainRetracted: () => boolean;
  retractActiveCurtain: (retracted?: boolean) => boolean;
  getActiveCurtainWorldPos: () => THREE.Vector3 | null;
  getActiveCurtainObjects: () => THREE.Object3D[];
  setPerimeterMaskingProgress: (pct: number, actorX?: number, actorZ?: number) => void;
  paintPerimeterTapeAtWorld: (wx: number, wz: number, reachRadius?: number) => number;
  findNearestUncoveredTapeCell: (
    wx: number,
    wz: number,
    outTarget: { x: number; z: number; wallYaw: number }
  ) => boolean;
  isPerimeterMaskedDone: () => boolean;
}

export function buildRoom(
  _roomW = 12,
  _roomH = 3.8,
  _roomD = 10,
  _isSoftwareGl = false
): RoomBuildResult {
  const rootGroup = new THREE.Group();
  let activeLivingRoomPreset: 'default' | 'dona_marta' = 'default';
  const archControllersByEnv: Partial<Record<ClosedInteriorRoomId, ClosedRoomArchitectureController>> = {};

  // ---------------------------------------------------------------------------
  // 1. GLOBAL LIGHTING & SPECULAR PORCELAIN REFLECTION LIGHTS
  // ---------------------------------------------------------------------------
  const ambientLight = new THREE.AmbientLight(0xfffcf5, 0.78);
  rootGroup.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.55);
  hemiLight.position.set(0, 8, 0);
  rootGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdfa8, 2.35);
  sunLight.position.set(11.8, 5.2, 1.8);
  sunLight.target.position.set(-1.2, 0.0, 0.2);
  // 1. CORREÇÃO DE LUZ INTERNA (BOX OCCLUSION): única luz com castShadow = true por cômodo (60 FPS estável)
  sunLight.castShadow = true;
  const isMobileGpu =
    (typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '')) ||
    (typeof window !== 'undefined' && window.innerWidth <= 920);
  const shadowDim = isMobileGpu ? 512 : _isSoftwareGl ? 1024 : 2048;
  sunLight.shadow.mapSize.width = shadowDim;
  sunLight.shadow.mapSize.height = shadowDim;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 42;
  sunLight.shadow.camera.left = -13;
  sunLight.shadow.camera.right = 13;
  sunLight.shadow.camera.top = 11;
  sunLight.shadow.camera.bottom = -11;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.022;
  sunLight.shadow.radius = 2.5;
  rootGroup.add(sunLight, sunLight.target);

  // Specular point lights to highlight mirror-like (roughness: 0.01, metalness: 0.15) liquid porcelain
  const coveLight = new THREE.PointLight(0xffdca8, 1.85, 18);
  coveLight.position.set(0, 3.55, -1.5);
  rootGroup.add(coveLight);

  const mirrorHighlightLight1 = new THREE.PointLight(0xffffff, 1.35, 16);
  mirrorHighlightLight1.position.set(-2.2, 2.8, 1.8);
  rootGroup.add(mirrorHighlightLight1);

  const mirrorHighlightLight2 = new THREE.PointLight(0xfff7ed, 1.25, 16);
  mirrorHighlightLight2.position.set(2.4, 2.9, -1.8);
  rootGroup.add(mirrorHighlightLight2);

  // ---------------------------------------------------------------------------
  // 2. SHARED SUBSTRATE & FINISH TEXTURES
  // ---------------------------------------------------------------------------
  const substrateTextures: Record<SubstrateType, THREE.CanvasTexture> = {
    ceramic: generateOldTileTexture(),
    concrete: generateRoughConcreteTexture(),
    burnt_cement: generateBurntCementFloorTexture(),
    old_wood: generateOldWoodFloorTexture(),
  };
  const ceramicRoughnessTex = generateOldTileRoughnessTexture();
  const ceramicBumpTex = generateOldTileBumpTexture();
  const ceramicNormalTex = generateOldTileNormalTexture();

  const resinNormal = generateResinWavesNormal();
  const shadowTex = generateContactShadowTexture(256, 256, 20);
  const tableMarbleTex = generateMarbleTexture(
    '#fbfbfe',
    'rgba(100, 116, 139, 0.42)',
    'rgba(212, 175, 55, 0.55)'
  );
  const travertineMarbleTex = generateMarbleTexture(
    '#efe8dc',
    'rgba(168, 146, 118, 0.42)',
    'rgba(214, 195, 165, 0.38)'
  );
  const darkMirrorEpoxyTex = generateMarbleTexture(
    '#090d16',
    'rgba(148, 163, 184, 0.25)',
    'rgba(212, 175, 55, 0.32)'
  );
  const woodSlatsTex = generateWoodSlatsTexture();
  const polishedConcreteTex = generateCementTexture();
  const ocean3DTex = generateOcean3DPorcelainTexture();
  const flakeEpoxyTex = generateFlakeEpoxyTexture();
  const brickWallTex = generateIndustrialBrickWallTexture();
  const grassLawnTex = generateGrassLawnTexture();

  // 2. DESATIVAR FILTRO PADRÃO / APLICAR ANISOTROPIA MÁXIMA (16) NAS TEXTURAS DO CHÃO E PAREDES
  [
    ...Object.values(substrateTextures),
    ceramicRoughnessTex,
    ceramicBumpTex,
    ceramicNormalTex,
    resinNormal,
    tableMarbleTex,
    travertineMarbleTex,
    darkMirrorEpoxyTex,
    woodSlatsTex,
    polishedConcreteTex,
    ocean3DTex,
    flakeEpoxyTex,
    brickWallTex,
    grassLawnTex,
  ].forEach((tex) => {
    tex.anisotropy = 16;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
  });

  const brushedBrassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.16,
    metalness: 0.92,
  });

  const bronzeMetalMat = new THREE.MeshStandardMaterial({
    color: 0xb4833e,
    roughness: 0.2,
    metalness: 0.9,
  });

  const matteStainlessMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
  });

  const smokedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.58,
    roughness: 0.04,
    metalness: 0.18,
    transmission: 0.42,
    clearcoat: 1.0,
  });

  const walnutWoodMat = new THREE.MeshPhysicalMaterial({
    color: 0x3e2415,
    roughness: 0.24,
    clearcoat: 0.52,
    clearcoatRoughness: 0.14,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x141619,
    roughness: 0.32,
    metalness: 0.28,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.1,
    metalness: 0.95,
  });

  // Animated foliage pivots for Wind ('windy') simulation
  const windFoliagePivots: { pivot: THREE.Object3D; baseRotZ: number; baseRotX: number; phase: number }[] = [];

  // Helper to create lush swaying planters
  function createLuxuryPlanterWithLushFoliage(scale = 1.0, potColor = 0x1e293b): THREE.Group {
    const plantGroup = new THREE.Group();
    const glossyPotMat = new THREE.MeshPhysicalMaterial({
      color: potColor,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
    });

    const brassSaucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.25, 0.04, 24),
      brushedBrassMat
    );
    brassSaucer.position.y = 0.02;

    const potBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.21, 0.5, 28),
      glossyPotMat
    );
    potBody.position.y = 0.27;

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.04, 20),
      new THREE.MeshStandardMaterial({ color: 0x23170f, roughness: 0.92 })
    );
    soil.position.y = 0.5;
    plantGroup.add(brassSaucer, potBody, soil);

    const leafMatDark = new THREE.MeshPhysicalMaterial({
      color: 0x164e2b,
      roughness: 0.22,
      clearcoat: 0.65,
      side: THREE.DoubleSide,
    });
    const leafMatBright = new THREE.MeshPhysicalMaterial({
      color: 0x227442,
      roughness: 0.26,
      clearcoat: 0.55,
      side: THREE.DoubleSide,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x1b4328, roughness: 0.45 });

    const totalLeaves = 12;
    for (let i = 0; i < totalLeaves; i++) {
      const tier = i < 5 ? 0 : i < 9 ? 1 : 2;
      const angle = (i / totalLeaves) * Math.PI * 2 + tier * 0.45;
      const spreadRadius = tier === 0 ? 0.26 : tier === 1 ? 0.18 : 0.09;
      const leafHeight = tier === 0 ? 0.68 : tier === 1 ? 0.92 : 1.15;

      const pBase = new THREE.Vector3(Math.cos(angle) * 0.05, 0.5, Math.sin(angle) * 0.05);
      const pMid = new THREE.Vector3(
        Math.cos(angle) * (spreadRadius * 0.65),
        (0.5 + leafHeight) * 0.52,
        Math.sin(angle) * (spreadRadius * 0.65)
      );
      const pTip = new THREE.Vector3(
        Math.cos(angle) * spreadRadius,
        leafHeight + (i % 3) * 0.05,
        Math.sin(angle) * spreadRadius
      );

      const stemCurve = new THREE.CatmullRomCurve3([pBase, pMid, pTip]);
      const stemMesh = new THREE.Mesh(
        new THREE.TubeGeometry(stemCurve, 10, 0.011, 7, false),
        stemMat
      );
      plantGroup.add(stemMesh);

      const leafPivot = new THREE.Group();
      leafPivot.position.copy(pTip);
      const baseRotX = tier === 0 ? 0.55 : tier === 1 ? 0.35 : 0.18;
      leafPivot.rotation.y = -angle + Math.PI / 2;
      leafPivot.rotation.x = baseRotX;

      const leafBlade = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 14, 12),
        i % 2 === 0 ? leafMatDark : leafMatBright
      );
      leafBlade.scale.set(0.82, 0.06, 1.45);
      leafBlade.position.set(0, 0, 0.12);
      leafPivot.add(leafBlade);
      plantGroup.add(leafPivot);

      windFoliagePivots.push({
        pivot: leafPivot,
        baseRotZ: 0,
        baseRotX,
        phase: i * 0.7 + scale * 1.3,
      });
    }

    plantGroup.scale.setScalar(scale);
    return plantGroup;
  }

  // 2B. CAMPO FÍSICO DE PROFUNDIDADE E POÇAS D'ÁGUA (CanvasTexture 256x256 com difusão 2D e fusão orgânica)
  const WET_MASK_RES = 256;
  const WET_PUDDLE_THRESHOLD = 0.42; // 0..0.42 = Nível 1 (Piso Úmido), > 0.42..1.0 = Nível 2 (Poça Acumulada)
  const wetMaskCanvas = document.createElement('canvas');
  wetMaskCanvas.width = WET_MASK_RES;
  wetMaskCanvas.height = WET_MASK_RES;
  const wetMaskCtx = wetMaskCanvas.getContext('2d', { willReadFrequently: true });
  const wetMaskImgData =
    wetMaskCtx && typeof wetMaskCtx.createImageData === 'function'
      ? wetMaskCtx.createImageData(WET_MASK_RES, WET_MASK_RES)
      : null;
  if (wetMaskCtx) {
    wetMaskCtx.fillStyle = 'rgba(0, 0, 0, 1)';
    wetMaskCtx.fillRect(0, 0, WET_MASK_RES, WET_MASK_RES);
  }
  const wetDepthField = new Float32Array(WET_MASK_RES * WET_MASK_RES);
  const wetDepthScratch = new Float32Array(WET_MASK_RES * WET_MASK_RES);
  const wetSmoothField = new Float32Array(WET_MASK_RES * WET_MASK_RES);
  const wetSmoothTemp = new Float32Array(WET_MASK_RES * WET_MASK_RES);
  const wetCleanField = new Float32Array(WET_MASK_RES * WET_MASK_RES);
  const wetFloorRelief = new Float32Array(WET_MASK_RES * WET_MASK_RES);
  const wetObstacleMask = new Uint8Array(WET_MASK_RES * WET_MASK_RES);
  const WET_HEAD_SOFT_MAX = 4.8;

  const isSegmentBlocked2D = (
    ax: number,
    az: number,
    bx: number,
    bz: number,
    boxes?: ReadonlyArray<THREE.Box3>
  ): boolean => {
    if (!boxes || boxes.length === 0) return false;
    const dx = bx - ax;
    const dz = bz - az;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.isEmpty() || box.min.y > 0.45 || box.max.y < 0.04) continue;
      // Se o destino cai dentro da pegada do obstáculo sólido, bloqueia
      if (bx >= box.min.x && bx <= box.max.x && bz >= box.min.z && bz <= box.max.z) {
        return true;
      }
      // Teste de interseção segmento 2D vs AABB (método slab)
      let tMin = 0.0;
      let tMax = 1.0;
      if (Math.abs(dx) < 1e-6) {
        if (ax < box.min.x || ax > box.max.x) continue;
      } else {
        let tx1 = (box.min.x - ax) / dx;
        let tx2 = (box.max.x - ax) / dx;
        if (tx1 > tx2) {
          const tmp = tx1;
          tx1 = tx2;
          tx2 = tmp;
        }
        tMin = Math.max(tMin, tx1);
        tMax = Math.min(tMax, tx2);
        if (tMin > tMax) continue;
      }
      if (Math.abs(dz) < 1e-6) {
        if (az < box.min.z || az > box.max.z) continue;
      } else {
        let tz1 = (box.min.z - az) / dz;
        let tz2 = (box.max.z - az) / dz;
        if (tz1 > tz2) {
          const tmp = tz1;
          tz1 = tz2;
          tz2 = tmp;
        }
        tMin = Math.max(tMin, tz1);
        tMax = Math.min(tMax, tz2);
        if (tMin > tMax) continue;
      }
      if (tMax >= 0.01 && tMin <= 0.99) {
        return true;
      }
    }
    return false;
  };

  const syncWetObstacleMask = (
    blockingBoxes: ReadonlyArray<THREE.Box3> | undefined,
    floorW: number,
    floorD: number
  ) => {
    wetObstacleMask.fill(0);
    if (!blockingBoxes || blockingBoxes.length === 0) return;
    const invW = 1 / Math.max(0.5, floorW);
    const invD = 1 / Math.max(0.5, floorD);
    for (let i = 0; i < blockingBoxes.length; i++) {
      const box = blockingBoxes[i];
      if (box.isEmpty() || box.min.y > 0.45 || box.max.y < 0.04) continue;
      const gx0 = Math.max(0, Math.floor((box.min.x * invW + 0.5) * WET_MASK_RES));
      const gx1 = Math.min(WET_MASK_RES - 1, Math.ceil((box.max.x * invW + 0.5) * WET_MASK_RES));
      const gy0 = Math.max(0, Math.floor((box.min.z * invD + 0.5) * WET_MASK_RES));
      const gy1 = Math.min(WET_MASK_RES - 1, Math.ceil((box.max.z * invD + 0.5) * WET_MASK_RES));
      if (gx0 > gx1 || gy0 > gy1) continue;
      for (let gy = gy0; gy <= gy1; gy++) {
        const row = gy * WET_MASK_RES;
        for (let gx = gx0; gx <= gx1; gx++) {
          wetObstacleMask[row + gx] = 1;
        }
      }
    }
  };
  for (let gy = 0; gy < WET_MASK_RES; gy++) {
    const v = gy / WET_MASK_RES;
    const tileV = (v * 20.0) % 1.0;
    const groutDistV = Math.min(tileV, 1.0 - tileV);
    const groutV = groutDistV < 0.09 ? 1.0 - groutDistV / 0.09 : 0.0;
    for (let gx = 0; gx < WET_MASK_RES; gx++) {
      const u = gx / WET_MASK_RES;
      const tileU = (u * 20.0) % 1.0;
      const groutDistU = Math.min(tileU, 1.0 - tileU);
      const groutU = groutDistU < 0.09 ? 1.0 - groutDistU / 0.09 : 0.0;
      const groutChannel = Math.max(groutU, groutV);

      const n1 = Math.sin(u * 19.0 + Math.cos(v * 15.0) * 1.2) * Math.cos(v * 21.0 + Math.sin(u * 13.0) * 1.1);
      const n2 = Math.sin(u * 47.0 - v * 41.0 + 1.7) * Math.cos(u * 37.0 + v * 53.0);
      const n3 = Math.sin(u * 89.0 + v * 83.0) * 0.5;
      // Micro-desnível suave + canaletas sutis dos rejuntes (20x20 placas) para guiar o escorrimento contínuo
      wetFloorRelief[gy * WET_MASK_RES + gx] =
        (n1 * 0.52 + n2 * 0.32 + n3 * 0.16) * 0.028 - groutChannel * 0.022;
    }
  }

  const wetMaskTex = new THREE.CanvasTexture(wetMaskCanvas);
  wetMaskTex.wrapS = THREE.ClampToEdgeWrapping;
  wetMaskTex.wrapT = THREE.ClampToEdgeWrapping;
  wetMaskTex.minFilter = THREE.LinearFilter;
  wetMaskTex.magFilter = THREE.LinearFilter;
  wetMaskTex.generateMipmaps = false;
  wetMaskTex.needsUpdate = true;

  // 2C. CARIMBOS ZERO-GC DA LIXADEIRA ORBITAL (PRE-DESENHADOS 1X NO BOOT) + CAMADA PERMANENTE DE ARRANHOES/FOSQUEAMENTO
  const SANDER_STAMP_SIZE = 128;
  const SANDER_STAMP_HALF = SANDER_STAMP_SIZE * 0.5;
  const SANDER_SCRATCH_RES = 1024;

  const createBootSanderRand = (seedInit: number) => {
    let s = seedInit >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  // Carimbo 1 (128x128): Arranhoes orbitais finos + fosqueamento suave sem borda dura artificial
  const createSanderScratchStampCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = SANDER_STAMP_SIZE;
    c.height = SANDER_STAMP_SIZE;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const rand = createBootSanderRand(0x5a17d3);
    const half = SANDER_STAMP_HALF;

    // 1) Base fosca semi-transparente (quebra do brilho do esmalte ceramico, fade organico sem borda dura)
    const matteGrad = ctx.createRadialGradient(half, half, 4, half, half, 60);
    matteGrad.addColorStop(0.0, 'rgba(224, 221, 215, 0.30)');
    matteGrad.addColorStop(0.55, 'rgba(219, 216, 209, 0.27)');
    matteGrad.addColorStop(0.78, 'rgba(213, 210, 203, 0.13)');
    matteGrad.addColorStop(0.93, 'rgba(210, 207, 200, 0.03)');
    matteGrad.addColorStop(1.0, 'rgba(210, 207, 200, 0.0)');
    ctx.fillStyle = matteGrad;
    ctx.beginPath();
    ctx.arc(half, half, 60, 0, Math.PI * 2);
    ctx.fill();

    // 2) Micro-arcos/riscos orbitais excentricos reforcados (swirl marks claros/foscos nitidos no centro varrido)
    ctx.lineCap = 'round';
    for (let i = 0; i < 84; i++) {
      const ox = (rand() - 0.5) * 16;
      const oy = (rand() - 0.5) * 16;
      const maxR = Math.max(8, 53 - Math.hypot(ox, oy));
      const r = 6 + rand() * (maxR - 6);
      const startAng = rand() * Math.PI * 2;
      const sweep = 0.65 + rand() * 2.15;
      const isFrostedHighlight = i % 3 !== 0;
      const alpha = isFrostedHighlight ? 0.28 + rand() * 0.30 : 0.14 + rand() * 0.16;
      ctx.strokeStyle = isFrostedHighlight
        ? `rgba(250, 248, 243, ${alpha.toFixed(3)})`
        : `rgba(108, 103, 97, ${alpha.toFixed(3)})`;
      ctx.lineWidth = isFrostedHighlight ? 0.55 + rand() * 0.65 : 0.45 + rand() * 0.48;
      ctx.beginPath();
      ctx.arc(half + ox, half + oy, r, startAng, startAng + sweep);
      ctx.stroke();
    }

    // 2b) Arcos orbitais finos de alta definicao (assinatura de lixa orbital excentrica no miolo)
    for (let s = 0; s < 26; s++) {
      const ox = (rand() - 0.5) * 12;
      const oy = (rand() - 0.5) * 12;
      const r = 9 + rand() * 34;
      const startAng = rand() * Math.PI * 2;
      const sweep = 1.35 + rand() * 1.95;
      const alpha = 0.34 + rand() * 0.28;
      ctx.strokeStyle =
        s % 4 === 0
          ? `rgba(118, 113, 106, ${(alpha * 0.52).toFixed(3)})`
          : `rgba(252, 250, 246, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 0.48 + rand() * 0.42;
      ctx.beginPath();
      ctx.arc(half + ox, half + oy, r, startAng, startAng + sweep);
      ctx.stroke();
    }

    // 3) Micro-abrasao granulada do esmalte (micro-pontos internos para aspecto fosco natural)
    for (let g = 0; g < 96; g++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * 51;
      const px = half + Math.cos(ang) * rad;
      const py = half + Math.sin(ang) * rad;
      const dotR = 0.45 + rand() * 0.65;
      const a = (0.12 + rand() * 0.18) * (1 - (rad / 58) * 0.65);
      ctx.fillStyle =
        g % 2 === 0
          ? `rgba(242, 240, 234, ${a.toFixed(3)})`
          : `rgba(148, 144, 138, ${(a * 0.75).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) Mascara radial de suavizacao final (destination-in) para eliminar qualquer borda dura
    ctx.globalCompositeOperation = 'destination-in';
    const featherGrad = ctx.createRadialGradient(half, half, 30, half, half, 62);
    featherGrad.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
    featherGrad.addColorStop(0.68, 'rgba(0, 0, 0, 0.92)');
    featherGrad.addColorStop(0.86, 'rgba(0, 0, 0, 0.36)');
    featherGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = featherGrad;
    ctx.fillRect(0, 0, SANDER_STAMP_SIZE, SANDER_STAMP_SIZE);
    ctx.globalCompositeOperation = 'source-over';

    return c;
  };

  // Carimbo 2A (128x128, boot-only): Disco suave interno (0.0 -> 0.76*R) para varredura centrifuga sob o prato via destination-out
  const createSanderCenterClearStampCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = SANDER_STAMP_SIZE;
    c.height = SANDER_STAMP_SIZE;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const half = SANDER_STAMP_HALF;
    // Escala radial calibrada para 0.0 -> 0.76 * R (onde half = 1.0 * R -> 0.76 * 64 = 48.64 px)
    const clearRadiusPx = half * 0.76;
    const clearGrad = ctx.createRadialGradient(half, half, 2, half, half, clearRadiusPx);
    clearGrad.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
    clearGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.96)');
    clearGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0.62)');
    clearGrad.addColorStop(0.93, 'rgba(0, 0, 0, 0.16)');
    clearGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = clearGrad;
    ctx.beginPath();
    ctx.arc(half, half, clearRadiusPx, 0, Math.PI * 2);
    ctx.fill();
    return c;
  };

  // Carimbo 2B (128x128, boot-only): Veu central ultra-leve de poeira calcarea residual no miolo do prato
  const createSanderCenterVeilStampCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = SANDER_STAMP_SIZE;
    c.height = SANDER_STAMP_SIZE;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const rand = createBootSanderRand(0x9e3779);
    const half = SANDER_STAMP_HALF;
    const veilGrad = ctx.createRadialGradient(half, half, 2, half, half, 54);
    veilGrad.addColorStop(0.0, 'rgba(232, 227, 218, 0.85)');
    veilGrad.addColorStop(0.62, 'rgba(230, 225, 216, 0.68)');
    veilGrad.addColorStop(0.86, 'rgba(227, 222, 212, 0.24)');
    veilGrad.addColorStop(1.0, 'rgba(227, 222, 212, 0.0)');
    ctx.fillStyle = veilGrad;
    ctx.beginPath();
    ctx.arc(half, half, 54, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 64; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * 44;
      const px = half + Math.cos(ang) * rad;
      const py = half + Math.sin(ang) * rad;
      const r = 0.6 + rand() * 1.1;
      const a = 0.25 + rand() * 0.35;
      ctx.fillStyle = `rgba(242, 238, 229, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  };

  // Carimbo 2C (128x128, boot-only, 2 variantes pre-rotacionadas): Anel centrifugo 0.72*R -> 1.24*R com pico em ~0.92*R, harmonicos sin(5*t)+cos(11*t), micro-grumos e miolo <= 0.06
  const createSanderRimPileStampCanvas = (variantIndex: number): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = SANDER_STAMP_SIZE;
    c.height = SANDER_STAMP_SIZE;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const rand = createBootSanderRand(variantIndex === 0 ? 0xd057a1 : 0x7c3b29);
    const half = SANDER_STAMP_HALF;
    const baseRot = variantIndex === 0 ? 0.0 : 1.79;
    const phaseA = variantIndex === 0 ? 0.35 : 2.15;
    const phaseB = variantIndex === 0 ? 1.1 : 3.45;
    const phaseC = variantIndex === 0 ? 0.7 : 2.8;
    const maxStampR = 1.24; // 62px corresponde a 1.24 * R do prato

    const smoothstep = (e0: number, e1: number, x: number): number => {
      const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    // 1) Perfil radial centrifugo modulado por harmonicos angulares (boot-only ImageData)
    const img = ctx.createImageData(SANDER_STAMP_SIZE, SANDER_STAMP_SIZE);
    const data = img.data;
    for (let y = 0; y < SANDER_STAMP_SIZE; y++) {
      const dy = y - half;
      for (let x = 0; x < SANDER_STAMP_SIZE; x++) {
        const dx = x - half;
        const distPx = Math.hypot(dx, dy);
        const rR = (distPx / 62) * maxStampR;
        const idx = (y * SANDER_STAMP_SIZE + x) * 4;
        if (rR > maxStampR) {
          data[idx + 3] = 0;
          continue;
        }

        const t = Math.atan2(dy, dx) + baseRot;
        const harmonic =
          Math.sin(5 * t + phaseA) * 0.048 +
          Math.cos(11 * t + phaseB) * 0.028 +
          Math.sin(17 * t + phaseC) * 0.012;
        // Ruido granular deterministico por pixel para borda organica
        const hash = Math.sin(x * 12.9898 + y * 78.233 + variantIndex * 37.719) * 43758.5453;
        const grain = hash - Math.floor(hash);

        const rInner = 0.72 + harmonic * 0.48;
        const rPeak = 0.92 + harmonic * 0.65;
        const rOuter = Math.min(1.235, 1.18 + harmonic * 1.1 + (grain - 0.5) * 0.08);

        let alpha = 0;
        if (rR < 0.65) {
          // Miolo (0..0.65 * R) quase limpo (alpha <= 0.06)
          alpha = (0.025 + grain * 0.028) * smoothstep(0.0, 0.55, rR);
        } else if (rR < rPeak) {
          const innerVeil = 0.045 * (1 - smoothstep(0.65, rInner, rR));
          const rise = smoothstep(Math.max(0.66, rInner - 0.04), rPeak, rR);
          const ridgeGain = 0.86 + Math.sin(5 * t + phaseA) * 0.08 + Math.cos(11 * t + phaseB) * 0.06;
          alpha = Math.max(innerVeil, rise * ridgeGain * (0.88 + grain * 0.12));
        } else {
          const fall = 1 - smoothstep(rPeak, rOuter, rR);
          const granularFall = fall * (0.76 + grain * 0.36 * (0.5 + 0.5 * fall));
          const ridgeGain = 0.86 + Math.sin(5 * t + phaseA) * 0.08 + Math.cos(11 * t + phaseB) * 0.06;
          alpha = granularFall * ridgeGain;
        }

        // Suavizacao de seguranca na borda extrema do canvas (60..63px)
        const safetyFade = 1 - smoothstep(59.5, 63.0, distPx);
        alpha = Math.max(0, Math.min(0.95, alpha * safetyFade));

        const shade = 228 + Math.round(grain * 18);
        data[idx] = Math.min(250, shade + 4);
        data[idx + 1] = Math.min(246, shade);
        data[idx + 2] = Math.max(206, shade - 9);
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);

    // 2) Micro-grumos organicos de po calcario empilhados sobre a crista do cordao (~0.84*R .. 1.12*R)
    for (let i = 0; i < 42; i++) {
      const t = (i / 42) * Math.PI * 2 + baseRot + (rand() - 0.5) * 0.18;
      const hMod = Math.sin(5 * t + phaseA) * 0.048 + Math.cos(11 * t + phaseB) * 0.028;
      const rR = 0.84 + hMod * 0.75 + rand() * 0.22;
      const radPx = (rR / maxStampR) * 62;
      const px = half + Math.cos(t - baseRot) * radPx;
      const py = half + Math.sin(t - baseRot) * radPx;
      const clumpR = 3.2 + rand() * 5.2;
      const alpha = 0.28 + rand() * 0.34;
      const tint = i % 2 === 0 ? '242, 238, 230' : '232, 227, 217';
      const clumpGrad = ctx.createRadialGradient(px, py, 0.4, px, py, clumpR);
      clumpGrad.addColorStop(0.0, `rgba(${tint}, ${alpha.toFixed(3)})`);
      clumpGrad.addColorStop(0.58, `rgba(${tint}, ${(alpha * 0.48).toFixed(3)})`);
      clumpGrad.addColorStop(1.0, `rgba(${tint}, 0.0)`);
      ctx.fillStyle = clumpGrad;
      ctx.beginPath();
      ctx.arc(px, py, clumpR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) Granulado mineral fino espalhado na saia externa do cordao (0.76*R .. 1.20*R)
    for (let p = 0; p < 220; p++) {
      const t = rand() * Math.PI * 2;
      const hMod = Math.sin(5 * (t + baseRot) + phaseA) * 0.045 + Math.cos(11 * (t + baseRot) + phaseB) * 0.025;
      const rR = 0.76 + hMod * 0.7 + rand() * 0.42;
      const radPx = Math.min(60.5, (rR / maxStampR) * 62);
      const px = half + Math.cos(t) * radPx;
      const py = half + Math.sin(t) * radPx;
      const grainR = 0.55 + rand() * 1.15;
      const alpha = 0.32 + rand() * 0.42;
      ctx.fillStyle =
        p % 3 === 0
          ? `rgba(247, 244, 237, ${alpha.toFixed(3)})`
          : p % 3 === 1
            ? `rgba(235, 230, 220, ${alpha.toFixed(3)})`
            : `rgba(222, 216, 205, ${(alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, grainR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) Limpeza suave do miolo (garante alpha <= 0.06 em 0..0.65*R) e fade externo sem recorte
    ctx.globalCompositeOperation = 'destination-in';
    const outerFade = ctx.createRadialGradient(half, half, 52, half, half, 63);
    outerFade.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
    outerFade.addColorStop(0.7, 'rgba(0, 0, 0, 0.88)');
    outerFade.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = outerFade;
    ctx.fillRect(0, 0, SANDER_STAMP_SIZE, SANDER_STAMP_SIZE);
    ctx.globalCompositeOperation = 'source-over';

    return c;
  };

  // Carimbo 3 (128x128): Pincel circular suave pre-alocado para apagar o po em sanderDustCanvas via destination-out (Zero-GC)
  const createVacuumEraseBrushCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = SANDER_STAMP_SIZE;
    c.height = SANDER_STAMP_SIZE;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const half = SANDER_STAMP_HALF;
    const eraseGrad = ctx.createRadialGradient(half, half, 4, half, half, 62);
    eraseGrad.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
    eraseGrad.addColorStop(0.62, 'rgba(0, 0, 0, 0.98)');
    eraseGrad.addColorStop(0.84, 'rgba(0, 0, 0, 0.64)');
    eraseGrad.addColorStop(0.95, 'rgba(0, 0, 0, 0.16)');
    eraseGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = eraseGrad;
    ctx.beginPath();
    ctx.arc(half, half, 62, 0, Math.PI * 2);
    ctx.fill();
    return c;
  };

  const sanderScratchStamp = createSanderScratchStampCanvas();
  const sanderCenterClearStamp = createSanderCenterClearStampCanvas();
  const sanderCenterVeilStamp = createSanderCenterVeilStampCanvas();
  const sanderRimPileStamps: readonly [HTMLCanvasElement, HTMLCanvasElement] = [
    createSanderRimPileStampCanvas(0),
    createSanderRimPileStampCanvas(1),
  ];
  const vacuumEraseBrushStamp = createVacuumEraseBrushCanvas();

  const sanderScratchCanvas = document.createElement('canvas');
  sanderScratchCanvas.width = SANDER_SCRATCH_RES;
  sanderScratchCanvas.height = SANDER_SCRATCH_RES;
  const sanderScratchCtx = sanderScratchCanvas.getContext('2d');
  if (sanderScratchCtx) {
    sanderScratchCtx.clearRect(0, 0, SANDER_SCRATCH_RES, SANDER_SCRATCH_RES);
  }
  const sanderScratchTex = new THREE.CanvasTexture(sanderScratchCanvas);
  sanderScratchTex.colorSpace = THREE.SRGBColorSpace;
  sanderScratchTex.wrapS = THREE.ClampToEdgeWrapping;
  sanderScratchTex.wrapT = THREE.ClampToEdgeWrapping;
  sanderScratchTex.minFilter = THREE.LinearFilter;
  sanderScratchTex.magFilter = THREE.LinearFilter;
  sanderScratchTex.anisotropy = 8;
  sanderScratchTex.generateMipmaps = false;
  sanderScratchTex.needsUpdate = true;

  // Camada dedicada visivel de po fino de lixamento (1024x1024) no proprio floorBeforeMesh (removida exclusivamente pelo aspirador)
  const SANDER_DUST_RES = 1024;
  const sanderDustCanvas = document.createElement('canvas');
  sanderDustCanvas.width = SANDER_DUST_RES;
  sanderDustCanvas.height = SANDER_DUST_RES;
  const sanderDustCtx = sanderDustCanvas.getContext('2d');
  if (sanderDustCtx) {
    sanderDustCtx.clearRect(0, 0, SANDER_DUST_RES, SANDER_DUST_RES);
  }
  const sanderDustTexture = new THREE.CanvasTexture(sanderDustCanvas);
  sanderDustTexture.colorSpace = THREE.SRGBColorSpace;
  sanderDustTexture.wrapS = THREE.ClampToEdgeWrapping;
  sanderDustTexture.wrapT = THREE.ClampToEdgeWrapping;
  sanderDustTexture.minFilter = THREE.LinearFilter;
  sanderDustTexture.magFilter = THREE.LinearFilter;
  sanderDustTexture.anisotropy = 8;
  sanderDustTexture.generateMipmaps = false;
  sanderDustTexture.needsUpdate = true;

  let hasSandingScratches = false;
  let hasSanderDustOnFloor = false;
  let hasPrevSandingPt = false;
  let prevSandingDustX = 0;
  let prevSandingDustY = 0;
  let prevSandingScratchX = 0;
  let prevSandingScratchY = 0;
  let hasPrevVacuumDustPt = false;
  let prevVacuumDustX = 0;
  let prevVacuumDustY = 0;
  let sanderStampCounter = 0;

  const clearSanderScratchMask = () => {
    hasPrevSandingPt = false;
    if (!hasSandingScratches) return;
    hasSandingScratches = false;
    if (sanderScratchCtx) {
      sanderScratchCtx.clearRect(0, 0, SANDER_SCRATCH_RES, SANDER_SCRATCH_RES);
      sanderScratchTex.needsUpdate = true;
    }
  };

  const clearSanderDustMask = () => {
    hasPrevVacuumDustPt = false;
    if (!hasSanderDustOnFloor) return;
    hasSanderDustOnFloor = false;
    if (sanderDustCtx) {
      sanderDustCtx.clearRect(0, 0, SANDER_DUST_RES, SANDER_DUST_RES);
      sanderDustTexture.needsUpdate = true;
    }
  };

  const wetFloorShaderUniforms = {
    uWetMaskMap: { value: wetMaskTex },
    uSanderScratchMap: { value: sanderScratchTex },
    uSanderDustMap: { value: sanderDustTexture },
    uWetTime: { value: 0 },
    uJetImpactUv: { value: new THREE.Vector2(0.5, 0.5) },
    uJetActive: { value: 0 },
    uWetFloorSize: { value: new THREE.Vector2(20, 15) },
    uCeramicCleanliness: { value: 0 },
    uIsCeramicSubstrate: { value: 1 },
    uPrimerProgress: { value: 0 },
  };

  const floorBeforeProgramCacheKey = () => 'floor-wet-pbr-v9';
  const floorBeforeOnBeforeCompile: THREE.Material['onBeforeCompile'] = function (
    this: THREE.Material,
    shader
  ) {
    shader.uniforms.uWetMaskMap = wetFloorShaderUniforms.uWetMaskMap;
    shader.uniforms.uSanderScratchMap = wetFloorShaderUniforms.uSanderScratchMap;
    shader.uniforms.uSanderDustMap = wetFloorShaderUniforms.uSanderDustMap;
    shader.uniforms.uWetTime = wetFloorShaderUniforms.uWetTime;
    shader.uniforms.uJetImpactUv = wetFloorShaderUniforms.uJetImpactUv;
    shader.uniforms.uJetActive = wetFloorShaderUniforms.uJetActive;
    shader.uniforms.uWetFloorSize = wetFloorShaderUniforms.uWetFloorSize;
    shader.uniforms.uCeramicCleanliness = wetFloorShaderUniforms.uCeramicCleanliness;
    shader.uniforms.uIsCeramicSubstrate = wetFloorShaderUniforms.uIsCeramicSubstrate;
    shader.uniforms.uPrimerProgress = wetFloorShaderUniforms.uPrimerProgress;
    this.userData.floorWetShader = shader;

    shader.vertexShader =
      `varying vec2 vWetFloorUv;\nvarying vec3 vWetTangentView;\nvarying vec3 vWetBitangentView;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWetFloorUv = uv;
        vWetTangentView = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) );
        vWetBitangentView = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );`
      );

    shader.fragmentShader =
      `uniform sampler2D uWetMaskMap;
      uniform sampler2D uSanderScratchMap;
      uniform sampler2D uSanderDustMap;
      uniform float uWetTime;
      uniform vec2 uJetImpactUv;
      uniform float uJetActive;
      uniform vec2 uWetFloorSize;
      uniform float uCeramicCleanliness;
      uniform float uIsCeramicSubstrate;
      uniform float uPrimerProgress;
      varying vec2 vWetFloorUv;
      varying vec3 vWetTangentView;
      varying vec3 vWetBitangentView;
      float wetHash21( vec2 p ) {
        p = fract( p * vec2( 123.34, 456.21 ) );
        p += dot( p, p + 45.32 );
        return fract( p.x * p.y );
      }
      float wetValueNoise( vec2 p ) {
        vec2 i = floor( p );
        vec2 f = fract( p );
        vec2 u = f * f * ( 3.0 - 2.0 * f );
        float a = wetHash21( i );
        float b = wetHash21( i + vec2( 1.0, 0.0 ) );
        float c = wetHash21( i + vec2( 0.0, 1.0 ) );
        float d = wetHash21( i + vec2( 1.0, 1.0 ) );
        return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y );
      }
      float wetFbm2( vec2 p ) {
        return wetValueNoise( p ) * 0.65 + wetValueNoise( p * 2.13 + vec2( 5.2, 1.3 ) ) * 0.35;
      }\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec4 wetMaskTexSample = texture2D( uWetMaskMap, vWetFloorUv );
          float wetRaw = wetMaskTexSample.r;
          float wetSmoothField = wetMaskTexSample.g;
          float ceramicLocalClean = wetMaskTexSample.b;
          float ceramicCleanFactor = clamp( max( ceramicLocalClean, uCeramicCleanliness * 0.62 ) + uCeramicCleanliness * 0.24, 0.0, 1.0 ) * uIsCeramicSubstrate;
          if ( ceramicCleanFactor > 0.004 ) {
            float rawTileLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
            float dirtyOilAndGroutMask = smoothstep( 0.48, 0.14, rawTileLuma );
            vec3 refreshedDark = clamp( diffuseColor.rgb * 1.72 + vec3( 0.11, 0.112, 0.115 ), 0.0, 0.84 );
            vec3 refreshedTile = clamp( diffuseColor.rgb * vec3( 1.12, 1.14, 1.18 ) + vec3( 0.035, 0.038, 0.042 ), 0.0, 0.96 );
            diffuseColor.rgb = mix( diffuseColor.rgb, refreshedTile, ceramicCleanFactor * ( 1.0 - dirtyOilAndGroutMask * 0.45 ) * 0.85 );
            diffuseColor.rgb = mix( diffuseColor.rgb, refreshedDark, ceramicCleanFactor * dirtyOilAndGroutMask * 0.88 );
          }

          // Mascara de vinco de rejunte capturada antes dos riscos/poeira para retencao mineral nos rejuntes
          vec2 wetWorldXY = ( vWetFloorUv - 0.5 ) * uWetFloorSize;
          float tileLumaBeforeSand = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
          float sanderGroutMask = smoothstep( 0.68, 0.42, tileLumaBeforeSand ) * uIsCeramicSubstrate;
          float primerInv = 1.0 - clamp( uPrimerProgress, 0.0, 1.0 );

          // Camada permanente de arranhoes orbitais e fosqueamento (sobre o piso base, abaixo da poeira removivel e selada pelo primer)
          vec4 sanderScratchSample = texture2D( uSanderScratchMap, vWetFloorUv );
          float sanderScratchMask = clamp( sanderScratchSample.a, 0.0, 1.0 );
          if ( sanderScratchMask > 0.004 ) {
            float primerSealFactor = clamp( uPrimerProgress * 0.80, 0.0, 0.80 );
            float scratchCoverage = pow( sanderScratchMask, 0.68 );
            float visibleScratchStrength = clamp( scratchCoverage * ( 1.0 - primerSealFactor ), 0.0, 1.0 );

            float gritNoise = wetValueNoise( wetWorldXY * 58.0 );
            float fineSwirlGrain = ( gritNoise - 0.5 ) * 0.11;
            float lightSubstrateFactor = smoothstep( 0.36, 0.70, tileLumaBeforeSand );

            vec3 desaturatedBase = mix( diffuseColor.rgb, vec3( tileLumaBeforeSand ), visibleScratchStrength * 0.72 );
            vec3 abradedDarkFloor = clamp( desaturatedBase * 0.82 + vec3( 0.24, 0.235, 0.225 ) + vec3( fineSwirlGrain ), 0.0, 0.94 );
            vec3 abradedLightFloor = clamp( desaturatedBase * 0.68 + vec3( 0.088, 0.090, 0.094 ) + vec3( fineSwirlGrain * 1.15 ), 0.0, 0.90 );
            vec3 matteAbradedBase = mix( abradedDarkFloor, abradedLightFloor, lightSubstrateFactor );

            float scratchStrokeWeight = mix( 0.58, 0.36, lightSubstrateFactor );
            vec3 scratchTint = mix(
              matteAbradedBase,
              clamp( sanderScratchSample.rgb * mix( 1.05, 0.92, lightSubstrateFactor ) + vec3( fineSwirlGrain * 0.6 ), 0.0, 0.96 ),
              scratchStrokeWeight
            );
            diffuseColor.rgb = mix( diffuseColor.rgb, scratchTint, clamp( visibleScratchStrength * 0.88, 0.0, 0.92 ) );
          }

          // Camada dedicada removivel de po ceramico centrifugo (cor calcarea + retencao em rejunte + relevo 3D de montinho por 2 taps vizinhos)
          vec4 sanderDustSample = texture2D( uSanderDustMap, vWetFloorUv );
          float sanderDustAlpha = clamp( sanderDustSample.a, 0.0, 1.0 ) * primerInv;
          float sanderDustEffective = clamp( sanderDustAlpha + sanderGroutMask * smoothstep( 0.03, 0.26, sanderDustAlpha ) * 0.24, 0.0, 1.0 );
          vec2 sanderDustGrad = vec2( 0.0 );
          if ( sanderDustAlpha > 0.004 ) {
            vec2 dustStep = vec2( 2.0 / 1024.0 );
            float dRight = texture2D( uSanderDustMap, vWetFloorUv + vec2( dustStep.x, 0.0 ) ).a * primerInv;
            float dUp = texture2D( uSanderDustMap, vWetFloorUv + vec2( 0.0, dustStep.y ) ).a * primerInv;
            float du = dRight - sanderDustAlpha;
            float dv = dUp - sanderDustAlpha;
            sanderDustGrad = vec2( du, dv );

            float pileBody = smoothstep( 0.42, 0.88, sanderDustEffective );
            float dustPowderGrain = ( wetValueNoise( wetWorldXY * 72.0 ) - 0.5 ) * 0.05;
            vec3 chalkMineral = mix( vec3( 0.91, 0.895, 0.86 ), vec3( 0.965, 0.952, 0.925 ), pileBody * 0.65 );
            vec3 chalkDustAlbedo = mix( chalkMineral, sanderDustSample.rgb, 0.22 ) + vec3( dustPowderGrain );

            float ridgeSlopeLight = clamp( ( -du * 0.72 - dv * 0.69 ) * 2.9, -0.42, 0.42 );
            float gradMag = length( sanderDustGrad );
            float crestLift = pileBody * 0.08 + max( ridgeSlopeLight, 0.0 ) * 0.18 * smoothstep( 0.10, 0.52, sanderDustEffective );
            float backShade = max( -ridgeSlopeLight, 0.0 ) * 0.20 * smoothstep( 0.08, 0.48, sanderDustEffective );
            float outerBaseAO = smoothstep( 0.015, 0.22, gradMag ) * smoothstep( 0.72, 0.12, sanderDustEffective ) * smoothstep( 0.012, 0.14, sanderDustEffective ) * 0.34;

            diffuseColor.rgb *= ( 1.0 - outerBaseAO * 0.72 );
            chalkDustAlbedo = clamp( chalkDustAlbedo * ( 1.0 + crestLift - backShade ) - vec3( 0.065, 0.060, 0.054 ) * outerBaseAO, 0.0, 0.99 );
            float dustCover = clamp( pow( sanderDustEffective, 0.72 ) * 0.96, 0.0, 0.97 );
            diffuseColor.rgb = mix( diffuseColor.rgb, chalkDustAlbedo, dustCover );
          }

          float wetEdgeJitter = ( wetFbm2( wetWorldXY * 2.25 ) - 0.5 ) * 0.115 + ( wetValueNoise( wetWorldXY * 6.4 ) - 0.5 ) * 0.045;
          float wetPresence = smoothstep( 0.008, 0.14, max( wetRaw, wetSmoothField ) );
          float wetEffDepth = clamp( mix( wetSmoothField, wetRaw, 0.44 ) + wetEdgeJitter * wetPresence, 0.0, 1.0 );

          float wetDampMask = smoothstep( 0.015, 0.30, wetEffDepth );
          float puddleMask = smoothstep( 0.405, 0.455, wetEffDepth );
          float puddleThickness = smoothstep( 0.42, 0.96, wetEffDepth );
          float puddleMeniscusRim = smoothstep( 0.375, 0.425, wetEffDepth ) * ( 1.0 - smoothstep( 0.425, 0.485, wetEffDepth ) );

          float wetTileLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
          float wetGroutMask = smoothstep( 0.72, 0.48, wetTileLuma );
          float wetDarken = mix( 1.0, 0.78 - 0.04 * puddleThickness, wetDampMask );
          wetDarken = mix( wetDarken, 0.52, wetDampMask * wetGroutMask );
          wetDarken -= puddleMeniscusRim * 0.065;
          diffuseColor.rgb *= clamp( wetDarken, 0.34, 1.0 );

          vec3 puddleWaterTint = diffuseColor.rgb * mix( vec3( 0.92, 0.97, 1.02 ), vec3( 0.84, 0.93, 0.99 ), puddleThickness ) + vec3( 0.010, 0.022, 0.032 ) * ( 0.4 + 0.6 * puddleThickness );
          diffuseColor.rgb = mix( diffuseColor.rgb, puddleWaterTint, puddleMask * 0.65 );
          diffuseColor.rgb += vec3( 0.028, 0.036, 0.044 ) * puddleMeniscusRim;
          if ( uPrimerProgress > 0.005 ) {
            // Primer selador: escurece sutilmente o substrato com filme úmido/acetinado sem cobrir como tinta
            diffuseColor.rgb *= mix( 1.0, 0.935, uPrimerProgress );
          }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if ( ceramicCleanFactor > 0.004 ) {
            float cleanTargetRough = clamp( roughnessFactor * 0.66 + 0.18, 0.34, 0.78 );
            roughnessFactor = mix( roughnessFactor, cleanTargetRough, ceramicCleanFactor * ( 1.0 - wetDampMask ) * 0.78 );
          }
          float scratchMatteResponse = smoothstep( 0.03, 0.48, sanderScratchMask ) * primerInv;
          float dustMatteResponse = smoothstep( 0.02, 0.35, sanderDustEffective );
          float dustAndScratchRoughMask = clamp( max( dustMatteResponse, scratchMatteResponse * 0.96 ), 0.0, 1.0 ) * ( 1.0 - wetDampMask );
          if ( dustAndScratchRoughMask > 0.004 ) {
            // Fosco calcario seco de poeira e riscos orbitais (quebra total do brilho do esmalte)
            roughnessFactor = mix( roughnessFactor, 0.98, dustAndScratchRoughMask );
          }
          if ( uPrimerProgress > 0.005 ) {
            // Transição limpa do primer selador: acabamento levemente acetinado/úmido (~0.22)
            roughnessFactor = mix( roughnessFactor, 0.22, uPrimerProgress * ( 1.0 - wetDampMask ) );
          }
          float wetTargetRough = mix( 0.075, 0.018, puddleMask );
          roughnessFactor = mix( roughnessFactor, wetTargetRough, wetDampMask );`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          if ( sanderDustAlpha > 0.012 && wetEffDepth <= 0.015 ) {
            float dustFlatMask = smoothstep( 0.12, 0.68, sanderDustEffective ) * 0.72;
            float dustPileBump = smoothstep( 0.04, 0.65, sanderDustEffective ) * 0.85;
            normal = normalize( mix( normal, nonPerturbedNormal, dustFlatMask ) );
            normal = normalize( normal - ( vWetTangentView * sanderDustGrad.x + vWetBitangentView * sanderDustGrad.y ) * dustPileBump );
          }
          if ( wetEffDepth > 0.015 ) {
            normal = normalize( mix( normal, nonPerturbedNormal, wetDampMask * 0.35 + puddleMask * 0.56 ) );
          }`
        )
        .replace(
          '#include <clearcoat_normal_fragment_maps>',
          `#include <clearcoat_normal_fragment_maps>
          #ifdef USE_CLEARCOAT
          if ( wetEffDepth > 0.015 ) {
            vec2 texStep = vec2( 1.0 / 256.0 );
            float wL = texture2D( uWetMaskMap, vWetFloorUv - vec2( texStep.x, 0.0 ) ).g;
            float wR = texture2D( uWetMaskMap, vWetFloorUv + vec2( texStep.x, 0.0 ) ).g;
            float wD = texture2D( uWetMaskMap, vWetFloorUv - vec2( 0.0, texStep.y ) ).g;
            float wU = texture2D( uWetMaskMap, vWetFloorUv + vec2( 0.0, texStep.y ) ).g;
            vec2 meniscusGrad = vec2( wL - wR, wD - wU ) * ( 0.14 + puddleMeniscusRim * 0.28 );

            vec2 dMeters = ( vWetFloorUv - uJetImpactUv ) * uWetFloorSize;
            float rDist = length( dMeters );
            vec2 rippleSlope = vec2( 0.0 );
            if ( uJetActive > 0.005 ) {
              float puddleWaveEnv = exp( -rDist * 0.36 ) * smoothstep( 3.8, 1.6, rDist ) * puddleMask * uJetActive;
              float dampWaveEnv = exp( -rDist * 2.8 ) * wetDampMask * ( 1.0 - puddleMask ) * uJetActive;
              float waveEnv = puddleWaveEnv + dampWaveEnv * 0.55;
              float wave1 = cos( rDist * 34.0 - uWetTime * 22.0 ) * 0.072;
              float wave2 = cos( rDist * 58.0 - uWetTime * 33.0 ) * 0.030;
              float wave3 = cos( rDist * 19.0 - uWetTime * 14.0 ) * 0.034;
              vec2 radialDir = rDist > 0.002 ? dMeters / rDist : vec2( 1.0, 0.0 );
              float crossRipple = sin( dMeters.x * 24.0 + uWetTime * 15.0 ) * cos( dMeters.y * 26.0 - uWetTime * 13.0 ) * 0.018;
              float rimBounce = sin( rDist * 42.0 + uWetTime * 18.0 ) * puddleMeniscusRim * 0.025 * uJetActive;
              rippleSlope = radialDir * ( wave1 + wave2 + wave3 + rimBounce ) * waveEnv + vec2( crossRipple ) * waveEnv;
            }
            vec2 totalSlope = meniscusGrad + rippleSlope;
            clearcoatNormal = normalize(
              mix( clearcoatNormal, nonPerturbedNormal, wetDampMask * 0.72 + puddleMask * 0.26 ) +
              vWetTangentView * totalSlope.x +
              vWetBitangentView * totalSlope.y
            );
          }
          #endif`
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          if ( dustAndScratchRoughMask > 0.004 ) {
            material.roughness = mix( material.roughness, 0.98, dustAndScratchRoughMask );
            #ifdef USE_CLEARCOAT
              float clearcoatKillMask = clamp( max( dustMatteResponse * 1.15, scratchMatteResponse * 1.05 ), 0.0, 1.0 ) * ( 1.0 - wetDampMask );
              material.clearcoat = mix( material.clearcoat, 0.0, clearcoatKillMask );
              material.clearcoatRoughness = mix( material.clearcoatRoughness, 0.98, clearcoatKillMask );
            #endif
          }
          if ( wetEffDepth > 0.015 ) {
            material.roughness = mix( material.roughness, mix( 0.072, 0.018, puddleMask ), wetDampMask );
            #ifdef USE_CLEARCOAT
              material.clearcoat = mix( material.clearcoat, mix( 0.86, 1.0, puddleMask ), wetDampMask );
              material.clearcoatRoughness = mix( material.clearcoatRoughness, mix( 0.042, 0.008, puddleMask ), wetDampMask );
              material.clearcoatF0 = mix( material.clearcoatF0, mix( vec3( 0.062 ), vec3( 0.098 ), puddleMask ) + vec3( 0.036 ) * puddleMeniscusRim, wetDampMask );
            #endif
          }`
        );
  };

  // Helper to create Before (Cerâmica Antiga / Contrapiso fosco) & After (Porcelanato Líquido vitrificado) Floor pair
  function createFloorPair(w: number, d: number, defaultAfterMap: THREE.Texture | null = null) {
    const floorGeo = new THREE.PlaneGeometry(w, d);

    const matBefore = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: substrateTextures.ceramic,
      roughnessMap: ceramicRoughnessTex,
      bumpMap: ceramicBumpTex,
      bumpScale: 0.022,
      normalMap: ceramicNormalTex,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 1.0,
      metalness: 0.01,
      clearcoat: 0.02,
      clearcoatRoughness: 0.68,
      reflectivity: 0.34,
    });
    matBefore.customProgramCacheKey = floorBeforeProgramCacheKey;
    matBefore.onBeforeCompile = floorBeforeOnBeforeCompile;
    const floorBeforeMesh = new THREE.Mesh(floorGeo, matBefore);
    floorBeforeMesh.rotation.x = -Math.PI / 2;
    floorBeforeMesh.receiveShadow = true;
    floorBeforeMesh.visible = true;
    floorBeforeMesh.userData.needsDegreaser = true;
    floorBeforeMesh.userData.degreased = false;

    const matAfter = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: defaultAfterMap,
      roughness: 0.048,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      ior: 1.52,
      normalMap: resinNormal,
      normalScale: new THREE.Vector2(0.008, 0.008),
      envMapIntensity: 2.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const floorAfterMesh = new THREE.Mesh(floorGeo, matAfter);
    floorAfterMesh.rotation.x = -Math.PI / 2;
    floorAfterMesh.position.y = 0.0024;
    floorAfterMesh.receiveShadow = true;
    floorAfterMesh.visible = false;

    return { floorBeforeMesh, floorAfterMesh };
  }

  // ===========================================================================
  // ENVIRONMENT 1: SALA DE ESTAR / LIVING AMPLO INTEGRADO (25.0m x 18.0m x 6.4m - PÉ-DIREITO DUPLO)
  // - Removida completamente a divisória de vidro interna e o piso externo vazio sem sentido.
  // - Sala expandida integrando todo o espaço ao ambiente principal com o MESMO piso contínuo
  //   de porcelanato líquido marmorizado Calacatta até as paredes de fundo e laterais.
  // - Nova área expandida preenchida com móveis decorativos de alto luxo: aparador de design,
  //   poltronas lounge de couro conhaque com pufe, escultura de chão em pedestal de mármore,
  //   vasos grandes com plantas ornamentais e iluminação de destaque (arco dourado + uplights).
  // - Mantidos o grande sofá modular italiano de frente para o painel de TV 115" e a lareira
  //   realista com nicho 3D oco, toras cerâmicas e chamas volumétricas GLSL.
  // ===========================================================================
  const livingW = 20.0;
  const livingH = 5.8;
  const livingD = 15.0;
  const livingGroup = new THREE.Group();
  const legacyLoftShell = new THREE.Group();
  legacyLoftShell.name = 'legacyLoftShell';
  livingGroup.add(legacyLoftShell);

  const livingMoveis = new THREE.Group();
  legacyLoftShell.add(livingMoveis);

  const donaMartaRoomShell = buildDonaMartaRoomShell();
  donaMartaRoomShell.group.visible = false;
  livingGroup.add(donaMartaRoomShell.group);

  const livingFloors = createFloorPair(livingW, livingD, tableMarbleTex);
  const livingAfterMat = livingFloors.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
  livingAfterMat.roughness = 0.048;
  livingAfterMat.metalness = 0.0;
  livingAfterMat.clearcoat = 1.0;
  livingAfterMat.clearcoatRoughness = 0.03;
  livingAfterMat.reflectivity = 1.0;
  livingAfterMat.ior = 1.52;
  livingAfterMat.envMapIntensity = 2.25;
  livingGroup.add(livingFloors.floorBeforeMesh, livingFloors.floorAfterMesh);

  // Textura procedural sutil de massa corrida/pintura fosca (matte plaster) nas paredes da Sala
  const createMattePlasterBumpTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        for (let x = 0; x < 256; x += 2) {
          const grain = ((x * 37 + y * 73 + ((x ^ y) * 19)) % 21) - 10;
          const v = 128 + grain;
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 5);
    return tex;
  };
  const livingPlasterBumpTex = createMattePlasterBumpTexture();

  const livingWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f4ee,
    roughness: 0.85,
    metalness: 0.01,
    clearcoat: 0.04,
    bumpMap: livingPlasterBumpTex,
    bumpScale: 0.007,
  });
  const livingWindowSpec = CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.window;
  const livingBackWall = new THREE.Mesh(
    createWallWithWindowOpeningGeometry(
      livingW,
      livingH,
      livingWindowSpec.alongCoord,
      livingWindowSpec.centerY,
      livingWindowSpec.width,
      livingWindowSpec.height
    ),
    livingWallMat
  );
  livingBackWall.position.set(0, livingH / 2, -livingD / 2);
  livingBackWall.castShadow = true;
  livingBackWall.receiveShadow = true;

  const livingDoorSpec = CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.door;
  const livingSideWall = new THREE.Mesh(
    createWallWithDoorOpeningGeometry(
      livingD,
      livingH,
      livingDoorSpec.alongCoord,
      livingDoorSpec.width,
      livingDoorSpec.height
    ),
    livingWallMat.clone()
  );
  livingSideWall.rotation.y = -Math.PI / 2;
  livingSideWall.position.set(livingW / 2, livingH / 2, 0);
  livingSideWall.castShadow = true;
  livingSideWall.receiveShadow = true;

  // Parede arquitetônica esquerda fechando o espaço integrado (sem divisória de vidro recortando o piso!)
  const livingLeftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(livingD, livingH),
    livingWallMat.clone()
  );
  livingLeftWall.rotation.y = Math.PI / 2;
  livingLeftWall.position.set(-livingW / 2, livingH / 2, 0);
  livingLeftWall.castShadow = true;
  livingLeftWall.receiveShadow = true;
  legacyLoftShell.add(livingBackWall, livingSideWall, livingLeftWall);

  // Painel de TV de Alto Luxo em Pé-Direito Duplo: Laje Monolítica de Mármore Calacatta Dourado e Frisos em Latão Acetinado
  const tvBackdropGroup = new THREE.Group();
  tvBackdropGroup.name = 'livingRoomArchitecturalTvBackdrop';

  const monolithicStoneBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, livingH - 0.24, 0.08),
    new THREE.MeshPhysicalMaterial({
      color: 0xfaf8f5,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.08,
    })
  );
  monolithicStoneBackdrop.position.set(0, livingH / 2, 0);
  tvBackdropGroup.add(monolithicStoneBackdrop);

  // Painel central monolítico de Mármore Calacatta Bookmatched
  const centerMarbleBackplate = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, livingH - 0.46, 0.075),
    new THREE.MeshPhysicalMaterial({
      map: tableMarbleTex,
      roughness: 0.03,
      metalness: 0.14,
      clearcoat: 1.0,
    })
  );
  centerMarbleBackplate.position.set(0, livingH / 2, 0.052);
  tvBackdropGroup.add(centerMarbleBackplate);

  // Molduras verticais e frisos arquitetônicos em latão dourado escovado
  for (const mx of [-2.62, 2.62]) {
    const brassReveal = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, livingH - 0.46, 0.085),
      brushedBrassMat
    );
    brassReveal.position.set(mx, livingH / 2, 0.056);
    tvBackdropGroup.add(brassReveal);
  }

  // Fitas de LED embutidas com iluminação indireta sutil nas laterais do painel
  const ledStripLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, livingH - 0.34, 0.068),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  ledStripLeft.position.set(-5.72, livingH / 2, 0.048);
  const ledStripRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, livingH - 0.34, 0.068),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  ledStripRight.position.set(5.72, livingH / 2, 0.048);
  tvBackdropGroup.add(ledStripLeft, ledStripRight);

  tvBackdropGroup.position.set(-livingW / 2 + 0.06, 0, 0.8);
  tvBackdropGroup.rotation.y = Math.PI / 2;
  tvBackdropGroup.visible = true;
  legacyLoftShell.add(tvBackdropGroup);

  // Arquitetura da Sala Principal (45 m²): Janela 3D ampla em alumínio preto com luz natural suave,
  // projeção de claridade no piso, Porta 3D com batente e maçaneta na parede direita e rodapés discretos com vão limpo
  const livingArchGroup = populateClosedRoomArchitecture(legacyLoftShell, 'living_room');
  const livingArchCtrl = livingArchGroup.userData.archController as ClosedRoomArchitectureController;
  archControllersByEnv.living_room = livingArchCtrl;

  // ---------------------------------------------------------------------------
  // MELHORIA 1 (OBRA 01 — DONA MARTA):
  // Quando a janela iniciar aberta ("Aberta • Risco de poeira!"), posicionar a
  // folha deslizante direita fisicamente deslocada/aberta sobre o trilho esquerdo,
  // deixando o vão direito real visível para a entrada das partículas de poeira,
  // e deslizando suavemente até fechar quando o jogador interagir na maçaneta.
  // ---------------------------------------------------------------------------
  if (livingArchCtrl) {
    livingArchCtrl.setWindowOpen = (open: boolean) => {
      if (open) {
        livingArchCtrl.isLeftLeafOpen = false;
        livingArchCtrl.isRightLeafOpen = true;
        livingArchCtrl.isWindowOpen = true;
        // Posiciona imediatamente a folha deslizante direita aberta sobre o trilho esquerdo ao iniciar
        livingArchCtrl.update(1.5, 0, sunLight, true, false, true);
      } else {
        // Desliza suavemente até fechar via update(delta, ...) por frame (sem teleporte seco)
        livingArchCtrl.isLeftLeafOpen = false;
        livingArchCtrl.isRightLeafOpen = false;
        livingArchCtrl.isWindowOpen = false;
      }
      donaMartaRoomShell.setWindowOpen(livingArchCtrl.isWindowOpen);
      if (open) {
        donaMartaRoomShell.updateWindowAnimation(1.5);
      }
      return livingArchCtrl.isWindowOpen;
    };

    livingArchCtrl.toggleWindow = () => {
      const anyOpen = livingArchCtrl.isLeftLeafOpen || livingArchCtrl.isRightLeafOpen;
      if (anyOpen) {
        livingArchCtrl.isLeftLeafOpen = false;
        livingArchCtrl.isRightLeafOpen = false;
        livingArchCtrl.isWindowOpen = false;
      } else {
        livingArchCtrl.isLeftLeafOpen = false;
        livingArchCtrl.isRightLeafOpen = true;
        livingArchCtrl.isWindowOpen = true;
      }
      donaMartaRoomShell.setWindowOpen(livingArchCtrl.isWindowOpen);
      return livingArchCtrl.isWindowOpen;
    };

    livingArchCtrl.toggleWindowLeaf = (leaf: 'left' | 'right') => {
      // Se a folha direita está aberta sobre o trilho esquerdo e o jogador interage
      // na maçaneta para fechar a janela, fecha suavemente a folha direita
      if (livingArchCtrl.isRightLeafOpen && !livingArchCtrl.isLeftLeafOpen) {
        livingArchCtrl.isRightLeafOpen = false;
        livingArchCtrl.isLeftLeafOpen = false;
        livingArchCtrl.isWindowOpen = false;
        donaMartaRoomShell.setWindowOpen(false);
        return false;
      }
      if (leaf === 'left') {
        livingArchCtrl.isLeftLeafOpen = !livingArchCtrl.isLeftLeafOpen;
      } else {
        livingArchCtrl.isRightLeafOpen = !livingArchCtrl.isRightLeafOpen;
      }
      livingArchCtrl.isWindowOpen =
        livingArchCtrl.isLeftLeafOpen || livingArchCtrl.isRightLeafOpen;
      donaMartaRoomShell.setWindowOpen(livingArchCtrl.isWindowOpen);
      return leaf === 'left' ? livingArchCtrl.isLeftLeafOpen : livingArchCtrl.isRightLeafOpen;
    };
  }

  // Cozinha Americana / Copa Integrada + Quadro de Disjuntores no pilar (canto direito-fundo, piso contínuo em "L")
  const livingAmericanKitchen = buildAmericanKitchen3D({
    roomWidth: livingW,
    roomDepth: livingD,
    roomHeight: livingH,
    wallColorHex: 0xf7f4ee,
    plasterBumpMap: livingPlasterBumpTex,
  });
  const americanKitchenGroup = livingAmericanKitchen.group;
  legacyLoftShell.add(americanKitchenGroup);

  // Teto de Pé-Direito Duplo Real (6.4m) com Sancas de Gesso Duplas e Iluminação Indireta LED
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xfaf9f5,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const ceilingMain = new THREE.Mesh(
    new THREE.BoxGeometry(livingW + 0.6, 0.22, livingD + 0.6),
    ceilingMat
  );
  ceilingMain.position.set(0, livingH + 0.11, 0);
  ceilingMain.castShadow = true;
  ceilingMain.receiveShadow = true;

  const sancaOuterFrame = new THREE.Mesh(
    new THREE.BoxGeometry(livingW * 0.86, 0.18, livingD * 0.84),
    ceilingMat
  );
  sancaOuterFrame.position.set(0, livingH - 0.09, -0.15);
  sancaOuterFrame.castShadow = true;
  sancaOuterFrame.receiveShadow = true;

  const sancaLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(livingW * 0.87, 0.05, livingD * 0.85),
    new THREE.MeshBasicMaterial({ color: 0xffe6b8 })
  );
  sancaLedStrip.position.set(0, livingH - 0.025, -0.15);

  legacyLoftShell.add(ceilingMain, sancaOuterFrame, sancaLedStrip);

  // ===========================================================================
  // OBRA 01 (DONA MARTA — SALA COMPACTA DE BAIRRO 5,8m x 4,8m = 27,8 m², pé-direito 2,80m):
  // - Casca arquitetônica dedicada fornecida por buildDonaMartaRoomShell() (src/scene/customRooms.ts);
  // - Cerâmica 30x30 bege-areia refinada com rejunte encardido e 3 micro-trincas orgânicas finas;
  // - Rodapé e fita crepe azul/kraft segmentados exatamente nos vãos reais da sala.
  // ===========================================================================
  const DONA_MARTA_W = donaMartaRoomShell.layout.width;
  const DONA_MARTA_D = donaMartaRoomShell.layout.depth;
  const DONA_MARTA_H = donaMartaRoomShell.layout.height;
  const DONA_MARTA_AREA_M2 = donaMartaRoomShell.layout.netAreaM2;
  const donaMartaWinX = -0.78;
  const donaMartaWinY = 1.48;
  const donaMartaWinW = 1.80;
  const donaMartaWinH = 1.10;
  const dmCorridorCenterX = -1.45;
  const dmCorridorW = 1.04;
  const dmCorridorH = 2.14;
  const dmRightDoorZ = 0.85;

  // Texturas procedurais da cerâmica 30x30 bege-areia (grade ~19x16 para 5,8m x 4,8m)
  // com variação tonal suave entre peças, rejunte cinza-amarronzado encardido e 3 micro-trincas finas orgânicas
  const createDonaMartaCeramic30x30Textures = () => {
    const size = 1024;
    const cols = 19; // ~19 x 0.305m = 5.80m
    const rows = 16; // 16 x 0.30m = 4.80m
    const tileW = size / cols;
    const tileH = size / rows;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    if (cCtx && bCtx && rCtx) {
      // Base de rejunte cinza-amarronzado encardido (#5a4f43)
      cCtx.fillStyle = '#5a4f43';
      cCtx.fillRect(0, 0, size, size);

      bCtx.fillStyle = '#424242';
      bCtx.fillRect(0, 0, size, size);

      rCtx.fillStyle = '#f0f0f0'; // Rejunte fosco/áspero (~0.94 roughness)
      rCtx.fillRect(0, 0, size, size);

      const groutPx = 2.7;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = c * tileW + groutPx * 0.5;
          const y0 = r * tileH + groutPx * 0.5;
          const w = tileW - groutPx;
          const h = tileH - groutPx;

          // Variação tonal suave entre peças bege-areia residenciais
          const hash = ((r * 73 + c * 37 + (r ^ c) * 19) % 29) - 14;
          const warmShift = ((r * 13 + c * 29) % 11) - 5;
          const baseR = 216 + Math.round(hash * 0.32);
          const baseG = 200 + Math.round(hash * 0.28) + Math.round(warmShift * 0.25);
          const baseB = 166 + Math.round(hash * 0.24) - Math.round(warmShift * 0.25);

          const grad = cCtx.createLinearGradient(x0, y0, x0 + w, y0 + h);
          grad.addColorStop(0, `rgb(${baseR + 4}, ${baseG + 4}, ${baseB + 3})`);
          grad.addColorStop(0.52, `rgb(${baseR}, ${baseG}, ${baseB})`);
          grad.addColorStop(1, `rgb(${baseR - 5}, ${baseG - 5}, ${baseB - 4})`);
          cCtx.fillStyle = grad;
          cCtx.fillRect(x0, y0, w, h);

          // Micro-granulação cerâmica sutil dentro da peça
          for (let s = 0; s < 7; s++) {
            const sx = x0 + 4 + (((c * 41 + r * 23 + s * 17) % 100) / 100) * (w - 8);
            const sy = y0 + 4 + (((r * 53 + c * 19 + s * 31) % 100) / 100) * (h - 8);
            cCtx.fillStyle = s % 2 === 0 ? 'rgba(235, 224, 198, 0.22)' : 'rgba(164, 148, 120, 0.14)';
            cCtx.fillRect(sx, sy, 1.5, 1.5);
          }

          // Encardimento leve rente ao rejunte (tom sobre tom natural)
          cCtx.strokeStyle = 'rgba(98, 86, 70, 0.24)';
          cCtx.lineWidth = 1.3;
          cCtx.strokeRect(x0 + 0.65, y0 + 0.65, w - 1.3, h - 1.3);

          // Chanfro sutil na borda da peça cerâmica no bumpMap
          bCtx.fillStyle = '#a8a8a8';
          bCtx.fillRect(x0, y0, w, h);
          bCtx.fillStyle = '#d4d4d4';
          bCtx.fillRect(x0 + 1.2, y0 + 1.2, w - 2.4, h - 2.4);

          // Esmalte semi-acetinado (~0.50 roughness) no centro da peça
          const rVal = 124 + ((r * 11 + c * 7) % 14);
          rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
          rCtx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
        }
      }

      // Apenas 3 micro-trincas capilares finas e orgânicas (sem riscos pretos grossos)
      const organicMicroCracks: Array<Array<[number, number]>> = [
        [
          [5.18 * tileW, 4.16 * tileH],
          [5.31 * tileW, 4.30 * tileH],
          [5.46 * tileW, 4.37 * tileH],
          [5.58 * tileW, 4.52 * tileH],
          [5.74 * tileW, 4.61 * tileH],
          [5.88 * tileW, 4.78 * tileH],
        ],
        [
          [9.78 * tileW, 7.14 * tileH],
          [9.63 * tileW, 7.31 * tileH],
          [9.55 * tileW, 7.48 * tileH],
          [9.41 * tileW, 7.64 * tileH],
          [9.32 * tileW, 7.83 * tileH],
        ],
        [
          [6.16 * tileW, 10.22 * tileH],
          [6.32 * tileW, 10.35 * tileH],
          [6.44 * tileW, 10.39 * tileH],
          [6.61 * tileW, 10.51 * tileH],
          [6.74 * tileW, 10.67 * tileH],
        ],
      ];

      const drawOrganicCrackPath = (
        ctx: CanvasRenderingContext2D,
        stroke: string,
        width: number,
        offsetX = 0,
        offsetY = 0
      ) => {
        ctx.save();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const pts of organicMicroCracks) {
          ctx.beginPath();
          ctx.moveTo(pts[0][0] + offsetX, pts[0][1] + offsetY);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i][0] + offsetX, pts[i][1] + offsetY);
          }
          ctx.stroke();
        }
        ctx.restore();
      };

      drawOrganicCrackPath(cCtx, 'rgba(238, 228, 202, 0.34)', 1.3, 0.55, 0.55);
      drawOrganicCrackPath(cCtx, 'rgba(72, 60, 48, 0.52)', 0.9);
      drawOrganicCrackPath(bCtx, '#6a6a6a', 1.1);
      drawOrganicCrackPath(rCtx, '#e0e0e0', 1.2);
    }

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.wrapS = THREE.ClampToEdgeWrapping;
    colorTex.wrapT = THREE.ClampToEdgeWrapping;
    colorTex.anisotropy = 8;
    colorTex.needsUpdate = true;

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = THREE.ClampToEdgeWrapping;
    bumpTex.wrapT = THREE.ClampToEdgeWrapping;
    bumpTex.anisotropy = 4;
    bumpTex.needsUpdate = true;

    const roughTex = new THREE.CanvasTexture(roughCanvas);
    roughTex.wrapS = THREE.ClampToEdgeWrapping;
    roughTex.wrapT = THREE.ClampToEdgeWrapping;
    roughTex.anisotropy = 4;
    roughTex.needsUpdate = true;

    return { colorTex, bumpTex, roughTex };
  };
  const donaMartaCeramic30x30 = createDonaMartaCeramic30x30Textures();

  // Texturas PBR das paredes residenciais da Dona Marta (creme/marfim quente com textura de reboco/rolo + marca de quadro antigo)
  const createDonaMartaWallTextures = () => {
    const size = 512;
    const paintCanvas = (withOldFrameMark: boolean): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (ctx) {
        // Base creme/marfim quente acolhedor (sem cinza lavado)
        const bgGrad = ctx.createLinearGradient(0, 0, 0, size);
        bgGrad.addColorStop(0, '#eadcc3');
        bgGrad.addColorStop(0.1, '#f0e4ce');
        bgGrad.addColorStop(0.84, '#eee1c9');
        bgGrad.addColorStop(1, '#e4d5ba');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, size, size);

        // Textura suave de rolo de pintura e reboco fino
        for (let y = 0; y < size; y += 3) {
          for (let x = 0; x < size; x += 3) {
            const n = ((x * 41 + y * 67 + ((x ^ y) * 23)) % 17) - 8;
            ctx.fillStyle = n >= 0 ? `rgba(255,250,240,${(n * 0.008).toFixed(3)})` : `rgba(176,158,132,${(-n * 0.008).toFixed(3)})`;
            ctx.fillRect(x, y, 3, 3);
          }
        }

        // Marca retangular discreta mais clara na parede esquerda onde ficava um quadro/estante antiga
        if (withOldFrameMark) {
          const fx = Math.round(size * 0.36);
          const fy = Math.round(size * 0.34);
          const fw = Math.round(size * 0.28);
          const fh = Math.round(size * 0.30);

          ctx.save();
          ctx.fillStyle = 'rgba(250, 244, 232, 0.36)';
          ctx.fillRect(fx, fy, fw, fh);
          ctx.strokeStyle = 'rgba(182, 166, 142, 0.22)';
          ctx.lineWidth = 3;
          ctx.strokeRect(fx - 1, fy - 1, fw + 2, fh + 2);
          ctx.restore();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    };

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');
    if (bCtx) {
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 2) {
        for (let x = 0; x < size; x += 2) {
          const grain = ((x * 31 + y * 59 + ((x ^ y) * 17)) % 23) - 11;
          const v = 128 + grain;
          bCtx.fillStyle = `rgb(${v},${v},${v})`;
          bCtx.fillRect(x, y, 2, 2);
        }
      }
    }
    const wallBumpTex = new THREE.CanvasTexture(bumpCanvas);
    wallBumpTex.wrapS = THREE.RepeatWrapping;
    wallBumpTex.wrapT = THREE.RepeatWrapping;
    wallBumpTex.repeat.set(3, 2);
    wallBumpTex.needsUpdate = true;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = 256;
    roughCanvas.height = 256;
    const rCtx = roughCanvas.getContext('2d');
    if (rCtx) {
      rCtx.fillStyle = '#dcdcdc';
      rCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 4) {
        for (let x = 0; x < 256; x += 4) {
          const v = 214 + ((x * 19 + y * 37) % 18);
          rCtx.fillStyle = `rgb(${v},${v},${v})`;
          rCtx.fillRect(x, y, 4, 4);
        }
      }
    }
    const wallRoughTex = new THREE.CanvasTexture(roughCanvas);
    wallRoughTex.wrapS = THREE.RepeatWrapping;
    wallRoughTex.wrapT = THREE.RepeatWrapping;
    wallRoughTex.repeat.set(3, 2);
    wallRoughTex.needsUpdate = true;

    return {
      colorBaseTex: paintCanvas(false),
      colorLeftWallTex: paintCanvas(true),
      wallBumpTex,
      wallRoughTex,
    };
  };
  const donaMartaWallTextures = createDonaMartaWallTextures();

  // Textura procedural da porta residencial de madeira imbuia
  const createDonaMartaImbuiaDoorTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, '#462817');
      grad.addColorStop(0.5, '#58341f');
      grad.addColorStop(1, '#412414');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);
      for (let x = 0; x < 256; x += 2) {
        const wave = Math.sin(x * 0.14) * 10;
        ctx.strokeStyle = x % 4 === 0 ? 'rgba(30, 14, 7, 0.22)' : 'rgba(118, 74, 42, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + wave, 170, x - wave, 340, x + wave * 0.5, 512);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const donaMartaImbuiaDoorTex = createDonaMartaImbuiaDoorTexture();

  // Textura de linho claro natural para a cortina da janela da Dona Marta
  const createDonaMartaLinenTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f2ece0';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 256; i += 2) {
        ctx.fillStyle = i % 4 === 0 ? 'rgba(210, 198, 176, 0.28)' : 'rgba(255, 252, 245, 0.25)';
        ctx.fillRect(i, 0, 1, 256);
        ctx.fillRect(0, i, 256, 1);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 5);
    tex.needsUpdate = true;
    return tex;
  };
  const donaMartaLinenTex = createDonaMartaLinenTexture();

  // Geometria estática compartilhada para elementos retangulares da Dona Marta
  const sharedUnitBoxGeo = new THREE.BoxGeometry(1, 1, 1);

  // ---------------------------------------------------------------------------
  // VISTA EXTERNA PANORÂMICA DE BAIRRO RESIDENCIAL BRASILEIRO (CANVAS TEXTURE 1024x512)
  // Substitui árvores de cone/esfera e muros blocados por um fundo panorâmico rico em 1 draw call
  // ---------------------------------------------------------------------------
  const createDonaMartaExteriorPanoramaTexture = (): THREE.CanvasTexture => {
    const w = 1024;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    if (ctx) {
      // 1. Céu azul claro brasileiro com degradê quente suave de fim de tarde
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.68);
      skyGrad.addColorStop(0.0, '#6bb2e6');
      skyGrad.addColorStop(0.42, '#a7d6f5');
      skyGrad.addColorStop(0.78, '#dfeef7');
      skyGrad.addColorStop(1.0, '#fce6c6');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Sol suave de fim de tarde à esquerda
      const sunHalo = ctx.createRadialGradient(210, 130, 12, 210, 130, 170);
      sunHalo.addColorStop(0, 'rgba(255, 250, 230, 0.85)');
      sunHalo.addColorStop(0.35, 'rgba(255, 232, 185, 0.34)');
      sunHalo.addColorStop(1, 'rgba(255, 224, 172, 0.0)');
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, 450, 320);

      // Nuvens suaves de fim de tarde
      const drawSoftCloud = (cx: number, cy: number, scale: number) => {
        ctx.save();
        const puffs = [
          [0, 0, 44],
          [-38, 8, 32],
          [38, 10, 34],
          [-68, 16, 22],
          [70, 16, 24],
          [14, -14, 28],
        ];
        for (const [dx, dy, r] of puffs) {
          const g = ctx.createRadialGradient(
            cx + dx * scale,
            cy + dy * scale - r * scale * 0.25,
            r * scale * 0.1,
            cx + dx * scale,
            cy + dy * scale,
            r * scale
          );
          g.addColorStop(0, 'rgba(255, 252, 246, 0.86)');
          g.addColorStop(0.65, 'rgba(248, 244, 240, 0.52)');
          g.addColorStop(1, 'rgba(232, 236, 246, 0.0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx + dx * scale, cy + dy * scale, r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };
      drawSoftCloud(180, 96, 1.05);
      drawSoftCloud(520, 74, 1.25);
      drawSoftCloud(835, 118, 0.95);

      // 2. Silhueta distante do bairro (colina azulada + telhados longínquos)
      ctx.fillStyle = '#c4d5e3';
      ctx.beginPath();
      ctx.moveTo(0, 275);
      ctx.quadraticCurveTo(180, 246, 360, 266);
      ctx.quadraticCurveTo(610, 286, 820, 252);
      ctx.quadraticCurveTo(940, 240, w, 262);
      ctx.lineTo(w, 380);
      ctx.lineTo(0, 380);
      ctx.closePath();
      ctx.fill();

      // 3. Sobrados e casas de bairro em perspectiva com telhados cerâmicos coloniais
      const drawSobrado = (
        x: number,
        topY: number,
        bw: number,
        bh: number,
        wallHex: string,
        shadeHex: string,
        roofHex: string,
        roofLightHex: string,
        sideSkew: number
      ) => {
        // Corpo frontal
        ctx.fillStyle = wallHex;
        ctx.fillRect(x, topY, bw, bh);

        // Face lateral em perspectiva
        ctx.fillStyle = shadeHex;
        ctx.beginPath();
        ctx.moveTo(x + bw, topY);
        ctx.lineTo(x + bw + sideSkew, topY + 10);
        ctx.lineTo(x + bw + sideSkew, topY + bh);
        ctx.lineTo(x + bw, topY + bh);
        ctx.closePath();
        ctx.fill();

        // Telhado cerâmico de duas águas com beiral
        const ridgeY = topY - 40;
        const roofGrad = ctx.createLinearGradient(x, ridgeY, x, topY + 6);
        roofGrad.addColorStop(0, roofLightHex);
        roofGrad.addColorStop(1, roofHex);
        ctx.fillStyle = roofGrad;
        ctx.beginPath();
        ctx.moveTo(x - 10, topY + 4);
        ctx.lineTo(x + 22, ridgeY);
        ctx.lineTo(x + bw - 6, ridgeY);
        ctx.lineTo(x + bw + 10, topY + 4);
        ctx.closePath();
        ctx.fill();

        // Empena lateral do telhado
        ctx.fillStyle = '#8b3e24';
        ctx.beginPath();
        ctx.moveTo(x + bw - 6, ridgeY);
        ctx.lineTo(x + bw + sideSkew + 8, topY + 12);
        ctx.lineTo(x + bw + 8, topY + 4);
        ctx.closePath();
        ctx.fill();

        // Ripas/telhas sutis no telhado
        ctx.strokeStyle = 'rgba(92, 36, 18, 0.28)';
        ctx.lineWidth = 1.2;
        for (let tx = x + 12; tx < x + bw; tx += 14) {
          ctx.beginPath();
          ctx.moveTo(tx, ridgeY + 2);
          ctx.lineTo(tx - 8, topY + 4);
          ctx.stroke();
        }

        // Janelas residenciais superiores e inferiores
        ctx.fillStyle = '#536878';
        const winCount = bw > 140 ? 2 : 1;
        for (let i = 0; i < winCount; i++) {
          const wx = x + 22 + i * (bw * 0.44);
          const wy = topY + 24;
          ctx.fillStyle = '#d9ccb8';
          ctx.fillRect(wx - 2, wy - 2, 34, 38);
          ctx.fillStyle = '#475c6e';
          ctx.fillRect(wx, wy, 30, 34);
          ctx.fillStyle = 'rgba(186, 224, 248, 0.45)';
          ctx.fillRect(wx + 2, wy + 2, 12, 30);
          // Esquadria branca central
          ctx.fillStyle = '#f2ede4';
          ctx.fillRect(wx + 14, wy, 2, 34);
        }
      };

      drawSobrado(48, 206, 178, 165, '#f0dec4', '#d9c2a2', '#b85a38', '#cf6e48', 36);
      drawSobrado(272, 232, 152, 142, '#e6e8dd', '#cbd0c0', '#a64d30', '#bf603e', 28);
      drawSobrado(478, 198, 192, 175, '#f2d9c2', '#d7b89c', '#b35535', '#cc6b45', 42);
      drawSobrado(726, 224, 168, 148, '#ede3cf', '#d3c5ae', '#a85032', '#c26542', 32);

      // Postes e fiação elétrica distante sutil no céu
      ctx.strokeStyle = 'rgba(72, 82, 94, 0.55)';
      ctx.lineWidth = 3;
      for (const px of [125, 695]) {
        ctx.beginPath();
        ctx.moveTo(px, 146);
        ctx.lineTo(px, 345);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 14, 156);
        ctx.lineTo(px + 14, 156);
        ctx.stroke();
        ctx.lineWidth = 3;
      }
      ctx.strokeStyle = 'rgba(55, 65, 78, 0.34)';
      ctx.lineWidth = 1.1;
      for (const wy of [156, 166]) {
        ctx.beginPath();
        ctx.moveTo(0, wy + 12);
        ctx.quadraticCurveTo(62, wy + 24, 125, wy);
        ctx.quadraticCurveTo(410, wy + 34, 695, wy);
        ctx.quadraticCurveTo(860, wy + 22, w, wy + 14);
        ctx.stroke();
      }

      // 4. Muro de divisa rebocado com pingadeira e vegetação/árvores pintadas em camadas
      const drawTreeCanopy = (
        cx: number,
        cy: number,
        rx: number,
        ry: number,
        trunkX?: number
      ) => {
        if (trunkX !== undefined) {
          ctx.fillStyle = '#5c432e';
          ctx.beginPath();
          ctx.moveTo(trunkX - 9, 368);
          ctx.lineTo(trunkX - 5, cy + 12);
          ctx.lineTo(trunkX + 6, cy + 12);
          ctx.lineTo(trunkX + 10, 368);
          ctx.closePath();
          ctx.fill();
        }

        const tones = ['#2e5428', '#3c6b32', '#4e833d', '#689d4c', '#82b55b'];
        for (let i = 0; i < 42; i++) {
          const ang = (i * 2.39996) % (Math.PI * 2);
          const dist = Math.sqrt((i + 1) / 42);
          const lx = cx + Math.cos(ang) * rx * dist * 0.88;
          const ly = cy + Math.sin(ang) * ry * dist * 0.82;
          const lr = (16 + ((i * 13) % 16)) * (ry / 75);
          const toneIdx = Math.min(tones.length - 1, Math.floor(((1 - Math.sin(ang)) * 0.5) * tones.length));
          ctx.fillStyle = tones[toneIdx];
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // Árvore grande atrás do muro (esquerda-centro) e arbustos à direita
      drawTreeCanopy(385, 224, 118, 86, 382);
      drawTreeCanopy(642, 268, 84, 62, 646);
      drawTreeCanopy(938, 252, 92, 72);

      // Muro rebocado em primeiro plano com luz e sombra suave
      const wallGrad = ctx.createLinearGradient(0, 336, 0, h);
      wallGrad.addColorStop(0, '#dfd0b8');
      wallGrad.addColorStop(0.25, '#d6c4a9');
      wallGrad.addColorStop(1, '#c3b095');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 342, w, h - 342);

      // Pingadeira (chapéu de concreto) do muro
      ctx.fillStyle = '#bfb099';
      ctx.fillRect(0, 334, w, 10);
      ctx.fillStyle = 'rgba(84, 70, 52, 0.25)';
      ctx.fillRect(0, 344, w, 5);

      // Pilares sutis do muro
      ctx.fillStyle = '#cbb99e';
      for (const mx of [92, 330, 580, 825]) {
        ctx.fillRect(mx, 330, 22, h - 330);
        ctx.fillStyle = 'rgba(72, 60, 44, 0.14)';
        ctx.fillRect(mx + 22, 338, 6, h - 338);
        ctx.fillStyle = '#cbb99e';
      }

      // Folhagem natural de jardim crescendo sobre a borda do muro (primavera / arbusto)
      drawTreeCanopy(195, 334, 78, 36);
      drawTreeCanopy(762, 330, 88, 38);
      // Pequenas flores rosadas de primavera (bougainvillea) na folhagem à esquerda
      ctx.fillStyle = '#d9487b';
      for (const [fx, fy] of [
        [152, 326],
        [168, 318],
        [184, 332],
        [204, 320],
        [222, 330],
        [236, 322],
      ]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  const donaMartaWindowExteriorGroup = new THREE.Group();
  donaMartaWindowExteriorGroup.name = 'dona_marta_window_exterior_panorama';
  donaMartaWindowExteriorGroup.visible = false;

  const donaMartaExteriorPanoramaTex = createDonaMartaExteriorPanoramaTexture();
  const extPanoramaGeo = new THREE.PlaneGeometry(7.6, 3.8, 20, 1);
  const extPanPosAttr = extPanoramaGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < extPanPosAttr.count; i++) {
    const px = extPanPosAttr.getX(i);
    // Curvatura côncava suave abraçando o exterior da janela sem tocar o recuo do corredor
    const normX = px / 3.8;
    extPanPosAttr.setZ(i, normX * normX * 0.75);
  }
  extPanPosAttr.needsUpdate = true;
  extPanoramaGeo.computeVertexNormals();

  const extPanoramaBackdrop = new THREE.Mesh(
    extPanoramaGeo,
    new THREE.MeshBasicMaterial({
      map: donaMartaExteriorPanoramaTex,
      toneMapped: true,
      fog: false,
    })
  );
  extPanoramaBackdrop.name = 'dona_marta_exterior_neighborhood_backdrop';
  extPanoramaBackdrop.position.set(-6.55, 1.65, -0.10);
  extPanoramaBackdrop.rotation.y = Math.PI / 2;
  extPanoramaBackdrop.castShadow = false;
  extPanoramaBackdrop.receiveShadow = false;
  extPanoramaBackdrop.raycast = () => {};
  donaMartaWindowExteriorGroup.add(extPanoramaBackdrop);
  livingGroup.add(donaMartaWindowExteriorGroup);

  // ---------------------------------------------------------------------------
  // GRUPO ARQUITETÔNICO COMPACTO DA SALA DA DONA MARTA (5,8m x 4,8m = 27,8 m², H = 2,80m)
  // ---------------------------------------------------------------------------
  const donaMartaCompactGroup = new THREE.Group();
  donaMartaCompactGroup.name = 'dona_marta_compact_room_group';
  donaMartaCompactGroup.visible = false;

  const dmHalfW = DONA_MARTA_W * 0.5; // 2.90m
  const dmHalfD = DONA_MARTA_D * 0.5; // 2.40m

  // Materiais PBR das paredes e teto da Dona Marta (trocados apenas no preset 'dona_marta')
  const donaMartaBackWallMat = new THREE.MeshPhysicalMaterial({
    map: donaMartaWallTextures.colorBaseTex,
    bumpMap: donaMartaWallTextures.wallBumpTex,
    bumpScale: 0.011,
    roughnessMap: donaMartaWallTextures.wallRoughTex,
    roughness: 1.0,
    metalness: 0.01,
    clearcoat: 0.03,
  });
  const donaMartaSideWallMat = donaMartaBackWallMat.clone();
  const donaMartaLeftWallMat = new THREE.MeshPhysicalMaterial({
    map: donaMartaWallTextures.colorLeftWallTex,
    bumpMap: donaMartaWallTextures.wallBumpTex,
    bumpScale: 0.011,
    roughnessMap: donaMartaWallTextures.wallRoughTex,
    roughness: 1.0,
    metalness: 0.01,
    clearcoat: 0.03,
  });
  const donaMartaCeilingMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    roughness: 0.90,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });

  // Materiais dos elementos residenciais da Dona Marta
  const dmCorridorWallMat = new THREE.MeshStandardMaterial({
    color: 0xa29584,
    roughness: 0.92,
    metalness: 0.01,
  });
  const dmCorridorFloorMat = new THREE.MeshStandardMaterial({
    color: 0x7c6753,
    roughness: 0.82,
    metalness: 0.02,
  });
  const dmLightWoodFrameMat = new THREE.MeshStandardMaterial({
    color: 0xcab08c,
    roughness: 0.58,
    metalness: 0.03,
  });
  const dmImbuiaWoodMat = new THREE.MeshStandardMaterial({
    map: donaMartaImbuiaDoorTex,
    roughness: 0.44,
    metalness: 0.04,
  });
  const dmImbuiaGrooveMat = new THREE.MeshStandardMaterial({
    color: 0x2b170c,
    roughness: 0.55,
    metalness: 0.05,
  });
  const dmDoorHardwareBrassMat = new THREE.MeshStandardMaterial({
    color: 0xc5a25b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const dmWhiteBaseboardMat = new THREE.MeshStandardMaterial({
    color: 0xf3efe7,
    roughness: 0.56,
    metalness: 0.02,
  });
  // Fita crepe azul estreita (~3,5cm) colada rente ao piso protegendo o rodapé e prendendo a lona
  const dmBluePainterTapeMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  // Lona plástica translúcida limpa de reforma (cortina no corredor e capa nos móveis protegidos)
  const dmTranslucentPlasticTarpMat = new THREE.MeshPhysicalMaterial({
    color: 0xedf4fb,
    transparent: true,
    opacity: 0.42,
    roughness: 0.24,
    metalness: 0.0,
    transmission: 0.36,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dmCoveredFabricMat = new THREE.MeshStandardMaterial({
    color: 0x8c7b68,
    roughness: 0.86,
    metalness: 0.01,
  });
  const dmCoveredWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6f4c34,
    roughness: 0.62,
    metalness: 0.03,
  });
  const dmCurtainRodMetalMat = new THREE.MeshStandardMaterial({
    color: 0xb8aea0,
    roughness: 0.32,
    metalness: 0.82,
  });
  const dmLinenCurtainMat = new THREE.MeshPhysicalMaterial({
    map: donaMartaLinenTex,
    color: 0xfbf8f2,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.75,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xfffaf0),
    side: THREE.DoubleSide,
  });

  // 3A. Parede de fundo com vão residencial de corredor + recuo escuro + porta de madeira imbuia + lona translúcida
  const dmCorridorDepth = 1.42;
  const dmCorridorInnerW = 1.44;
  const dmCorridorInnerH = 2.52;

  const dmCorridorGroup = new THREE.Group();
  dmCorridorGroup.name = 'dona_marta_isolated_corridor_opening';

  // Recuo escuro de profundidade atrás do vão (sensação de casa real)
  const corrBack = new THREE.Mesh(sharedUnitBoxGeo, dmCorridorWallMat);
  corrBack.scale.set(dmCorridorInnerW + 0.12, dmCorridorInnerH + 0.1, 0.06);
  corrBack.position.set(dmCorridorCenterX, (dmCorridorInnerH + 0.1) * 0.5, -dmHalfD - dmCorridorDepth);

  const corrLeft = new THREE.Mesh(sharedUnitBoxGeo, dmCorridorWallMat);
  corrLeft.scale.set(0.06, dmCorridorInnerH + 0.1, dmCorridorDepth);
  corrLeft.position.set(
    dmCorridorCenterX - dmCorridorInnerW * 0.5 - 0.03,
    (dmCorridorInnerH + 0.1) * 0.5,
    -dmHalfD - dmCorridorDepth * 0.5
  );

  const corrRight = new THREE.Mesh(sharedUnitBoxGeo, dmCorridorWallMat);
  corrRight.scale.set(0.06, dmCorridorInnerH + 0.1, dmCorridorDepth);
  corrRight.position.set(
    dmCorridorCenterX + dmCorridorInnerW * 0.5 + 0.03,
    (dmCorridorInnerH + 0.1) * 0.5,
    -dmHalfD - dmCorridorDepth * 0.5
  );

  const corrCeiling = new THREE.Mesh(sharedUnitBoxGeo, dmCorridorWallMat);
  corrCeiling.scale.set(dmCorridorInnerW + 0.12, 0.06, dmCorridorDepth + 0.06);
  corrCeiling.position.set(dmCorridorCenterX, dmCorridorInnerH + 0.03, -dmHalfD - dmCorridorDepth * 0.5);

  const corrFloor = new THREE.Mesh(sharedUnitBoxGeo, dmCorridorFloorMat);
  corrFloor.scale.set(dmCorridorInnerW + 0.08, 0.015, dmCorridorDepth);
  corrFloor.position.set(dmCorridorCenterX, 0.0075, -dmHalfD - dmCorridorDepth * 0.5);

  // Batente e guarnição de madeira clara emoldurando o vão do corredor na parede de fundo (z = -2.10)
  const jambLeft = new THREE.Mesh(sharedUnitBoxGeo, dmLightWoodFrameMat);
  jambLeft.scale.set(0.055, dmCorridorH, 0.10);
  jambLeft.position.set(dmCorridorCenterX - dmCorridorW * 0.5 + 0.01, dmCorridorH * 0.5, -dmHalfD + 0.015);

  const jambRight = new THREE.Mesh(sharedUnitBoxGeo, dmLightWoodFrameMat);
  jambRight.scale.set(0.055, dmCorridorH, 0.10);
  jambRight.position.set(dmCorridorCenterX + dmCorridorW * 0.5 - 0.01, dmCorridorH * 0.5, -dmHalfD + 0.015);

  const jambHeader = new THREE.Mesh(sharedUnitBoxGeo, dmLightWoodFrameMat);
  jambHeader.scale.set(dmCorridorW + 0.10, 0.065, 0.10);
  jambHeader.position.set(dmCorridorCenterX, dmCorridorH + 0.025, -dmHalfD + 0.015);

  // Guarnição frontal estreita (alizar de madeira clara)
  const trimLeft = new THREE.Mesh(sharedUnitBoxGeo, dmLightWoodFrameMat);
  trimLeft.scale.set(0.065, dmCorridorH + 0.06, 0.016);
  trimLeft.position.set(dmCorridorCenterX - dmCorridorW * 0.5 - 0.018, (dmCorridorH + 0.06) * 0.5, -dmHalfD + 0.008);

  const trimRight = new THREE.Mesh(sharedUnitBoxGeo, dmLightWoodFrameMat);
  trimRight.scale.set(0.065, dmCorridorH + 0.06, 0.016);
  trimRight.position.set(dmCorridorCenterX + dmCorridorW * 0.5 + 0.018, (dmCorridorH + 0.06) * 0.5, -dmHalfD + 0.008);

  const trimHeader = new THREE.Mesh(sharedUnitBoxGeo, dmLightWoodFrameMat);
  trimHeader.scale.set(dmCorridorW + 0.17, 0.065, 0.016);
  trimHeader.position.set(dmCorridorCenterX, dmCorridorH + 0.032, -dmHalfD + 0.008);

  // Porta residencial de madeira imbuia com frisos simples e maçaneta ao fundo do corredor (visível atrás da lona)
  const dmImbuiaDoorGroup = new THREE.Group();
  dmImbuiaDoorGroup.name = 'dona_marta_imbuia_corridor_door';
  const imbuiaDoorX = dmCorridorCenterX + 0.14;
  const imbuiaDoorZ = -dmHalfD - dmCorridorDepth + 0.045;
  const imbuiaDoorW = 0.84;
  const imbuiaDoorH = 2.10;

  const imbuiaLeaf = new THREE.Mesh(sharedUnitBoxGeo, dmImbuiaWoodMat);
  imbuiaLeaf.scale.set(imbuiaDoorW, imbuiaDoorH, 0.042);
  imbuiaLeaf.position.set(imbuiaDoorX, imbuiaDoorH * 0.5, imbuiaDoorZ);

  const imbuiaFrameLeft = new THREE.Mesh(sharedUnitBoxGeo, dmImbuiaGrooveMat);
  imbuiaFrameLeft.scale.set(0.048, imbuiaDoorH + 0.04, 0.065);
  imbuiaFrameLeft.position.set(imbuiaDoorX - imbuiaDoorW * 0.5 - 0.022, (imbuiaDoorH + 0.04) * 0.5, imbuiaDoorZ);

  const imbuiaFrameRight = new THREE.Mesh(sharedUnitBoxGeo, dmImbuiaGrooveMat);
  imbuiaFrameRight.scale.set(0.048, imbuiaDoorH + 0.04, 0.065);
  imbuiaFrameRight.position.set(imbuiaDoorX + imbuiaDoorW * 0.5 + 0.022, (imbuiaDoorH + 0.04) * 0.5, imbuiaDoorZ);

  const imbuiaFrameTop = new THREE.Mesh(sharedUnitBoxGeo, dmImbuiaGrooveMat);
  imbuiaFrameTop.scale.set(imbuiaDoorW + 0.095, 0.052, 0.065);
  imbuiaFrameTop.position.set(imbuiaDoorX, imbuiaDoorH + 0.024, imbuiaDoorZ);

  dmImbuiaDoorGroup.add(imbuiaLeaf, imbuiaFrameLeft, imbuiaFrameRight, imbuiaFrameTop);

  // Frisos horizontais simples na folha da porta de imbuia
  for (const fy of [0.54, 1.05, 1.56]) {
    const friso = new THREE.Mesh(sharedUnitBoxGeo, dmImbuiaGrooveMat);
    friso.scale.set(imbuiaDoorW - 0.14, 0.014, 0.048);
    friso.position.set(imbuiaDoorX, fy, imbuiaDoorZ);
    dmImbuiaDoorGroup.add(friso);
  }

  // Espelho e maçaneta metálica acetinada
  const handlePlate = new THREE.Mesh(sharedUnitBoxGeo, dmDoorHardwareBrassMat);
  handlePlate.scale.set(0.036, 0.14, 0.012);
  handlePlate.position.set(imbuiaDoorX - imbuiaDoorW * 0.5 + 0.085, 1.02, imbuiaDoorZ + 0.024);

  const handleLever = new THREE.Mesh(sharedUnitBoxGeo, dmDoorHardwareBrassMat);
  handleLever.scale.set(0.11, 0.018, 0.042);
  handleLever.position.set(imbuiaDoorX - imbuiaDoorW * 0.5 + 0.125, 1.04, imbuiaDoorZ + 0.042);
  dmImbuiaDoorGroup.add(handlePlate, handleLever);

  // 1 aparador estreito de madeira guardado no recuo do corredor, coberto com lona translúcida limpa
  const corrConsoleTop = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredWoodMat);
  corrConsoleTop.scale.set(0.34, 0.035, 0.78);
  corrConsoleTop.position.set(dmCorridorCenterX - 0.46, 0.76, -dmHalfD - 0.76);

  const corrConsoleBody = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredWoodMat);
  corrConsoleBody.scale.set(0.30, 0.72, 0.72);
  corrConsoleBody.position.set(dmCorridorCenterX - 0.46, 0.36, -dmHalfD - 0.76);

  const corrConsoleTarp = new THREE.Mesh(sharedUnitBoxGeo, dmTranslucentPlasticTarpMat);
  corrConsoleTarp.scale.set(0.38, 0.79, 0.84);
  corrConsoleTarp.position.set(dmCorridorCenterX - 0.46, 0.40, -dmHalfD - 0.76);

  // Cortina plástica translúcida de reforma vedando o vão do corredor com dobras verticais leves
  const tarpPlaneGeo = new THREE.PlaneGeometry(dmCorridorW - 0.04, dmCorridorH - 0.03, 24, 16);
  const tarpPosAttr = tarpPlaneGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tarpPosAttr.count; i++) {
    const vx = tarpPosAttr.getX(i);
    const vy = tarpPosAttr.getY(i);
    const topPinch = THREE.MathUtils.clamp((vy + dmCorridorH * 0.5) / dmCorridorH, 0, 1);
    const foldAmplitude = 0.015 * (1.0 - topPinch * 0.45);
    const foldZ =
      Math.sin(vx * 20.0) * foldAmplitude +
      Math.sin(vx * 9.5 + 0.8) * 0.008 +
      Math.cos(vy * 3.8) * 0.006;
    tarpPosAttr.setZ(i, foldZ);
  }
  tarpPosAttr.needsUpdate = true;
  tarpPlaneGeo.computeVertexNormals();

  const corridorPlasticTarpMesh = new THREE.Mesh(tarpPlaneGeo, dmTranslucentPlasticTarpMat);
  corridorPlasticTarpMesh.name = 'dona_marta_corridor_plastic_tarp';
  corridorPlasticTarpMesh.position.set(dmCorridorCenterX, dmCorridorH * 0.5, -dmHalfD + 0.026);
  corridorPlasticTarpMesh.renderOrder = 2;

  // Faixas de fita crepe azul na parte superior e pontas laterais superiores prendendo a cortina plástica
  const tarpTapeTop = new THREE.Mesh(sharedUnitBoxGeo, dmBluePainterTapeMat);
  tarpTapeTop.scale.set(dmCorridorW + 0.04, 0.036, 0.014);
  tarpTapeTop.position.set(dmCorridorCenterX, dmCorridorH - 0.012, -dmHalfD + 0.035);

  const tarpTapeTopLeftTab = new THREE.Mesh(sharedUnitBoxGeo, dmBluePainterTapeMat);
  tarpTapeTopLeftTab.scale.set(0.034, 0.16, 0.014);
  tarpTapeTopLeftTab.position.set(dmCorridorCenterX - dmCorridorW * 0.5 + 0.012, dmCorridorH - 0.10, -dmHalfD + 0.035);

  const tarpTapeTopRightTab = new THREE.Mesh(sharedUnitBoxGeo, dmBluePainterTapeMat);
  tarpTapeTopRightTab.scale.set(0.034, 0.16, 0.014);
  tarpTapeTopRightTab.position.set(dmCorridorCenterX + dmCorridorW * 0.5 - 0.012, dmCorridorH - 0.10, -dmHalfD + 0.035);

  dmCorridorGroup.add(
    corrBack,
    corrLeft,
    corrRight,
    corrCeiling,
    corrFloor,
    jambLeft,
    jambRight,
    jambHeader,
    trimLeft,
    trimRight,
    trimHeader,
    dmImbuiaDoorGroup,
    corrConsoleTop,
    corrConsoleBody,
    corrConsoleTarp,
    corridorPlasticTarpMesh,
    tarpTapeTop,
    tarpTapeTopLeftTab,
    tarpTapeTopRightTab
  );
  donaMartaCompactGroup.add(dmCorridorGroup);

  // 3B. Varão metálico fino com cortina de tecido linho claro aberta/amarrada para as laterais na janela
  const dmWindowCurtainGroup = new THREE.Group();
  dmWindowCurtainGroup.name = 'dona_marta_window_linen_curtain';

  const curtainRodY = 2.13;
  const curtainRodZ = -dmHalfD + 0.068;
  const curtainRodLen = donaMartaWinW + 0.54; // 2.34m

  const curtainRodMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, curtainRodLen, 12),
    dmCurtainRodMetalMat
  );
  curtainRodMesh.rotation.z = Math.PI / 2;
  curtainRodMesh.position.set(donaMartaWinX, curtainRodY, curtainRodZ);
  dmWindowCurtainGroup.add(curtainRodMesh);

  for (const dir of [-1, 1] as const) {
    const endX = donaMartaWinX + dir * (curtainRodLen * 0.5);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), dmCurtainRodMetalMat);
    finial.position.set(endX, curtainRodY, curtainRodZ);
    dmWindowCurtainGroup.add(finial);

    const bracket = new THREE.Mesh(sharedUnitBoxGeo, dmCurtainRodMetalMat);
    bracket.scale.set(0.022, 0.026, 0.068);
    bracket.position.set(donaMartaWinX + dir * (donaMartaWinW * 0.5 + 0.18), curtainRodY, -dmHalfD + 0.034);
    dmWindowCurtainGroup.add(bracket);
  }

  const createTiedBackCurtainPanelGeo = (sideDir: -1 | 1): THREE.BufferGeometry => {
    const panelW = 0.38;
    const panelH = 1.88;
    const geo = new THREE.PlaneGeometry(panelW, panelH, 12, 22);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -0.19 .. +0.19
      const ly = pos.getY(i); // -0.94 .. +0.94
      const v01 = (ly + panelH * 0.5) / panelH; // 0 bottom .. 1 top
      // Pinça suave na altura da abraçadeira (v01 ~ 0.52) puxando para fora do vão da janela
      const waistDist = (v01 - 0.52) / 0.24;
      const pinchFactor = Math.exp(-waistDist * waistDist);
      const widthScale = 1.0 - 0.44 * pinchFactor;
      const pullOutX = sideDir * 0.085 * pinchFactor;
      const pleatZ = Math.sin(lx * 32.0) * (0.018 * (1.0 - 0.28 * pinchFactor));
      const drapeZ = 0.016 * Math.sin(v01 * Math.PI);
      pos.setX(i, lx * widthScale + pullOutX);
      pos.setZ(i, pleatZ + drapeZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };

  for (const sideDir of [-1, 1] as const) {
    const panelCenterX = donaMartaWinX + sideDir * (donaMartaWinW * 0.5 + 0.09);
    const panelMesh = new THREE.Mesh(createTiedBackCurtainPanelGeo(sideDir), dmLinenCurtainMat);
    panelMesh.position.set(panelCenterX, 1.18, curtainRodZ - 0.008);
    dmWindowCurtainGroup.add(panelMesh);

    // Abraçadeira de tecido linho amarrando a cortina para a lateral
    const tieBand = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 8, 16), dmLinenCurtainMat);
    tieBand.rotation.x = Math.PI / 2;
    tieBand.scale.set(1.25, 0.55, 1.0);
    tieBand.position.set(panelCenterX + sideDir * 0.085, 1.22, curtainRodZ - 0.005);
    dmWindowCurtainGroup.add(tieBand);

    // Argolas discretas no varão metálico
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const ringX = panelCenterX - 0.11 + rIdx * 0.072;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 6, 12), dmCurtainRodMetalMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(ringX, curtainRodY, curtainRodZ);
      dmWindowCurtainGroup.add(ring);
    }
  }
  donaMartaCompactGroup.add(dmWindowCurtainGroup);

  // 3C. Apenas 2 peças residenciais bem proporcionadas e protegidas com lona translúcida limpa FORA da área de aplicação
  // (encostadas no recuo frontal esquerdo z > +2.10, x ∈ [-3.55, -2.35], deixando 100% da sala 4,5m x 4,2m livre)
  const dmMovedFurnitureGroup = new THREE.Group();
  dmMovedFurnitureGroup.name = 'dona_marta_covered_furniture_outside_usable_area';

  // Peça 1: Poltrona residencial esculpida (assento, encosto, braços e pés) coberta com lona translúcida limpa
  const armchairGroup = new THREE.Group();
  armchairGroup.position.set(-3.55, 0, 3.04);
  armchairGroup.rotation.y = 0.22;

  const chairSeat = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredFabricMat);
  chairSeat.scale.set(0.76, 0.20, 0.68);
  chairSeat.position.set(0, 0.28, 0);

  const chairBack = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredFabricMat);
  chairBack.scale.set(0.76, 0.56, 0.16);
  chairBack.position.set(0, 0.56, -0.26);

  const chairArmL = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredFabricMat);
  chairArmL.scale.set(0.14, 0.36, 0.66);
  chairArmL.position.set(-0.34, 0.42, 0);

  const chairArmR = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredFabricMat);
  chairArmR.scale.set(0.14, 0.36, 0.66);
  chairArmR.position.set(0.34, 0.42, 0);

  for (const [lx, lz] of [
    [-0.31, -0.26],
    [0.31, -0.26],
    [-0.31, 0.26],
    [0.31, 0.26],
  ]) {
    const leg = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredWoodMat);
    leg.scale.set(0.05, 0.18, 0.05);
    leg.position.set(lx, 0.09, lz);
    armchairGroup.add(leg);
  }

  const chairDrapedTarpGeo = new THREE.BoxGeometry(0.88, 0.72, 0.76, 6, 4, 6);
  const chairTarpPos = chairDrapedTarpGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < chairTarpPos.count; i++) {
    const vx = chairTarpPos.getX(i);
    const vy = chairTarpPos.getY(i);
    const vz = chairTarpPos.getZ(i);
    if (vy > 0.05 && vz > -0.04) {
      chairTarpPos.setY(i, vy - 0.18 * THREE.MathUtils.clamp((vz + 0.1) * 1.4, 0, 1));
    }
    chairTarpPos.setX(i, vx + Math.sin(vy * 8 + vz * 6) * 0.012);
  }
  chairTarpPos.needsUpdate = true;
  chairDrapedTarpGeo.computeVertexNormals();

  const chairTarp = new THREE.Mesh(chairDrapedTarpGeo, dmTranslucentPlasticTarpMat);
  chairTarp.position.set(0, 0.50, 0);

  const chairTapeBand = new THREE.Mesh(sharedUnitBoxGeo, dmBluePainterTapeMat);
  chairTapeBand.scale.set(0.89, 0.032, 0.77);
  chairTapeBand.position.set(0, 0.22, 0);

  armchairGroup.add(chairSeat, chairBack, chairArmL, chairArmR, chairTarp, chairTapeBand);

  // Peça 2: Mesinha lateral residencial compacta com lona translúcida limpa
  const sideTableGroup = new THREE.Group();
  sideTableGroup.position.set(-3.43, 0, 3.82);
  sideTableGroup.rotation.y = -0.14;

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.032, 16), dmCoveredWoodMat);
  tableTop.position.set(0, 0.54, 0);
  sideTableGroup.add(tableTop);

  for (const [lx, lz] of [
    [-0.14, -0.14],
    [0.14, -0.14],
    [-0.14, 0.14],
    [0.14, 0.14],
  ]) {
    const leg = new THREE.Mesh(sharedUnitBoxGeo, dmCoveredWoodMat);
    leg.scale.set(0.034, 0.53, 0.034);
    leg.position.set(lx, 0.265, lz);
    sideTableGroup.add(leg);
  }

  const tableTarp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.34, 0.42, 16, 2, true),
    dmTranslucentPlasticTarpMat
  );
  tableTarp.position.set(0, 0.36, 0);
  const tableTarpCap = new THREE.Mesh(
    new THREE.CircleGeometry(0.31, 16),
    dmTranslucentPlasticTarpMat
  );
  tableTarpCap.rotation.x = -Math.PI / 2;
  tableTarpCap.position.set(0, 0.57, 0);
  sideTableGroup.add(tableTarp, tableTarpCap);

  dmMovedFurnitureGroup.add(armchairGroup, sideTableGroup);
  donaMartaCompactGroup.add(dmMovedFurnitureGroup);

  // 3D. Grupo legado de rodapé/fita mantido invisível (sem .remove()) — unifiedBaseboardTapeGroup é a fonte visual única
  const dmBaseboardAndBlueTapeGroup = new THREE.Group();
  dmBaseboardAndBlueTapeGroup.name = 'dona_marta_baseboard_blue_tape_protection';
  dmBaseboardAndBlueTapeGroup.visible = false;

  const dmBaseH = 0.075;
  const dmBaseT = 0.015;
  const dmTapeH = 0.055;
  const dmTapeBottomY = 0.018;
  const dmTapeCenterY = dmTapeBottomY + dmTapeH * 0.5; // Y = 0.018m até 0.073m (centralizado em ~0.0455m)
  const dmTapeInset = dmBaseT + 0.005; // 5mm à frente da face interna do rodapé branco

  const dmCrepeTapeMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5a8,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const addBaseboardSegmentWithBlueTape = (
    cx: number,
    cz: number,
    length: number,
    alongAxis: 'x' | 'z',
    inwardSign: 1 | -1
  ) => {
    if (length <= 0.02) return;
    const segGroup = new THREE.Group();
    const baseMesh = new THREE.Mesh(sharedUnitBoxGeo, dmWhiteBaseboardMat);
    const floorTapeMesh = new THREE.Mesh(sharedUnitBoxGeo, dmCrepeTapeMat);

    if (alongAxis === 'x') {
      baseMesh.scale.set(length, dmBaseH, dmBaseT);
      baseMesh.position.set(cx, dmBaseH * 0.5, cz + inwardSign * (dmBaseT * 0.5));

      // Fita crepe bege vertical (4,8cm: Y = 0.004m até 0.052m) colada 3mm à frente da face interna do rodapé
      floorTapeMesh.scale.set(length, dmTapeH, 0.002);
      floorTapeMesh.position.set(cx, dmTapeCenterY, cz + inwardSign * dmTapeInset);
    } else {
      baseMesh.scale.set(dmBaseT, dmBaseH, length);
      baseMesh.position.set(cx + inwardSign * (dmBaseT * 0.5), dmBaseH * 0.5, cz);

      floorTapeMesh.scale.set(0.002, dmTapeH, length);
      floorTapeMesh.position.set(cx + inwardSign * dmTapeInset, dmTapeCenterY, cz);
    }

    baseMesh.visible = false;
    floorTapeMesh.visible = false;
    segGroup.add(baseMesh, floorTapeMesh);
    segGroup.visible = false;
    dmBaseboardAndBlueTapeGroup.add(segGroup);
  };

  const corridorHoleLeft = dmCorridorCenterX - dmCorridorW * 0.5;
  const corridorHoleRight = dmCorridorCenterX + dmCorridorW * 0.5;
  const rightDoorHalfW = 1.04 * 0.5;

  // Parede de fundo (z = -2.10): dois trechos ladeando o vão do corredor isolado
  addBaseboardSegmentWithBlueTape((-dmHalfW + corridorHoleLeft) * 0.5, -dmHalfD, corridorHoleLeft - -dmHalfW, 'x', 1);
  addBaseboardSegmentWithBlueTape((corridorHoleRight + dmHalfW) * 0.5, -dmHalfD, dmHalfW - corridorHoleRight, 'x', 1);
  // Parede esquerda (x = -2.25): contínua por 4,20m
  addBaseboardSegmentWithBlueTape(-dmHalfW, 0, DONA_MARTA_D, 'z', 1);
  // Parede direita (x = +2.25): dois trechos ladeando a porta na parede direita
  addBaseboardSegmentWithBlueTape(
    dmHalfW,
    (-dmHalfD + (dmRightDoorZ - rightDoorHalfW)) * 0.5,
    (dmRightDoorZ - rightDoorHalfW) - -dmHalfD,
    'z',
    -1
  );
  addBaseboardSegmentWithBlueTape(
    dmHalfW,
    (dmRightDoorZ + rightDoorHalfW + dmHalfD) * 0.5,
    dmHalfD - (dmRightDoorZ + rightDoorHalfW),
    'z',
    -1
  );

  donaMartaCompactGroup.add(dmBaseboardAndBlueTapeGroup);

  // Silencia permanentemente a tira azul legada na soleira da Dona Marta (sem .remove())
  const dmThresholdBlueStripe = donaMartaRoomShell.group.getObjectByName('threshold_blue_tape_stripe');
  if (dmThresholdBlueStripe) {
    dmThresholdBlueStripe.visible = false;
  }

  // 3E. Ponte de piso de apoio contínua entre a soleira da Sala da Dona Marta (z = +2.40) e a área da bancada/palete (z = 7.50)
  const dmSupportBridgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.68,
    metalness: 0.02,
  });
  const dmSupportFloorBridgeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 5.18),
    dmSupportBridgeMat
  );
  dmSupportFloorBridgeMesh.name = 'dona_marta_support_floor_bridge';
  dmSupportFloorBridgeMesh.rotation.x = -Math.PI / 2;
  dmSupportFloorBridgeMesh.position.set(1.2, 0.0007, 4.96);
  dmSupportFloorBridgeMesh.receiveShadow = true;

  // Soleira de granito na transição frontal da sala compacta (z = +2.40, largura 5,80m)
  const dmThresholdSillMesh = new THREE.Mesh(
    sharedUnitBoxGeo,
    new THREE.MeshStandardMaterial({ color: 0xcabfae, roughness: 0.42, metalness: 0.06 })
  );
  dmThresholdSillMesh.scale.set(DONA_MARTA_W, 0.004, 0.12);
  dmThresholdSillMesh.position.set(0, 0.0022, dmHalfD + 0.06);
  donaMartaCompactGroup.add(dmThresholdSillMesh);

  dmSupportFloorBridgeMesh.visible = false;
  livingGroup.add(dmSupportFloorBridgeMesh);

  // 3F. Portão Frontal Externo Residencial da Dona Marta (donaMartaGateGroup)
  // Posicionado no lado externo -X alinhado à janela da sala (x = -4.80, y = 0, z = -0.10, rotation.y = Math.PI / 2),
  // entre a parede externa (x = -2.90) e o backdrop externo da rua (x = -6.55)
  const donaMartaGateGroup = new THREE.Group();
  donaMartaGateGroup.name = 'donaMartaGateGroup';
  donaMartaGateGroup.position.set(-4.80, 0, -0.10);
  donaMartaGateGroup.rotation.y = Math.PI / 2;

  const dmGateOpeningW = 2.40;
  const dmGateHalfW = dmGateOpeningW * 0.5; // 1.20m
  const dmGatePillarW = 0.38;
  const dmGatePillarD = 0.38;
  const dmGatePillarH = 2.34;
  const dmGateWingWallH = 2.18;
  const dmGateWingWallD = 0.24;
  const dmGateLeafH = 2.14;
  const dmGateBottomClearance = 0.06;
  const dmGatePillarOuterX = dmGateHalfW + dmGatePillarW; // 1.58m
  const dmGateWingWallW = dmHalfW - dmGatePillarOuterX; // 1.32m (fecha exatamente os 5.80m da fachada)

  const dmGateMetalMat = new THREE.MeshStandardMaterial({
    color: 0x23272e,
    roughness: 0.50,
    metalness: 0.65,
  });
  const dmGateCopingMat = new THREE.MeshStandardMaterial({
    color: 0xd4cbbd,
    roughness: 0.62,
    metalness: 0.04,
  });
  const dmGateHardwareMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.30,
    metalness: 0.80,
  });

  // Geometrias compartilhadas (Zero-GC)
  const dmPillarPlinthGeo = new THREE.BoxGeometry(dmGatePillarW + 0.06, 0.12, dmGatePillarD + 0.06);
  const dmPillarShaftGeo = new THREE.BoxGeometry(dmGatePillarW, dmGatePillarH, dmGatePillarD);
  const dmPillarCapGeo = new THREE.BoxGeometry(dmGatePillarW + 0.08, 0.08, dmGatePillarD + 0.08);
  const dmPillarCrownGeo = new THREE.BoxGeometry(dmGatePillarW - 0.04, 0.035, dmGatePillarD - 0.04);
  const dmPillarJambGeo = new THREE.BoxGeometry(0.03, dmGateLeafH + dmGateBottomClearance, 0.08);
  const dmWingWallGeo = new THREE.BoxGeometry(dmGateWingWallW, dmGateWingWallH, dmGateWingWallD);
  const dmWingPlinthGeo = new THREE.BoxGeometry(dmGateWingWallW, 0.10, dmGateWingWallD + 0.04);
  const dmWingCopingGeo = new THREE.BoxGeometry(dmGateWingWallW + 0.02, 0.07, dmGateWingWallD + 0.08);

  // 2 Pilares de alvenaria + muretas laterais contínuas até a largura da fachada (X ∈ [-2.90, +2.90])
  for (const sideSign of [-1, 1] as const) {
    const pillarCenterX = sideSign * (dmGateHalfW + dmGatePillarW * 0.5);
    const pillarGroup = new THREE.Group();
    pillarGroup.name = sideSign < 0 ? 'donaMartaGatePillarLeft' : 'donaMartaGatePillarRight';
    pillarGroup.position.set(pillarCenterX, 0, 0);

    const plinth = new THREE.Mesh(dmPillarPlinthGeo, dmGateCopingMat);
    plinth.position.set(0, 0.06, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const shaft = new THREE.Mesh(dmPillarShaftGeo, donaMartaBackWallMat);
    shaft.position.set(0, dmGatePillarH * 0.5, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const cap = new THREE.Mesh(dmPillarCapGeo, dmGateCopingMat);
    cap.position.set(0, dmGatePillarH + 0.04, 0);
    cap.castShadow = true;
    cap.receiveShadow = true;

    const crown = new THREE.Mesh(dmPillarCrownGeo, dmGateCopingMat);
    crown.position.set(0, dmGatePillarH + 0.095, 0);
    crown.castShadow = true;
    crown.receiveShadow = true;

    const jamb = new THREE.Mesh(dmPillarJambGeo, dmGateMetalMat);
    jamb.position.set(-sideSign * (dmGatePillarW * 0.5 - 0.015), (dmGateLeafH + dmGateBottomClearance) * 0.5, 0);
    jamb.castShadow = true;
    jamb.receiveShadow = true;

    pillarGroup.add(plinth, shaft, cap, crown, jamb);
    donaMartaGateGroup.add(pillarGroup);

    // Trecho lateral de muro residencial mantendo a abertura frontal bem enquadrada sem geometria solta
    const wingCenterX = sideSign * (dmGatePillarOuterX + dmGateWingWallW * 0.5);
    const wingWall = new THREE.Mesh(dmWingWallGeo, donaMartaBackWallMat);
    wingWall.position.set(wingCenterX, dmGateWingWallH * 0.5, 0);
    wingWall.castShadow = true;
    wingWall.receiveShadow = true;

    const wingPlinth = new THREE.Mesh(dmWingPlinthGeo, dmGateCopingMat);
    wingPlinth.position.set(wingCenterX, 0.05, 0);
    wingPlinth.castShadow = true;
    wingPlinth.receiveShadow = true;

    const wingCoping = new THREE.Mesh(dmWingCopingGeo, dmGateCopingMat);
    wingCoping.position.set(wingCenterX, dmGateWingWallH + 0.035, 0);
    wingCoping.castShadow = true;
    wingCoping.receiveShadow = true;

    donaMartaGateGroup.add(wingWall, wingPlinth, wingCoping);
  }

  // Soleira e batente central no piso (y = 0)
  const dmGateThreshold = new THREE.Mesh(
    new THREE.BoxGeometry(dmGateOpeningW, 0.026, dmGatePillarD),
    dmGateCopingMat
  );
  dmGateThreshold.position.set(0, 0.013, 0);
  dmGateThreshold.receiveShadow = true;

  const dmGateFloorStop = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.02, 0.08),
    dmGateHardwareMat
  );
  dmGateFloorStop.position.set(0, 0.03, 0);
  dmGateFloorStop.castShadow = true;
  dmGateFloorStop.receiveShadow = true;
  donaMartaGateGroup.add(dmGateThreshold, dmGateFloorStop);

  // 2 Folhas articuladas do portão residencial de bairro (metal escuro fosco #23272e)
  const dmHingeOffset = 0.018;
  const dmCenterGapHalf = 0.007;
  const dmLeafW = dmGateHalfW - dmHingeOffset - dmCenterGapHalf; // 1.175m
  const dmFrameD = 0.05;
  const dmStileW = 0.05;
  const dmBottomRailH = 0.12;
  const dmTopRailH = 0.06;
  const dmMidRailH = 0.05;
  const dmMidRailY = dmGateBottomClearance + 1.02;
  const dmBarH = dmGateLeafH - dmBottomRailH - dmTopRailH;
  const dmBarCenterY = dmGateBottomClearance + dmBottomRailH + dmBarH * 0.5;

  const dmStileGeo = new THREE.BoxGeometry(dmStileW, dmGateLeafH, dmFrameD);
  const dmBottomRailGeo = new THREE.BoxGeometry(dmLeafW, dmBottomRailH, dmFrameD);
  const dmTopRailGeo = new THREE.BoxGeometry(dmLeafW, dmTopRailH, dmFrameD);
  const dmMidRailGeo = new THREE.BoxGeometry(dmLeafW - dmStileW * 2, dmMidRailH, dmFrameD - 0.006);
  const dmBarGeo = new THREE.BoxGeometry(0.022, dmBarH, 0.022);
  const dmHingeBarrelGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.095, 10);
  const dmHingePinGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.115, 10);
  const dmLockBodyGeo = new THREE.BoxGeometry(0.065, 0.18, dmFrameD + 0.014);
  const dmLatchBarGeo = new THREE.BoxGeometry(0.095, 0.02, 0.02);
  const dmHandleGeo = new THREE.BoxGeometry(0.022, 0.15, 0.026);

  const buildDonaMartaGateLeaf = (isLeft: boolean): THREE.Group => {
    const dir = isLeft ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.name = isLeft ? 'donaMartaGateLeafLeft' : 'donaMartaGateLeafRight';
    pivot.position.set(isLeft ? -(dmGateHalfW - dmHingeOffset) : (dmGateHalfW - dmHingeOffset), 0, 0);

    const outerStile = new THREE.Mesh(dmStileGeo, dmGateMetalMat);
    outerStile.position.set(dir * (dmStileW * 0.5), dmGateBottomClearance + dmGateLeafH * 0.5, 0);
    outerStile.castShadow = true;
    outerStile.receiveShadow = true;

    const innerStile = new THREE.Mesh(dmStileGeo, dmGateMetalMat);
    innerStile.position.set(dir * (dmLeafW - dmStileW * 0.5), dmGateBottomClearance + dmGateLeafH * 0.5, 0);
    innerStile.castShadow = true;
    innerStile.receiveShadow = true;

    const bottomRail = new THREE.Mesh(dmBottomRailGeo, dmGateMetalMat);
    bottomRail.position.set(dir * (dmLeafW * 0.5), dmGateBottomClearance + dmBottomRailH * 0.5, 0);
    bottomRail.castShadow = true;
    bottomRail.receiveShadow = true;

    const topRail = new THREE.Mesh(dmTopRailGeo, dmGateMetalMat);
    topRail.position.set(dir * (dmLeafW * 0.5), dmGateBottomClearance + dmGateLeafH - dmTopRailH * 0.5, 0);
    topRail.castShadow = true;
    topRail.receiveShadow = true;

    const midRail = new THREE.Mesh(dmMidRailGeo, dmGateMetalMat);
    midRail.position.set(dir * (dmLeafW * 0.5), dmMidRailY, 0);
    midRail.castShadow = true;
    midRail.receiveShadow = true;

    pivot.add(outerStile, innerStile, bottomRail, topRail, midRail);

    // 8 grades/barras verticais espaçadas
    const barCount = 8;
    const innerSpan = dmLeafW - dmStileW * 2;
    const barStep = innerSpan / (barCount + 1);
    for (let i = 1; i <= barCount; i++) {
      const bar = new THREE.Mesh(dmBarGeo, dmGateMetalMat);
      bar.position.set(dir * (dmStileW + i * barStep), dmBarCenterY, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      pivot.add(bar);
    }

    // 3 dobradiças no eixo do pivô
    for (const hingeY of [dmGateBottomClearance + 0.24, dmGateBottomClearance + 1.07, dmGateBottomClearance + dmGateLeafH - 0.22]) {
      const barrel = new THREE.Mesh(dmHingeBarrelGeo, dmGateMetalMat);
      barrel.position.set(0, hingeY, 0);
      barrel.castShadow = true;
      barrel.receiveShadow = true;

      const pin = new THREE.Mesh(dmHingePinGeo, dmGateHardwareMat);
      pin.position.set(0, hingeY, 0);
      pin.castShadow = true;
      pin.receiveShadow = true;

      pivot.add(barrel, pin);
    }

    // Fechadura e trinco simples + puxador frente/verso
    const lockX = dir * (dmLeafW - dmStileW - 0.036);
    const lockBody = new THREE.Mesh(dmLockBodyGeo, dmGateMetalMat);
    lockBody.position.set(lockX, dmMidRailY, 0);
    lockBody.castShadow = true;
    lockBody.receiveShadow = true;
    pivot.add(lockBody);

    if (!isLeft) {
      const latchBar = new THREE.Mesh(dmLatchBarGeo, dmGateHardwareMat);
      latchBar.position.set(dir * (dmLeafW - 0.015), dmMidRailY + 0.03, -(dmFrameD * 0.5 + 0.014));
      latchBar.castShadow = true;
      latchBar.receiveShadow = true;
      pivot.add(latchBar);
    }

    const handleX = dir * (dmLeafW - dmStileW - 0.068);
    for (const faceSign of [-1, 1] as const) {
      const handle = new THREE.Mesh(dmHandleGeo, dmGateHardwareMat);
      handle.position.set(handleX, dmMidRailY, faceSign * (dmFrameD * 0.5 + 0.018));
      handle.castShadow = true;
      handle.receiveShadow = true;
      pivot.add(handle);
    }

    return pivot;
  };

  const dmGateLeafLeftPivot = buildDonaMartaGateLeaf(true);
  const dmGateLeafRightPivot = buildDonaMartaGateLeaf(false);
  donaMartaGateGroup.add(dmGateLeafLeftPivot, dmGateLeafRightPivot);

  // Estado escalar simples Zero-GC (levemente entreaberto para fora em +Z por padrão, com controle via userData)
  const dmGateMaxOpenAngle = Math.PI * 0.46;
  let dmGateOpenAngle = 0.22;
  const setDonaMartaGateOpen = (openOrAngle: boolean | number) => {
    if (typeof openOrAngle === 'boolean') {
      dmGateOpenAngle = openOrAngle ? dmGateMaxOpenAngle : 0;
    } else {
      dmGateOpenAngle = Math.max(0, Math.min(dmGateMaxOpenAngle, openOrAngle));
    }
    dmGateLeafLeftPivot.rotation.y = -dmGateOpenAngle;
    dmGateLeafRightPivot.rotation.y = dmGateOpenAngle;
    donaMartaGateGroup.userData.gateOpen = dmGateOpenAngle > 0.01;
    donaMartaGateGroup.userData.gateOpenAngle = dmGateOpenAngle;
  };
  setDonaMartaGateOpen(dmGateOpenAngle);
  donaMartaGateGroup.userData.setGateOpen = setDonaMartaGateOpen;
  donaMartaCompactGroup.userData.donaMartaGateGroup = donaMartaGateGroup;
  donaMartaCompactGroup.userData.setGateOpen = setDonaMartaGateOpen;
  donaMartaRoomShell.group.userData.donaMartaGateGroup = donaMartaGateGroup;
  donaMartaRoomShell.group.userData.setGateOpen = setDonaMartaGateOpen;

  donaMartaGateGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.raycast = () => {};
    }
  });
  donaMartaGateGroup.visible = true;
  donaMartaRoomShell.group.add(donaMartaGateGroup);

  donaMartaCompactGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.raycast = () => {};
    }
  });
  livingGroup.add(donaMartaCompactGroup);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.03,
    transmission: 0.74,
    ior: 1.52,
    clearcoat: 1.0,
  });

  // CORTINAS DE TECIDO FLUIDO DE ALTO PADRÃO (ONDA CONTÍNUA SENOIDAL & CORTINEIRO ILUMINADO)
  // - Cortineiro embutido no gesso com rasgo de luz indireta (fita de LED quente)
  // - Tecido fluido de alta costura (linho champagne) com drapeado senoidal orgânico
  // - MeshPhysicalMaterial com sheen: 1.0, sheenRoughness: 0.5, roughness: 0.8
  const automatedCurtainsGroup = new THREE.Group();
  automatedCurtainsGroup.name = 'luxuryLivingCurtainsAndCortineiro';

  // Cortineiro embutido no gesso (Recessed Plaster Light-Cove)
  const cortineiroPelmet = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, livingD - 0.2),
    ceilingMat
  );
  cortineiroPelmet.position.set(-livingW / 2 + 0.36, livingH - 0.11, 0);

  // Fita de LED no cortineiro com banho de luz quente sobre as cortinas
  const cortineiroLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.025, livingD - 0.35),
    new THREE.MeshBasicMaterial({ color: 0xffe2b0 })
  );
  cortineiroLedStrip.position.set(-livingW / 2 + 0.25, livingH - 0.08, 0);

  const cortineiroWarmWash = new THREE.PointLight(0xffd180, 2.2, 8.5, 1.4);
  cortineiroWarmWash.position.set(-livingW / 2 + 0.32, livingH - 0.35, 0);

  // Trilho suíço motorizado duplo em latão escovado
  const motorizedTrack = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.045, livingD - 0.36),
    brushedBrassMat
  );
  motorizedTrack.position.set(-livingW / 2 + 0.20, livingH - 0.06, 0);
  automatedCurtainsGroup.add(cortineiroPelmet, cortineiroLedStrip, cortineiroWarmWash, motorizedTrack);

  // Tecido nobre em linho champagne com acabamento sheen aveludado e caimento orgânico
  const nobleFabricMat = new THREE.MeshPhysicalMaterial({
    color: 0xf3eee6,
    roughness: 0.8,
    metalness: 0.01,
    sheen: 1.0,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xfff5e6),
    transparent: true,
    opacity: 0.96,
    transmission: 0.12,
    side: THREE.DoubleSide,
  });

  const createContinuousPleatedCurtain = (
    spanZ: number,
    centerZ: number,
    pleatFreq: number = 20.0,
    amplitude: number = 0.075
  ): THREE.Mesh => {
    const drapeHeight = livingH - 0.14;
    const segsH = 44;
    const segsZ = 64;
    const plane = new THREE.PlaneGeometry(spanZ, drapeHeight, segsZ, segsH);
    const pos = plane.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const curZ = pos.getX(i);
      const curY = pos.getY(i);
      const normY = (curY + drapeHeight / 2) / drapeHeight;
      // Ondulação senoidal suave: prega wave com suave expansão para a base
      const wave = Math.sin(curZ * pleatFreq) * amplitude * (0.86 + 0.14 * (1.0 - normY))
                 + Math.sin(curZ * pleatFreq * 2.1) * (amplitude * 0.16);
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    plane.computeVertexNormals();

    const drapeMesh = new THREE.Mesh(plane, nobleFabricMat);
    drapeMesh.rotation.y = Math.PI / 2;
    drapeMesh.position.set(-livingW / 2 + 0.20, drapeHeight / 2 + 0.03, centerZ);
    drapeMesh.castShadow = true;
    drapeMesh.receiveShadow = true;
    return drapeMesh;
  };

  const drapeLeft = createContinuousPleatedCurtain(4.2, -livingD / 2 + 2.3, 18.0, 0.078);
  const drapeRight = createContinuousPleatedCurtain(4.2, livingD / 2 - 2.3, 18.0, 0.078);
  const drapeCenter1 = createContinuousPleatedCurtain(3.4, -2.1, 19.5, 0.068);
  const drapeCenter2 = createContinuousPleatedCurtain(3.4, 2.1, 19.5, 0.068);

  automatedCurtainsGroup.add(drapeLeft, drapeRight, drapeCenter1, drapeCenter2);
  legacyLoftShell.add(automatedCurtainsGroup);

  const livingDrapeConfigs = [
    { mesh: drapeLeft, baseZ: -livingD / 2 + 2.3, retractedZ: -livingD / 2 + 1.55 },
    { mesh: drapeRight, baseZ: livingD / 2 - 2.3, retractedZ: livingD / 2 - 1.55 },
    { mesh: drapeCenter1, baseZ: -2.1, retractedZ: -4.25 },
    { mesh: drapeCenter2, baseZ: 2.1, retractedZ: 4.25 },
  ];
  const livingDrapeHeight = livingH - 0.14;
  const livingDrapeTopY = livingDrapeHeight + 0.03;
  let livingCurtainRetracted = false;
  let livingCurtainRetract01 = 0;

  const applyLivingCurtainRetractPose = (t: number) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    const scaleY = THREE.MathUtils.lerp(1.0, 0.24, clamped);
    const scaleX = THREE.MathUtils.lerp(1.0, 0.62, clamped);
    const curY = livingDrapeTopY - (livingDrapeHeight * scaleY) * 0.5;
    for (const cfg of livingDrapeConfigs) {
      cfg.mesh.scale.set(scaleX, scaleY, 1.0);
      cfg.mesh.position.y = curY;
      cfg.mesh.position.z = THREE.MathUtils.lerp(cfg.baseZ, cfg.retractedZ, clamped);
    }
  };

  // ===========================================================================
  // CORTINA DE TECIDO LUXUOSO COM ONDULAÇÃO PROFUNDA (DEEP WAVE FABRIC CURTAIN - ALA DIREITA)
  // - Substituição da estrutura avermelhada/marrom por cortina contínua drapeada de alto padrão
  // - Geometria de alta resolução com deformação senoidal z = Math.sin(x * 8) * 0.35 + Math.cos(y * 1.5) * 0.08
  // - MeshPhysicalMaterial com sheen: 1.0, sheenRoughness: 0.3, roughness: 0.7, side: THREE.DoubleSide
  // - Tonalidade nobre em veludo champanhe / linho cru perolado (0xf2ece4) com cortineiro iluminado
  // ===========================================================================
  const rightWallCurtainGroup = new THREE.Group();
  rightWallCurtainGroup.name = 'livingRightDeepWaveCurtainGroup';

  const rightCurtainSpanZ = livingD - 0.8;
  const rightCurtainHeight = livingH - 0.12;
  const deepWaveFabricGeo = new THREE.PlaneGeometry(rightCurtainSpanZ, rightCurtainHeight, 120, 40);
  const deepWavePosAttr = deepWaveFabricGeo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < deepWavePosAttr.count; i++) {
    const vx = deepWavePosAttr.getX(i);
    const vy = deepWavePosAttr.getY(i);
    // Deformação senoidal contínua com pregas profundas e caimento pesado de alta costura
    const vz = Math.sin(vx * 8.0) * 0.35 + Math.cos(vy * 1.5) * 0.08;
    deepWavePosAttr.setZ(i, vz);
  }
  deepWavePosAttr.needsUpdate = true;
  deepWaveFabricGeo.computeVertexNormals();

  const champagneVelvetFabricMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2ece4,
    roughness: 0.7,
    metalness: 0.02,
    sheen: 1.0,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color(0xfff8ee),
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
    clearcoat: 0.12,
  });

  const deepWaveCurtainMesh = new THREE.Mesh(deepWaveFabricGeo, champagneVelvetFabricMat);
  deepWaveCurtainMesh.rotation.y = -Math.PI / 2;
  deepWaveCurtainMesh.position.set(livingW / 2 - 0.32, rightCurtainHeight / 2 + 0.04, 0);
  deepWaveCurtainMesh.castShadow = true;
  deepWaveCurtainMesh.receiveShadow = true;
  rightWallCurtainGroup.add(deepWaveCurtainMesh);

  // Cortineiro embutido no gesso no teto da ala direita com fita de LED indireta
  const rightPelmet = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.22, livingD - 0.4),
    ceilingMat
  );
  rightPelmet.position.set(livingW / 2 - 0.36, livingH - 0.11, 0);

  const rightCortineiroLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.025, livingD - 0.5),
    new THREE.MeshBasicMaterial({ color: 0xffe2b0 })
  );
  rightCortineiroLed.position.set(livingW / 2 - 0.30, livingH - 0.08, 0);

  const rightCurtainWarmLight = new THREE.PointLight(0xffd180, 2.5, 9.0, 1.4);
  rightCurtainWarmLight.position.set(livingW / 2 - 0.42, livingH - 0.42, 0);

  // Trilho duplo em latão escovado
  const rightTrack = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.045, livingD - 0.55),
    brushedBrassMat
  );
  rightTrack.position.set(livingW / 2 - 0.26, livingH - 0.06, 0);

  rightWallCurtainGroup.add(rightPelmet, rightCortineiroLed, rightCurtainWarmLight, rightTrack);
  rightWallCurtainGroup.visible = false;
  legacyLoftShell.add(rightWallCurtainGroup);

  // Mantém referências auxiliares invisíveis para compatibilidade de métodos legados (updateDoors / skyBackdrop)
  const doorPanel1 = new THREE.Group();
  doorPanel1.visible = false;
  const doorPanel2 = new THREE.Group();
  doorPanel2.visible = false;
  const deckMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  deckMesh.position.set(0, -5, 0);
  const skyBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, visible: false })
  );
  legacyLoftShell.add(doorPanel1, doorPanel2, deckMesh, skyBackdrop);

  // ===========================================================================
  // LAREIRA ECOLÓGICA / A GÁS REALISTA EMBUTIDA EM NICHO 3D OCO DE PEDRA NOBRE
  // ===========================================================================
  const fireplaceGroup = new THREE.Group();
  const stoneCladdingMat = new THREE.MeshPhysicalMaterial({
    map: darkMirrorEpoxyTex,
    color: 0x22262e,
    roughness: 0.16,
    metalness: 0.15,
    clearcoat: 0.82,
  });

  const chimneyBaseVolume = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.46, 3.65),
    stoneCladdingMat
  );
  chimneyBaseVolume.position.set(0, 0.23, 0);

  const upperBreastH = livingH - 1.24;
  const chimneyUpperBreast = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, upperBreastH, 3.65),
    stoneCladdingMat
  );
  chimneyUpperBreast.position.set(0, 1.24 + upperBreastH / 2, 0);

  const nicheH = 0.78;
  const nicheCenterY = 0.85;
  const chimneyPierLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, nicheH, 0.52),
    stoneCladdingMat
  );
  chimneyPierLeft.position.set(0, nicheCenterY, -1.565);

  const chimneyPierRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, nicheH, 0.52),
    stoneCladdingMat
  );
  chimneyPierRight.position.set(0, nicheCenterY, 1.565);

  const refractoryMat = new THREE.MeshStandardMaterial({
    color: 0x0d1017,
    roughness: 0.88,
    metalness: 0.22,
  });
  const fireboxBackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, nicheH, 2.64),
    refractoryMat
  );
  fireboxBackPlate.position.set(0.28, nicheCenterY, 0);

  const hearthLedge = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.08, 3.85),
    new THREE.MeshPhysicalMaterial({
      map: tableMarbleTex,
      roughness: 0.03,
      metalness: 0.14,
      clearcoat: 1.0,
    })
  );
  hearthLedge.position.set(-0.14, 0.46, 0);

  const brassLintelTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.035, 2.68),
    brushedBrassMat
  );
  brassLintelTop.position.set(-0.02, 1.23, 0);
  const brassLintelBot = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.03, 2.68),
    brushedBrassMat
  );
  brassLintelBot.position.set(-0.02, 0.48, 0);

  const fireboxGlassShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.22, 2.56),
    glassMat
  );
  fireboxGlassShield.position.set(-0.42, 0.59, 0);

  const volcanicBurnerTray = new THREE.Group();
  const basaltStoneMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.86,
    metalness: 0.08,
  });
  const emberBedMat = new THREE.MeshStandardMaterial({
    color: 0x2a1205,
    emissive: 0xff6b00,
    emissiveIntensity: 0.85,
    roughness: 0.75,
  });
  const burnerChannel = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.04, 2.48),
    matteBlackMat
  );
  burnerChannel.position.set(-0.14, 0.50, 0);
  const glowingEmberStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.022, 2.32),
    emberBedMat
  );
  glowingEmberStrip.position.set(-0.14, 0.525, 0);
  volcanicBurnerTray.add(burnerChannel, glowingEmberStrip);

  for (let v = 0; v < 46; v++) {
    const vz = -1.16 + (v / 45) * 2.32 + ((v % 3) - 1) * 0.02;
    const vx = -0.14 + ((v * 7) % 5 - 2) * 0.055;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.038 + (v % 3) * 0.01, 1),
      basaltStoneMat
    );
    stone.scale.set(1.25, 0.65, 1.15);
    stone.position.set(vx, 0.54, vz);
    stone.rotation.set(v * 0.4, v * 0.9, v * 0.3);
    volcanicBurnerTray.add(stone);
  }

  const ceramicBarkMat = new THREE.MeshStandardMaterial({
    color: 0x2e1f14,
    emissive: 0xd97706,
    emissiveIntensity: 0.24,
    roughness: 0.88,
    metalness: 0.04,
  });
  const logConfigs: { z: number; x: number; len: number; r: number; rotY: number; rotZ: number }[] = [
    { z: -0.88, x: -0.16, len: 0.52, r: 0.054, rotY: 0.24, rotZ: 0.08 },
    { z: -0.44, x: -0.11, len: 0.56, r: 0.058, rotY: -0.28, rotZ: -0.06 },
    { z: 0.0, x: -0.15, len: 0.62, r: 0.062, rotY: 0.16, rotZ: 0.05 },
    { z: 0.46, x: -0.12, len: 0.54, r: 0.055, rotY: -0.22, rotZ: -0.07 },
    { z: 0.9, x: -0.16, len: 0.5, r: 0.052, rotY: 0.3, rotZ: 0.06 },
  ];
  for (const cfg of logConfigs) {
    const logGeo = new THREE.CylinderGeometry(cfg.r * 0.88, cfg.r, cfg.len, 14);
    logGeo.rotateX(Math.PI / 2);
    const logMesh = new THREE.Mesh(logGeo, ceramicBarkMat);
    logMesh.position.set(cfg.x, 0.585, cfg.z);
    logMesh.rotation.set(0, cfg.rotY, cfg.rotZ);
    volcanicBurnerTray.add(logMesh);
  }

  const fireShaderUniforms = {
    uTime: { value: 0 },
  };
  const volumetricFireShaderMat = new THREE.ShaderMaterial({
    uniforms: fireShaderUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float heightFactor = smoothstep(0.0, 1.0, uv.y);
        float sway = sin(uTime * 5.8 + pos.z * 7.5 + uv.y * 5.2) * 0.045 * heightFactor;
        float flutter = cos(uTime * 9.2 + pos.z * 13.0 - uv.y * 8.0) * 0.022 * heightFactor;
        pos.x += sway + flutter;
        pos.z += cos(uTime * 4.5 + uv.y * 6.0) * 0.018 * heightFactor;
        vWave = sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float n1 = fbm(vec2(uv.x * 5.5, uv.y * 3.8 - uTime * 3.4));
        float n2 = fbm(vec2(uv.x * 11.0 - n1 * 1.4, uv.y * 6.5 - uTime * 5.2));
        float combined = mix(n1, n2, 0.55);

        float edgeMask = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x);
        float verticalEnvelope = pow(1.0 - uv.y, 0.68) * smoothstep(0.0, 0.08, uv.y);
        float flameMask = smoothstep(0.24, 0.68, combined * verticalEnvelope * 1.65) * edgeMask;

        if (flameMask < 0.02) discard;

        vec3 outerOrange = vec3(0.98, 0.45, 0.09);
        vec3 midAmber    = vec3(0.99, 0.75, 0.14);
        vec3 coreYellow  = vec3(1.00, 0.95, 0.55);
        vec3 baseBlue    = vec3(0.22, 0.74, 0.97);

        vec3 flameCol = mix(outerOrange, midAmber, smoothstep(0.18, 0.58, flameMask));
        flameCol = mix(flameCol, coreYellow, smoothstep(0.55, 0.92, flameMask * (1.0 - uv.y * 0.45)));
        float blueBaseFactor = smoothstep(0.11, 0.0, uv.y) * 0.45;
        flameCol = mix(flameCol, baseBlue, blueBaseFactor);

        gl_FragColor = vec4(flameCol, flameMask * 0.95);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mainFlameSheet1 = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 0.46, 36, 18),
    volumetricFireShaderMat
  );
  mainFlameSheet1.rotation.y = -Math.PI / 2;
  mainFlameSheet1.position.set(-0.16, 0.74, 0);

  const mainFlameSheet2 = new THREE.Mesh(
    new THREE.PlaneGeometry(2.18, 0.42, 36, 18),
    volumetricFireShaderMat
  );
  mainFlameSheet2.rotation.y = -Math.PI / 2 + 0.08;
  mainFlameSheet2.position.set(-0.12, 0.72, 0.02);

  fireplaceGroup.add(mainFlameSheet1, mainFlameSheet2);

  const flamePlanes: { mesh: THREE.Mesh; speed: number; phase: number; baseH: number }[] = [];
  for (let f = 0; f < 18; f++) {
    const zOff = -1.06 + f * 0.124;
    const tongueMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.44, 8, 12),
      volumetricFireShaderMat
    );
    tongueMesh.rotation.y = -Math.PI / 2 + ((f % 3) - 1) * 0.28;
    tongueMesh.position.set(-0.15 + ((f % 2) - 0.5) * 0.04, 0.73, zOff);
    fireplaceGroup.add(tongueMesh);
    flamePlanes.push({
      mesh: tongueMesh,
      speed: 6.4 + (f % 4) * 1.35,
      phase: f * 0.72,
      baseH: 0.73,
    });
  }

  const fireplaceLight = new THREE.PointLight(0xffb347, 2.85, 14.5);
  fireplaceLight.position.set(-0.78, 0.82, 0);
  fireplaceGroup.add(
    chimneyBaseVolume,
    chimneyUpperBreast,
    chimneyPierLeft,
    chimneyPierRight,
    fireboxBackPlate,
    hearthLedge,
    brassLintelTop,
    brassLintelBot,
    fireboxGlassShield,
    volcanicBurnerTray,
    fireplaceLight
  );
  fireplaceGroup.position.set(-livingW / 2 + 0.42, 0, 2.2);
  fireplaceGroup.rotation.y = Math.PI;
  fireplaceGroup.visible = false;
  livingMoveis.add(fireplaceGroup);

  // HALL DE ENTRADA INTEGRADO (Open-Concept Foyer)
  const foyerCredenzaGroup = new THREE.Group();
  const foyerSlab = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.06, 2.55),
    new THREE.MeshPhysicalMaterial({
      map: tableMarbleTex,
      roughness: 0.02,
      metalness: 0.14,
      clearcoat: 1.0,
    })
  );
  foyerSlab.position.set(0, 0.86, 0);
  const foyerLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.84, 18), brushedBrassMat);
  foyerLegL.position.set(0, 0.42, -0.96);
  const foyerLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.84, 18), brushedBrassMat);
  foyerLegR.position.set(0, 0.42, 0.96);
  const foyerMirror = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 2.85, 1.56),
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      metalness: 0.94,
      roughness: 0.02,
      clearcoat: 1.0,
    })
  );
  foyerMirror.position.set(0.24, 2.55, 0);
  foyerCredenzaGroup.add(foyerSlab, foyerLegL, foyerLegR, foyerMirror);
  foyerCredenzaGroup.position.set(-livingW / 2 + 0.38, 0, 3.2);
  foyerCredenzaGroup.visible = false;
  livingMoveis.add(foyerCredenzaGroup);

  // PAINEL DE TV GIGANTE COM SMART TV 115" EMBUTIDA & CONSOLE SUSPENSO EM MÁRMORE CALACATTA
  const tvRackGroup = new THREE.Group();
  const rackConsole = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.44, 0.66),
    walnutWoodMat
  );
  rackConsole.position.set(0, 0.28, 0);

  const rackMarbleSlab = new THREE.Mesh(
    new THREE.BoxGeometry(6.34, 0.055, 0.70),
    new THREE.MeshPhysicalMaterial({
      map: tableMarbleTex,
      roughness: 0.015,
      metalness: 0.16,
      clearcoat: 1.0,
    })
  );
  rackMarbleSlab.position.set(0, 0.53, 0);

  const soundbar = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.075, 0.14),
    matteBlackMat
  );
  soundbar.position.set(0, 0.595, 0.14);

  const tvRecessBezel = new THREE.Mesh(
    new THREE.BoxGeometry(4.24, 2.38, 0.06),
    matteBlackMat
  );
  tvRecessBezel.position.set(0, 2.06, -0.18);

  const createSmartTvScreenTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 256);
    bgGrad.addColorStop(0.0, '#09152b');
    bgGrad.addColorStop(0.45, '#0f294a');
    bgGrad.addColorStop(0.8, '#1e3a5f');
    bgGrad.addColorStop(1.0, '#0b1324');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 4;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(0, 180 - k * 22);
      ctx.bezierCurveTo(160, 110 + k * 18, 340, 230 - k * 20, 512, 130 + k * 14);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.14, 2.28),
    new THREE.MeshPhysicalMaterial({
      map: createSmartTvScreenTexture(),
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.28,
      roughness: 0.02,
      clearcoat: 1.0,
    })
  );
  tvScreen.position.set(0, 2.06, -0.145);

  const tvBacklight = new THREE.Mesh(
    new THREE.PlaneGeometry(4.42, 2.54),
    new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.46,
    })
  );
  tvBacklight.position.set(0, 2.06, -0.215);

  // #region Classic Loft Passage Clearance — Hide TV Rack at Z = 7.12 Open Portal
  tvRackGroup.add(rackConsole, rackMarbleSlab, soundbar, tvRecessBezel, tvScreen, tvBacklight);
  tvRackGroup.position.set(0, 0, livingD / 2 - 0.38);
  tvRackGroup.rotation.y = Math.PI;
  tvRackGroup.visible = false;
  livingMoveis.add(tvRackGroup);
  // #endregion

  // TAPETE DE ALTO LUXO (Oculto para exibir 100% do piso de porcelanato líquido na Sala)
  const rugGroup = new THREE.Group();
  const geometricRugTex = generateGeometricRugTexture();
  const plushRugBody = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.036, 5.8),
    new THREE.MeshPhysicalMaterial({
      map: geometricRugTex,
      color: 0xf5f2eb,
      roughness: 0.9,
      metalness: 0.01,
      sheen: 0.96,
      sheenRoughness: 0.76,
      sheenColor: new THREE.Color(0xfffbeb),
    })
  );
  plushRugBody.position.set(0, 0.018, -2.25);
  const rugBorder = new THREE.Mesh(
    new THREE.BoxGeometry(8.74, 0.014, 5.94),
    new THREE.MeshStandardMaterial({ color: 0x332d27, roughness: 0.78 })
  );
  rugBorder.position.set(0, 0.007, -2.25);
  rugGroup.add(rugBorder, plushRugBody);
  rugGroup.visible = false;
  livingMoveis.add(rugGroup);

  // SOFÁ GIGANTE DE ALTO LUXO (3.80m largura x 1.15m profundidade x 0.95m altura)
  // Encosto encostado na parede de fundo, centralizado de frente para a TV/câmera
  const sofaGroup = new THREE.Group();
  sofaGroup.name = 'Giant_Luxury_Boucle_Sofa';

  // Textura procedural de trama de linho bouclé para bumpMap sutil (bumpScale: 0.02)
  const createBoucleBumpTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 2) {
        for (let x = 0; x < 128; x += 2) {
          const v = 110 + ((x * 17 + y * 31) % 36);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 14);
    return tex;
  };
  const boucleBumpTex = createBoucleBumpTexture();

  const italianBoucleMat = new THREE.MeshStandardMaterial({
    color: 0xb7aca0, // Linho bouclé bege/taupe elegante
    roughness: 0.88,
    metalness: 0.01,
    bumpMap: boucleBumpTex,
    bumpScale: 0.02,
  });

  // Helper para criar THREE.Shape retangular com cantos curvos suaves
  const createRoundedShape = (w: number, h: number, r: number): THREE.Shape => {
    const s = new THREE.Shape();
    const hw = w / 2;
    const hh = h / 2;
    const cr = Math.min(r, hw * 0.45, hh * 0.45);
    s.moveTo(-hw + cr, -hh);
    s.lineTo(hw - cr, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    s.lineTo(hw, hh - cr);
    s.quadraticCurveTo(hw, hh, hw - cr, hh);
    s.lineTo(-hw + cr, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    s.lineTo(-hw, -hh + cr);
    s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    return s;
  };

  // Configuração de chanfro macio exigida: bevelEnabled: true, bevelSegments: 12, bevelSize: 0.09, bevelThickness: 0.09
  const softBevelOpts = {
    bevelEnabled: true,
    bevelSegments: 12,
    bevelSize: 0.09,
    bevelThickness: 0.09,
  };

  // 1. Pés baixos cilíndricos embutidos sob a base gigante de 3.80m x 1.15m
  const recessedFootMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
  for (const fx of [-1.72, -0.58, 0.58, 1.72]) {
    for (const fz of [-0.46, 0.46]) {
      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.044, 0.05, 16),
        recessedFootMat
      );
      foot.position.set(fx, 0.025, fz);
      sofaGroup.add(foot);
    }
  }

  // 2. Base robusta estofada arredondada (3.80m de largura total x 1.15m de profundidade com bevel 0.09)
  const baseShape = createRoundedShape(3.62, 0.97, 0.14);
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.07,
    ...softBevelOpts,
  });
  baseGeo.center();
  baseGeo.rotateX(Math.PI / 2);
  const sofaBaseMesh = new THREE.Mesh(baseGeo, italianBoucleMat);
  sofaBaseMesh.position.set(0, 0.155, 0.0);
  sofaGroup.add(sofaBaseMesh);

  // 3. Assento dividido em 3 almofadões largos e altos em linho bouclé (preenchendo os 3.80m)
  const seatShape = createRoundedShape(0.96, 0.90, 0.12);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.14,
    ...softBevelOpts,
  });
  seatGeo.center();
  seatGeo.rotateX(Math.PI / 2);

  for (const seatX of [-1.12, 0.0, 1.12]) {
    const seatCushion = new THREE.Mesh(seatGeo, italianBoucleMat);
    seatCushion.position.set(seatX, 0.40, 0.06);
    sofaGroup.add(seatCushion);
  }

  // 4. Estrutura traseira estofada (0.95m de altura de encosto) + 3 almofadões macios de encosto
  const backFrameShape = createRoundedShape(3.62, 0.74, 0.14);
  const backFrameGeo = new THREE.ExtrudeGeometry(backFrameShape, {
    depth: 0.11,
    ...softBevelOpts,
  });
  backFrameGeo.center();
  const sofaBackStructure = new THREE.Mesh(backFrameGeo, italianBoucleMat);
  sofaBackStructure.position.set(0, 0.56, -0.46);
  sofaGroup.add(sofaBackStructure);

  const backCushionShape = createRoundedShape(0.94, 0.52, 0.12);
  const backCushionGeo = new THREE.ExtrudeGeometry(backCushionShape, {
    depth: 0.11,
    ...softBevelOpts,
  });
  backCushionGeo.center();
  for (const bx of [-1.12, 0.0, 1.12]) {
    const backCushion = new THREE.Mesh(backCushionGeo, italianBoucleMat);
    backCushion.position.set(bx, 0.71, -0.25);
    backCushion.rotation.x = 0.09;
    sofaGroup.add(backCushion);
  }

  // 5. 2 Braços largos acolchoados nas extremidades (fechando 3.80m de largura total x 1.15m profundidade)
  const armShape = createRoundedShape(0.26, 0.97, 0.12);
  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.52,
    ...softBevelOpts,
  });
  armGeo.center();
  armGeo.rotateX(Math.PI / 2);

  const sofaArmL = new THREE.Mesh(armGeo, italianBoucleMat);
  sofaArmL.position.set(-1.71, 0.45, 0.0);
  const sofaArmR = new THREE.Mesh(armGeo, italianBoucleMat);
  sofaArmR.position.set(1.71, 0.45, 0.0);
  sofaGroup.add(sofaArmL, sofaArmR);

  // 6. 6 ALMOFADAS DECORATIVAS GRANDES (0.56m x 0.56m) em linho bouclé bege, caramelo e marrom café
  const createPlushPillowGeometry = (): THREE.BufferGeometry => {
    const size = 0.56;
    const thickness = 0.20;
    const geo = new THREE.BoxGeometry(size, size, thickness, 24, 24, 10);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const half = size / 2;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      const nx = vx / half;
      const ny = vy / half;

      const cornerFactor = Math.max(0, Math.abs(nx) * Math.abs(ny) - 0.35);
      const scaleXY = 1.0 - cornerFactor * 0.22;
      const rx = vx * scaleXY;
      const ry = vy * scaleXY;

      const domeX = Math.cos(nx * Math.PI * 0.46);
      const domeY = Math.cos(ny * Math.PI * 0.46);
      const dome = Math.max(0.08, domeX * domeY);
      const rz = vz * (0.35 + 0.95 * dome);

      pos.setXYZ(i, rx, ry, rz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };

  const plushPillowGeo = createPlushPillowGeometry();

  const rawLinenMat = new THREE.MeshStandardMaterial({
    color: 0xd8cfc2,
    roughness: 0.86,
    metalness: 0.01,
    bumpMap: boucleBumpTex,
    bumpScale: 0.015,
  });
  const caramelSuedeMat = new THREE.MeshStandardMaterial({
    color: 0x9c8874,
    roughness: 0.88,
    metalness: 0.01,
    bumpMap: boucleBumpTex,
    bumpScale: 0.015,
  });
  const coffeeBrownMat = new THREE.MeshStandardMaterial({
    color: 0x5c493a,
    roughness: 0.86,
    metalness: 0.01,
    bumpMap: boucleBumpTex,
    bumpScale: 0.015,
  });

  const pillowPlacements = [
    { x: -1.42, y: 0.70, z: -0.02, rotX: -0.22, rotY: 0.28, rotZ: -0.08, mat: coffeeBrownMat },
    { x: -1.04, y: 0.69, z: 0.06, rotX: -0.26, rotY: 0.14, rotZ: -0.04, mat: rawLinenMat },
    { x: -0.22, y: 0.69, z: 0.04, rotX: -0.24, rotY: 0.08, rotZ: -0.02, mat: caramelSuedeMat },
    { x: 0.24, y: 0.69, z: 0.05, rotX: -0.25, rotY: -0.08, rotZ: 0.03, mat: rawLinenMat },
    { x: 1.02, y: 0.69, z: 0.05, rotX: -0.25, rotY: -0.14, rotZ: 0.05, mat: caramelSuedeMat },
    { x: 1.40, y: 0.70, z: -0.02, rotX: -0.22, rotY: -0.28, rotZ: 0.08, mat: coffeeBrownMat },
  ];

  for (const p of pillowPlacements) {
    const throwPillow = new THREE.Mesh(plushPillowGeo, p.mat);
    throwPillow.position.set(p.x, p.y, p.z);
    throwPillow.rotation.set(p.rotX, p.rotY, p.rotZ);
    throwPillow.castShadow = true;
    throwPillow.receiveShadow = true;
    sofaGroup.add(throwPillow);
  }

  // Sofá de 3.80m x 1.15m x 0.95m em escala real (1.0) posicionado ao centro da sala ampla
  // com amplo espaço livre ao redor em todos os lados
  sofaGroup.scale.set(1.0, 1.0, 1.0);
  sofaGroup.position.set(-0.45, 0, -2.85);
  sofaGroup.rotation.y = 0;
  livingMoveis.add(sofaGroup);

  const designerSideboardGroup = new THREE.Group();
  designerSideboardGroup.visible = false;
  livingMoveis.add(designerSideboardGroup);

  rootGroup.add(livingGroup);

  // ===========================================================================
  // ENVIRONMENT 2: COZINHA GOURMET DE ALTO LUXO (12.4m x 10.2m x 4.0m)
  // - Removido imediatamente o objeto dourado curvo que flutuava sobre a ilha central.
  // - Pia de Alto Padrão na Ilha Central: Cavidade 3D real esculpida de uma cuba dupla
  //   em inox/quartzo escuro embutida na bancada, com torneira gourmet monocomando
  //   preta/dourada devidamente fixada na base da pedra (sem flutuar!).
  // - Fogão/Cooktop de Indução de Luxo (vidro cerâmico preto com marcações das bocas e
  //   painel touch iluminado) embutido na bancada, acompanhado de coifa de ilha moderna
  //   suspensa no teto logo acima dele, além de forno e micro-ondas detalhados embutidos
  //   nos armários de trás.
  // ===========================================================================
  const kitchenW = 12.4;
  const kitchenH = 4.0;
  const kitchenD = 10.2;
  const kitchenGroup = new THREE.Group();
  kitchenGroup.visible = false;
  const kitchenMoveis = new THREE.Group();
  kitchenGroup.add(kitchenMoveis);

  const kitchenFloors = createFloorPair(kitchenW, kitchenD, tableMarbleTex);
  const kitchenAfterMat = kitchenFloors.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
  kitchenAfterMat.roughness = 0.048;
  kitchenAfterMat.metalness = 0.0;
  kitchenAfterMat.clearcoat = 1.0;
  kitchenAfterMat.clearcoatRoughness = 0.03;
  kitchenAfterMat.reflectivity = 1.0;
  kitchenAfterMat.ior = 1.52;
  kitchenAfterMat.envMapIntensity = 2.35;
  kitchenGroup.add(kitchenFloors.floorBeforeMesh, kitchenFloors.floorAfterMesh);

  const kitchenBackWall = new THREE.Mesh(
    new THREE.PlaneGeometry(kitchenW, kitchenH),
    new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.42, clearcoat: 0.25 })
  );
  kitchenBackWall.position.set(0, kitchenH / 2, -kitchenD / 2);
  kitchenBackWall.castShadow = true;
  kitchenBackWall.receiveShadow = true;

  const kitchenWindowSpec = CLOSED_ROOM_ARCHITECTURE_SPECS.kitchen.window;
  const kitchenSideWall = new THREE.Mesh(
    createWallWithWindowOpeningGeometry(
      kitchenD,
      kitchenH,
      kitchenWindowSpec.alongCoord,
      kitchenWindowSpec.centerY,
      kitchenWindowSpec.width,
      kitchenWindowSpec.height
    ),
    new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.72 })
  );
  kitchenSideWall.rotation.y = -Math.PI / 2;
  kitchenSideWall.position.set(kitchenW / 2, kitchenH / 2, 0);
  kitchenSideWall.castShadow = true;
  kitchenSideWall.receiveShadow = true;

  const kitchenCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(kitchenW + 0.4, 0.18, kitchenD + 0.4),
    ceilingMat
  );
  kitchenCeiling.position.set(0, kitchenH + 0.09, 0);
  kitchenCeiling.castShadow = true;
  kitchenCeiling.receiveShadow = true;
  kitchenGroup.add(kitchenBackWall, kitchenSideWall, kitchenCeiling);
  const kitchenArchGroup = populateClosedRoomArchitecture(kitchenGroup, 'kitchen');
  archControllersByEnv.kitchen = kitchenArchGroup.userData.archController as ClosedRoomArchitectureController;

  // Luminárias Lineares Embutidas no Teto da Cozinha (4200K-4500K) que criam reflexos especulares nítidos no piso
  const kitchenCeilingLightsGroup = new THREE.Group();
  const kitchenLinearLedMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const kitchenLinearBezelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.65,
  });
  for (const lz of [-2.4, 0.0, 2.35]) {
    const linearBezel = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.032, 0.18),
      kitchenLinearBezelMat
    );
    linearBezel.position.set(-0.3, kitchenH - 0.015, lz);
    const linearDiffuser = new THREE.Mesh(
      new THREE.BoxGeometry(8.26, 0.024, 0.12),
      kitchenLinearLedMat
    );
    linearDiffuser.position.set(-0.3, kitchenH - 0.022, lz);
    kitchenCeilingLightsGroup.add(linearBezel, linearDiffuser);
  }
  kitchenGroup.add(kitchenCeilingLightsGroup);

  // Contraste claro de materiais na Cozinha: Armários em acabamento fosco acetinado (matte lacquer)
  // vs. Bancadas e metais com brilho semibrilho/polido de alto padrão
  const darkLacquerCabinetMat = new THREE.MeshPhysicalMaterial({
    color: 0x141c2b,
    roughness: 0.68,
    metalness: 0.05,
    clearcoat: 0.06,
    clearcoatRoughness: 0.45,
  });
  const premiumEpoxySlabMat = new THREE.MeshPhysicalMaterial({
    map: tableMarbleTex,
    color: 0xffffff,
    roughness: 0.012,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.006,
    reflectivity: 1.0,
    envMapIntensity: 2.4,
  });

  // Bancada Principal Estendida (7.8m) com Friso Metálico em Bronze
  const backBaseCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.88, 0.72),
    darkLacquerCabinetMat
  );
  backBaseCabinet.position.set(-0.9, 0.44, -kitchenD / 2 + 0.38);

  const backBronzeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.84, 0.03, 0.74),
    bronzeMetalMat
  );
  backBronzeTrim.position.set(-0.9, 0.86, -kitchenD / 2 + 0.38);

  const backCounterSlab = new THREE.Mesh(
    new THREE.BoxGeometry(7.9, 0.06, 0.76),
    premiumEpoxySlabMat
  );
  backCounterSlab.position.set(-0.9, 0.91, -kitchenD / 2 + 0.39);

  const kitchenBacksplash = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.78, 0.03),
    premiumEpoxySlabMat
  );
  kitchenBacksplash.position.set(-0.9, 1.32, -kitchenD / 2 + 0.04);

  const upperCabinets = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.05, 0.44),
    darkLacquerCabinetMat
  );
  upperCabinets.position.set(-0.9, 2.55, -kitchenD / 2 + 0.24);
  const upperBrassStrip = new THREE.Mesh(
    new THREE.BoxGeometry(7.82, 0.025, 0.46),
    brushedBrassMat
  );
  upperBrassStrip.position.set(-0.9, 2.02, -kitchenD / 2 + 0.24);

  // Fita de LED indireta sob os armários superiores e sob a bancada criando pontos de brilho especular no piso
  const underCabinetLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(7.68, 0.018, 0.045),
    new THREE.MeshBasicMaterial({ color: 0xfff5db })
  );
  underCabinetLedStrip.position.set(-0.9, 2.002, -kitchenD / 2 + 0.42);
  const underCounterToeKickLed = new THREE.Mesh(
    new THREE.BoxGeometry(7.65, 0.022, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xfff4d4 })
  );
  underCounterToeKickLed.position.set(-0.9, 0.04, -kitchenD / 2 + 0.72);
  kitchenMoveis.add(underCabinetLedStrip, underCounterToeKickLed);

  // TORRE QUENTE COM FORNO ELÉTRICO E MICRO-ONDAS EMBUTIDOS DETALHADOS + REFRIGERADOR FRENCH-DOOR
  const applianceTowerGroup = new THREE.Group();
  const towerCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 2.95, 0.78),
    darkLacquerCabinetMat
  );
  towerCabinet.position.set(0, 1.475, 0);

  // Refrigerador French-Door Inox Escovado com Dispenser de Água/Gelo e Puxadores Longos
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 2.42, 0.80),
    matteStainlessMat
  );
  fridgeBody.position.set(0.56, 1.22, 0.02);
  const fridgeDoorGap = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 2.38, 0.82),
    matteBlackMat
  );
  fridgeDoorGap.position.set(0.56, 1.22, 0.02);
  const fridgeHandleL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 1.15, 16),
    brushedBrassMat
  );
  fridgeHandleL.position.set(0.49, 1.38, 0.44);
  const fridgeHandleR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 1.15, 16),
    brushedBrassMat
  );
  fridgeHandleR.position.set(0.63, 1.38, 0.44);

  // FORNO ELÉTRICO GOURMET EMBUTIDO (com janela de vidro fumê, interior iluminado, grelha e painel digital)
  const ovenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.68, 0.80),
    matteStainlessMat
  );
  ovenFrame.position.set(-0.62, 1.02, 0.02);
  const ovenGlassWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.42, 0.02),
    new THREE.MeshPhysicalMaterial({
      color: 0x090d16,
      roughness: 0.02,
      metalness: 0.25,
      clearcoat: 1.0,
    })
  );
  ovenGlassWindow.position.set(-0.62, 0.98, 0.425);
  const ovenWarmInteriorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.30, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  ovenWarmInteriorGlow.position.set(-0.62, 0.98, 0.418);
  const ovenHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.026, 0.045),
    brushedBrassMat
  );
  ovenHandle.position.set(-0.62, 1.22, 0.45);
  const ovenDigitalDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.015),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  ovenDigitalDisplay.position.set(-0.62, 1.29, 0.425);

  // MICRO-ONDAS GOURMET EMBUTIDO (logo acima do forno nos armários de trás)
  const microwaveFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.48, 0.80),
    matteStainlessMat
  );
  microwaveFrame.position.set(-0.62, 1.68, 0.02);
  const microwaveGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.32, 0.02),
    new THREE.MeshPhysicalMaterial({
      color: 0x090d16,
      roughness: 0.02,
      metalness: 0.25,
      clearcoat: 1.0,
    })
  );
  microwaveGlass.position.set(-0.70, 1.66, 0.425);
  const microwaveTouchPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.32, 0.02),
    matteBlackMat
  );
  microwaveTouchPanel.position.set(-0.28, 1.66, 0.425);
  const microwaveLedClock = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.038, 0.022),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  microwaveLedClock.position.set(-0.28, 1.76, 0.427);
  const microwaveHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.024, 0.042),
    brushedBrassMat
  );
  microwaveHandle.position.set(-0.62, 1.85, 0.45);

  applianceTowerGroup.add(
    towerCabinet,
    fridgeBody,
    fridgeDoorGap,
    fridgeHandleL,
    fridgeHandleR,
    ovenFrame,
    ovenGlassWindow,
    ovenWarmInteriorGlow,
    ovenHandle,
    ovenDigitalDisplay,
    microwaveFrame,
    microwaveGlass,
    microwaveTouchPanel,
    microwaveLedClock,
    microwaveHandle
  );
  applianceTowerGroup.position.set(4.15, 0, -kitchenD / 2 + 0.42);

  // ===========================================================================
  // ILHA CENTRAL GOURMET COM CUBA DUPLA ESCULPIDA EM 3D, TORNEIRA FIXA NA PEDRA,
  // COOKTOP DE INDUÇÃO DETALHADO E COIFA DE ILHA SUSPENSA NO TETO
  // ===========================================================================
  const islandGroup = new THREE.Group();

  // Gabinete base recuado sob a cuba dupla para que a cavidade 3D da pia (y = 0.71..0.97) fique 100% OCA!
  const islandLowerCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(3.75, 0.70, 1.38),
    darkLacquerCabinetMat
  );
  islandLowerCabinet.position.set(0, 0.35, 0);

  const islandUpperLeftCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(2.10, 0.20, 1.38),
    darkLacquerCabinetMat
  );
  islandUpperLeftCabinet.position.set(-0.825, 0.80, 0);

  const islandUpperRightCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.20, 1.38),
    darkLacquerCabinetMat
  );
  islandUpperRightCabinet.position.set(1.615, 0.80, 0);

  islandGroup.add(islandLowerCabinet, islandUpperLeftCabinet, islandUpperRightCabinet);

  // Bancada Superior de Pedra/Resina Epóxi construída ao redor da abertura da Cuba Dupla (x = 0.36..1.34, z = -0.24..0.24)
  // 1. Placa esquerda da bancada (x = -1.96 até +0.36, largura = 2.32m)
  const slabLeftSection = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.07, 1.52),
    premiumEpoxySlabMat
  );
  slabLeftSection.position.set(-0.80, 0.935, 0);

  // 2. Placa direita da bancada (x = +1.34 até +1.96, largura = 0.62m)
  const slabRightSection = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.07, 1.52),
    premiumEpoxySlabMat
  );
  slabRightSection.position.set(1.65, 0.935, 0);

  // 3. Faixa traseira da bancada atrás da pia (z = -0.76 até -0.24, profundidade = 0.52m — onde a torneira é fixada!)
  const slabBackBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.07, 0.52),
    premiumEpoxySlabMat
  );
  slabBackBridge.position.set(0.85, 0.935, -0.50);

  // 4. Faixa frontal da bancada na frente da pia (z = +0.24 até +0.76, profundidade = 0.52m)
  const slabFrontBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.07, 0.52),
    premiumEpoxySlabMat
  );
  slabFrontBridge.position.set(0.85, 0.935, 0.50);

  // Abas Laterais em Cascata (Waterfall Edge)
  const islandWaterfallL = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.97, 1.52),
    premiumEpoxySlabMat
  );
  islandWaterfallL.position.set(-1.925, 0.485, 0);
  const islandWaterfallR = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.97, 1.52),
    premiumEpoxySlabMat
  );
  islandWaterfallR.position.set(1.925, 0.485, 0);

  islandGroup.add(
    slabLeftSection,
    slabRightSection,
    slabBackBridge,
    slabFrontBridge,
    islandWaterfallL,
    islandWaterfallR
  );

  // ===========================================================================
  // PIA DE ALTO PADRÃO: CAVIDADE 3D DE CUBA DUPLA EM INOX / QUARTZO ESCURO EMBUTIDA
  // + TORNEIRA GOURMET MONOCOMANDO PRETA/DOURADA FIXADA NA BASE DA PEDRA (SEM FLUTUAR!)
  // ===========================================================================
  const darkQuartzSinkMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e242d,
    roughness: 0.18,
    metalness: 0.72,
    clearcoat: 0.65,
    clearcoatRoughness: 0.15,
  });

  const sinkCavityGroup = new THREE.Group();
  // Fundo profundo da cuba dupla a y = 0.72m (25cm de profundidade real abaixo do topo y = 0.97m!)
  const sinkBottomPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.025, 0.52),
    darkQuartzSinkMat
  );
  sinkBottomPlate.position.set(0.85, 0.72, 0);

  // Paredes internas traseira, frontal, esquerda, direita e divisória central da cuba dupla
  const sinkWallBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.00, 0.25, 0.024),
    darkQuartzSinkMat
  );
  sinkWallBack.position.set(0.85, 0.845, -0.24);

  const sinkWallFront = new THREE.Mesh(
    new THREE.BoxGeometry(1.00, 0.25, 0.024),
    darkQuartzSinkMat
  );
  sinkWallFront.position.set(0.85, 0.845, 0.24);

  const sinkWallLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.25, 0.50),
    darkQuartzSinkMat
  );
  sinkWallLeft.position.set(0.36, 0.845, 0);

  const sinkWallRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.25, 0.50),
    darkQuartzSinkMat
  );
  sinkWallRight.position.set(1.34, 0.845, 0);

  // Divisória central entre as duas cubas
  const sinkCenterDivider = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.22, 0.48),
    darkQuartzSinkMat
  );
  sinkCenterDivider.position.set(0.85, 0.83, 0);

  // Ralos cromados (valvulas basket) no fundo de cada uma das 2 cubas + moldura superior inox
  for (const bowlX of [0.605, 1.095]) {
    const drainOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.012, 24),
      chromeMat
    );
    drainOuter.position.set(bowlX, 0.735, -0.04);
    const drainInnerHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.015, 20),
      matteBlackMat
    );
    drainInnerHole.position.set(bowlX, 0.736, -0.04);
    sinkCavityGroup.add(drainOuter, drainInnerHole);
  }

  // Borda perimetral em inox escovado assentada na pedra (sem tampar o centro oco!)
  const rimBack = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.008, 0.03), matteStainlessMat);
  rimBack.position.set(0.85, 0.971, -0.245);
  const rimFront = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.008, 0.03), matteStainlessMat);
  rimFront.position.set(0.85, 0.971, 0.245);
  const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.52), matteStainlessMat);
  rimLeft.position.set(0.345, 0.971, 0);
  const rimRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.52), matteStainlessMat);
  rimRight.position.set(1.355, 0.971, 0);

  sinkCavityGroup.add(
    sinkBottomPlate,
    sinkWallBack,
    sinkWallFront,
    sinkWallLeft,
    sinkWallRight,
    sinkCenterDivider,
    rimBack,
    rimFront,
    rimLeft,
    rimRight
  );

  // TORNEIRA GOURMET MONOCOMANDO PRETA E DOURADA DEVIDAMENTE FIXADA NA BASE DA PEDRA (y = 0.97m)
  const gourmetFaucetGroup = new THREE.Group();
  // 1. Base de fixação (flange dourada) cravada diretamente sobre a pedra traseira da pia (y = 0.97m, z = -0.34m)
  const faucetStoneBaseFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.038, 0.024, 24),
    brushedBrassMat
  );
  faucetStoneBaseFlange.position.set(0, 0.012, 0);

  // 2. Corpo cilíndrico inferior monocomando em preto fosco subindo da base (y = 0.02..0.14m)
  const faucetLowerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.026, 0.13, 24),
    matteBlackMat
  );
  faucetLowerBody.position.set(0, 0.085, 0);

  // 3. Alavanca lateral monocomando dourada fixada no corpo inferior
  const mixerValvePin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.045, 16),
    brushedBrassMat
  );
  mixerValvePin.rotation.z = Math.PI / 2;
  mixerValvePin.position.set(0.032, 0.09, 0);
  const mixerLeverStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.007, 0.095, 14),
    brushedBrassMat
  );
  mixerLeverStick.position.set(0.052, 0.125, 0.015);
  mixerLeverStick.rotation.x = 0.25;

  // 4. Coluna vertical dourada + mola flexível preta subindo até o arco superior (y = 0.14..0.34m)
  const faucetVerticalRiser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.018, 0.22, 20),
    brushedBrassMat
  );
  faucetVerticalRiser.position.set(0, 0.25, 0);

  const springCoilTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.15, 20),
    matteBlackMat
  );
  springCoilTube.position.set(0, 0.26, 0);

  // 5. Arco superior (pescoço de ganso) conectado ao topo da coluna em y = 0.36m e curvando para frente (+Z) sobre a cuba
  const faucetTopArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.016, 16, 32, Math.PI),
    brushedBrassMat
  );
  faucetTopArch.rotation.y = Math.PI / 2;
  faucetTopArch.position.set(0, 0.36, 0.11);

  // 6. Haste de suporte horizontal dourada prendendo a ducha + ponteira retrátil preta/dourada apontando para a cuba
  const spoutSupportArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.016, 0.20),
    brushedBrassMat
  );
  spoutSupportArm.position.set(0, 0.24, 0.10);

  const pullDownSprayerHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.026, 0.11, 20),
    matteBlackMat
  );
  pullDownSprayerHead.position.set(0, 0.305, 0.22);

  const sprayerGoldNozzleTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.022, 0.018, 20),
    brushedBrassMat
  );
  sprayerGoldNozzleTip.position.set(0, 0.245, 0.22);

  gourmetFaucetGroup.add(
    faucetStoneBaseFlange,
    faucetLowerBody,
    mixerValvePin,
    mixerLeverStick,
    faucetVerticalRiser,
    springCoilTube,
    faucetTopArch,
    spoutSupportArm,
    pullDownSprayerHead,
    sprayerGoldNozzleTip
  );
  // Posicionada exatamente sobre o tampo traseiro da ilha (y = 0.97m), sem qualquer folga ou flutuação!
  gourmetFaucetGroup.position.set(0.85, 0.97, -0.34);

  // ===========================================================================
  // FOGÃO / COOKTOP DE INDUÇÃO DE LUXO (Vidro Cerâmico Preto com Marcações das Bocas
  // e Painel Touch Iluminado) + COIFA DE ILHA MODERNA SUSPENSA NO TETO LOGO ACIMA DELE
  // ===========================================================================
  const inductionCooktopGroup = new THREE.Group();
  const ceramicGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x05070b,
    roughness: 0.015,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    reflectivity: 1.0,
  });

  const cooktopBezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.014, 0.62),
    matteStainlessMat
  );
  cooktopBezel.position.set(0, 0.007, 0);

  const cooktopGlassPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.018, 0.58),
    ceramicGlassMat
  );
  cooktopGlassPlate.position.set(0, 0.009, 0);
  inductionCooktopGroup.add(cooktopBezel, cooktopGlassPlate);

  // 4 Bocas de Indução com anéis duplos serigrafados, cruz central e halo incandescente vermelho/âmbar
  const burnerSpecs = [
    { x: -0.28, z: -0.11, r: 0.105, active: true },
    { x: -0.28, z: 0.11, r: 0.085, active: false },
    { x: 0.28, z: -0.11, r: 0.095, active: false },
    { x: 0.28, z: 0.11, r: 0.115, active: true },
  ];
  const silkRingMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    side: THREE.DoubleSide,
  });
  const activeInductionGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff3b00,
    side: THREE.DoubleSide,
  });

  for (const b of burnerSpecs) {
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(b.r - 0.005, b.r, 32),
      b.active ? activeInductionGlowMat : silkRingMat
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.set(b.x, 0.019, b.z);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(b.r * 0.52, b.r * 0.56, 28),
      b.active ? activeInductionGlowMat : silkRingMat
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.set(b.x, 0.019, b.z);

    const crossH = new THREE.Mesh(
      new THREE.PlaneGeometry(b.r * 0.45, 0.004),
      silkRingMat
    );
    crossH.rotation.x = -Math.PI / 2;
    crossH.position.set(b.x, 0.019, b.z);

    inductionCooktopGroup.add(outerRing, innerRing, crossH);
  }

  // Zona Flex Central retangular + Painel Touch Iluminado Frontal
  const flexZoneOutline = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.085, 4),
    silkRingMat
  );
  flexZoneOutline.rotation.x = -Math.PI / 2;
  flexZoneOutline.rotation.z = Math.PI / 4;
  flexZoneOutline.scale.set(1.0, 1.8, 1.0);
  flexZoneOutline.position.set(0, 0.019, -0.02);
  inductionCooktopGroup.add(flexZoneOutline);

  // Painel Touch Iluminado (Sliders de potência em LED vermelho + dígitos iluminados)
  for (let t = -2; t <= 2; t++) {
    const touchSliderBar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.075, 0.012),
      new THREE.MeshBasicMaterial({ color: t % 2 === 0 ? 0xff3b00 : 0xe2e8f0 })
    );
    touchSliderBar.rotation.x = -Math.PI / 2;
    touchSliderBar.position.set(t * 0.12, 0.0195, 0.24);
    inductionCooktopGroup.add(touchSliderBar);
  }
  inductionCooktopGroup.position.set(-0.82, 0.97, -0.02);

  // COIFA DE ILHA MODERNA SUSPENSA NO TETO LOGO ACIMA DO COOKTOP DE INDUÇÃO (x = -0.82, z = -0.02)
  const islandRangeHoodGroup = new THREE.Group();
  // Base de fixação no teto (y = 4.0m)
  const hoodCeilingPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.04, 0.40),
    matteStainlessMat
  );
  hoodCeilingPlate.position.set(0, 3.98, 0);

  // Duto vertical telescópico em aço inox escovado e friso preto fosco (y = 2.26m até 3.98m)
  const hoodChimneyDuct = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 1.72, 0.32),
    matteStainlessMat
  );
  hoodChimneyDuct.position.set(0, 3.12, 0);

  const hoodChimneyAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.37, 1.72, 0.08),
    darkLacquerCabinetMat
  );
  hoodChimneyAccent.position.set(0, 3.12, 0);

  // Corpo principal horizontal da coifa de ilha (y = 2.16m..2.26m)
  const hoodCanopyBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.10, 0.68),
    matteStainlessMat
  );
  hoodCanopyBody.position.set(0, 2.21, 0);

  // Aba perimetral flutuante em vidro temperado fumê
  const hoodSmokedGlassVisor = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.022, 0.74),
    smokedGlassMat
  );
  hoodSmokedGlassVisor.position.set(0, 2.155, 0);

  // Filtros metálicos defletores inferiores + Fita de LED embutida iluminando o cooktop + Painel touch frontal
  const hoodBaffleFilters = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.015, 0.52),
    chromeMat
  );
  hoodBaffleFilters.position.set(0, 2.145, 0);

  const hoodLedStripFront = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.012, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
  );
  hoodLedStripFront.position.set(0, 2.144, 0.28);

  const hoodTouchControls = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.028, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  hoodTouchControls.position.set(0, 2.21, 0.345);

  const hoodSpotLight = new THREE.PointLight(0xfff4d6, 1.85, 6.0);
  hoodSpotLight.position.set(0, 2.05, 0);

  islandRangeHoodGroup.add(
    hoodCeilingPlate,
    hoodChimneyDuct,
    hoodChimneyAccent,
    hoodCanopyBody,
    hoodSmokedGlassVisor,
    hoodBaffleFilters,
    hoodLedStripFront,
    hoodTouchControls,
    hoodSpotLight
  );
  islandRangeHoodGroup.position.set(-0.82, 0, -0.02);

  // Luminárias Pendentes Decorativas sobre o lado direito da Ilha (acima da bancada/pia, sem colidir com a coifa!)
  const pendantsGroup = new THREE.Group();
  for (const px of [0.45, 1.25]) {
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 1.65, 8),
      bronzeMetalMat
    );
    cord.position.set(px, 3.15, 0);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 0.30, 24),
      bronzeMetalMat
    );
    shade.position.set(px, 2.28, 0);
    const bulbGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
    );
    bulbGlow.position.set(px, 2.14, 0);
    pendantsGroup.add(cord, shade, bulbGlow);
  }
  const islandPendantLight = new THREE.PointLight(0xffdca8, 2.1, 11.0);
  islandPendantLight.position.set(0.85, 2.12, 0);
  pendantsGroup.add(islandPendantLight);

  // 4 Banquetas de Alto Design em Bronze e Couro Nobre
  for (let b = -1.5; b <= 1.5; b += 1.0) {
    const stoolSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.19, 0.065, 24),
      walnutWoodMat
    );
    stoolSeat.position.set(b * 0.82, 0.69, 0.96);
    const stoolLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.68, 14),
      bronzeMetalMat
    );
    stoolLeg.position.set(b * 0.82, 0.34, 0.96);
    islandGroup.add(stoolSeat, stoolLeg);
  }

  islandGroup.add(
    sinkCavityGroup,
    gourmetFaucetGroup,
    inductionCooktopGroup,
    islandRangeHoodGroup,
    pendantsGroup
  );
  islandGroup.position.set(-0.2, 0, -0.35);

  kitchenMoveis.add(
    backBaseCabinet,
    backBronzeTrim,
    backCounterSlab,
    kitchenBacksplash,
    upperCabinets,
    upperBrassStrip,
    applianceTowerGroup,
    islandGroup
  );
  rootGroup.add(kitchenGroup);

  // ===========================================================================
  // ENVIRONMENT 3: BANHEIRO / BANHO MASTER SPA (12.2m x 10.2m x 3.9m - REESTRUTURAÇÃO COMPLETA DE SPA)
  // - Remoção completa do vaso sanitário da cena.
  // - Layout reorganizado em conceito de Sala de Banho / Spa de Suíte Master:
  //   1. Banheira de imersão freestanding (tipo ofurô/SPA moderno) posicionada em área
  //      de destaque isolada sobre deck zen, acompanhada de torneira de piso de alto padrão.
  //   2. Bancada de lavabo com cuba esculpida em mármore (ramp sink monolítica) e grande
  //      espelho arquitetônico iluminado por LED embutido.
  //   3. Box fechado em vidro temperado do chão ao teto com perfis pretos foscos e ducha
  //      de alta vazão embutida com acabamento cromado e preto fosco no interior.
  // ===========================================================================
  const bathW = 12.2;
  const bathH = 3.9;
  const bathD = 10.2;
  const bathGroup = new THREE.Group();
  bathGroup.visible = false;
  const bathMoveis = new THREE.Group();
  bathGroup.add(bathMoveis);

  const bathFloors = createFloorPair(bathW, bathD, ocean3DTex);
  const bathAfterMat = bathFloors.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
  bathAfterMat.roughness = 0.048;
  bathAfterMat.metalness = 0.0;
  bathAfterMat.clearcoat = 1.0;
  bathAfterMat.clearcoatRoughness = 0.03;
  bathAfterMat.reflectivity = 1.0;
  bathAfterMat.ior = 1.52;
  bathAfterMat.envMapIntensity = 2.35;
  bathGroup.add(bathFloors.floorBeforeMesh, bathFloors.floorAfterMesh);

  // Paredes Revestidas em Porcelanato/Mármore Travertino de Grande Formato com Rejuntes Sutis
  const createSpaWallTileGroutBump = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#404040';
      ctx.lineWidth = 3;
      for (let gx = 0; gx <= 256; gx += 64) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, 256);
        ctx.stroke();
      }
      for (let gy = 0; gy <= 256; gy += 64) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(256, gy);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 2);
    return tex;
  };
  const spaWallGroutBumpTex = createSpaWallTileGroutBump();

  const travertineWallMat = new THREE.MeshPhysicalMaterial({
    map: travertineMarbleTex,
    bumpMap: spaWallGroutBumpTex,
    bumpScale: 0.012,
    color: 0xf7f2e7,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.82,
    clearcoatRoughness: 0.08,
  });
  const bathBackWall = new THREE.Mesh(new THREE.PlaneGeometry(bathW, bathH), travertineWallMat);
  bathBackWall.position.set(0, bathH / 2, -bathD / 2);
  bathBackWall.castShadow = true;
  bathBackWall.receiveShadow = true;

  const bathWindowSpec = CLOSED_ROOM_ARCHITECTURE_SPECS.bathroom.window;
  const bathSideWall = new THREE.Mesh(
    createWallWithWindowOpeningGeometry(
      bathD,
      bathH,
      bathWindowSpec.alongCoord,
      bathWindowSpec.centerY,
      bathWindowSpec.width,
      bathWindowSpec.height
    ),
    travertineWallMat.clone()
  );
  bathSideWall.rotation.y = -Math.PI / 2;
  bathSideWall.position.set(bathW / 2, bathH / 2, 0);
  bathSideWall.castShadow = true;
  bathSideWall.receiveShadow = true;

  const bathCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(bathW + 0.4, 0.18, bathD + 0.4),
    ceilingMat
  );
  bathCeiling.position.set(0, bathH + 0.09, 0);
  bathCeiling.castShadow = true;
  bathCeiling.receiveShadow = true;

  // Painéis de Luz Principal Neutra (5000K) e Sanca Perimetral no Teto do Spa refletidos no piso
  const bathCeilingLightPanels = new THREE.Group();
  const spaNeutral5000kMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
  const spaWarmCoveMat = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
  for (const px of [-2.4, 1.4]) {
    const skyPanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.025, 1.6),
      spaNeutral5000kMat
    );
    skyPanel.position.set(px, bathH - 0.015, -0.4);
    bathCeilingLightPanels.add(skyPanel);
  }
  const bathPerimeterWarmLed = new THREE.Mesh(
    new THREE.BoxGeometry(bathW - 0.8, 0.02, 0.06),
    spaWarmCoveMat
  );
  bathPerimeterWarmLed.position.set(0, bathH - 0.02, -bathD / 2 + 0.22);
  bathCeilingLightPanels.add(bathPerimeterWarmLed);

  bathGroup.add(bathBackWall, bathSideWall, bathCeiling, bathCeilingLightPanels);
  const bathArchGroup = populateClosedRoomArchitecture(bathGroup, 'bathroom');
  archControllersByEnv.bathroom = bathArchGroup.userData.archController as ClosedRoomArchitectureController;

  // 1. ÁREA DE LAVABO DE ALTO PADRÃO: Bancada Suspensa com CUBA ESCULPIDA EM MÁRMORE (Monolithic Sculpted Marble Sink)
  // e Espelho Panorâmico Iluminado por LED Embutido
  const vanityGroup = new THREE.Group();
  const sculptedMarbleMat = new THREE.MeshPhysicalMaterial({
    map: tableMarbleTex,
    roughness: 0.025,
    metalness: 0.14,
    clearcoat: 1.0,
  });
  const darkVeinMarbleMat = new THREE.MeshPhysicalMaterial({
    map: darkMirrorEpoxyTex,
    color: 0x161b26,
    roughness: 0.04,
    metalness: 0.18,
    clearcoat: 1.0,
  });
  const brushedGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.85,
  });
  const luxuryGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    transmission: 0.88,
    transparent: true,
    opacity: 0.65,
    roughness: 0.05,
    ior: 1.5,
  });
  const flutedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.05,
    transmission: 0.78,
    transparent: true,
    opacity: 0.55,
    ior: 1.52,
  });
  const whiteCeramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });
  const plushTowelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
  });

  // Gabinete inferior suspenso em nogueira ripada com fita de LED indireta inferior
  const vanityCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.42, 0.64),
    walnutWoodMat
  );
  vanityCabinet.position.set(0, 0.56, 0);

  const vanityUnderGlow = new THREE.Mesh(
    new THREE.BoxGeometry(3.28, 0.024, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  vanityUnderGlow.position.set(0, 0.34, 0.28);
  vanityGroup.add(vanityCabinet, vanityUnderGlow);

  // Bancada Monolítica em Mármore Calacatta com Cuba Esculpida Dupla Oca (borda frontal, traseira, laterais, divisor e rampa inclinada)
  const counterFrontApron = new THREE.Mesh(
    new THREE.BoxGeometry(3.52, 0.18, 0.11),
    sculptedMarbleMat
  );
  counterFrontApron.position.set(0, 0.86, 0.285);

  const counterBackDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.52, 0.18, 0.18),
    sculptedMarbleMat
  );
  counterBackDeck.position.set(0, 0.86, -0.25);

  const counterLeftDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.42),
    sculptedMarbleMat
  );
  counterLeftDeck.position.set(-1.53, 0.86, 0.02);

  const counterRightDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.42),
    sculptedMarbleMat
  );
  counterRightDeck.position.set(1.53, 0.86, 0.02);

  const counterCenterBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.18, 0.42),
    sculptedMarbleMat
  );
  counterCenterBridge.position.set(0, 0.86, 0.02);

  vanityGroup.add(
    counterFrontApron,
    counterBackDeck,
    counterLeftDeck,
    counterRightDeck,
    counterCenterBridge
  );

  // Duas Cubas Esculpidas em Mármore com Rampa de Escoamento Oculta e Metais Cromados/Preto Fosco
  for (const side of [-0.76, 0.76]) {
    const sculptedRampBottom = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.035, 0.4),
      sculptedMarbleMat
    );
    sculptedRampBottom.rotation.x = -0.14; // Rampa esculpida inclinada para o ralo linear oculto
    sculptedRampBottom.position.set(side, 0.82, 0.03);

    const hiddenLinearSlotDrain = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.02, 0.045),
      darkVeinMarbleMat
    );
    hiddenLinearSlotDrain.position.set(side, 0.79, -0.14);

    // Bica de parede e misturador monocomando em acabamento cromado e preto fosco
    const wallSpoutBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.04, 20),
      matteBlackMat
    );
    wallSpoutBase.rotation.x = Math.PI / 2;
    wallSpoutBase.position.set(side, 1.12, -0.32);

    const wallSpoutPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.24, 18),
      chromeMat
    );
    wallSpoutPipe.rotation.x = Math.PI / 2;
    wallSpoutPipe.position.set(side, 1.12, -0.21);

    const mixerHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.09, 18),
      matteBlackMat
    );
    mixerHandle.rotation.x = Math.PI / 2;
    mixerHandle.position.set(side + 0.14, 1.12, -0.29);

    vanityGroup.add(
      sculptedRampBottom,
      hiddenLinearSlotDrain,
      wallSpoutBase,
      wallSpoutPipe,
      mixerHandle
    );
  }

  // Grande Espelho Arquitetônico Iluminado por LED Embutido Perimetral (Backlit Recessed LED Mirror)
  const mirrorLedHalo = new THREE.Mesh(
    new THREE.BoxGeometry(3.26, 1.38, 0.025),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
  );
  mirrorLedHalo.position.set(0, 1.92, -0.32);

  const mirrorBezelFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.16, 1.28, 0.032),
    matteBlackMat
  );
  mirrorBezelFrame.position.set(0, 1.92, -0.305);

  const mirrorReflectiveGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 1.22, 0.036),
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.015,
      clearcoat: 1.0,
    })
  );
  mirrorReflectiveGlass.position.set(0, 1.92, -0.298);

  const mirrorInsetLedStrip = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.505, 48),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb, side: THREE.DoubleSide })
  );
  mirrorInsetLedStrip.scale.set(2.85, 1.05, 1.0);
  mirrorInsetLedStrip.position.set(0, 1.92, -0.278);

  // FRASCO DIFUSOR DE VARETAS AROMÁTICAS SOBRE A BANCADA DE MÁRMORE
  const diffuserJar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.046, 0.12, 18),
    luxuryGlassMat
  );
  diffuserJar.position.set(1.42, 0.98, 0.10);

  const diffuserGoldCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.025, 18),
    brushedGoldMat
  );
  diffuserGoldCollar.position.set(1.42, 1.05, 0.10);
  vanityGroup.add(diffuserJar, diffuserGoldCollar);

  // Varetas de rattan espalhadas em leque
  for (let s = 0; s < 6; s++) {
    const angle = (s / 6) * Math.PI * 2;
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.003, 0.003, 0.28, 8),
      walnutWoodMat
    );
    stick.position.set(1.42 + Math.cos(angle) * 0.015, 1.15, 0.10 + Math.sin(angle) * 0.015);
    stick.rotation.z = Math.cos(angle) * 0.16;
    stick.rotation.x = Math.sin(angle) * 0.16;
    vanityGroup.add(stick);
  }

  // DUAS LUMINÁRIAS PENDENTES TUBULARES DE DESIGN EM CRISTAL E DOURADO DESCENDO DO TETO NAS LATERAIS DO ESPELHO
  for (const pendX of [-1.75, 1.75]) {
    const pendantCable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, bathH - 2.50, 8),
      matteBlackMat
    );
    pendantCable.position.set(pendX, 2.50 + (bathH - 2.50) / 2, 0.08);

    const goldPendantCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.08, 18),
      brushedGoldMat
    );
    goldPendantCap.position.set(pendX, 2.46, 0.08);

    const crystalFlutedTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.38, 20),
      luxuryGlassMat
    );
    crystalFlutedTube.position.set(pendX, 2.23, 0.08);

    const pendantLedCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.34, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff7ed })
    );
    pendantLedCore.position.set(pendX, 2.23, 0.08);

    const goldPendantTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.015, 0.05, 18),
      brushedGoldMat
    );
    goldPendantTip.position.set(pendX, 2.015, 0.08);

    const pendantLight = new THREE.PointLight(0xffedd5, 1.25, 3.5, 1.4);
    pendantLight.position.set(pendX, 2.15, 0.15);

    vanityGroup.add(
      pendantCable,
      goldPendantCap,
      crystalFlutedTube,
      pendantLedCore,
      goldPendantTip,
      pendantLight
    );
  }

  vanityGroup.add(mirrorLedHalo, mirrorBezelFrame, mirrorReflectiveGlass, mirrorInsetLedStrip);
  vanityGroup.position.set(-0.25, 0, -bathD / 2 + 0.36);
  bathMoveis.add(vanityGroup);

  // TOALHEIRO TÉRMICO ELÉTRICO DE ALTO PADRÃO NA PAREDE LATERAL COM TOALHAS FELPUDAS BRANCAS AQUECIDAS
  const towelWarmerGroup = new THREE.Group();
  for (const verticalBarX of [-0.28, 0.28]) {
    const vBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1.45, 16),
      brushedGoldMat
    );
    vBar.position.set(0, 0, verticalBarX);
    towelWarmerGroup.add(vBar);

    // Suportes de fixação na parede
    for (const mountY of [-0.60, 0.60]) {
      const wallMount = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.07, 12),
        brushedGoldMat
      );
      wallMount.rotation.z = Math.PI / 2;
      wallMount.position.set(-0.035, mountY, verticalBarX);
      towelWarmerGroup.add(wallMount);
    }
  }

  // 6 travessas horizontais térmicas aquecidas
  for (let r = 0; r < 6; r++) {
    const rungY = -0.55 + r * 0.22;
    const rung = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.56, 16),
      brushedGoldMat
    );
    rung.rotation.x = Math.PI / 2;
    rung.position.set(0, rungY, 0);
    towelWarmerGroup.add(rung);
  }

  // Toalhas brancas felpudas dobradas sobre as travessas do toalheiro
  for (const towelConfig of [
    { y: -0.33, z: -0.12, w: 0.24, h: 0.38 },
    { y: 0.11, z: 0.08, w: 0.26, h: 0.42 },
  ]) {
    const towelFold = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, towelConfig.h, towelConfig.w),
      plushTowelMat
    );
    towelFold.position.set(0.015, towelConfig.y, towelConfig.z);
    towelWarmerGroup.add(towelFold);
  }

  towelWarmerGroup.position.set(bathW / 2 - 0.045, 1.55, -1.35);
  bathMoveis.add(towelWarmerGroup);

  // 2. BANHEIRA DE IMERSÃO ISOLADA EM ZONA ZEN DE DESTAQUE (Freestanding Spa Soaking Tub + Torneira de Piso de Alto Padrão)
  const bathtubGroup = new THREE.Group();
  const darkMarbleTubMat = new THREE.MeshPhysicalMaterial({
    map: darkMirrorEpoxyTex,
    color: 0x161b26,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.018,
    side: THREE.DoubleSide,
  });

  // Plataforma Zen em Deck de Madeira Hinoki e Bordadura em Pedra Escura sob a Banheira Isolada
  const spaPlatformBorder = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.055, 1.85),
    darkVeinMarbleMat
  );
  spaPlatformBorder.position.set(0, 0.0275, 0);
  const spaPlatformDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 0.065, 1.68),
    new THREE.MeshPhysicalMaterial({
      map: generateDeckTexture(),
      roughness: 0.28,
      clearcoat: 0.65,
    })
  );
  spaPlatformDeck.position.set(0, 0.0325, 0);
  const spaPlatformLed = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.02, 1.78),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  spaPlatformLed.position.set(0, 0.012, 0);
  bathtubGroup.add(spaPlatformBorder, spaPlatformDeck, spaPlatformLed);

  // Perfil 3D oco e profundo via LatheGeometry
  const tubLathePoints = [
    new THREE.Vector2(0.0, 0.065),
    new THREE.Vector2(0.5, 0.065),
    new THREE.Vector2(0.58, 0.18),
    new THREE.Vector2(0.66, 0.76),
    new THREE.Vector2(0.59, 0.78),
    new THREE.Vector2(0.53, 0.75),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.0, 0.16),
  ];
  const tubDeepCarvedMesh = new THREE.Mesh(
    new THREE.LatheGeometry(tubLathePoints, 52),
    darkMarbleTubMat
  );
  tubDeepCarvedMesh.scale.set(1.74, 1.0, 1.08);

  const tubInnerSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.37, 0.05, 36),
    darkMarbleTubMat
  );
  tubInnerSeat.scale.set(1.56, 1.0, 0.94);
  tubInnerSeat.position.set(0, 0.17, 0);

  // Água com efeito volumétrico multicamadas
  const tubWaterDeepVolume = new THREE.Mesh(
    new THREE.CylinderGeometry(0.51, 0.45, 0.44, 42),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.05,
      metalness: 0.05,
      transparent: true,
      opacity: 0.58,
      transmission: 0.8,
      ior: 1.333,
      clearcoat: 0.92,
      depthWrite: false,
    })
  );
  tubWaterDeepVolume.scale.set(1.7, 1.0, 1.04);
  tubWaterDeepVolume.position.set(0, 0.4, 0);

  const tubWaterSurface = new THREE.Mesh(
    new THREE.CylinderGeometry(0.525, 0.515, 0.025, 46),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.012,
      metalness: 0.08,
      transparent: true,
      opacity: 0.8,
      transmission: 0.88,
      ior: 1.333,
      clearcoat: 1.0,
      normalMap: resinNormal,
      normalScale: new THREE.Vector2(0.045, 0.045),
      depthWrite: false,
    })
  );
  tubWaterSurface.scale.set(1.71, 1.0, 1.05);
  tubWaterSurface.position.set(0, 0.625, 0);

  // TORNEIRA DE PISO DE ALTO PADRÃO (Freestanding Floor-Mounted Spa Faucet Column + Ducha Manual)
  const floorFillerBaseFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.095, 0.03, 24),
    chromeMat
  );
  floorFillerBaseFlange.position.set(-0.88, 0.08, -0.58);
  const floorFillerStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, 0.98, 24),
    matteBlackMat
  );
  floorFillerStand.position.set(-0.88, 0.56, -0.58);
  const floorFillerChromeCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.14, 24),
    chromeMat
  );
  floorFillerChromeCollar.position.set(-0.88, 0.96, -0.58);
  const floorFillerSpout = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.028, 0.068),
    chromeMat
  );
  floorFillerSpout.position.set(-0.76, 1.02, -0.52);
  floorFillerSpout.rotation.y = -0.35;
  const handShowerWand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.22, 16),
    chromeMat
  );
  handShowerWand.position.set(-0.95, 0.78, -0.58);
  const spoutWaterfallStream = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.38, 0.014),
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.68,
      transmission: 0.86,
      roughness: 0.02,
      depthWrite: false,
    })
  );
  spoutWaterfallStream.position.set(-0.65, 0.82, -0.47);

  // BANDEJA CADDY DE MADEIRA NOBRE (TECA/NOGUEIRA) APOIADA TRANSVERSALMENTE SOBRE A BORDA DA BANHEIRA
  const caddyTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.026, 1.28),
    walnutWoodMat
  );
  caddyTray.position.set(0, 0.77, 0);

  // Duas velas aromáticas acesas com chama de luz suave dourada (PointLight aconchegante)
  const candleGroup = new THREE.Group();
  for (const cz of [-0.34, -0.18]) {
    const glassVotive = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.065, 18),
      luxuryGlassMat
    );
    glassVotive.position.set(0, 0.81, cz);

    const candleWax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.030, 0.030, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.8 })
    );
    candleWax.position.set(0, 0.80, cz);

    const candleFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    candleFlame.scale.set(1.0, 1.8, 1.0);
    candleFlame.position.set(0, 0.845, cz);

    candleGroup.add(glassVotive, candleWax, candleFlame);
  }
  const candleGlow = new THREE.PointLight(0xff9900, 1.45, 2.2, 1.4);
  candleGlow.position.set(0, 0.88, -0.26);
  candleGroup.add(candleGlow);

  // Taça de cristal com vinho rosé
  const wineGlassStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.08, 12),
    luxuryGlassMat
  );
  wineGlassStem.position.set(0.04, 0.825, 0.22);

  const wineGlassBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.030, 0.030, 0.006, 16),
    luxuryGlassMat
  );
  wineGlassBase.position.set(0.04, 0.788, 0.22);

  const wineGlassBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.016, 0.065, 18),
    luxuryGlassMat
  );
  wineGlassBowl.position.set(0.04, 0.88, 0.22);

  const roseWineLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.030, 0.018, 0.045, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      transmission: 0.82,
      transparent: true,
      opacity: 0.78,
      roughness: 0.04,
      depthWrite: false,
    })
  );
  roseWineLiquid.position.set(0.04, 0.87, 0.22);

  // Toalha de rosto macia dobrada sobre o caddy
  const foldedSpaTowel = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 0.18),
    plushTowelMat
  );
  foldedSpaTowel.position.set(-0.04, 0.80, 0.42);

  // Efeito suave de vapor térmico ascendente sobre a banheira
  const steamMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.11,
    transmission: 0.88,
    roughness: 0.85,
    depthWrite: false,
  });
  for (let s = 0; s < 3; s++) {
    const steamPlane = new THREE.Mesh(
      new THREE.CylinderGeometry(0.50 + s * 0.06, 0.48 + s * 0.05, 0.04, 24),
      steamMat
    );
    steamPlane.scale.set(1.68, 1.0, 1.02);
    steamPlane.position.set(0, 0.72 + s * 0.14, 0);
    bathtubGroup.add(steamPlane);
  }

  bathtubGroup.add(
    tubDeepCarvedMesh,
    tubInnerSeat,
    tubWaterDeepVolume,
    tubWaterSurface,
    floorFillerBaseFlange,
    floorFillerStand,
    floorFillerChromeCollar,
    floorFillerSpout,
    handShowerWand,
    spoutWaterfallStream,
    caddyTray,
    candleGroup,
    wineGlassStem,
    wineGlassBase,
    wineGlassBowl,
    roseWineLiquid,
    foldedSpaTowel
  );
  // Posicionada em área de destaque isolada na ala esquerda do Spa (longe da bancada e do box)
  bathtubGroup.position.set(-3.55, 0, -0.85);
  bathtubGroup.rotation.y = 0.28;
  bathMoveis.add(bathtubGroup);

  // 3. BOX FECHADO EM VIDRO TEMPERADO DO CHÃO AO TETO (3.9m) COM PERFIS PRETOS FOSCOS E DUCHA DE ALTA VAZÃO EMBUTIDA CROMADA/PRETO FOSCO
  const showerBoxGroup = new THREE.Group();
  const matteBlackFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0f1115,
    roughness: 0.26,
    metalness: 0.58,
  });
  const temperedShowerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f4fe,
    transparent: true,
    opacity: 0.36,
    roughness: 0.015,
    metalness: 0.06,
    transmission: 0.84,
    ior: 1.52,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    envMapIntensity: 2.6,
    depthWrite: false,
  });

  const boxWidth = 2.65;
  const boxDepth = 2.55;
  const boxMinX = bathW / 2 - boxWidth;
  const boxMaxZ = -bathD / 2 + boxDepth;
  const fullBoxH = bathH - 0.04;

  // Parede frontal e parede lateral esquerda de vidro temperado do chão ao teto
  const showerGlassFront = new THREE.Mesh(
    new THREE.BoxGeometry(boxWidth, fullBoxH, 0.024),
    temperedShowerGlassMat
  );
  showerGlassFront.position.set(bathW / 2 - boxWidth / 2, fullBoxH / 2, boxMaxZ);

  const showerGlassSide = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, fullBoxH, boxDepth),
    temperedShowerGlassMat
  );
  showerGlassSide.position.set(boxMinX, fullBoxH / 2, -bathD / 2 + boxDepth / 2);

  // Perfis estruturais perimetrais em Preto Fosco
  const profileTopFront = new THREE.Mesh(
    new THREE.BoxGeometry(boxWidth + 0.05, 0.048, 0.048),
    matteBlackFrameMat
  );
  profileTopFront.position.set(bathW / 2 - boxWidth / 2, fullBoxH, boxMaxZ);
  const profileBotFront = new THREE.Mesh(
    new THREE.BoxGeometry(boxWidth + 0.05, 0.042, 0.048),
    matteBlackFrameMat
  );
  profileBotFront.position.set(bathW / 2 - boxWidth / 2, 0.021, boxMaxZ);

  const profileTopSide = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.048, boxDepth + 0.05),
    matteBlackFrameMat
  );
  profileTopSide.position.set(boxMinX, fullBoxH, -bathD / 2 + boxDepth / 2);
  const profileBotSide = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.042, boxDepth + 0.05),
    matteBlackFrameMat
  );
  profileBotSide.position.set(boxMinX, 0.021, -bathD / 2 + boxDepth / 2);

  const profileCornerPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, fullBoxH, 0.05),
    matteBlackFrameMat
  );
  profileCornerPost.position.set(boxMinX, fullBoxH / 2, boxMaxZ);

  const profileWallPostBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, fullBoxH, 0.046),
    matteBlackFrameMat
  );
  profileWallPostBack.position.set(boxMinX, fullBoxH / 2, -bathD / 2 + 0.025);

  const profileWallPostRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, fullBoxH, 0.046),
    matteBlackFrameMat
  );
  profileWallPostRight.position.set(bathW / 2 - 0.025, fullBoxH / 2, boxMaxZ);

  const profileDoorMullion = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, fullBoxH, 0.04),
    matteBlackFrameMat
  );
  profileDoorMullion.position.set(bathW / 2 - 1.02, fullBoxH / 2, boxMaxZ);

  const doorHandleBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.64, 0.095),
    matteBlackFrameMat
  );
  doorHandleBar.position.set(bathW / 2 - 0.88, 1.14, boxMaxZ);

  const showerCenterX = bathW / 2 - boxWidth / 2;
  const showerCenterZ = -bathD / 2 + boxDepth / 2;

  // NICHO EMBUTIDO ESCULPIDO NA PAREDE DO FUNDO DO BOX COM ILUMINAÇÃO INDIRETA EM FITA DE LED E COSMÉTICOS
  const nicheBackZ = -bathD / 2 + 0.07;
  const nicheFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.46, 0.14),
    darkVeinMarbleMat
  );
  nicheFrame.position.set(showerCenterX, 1.45, nicheBackZ);

  const nicheInnerBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.40, 0.02),
    sculptedMarbleMat
  );
  nicheInnerBack.position.set(showerCenterX, 1.45, nicheBackZ - 0.06);

  const nicheLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.34, 0.022, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  nicheLedStrip.position.set(showerCenterX, 1.63, nicheBackZ + 0.01);

  const nicheWarmGlow = new THREE.PointLight(0xffd180, 1.85, 2.6, 1.5);
  nicheWarmGlow.position.set(showerCenterX, 1.58, nicheBackZ + 0.12);
  showerBoxGroup.add(nicheFrame, nicheInnerBack, nicheLedStrip, nicheWarmGlow);

  // 4 Frascos de cosméticos de luxo em vidro translúcido com tampas/válvulas douradas no nicho
  const bottleConfigs = [
    { x: showerCenterX - 0.48, h: 0.18, r: 0.036, goldH: 0.045, color: 0xd97706 },
    { x: showerCenterX - 0.20, h: 0.22, r: 0.038, goldH: 0.055, color: 0xf1f5f9 },
    { x: showerCenterX + 0.16, h: 0.17, r: 0.034, goldH: 0.040, color: 0x334155 },
    { x: showerCenterX + 0.46, h: 0.24, r: 0.032, goldH: 0.060, color: 0xd97706 },
  ];
  for (const b of bottleConfigs) {
    const bottleBody = new THREE.Mesh(
      new THREE.CylinderGeometry(b.r, b.r, b.h, 16),
      new THREE.MeshPhysicalMaterial({
        color: b.color,
        transmission: 0.85,
        transparent: true,
        opacity: 0.72,
        roughness: 0.06,
        clearcoat: 1.0,
      })
    );
    bottleBody.position.set(b.x, 1.25 + b.h / 2, nicheBackZ + 0.02);

    const bottlePump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, b.goldH, 12),
      brushedGoldMat
    );
    bottlePump.position.set(b.x, 1.25 + b.h + b.goldH / 2, nicheBackZ + 0.02);

    const bottleSpout = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.012, 0.014),
      brushedGoldMat
    );
    bottleSpout.position.set(b.x + 0.015, 1.25 + b.h + b.goldH - 0.005, nicheBackZ + 0.02);

    showerBoxGroup.add(bottleBody, bottlePump, bottleSpout);
  }

  // BANCO SUSPENSO/FLUTUANTE ESCULPIDO EM MÁRMORE DENTRO DO BOX PARA RELAXAMENTO
  const floatingBench = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.10, 1.28),
    sculptedMarbleMat
  );
  floatingBench.position.set(bathW / 2 - 0.25, 0.48, showerCenterZ);

  const floatingBenchLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.018, 1.24),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  floatingBenchLed.position.set(bathW / 2 - 0.47, 0.43, showerCenterZ);
  showerBoxGroup.add(floatingBench, floatingBenchLed);

  // RALO LINEAR EM AÇO INOX ESCOVADO RENTE AO PISO NO LIMITE DO BOX
  const linearFloorDrain = new THREE.Mesh(
    new THREE.BoxGeometry(boxWidth - 0.14, 0.016, 0.08),
    chromeMat
  );
  linearFloorDrain.position.set(showerCenterX, 0.008, boxMaxZ - 0.05);

  const linearDrainSlot = new THREE.Mesh(
    new THREE.BoxGeometry(boxWidth - 0.20, 0.018, 0.025),
    matteBlackFrameMat
  );
  linearDrainSlot.position.set(showerCenterX, 0.009, boxMaxZ - 0.05);
  showerBoxGroup.add(linearFloorDrain, linearDrainSlot);

  // CHUVEIRO DE TETO DUPLO DE ALTA VAZÃO (DUAL RAIN SHOWER) EM DOURADO ESCOVADO E PRETO FOSCO
  for (const showerX of [showerCenterX - 0.48, showerCenterX + 0.48]) {
    const rainShowerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.038, 0.58),
      brushedGoldMat
    );
    rainShowerFrame.position.set(showerX, bathH - 0.019, showerCenterZ);

    const rainShowerDiffuser = new THREE.Mesh(
      new THREE.BoxGeometry(0.50, 0.044, 0.50),
      matteBlackFrameMat
    );
    rainShowerDiffuser.position.set(showerX, bathH - 0.024, showerCenterZ);

    const rainShowerPerimeterLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.022, 0.54),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    rainShowerPerimeterLed.position.set(showerX, bathH - 0.014, showerCenterZ);

    showerBoxGroup.add(rainShowerFrame, rainShowerDiffuser, rainShowerPerimeterLed);

    // Filetes sutis translúcidos de água caindo com realismo
    const waterCurtainMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.22,
      transmission: 0.88,
      roughness: 0.04,
      depthWrite: false,
    });
    for (let wx = -1; wx <= 1; wx++) {
      for (let wz = -1; wz <= 1; wz++) {
        const stream = new THREE.Mesh(
          new THREE.CylinderGeometry(0.010, 0.016, bathH - 0.12, 8),
          waterCurtainMat
        );
        stream.position.set(
          showerX + wx * 0.14,
          (bathH - 0.12) / 2,
          showerCenterZ + wz * 0.14
        );
        showerBoxGroup.add(stream);
      }
    }
  }

  // MISTURADORES MONOCOMANDO MODERNOS NA PAREDE DO BOX (Acabamento em Dourado Escovado e Preto Fosco)
  for (const mixerZ of [showerCenterZ - 0.35, showerCenterZ + 0.35]) {
    const mixerEscutcheon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.018, 24),
      brushedGoldMat
    );
    mixerEscutcheon.rotation.z = Math.PI / 2;
    mixerEscutcheon.position.set(bathW / 2 - 0.012, 1.25, mixerZ);

    const mixerHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.11, 0.024),
      matteBlackFrameMat
    );
    mixerHandle.position.set(bathW / 2 - 0.038, 1.25, mixerZ);

    showerBoxGroup.add(mixerEscutcheon, mixerHandle);
  }

  showerBoxGroup.add(
    showerGlassFront,
    showerGlassSide,
    profileTopFront,
    profileBotFront,
    profileTopSide,
    profileBotSide,
    profileCornerPost,
    profileWallPostBack,
    profileWallPostRight,
    profileDoorMullion,
    doorHandleBar
  );
  bathMoveis.add(showerBoxGroup);

  // ESPAÇO RESERVADO DE ALTO LUXO (PRIVACY LOUNGE COM BACIA SANITÁRIA SUSPENSA SMART)
  // Posicionado na lateral esquerda elegante (X = -4.85, Z = 2.4), mantendo o piso central 100% livre
  const privacyLoungeGroup = new THREE.Group();

  // Divisória arquitetônica elegante em Vidro Canelado com perfis de madeira ripada e moldura preta fosca
  const privacyScreenMat = flutedGlassMat;
  const privacyDividerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 3.20, 1.95),
    privacyScreenMat
  );
  privacyDividerGlass.position.set(-3.88, 1.60, 2.40);

  const dividerTopFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.05, 1.98),
    matteBlackFrameMat
  );
  dividerTopFrame.position.set(-3.88, 3.20, 2.40);

  const dividerBotFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.05, 1.98),
    matteBlackFrameMat
  );
  dividerBotFrame.position.set(-3.88, 0.025, 2.40);

  const dividerPostFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 3.20, 0.06),
    matteBlackFrameMat
  );
  dividerPostFront.position.set(-3.88, 1.60, 3.38);

  const dividerPostBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 3.20, 0.06),
    matteBlackFrameMat
  );
  dividerPostBack.position.set(-3.88, 1.60, 1.42);

  privacyLoungeGroup.add(
    privacyDividerGlass,
    dividerTopFrame,
    dividerBotFrame,
    dividerPostFront,
    dividerPostBack
  );

  // Ripas verticais de madeira nobre (nogueira) criando acolhimento e privacidade visual
  for (let s = 0; s < 9; s++) {
    const slatZ = 1.52 + s * 0.22;
    const walnutSlat = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 3.16, 0.038),
      walnutWoodMat
    );
    walnutSlat.position.set(-3.85, 1.60, slatZ);
    privacyLoungeGroup.add(walnutSlat);
  }

  // Fita de LED vertical embutida na divisória
  const privacyLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 3.10, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
  );
  privacyLedStrip.position.set(-3.83, 1.60, 1.44);
  privacyLoungeGroup.add(privacyLedStrip);

  // BACIA SANITÁRIA SUSPENSA (WALL-HUNG SMART TOILET) EM LOUÇA BRANCA DE ALTO BRILHO
  // Caixa acoplada embutida na parede lateral esquerda e bacia suspensa (vão livre do piso)
  const wallToiletBackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.35, 0.95),
    travertineWallMat
  );
  wallToiletBackPlate.position.set(-bathW / 2 + 0.06, 0.68, 2.40);

  // Placa de acionamento duplo em metal escovado com iluminação LED sutil azul/ciano
  const flushActuatorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.18, 0.26),
    matteBlackFrameMat
  );
  flushActuatorPlate.position.set(-bathW / 2 + 0.13, 1.15, 2.40);

  const dualFlushBtn1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.09, 0.08),
    brushedGoldMat
  );
  dualFlushBtn1.position.set(-bathW / 2 + 0.142, 1.15, 2.34);

  const dualFlushBtn2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.09, 0.10),
    brushedGoldMat
  );
  dualFlushBtn2.position.set(-bathW / 2 + 0.142, 1.15, 2.45);

  const flushButtonGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.11, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  flushButtonGlow.position.set(-bathW / 2 + 0.138, 1.15, 2.40);

  privacyLoungeGroup.add(
    wallToiletBackPlate,
    flushActuatorPlate,
    dualFlushBtn1,
    dualFlushBtn2,
    flushButtonGlow
  );

  // Bacia cerâmica suspensa moderna esculpida (cantilevered bowl)
  const toiletBowlGroup = new THREE.Group();
  const toiletBowlMain = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.36, 0.54),
    whiteCeramicMat
  );
  toiletBowlMain.position.set(0, 0.44, 0);

  const toiletBowlNose = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.16, 0.36, 32, 1, false, 0, Math.PI),
    whiteCeramicMat
  );
  toiletBowlNose.rotation.y = Math.PI / 2;
  toiletBowlNose.position.set(0, 0.44, 0.27);

  // Assento e tampa ultrafinos de fechamento suave em louça branca
  const toiletSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.035, 0.52),
    whiteCeramicMat
  );
  toiletSeat.position.set(0, 0.635, 0.04);

  const toiletSeatCurve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.195, 0.035, 32, 1, false, 0, Math.PI),
    whiteCeramicMat
  );
  toiletSeatCurve.rotation.y = Math.PI / 2;
  toiletSeatCurve.position.set(0, 0.635, 0.30);

  toiletBowlGroup.add(toiletBowlMain, toiletBowlNose, toiletSeat, toiletSeatCurve);
  toiletBowlGroup.position.set(-bathW / 2 + 0.42, 0, 2.40);
  privacyLoungeGroup.add(toiletBowlGroup);

  // Suporte de papel higiênico de design e ducha higiênica em dourado escovado
  const tpSpindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.18, 16),
    brushedGoldMat
  );
  tpSpindle.rotation.x = Math.PI / 2;
  tpSpindle.position.set(-bathW / 2 + 0.15, 0.72, 2.05);

  const tpRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.12, 20),
    plushTowelMat
  );
  tpRoll.rotation.x = Math.PI / 2;
  tpRoll.position.set(-bathW / 2 + 0.15, 0.72, 2.05);

  const bidetWand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.18, 12),
    brushedGoldMat
  );
  bidetWand.position.set(-bathW / 2 + 0.14, 0.68, 2.78);
  privacyLoungeGroup.add(tpSpindle, tpRoll, bidetWand);

  bathMoveis.add(privacyLoungeGroup);

  const spaPlanter = createLuxuryPlanterWithLushFoliage(1.26, 0x1e293b);
  spaPlanter.position.set(-4.65, 0, -3.85);
  bathMoveis.add(spaPlanter);

  rootGroup.add(bathGroup);

  // ===========================================================================
  // ENVIRONMENT 4: GARAGEM EXECUTIVA / SHOWROOM AUTOMOTIVO (15.6m x 12.8m x 4.3m)
  // - Removidos completamente o carro vermelho pequeno e a caixa vermelha misteriosa (toolChest).
  // - Inserido modelo 3D proporcionalmente realista de um SUV DE GRANDE PORTE DE LUXO
  //   (5.36m de comprimento x 2.18m de largura x 1.88m de altura — inspirado fielmente na
  //   referência enviada: pintura escura grafite metálica PBR 0x2b3036, grade frontal cromada
  //   paramétrica imponente, DRLs verticais em LED + faróis duplos empilhados, friso cromado
  //   característico na coluna C, barras de teto e rodas de liga leve diamantadas multi-raios 21"),
  //   ocupando adequadamente a garagem sem parecer minúsculo.
  // ===========================================================================
  const garageW = 15.6;
  const garageH = 4.3;
  const garageD = 12.8;
  const garageGroup = new THREE.Group();
  garageGroup.visible = false;
  const garageMoveis = new THREE.Group();
  garageGroup.add(garageMoveis);

  const garageFloors = createFloorPair(garageW, garageD, darkMirrorEpoxyTex);
  const garageAfterMat = garageFloors.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
  garageAfterMat.roughness = 0.048;
  garageAfterMat.metalness = 0.0;
  garageAfterMat.clearcoat = 1.0;
  garageAfterMat.clearcoatRoughness = 0.03;
  garageAfterMat.reflectivity = 1.0;
  garageAfterMat.ior = 1.52;
  garageAfterMat.envMapIntensity = 2.4;
  garageGroup.add(garageFloors.floorBeforeMesh, garageFloors.floorAfterMesh);

  // Paredes em Concreto Aparente Polido com Painéis em Vidro Escurecido
  const polishedConcreteWallMat = new THREE.MeshPhysicalMaterial({
    map: polishedConcreteTex,
    color: 0x64748b,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.6,
  });
  const garageBackWall = new THREE.Mesh(
    new THREE.PlaneGeometry(garageW, garageH),
    polishedConcreteWallMat
  );
  garageBackWall.position.set(0, garageH / 2, -garageD / 2);
  garageBackWall.castShadow = true;
  garageBackWall.receiveShadow = true;

  const garageSideWall = new THREE.Mesh(
    new THREE.PlaneGeometry(garageD, garageH),
    polishedConcreteWallMat.clone()
  );
  garageSideWall.rotation.y = -Math.PI / 2;
  garageSideWall.position.set(garageW / 2, garageH / 2, 0);
  garageSideWall.castShadow = true;
  garageSideWall.receiveShadow = true;

  const showroomDarkCeilingMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const garageCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(garageW + 0.4, 0.2, garageD + 0.4),
    showroomDarkCeilingMat
  );
  garageCeiling.position.set(0, garageH + 0.1, 0);
  garageCeiling.castShadow = true;
  garageCeiling.receiveShadow = true;
  garageGroup.add(garageBackWall, garageSideWall, garageCeiling);

  // Calhas de LED / Fluorescentes Brancas Alinhadas no Teto Industrial + Luz Natural Lateral
  const ledCeilingGridGroup = new THREE.Group();
  const industrialTroughHousingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.72,
  });
  const futuristicLedMat = new THREE.MeshBasicMaterial({ color: 0xf4f9ff });
  for (let row = -1; row <= 1; row++) {
    // Calha metálica industrial refletora
    const troughHousing = new THREE.Mesh(
      new THREE.BoxGeometry(garageW * 0.82, 0.055, 0.24),
      industrialTroughHousingMat
    );
    troughHousing.position.set(0, garageH - 0.028, row * 3.2);
    // Tubos duplos de LED branco industrial (5500K) de alto brilho para refletir na Porsche, Caixa 3D e Epóxi
    const longStrip = new THREE.Mesh(
      new THREE.BoxGeometry(garageW * 0.80, 0.032, 0.16),
      futuristicLedMat
    );
    longStrip.position.set(0, garageH - 0.048, row * 3.2);
    ledCeilingGridGroup.add(troughHousing, longStrip);
  }
  for (let col = -2; col <= 2; col++) {
    const crossStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.032, garageD * 0.76),
      futuristicLedMat
    );
    crossStrip.position.set(col * 2.8, garageH - 0.042, 0);
    ledCeilingGridGroup.add(crossStrip);
  }
  const showroomPointLight = new THREE.PointLight(0xf0f7ff, 2.65, 22.0);
  showroomPointLight.position.set(0, garageH - 0.35, -0.5);
  ledCeilingGridGroup.add(showroomPointLight);
  garageGroup.add(ledCeilingGridGroup);

  // Janelas Industriais Superiores com Entrada de Luz Natural do Dia + Painéis Arquitetônicos na Parede
  const daylightClerestoryMat = new THREE.MeshBasicMaterial({ color: 0xdcf0ff });
  for (let gp = -1; gp <= 1; gp++) {
    const smokedGlassPanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, garageH - 1.35, 0.04),
      smokedGlassMat
    );
    smokedGlassPanel.position.set(gp * 3.6, (garageH - 0.7) / 2, -garageD / 2 + 0.06);
    // Bandeira de janela superior (clerestory daylight window) trazendo luz natural do dia
    const daylightWindowGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.62, 0.035),
      daylightClerestoryMat
    );
    daylightWindowGlass.position.set(gp * 3.6, garageH - 0.56, -garageD / 2 + 0.055);
    garageGroup.add(smokedGlassPanel, daylightWindowGlass);
  }

  // Vitrine Lateral Executiva de Rodas de Liga Leve Forjadas (sem qualquer caixa vermelha!)
  const tireRackGroup = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.68 });
  for (let t = 0; t < 4; t++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.13, 16, 28), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 1.65, -1.5 + t * 0.98);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 20), chromeMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.copy(tire.position);
    tireRackGroup.add(tire, rim);
  }
  tireRackGroup.position.set(garageW / 2 - 0.38, 0, -0.5);

  // ===========================================================================
  // MODELO 3D REFINADO DE SUV DE GRANDE PORTE DE LUXO (ALTO PADRÃO AUTOMOTIVO)
  // - Geometria 3D elevada (maior vão livre do solo: 0.43m e suspensão elevada com molas
  //   e amortecedores visíveis), porte robusto (5.42m x 2.24m x 2.06m de altura) e linhas
  //   automotivas reais: para-brisa e colunas A/B/C/D inclinadas em cabine aberta (sem caixa
  //   maciça opaca), capô clamshell esculpido com vincos (power-dome) e caixas de roda marcadas.
  // - Pneus largos 305/40 R22 (raio 0.48m) com banda de rodagem 3D esculpida e aros de liga
  //   leve diamantados 3D multi-raios + discos de freio ventilados e pinças metálicas.
  // - Vidros escurecidos com transparência e reflexo (MeshPhysicalMaterial com transmission
  //   real e roughness baixo) revelando o interior detalhado (bancos em couro, painel e volante).
  // - Retrovisores laterais aerodinâmicos, grade frontal cromada paramétrica 3D detalhada e
  //   conjunto óptico de faróis em LED (DRL vertical e faróis principais com emissão de luz real).
  // ===========================================================================
  function createFullSizeLuxurySUV(): THREE.Group {
    const suvGroup = new THREE.Group();
    suvGroup.name = 'luxuryFullSizeSuvShowroom';

    // Pintura Automotiva Metálica Grafite Titânio PBR (verniz de alto brilho: clearcoat 1.0, clearcoatRoughness 0.08, envMapIntensity reforçado)
    const darkGraphitePbrMat = new THREE.MeshPhysicalMaterial({
      color: 0x272d36,
      roughness: 0.08,
      metalness: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 1.0,
      envMapIntensity: 3.2,
    });
    const lowerCladdingMat = new THREE.MeshPhysicalMaterial({
      color: 0x14171d,
      roughness: 0.28,
      metalness: 0.35,
      clearcoat: 0.45,
    });
    const satinChromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.10,
      metalness: 0.95,
      clearcoat: 1.0,
      envMapIntensity: 3.0,
    });
    const darkChromeGrilleMat = new THREE.MeshPhysicalMaterial({
      color: 0x788597,
      roughness: 0.12,
      metalness: 0.96,
      clearcoat: 1.0,
      envMapIntensity: 2.8,
    });
    // Cromado Escuro / Titânio Espelhado para a moldura da grade frontal (color: 0xcccccc, metalness: 0.95, roughness: 0.10)
    const darkChromeTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0xcccccc,
      metalness: 0.95,
      roughness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 1.0,
      envMapIntensity: 2.8,
    });
    // Vidros translúcidos com transparência e interior detalhado visível (transmission: 0.75, opacity: 0.35)
    const suvTintedGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x243342,
      roughness: 0.02,
      metalness: 0.04,
      transparent: true,
      opacity: 0.35,
      transmission: 0.75,
      ior: 1.52,
      reflectivity: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      envMapIntensity: 2.8,
      side: THREE.DoubleSide,
    });
    const glossBlackPillarMat = new THREE.MeshPhysicalMaterial({
      color: 0x080a0e,
      roughness: 0.04,
      metalness: 0.45,
      clearcoat: 1.0,
    });
    // Couro caramelo/conhaque refinado para os bancos
    const cognacLeatherMat = new THREE.MeshPhysicalMaterial({
      color: 0xaa5424,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
    });
    const interiorLeatherMat = new THREE.MeshPhysicalMaterial({
      color: 0x1c1e22,
      roughness: 0.40,
      metalness: 0.04,
      clearcoat: 0.18,
    });
    const ledDrlEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 2.0,
      roughness: 0.05,
    });
    const ledHeadlightCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf8fafc,
      emissiveIntensity: 6.5,
      roughness: 0.02,
    });
    // Faróis com lente de vidro cristalino transparente
    const opticalCrystalLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.012,
      metalness: 0.04,
      transmission: 0.94,
      transparent: true,
      opacity: 0.88,
      ior: 1.56,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
    });
    const amberSideMarkerMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    });

    // 1. CHASSI ELEVADO E SUSPENSÃO ROBUSTA (vão livre de 0.44m do solo)
    const underbodyChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.12, 4.78),
      lowerCladdingMat
    );
    underbodyChassis.position.set(0, 0.46, 0);
    suvGroup.add(underbodyChassis);

    // Estribos laterais integrados com degrau de apoio e friso em cromo acetinado
    for (const sideSign of [-1, 1]) {
      const runningBoard = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.065, 2.12),
        lowerCladdingMat
      );
      runningBoard.position.set(sideSign * 0.98, 0.41, -0.02);

      // Friso em cromo acetinado no estribo
      const runningBoardChrome = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.028, 2.08),
        satinChromeMat
      );
      runningBoardChrome.position.set(sideSign * 1.06, 0.415, -0.02);

      // Frisos antiderrapantes emborrachados
      for (let s = -4; s <= 4; s++) {
        const stepTread = new THREE.Mesh(
          new THREE.BoxGeometry(0.10, 0.01, 0.08),
          glossBlackPillarMat
        );
        stepTread.position.set(sideSign * 0.98, 0.448, s * 0.22);
        suvGroup.add(stepTread);
      }
      suvGroup.add(runningBoard, runningBoardChrome);
    }

    // 2. CARROCERIA ESCULPIDA COM CURVATURA AERODINÂMICA E CHANFROS SUAVES
    const bodySideShape = new THREE.Shape();
    bodySideShape.moveTo(-2.55, 0.52);
    bodySideShape.lineTo(-2.24, 0.50);
    bodySideShape.absarc(-1.62, 0.52, 0.54, Math.PI, 0, true);
    bodySideShape.lineTo(1.04, 0.47);
    bodySideShape.absarc(1.60, 0.52, 0.54, Math.PI, 0, true);
    bodySideShape.lineTo(2.56, 0.49);
    // Transições curvas na traseira (-Z no mundo)
    bodySideShape.quadraticCurveTo(2.72, 0.62, 2.70, 0.88);
    bodySideShape.quadraticCurveTo(2.68, 1.22, 2.48, 1.36);
    bodySideShape.quadraticCurveTo(2.18, 1.42, 1.08, 1.43);
    // Linha superior em direção à dianteira (+Z no mundo) com recuo para a grade embutida
    bodySideShape.lineTo(-2.52, 1.40);
    bodySideShape.quadraticCurveTo(-2.55, 1.22, -2.56, 0.90);
    bodySideShape.quadraticCurveTo(-2.56, 0.64, -2.55, 0.52);
    bodySideShape.closePath();

    const mainBodyDepth = 1.88;
    const lowerBodyGeo = new THREE.ExtrudeGeometry(bodySideShape, {
      depth: mainBodyDepth,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.10,
      bevelSegments: 8,
    });
    lowerBodyGeo.translate(0, 0, -mainBodyDepth / 2);
    const lowerBodyMesh = new THREE.Mesh(lowerBodyGeo, darkGraphitePbrMat);
    lowerBodyMesh.rotation.y = Math.PI / 2;
    suvGroup.add(lowerBodyMesh);

    // 3. CAPÔ ESCULPIDO AERODINÂMICO (CLAMSHELL HOOD) COM BORDAS CHANFRADAS E OMBROS ARREDONDADOS
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-0.84, -0.72);
    hoodShape.lineTo(0.84, -0.72);
    hoodShape.quadraticCurveTo(0.86, 0.42, 0.73, 0.72);
    hoodShape.quadraticCurveTo(0.0, 0.77, -0.73, 0.72);
    hoodShape.quadraticCurveTo(-0.86, 0.42, -0.84, -0.72);
    hoodShape.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.11,
      bevelSegments: 8,
    });
    hoodGeo.translate(0, 0, -0.032);
    const sculptedHoodMesh = new THREE.Mesh(hoodGeo, darkGraphitePbrMat);
    sculptedHoodMesh.rotation.x = Math.PI / 2 + 0.028;
    sculptedHoodMesh.position.set(0, 1.43, 1.74);
    suvGroup.add(sculptedHoodMesh);

    // Domo de força central com vinco suave
    const hoodPowerDome = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.038, 1.38),
      darkGraphitePbrMat
    );
    hoodPowerDome.position.set(0, 1.455, 1.72);
    hoodPowerDome.rotation.x = 0.028;
    suvGroup.add(hoodPowerDome);

    for (const sideSign of [-1, 1]) {
      const hoodCrease = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.028, 1.36),
        darkGraphitePbrMat
      );
      hoodCrease.position.set(sideSign * 0.46, 1.465, 1.74);
      hoodCrease.rotation.x = 0.028;
      hoodCrease.rotation.y = -sideSign * 0.04;

      // Ombro arredondado do para-lama superior dianteiro (elimina a quina viva de 90 graus com o capô)
      const frontFenderCrest = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.15, 1.40, 18, 1, false, 0, Math.PI),
        darkGraphitePbrMat
      );
      frontFenderCrest.rotation.x = Math.PI / 2;
      frontFenderCrest.rotation.z = sideSign * 0.22;
      frontFenderCrest.position.set(sideSign * 0.95, 1.30, 1.60);

      const rearHaunch = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.18, 1.46),
        darkGraphitePbrMat
      );
      rearHaunch.position.set(sideSign * 1.02, 1.25, -1.56);
      rearHaunch.rotation.z = sideSign * 0.18;

      const doorSculptLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.07, 1.98),
        darkGraphitePbrMat
      );
      doorSculptLine.position.set(sideSign * 1.03, 0.78, -0.02);

      suvGroup.add(hoodCrease, frontFenderCrest, rearHaunch, doorSculptLine);
    }

    // 4. INTERIOR COMPLETO E VISÍVEL DE ALTO LUXO PELOS VIDROS TRANSLÚCIDOS
    const interiorGroup = new THREE.Group();

    // Luz de cortesia e atmosfera acolhedora da cabine (iluminação interna suave visível de fora)
    const cabinCourtesyLight = new THREE.PointLight(0xfff1e6, 1.45, 4.2, 1.2);
    cabinCourtesyLight.position.set(0, 1.58, 0.10);
    interiorGroup.add(cabinCourtesyLight);

    // Painel frontal esculpido em couro macio preto com costuras
    const dashboardBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.32, 0.56),
      interiorLeatherMat
    );
    dashboardBase.position.set(0, 1.26, 0.60);

    const dashboardTopHood = new THREE.Mesh(
      new THREE.BoxGeometry(1.58, 0.045, 0.48),
      interiorLeatherMat
    );
    dashboardTopHood.position.set(0, 1.42, 0.61);

    // Saídas de ar contínuas em alumínio escovado ao longo do painel
    const acVentTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.024, 0.05),
      satinChromeMat
    );
    acVentTrim.position.set(0, 1.27, 0.84);

    // Display panorâmico curvo duplo de alta definição (Cockpit digital iluminado em gradiente ciano/azul)
    const screenBezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.16, 0.032),
      glossBlackPillarMat
    );
    screenBezel.position.set(-0.08, 1.44, 0.54);

    const driverDigitalCluster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.13),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    driverDigitalCluster.position.set(-0.35, 1.44, 0.56);

    const centerNaviDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.50, 0.13),
      new THREE.MeshBasicMaterial({ color: 0x0284c7 })
    );
    centerNaviDisplay.position.set(0.18, 1.44, 0.56);

    // Volante esportivo 3D completo do lado esquerdo (motorista) com aro em couro e centro cromado
    const steeringColumn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.044, 0.34, 16),
      interiorLeatherMat
    );
    steeringColumn.position.set(-0.42, 1.18, 0.48);
    steeringColumn.rotation.x = 0.38;

    const steeringWheelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.022, 16, 36),
      interiorLeatherMat
    );
    steeringWheelRing.position.set(-0.42, 1.34, 0.36);
    steeringWheelRing.rotation.x = -0.38;

    const steeringWheelCenter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.034, 24),
      interiorLeatherMat
    );
    steeringWheelCenter.position.set(-0.42, 1.34, 0.36);
    steeringWheelCenter.rotation.x = -0.38;

    const steeringWheelEmblem = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.005, 10, 20),
      chromeMat
    );
    steeringWheelEmblem.position.set(-0.42, 1.345, 0.38);
    steeringWheelEmblem.rotation.x = -0.38;

    // Raios do volante em cromo acetinado (horizontal esquerdo, direito e inferior)
    for (const spokeAngle of [-Math.PI / 2, Math.PI / 2, 0]) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.11, 0.016),
        satinChromeMat
      );
      spoke.position.set(-0.42, 1.34, 0.36);
      spoke.rotation.x = -0.38;
      spoke.rotation.z = spokeAngle;
      spoke.translateY(0.06);
      interiorGroup.add(spoke);
    }

    // Hastes de comando no volante (setas e limpadores)
    const turnStalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.11, 10),
      glossBlackPillarMat
    );
    turnStalk.rotation.z = Math.PI / 2;
    turnStalk.position.set(-0.54, 1.30, 0.42);

    const wiperStalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.11, 10),
      glossBlackPillarMat
    );
    wiperStalk.rotation.z = -Math.PI / 2;
    wiperStalk.position.set(-0.30, 1.30, 0.42);

    // Console central amplo com acabamento em couro conhaque, seletor de marcha rotativo e porta-copos
    const centerConsoleBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.28, 1.25),
      interiorLeatherMat
    );
    centerConsoleBase.position.set(0, 1.08, 0.06);

    const centerConsoleWoodTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.02, 1.20),
      cognacLeatherMat
    );
    centerConsoleWoodTrim.position.set(0, 1.225, 0.06);

    const rotaryGearSelector = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.045, 0.024, 24),
      satinChromeMat
    );
    rotaryGearSelector.position.set(0, 1.24, 0.26);

    const armrestCushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.07, 0.42),
      cognacLeatherMat
    );
    armrestCushion.position.set(0, 1.27, -0.22);

    interiorGroup.add(
      dashboardBase,
      dashboardTopHood,
      acVentTrim,
      screenBezel,
      driverDigitalCluster,
      centerNaviDisplay,
      steeringColumn,
      steeringWheelRing,
      steeringWheelCenter,
      steeringWheelEmblem,
      turnStalk,
      wiperStalk,
      centerConsoleBase,
      centerConsoleWoodTrim,
      rotaryGearSelector,
      armrestCushion
    );

    // BANCOS ANATÔMICOS EM COURO CONHAQUE/CARAMELO REFINADO COM APOIOS DE CABEÇA VOLUMOSOS
    // Fileira 1: Bancos dianteiros com abas laterais esportivas e apoios de cabeça visíveis pelo para-brisa
    for (const seatX of [-0.44, 0.44]) {
      const frontSeatGroup = new THREE.Group();

      // Assento esculpido
      const seatCushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.50, 0.15, 0.50),
        cognacLeatherMat
      );
      seatCushion.position.set(0, 1.08, 0.08);

      // Abas laterais do assento (bolsters esportivos)
      for (const bSign of [-1, 1]) {
        const bolster = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, 0.13, 0.46),
          cognacLeatherMat
        );
        bolster.position.set(bSign * 0.22, 1.14, 0.08);
        bolster.rotation.z = -bSign * 0.22;
        frontSeatGroup.add(bolster);
      }

      // Encosto anatômico com suporte lombar e abas superiores
      const seatBackrest = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.58, 0.13),
        cognacLeatherMat
      );
      seatBackrest.position.set(0, 1.39, -0.12);
      seatBackrest.rotation.x = -0.18;

      for (const bSign of [-1, 1]) {
        const shoulderBolster = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.52, 0.12),
          cognacLeatherMat
        );
        shoulderBolster.position.set(bSign * 0.21, 1.40, -0.09);
        shoulderBolster.rotation.x = -0.18;
        shoulderBolster.rotation.z = -bSign * 0.18;
        frontSeatGroup.add(shoulderBolster);
      }

      // Hastes metálicas do apoio de cabeça
      for (const hx of [-0.07, 0.07]) {
        const headrestPost = new THREE.Mesh(
          new THREE.CylinderGeometry(0.009, 0.009, 0.09, 12),
          satinChromeMat
        );
        headrestPost.position.set(hx, 1.67, -0.18);
        frontSeatGroup.add(headrestPost);
      }

      // Apoio de cabeça volumoso e esculpido (perfeitamente visível através do vidro frontal e lateral!)
      const headrest = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.18, 0.11),
        cognacLeatherMat
      );
      headrest.position.set(0, 1.73, -0.21);
      headrest.rotation.x = -0.12;

      // Trava do cinto de segurança em cromo e vermelho
      const seatbeltBuckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.07, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
      );
      seatbeltBuckle.position.set(-Math.sign(seatX) * 0.24, 1.15, 0.02);

      frontSeatGroup.add(seatCushion, seatBackrest, headrest, seatbeltBuckle);
      frontSeatGroup.position.set(seatX, 0, 0);
      interiorGroup.add(frontSeatGroup);
    }

    // Fileira 2 (Meio) e Fileira 3 (Traseira) em couro conhaque com apoios de cabeça visíveis
    for (const rowZ of [-0.90, -1.70]) {
      for (const seatX of [-0.44, 0.44]) {
        const rearCushion = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.14, 0.46),
          cognacLeatherMat
        );
        rearCushion.position.set(seatX, 1.08, rowZ);

        const rearBackrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.54, 0.12),
          cognacLeatherMat
        );
        rearBackrest.position.set(seatX, 1.38, rowZ - 0.16);
        rearBackrest.rotation.x = -0.14;

        const rearHeadrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.16, 0.095),
          cognacLeatherMat
        );
        rearHeadrest.position.set(seatX, 1.71, rowZ - 0.22);
        rearHeadrest.rotation.x = -0.10;

        interiorGroup.add(rearCushion, rearBackrest, rearHeadrest);
      }
    }
    suvGroup.add(interiorGroup);

    // 5. CABINE ESCULPIDA COM TETO ARQUEADO AERODINÂMICO (ALTURA ELEVADA EM 25%) E SILHUETA MODERNA
    // Perfil lateral do teto arqueado: curvatura suave, mais alto no centro sobre as portas dianteiras (Y = 2.18m) descendo até o spoiler traseiro
    const roofSideProfile = new THREE.Shape();
    // Início no topo do para-brisa dianteiro (Z = +0.44m, Y = 2.06m)
    roofSideProfile.moveTo(-0.44, 2.06);
    // Arco suave ascendente até o pico central sobre as portas dianteiras (Z = -0.15m, Y = 2.18m)
    roofSideProfile.quadraticCurveTo(-0.15, 2.18, 0.15, 2.18);
    // Arco descendente suave e contínuo ao longo da cabine até o spoiler traseiro (Z = -2.44m, Y = 2.02m)
    roofSideProfile.quadraticCurveTo(1.40, 2.13, 2.44, 2.02);
    // Borda posterior e defletor do spoiler traseiro
    roofSideProfile.lineTo(2.48, 1.96);
    // Linha inferior do teto/forro da cabine
    roofSideProfile.lineTo(2.38, 1.94);
    roofSideProfile.quadraticCurveTo(1.35, 2.05, 0.15, 2.09);
    roofSideProfile.quadraticCurveTo(-0.15, 2.08, -0.44, 1.97);
    roofSideProfile.closePath();

    const roofWidth = 1.58;
    const roofGeo = new THREE.ExtrudeGeometry(roofSideProfile, {
      depth: roofWidth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 6,
    });
    roofGeo.translate(0, 0, -roofWidth / 2);
    const curvedRoofMesh = new THREE.Mesh(roofGeo, darkGraphitePbrMat);
    curvedRoofMesh.rotation.y = Math.PI / 2;

    // Teto solar panorâmico escurecido acompanhando a curvatura arqueada
    const panoramicSunroof = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.065, 1.68),
      glossBlackPillarMat
    );
    panoramicSunroof.position.set(0, 2.18, -0.78);

    // Spoiler traseiro integrado no final do arco do teto
    const roofSpoiler = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.08, 0.38),
      darkGraphitePbrMat
    );
    roofSpoiler.position.set(0, 2.03, -2.42);

    const highMountBrakeLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.024, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    highMountBrakeLight.position.set(0, 2.02, -2.52);
    suvGroup.add(curvedRoofMesh, panoramicSunroof, roofSpoiler, highMountBrakeLight);

    // RACK DE TETO ESPORTIVO AERODINÂMICO (Barras em arco com cromo acetinado)
    for (const sideSign of [-1, 1]) {
      const roofRail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 2.58, 16),
        satinChromeMat
      );
      roofRail.rotation.x = Math.PI / 2;
      roofRail.position.set(sideSign * 0.70, 2.22, -0.96);

      // Sapatas de apoio aerodinâmicas do rack
      for (const footZ of [0.24, -0.96, -2.16]) {
        const railFoot = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.08, 0.12),
          glossBlackPillarMat
        );
        railFoot.position.set(sideSign * 0.70, 2.18, footZ);
        suvGroup.add(railFoot);
      }
      suvGroup.add(roofRail);
    }
    for (const crossZ of [-0.36, -1.56]) {
      const crossBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.024, 0.055),
        satinChromeMat
      );
      crossBar.position.set(0, 2.23, crossZ);
      suvGroup.add(crossBar);
    }

    // PARA-BRISA DIANTEIRO BEM INCLINADO (Raked Windshield)
    const windshieldMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.60, 0.88),
      suvTintedGlassMat
    );
    windshieldMesh.position.set(0, 1.75, 0.65);
    windshieldMesh.rotation.x = -0.62;
    suvGroup.add(windshieldMesh);

    // Limpadores de para-brisa aerodinâmicos sobre o capô / base do para-brisa
    for (const wiperX of [-0.42, 0.20]) {
      const wiperArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.016, 0.38),
        glossBlackPillarMat
      );
      wiperArm.rotation.x = -0.42;
      wiperArm.rotation.y = 0.18;
      wiperArm.position.set(wiperX, 1.485, 0.98);

      const wiperBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.024, 0.46),
        glossBlackPillarMat
      );
      wiperBlade.rotation.x = -0.42;
      wiperBlade.rotation.y = 0.18;
      wiperBlade.position.set(wiperX + 0.04, 1.50, 0.98);
      suvGroup.add(wiperArm, wiperBlade);
    }

    // VIGIA TRASEIRO BEM INCLINADO EM 35 GRAUS (Fim da traseira quadrada e vertical de van)
    const rearWindshieldMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.78),
      suvTintedGlassMat
    );
    rearWindshieldMesh.position.set(0, 1.75, -2.58);
    rearWindshieldMesh.rotation.x = Math.PI + 0.61; // Inclinado em ~35° a partir da vertical
    suvGroup.add(rearWindshieldMesh);

    // COLUNAS LARGAS E ESTRUTURAIS (A, B, C ESTILO PALISADE E D)
    for (const sideSign of [-1, 1]) {
      const glassX = sideSign * 0.84;
      const tiltZ = sideSign * 0.16;

      // Coluna A grossa na cor da carroceria grafite metálica e bem inclinada
      const aPillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 1.02, 0.12),
        darkGraphitePbrMat
      );
      aPillar.position.set(sideSign * 0.77, 1.75, 0.65);
      aPillar.rotation.x = -0.62;
      aPillar.rotation.z = tiltZ;
      suvGroup.add(aPillar);

      // Vidros laterais da primeira, segunda e terceira fileira
      const frontRowSideGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.68, 0.62),
        suvTintedGlassMat
      );
      frontRowSideGlass.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      frontRowSideGlass.rotation.z = -tiltZ;
      frontRowSideGlass.position.set(glassX, 1.75, -0.34);

      const thirdRowSideGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.58),
        suvTintedGlassMat
      );
      thirdRowSideGlass.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      thirdRowSideGlass.rotation.z = -tiltZ;
      thirdRowSideGlass.position.set(glassX, 1.74, -1.90);
      suvGroup.add(frontRowSideGlass, thirdRowSideGlass);

      // Coluna B larga estrutural na cor da carroceria e preto brilhante
      const bPillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.74, 0.22),
        darkGraphitePbrMat
      );
      bPillar.position.set(glassX, 1.76, -0.34);
      bPillar.rotation.z = tiltZ;

      // COLUNA C ESTILO HYUNDAI PALISADE: Coluna larga com a icônica placa inclinada em Cromado Acetinado
      const cPillarBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.74, 0.38),
        darkGraphitePbrMat
      );
      cPillarBody.position.set(glassX, 1.74, -1.30);
      cPillarBody.rotation.x = -0.28;
      cPillarBody.rotation.z = tiltZ;

      // Placa larga inclinada em cromado acetinado na Coluna C (assinatura lateral marcante do Palisade)
      const cPillarChromeAccent = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.72, 0.18),
        satinChromeMat
      );
      cPillarChromeAccent.position.set(glassX, 1.75, -1.26);
      cPillarChromeAccent.rotation.x = -0.28;
      cPillarChromeAccent.rotation.z = tiltZ;

      // Coluna D traseira larga na cor da carroceria acompanhando a inclinação de 35° do vigia traseiro
      const dPillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.72, 0.20),
        darkGraphitePbrMat
      );
      dPillar.position.set(glassX, 1.75, -2.52);
      dPillar.rotation.x = -0.61;
      dPillar.rotation.z = tiltZ;

      const roofSideRailBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.065, 2.74),
        darkGraphitePbrMat
      );
      roofSideRailBody.position.set(sideSign * 0.78, 2.10, -0.96);

      const topWindowChrome = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.03, 2.82),
        satinChromeMat
      );
      topWindowChrome.position.set(sideSign * 0.80, 2.08, -0.96);

      const beltlineChrome = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.032, 3.20),
        satinChromeMat
      );
      beltlineChrome.position.set(sideSign * 0.92, 1.42, -0.78);

      suvGroup.add(
        bPillar,
        cPillarBody,
        cPillarChromeAccent,
        dPillar,
        roofSideRailBody,
        topWindowChrome,
        beltlineChrome
      );

      // 6. CAIXAS DE RODA MARCADAS E ELEMENTOS DE SUSPENSÃO
      for (const archZ of [1.60, -1.62]) {
        const outerWheelArch = new THREE.Mesh(
          new THREE.TorusGeometry(0.55, 0.082, 18, 36, Math.PI),
          darkGraphitePbrMat
        );
        outerWheelArch.rotation.y = Math.PI / 2;
        outerWheelArch.position.set(sideSign * 1.02, 0.52, archZ);

        const innerArchLip = new THREE.Mesh(
          new THREE.TorusGeometry(0.52, 0.055, 14, 32, Math.PI),
          lowerCladdingMat
        );
        innerArchLip.rotation.y = Math.PI / 2;
        innerArchLip.position.set(sideSign * 1.045, 0.50, archZ);

        const shockStrut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.42, 12),
          satinChromeMat
        );
        shockStrut.position.set(sideSign * 0.78, 0.76, archZ);
        const coilSpring = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.065, 0.28, 16),
          glossBlackPillarMat
        );
        coilSpring.position.set(sideSign * 0.78, 0.80, archZ);

        suvGroup.add(outerWheelArch, innerArchLip, shockStrut, coilSpring);
      }

      const amberMarker = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.026, 0.16),
        amberSideMarkerMat
      );
      amberMarker.rotation.x = -0.52;
      amberMarker.position.set(sideSign * 1.09, 0.88, 2.02);
      suvGroup.add(amberMarker);

      for (const handleZ of [0.22, -0.84]) {
        const doorHandle = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.042, 0.23),
          satinChromeMat
        );
        doorHandle.position.set(sideSign * 1.05, 1.24, handleZ);
        suvGroup.add(doorHandle);
      }

      // Retrovisores laterais aerodinâmicos
      const mirrorGroup = new THREE.Group();
      const mirrorStalk = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.045, 0.06),
        glossBlackPillarMat
      );
      mirrorStalk.position.set(-sideSign * 0.08, -0.06, 0.02);
      mirrorStalk.rotation.z = sideSign * 0.35;

      const mirrorHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.15, 0.18),
        darkGraphitePbrMat
      );
      const mirrorGlassPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.23, 0.125, 0.02),
        chromeMat
      );
      mirrorGlassPlate.position.set(0, 0, -0.085);

      const mirrorLedTurnSignal = new THREE.Mesh(
        new THREE.BoxGeometry(0.265, 0.022, 0.09),
        ledDrlEmissiveMat
      );
      mirrorLedTurnSignal.position.set(0, 0.005, 0.055);

      mirrorGroup.add(mirrorStalk, mirrorHousing, mirrorGlassPlate, mirrorLedTurnSignal);
      mirrorGroup.position.set(sideSign * 1.12, 1.38, 0.56);
      mirrorGroup.rotation.y = -sideSign * 0.12;
      suvGroup.add(mirrorGroup);
    }

    // 7. GRADE FRONTAL CROMADA DE ALTO CONTRASTE (ESTILO PALISADE) E FACE FRONTAL EXTERNA
    // Posicionada a frontFasciaZ = 2.71m (0.05m à frente da face externa do capô/para-choque em Z = 2.66m), garantindo 100% de visibilidade
    const frontFasciaZ = 2.71;

    // Prata Cromado Brilhante de Alto Contraste (color: 0xe2e8f0, emissive: 0x222222, metalness: 0.8, roughness: 0.15)
    const brightChromePalisadeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x222222,
      metalness: 0.8,
      roughness: 0.15,
    });

    // Fundo recuado preto fosco profundo
    const matteBlackCavityMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.85,
      metalness: 0.1,
    });

    // Prata Acetinado Claro para o Skid Plate (color: 0xd1d5db)
    const lightSatinSilverMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.65,
      roughness: 0.25,
    });

    // Assinatura luminosa em LED branco puro (color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5)
    const pureWhiteLedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.5,
    });

    // Cavidade de ancoragem profunda em preto fosco conectando o motor à face frontal sem vazios
    const engineBayBacking = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.88, 0.12),
      matteBlackCavityMat
    );
    engineBayBacking.position.set(0, 0.94, frontFasciaZ - 0.05);

    // Fundo recuado da grade em preto fosco
    const grilleDarkCavity = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.66, 0.04),
      matteBlackCavityMat
    );
    grilleDarkCavity.position.set(0, 0.965, frontFasciaZ - 0.015);
    suvGroup.add(engineBayBacking, grilleDarkCavity);

    // Moldura espessa superior da grade em Prata Cromado Brilhante
    const grilleTopBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.64, 0.11, 0.06),
      brightChromePalisadeMat
    );
    grilleTopBar.position.set(0, 1.28, frontFasciaZ);

    // Moldura inferior da grade
    const grilleBottomBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.08, 0.06),
      brightChromePalisadeMat
    );
    grilleBottomBar.position.set(0, 0.65, frontFasciaZ + 0.005);
    suvGroup.add(grilleTopBar, grilleBottomBar);

    // Pilares laterais da moldura da grade
    for (const sideSign of [-1, 1]) {
      const grilleSidePillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.66, 0.06),
        brightChromePalisadeMat
      );
      grilleSidePillar.position.set(sideSign * 0.75, 0.965, frontFasciaZ);

      // Chanfros inferiores nos cantos da moldura
      const cornerChamfer = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.07, 0.06),
        brightChromePalisadeMat
      );
      cornerChamfer.position.set(sideSign * 0.70, 0.69, frontFasciaZ);
      cornerChamfer.rotation.z = sideSign * 0.42;
      suvGroup.add(grilleSidePillar, cornerChamfer);
    }

    // MALHA INTERNA 3D DE BLOCOS DE COLMEIA CROMADOS DE ALTO CONTRASTE (ESTILO PALISADE)
    // 5 fileiras de blocos em alto relevo brilhante sobre o fundo preto fosco
    const blockWidth = 0.096;
    const blockHeight = 0.064;
    const blockDepth = 0.040;
    const armorBlockGeo = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);

    const grilleTierYs = [0.73, 0.84, 0.95, 1.06, 1.17];
    for (let tier = 0; tier < grilleTierYs.length; tier++) {
      const yPos = grilleTierYs[tier];
      const isOffsetTier = tier % 2 !== 0;
      const count = isOffsetTier ? 8 : 9;
      const pitch = 0.142;
      const startX = -((count - 1) * pitch) / 2;

      for (let i = 0; i < count; i++) {
        const xPos = startX + i * pitch;
        if ((tier === 2 || tier === 3) && Math.abs(xPos) < 0.22) continue;

        const blockMesh = new THREE.Mesh(armorBlockGeo, brightChromePalisadeMat);
        blockMesh.position.set(xPos, yPos, frontFasciaZ + 0.015);
        suvGroup.add(blockMesh);
      }
    }

    // EMBLEMA OVAL CROMADO CENTRALIZADO NO MEIO DA GRADE
    const emblemGroup = new THREE.Group();
    const emblemOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.018, 16, 40),
      brightChromePalisadeMat
    );
    emblemOuterRing.scale.set(1.48, 0.92, 1.0);

    const emblemInnerBar1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.20, 0.026, 0.022),
      brightChromePalisadeMat
    );
    emblemInnerBar1.rotation.z = 0.26;

    const emblemInnerBar2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.024, 0.022),
      brightChromePalisadeMat
    );
    emblemInnerBar2.rotation.z = -0.32;

    const emblemBackingPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.01, 32),
      matteBlackCavityMat
    );
    emblemBackingPlate.rotation.x = Math.PI / 2;
    emblemBackingPlate.scale.set(1.45, 0.01, 0.90);
    emblemBackingPlate.position.set(0, 0, -0.01);

    emblemGroup.add(emblemBackingPlate, emblemOuterRing, emblemInnerBar1, emblemInnerBar2);
    emblemGroup.position.set(0, 1.06, frontFasciaZ + 0.035);
    suvGroup.add(emblemGroup);

    // 8. PARA-CHOQUE INFERIOR, SKID PLATE PROJETADO E PLACA EXECUTIVA
    // Protetor inferior (skid plate) em prata acetinado claro projetado levemente para fora
    const frontSkidPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.16, 0.08),
      lightSatinSilverMat
    );
    frontSkidPlate.position.set(0, 0.44, frontFasciaZ + 0.02);

    // Abertura de ar central
    const lowerIntakeGrille = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.14, 0.06),
      matteBlackCavityMat
    );
    lowerIntakeGrille.position.set(0, 0.56, frontFasciaZ);

    // Aletas horizontais da abertura central em acabamento prata claro
    for (let lr = 0; lr < 2; lr++) {
      const lowerSlat = new THREE.Mesh(
        new THREE.BoxGeometry(1.30, 0.018, 0.025),
        lightSatinSilverMat
      );
      lowerSlat.position.set(0, 0.53 + lr * 0.05, frontFasciaZ + 0.02);
      suvGroup.add(lowerSlat);
    }

    // Placa executiva preta/prata centralizada
    const licensePlateGroup = new THREE.Group();
    // Moldura preta da placa
    const plateFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.15, 0.025),
      glossBlackPillarMat
    );
    // Face interna da placa executiva
    const plateFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.125, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.2 })
    );
    plateFace.position.set(0, 0, 0.01);
    // Tarja superior estilo executivo
    const plateHeader = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.026, 0.012),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.3 })
    );
    plateHeader.position.set(0, 0.045, 0.012);
    // Caracteres em relevo prata cromado ("PL-3D-2026")
    const plateLetters = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.045, 0.014),
      brightChromePalisadeMat
    );
    plateLetters.position.set(0, -0.01, 0.014);

    licensePlateGroup.add(plateFrame, plateFace, plateHeader, plateLetters);
    licensePlateGroup.position.set(0, 0.46, frontFasciaZ + 0.055);
    suvGroup.add(frontSkidPlate, lowerIntakeGrille, licensePlateGroup);

    // 9. CONJUNTO ÓPTICO ILUMINADO VISÍVEL (FARÓIS E DRL ESTILO PALISADE)
    for (const sideSign of [-1, 1]) {
      // Caixa cromada visível dos faróis
      const headlightChromeHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.58, 0.06),
        brightChromePalisadeMat
      );
      headlightChromeHousing.position.set(sideSign * 0.84, 0.90, frontFasciaZ);

      // Cavidade interna escura de contraste
      const headlightInnerPocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.52, 0.03),
        matteBlackCavityMat
      );
      headlightInnerPocket.position.set(sideSign * 0.84, 0.90, frontFasciaZ + 0.01);

      // Andar Superior: Luzes diurnas horizontais em LED branco puro
      const upperLedBrow = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.045, 0.05),
        pureWhiteLedMat
      );
      upperLedBrow.position.set(sideSign * 0.88, 1.28, frontFasciaZ + 0.015);
      upperLedBrow.rotation.y = -sideSign * 0.16;

      const upperBrowChromeBezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.016, 0.05),
        brightChromePalisadeMat
      );
      upperBrowChromeBezel.position.set(sideSign * 0.88, 1.255, frontFasciaZ + 0.018);
      upperBrowChromeBezel.rotation.y = -sideSign * 0.16;

      // ASSINATURA LUMINOSA EM LED BRANCO PURO EM FORMATO DE BARRA VERTICAL CONTÍNUA (ESTILO PALISADE)
      const verticalDrlOuter = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.56, 0.04),
        pureWhiteLedMat
      );
      verticalDrlOuter.position.set(sideSign * 0.97, 0.90, frontFasciaZ + 0.025);

      const verticalDrlBottomHook = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.055, 0.04),
        pureWhiteLedMat
      );
      verticalDrlBottomHook.position.set(sideSign * 0.91, 0.64, frontFasciaZ + 0.025);

      // 2 BLOCOS DE PROJETORES DE FAROL DENTRO DA CAIXA CROMADA VISÍVEL
      for (const projY of [1.02, 0.82]) {
        // Moldura cilíndrica cromada do projetor
        const projectorBezel = new THREE.Mesh(
          new THREE.TorusGeometry(0.056, 0.010, 16, 32),
          brightChromePalisadeMat
        );
        projectorBezel.position.set(sideSign * 0.82, projY, frontFasciaZ + 0.025);

        // Núcleo emissivo de LED branco puro
        const projectorLensCore = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 18, 16),
          pureWhiteLedMat
        );
        projectorLensCore.position.set(sideSign * 0.82, projY, frontFasciaZ + 0.022);

        // Anel de cristal óptico lapidado
        const projectorCrystalRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.048, 0.006, 12, 24),
          opticalCrystalLensMat
        );
        projectorCrystalRing.position.set(sideSign * 0.82, projY, frontFasciaZ + 0.028);

        suvGroup.add(projectorBezel, projectorLensCore, projectorCrystalRing);
      }

      // Lente externa de cristal transparente cobrindo o bloco
      const headlightGlassCover = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.56, 0.015),
        opticalCrystalLensMat
      );
      headlightGlassCover.position.set(sideSign * 0.84, 0.90, frontFasciaZ + 0.035);

      // Luz real projetada para a frente pelo conjunto óptico
      const headlightRealLight = new THREE.PointLight(0xf8fafc, 3.2, 9.0, 1.4);
      headlightRealLight.position.set(sideSign * 0.88, 0.90, frontFasciaZ + 0.25);

      suvGroup.add(
        headlightChromeHousing,
        headlightInnerPocket,
        upperLedBrow,
        upperBrowChromeBezel,
        verticalDrlOuter,
        verticalDrlBottomHook,
        headlightGlassCover,
        headlightRealLight
      );
    }

    // 9. LANTERNAS TRASEIRAS EM LED TRANSLÚCIDO E BARRA DE LUZ HORIZONTAL
    const rearFasciaZ = -2.72;
    const rearTaillightMat = new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 3.5,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    });

    for (const sideSign of [-1, 1]) {
      const rearTaillight = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.48, 0.09),
        rearTaillightMat
      );
      rearTaillight.position.set(sideSign * 0.88, 1.08, rearFasciaZ);
      suvGroup.add(rearTaillight);

      for (const tipOffset of [-0.08, 0.08]) {
        const exhaustTip = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.14, 18),
          chromeMat
        );
        exhaustTip.rotation.x = Math.PI / 2;
        exhaustTip.position.set(sideSign * 0.68 + tipOffset, 0.46, rearFasciaZ - 0.03);
        suvGroup.add(exhaustTip);
      }
    }

    // Barra de luz LED contínua conectando as duas lanternas traseiras na tampa do porta-malas
    const fullWidthTailLightBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.58, 0.032, 0.045),
      rearTaillightMat
    );
    fullWidthTailLightBar.position.set(0, 1.28, rearFasciaZ + 0.02);
    suvGroup.add(fullWidthTailLightBar);

    const rearSkidPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.16, 0.12),
      satinChromeMat
    );
    rearSkidPlate.position.set(0, 0.50, rearFasciaZ);
    suvGroup.add(rearSkidPlate);

    // 10. RODAS DIAMANTADAS DE 22", PNEUS LARGOS E PINÇAS DE FREIO VERMELHAS VISÍVEIS
    const tireRubberMat = new THREE.MeshStandardMaterial({
      color: 0x121417,
      roughness: 0.76,
      metalness: 0.05,
    });
    const tireTreadBlockMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d10,
      roughness: 0.85,
      metalness: 0.04,
    });
    const brakeDiscMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.88,
    });
    // Pinças esportivas em vermelho brilhante (High-Gloss Racing Red)
    const sportRedBrakeCaliperMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.15,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    });

    const wheelRadius = 0.48;
    const tireWidth = 0.34;
    const wheelPositions: [number, number, number][] = [
      [-1.04, wheelRadius, 1.60],
      [1.04, wheelRadius, 1.60],
      [-1.04, wheelRadius, -1.62],
      [1.04, wheelRadius, -1.62],
    ];

    for (const [wx, wy, wz] of wheelPositions) {
      const wheelGroup = new THREE.Group();
      const isRightSide = wx > 0;
      const outSign = isRightSide ? 1 : -1;

      const tireCarcass = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius - 0.012, wheelRadius - 0.012, tireWidth, 40),
        tireRubberMat
      );
      tireCarcass.rotation.z = Math.PI / 2;
      wheelGroup.add(tireCarcass);

      for (const sideFace of [-1, 1]) {
        const sidewallBulge = new THREE.Mesh(
          new THREE.TorusGeometry(wheelRadius * 0.84, 0.072, 16, 40),
          tireRubberMat
        );
        sidewallBulge.rotation.y = Math.PI / 2;
        sidewallBulge.position.x = sideFace * (tireWidth * 0.36);
        wheelGroup.add(sidewallBulge);
      }

      const numTreadBlocks = 28;
      for (let tb = 0; tb < numTreadBlocks; tb++) {
        const angle = (tb / numTreadBlocks) * Math.PI * 2;
        const treadBlock = new THREE.Mesh(
          new THREE.BoxGeometry(tireWidth * 0.92, 0.022, 0.068),
          tireTreadBlockMat
        );
        treadBlock.position.set(
          0,
          Math.cos(angle) * (wheelRadius - 0.004),
          Math.sin(angle) * (wheelRadius - 0.004)
        );
        treadBlock.rotation.x = -angle;
        treadBlock.rotation.y = tb % 2 === 0 ? 0.14 : -0.14;
        wheelGroup.add(treadBlock);
      }

      const innerRimBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius * 0.73, wheelRadius * 0.73, tireWidth * 0.94, 36),
        glossBlackPillarMat
      );
      innerRimBarrel.rotation.z = Math.PI / 2;

      // Disco de freio perfurado e ventilado
      const brakeRotor = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius * 0.58, wheelRadius * 0.58, 0.038, 32),
        brakeDiscMat
      );
      brakeRotor.rotation.z = Math.PI / 2;
      brakeRotor.position.x = outSign * 0.04;

      // Pinça de freio esportiva vermelha bem visível entre os raios
      const redBrakeCaliper = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.24, 0.14),
        sportRedBrakeCaliperMat
      );
      redBrakeCaliper.position.set(outSign * 0.065, 0.10, -wheelRadius * 0.36);

      const outerDiamondLip = new THREE.Mesh(
        new THREE.TorusGeometry(wheelRadius * 0.72, 0.024, 18, 40),
        chromeMat
      );
      outerDiamondLip.rotation.y = Math.PI / 2;
      outerDiamondLip.position.x = outSign * (tireWidth * 0.46);

      // Aros diamantados de 10 raios duplos (20 raios pareados em 10 lâminas duplas)
      const numPairs = 10;
      for (let p = 0; p < numPairs; p++) {
        const pairBaseAngle = (p / numPairs) * Math.PI * 2;
        for (const spokeOffset of [-0.045, 0.045]) {
          const spokeAngle = pairBaseAngle + spokeOffset;
          // Lâmina diamantada frontal cromada
          const spokeMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.026, wheelRadius * 0.69, 0.034),
            chromeMat
          );
          spokeMesh.position.set(
            outSign * (tireWidth * 0.44),
            Math.cos(spokeAngle) * (wheelRadius * 0.36),
            Math.sin(spokeAngle) * (wheelRadius * 0.36)
          );
          spokeMesh.rotation.x = spokeAngle;
          spokeMesh.rotation.z = outSign * (spokeOffset > 0 ? 0.06 : -0.06);

          // Pockets internos de contraste em titânio escuro
          const innerPocket = new THREE.Mesh(
            new THREE.BoxGeometry(0.020, wheelRadius * 0.64, 0.022),
            darkChromeGrilleMat
          );
          innerPocket.position.set(
            outSign * (tireWidth * 0.41),
            Math.cos(spokeAngle) * (wheelRadius * 0.35),
            Math.sin(spokeAngle) * (wheelRadius * 0.35)
          );
          innerPocket.rotation.x = spokeAngle;

          wheelGroup.add(spokeMesh, innerPocket);
        }
      }

      const centerHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.095, tireWidth * 0.96, 24),
        chromeMat
      );
      centerHub.rotation.z = Math.PI / 2;

      wheelGroup.add(innerRimBarrel, brakeRotor, redBrakeCaliper, outerDiamondLip, centerHub);
      wheelGroup.position.set(wx, wy, wz);
      suvGroup.add(wheelGroup);
    }

    const suvContactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.85, 5.85),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      })
    );
    suvContactShadow.rotation.x = -Math.PI / 2;
    suvContactShadow.position.set(0, 0.008, 0);
    suvGroup.add(suvContactShadow);

    return suvGroup;
  }

  const garageSuvContainer = new THREE.Group();
  garageSuvContainer.name = 'garageSuvContainer';
  // Centralizado na vaga esquerda da Garagem (15.6m x 12.8m) com folga ampla das paredes e da Caixa de Ferramentas
  garageSuvContainer.position.set(-3.75, 0, -0.45);
  garageSuvContainer.rotation.y = 0.24;

  const luxurySuvGroup = createFullSizeLuxurySUV();
  garageSuvContainer.add(luxurySuvGroup);

  const garageSuvGlbAnchor = new THREE.Group();
  garageSuvGlbAnchor.name = 'garageSuvGlbAnchor';
  garageSuvGlbAnchor.visible = false;
  garageSuvContainer.add(garageSuvGlbAnchor);

  const suvGlbContactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, 5.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  suvGlbContactShadow.rotation.x = -Math.PI / 2;
  suvGlbContactShadow.position.set(0, 0.006, 0);
  suvGlbContactShadow.visible = false;
  garageSuvContainer.add(suvGlbContactShadow);

  const { loader: garageSuvGltfLoader } = createConfiguredGLTFLoader();
  let garageSuvGlbModel: THREE.Group | null = null;

  const disposeGarageSuvGlbResources = (rootObj: THREE.Object3D) => {
    rootObj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose?.();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m?.dispose?.();
      }
    });
  };

  const upgradeSuvMaterialToAutomotiveGloss = (
    origMat: THREE.Material,
    meshName: string
  ): THREE.Material => {
    const label = `${meshName} ${origMat.name || ''}`.toLowerCase();
    const isRubberOrMatte =
      /(tire|tyre|pneu|rubber|borracha|tread|underbody|chassis|interior|seat|banco|carpet|fabric|cloth|mudflap|brake_pad|trim_matte|plastic_matte|vent_matte)/i.test(
        label
      );
    const isGlass =
      /(glass|window|vidro|windshield|para.?brisa|sunroof|teto_solar)/i.test(label) ||
      (origMat.transparent && origMat.opacity < 0.85);
    const isLightOrEmissive =
      /(headlight|taillight|light|lamp|farol|lanterna|led|drl|turn_signal|brake_light|glow|emissive)/i.test(
        label
      );
    const isChromeOrAlloy =
      /(chrome|cromo|rim|wheel|roda|alloy|badge|logo|emblem|exhaust|mirror_glass|caliper)/i.test(
        label
      );

    const std = origMat as THREE.MeshStandardMaterial;
    const phys = origMat as THREE.MeshPhysicalMaterial;
    const hasRoughnessMap = Boolean(std.roughnessMap);
    const hasMetalnessMap = Boolean(std.metalnessMap);
    const attenuatedNormalScale = new THREE.Vector2(0.15, 0.15);
    const zeroClearcoatNormalScale = new THREE.Vector2(0, 0);

    // Garante sombreamento liso (flatShading = false) e elimina qualquer relevo/bolha excessivo
    if ('flatShading' in std) {
      std.flatShading = false;
    }
    if (std.bumpMap && typeof std.bumpScale === 'number') {
      std.bumpScale = Math.min(std.bumpScale, 0.004);
    }

    if (isRubberOrMatte) {
      if (std.isMeshStandardMaterial) {
        if (!hasRoughnessMap) {
          std.roughness = Math.max(std.roughness ?? 0.78, 0.74);
        }
        if (std.normalMap) {
          std.normalScale = new THREE.Vector2(0.18, 0.18);
        }
        std.envMapIntensity = Math.min(std.envMapIntensity ?? 0.65, 0.65);
        std.needsUpdate = true;
      }
      return origMat;
    }

    if (isLightOrEmissive) {
      if (std.isMeshStandardMaterial) {
        if (!hasRoughnessMap) {
          std.roughness = Math.max(std.roughness ?? 0.22, 0.18);
        }
        if (std.normalMap) {
          std.normalScale = new THREE.Vector2(0.12, 0.12);
        }
        std.envMapIntensity = 0.85;
        if (phys.isMeshPhysicalMaterial) {
          phys.clearcoat = 0.45;
          phys.clearcoatRoughness = 0.20;
          phys.clearcoatNormalMap = null;
          phys.clearcoatNormalScale = zeroClearcoatNormalScale.clone();
        }
        std.needsUpdate = true;
      }
      return origMat;
    }

    if (isGlass) {
      if (phys.isMeshPhysicalMaterial) {
        phys.clearcoat = 0.48;
        phys.clearcoatRoughness = 0.16;
        phys.clearcoatNormalMap = null;
        phys.clearcoatNormalScale = zeroClearcoatNormalScale.clone();
        if (phys.normalMap) {
          phys.normalScale = new THREE.Vector2(0.06, 0.06);
        }
        if (!hasRoughnessMap) {
          phys.roughness = Math.max(phys.roughness ?? 0.14, 0.12);
        }
        phys.envMapIntensity = 0.88;
        phys.flatShading = false;
        phys.needsUpdate = true;
        return phys;
      }
      const glassMat = new THREE.MeshPhysicalMaterial({
        name: origMat.name,
        color: std.color ? std.color.clone() : new THREE.Color(0x1f2d3a),
        map: std.map ?? null,
        roughnessMap: std.roughnessMap ?? null,
        metalnessMap: std.metalnessMap ?? null,
        transparent: true,
        opacity: origMat.transparent ? Math.min(origMat.opacity, 0.50) : 0.44,
        roughness: hasRoughnessMap ? Math.max(std.roughness ?? 1.0, 0.90) : 0.14,
        metalness: hasMetalnessMap ? (std.metalness ?? 1.0) : 0.08,
        clearcoat: 0.48,
        clearcoatRoughness: 0.16,
        clearcoatNormalMap: null,
        clearcoatNormalScale: zeroClearcoatNormalScale.clone(),
        reflectivity: 0.72,
        envMapIntensity: 0.88,
        flatShading: false,
        side: origMat.side,
      });
      origMat.dispose?.();
      return glassMat;
    }

    if (isChromeOrAlloy) {
      const targetAlloyRoughness = hasRoughnessMap
        ? Math.max(std.roughness ?? 1.0, 0.92)
        : Math.max(std.roughness ?? 0.24, 0.22);
      const targetAlloyMetalness = hasMetalnessMap
        ? (std.metalness ?? 1.0)
        : Math.max(std.metalness ?? 0.78, 0.75);
      if (phys.isMeshPhysicalMaterial) {
        phys.clearcoat = 0.45;
        phys.clearcoatRoughness = 0.20;
        phys.clearcoatNormalMap = null;
        phys.clearcoatNormalScale = zeroClearcoatNormalScale.clone();
        if (phys.normalMap) {
          phys.normalScale = new THREE.Vector2(0.14, 0.14);
        }
        phys.roughness = targetAlloyRoughness;
        phys.metalness = targetAlloyMetalness;
        phys.envMapIntensity = 0.88;
        phys.flatShading = false;
        phys.needsUpdate = true;
        return phys;
      }
      const chromeUpgrade = new THREE.MeshPhysicalMaterial({
        name: origMat.name,
        color: std.color ? std.color.clone() : new THREE.Color(0xdbe2ea),
        map: std.map ?? null,
        normalMap: std.normalMap ?? null,
        normalScale: std.normalMap ? new THREE.Vector2(0.14, 0.14) : new THREE.Vector2(0, 0),
        roughnessMap: std.roughnessMap ?? null,
        metalnessMap: std.metalnessMap ?? null,
        aoMap: std.aoMap ?? null,
        aoMapIntensity: std.aoMapIntensity ?? 1.0,
        roughness: targetAlloyRoughness,
        metalness: targetAlloyMetalness,
        clearcoat: 0.45,
        clearcoatRoughness: 0.20,
        clearcoatNormalMap: null,
        clearcoatNormalScale: zeroClearcoatNormalScale.clone(),
        reflectivity: 0.76,
        envMapIntensity: 0.88,
        flatShading: false,
        vertexColors: std.vertexColors ?? false,
        side: origMat.side,
      });
      origMat.dispose?.();
      return chromeUpgrade;
    }

    // Lataria / malha unificada do SUV .GLB: preserva fielmente roughnessMap/metalnessMap originais,
    // atenua normalScale (0.15) e zera clearcoatNormalScale para eliminar aspecto de plástico/bolhas no para-brisa e chapas
    const baseColor = std.color ? std.color.clone() : new THREE.Color(0xffffff);
    const targetRoughness = hasRoughnessMap
      ? Math.max(std.roughness ?? 1.0, 0.94)
      : Math.max(std.roughness ?? 0.36, 0.32);
    const targetMetalness = hasMetalnessMap
      ? (std.metalness ?? 1.0)
      : THREE.MathUtils.clamp(std.metalness ?? 0.20, 0.08, 0.28);

    if (phys.isMeshPhysicalMaterial) {
      phys.clearcoat = 0.42;
      phys.clearcoatRoughness = 0.24;
      phys.clearcoatNormalMap = null;
      phys.clearcoatNormalScale = zeroClearcoatNormalScale.clone();
      if (phys.normalMap) {
        phys.normalScale = attenuatedNormalScale.clone();
      }
      phys.roughness = targetRoughness;
      phys.metalness = targetMetalness;
      phys.reflectivity = 0.68;
      phys.envMapIntensity = 0.80;
      phys.flatShading = false;
      phys.needsUpdate = true;
      return phys;
    }

    const carPaintMat = new THREE.MeshPhysicalMaterial({
      name: origMat.name,
      color: baseColor,
      map: std.map ?? null,
      normalMap: std.normalMap ?? null,
      normalScale: std.normalMap ? attenuatedNormalScale.clone() : new THREE.Vector2(0, 0),
      bumpMap: std.bumpMap ?? null,
      bumpScale: std.bumpMap ? Math.min(std.bumpScale ?? 0.004, 0.004) : 0,
      roughnessMap: std.roughnessMap ?? null,
      metalnessMap: std.metalnessMap ?? null,
      aoMap: std.aoMap ?? null,
      aoMapIntensity: std.aoMapIntensity ?? 1.0,
      alphaMap: std.alphaMap ?? null,
      emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
      emissiveMap: std.emissiveMap ?? null,
      emissiveIntensity: std.emissiveIntensity ?? 1.0,
      roughness: targetRoughness,
      metalness: targetMetalness,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      clearcoatNormalMap: null,
      clearcoatNormalScale: zeroClearcoatNormalScale.clone(),
      reflectivity: 0.68,
      envMapIntensity: 0.80,
      flatShading: false,
      transparent: origMat.transparent,
      opacity: origMat.opacity,
      vertexColors: std.vertexColors ?? false,
      side: origMat.side,
    });
    origMat.dispose?.();
    return carPaintMat;
  };

  const isEmbeddedShadowPlaneMesh = (
    mesh: THREE.Mesh,
    modelRoot: THREE.Object3D,
    initialBox: THREE.Box3,
    initialSize: THREE.Vector3
  ): boolean => {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const matNames = mats
      .filter((m): m is THREE.Material => Boolean(m))
      .map((m) => m.name || '')
      .join(' ');

    const ancestorNames: string[] = [];
    let cur: THREE.Object3D | null = mesh;
    while (cur && cur !== modelRoot) {
      if (cur.name) ancestorNames.push(cur.name);
      cur = cur.parent;
    }
    const ownAndParentLabel = `${mesh.name || ''} ${mesh.parent?.name || ''}`.trim();
    const fullLabel = `${ancestorNames.join(' ')} ${matNames}`.trim();

    const meshBox = new THREE.Box3().setFromObject(mesh);
    if (meshBox.isEmpty()) return false;
    const meshSize = new THREE.Vector3();
    meshBox.getSize(meshSize);

    const modelHeight = Math.max(initialSize.y, 1e-4);
    const modelMaxHoriz = Math.max(initialSize.x, initialSize.z, 1e-4);
    const modelMinHoriz = Math.min(initialSize.x, initialSize.z);
    const isFlatHoriz = meshSize.y <= modelHeight * 0.09 + 1e-4;
    const isNearGround = meshBox.max.y <= initialBox.min.y + modelHeight * 0.18 + 1e-4;

    // 1. Nomes explícitos de plano de sombra/chão embutido (ex.: Plane_0, Plane, ShadowPlane, Ground_Shadow, AO_Plane)
    const isExplicitShadowName =
      /(shadow|sombra|ground[_\-\s.]?ao|ao[_\-\s.]?plane|drop[_\-\s.]?shadow|baked[_\-\s.]?shadow|backdrop|floor[_\-\s.]?plane|ground[_\-\s.]?plane)/i.test(
        fullLabel
      );
    if (isExplicitShadowName && isFlatHoriz && isNearGround) {
      return true;
    }

    const isPlaneNodeName =
      /(^|[_\-\s.])plane([_\-\s.]?\d+)?($|[_\-\s.])/i.test(ownAndParentLabel) ||
      ancestorNames.some((n) => /^plane([_\-\s.]?\d+)?$/i.test(n.trim())) ||
      /^plane([_\-\s.]?\d+)?$/i.test(matNames.trim());
    if (isPlaneNodeName && isFlatHoriz && isNearGround) {
      return true;
    }

    // 2. Detecção geométrica de quad de sombra rente ao solo mesmo quando o nó é genérico (ex.: Object_2)
    const posAttr = mesh.geometry?.getAttribute('position');
    const idxAttr = mesh.geometry?.getIndex();
    const triCount = idxAttr ? idxAttr.count / 3 : posAttr ? posAttr.count / 3 : 999;
    const hasAlphaOrShadowMat = mats.some((m) => {
      if (!m) return false;
      const std = m as THREE.MeshStandardMaterial;
      return Boolean(m.transparent || std.alphaMap || (typeof m.opacity === 'number' && m.opacity < 0.98));
    });
    const isVeryFlatBottomQuad =
      meshSize.y <= modelHeight * 0.035 + 1e-4 &&
      meshBox.max.y <= initialBox.min.y + modelHeight * 0.08 + 1e-4 &&
      Math.max(meshSize.x, meshSize.z) >= modelMaxHoriz * 0.48 &&
      Math.min(meshSize.x, meshSize.z) >= modelMinHoriz * 0.42 &&
      (triCount <= 12 || hasAlphaOrShadowMat);

    return isVeryFlatBottomQuad;
  };

  const computeVisibleVehicleBox = (
    root: THREE.Object3D,
    predicate?: (mesh: THREE.Mesh) => boolean
  ): THREE.Box3 => {
    const box = new THREE.Box3();
    const tempBox = new THREE.Box3();
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      // Ignora malhas ocultas (como planos de sombra embutidos Plane_0) e qualquer descendente oculto
      let p: THREE.Object3D | null = mesh;
      while (p) {
        if (!p.visible) return;
        if (p === root) break;
        p = p.parent;
      }
      if (predicate && !predicate(mesh)) return;
      tempBox.setFromObject(mesh);
      if (!tempBox.isEmpty()) {
        box.union(tempBox);
      }
    });
    return box;
  };

  const preserveOriginalVehiclePbrMaterial = (
    mat: THREE.Material,
    meshName: string
  ): { isTransparentGlass: boolean } => {
    const label = `${meshName} ${mat.name || ''}`.toLowerCase();
    const std = mat as THREE.MeshStandardMaterial;
    const phys = mat as THREE.MeshPhysicalMaterial;
    const isGlass =
      /(glass|window|vidro|windshield|para.?brisa|sunroof|teto_solar|lens|headlight_glass|taillight_glass)/i.test(
        label
      ) ||
      Boolean(mat.transparent && mat.opacity < 0.88) ||
      Boolean(phys.isMeshPhysicalMaterial && typeof phys.transmission === 'number' && phys.transmission > 0.05);
    const isRubberOrMatte =
      /(tire|tyre|pneu|rubber|borracha|tread|underbody|chassis|interior|seat|banco|carpet|fabric|cloth|alcantara|leather|couro|plastic_matte)/i.test(
        label
      );

    // Preserva 100% dos materiais PBR originais (vidros, faróis, pneus e pintura com clearcoat)
    // aplicando apenas calibração leve de envMapIntensity para reflexos fiéis na garagem
    if (std.isMeshStandardMaterial) {
      if (isRubberOrMatte) {
        std.envMapIntensity = Math.min(std.envMapIntensity ?? 0.75, 0.85);
      } else if (isGlass || (phys.isMeshPhysicalMaterial && (phys.clearcoat ?? 0) > 0.05)) {
        std.envMapIntensity = Math.max(std.envMapIntensity ?? 1.0, 1.15);
      } else {
        std.envMapIntensity = Math.max(std.envMapIntensity ?? 1.0, 1.05);
      }
      std.needsUpdate = true;
    }

    return { isTransparentGlass: isGlass && Boolean(mat.transparent || (phys.transmission ?? 0) > 0.05) };
  };

  const loadGarageSuvGLB = async (url: string): Promise<void> => {
    const gltf = await loadGltfWithDracoFallback(
      garageSuvGltfLoader,
      url,
      'Veículo da Garagem (.GLB)'
    );
    const model = gltf.scene;
    if (!model) {
      throw new Error('Arquivo .GLB do veículo da Garagem sem cena válida.');
    }

    if (garageSuvGlbModel) {
      garageSuvGlbAnchor.remove(garageSuvGlbModel);
      disposeGarageSuvGlbResources(garageSuvGlbModel);
      garageSuvGlbModel = null;
    }

    // Normaliza transformação inicial para medir planos de sombra embutidos com precisão
    model.position.set(0, 0, 0);
    model.rotation.set(0, 0, 0);
    model.scale.set(1, 1, 1);
    model.updateMatrixWorld(true);

    const initialBox = new THREE.Box3().setFromObject(model);
    const initialSize = new THREE.Vector3();
    initialBox.getSize(initialSize);

    // 1. Oculta automaticamente planos de sombra/palcos/fundos de estúdio embutidos (Plane_0, Backdrop, Floor, etc.)
    // e malhas auxiliares desproporcionais que distorcem a Box3 e encolhem o veículo para miniatura
    const distinctMaterials = new Set<THREE.Material>();
    const candidateMeshEntries: Array<{ mesh: THREE.Mesh; maxHoriz: number; label: string }> = [];
    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (isEmbeddedShadowPlaneMesh(mesh, model, initialBox, initialSize)) {
        mesh.visible = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        return;
      }
      const mBox = new THREE.Box3().setFromObject(mesh);
      const mSize = new THREE.Vector3();
      mBox.getSize(mSize);
      const maxHoriz = Math.max(mSize.x, mSize.z);
      const mLabel = `${mesh.name || ''} ${mesh.parent?.name || ''}`.toLowerCase();
      const isStudioHelperName =
        /(backdrop|studio|stage|skybox|skydome|environment|floor|ground|pedestal|turntable|grid|camera|light_box)/i.test(
          mLabel
        );
      if (isStudioHelperName && (mSize.y <= initialSize.y * 0.14 || maxHoriz >= Math.max(initialSize.x, initialSize.z) * 0.72)) {
        mesh.visible = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        return;
      }
      candidateMeshEntries.push({ mesh, maxHoriz, label: mLabel });
    });

    // Filtra qualquer outlier de palco/fundo gigante (> 3.2x o porte das demais malhas do veículo)
    if (candidateMeshEntries.length >= 4) {
      const sortedSpans = candidateMeshEntries.map((e) => e.maxHoriz).sort((a, b) => a - b);
      const p85Span = sortedSpans[Math.min(sortedSpans.length - 1, Math.floor(sortedSpans.length * 0.85))];
      if (p85Span > 1e-4) {
        for (const entry of candidateMeshEntries) {
          if (entry.maxHoriz > p85Span * 3.2) {
            entry.mesh.visible = false;
            entry.mesh.castShadow = false;
            entry.mesh.receiveShadow = false;
          }
        }
      }
    }

    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m) distinctMaterials.add(m);
      }
    });

    const isMultiMaterialVehicle = distinctMaterials.size > 1;

    // 2. Preserva integralmente os materiais PBR originais em veículos multimateriais (ex.: Porsche);
    // mantém o upgrade legado apenas se a malha inteira possuir um único material unificado.
    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible) return;
      if (mesh.geometry && !mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
      if (isMultiMaterialVehicle) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        let isTransparentGlassMesh = false;
        for (const m of mats) {
          if (!m) continue;
          const info = preserveOriginalVehiclePbrMaterial(m, mesh.name || '');
          if (info.isTransparentGlass) {
            isTransparentGlassMesh = true;
          }
        }
        mesh.castShadow = !isTransparentGlassMesh;
        mesh.receiveShadow = true;
      } else {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.geometry && mesh.geometry.index) {
          mesh.geometry.computeVertexNormals();
        }
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) =>
            upgradeSuvMaterialToAutomotiveGloss(m, mesh.name || '')
          );
        } else if (mesh.material) {
          mesh.material = upgradeSuvMaterialToAutomotiveGloss(mesh.material, mesh.name || '');
        }
      }
    });

    // 3. Escala Realista via Box3: alinha comprimento no eixo Z e redimensiona proporcionalmente
    // para 4.80m de comprimento (altura ~1.65m em SUV Porsche, proporcional ao Paulão de ~1.75m)
    let rawBox = computeVisibleVehicleBox(model);
    if (rawBox.isEmpty()) {
      rawBox = new THREE.Box3().setFromObject(model);
    }
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    if (rawSize.x > rawSize.z * 1.12) {
      model.rotation.y = Math.PI / 2;
      model.updateMatrixWorld(true);
      rawBox = computeVisibleVehicleBox(model);
      if (rawBox.isEmpty()) {
        rawBox = new THREE.Box3().setFromObject(model);
      }
      rawBox.getSize(rawSize);
    }

    const TARGET_PORSCHE_LENGTH_M = 4.8;
    const TARGET_SUV_MIN_HEIGHT_M = 1.62;
    const longestHorizontal = Math.max(rawSize.x, rawSize.z);
    let uniformScale = longestHorizontal > 1e-4 ? TARGET_PORSCHE_LENGTH_M / longestHorizontal : 1.0;

    // Garante proporção realista de SUV (altura ~1.65m) caso algum detalhe horizontal reduza demais a altura
    const projectedHeight = rawSize.y * uniformScale;
    if (rawSize.y > 1e-4 && projectedHeight < 1.38 && rawSize.y / Math.max(longestHorizontal, 1e-4) >= 0.28) {
      const heightDrivenScale = TARGET_SUV_MIN_HEIGHT_M / rawSize.y;
      const maxSafeLengthScale = 5.1 / Math.max(longestHorizontal, 1e-4);
      uniformScale = Math.min(Math.max(uniformScale, heightDrivenScale), maxSafeLengthScale);
    }

    model.scale.setScalar(uniformScale);
    model.updateMatrixWorld(true);

    // 4. Assentamento Exato no Piso (y = 0): recalcula a Box3 após a nova escala e aplica
    // model.position.y -= box.min.y para que os 4 pneus toquem exatamente o piso sem flutuar nem afundar
    let scaledBox = computeVisibleVehicleBox(model);
    if (scaledBox.isEmpty()) {
      scaledBox = new THREE.Box3().setFromObject(model);
    }
    const scaledCenter = new THREE.Vector3();
    const scaledSize = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    scaledBox.getSize(scaledSize);

    model.position.x -= scaledCenter.x;
    model.position.z -= scaledCenter.z;
    model.position.y -= scaledBox.min.y;
    model.updateMatrixWorld(true);

    // Segunda verificação de precisão sub-milimétrica garantindo box.min.y === 0
    const verifyBox = computeVisibleVehicleBox(model);
    if (!verifyBox.isEmpty() && Math.abs(verifyBox.min.y) > 1e-4) {
      model.position.y -= verifyBox.min.y;
      model.updateMatrixWorld(true);
    }

    suvGlbContactShadow.scale.set(
      Math.max(0.75, (scaledSize.x * 1.15) / 2.85),
      Math.max(0.75, (scaledSize.z * 1.06) / 5.4),
      1
    );
    suvGlbContactShadow.visible = true;

    garageSuvGlbModel = model;
    garageSuvGlbAnchor.add(model);
    garageSuvGlbAnchor.visible = true;
    luxurySuvGroup.visible = false;

    // 5. Posicionamento seguro na vaga da Garagem (centralizado, sem colidir com paredes nem bloquear a Caixa de Ferramentas)
    garageSuvContainer.position.set(-3.75, 0, -0.45);
    garageSuvContainer.rotation.y = 0.24;
    garageSuvContainer.updateMatrixWorld(true);

    const worldVehicleBox = computeVisibleVehicleBox(garageSuvGlbAnchor);
    if (!worldVehicleBox.isEmpty()) {
      // Garante folga mínima de 0.75m das paredes (-7.8..+7.8, -6.4..+6.4) e >= 1.6m da área da bancada/Caixa 3D (x >= 0.1)
      const minAllowedX = -garageW / 2 + 0.75;
      const maxAllowedX = -1.45;
      const minAllowedZ = -garageD / 2 + 0.85;
      const maxAllowedZ = garageD / 2 - 0.95;
      if (worldVehicleBox.min.x < minAllowedX) {
        garageSuvContainer.position.x += minAllowedX - worldVehicleBox.min.x;
      } else if (worldVehicleBox.max.x > maxAllowedX) {
        garageSuvContainer.position.x -= worldVehicleBox.max.x - maxAllowedX;
      }
      if (worldVehicleBox.min.z < minAllowedZ) {
        garageSuvContainer.position.z += minAllowedZ - worldVehicleBox.min.z;
      } else if (worldVehicleBox.max.z > maxAllowedZ) {
        garageSuvContainer.position.z -= worldVehicleBox.max.z - maxAllowedZ;
      }
      garageSuvContainer.updateMatrixWorld(true);
    }

    const updatedVehicleWorldBox = computeVisibleVehicleBox(garageSuvGlbAnchor);
    const garageCarTarget = interactiveTargetsByEnv.garage?.find(
      (t) => t.id === 'garage_luxury_fullsize_suv'
    );
    if (garageCarTarget && !updatedVehicleWorldBox.isEmpty()) {
      garageCarTarget.box = updatedVehicleWorldBox.clone();
      garageCarTarget.object3D = garageSuvGlbAnchor;
    }

    // Atualiza o colisor físico do veículo na Garagem para refletir o novo porte de 4.80m
    if (furnitureCollidersByEnv.garage && !updatedVehicleWorldBox.isEmpty()) {
      const rebuiltGarageFurnitureColliders: THREE.Box3[] = [];
      const tireBox = new THREE.Box3().setFromObject(tireRackGroup);
      if (!tireBox.isEmpty() && tireBox.max.y >= 0.04 && tireBox.min.y <= 1.35) {
        rebuiltGarageFurnitureColliders.push(tireBox);
      }
      rebuiltGarageFurnitureColliders.push(updatedVehicleWorldBox.clone());
      furnitureCollidersByEnv.garage = rebuiltGarageFurnitureColliders;
    }
  };

  const isGarageSuvGLBLoaded = () => Boolean(garageSuvGlbModel);

  // Restaura o carro padrão anterior da Garagem (vidros nítidos e lataria limpa),
  // limpando qualquer SUV .GLB antigo salvo no cache; a importação .GLB segue opcional sob demanda.
  luxurySuvGroup.visible = true;
  garageSuvGlbAnchor.visible = false;
  deleteGarageSuvGlbFromIndexedDB().catch(() => {});

  garageMoveis.add(tireRackGroup, garageSuvContainer);
  rootGroup.add(garageGroup);

  // ===========================================================================
  // ENVIRONMENT 5: QUINTAL / ÁREA GOURMET (DESIGN DE LUXO E AMPLIAÇÃO DO PISO)
  // - Sem árvores low-poly/arredondadas no cenário (horizonte limpo e sofisticado).
  // - Área principal do piso demarcado (onde o porcelanato/resina é aplicado) e limites de
  //   caminhada do personagem significativamente ampliados (38.0m x 32.0m = 1.216 m²).
  // - Piscina Profunda e Lazer: Bacia 3D com profundidade real escavada (paredes internas
  //   de azulejos/pedra vulcânica descendo até -1.48m + efeito volumétrico de água azul
  //   profunda), cercada por espreguiçadeiras/cadeiras de sol luxuosas e ombrelones grandes
  //   de alto padrão sobre o deck.
  // - Churrasqueira Gourmet Realista: Arquitetura de luxo (revestimento em porcelanato
  //   marmorizado escuro e coifa em aço inox escovado) com boca da churrasqueira oca em 3D,
  //   leito de brasas acesas (carvão incandescente com brilho vermelho/laranja e leve fumaça)
  //   e grelha inox com espetos contendo carnes e linguiças modeladas em 3D assando.
  // ===========================================================================
  const yardW = 40.0;
  const yardH = 4.2;
  const yardD = 34.0;
  const yardGroup = new THREE.Group();
  yardGroup.visible = false;
  const yardMoveis = new THREE.Group();
  yardGroup.add(yardMoveis);

  const createOpenSkyDomeTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#0284c7');
    grad.addColorStop(0.35, '#38bdf8');
    grad.addColorStop(0.68, '#7dd3fc');
    grad.addColorStop(1.0, '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    const clouds = [
      [70, 95, 58, 18],
      [180, 78, 74, 22],
      [310, 102, 64, 19],
      [430, 84, 60, 20],
    ];
    for (const [cx, cy, rx, ry] of clouds) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const yardSkyDomeMat = new THREE.MeshBasicMaterial({
    map: createOpenSkyDomeTexture(),
    color: 0xffffff,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const yardSkyDome = new THREE.Mesh(new THREE.SphereGeometry(95, 36, 24), yardSkyDomeMat);
  yardSkyDome.name = 'backyardOpenSkyDome';
  yardSkyDome.position.set(0, 0, 0);
  yardGroup.add(yardSkyDome);

  // Coordenadas e dimensões da piscina profunda (para recortar/rebaixar os planos de piso na bacia da piscina)
  const poolCenterX = -6.2;
  const poolCenterZ = -8.0;
  const poolW = 11.2;
  const poolD = 5.2;
  const poolDeepY = -1.48; // Profundidade real da caixa 3D da piscina abaixo do nível do piso (1.74m de parede interna total!)

  // Função utilitária que rebaixa os vértices de um PlaneGeometry exatamente dentro do vão interno da piscina
  // para que o piso/gramado não atravesse a água da piscina profunda em y = 0
  const carvePoolOpeningInHorizontalPlane = (
    planeGeo: THREE.PlaneGeometry,
    planeWidth: number,
    planeDepth: number,
    recessDepthY: number
  ) => {
    const posAttr = planeGeo.attributes.position as THREE.BufferAttribute;
    const minPoolX = poolCenterX - (poolW / 2 - 0.22);
    const maxPoolX = poolCenterX + (poolW / 2 - 0.22);
    const minPoolZ = poolCenterZ - (poolD / 2 - 0.22);
    const maxPoolZ = poolCenterZ + (poolD / 2 - 0.22);

    for (let i = 0; i < posAttr.count; i++) {
      // Num PlaneGeometry antes de rotateX(-PI/2): X = worldX, Y = -worldZ, Z = worldY (altura)
      const wx = posAttr.getX(i);
      const wz = -posAttr.getY(i);
      if (wx >= minPoolX && wx <= maxPoolX && wz >= minPoolZ && wz <= maxPoolZ) {
        posAttr.setZ(i, recessDepthY);
      }
    }
    posAttr.needsUpdate = true;
    planeGeo.computeVertexNormals();
    void planeWidth;
    void planeDepth;
  };

  // Gramado verde extenso e contínuo (160m x 160m) com vão escavado sob a piscina profunda
  grassLawnTex.repeat.set(32, 32);
  const grassPerimeterGeo = new THREE.PlaneGeometry(160, 160, 96, 96);
  carvePoolOpeningInHorizontalPlane(grassPerimeterGeo, 160, 160, -1.65);
  const grassPerimeter = new THREE.Mesh(
    grassPerimeterGeo,
    new THREE.MeshStandardMaterial({
      map: grassLawnTex,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  grassPerimeter.rotation.x = -Math.PI / 2;
  grassPerimeter.position.set(0, -0.012, 0);
  grassPerimeter.receiveShadow = true;
  yardGroup.add(grassPerimeter);

  // AMPLIAÇÃO SIGNIFICATIVA DA ÁREA PRINCIPAL DO PISO DEMARCADO (38.0m x 32.0m)
  // Onde o porcelanato líquido / resina epóxi é aplicado e o Paulão caminha livremente
  const yardPatioW = 38.0;
  const yardPatioD = 32.0;
  const yardFloors = createFloorPair(yardPatioW, yardPatioD, substrateTextures.burnt_cement);
  const yardBeforeGeo = new THREE.PlaneGeometry(yardPatioW, yardPatioD, 80, 68);
  const yardAfterGeo = new THREE.PlaneGeometry(yardPatioW, yardPatioD, 80, 68);
  carvePoolOpeningInHorizontalPlane(yardBeforeGeo, yardPatioW, yardPatioD, -1.58);
  carvePoolOpeningInHorizontalPlane(yardAfterGeo, yardPatioW, yardPatioD, -1.58);
  yardFloors.floorBeforeMesh.geometry.dispose();
  yardFloors.floorAfterMesh.geometry.dispose();
  yardFloors.floorBeforeMesh.geometry = yardBeforeGeo;
  yardFloors.floorAfterMesh.geometry = yardAfterGeo;

  const yardAfterMat = yardFloors.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
  yardAfterMat.roughness = 0.048;
  yardAfterMat.metalness = 0.0;
  yardAfterMat.clearcoat = 1.0;
  yardAfterMat.clearcoatRoughness = 0.03;
  yardAfterMat.reflectivity = 1.0;
  yardAfterMat.ior = 1.52;
  yardAfterMat.envMapIntensity = 2.35;
  yardGroup.add(yardFloors.floorBeforeMesh, yardFloors.floorAfterMesh);

  // Mantém as referências técnicas de backWallMesh/sideWallMesh invisíveis
  const yardCurbH = 0.24;
  const yardBackWall = new THREE.Mesh(
    new THREE.PlaneGeometry(yardW, yardCurbH),
    new THREE.MeshPhysicalMaterial({ color: 0xf5f5f4, roughness: 0.65 })
  );
  yardBackWall.position.set(0, yardCurbH / 2, -yardD / 2);
  yardBackWall.visible = false;

  const yardSideWall = new THREE.Mesh(
    new THREE.PlaneGeometry(yardD, yardCurbH),
    new THREE.MeshPhysicalMaterial({ color: 0xe7e5e4, roughness: 0.65 })
  );
  yardSideWall.rotation.y = -Math.PI / 2;
  yardSideWall.position.set(yardW / 2, yardCurbH / 2, 0);
  yardSideWall.visible = false;
  yardGroup.add(yardBackWall, yardSideWall);

  // Textura Procedural de Azulejos / Pedra Vulcânica Azul-Turquesa Profundo para a Piscina Profunda
  const createDeepPoolTileTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 512, 512);

    const tileSize = 32;
    for (let y = 0; y < 512; y += tileSize) {
      for (let x = 0; x < 512; x += tileSize) {
        const shade = ((x * 17 + y * 31) % 26) - 13;
        const r = Math.max(4, Math.min(28, 10 + shade));
        const g = Math.max(75, Math.min(138, 106 + shade));
        const b = Math.max(135, Math.min(210, 172 + shade));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + 2, y + 2, tileSize - 3, tileSize - 3);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 5);
    return tex;
  };

  // Textura Procedural de Mármore Negro com Veios Brancos (Nero Marquina) para o tampo da Ilha Gourmet
  const createNeroMarquinaTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f141a';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 18; i++) {
      const cx = (i * 97) % 512;
      const cy = (i * 139) % 512;
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 140);
      grad.addColorStop(0, 'rgba(28, 36, 48, 0.45)');
      grad.addColorStop(1, 'rgba(15, 20, 26, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
    }

    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(240, 246, 252, 0.75)';
    const veinSeeds = [
      [20, 480, 240, 290, 480, 80],
      [80, 40, 260, 210, 490, 420],
      [140, 500, 320, 340, 440, 260],
      [310, 50, 380, 160, 490, 190],
    ];
    for (const [x1, y1, cx, cy, x2, y2] of veinSeeds) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      ctx.lineWidth = 0.9;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 45, cy - 35);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Textura Procedural com Gradiente Radial Suave para Partículas de Fumaça Realista (Sem Esferas Sólidas!)
  const createSoftSmokeTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(245, 248, 250, 0.55)');
    grad.addColorStop(0.35, 'rgba(230, 238, 245, 0.32)');
    grad.addColorStop(0.70, 'rgba(215, 225, 235, 0.12)');
    grad.addColorStop(1.0, 'rgba(210, 220, 230, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Textura Procedural de Filetes de Pedra Arquitetônica Clara / Travertino para Muros Perimetrais
  const createArchitecturalStoneTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#e2dfd7';
    ctx.fillRect(0, 0, 512, 512);

    const slatH = 24;
    for (let y = 0; y < 512; y += slatH) {
      const rowTone = ((y * 13) % 24) - 12;
      const shade = Math.max(205, Math.min(238, 226 + rowTone));
      ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 8})`;
      ctx.fillRect(0, y + 1, 512, slatH - 2);

      ctx.strokeStyle = 'rgba(120, 115, 105, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();

      for (let s = 40; s < 512; s += 85 + ((s * 7) % 65)) {
        ctx.beginPath();
        ctx.moveTo(s, y);
        ctx.lineTo(s, y + slatH);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 2);
    return tex;
  };

  // GRANDE DECK DE MADEIRA ECOLÓGICA (SOLARIUM WALKABLE) EMOLDURANDO A PISCINA PROFUNDA
  // Construído em 4 passarelas largas ao redor do vão da piscina para não tampar a profundidade 3D da caixa!
  const ecoWoodDeck = new THREE.Group();
  const ecoDeckMat = new THREE.MeshPhysicalMaterial({
    map: generateDeckTexture(),
    roughness: 0.32,
    clearcoat: 0.52,
  });
  const deckNorth = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.04, 3.2), ecoDeckMat);
  deckNorth.position.set(0, 0.02, -(poolD / 2 + 1.6));
  const deckSouth = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.04, 2.0), ecoDeckMat);
  deckSouth.position.set(0, 0.02, poolD / 2 + 1.0);
  const deckWest = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, poolD), ecoDeckMat);
  deckWest.position.set(-(poolW / 2 + 1.3), 0.02, 0);
  const deckEast = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, poolD), ecoDeckMat);
  deckEast.position.set(poolW / 2 + 1.3, 0.02, 0);

  ecoWoodDeck.add(deckNorth, deckSouth, deckWest, deckEast);
  ecoWoodDeck.position.set(poolCenterX, 0, poolCenterZ);
  yardMoveis.add(ecoWoodDeck);

  // ===========================================================================
  // PISCINA PROFUNDA DE ALTO PADRÃO (11.2m x 5.2m x 1.74m DE PROFUNDIDADE REAL!)
  // - Paredes internas revestidas de azulejos mais altas (de y = +0.26m até y = -1.48m)
  // - Degraus submersos de alvenaria, efeito volumétrico de água azul profunda e borda atérmica
  // ===========================================================================
  const infinityPoolGroup = new THREE.Group();
  const poolRimTopY = 0.26;
  const poolTotalDepthH = poolRimTopY - poolDeepY;
  const poolWallCenterY = (poolRimTopY + poolDeepY) / 2;

  const deepPoolTileMat = new THREE.MeshPhysicalMaterial({
    map: createDeepPoolTileTexture(),
    roughness: 0.1,
    metalness: 0.14,
    clearcoat: 0.96,
  });
  const blackBasaltWeirMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.16,
    metalness: 0.24,
    clearcoat: 0.94,
  });
  const travertineCopingMat = new THREE.MeshPhysicalMaterial({
    color: 0xe7e5e4,
    roughness: 0.32,
    metalness: 0.05,
    clearcoat: 0.35,
  });

  // Fundo profundo da piscina a y = -1.48m
  const poolInnerFloor = new THREE.Mesh(
    new THREE.BoxGeometry(poolW - 0.24, 0.08, poolD - 0.24),
    deepPoolTileMat
  );
  poolInnerFloor.position.set(0, poolDeepY, 0);

  // 4 Paredes internas altas revestidas de azulejos (1.74m de altura real!)
  const poolWallBack = new THREE.Mesh(
    new THREE.BoxGeometry(poolW, poolTotalDepthH, 0.22),
    deepPoolTileMat
  );
  poolWallBack.position.set(0, poolWallCenterY, -poolD / 2 + 0.11);

  const poolWallFront = new THREE.Mesh(
    new THREE.BoxGeometry(poolW, poolTotalDepthH - 0.03, 0.2),
    deepPoolTileMat
  );
  poolWallFront.position.set(0, poolWallCenterY - 0.015, poolD / 2 - 0.1);

  const poolWallLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, poolTotalDepthH, poolD),
    deepPoolTileMat
  );
  poolWallLeft.position.set(-poolW / 2 + 0.11, poolWallCenterY, 0);

  const poolWallRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, poolTotalDepthH, poolD),
    deepPoolTileMat
  );
  poolWallRight.position.set(poolW / 2 - 0.11, poolWallCenterY, 0);

  // Borda perimetral em pedra atérmica clara no topo das paredes (Travertine Pool Coping)
  const copingBack = new THREE.Mesh(
    new THREE.BoxGeometry(poolW + 0.16, 0.05, 0.32),
    travertineCopingMat
  );
  copingBack.position.set(0, poolRimTopY + 0.01, -poolD / 2 + 0.11);
  const copingLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.05, poolD + 0.16),
    travertineCopingMat
  );
  copingLeft.position.set(-poolW / 2 + 0.11, poolRimTopY + 0.01, 0);
  const copingRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.05, poolD + 0.16),
    travertineCopingMat
  );
  copingRight.position.set(poolW / 2 - 0.11, poolRimTopY + 0.01, 0);

  // Prainha submersa (Baja Shelf) + 3 Degraus profundos revestidos de azulejos descendo até o fundo (-1.48m)
  const poolBajaShelf = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.32, poolD - 0.42),
    deepPoolTileMat
  );
  poolBajaShelf.position.set(poolW / 2 - 1.08, poolDeepY + 0.66, 0);

  for (let st = 0; st < 3; st++) {
    const stepH = 0.96 - st * 0.28;
    const poolStep = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, stepH, 1.65),
      deepPoolTileMat
    );
    poolStep.position.set(poolW / 2 - 2.15 - st * 0.42, poolDeepY + stepH / 2, -poolD / 2 + 1.05);
    infinityPoolGroup.add(poolStep);
  }

  // Calha coletora externa da borda infinita frontal (Catch Basin)
  const catchBasinFront = new THREE.Mesh(
    new THREE.BoxGeometry(poolW + 0.42, 0.14, 0.34),
    blackBasaltWeirMat
  );
  catchBasinFront.position.set(0.08, 0.07, poolD / 2 + 0.17);

  // 6 Refletores de Iluminação Subaquática em LED Azul instalados na metade da parede profunda
  const underwaterLedMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
  for (let l = -2.5; l <= 2.5; l += 1.0) {
    const ledDiscBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.035, 20),
      underwaterLedMat
    );
    ledDiscBack.rotation.x = Math.PI / 2;
    ledDiscBack.position.set(l * 1.85, -0.48, -poolD / 2 + 0.23);
    infinityPoolGroup.add(ledDiscBack);
  }
  const poolUnderwaterLight = new THREE.PointLight(0x00d8ff, 4.2, 18.0);
  poolUnderwaterLight.position.set(-2.0, -0.35, 0);
  const poolUnderwaterLight2 = new THREE.PointLight(0x00d8ff, 3.8, 16.5);
  poolUnderwaterLight2.position.set(2.2, -0.35, 0);
  infinityPoolGroup.add(poolUnderwaterLight, poolUnderwaterLight2);

  // Volume 3D de Água Azul Profunda preenchendo a bacia escavada + Superfície com Ondas e Refração
  const deepWaterVolumeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(poolW - 0.38, poolTotalDepthH - 0.14, poolD - 0.38),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.42,
      roughness: 0.04,
      metalness: 0.05,
      transparent: true,
      opacity: 0.56,
      transmission: 0.72,
      ior: 1.333,
      depthWrite: false,
    })
  );
  deepWaterVolumeMesh.position.set(0, poolWallCenterY - 0.04, 0);

  const infinityWaterGeo = new THREE.PlaneGeometry(poolW - 0.26, poolD - 0.26, 44, 24);
  infinityWaterGeo.rotateX(-Math.PI / 2);
  const infinityWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.38,
    roughness: 0.006,
    metalness: 0.12,
    transparent: true,
    opacity: 0.82,
    transmission: 0.88,
    ior: 1.333,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.005,
    envMapIntensity: 2.95,
    normalMap: resinNormal,
    normalScale: new THREE.Vector2(0.068, 0.068),
    depthWrite: false,
  });
  const infinityWaterMesh = new THREE.Mesh(infinityWaterGeo, infinityWaterMat);
  infinityWaterMesh.position.set(0, poolRimTopY - 0.03, 0);

  const infinityWaterfallSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(poolW - 0.24, poolRimTopY),
    infinityWaterMat
  );
  infinityWaterfallSheet.position.set(0, poolRimTopY / 2, poolD / 2 + 0.01);

  infinityPoolGroup.add(
    poolInnerFloor,
    poolWallBack,
    poolWallFront,
    poolWallLeft,
    poolWallRight,
    copingBack,
    copingLeft,
    copingRight,
    poolBajaShelf,
    catchBasinFront,
    deepWaterVolumeMesh,
    infinityWaterMesh,
    infinityWaterfallSheet
  );
  infinityPoolGroup.position.set(poolCenterX, 0, poolCenterZ);
  yardMoveis.add(infinityPoolGroup);

  // ===========================================================================
  // ESPREGUIÇADEIRAS / CADEIRAS DE SOL LUXUOSAS & OMBRELONES GRANDES DE ALTO PADRÃO
  // Posicionados ao redor do deck da piscina para compor o resort de alto luxo
  // ===========================================================================
  const sunLoungersAndUmbrellasGroup = new THREE.Group();
  sunLoungersAndUmbrellasGroup.name = 'luxuryPoolsideLoungeSet';

  const teakFrameMat = new THREE.MeshPhysicalMaterial({
    map: generateDeckTexture(),
    color: 0x8b5a2b,
    roughness: 0.34,
    clearcoat: 0.45,
  });
  const sunbrellaFabricMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.65,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const accentPillowMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.58,
    metalness: 0.04,
  });

  function createLuxurySunLounger(): THREE.Group {
    const lounger = new THREE.Group();
    const woodBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.07, 2.06),
      teakFrameMat
    );
    woodBase.position.set(0, 0.28, 0);

    for (const lx of [-0.34, 0.34]) {
      for (const lz of [-0.88, 0.88]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.26, 0.08),
          teakFrameMat
        );
        leg.position.set(lx, 0.13, lz);
        lounger.add(leg);
      }
    }

    const seatMattress = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.085, 1.24),
      sunbrellaFabricMat
    );
    seatMattress.position.set(0, 0.355, 0.38);

    const backrestPivot = new THREE.Group();
    backrestPivot.position.set(0, 0.32, -0.24);
    backrestPivot.rotation.x = 0.52;

    const backrestWood = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.05, 0.78),
      teakFrameMat
    );
    backrestWood.position.set(0, 0, -0.39);
    const backrestMattress = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.085, 0.76),
      sunbrellaFabricMat
    );
    backrestMattress.position.set(0, 0.065, -0.38);

    const headPillow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.52, 16),
      accentPillowMat
    );
    headPillow.rotation.z = Math.PI / 2;
    headPillow.position.set(0, 0.14, -0.62);

    backrestPivot.add(backrestWood, backrestMattress, headPillow);

    const foldedTowel = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.04, 0.36),
      accentPillowMat
    );
    foldedTowel.position.set(0, 0.415, 0.78);

    lounger.add(woodBase, seatMattress, backrestPivot, foldedTowel);
    return lounger;
  }

  function createLuxuryPatioUmbrella(): THREE.Group {
    const umbrella = new THREE.Group();
    const graniteBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.11, 0.78),
      blackBasaltWeirMat
    );
    graniteBase.position.set(0, 0.055, 0);

    const mastPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.055, 2.76, 18),
      teakFrameMat
    );
    mastPole.position.set(0, 1.42, 0);

    const mainCanopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.68, 0.46, 8, 1, true),
      sunbrellaFabricMat
    );
    mainCanopy.position.set(0, 2.52, 0);

    const upperVentCanopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.52, 0.22, 8),
      sunbrellaFabricMat
    );
    upperVentCanopy.position.set(0, 2.76, 0);

    const finialCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 14, 12),
      brushedBrassMat
    );
    finialCap.position.set(0, 2.88, 0);

    for (let r = 0; r < 8; r++) {
      const angle = (r / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.024, 1.62),
        teakFrameMat
      );
      rib.position.set(
        Math.sin(angle) * 0.78,
        2.44,
        Math.cos(angle) * 0.78
      );
      rib.rotation.y = angle;
      rib.rotation.x = 0.24;
      umbrella.add(rib);
    }

    const cocktailTable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.035, 24),
      travertineCopingMat
    );
    cocktailTable.position.set(0, 0.54, 0);

    umbrella.add(graniteBase, mastPole, mainCanopy, upperVentCanopy, finialCap, cocktailTable);
    return umbrella;
  }

  // 4 Espreguiçadeiras luxuosas + 2 Ombrelones grandes no solarium norte da piscina (voltadas para a água)
  const loungerPositionsX = [-10.4, -7.8, -4.6, -2.0];
  for (const lx of loungerPositionsX) {
    const lounger = createLuxurySunLounger();
    lounger.position.set(lx, 0.04, poolCenterZ - poolD / 2 - 1.55);
    sunLoungersAndUmbrellasGroup.add(lounger);
  }
  const umbrellaNorthLeft = createLuxuryPatioUmbrella();
  umbrellaNorthLeft.position.set(-9.1, 0.04, poolCenterZ - poolD / 2 - 1.65);
  const umbrellaNorthRight = createLuxuryPatioUmbrella();
  umbrellaNorthRight.position.set(-3.3, 0.04, poolCenterZ - poolD / 2 - 1.65);

  // + 2 Espreguiçadeiras e 1 Ombrelone grande no deck oeste (lateral esquerda da piscina)
  const loungerWest1 = createLuxurySunLounger();
  loungerWest1.position.set(poolCenterX - poolW / 2 - 1.35, 0.04, poolCenterZ - 1.35);
  loungerWest1.rotation.y = Math.PI / 2;
  const loungerWest2 = createLuxurySunLounger();
  loungerWest2.position.set(poolCenterX - poolW / 2 - 1.35, 0.04, poolCenterZ + 1.35);
  loungerWest2.rotation.y = Math.PI / 2;
  const umbrellaWest = createLuxuryPatioUmbrella();
  umbrellaWest.position.set(poolCenterX - poolW / 2 - 1.45, 0.04, poolCenterZ);

  sunLoungersAndUmbrellasGroup.add(
    umbrellaNorthLeft,
    umbrellaNorthRight,
    loungerWest1,
    loungerWest2,
    umbrellaWest
  );
  yardMoveis.add(sunLoungersAndUmbrellasGroup);

  // ===========================================================================
  // ===========================================================================
  // CHURRASQUEIRA GOURMET ARQUITETÔNICA EM "L" & FUMAÇA REALISTA SUAVE
  // - Ilha em "L": Tampo em Mármore Nero Marquina com veios brancos e bisel polido
  // - Armários inferiores com portas ripadas em madeira nobre e puxadores finos em inox escovado
  // - Nicho inferior aberto sob a churrasqueira com pilhas de toras de lenha cortadas para churrasco
  // - Corpo da churrasqueira em porcelanato marmorizado escuro com moldura em aço inox escovado
  // - Laterais com painéis de vidro temperado transparente na zona da grelha
  // - Coifa piramidal inclinada em aço inox escovado
  // - Fumaça Realista Suave: Partículas translúcidas suaves com textura radial procedural (sem esferas sólidas)
  // ===========================================================================
  const outdoorGourmetGroup = new THREE.Group();
  outdoorGourmetGroup.name = 'luxuryLGourmetIslandAndBarbecue';

  const neroMarquinaMat = new THREE.MeshPhysicalMaterial({
    map: createNeroMarquinaTexture(),
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    reflectivity: 1.0,
    envMapIntensity: 2.8,
  });
  const darkMarbledPorcelainMat = new THREE.MeshPhysicalMaterial({
    map: darkMirrorEpoxyTex,
    color: 0x1e2530,
    roughness: 0.06,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    envMapIntensity: 2.5,
  });
  const gourmetSlattedWoodMat = new THREE.MeshPhysicalMaterial({
    map: generateDeckTexture(),
    color: 0x925f38,
    roughness: 0.36,
    metalness: 0.05,
    clearcoat: 0.42,
  });
  const firewoodLogMat = new THREE.MeshStandardMaterial({
    color: 0x784f2d,
    roughness: 0.85,
    metalness: 0.04,
  });
  const firewoodLogEndMat = new THREE.MeshStandardMaterial({
    color: 0xca8a04,
    roughness: 0.75,
    metalness: 0.02,
  });
  const temperedGlassShieldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    roughness: 0.015,
    transmission: 0.86,
    ior: 1.52,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const refractoryBrickMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.9,
    metalness: 0.05,
  });
  const glowingEmberBedMat = new THREE.MeshStandardMaterial({
    color: 0x450a0a,
    emissive: 0xff3b00,
    emissiveIntensity: 3.4,
    roughness: 0.65,
  });
  const brightOrangeCoalMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xff5500,
    emissiveIntensity: 4.8,
    roughness: 0.4,
  });

  // 1. ILHA GOURMET ARQUITETÔNICA EM "L"
  // Ala Principal (onde fica a churrasqueira e área de preparo: X de -2.2m a +2.6m, Z = 0)
  const mainIslandLength = 4.8;
  const mainIslandDepth = 1.02;
  const mainIslandHeight = 0.92;

  const mainIslandCabinetBase = new THREE.Mesh(
    new THREE.BoxGeometry(mainIslandLength, mainIslandHeight, mainIslandDepth - 0.06),
    darkMarbledPorcelainMat
  );
  mainIslandCabinetBase.position.set(0.2, mainIslandHeight / 2, 0);

  // Tampo contínuo em Mármore Nero Marquina com borda biselada
  const mainIslandMarbleTop = new THREE.Mesh(
    new THREE.BoxGeometry(mainIslandLength + 0.12, 0.075, mainIslandDepth + 0.08),
    neroMarquinaMat
  );
  mainIslandMarbleTop.position.set(0.2, mainIslandHeight + 0.0375, 0);
  outdoorGourmetGroup.add(mainIslandCabinetBase, mainIslandMarbleTop);

  // Ala em "L" perpendicular (bancada de apoio com banquetas e cuba: Z de 0.5m a 2.8m, X = -1.95m)
  const wingLength = 2.4;
  const wingDepth = 0.96;
  const wingCabinetBase = new THREE.Mesh(
    new THREE.BoxGeometry(wingDepth - 0.06, mainIslandHeight, wingLength),
    darkMarbledPorcelainMat
  );
  wingCabinetBase.position.set(-1.95, mainIslandHeight / 2, 1.45);

  const wingMarbleTop = new THREE.Mesh(
    new THREE.BoxGeometry(wingDepth + 0.08, 0.075, wingLength + 0.08),
    neroMarquinaMat
  );
  wingMarbleTop.position.set(-1.95, mainIslandHeight + 0.0375, 1.45);
  outdoorGourmetGroup.add(wingCabinetBase, wingMarbleTop);

  // Portas de armário ripadas em madeira nobre com puxadores lineares em inox
  for (let d = 0; d < 4; d++) {
    const doorX = -1.25 + d * 0.72;
    const slattedDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.78, 0.04),
      gourmetSlattedWoodMat
    );
    slattedDoor.position.set(doorX, 0.44, 0.50);

    // Puxador linear moderno em aço inox escovado
    const doorHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.38, 0.035),
      matteStainlessMat
    );
    doorHandle.position.set(doorX + 0.28, 0.46, 0.53);
    outdoorGourmetGroup.add(slattedDoor, doorHandle);
  }

  // Cuba gourmet em inox embutida na ala em "L" com torneira monocomando curva
  const wingSink = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.025, 0.68),
    matteStainlessMat
  );
  wingSink.position.set(-1.95, mainIslandHeight + 0.078, 1.35);

  const faucetStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.018, 0.38, 16),
    matteStainlessMat
  );
  faucetStem.position.set(-2.28, mainIslandHeight + 0.24, 1.35);
  const faucetArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.015, 12, 24, Math.PI),
    matteStainlessMat
  );
  faucetArch.rotation.z = Math.PI / 2;
  faucetArch.position.set(-2.28, mainIslandHeight + 0.42, 1.35);
  outdoorGourmetGroup.add(wingSink, faucetStem, faucetArch);

  // Nicho inferior aberto com lenhas empilhadas para churrasco
  const firewoodNicheBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.44, 0.82),
    refractoryBrickMat
  );
  firewoodNicheBox.position.set(1.56, 0.26, 0.02);
  outdoorGourmetGroup.add(firewoodNicheBox);

  // Toras de lenha cortadas e empilhadas no nicho
  for (let l = 0; l < 18; l++) {
    const lx = 1.05 + (l % 6) * 0.20;
    const ly = 0.12 + Math.floor(l / 6) * 0.13;
    const lz = ((l * 17) % 3) * 0.04 - 0.04;
    const logGroup = new THREE.Group();

    const logBark = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.068, 0.68, 12),
      firewoodLogMat
    );
    logBark.rotation.x = Math.PI / 2;

    const logEnd = new THREE.Mesh(
      new THREE.CircleGeometry(0.065, 12),
      firewoodLogEndMat
    );
    logEnd.position.set(0, 0, 0.342);
    logGroup.add(logBark, logEnd);
    logGroup.position.set(lx, ly, lz);
    outdoorGourmetGroup.add(logGroup);
  }

  // 2. CORPO DA CHURRASQUEIRA EM PORCELANATO MARMORIZADO COM BOCA OCA 3D
  const bbqCenterX = 1.56;
  const bbqLeftPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.88, 0.98),
    darkMarbledPorcelainMat
  );
  bbqLeftPillar.position.set(bbqCenterX - 0.82, 1.40, 0);
  const bbqRightPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.88, 0.98),
    darkMarbledPorcelainMat
  );
  bbqRightPillar.position.set(bbqCenterX + 0.82, 1.40, 0);

  const bbqBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.88, 0.18),
    refractoryBrickMat
  );
  bbqBackWall.position.set(bbqCenterX, 1.40, -0.40);

  const fireboxFloorLiner = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.06, 0.76),
    refractoryBrickMat
  );
  fireboxFloorLiner.position.set(bbqCenterX, 0.96, 0.04);

  // Moldura em aço inox escovado ao redor da boca da churrasqueira
  const stainlessTrimTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.07, 0.08),
    matteStainlessMat
  );
  stainlessTrimTop.position.set(bbqCenterX, 1.82, 0.47);
  const stainlessTrimBottom = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.06, 0.12),
    matteStainlessMat
  );
  stainlessTrimBottom.position.set(bbqCenterX, 0.96, 0.46);
  const stainlessTrimLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.86, 0.08),
    matteStainlessMat
  );
  stainlessTrimLeft.position.set(bbqCenterX - 0.705, 1.39, 0.47);
  const stainlessTrimRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.86, 0.08),
    matteStainlessMat
  );
  stainlessTrimRight.position.set(bbqCenterX + 0.705, 1.39, 0.47);

  // Painéis laterais de vidro temperado transparente na zona da grelha
  const glassShieldLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.65, 0.78),
    temperedGlassShieldMat
  );
  glassShieldLeft.position.set(bbqCenterX - 0.64, 1.32, 0.06);
  const glassShieldRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.65, 0.78),
    temperedGlassShieldMat
  );
  glassShieldRight.position.set(bbqCenterX + 0.64, 1.32, 0.06);

  // Coifa piramidal elegante em aço inox escovado
  const bbqPyramidalHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 1.04, 0.65, 4),
    matteStainlessMat
  );
  bbqPyramidalHood.rotation.y = Math.PI / 4;
  bbqPyramidalHood.position.set(bbqCenterX, 2.15, 0.02);

  const bbqUpperChimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 1.15, 0.90),
    darkMarbledPorcelainMat
  );
  bbqUpperChimney.position.set(bbqCenterX, 3.02, 0);

  outdoorGourmetGroup.add(
    bbqLeftPillar,
    bbqRightPillar,
    bbqBackWall,
    fireboxFloorLiner,
    stainlessTrimTop,
    stainlessTrimBottom,
    stainlessTrimLeft,
    stainlessTrimRight,
    glassShieldLeft,
    glassShieldRight,
    bbqPyramidalHood,
    bbqUpperChimney
  );

  // Leito de brasas acesas (carvão incandescente com luz quente)
  const emberBedBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.055, 0.66),
    glowingEmberBedMat
  );
  emberBedBase.position.set(bbqCenterX, 1.00, 0.04);
  outdoorGourmetGroup.add(emberBedBase);

  for (let c = 0; c < 38; c++) {
    const cx = bbqCenterX - 0.52 + ((c * 29) % 104) / 100;
    const cz = -0.20 + ((c * 43) % 48) / 100;
    const coalRadius = 0.032 + (c % 4) * 0.012;
    const coalMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(coalRadius, 0),
      c % 3 === 0 ? brightOrangeCoalMat : glowingEmberBedMat
    );
    coalMesh.scale.set(1.2, 0.65, 1.0);
    coalMesh.position.set(cx, 1.035 + (c % 3) * 0.008, cz);
    coalMesh.rotation.set(c * 0.5, c * 0.8, 0);
    outdoorGourmetGroup.add(coalMesh);
  }

  const bbqEmberLight = new THREE.PointLight(0xff4500, 3.2, 5.5, 1.5);
  bbqEmberLight.position.set(bbqCenterX, 1.24, 0.18);
  outdoorGourmetGroup.add(bbqEmberLight);

  // Iluminação decorativa quente na área da churrasqueira e bancada gourmet (fita LED + luz de destaque âmbar)
  const gourmetCounterWarmLed = new THREE.Mesh(
    new THREE.BoxGeometry(mainIslandLength - 0.2, 0.024, 0.035),
    new THREE.MeshBasicMaterial({ color: 0xffd28a })
  );
  gourmetCounterWarmLed.position.set(0.2, mainIslandHeight - 0.02, mainIslandDepth / 2 + 0.01);
  const gourmetWarmAccentLight = new THREE.PointLight(0xffc278, 2.25, 11.0, 1.4);
  gourmetWarmAccentLight.position.set(-0.35, 2.45, 1.25);
  outdoorGourmetGroup.add(gourmetCounterWarmLed, gourmetWarmAccentLight);

  // Grelha inox e carnes assando
  const grillRackY = 1.18;
  for (const sideX of [-0.58, 0.58]) {
    const grillSideBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.022, 0.68),
      chromeMat
    );
    grillSideBar.position.set(bbqCenterX + sideX, grillRackY, 0.06);
    outdoorGourmetGroup.add(grillSideBar);
  }
  for (let barIdx = -12; barIdx <= 12; barIdx++) {
    const grillRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, 0.66, 8),
      chromeMat
    );
    grillRod.rotation.x = Math.PI / 2;
    grillRod.position.set(bbqCenterX + barIdx * 0.046, grillRackY, 0.06);
    outdoorGourmetGroup.add(grillRod);
  }

  const roastedMeatMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b2414,
    roughness: 0.34,
    metalness: 0.06,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });
  const goldenFatCapMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b52,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.72,
  });
  const charGrillMarkMat = new THREE.MeshStandardMaterial({
    color: 0x1c0d06,
    roughness: 0.85,
  });
  const roastedSausageMat = new THREE.MeshPhysicalMaterial({
    color: 0x8c2d19,
    roughness: 0.30,
    metalness: 0.05,
    clearcoat: 0.68,
    clearcoatRoughness: 0.2,
  });

  const skewerPositionsX = [-0.44, -0.22, 0.0, 0.22, 0.44];
  const skewerY = grillRackY + 0.045;
  for (let sk = 0; sk < skewerPositionsX.length; sk++) {
    const sx = bbqCenterX + skewerPositionsX[sk];
    const skewerGroup = new THREE.Group();

    const skewerBlade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.005, 0.76, 10),
      chromeMat
    );
    skewerBlade.rotation.x = Math.PI / 2;
    skewerBlade.position.set(0, 0, 0.08);

    const woodHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.015, 0.16, 12),
      teakFrameMat
    );
    woodHandle.rotation.x = Math.PI / 2;
    woodHandle.position.set(0, 0, 0.52);
    skewerGroup.add(skewerBlade, woodHandle);

    if (sk === 0 || sk === 1 || sk === 3) {
      for (let m = 0; m < 4; m++) {
        const mz = -0.18 + m * 0.135;
        const meatMedallion = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.064, 0.085, 16),
          roastedMeatMat
        );
        meatMedallion.rotation.z = Math.PI / 2;
        meatMedallion.scale.set(1.0, 0.82, 1.15);
        meatMedallion.position.set(0, 0.008, mz);

        const fatCap = new THREE.Mesh(
          new THREE.TorusGeometry(0.058, 0.022, 12, 20, Math.PI),
          goldenFatCapMat
        );
        fatCap.rotation.y = Math.PI / 2;
        fatCap.position.set(0, 0.012, mz);

        const searStripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.012, 0.014),
          charGrillMarkMat
        );
        searStripe.position.set(0, 0.056, mz);
        skewerGroup.add(meatMedallion, fatCap, searStripe);
      }
    } else {
      for (let sg = 0; sg < 5; sg++) {
        const sz = -0.20 + sg * 0.11;
        const sausageLink = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.028, 0.11, 8, 16),
          roastedSausageMat
        );
        sausageLink.rotation.z = Math.PI / 2 + (sg % 2 === 0 ? 0.08 : -0.08);
        sausageLink.position.set(0, 0.004, sz);
        skewerGroup.add(sausageLink);
      }
    }
    skewerGroup.position.set(sx, skewerY, 0);
    outdoorGourmetGroup.add(skewerGroup);
  }

  // 3. SISTEMA DE FUMAÇA REALISTA SUAVE (Partículas com gradiente radial suave — Sem Esferas Sólidas!)
  const softSmokeTex = createSoftSmokeTexture();
  const bbqSmokePuffs: {
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }[] = [];

  const softSmokePlaneGeo = new THREE.PlaneGeometry(0.38, 0.38);
  for (let sp = 0; sp < 14; sp++) {
    const bx = bbqCenterX - 0.44 + (sp % 6) * 0.17;
    const bz = -0.12 + Math.floor(sp / 6) * 0.18;
    const by = 1.25 + (sp % 4) * 0.08;

    const puffMat = new THREE.MeshBasicMaterial({
      map: softSmokeTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const puffMesh = new THREE.Mesh(softSmokePlaneGeo, puffMat);
    puffMesh.position.set(bx, by, bz);
    outdoorGourmetGroup.add(puffMesh);

    bbqSmokePuffs.push({
      mesh: puffMesh,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      phase: sp * 0.72,
      speed: 0.55 + (sp % 4) * 0.12,
    });
  }

  outdoorGourmetGroup.position.set(8.2, 0, -8.2);
  yardMoveis.add(outdoorGourmetGroup);

  // ===========================================================================
  // 4. PLAYGROUND INFANTIL DE ALTO PADRÃO EM MADEIRA TRATADA SOBRE A GRAMA
  // - Torre com telhado de 2 águas, guarda-corpo ripado e escada
  // - Escorregador ondulado curvo em polímero esmeralda
  // - Balanço duplo com vigas em A e correntes de aço inox
  // - Gangorra de madeira com prancha de 3.2m e pegadores ergonômicos
  // ===========================================================================
  const playgroundGroup = new THREE.Group();
  playgroundGroup.name = 'luxuryWoodenPlayground';

  const varnishedPlaygroundWoodMat = new THREE.MeshPhysicalMaterial({
    map: generateDeckTexture(),
    color: 0x9a5b28,
    roughness: 0.34,
    clearcoat: 0.52,
  });
  const slidePolymerMat = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.85,
  });

  // A) Torre / Casinha de Madeira Elevada
  const towerPlatformH = 1.25;
  const towerPostGeo = new THREE.BoxGeometry(0.13, 2.95, 0.13);
  for (const px of [-0.95, 0.95]) {
    for (const pz of [-0.95, 0.95]) {
      const post = new THREE.Mesh(towerPostGeo, varnishedPlaygroundWoodMat);
      post.position.set(px, 1.48, pz);
      playgroundGroup.add(post);
    }
  }

  // Plataforma com assoalho de tábuas
  const towerFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.08, 2.08),
    varnishedPlaygroundWoodMat
  );
  towerFloor.position.set(0, towerPlatformH, 0);
  playgroundGroup.add(towerFloor);

  // Guarda-corpos ripados de segurança
  for (let side = 0; side < 3; side++) {
    const railGroup = new THREE.Group();
    const topRail = new THREE.Mesh(
      new THREE.BoxGeometry(1.92, 0.06, 0.06),
      varnishedPlaygroundWoodMat
    );
    topRail.position.set(0, towerPlatformH + 0.82, 0);
    railGroup.add(topRail);

    for (let r = -5; r <= 5; r++) {
      const picket = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.76, 0.03),
        varnishedPlaygroundWoodMat
      );
      picket.position.set(r * 0.17, towerPlatformH + 0.42, 0);
      railGroup.add(picket);
    }

    if (side === 0) railGroup.position.set(0, 0, -0.95);
    else if (side === 1) {
      railGroup.rotation.y = Math.PI / 2;
      railGroup.position.set(-0.95, 0, 0);
    } else if (side === 2) {
      railGroup.rotation.y = Math.PI / 2;
      railGroup.position.set(0.95, 0, 0);
    }
    playgroundGroup.add(railGroup);
  }

  // Telhadinho de duas águas (Gabled Roof) em madeira envernizada
  const roofPitchAngle = 0.52;
  const roofPanelW = 1.34;
  const roofPanelL = 2.24;
  const roofLeft = new THREE.Mesh(
    new THREE.BoxGeometry(roofPanelW, 0.05, roofPanelL),
    varnishedPlaygroundWoodMat
  );
  roofLeft.rotation.z = roofPitchAngle;
  roofLeft.position.set(-0.55, 2.76, 0);

  const roofRight = new THREE.Mesh(
    new THREE.BoxGeometry(roofPanelW, 0.05, roofPanelL),
    varnishedPlaygroundWoodMat
  );
  roofRight.rotation.z = -roofPitchAngle;
  roofRight.position.set(0.55, 2.76, 0);

  const roofRidge = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.06, roofPanelL + 0.08),
    varnishedPlaygroundWoodMat
  );
  roofRidge.position.set(0, 3.08, 0);
  playgroundGroup.add(roofLeft, roofRight, roofRidge);

  // Escada de acesso à plataforma
  const ladderGroup = new THREE.Group();
  for (const lx of [-0.34, 0.34]) {
    const stringer = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.62, 0.09),
      varnishedPlaygroundWoodMat
    );
    stringer.rotation.x = -0.32;
    stringer.position.set(lx, towerPlatformH / 2 + 0.04, -0.28);
    ladderGroup.add(stringer);
  }
  for (let st = 1; st <= 4; st++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.04, 0.11),
      varnishedPlaygroundWoodMat
    );
    step.position.set(0, st * 0.28, -st * 0.12);
    ladderGroup.add(step);
  }
  ladderGroup.position.set(0, 0, -1.05);
  playgroundGroup.add(ladderGroup);

  // B) Escorregador Ondulado Curvado (Wavy Curved Slide)
  const slideGroup = new THREE.Group();
  const slideLength = 2.95;
  const slideBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, slideLength),
    slidePolymerMat
  );
  slideBed.rotation.x = 0.44;
  slideBed.position.set(0, towerPlatformH * 0.55, 1.25);

  for (const sx of [-0.34, 0.34]) {
    const slideRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, slideLength, 12),
      slidePolymerMat
    );
    slideRim.rotation.x = Math.PI / 2 + 0.44;
    slideRim.position.set(sx, towerPlatformH * 0.55 + 0.08, 1.25);
    slideGroup.add(slideRim);
  }
  slideGroup.add(slideBed);
  slideGroup.position.set(0, 0, 0.95);
  playgroundGroup.add(slideGroup);

  // C) Balanço Duplo com Pórtico de Madeira (Dual Swing Set)
  const swingSetGroup = new THREE.Group();
  const swingBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.14, 3.8),
    varnishedPlaygroundWoodMat
  );
  swingBeam.position.set(0, 2.52, 0);
  swingSetGroup.add(swingBeam);

  // Pernas em "A" nas extremidades
  for (const endZ of [-1.8, 1.8]) {
    for (const legSide of [-1, 1]) {
      const aLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 2.78, 12),
        varnishedPlaygroundWoodMat
      );
      aLeg.position.set(legSide * 0.65, 1.26, endZ);
      aLeg.rotation.z = -legSide * 0.26;
      swingSetGroup.add(aLeg);
    }
  }

  // 2 Balanços suspensos por correntes com assentos de madeira
  for (const sz of [-0.95, 0.95]) {
    for (const chainOffset of [-0.24, 0.24]) {
      const chain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 1.95, 8),
        chromeMat
      );
      chain.position.set(0, 1.50, sz + chainOffset);
      swingSetGroup.add(chain);
    }
    const swingSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.038, 0.58),
      varnishedPlaygroundWoodMat
    );
    swingSeat.position.set(0, 0.52, sz);
    swingSetGroup.add(swingSeat);
  }
  swingSetGroup.position.set(3.4, 0, 0);
  playgroundGroup.add(swingSetGroup);

  // D) Gangorra de Madeira (Wooden Seesaw)
  const seesawGroup = new THREE.Group();
  const fulcrumBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.12, 0.44, 14),
    matteStainlessMat
  );
  fulcrumBase.position.set(0, 0.22, 0);

  const seesawPlank = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.05, 0.26),
    varnishedPlaygroundWoodMat
  );
  seesawPlank.position.set(0, 0.45, 0);
  seesawPlank.rotation.z = 0.16;

  // Pegadores e almofadas nas duas pontas
  for (const endX of [-1.35, 1.35]) {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.012, 12, 20),
      chromeMat
    );
    handle.position.set(endX, 0.45 + (endX > 0 ? 0.22 : -0.22) + 0.12, 0);
    const seatPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.03, 0.24),
      slidePolymerMat
    );
    seatPad.position.set(endX, 0.45 + (endX > 0 ? 0.22 : -0.22) + 0.03, 0);
    seesawGroup.add(handle, seatPad);
  }
  seesawGroup.add(fulcrumBase, seesawPlank);
  seesawGroup.position.set(1.6, 0, 3.8);
  playgroundGroup.add(seesawGroup);

  // Posiciona o playground completo na vasta área gramada
  playgroundGroup.position.set(-15.5, 0, 6.8);
  yardMoveis.add(playgroundGroup);

  // ===========================================================================
  // 5. PERGOLADO GOURMET DE MADEIRA NOBRE, VARAL DE LUZES & FIRE PIT CENTRAL
  // - Estrutura robusta de pergolado (colunas maciças + vigas chanfradas)
  // - Poltronas confortáveis de área externa com almofadas de linho
  // - Cordão de lâmpadas quentes penduradas (varal de luzes decorativo 2700K)
  // - Fire Pit Central (Lareira Externa de Chão) com brasas e bancos circulares
  // ===========================================================================
  const pergolaLoungeGroup = new THREE.Group();
  pergolaLoungeGroup.name = 'luxuryPergolaAndFirePitLounge';

  const pergolaTimberMat = new THREE.MeshPhysicalMaterial({
    map: generateDeckTexture(),
    color: 0x7c4722,
    roughness: 0.32,
    clearcoat: 0.55,
  });

  const pergolaDeck = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.06, 7.6),
    pergolaTimberMat
  );
  pergolaDeck.position.set(0, 0.03, 0);
  pergolaLoungeGroup.add(pergolaDeck);

  // 4 Colunas robustas de madeira maciça
  for (const cx of [-3.4, 3.4]) {
    for (const cz of [-3.4, 3.4]) {
      const column = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 3.2, 0.24),
        pergolaTimberMat
      );
      column.position.set(cx, 1.63, cz);
      pergolaLoungeGroup.add(column);
    }
  }

  // Vigas mestras superiores com pontas chanfradas
  for (const cz of [-3.4, 3.4]) {
    const mainBeam = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.24, 0.14),
      pergolaTimberMat
    );
    mainBeam.position.set(0, 3.22, cz);
    pergolaLoungeGroup.add(mainBeam);
  }

  // Travessas / Ripas de sombreamento superiores
  for (let r = -6; r <= 6; r++) {
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.16, 7.8),
      pergolaTimberMat
    );
    rafter.position.set(r * 0.58, 3.38, 0);
    pergolaLoungeGroup.add(rafter);
  }

  // Cordão de lâmpadas quentes penduradas (Varal de Luzes Decorativo)
  const stringLightBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a4 });
  for (let b = -4; b <= 4; b++) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 10),
      stringLightBulbMat
    );
    const sagY = 3.12 - Math.cos((b / 4) * Math.PI * 0.45) * 0.18;
    bulb.position.set(b * 0.72, sagY, 0);
    pergolaLoungeGroup.add(bulb);
  }
  const pergolaWarmLight = new THREE.PointLight(0xffb74d, 2.5, 9.5, 1.5);
  pergolaWarmLight.position.set(0, 2.8, 0);
  pergolaLoungeGroup.add(pergolaWarmLight);

  // Fire Pit Central (Lareira Externa de Chão) em Aço Corten / Pedra Vulcânica
  const firePitOuterRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.95, 0.36, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x27272a, roughness: 0.62, metalness: 0.3 })
  );
  firePitOuterRing.position.set(0, 0.24, 0);

  const firePitInnerCavity = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.32, 24),
    glowingEmberBedMat
  );
  firePitInnerCavity.position.set(0, 0.25, 0);

  const firePitLight = new THREE.PointLight(0xff5722, 3.4, 7.5, 1.4);
  firePitLight.position.set(0, 0.42, 0);
  pergolaLoungeGroup.add(firePitOuterRing, firePitInnerCavity, firePitLight);

  // Bancos curvados semicirculares em madeira nobre e pedra travertino ao redor do Fire Pit
  for (const arcSide of [-1, 1]) {
    const curvedBench = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.35, 0.44, 28, 1, false, arcSide > 0 ? -0.7 : Math.PI - 0.7, 1.4),
      varnishedPlaygroundWoodMat
    );
    curvedBench.position.set(0, 0.25, 0);

    const benchCushion = new THREE.Mesh(
      new THREE.CylinderGeometry(2.38, 2.38, 0.08, 28, 1, false, arcSide > 0 ? -0.68 : Math.PI - 0.68, 1.36),
      sunbrellaFabricMat
    );
    benchCushion.position.set(0, 0.51, 0);
    pergolaLoungeGroup.add(curvedBench, benchCushion);
  }

  pergolaLoungeGroup.position.set(13.2, 0, 6.2);
  yardMoveis.add(pergolaLoungeGroup);

  // ===========================================================================
  // 6. MURO ARQUITETÔNICO PERIMETRAL COM ARANDELAS UP/DOWN E CANTEIROS
  // - Muro delimitando o lote ao fundo e laterais em filetes de pedra clara/travertino
  // - Arandelas de iluminação indireta dupla (fachos para cima e para baixo)
  // - Canteiros de vegetação vertical e arbustos nos rodapés
  // ===========================================================================
  const perimeterWallGroup = new THREE.Group();
  perimeterWallGroup.name = 'architecturalPerimeterWalls';

  const stoneWallMat = new THREE.MeshStandardMaterial({
    map: createArchitecturalStoneTexture(),
    roughness: 0.86,
    metalness: 0.04,
  });
  const wallCopingMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.45,
    metalness: 0.06,
  });

  const wallHeight = 3.4;
  const wallBackLength = 44.0;
  const wallSideLength = 36.0;

  // Muro Perimétrico Externo/Frontal com Vão Central do Portão (3.4m úteis) e 2 Pilares
  const wallZ = -16.5;
  const gateOpeningWidth = 3.4;
  const pillarWidth = 0.46;
  const pillarDepth = 0.46;
  const pillarHeight = wallHeight + 0.14;
  const halfWallSpan = wallBackLength / 2;
  const halfGateSpan = gateOpeningWidth / 2;
  const pillarOuterEdge = halfGateSpan + pillarWidth;
  const wallSegmentLength = halfWallSpan - pillarOuterEdge;
  const copingSegmentLength = (halfWallSpan + 0.1) - pillarOuterEdge;

  const backWallSegGeo = new THREE.BoxGeometry(wallSegmentLength, wallHeight, 0.32);
  const backWallCopingSegGeo = new THREE.BoxGeometry(copingSegmentLength, 0.08, 0.44);

  for (const sideSign of [-1, 1]) {
    const segCenterX = sideSign * (pillarOuterEdge + wallSegmentLength / 2);
    const backWallSeg = new THREE.Mesh(backWallSegGeo, stoneWallMat);
    backWallSeg.position.set(segCenterX, wallHeight / 2, wallZ);
    backWallSeg.castShadow = true;
    backWallSeg.receiveShadow = true;

    const copingCenterX = sideSign * (pillarOuterEdge + copingSegmentLength / 2);
    const backWallCopingSeg = new THREE.Mesh(backWallCopingSegGeo, wallCopingMat);
    backWallCopingSeg.position.set(copingCenterX, wallHeight + 0.04, wallZ);
    backWallCopingSeg.castShadow = true;
    backWallCopingSeg.receiveShadow = true;

    perimeterWallGroup.add(backWallSeg, backWallCopingSeg);
  }

  // Materiais do Portão (metal escuro fosco + detalhe discreto aço acetinado)
  const gateMetalMat = new THREE.MeshStandardMaterial({
    color: 0x23272e,
    roughness: 0.48,
    metalness: 0.68,
  });
  const gateAccentMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.28,
    metalness: 0.82,
  });

  // 2 Pilares de alvenaria/acabamento flanqueando o vão + soleira/trilho no piso (y = 0)
  const gateHeight = 2.68;
  const gateBottomClearance = 0.06;
  const pillarPlinthGeo = new THREE.BoxGeometry(pillarWidth + 0.08, 0.14, pillarDepth + 0.08);
  const pillarShaftGeo = new THREE.BoxGeometry(pillarWidth, pillarHeight, pillarDepth);
  const pillarCapGeo = new THREE.BoxGeometry(pillarWidth + 0.1, 0.1, pillarDepth + 0.1);
  const pillarCrownGeo = new THREE.BoxGeometry(pillarWidth - 0.04, 0.04, pillarDepth - 0.04);
  const pillarJambGeo = new THREE.BoxGeometry(0.036, gateHeight + gateBottomClearance, 0.09);

  for (const sideSign of [-1, 1]) {
    const pillarX = sideSign * (halfGateSpan + pillarWidth / 2);
    const pillarGroup = new THREE.Group();
    pillarGroup.name = sideSign < 0 ? 'gatePillarLeft' : 'gatePillarRight';
    pillarGroup.position.set(pillarX, 0, wallZ);

    const plinth = new THREE.Mesh(pillarPlinthGeo, wallCopingMat);
    plinth.position.set(0, 0.07, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const shaft = new THREE.Mesh(pillarShaftGeo, stoneWallMat);
    shaft.position.set(0, pillarHeight / 2, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const cap = new THREE.Mesh(pillarCapGeo, wallCopingMat);
    cap.position.set(0, pillarHeight + 0.05, 0);
    cap.castShadow = true;
    cap.receiveShadow = true;

    const crown = new THREE.Mesh(pillarCrownGeo, wallCopingMat);
    crown.position.set(0, pillarHeight + 0.12, 0);
    crown.castShadow = true;
    crown.receiveShadow = true;

    const jamb = new THREE.Mesh(pillarJambGeo, gateMetalMat);
    jamb.position.set(-sideSign * (pillarWidth / 2 - 0.018), (gateHeight + gateBottomClearance) / 2, 0);
    jamb.castShadow = true;
    jamb.receiveShadow = true;

    pillarGroup.add(plinth, shaft, cap, crown, jamb);
    perimeterWallGroup.add(pillarGroup);
  }

  // Soleira estrutural e guia de piso ancorando o vão ao solo (y = 0)
  const gateThreshold = new THREE.Mesh(
    new THREE.BoxGeometry(gateOpeningWidth, 0.03, pillarDepth),
    wallCopingMat
  );
  gateThreshold.position.set(0, 0.015, wallZ);
  gateThreshold.receiveShadow = true;

  const gateFloorTrack = new THREE.Mesh(
    new THREE.BoxGeometry(gateOpeningWidth - 0.04, 0.012, 0.045),
    gateMetalMat
  );
  gateFloorTrack.position.set(0, 0.034, wallZ);
  gateFloorTrack.receiveShadow = true;

  const gateCenterStop = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.024, 0.09),
    gateAccentMat
  );
  gateCenterStop.position.set(0, 0.042, wallZ);
  gateCenterStop.castShadow = true;
  gateCenterStop.receiveShadow = true;
  perimeterWallGroup.add(gateThreshold, gateFloorTrack, gateCenterStop);

  // Conjunto do Portão Duplo (perimeterGateGroup) alinhado ao vão (base em y = 0)
  const perimeterGateGroup = new THREE.Group();
  perimeterGateGroup.name = 'perimeterGateGroup';
  perimeterGateGroup.position.set(0, 0, wallZ);

  const hingeOffset = 0.02;
  const centerGapHalf = 0.01;
  const leafWidth = halfGateSpan - hingeOffset - centerGapHalf;
  const frameDepth = 0.06;
  const stileWidth = 0.06;
  const bottomRailH = 0.14;
  const topRailH = 0.07;
  const midRailH = 0.055;
  const midRailY = gateBottomClearance + 1.08;
  const picketHeight = gateHeight - bottomRailH - topRailH;
  const picketCenterY = gateBottomClearance + bottomRailH + picketHeight / 2;

  const gateStileGeo = new THREE.BoxGeometry(stileWidth, gateHeight, frameDepth);
  const gateBottomRailGeo = new THREE.BoxGeometry(leafWidth, bottomRailH, frameDepth);
  const gateTopRailGeo = new THREE.BoxGeometry(leafWidth, topRailH, frameDepth);
  const gateMidRailGeo = new THREE.BoxGeometry(leafWidth - stileWidth * 2, midRailH, frameDepth - 0.008);
  const gateAccentBarGeo = new THREE.BoxGeometry(leafWidth - stileWidth * 2, 0.016, frameDepth + 0.006);
  const gatePicketGeo = new THREE.BoxGeometry(0.026, picketHeight, 0.026);
  const hingeBarrelGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.11, 10);
  const hingePinGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.135, 10);
  const lockBoxGeo = new THREE.BoxGeometry(0.075, 0.22, frameDepth + 0.014);
  const lockPlateGeo = new THREE.BoxGeometry(0.03, 0.12, frameDepth + 0.018);
  const handleBarGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.42, 10);
  const handleStandGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.045, 8);
  const astragalGeo = new THREE.BoxGeometry(0.024, gateHeight - 0.04, 0.012);

  const buildGateLeaf = (isLeft: boolean): THREE.Group => {
    const dir = isLeft ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.name = isLeft ? 'perimeterGateLeafLeft' : 'perimeterGateLeafRight';
    pivot.position.set(isLeft ? -(halfGateSpan - hingeOffset) : (halfGateSpan - hingeOffset), 0, 0);

    const outerStile = new THREE.Mesh(gateStileGeo, gateMetalMat);
    outerStile.position.set(dir * (stileWidth / 2), gateBottomClearance + gateHeight / 2, 0);
    outerStile.castShadow = true;
    outerStile.receiveShadow = true;

    const innerStile = new THREE.Mesh(gateStileGeo, gateMetalMat);
    innerStile.position.set(dir * (leafWidth - stileWidth / 2), gateBottomClearance + gateHeight / 2, 0);
    innerStile.castShadow = true;
    innerStile.receiveShadow = true;

    const bottomRail = new THREE.Mesh(gateBottomRailGeo, gateMetalMat);
    bottomRail.position.set(dir * (leafWidth / 2), gateBottomClearance + bottomRailH / 2, 0);
    bottomRail.castShadow = true;
    bottomRail.receiveShadow = true;

    const topRail = new THREE.Mesh(gateTopRailGeo, gateMetalMat);
    topRail.position.set(dir * (leafWidth / 2), gateBottomClearance + gateHeight - topRailH / 2, 0);
    topRail.castShadow = true;
    topRail.receiveShadow = true;

    const midRail = new THREE.Mesh(gateMidRailGeo, gateMetalMat);
    midRail.position.set(dir * (leafWidth / 2), midRailY, 0);
    midRail.castShadow = true;
    midRail.receiveShadow = true;

    const accentBar = new THREE.Mesh(gateAccentBarGeo, gateAccentMat);
    accentBar.position.set(dir * (leafWidth / 2), midRailY, 0);
    accentBar.castShadow = true;
    accentBar.receiveShadow = true;

    pivot.add(outerStile, innerStile, bottomRail, topRail, midRail, accentBar);

    // Montantes / grades verticais espaçadas
    const picketCount = 10;
    const innerSpan = leafWidth - stileWidth * 2;
    const picketStep = innerSpan / (picketCount + 1);
    for (let i = 1; i <= picketCount; i++) {
      const picket = new THREE.Mesh(gatePicketGeo, gateMetalMat);
      picket.position.set(dir * (stileWidth + i * picketStep), picketCenterY, 0);
      picket.castShadow = true;
      picket.receiveShadow = true;
      pivot.add(picket);
    }

    // 3 Dobradiças no eixo do pivô
    for (const hingeY of [gateBottomClearance + 0.28, gateBottomClearance + 1.34, gateBottomClearance + gateHeight - 0.26]) {
      const barrel = new THREE.Mesh(hingeBarrelGeo, gateMetalMat);
      barrel.position.set(0, hingeY, 0);
      barrel.castShadow = true;
      barrel.receiveShadow = true;

      const pin = new THREE.Mesh(hingePinGeo, gateAccentMat);
      pin.position.set(0, hingeY, 0);
      pin.castShadow = true;
      pin.receiveShadow = true;

      pivot.add(barrel, pin);
    }

    // Fechadura e puxadores tubulares (frente e verso)
    const lockX = dir * (leafWidth - stileWidth - 0.04);
    const lockBox = new THREE.Mesh(lockBoxGeo, gateMetalMat);
    lockBox.position.set(lockX, midRailY, 0);
    lockBox.castShadow = true;
    lockBox.receiveShadow = true;

    const lockPlate = new THREE.Mesh(lockPlateGeo, gateAccentMat);
    lockPlate.position.set(lockX, midRailY, 0);
    lockPlate.castShadow = true;
    lockPlate.receiveShadow = true;
    pivot.add(lockBox, lockPlate);

    const handleX = dir * (leafWidth - stileWidth - 0.085);
    for (const faceSign of [-1, 1]) {
      const handleBar = new THREE.Mesh(handleBarGeo, gateAccentMat);
      handleBar.position.set(handleX, midRailY + 0.04, faceSign * (frameDepth / 2 + 0.045));
      handleBar.castShadow = true;
      handleBar.receiveShadow = true;

      for (const standOffsetY of [-0.15, 0.15]) {
        const stand = new THREE.Mesh(handleStandGeo, gateAccentMat);
        stand.rotation.x = Math.PI / 2;
        stand.position.set(handleX, midRailY + 0.04 + standOffsetY, faceSign * (frameDepth / 2 + 0.022));
        stand.castShadow = true;
        stand.receiveShadow = true;
        pivot.add(stand);
      }

      pivot.add(handleBar);
    }

    // Mata-junta discreto na folha direita para vedação central quando fechado
    if (!isLeft) {
      const astragal = new THREE.Mesh(astragalGeo, gateMetalMat);
      astragal.position.set(dir * (leafWidth + 0.004), gateBottomClearance + gateHeight / 2, frameDepth / 2 + 0.006);
      astragal.castShadow = true;
      astragal.receiveShadow = true;
      pivot.add(astragal);
    }

    return pivot;
  };

  const leftGateLeafPivot = buildGateLeaf(true);
  const rightGateLeafPivot = buildGateLeaf(false);
  perimeterGateGroup.add(leftGateLeafPivot, rightGateLeafPivot);

  // Controle leve Zero-GC de abertura/fechamento do portão via userData
  const maxGateOpenAngle = Math.PI * 0.48;
  let gateOpenAngle = 0;
  const setGateOpen = (openOrAngle: boolean | number) => {
    if (typeof openOrAngle === 'boolean') {
      gateOpenAngle = openOrAngle ? maxGateOpenAngle : 0;
    } else {
      gateOpenAngle = Math.max(0, Math.min(maxGateOpenAngle, openOrAngle));
    }
    leftGateLeafPivot.rotation.y = gateOpenAngle;
    rightGateLeafPivot.rotation.y = -gateOpenAngle;
    perimeterGateGroup.userData.gateOpen = gateOpenAngle > 0.01;
    perimeterGateGroup.userData.gateOpenAngle = gateOpenAngle;
  };
  perimeterGateGroup.userData.gateOpen = false;
  perimeterGateGroup.userData.gateOpenAngle = 0;
  perimeterGateGroup.userData.setGateOpen = setGateOpen;
  perimeterWallGroup.userData.perimeterGateGroup = perimeterGateGroup;
  perimeterWallGroup.userData.setGateOpen = setGateOpen;

  perimeterWallGroup.add(perimeterGateGroup);

  // Muros Laterais (Esquerdo e Direito)
  for (const sideX of [-21.2, 21.2]) {
    const sideWallMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, wallHeight, wallSideLength),
      stoneWallMat
    );
    sideWallMesh.position.set(sideX, wallHeight / 2, 0);

    const sideWallCoping = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.08, wallSideLength + 0.2),
      wallCopingMat
    );
    sideWallCoping.position.set(sideX, wallHeight + 0.04, 0);
    perimeterWallGroup.add(sideWallMesh, sideWallCoping);
  }

  // Arandelas de iluminação arquitetônica com facho duplo (Up/Down Sconces)
  const upDownSconceMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2 });
  const sconceLightMat = new THREE.MeshBasicMaterial({ color: 0xffe2b0 });

  const addUpDownSconce = (x: number, y: number, z: number, rotY: number = 0) => {
    const sconce = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.07), upDownSconceMat);
    const topLens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), sconceLightMat);
    topLens.position.set(0, 0.12, 0);
    const bottomLens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), sconceLightMat);
    bottomLens.position.set(0, -0.12, 0);
    sconce.add(box, topLens, bottomLens);
    sconce.position.set(x, y, z);
    sconce.rotation.y = rotY;

    // Fachos de luz suave para cima e para baixo
    const uplight = new THREE.PointLight(0xffdfa8, 1.2, 3.2, 1.4);
    uplight.position.set(0, 0.25, 0.05);
    const downlight = new THREE.PointLight(0xffdfa8, 1.2, 3.2, 1.4);
    downlight.position.set(0, -0.25, 0.05);
    sconce.add(uplight, downlight);
    perimeterWallGroup.add(sconce);
  };

  // Arandelas no muro do fundo
  for (let sx = -18.0; sx <= 18.0; sx += 6.0) {
    addUpDownSconce(sx, 2.05, -16.32);
  }
  // Arandelas nos muros laterais
  for (let sz = -12.0; sz <= 12.0; sz += 6.0) {
    addUpDownSconce(-21.02, 2.05, sz, Math.PI / 2);
    addUpDownSconce(21.02, 2.05, sz, -Math.PI / 2);
  }

  // Canteiros elevados com arbustos/buchinhos ao longo do rodapé do muro
  const planterConcreteMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.6 });
  const bushFoliageMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72 });

  const backPlanterBed = new THREE.Mesh(
    new THREE.BoxGeometry(wallBackLength - 2.0, 0.38, 0.78),
    planterConcreteMat
  );
  backPlanterBed.position.set(0, 0.19, -15.95);
  perimeterWallGroup.add(backPlanterBed);

  for (let bx = -19.0; bx <= 19.0; bx += 2.2) {
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 + ((bx * 7) % 3) * 0.05, 12, 10),
      bushFoliageMat
    );
    bush.position.set(bx, 0.58, -15.95);
    perimeterWallGroup.add(bush);
  }

  yardMoveis.add(perimeterWallGroup);

  // DUAS CAIXAS DE SOM DE ALTA POTÊNCIA (TIPO TORRE / PA PROFISSIONAL)
  function createProfessionalTowerPASpeaker(): THREE.Group {
    const speakerGroup = new THREE.Group();
    const cabinetEnclosureMat = new THREE.MeshPhysicalMaterial({
      color: 0x111318,
      roughness: 0.32,
      metalness: 0.28,
      clearcoat: 0.52,
    });
    const acousticGrilleMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.82,
    });

    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.075, 0.6),
      matteBlackMat
    );
    basePlinth.position.set(0, 0.0375, 0);

    const towerCabinet = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 1.64, 0.5),
      cabinetEnclosureMat
    );
    towerCabinet.position.set(0, 0.89, 0);

    const frontBaffle = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.54, 0.032),
      acousticGrilleMat
    );
    frontBaffle.position.set(0, 0.89, 0.255);

    const wooferHeights = [0.44, 0.9, 1.3];
    const wooferRadii = [0.19, 0.19, 0.14];
    for (let w = 0; w < 3; w++) {
      const surroundRing = new THREE.Mesh(
        new THREE.TorusGeometry(wooferRadii[w], 0.019, 16, 32),
        brushedBrassMat
      );
      surroundRing.position.set(0, wooferHeights[w], 0.272);
      const coneMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(wooferRadii[w] * 0.92, wooferRadii[w] * 0.35, 0.05, 28),
        matteBlackMat
      );
      coneMesh.rotation.x = Math.PI / 2;
      coneMesh.position.set(0, wooferHeights[w], 0.26);
      speakerGroup.add(surroundRing, coneMesh);
    }

    const compressionHorn = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.13, 0.04),
      brushedBrassMat
    );
    compressionHorn.position.set(0, 1.54, 0.265);

    const powerLedBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.024, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    powerLedBadge.position.set(0, 0.17, 0.27);

    speakerGroup.add(basePlinth, towerCabinet, frontBaffle, compressionHorn, powerLedBadge);
    return speakerGroup;
  }

  const paSpeakerLeft = createProfessionalTowerPASpeaker();
  paSpeakerLeft.position.set(4.55, 0, -8.15);
  paSpeakerLeft.rotation.y = -0.14;

  const paSpeakerRight = createProfessionalTowerPASpeaker();
  paSpeakerRight.position.set(11.65, 0, -8.15);
  paSpeakerRight.rotation.y = -0.32;

  yardMoveis.add(paSpeakerLeft, paSpeakerRight);
  rootGroup.add(yardGroup);

  // ===========================================================================
  // 3. WEATHER PARTICLE SYSTEMS (CHUVOSO: Rain Drops | NEVE: Snowflakes)
  // ===========================================================================
  const PARTICLE_COUNT = 750;
  const rainPositions = new Float32Array(PARTICLE_COUNT * 3);
  const snowPositions = new Float32Array(PARTICLE_COUNT * 3);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const px = (Math.random() - 0.5) * 18;
    const py = Math.random() * 7;
    const pz = (Math.random() - 0.5) * 14;
    rainPositions[i * 3] = px;
    rainPositions[i * 3 + 1] = py;
    rainPositions[i * 3 + 2] = pz;

    snowPositions[i * 3] = px;
    snowPositions[i * 3 + 1] = py;
    snowPositions[i * 3 + 2] = pz;
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.08,
      transparent: true,
      opacity: 0.78,
    })
  );
  rainPoints.visible = false;
  rootGroup.add(rainPoints);

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.13,
      transparent: true,
      opacity: 0.9,
    })
  );
  snowPoints.visible = false;
  rootGroup.add(snowPoints);

  // ===========================================================================
  // 3B. RAIOS DE SOL DINÂMICOS (VOLUMETRIC GOD RAYS & SILHUETAS DE LUZ NO CHÃO)
  // Feixes de luz volumétrica entrando pelas frestas, portas e janelas no clima
  // ensolarado ('sunny') e projetando silhuetas de luz no chão cinza da fábrica
  // ===========================================================================
  const godRaysGroup = new THREE.Group();
  godRaysGroup.name = 'volumetricGodRaysGroup';

  const godRayUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xfff4c2) },
    uOpacity: { value: 0.34 },
  };

  const godRayShaderMat = new THREE.ShaderMaterial({
    uniforms: godRayUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        // Atenuação longitudinal ao longo do feixe solar (topo da janela/fresta até o chão)
        float beamLongitudinal = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y) * 0.68);
        // Suavização lateral nas bordas do feixe volumétrico
        float beamLateral = sin(vUv.x * 3.14159265);
        beamLateral = pow(max(0.0, beamLateral), 1.45);
        // Sub-raios finos simulando luz atravessando frestas e venezianas
        float creviceStreaks = 0.72 + 0.28 * sin(vUv.x * 24.0 + uTime * 0.35) * cos(vUv.x * 11.0 - uTime * 0.2);
        // Partículas de poeira em suspensão iluminadas pelo sol
        float dustMotes = 0.88 + 0.12 * sin((vUv.x * 37.0 + vUv.y * 53.0) + uTime * 1.6);

        float alpha = beamLongitudinal * beamLateral * creviceStreaks * dustMotes * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  // Gerador procedural de textura para as silhuetas de luz solar projetadas no chão
  function createFloorLightSilhouetteTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);

    // Fundo suave difuso
    const radial = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
    radial.addColorStop(0, 'rgba(255, 246, 205, 0.62)');
    radial.addColorStop(0.65, 'rgba(255, 238, 175, 0.28)');
    radial.addColorStop(1, 'rgba(255, 238, 175, 0.0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 512, 512);

    // Silhuetas de esquadrias de janela e frestas do telhado/porta projetadas no piso
    ctx.fillStyle = 'rgba(255, 250, 220, 0.55)';
    const panes = [
      [68, 72, 165, 160],
      [268, 72, 165, 160],
      [68, 265, 165, 165],
      [268, 265, 165, 165],
    ];
    for (const [px, py, pw, ph] of panes) {
      ctx.fillRect(px, py, pw, ph);
    }

    // Frestas luminosas intensas
    ctx.fillStyle = 'rgba(255, 253, 235, 0.72)';
    ctx.fillRect(52, 42, 396, 12);
    ctx.fillRect(52, 452, 396, 10);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  const floorSilhouetteTex = createFloorLightSilhouetteTexture();
  const floorSilhouetteMat = new THREE.MeshBasicMaterial({
    map: floorSilhouetteTex,
    color: 0xfff3b8,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Feixes volumétricos inclinados entrando pelas janelas/portas laterais e frestas superiores
  const shaftSpecs = [
    { x: -2.4, y: 2.15, z: -1.2, w: 1.9, h: 4.8, rotZ: -0.58, rotY: 0.22 },
    { x: -1.1, y: 2.05, z: 0.35, w: 1.65, h: 4.6, rotZ: -0.56, rotY: 0.18 },
    { x: 0.35, y: 1.95, z: -0.65, w: 1.45, h: 4.4, rotZ: -0.54, rotY: -0.15 },
    { x: -1.8, y: 2.10, z: 1.45, w: 1.55, h: 4.5, rotZ: -0.58, rotY: 0.28 },
  ];

  for (const s of shaftSpecs) {
    // Dois planos cruzados por feixe para volume 3D em qualquer ângulo de câmera
    const beamGroup = new THREE.Group();
    const planeA = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), godRayShaderMat);
    const planeB = new THREE.Mesh(new THREE.PlaneGeometry(s.w * 0.85, s.h), godRayShaderMat);
    planeB.rotation.y = Math.PI / 2.6;
    beamGroup.add(planeA, planeB);
    beamGroup.position.set(s.x, s.y, s.z);
    beamGroup.rotation.z = s.rotZ;
    beamGroup.rotation.y = s.rotY;
    godRaysGroup.add(beamGroup);
  }

  // Silhuetas de luz projetadas no chão cinza da fábrica/centro de treinamento e salas
  const floorPatch1 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), floorSilhouetteMat);
  floorPatch1.rotation.x = -Math.PI / 2;
  floorPatch1.rotation.z = 0.18;
  floorPatch1.position.set(-1.05, 0.006, -0.85);

  const floorPatch2 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.95), floorSilhouetteMat);
  floorPatch2.rotation.x = -Math.PI / 2;
  floorPatch2.rotation.z = 0.14;
  floorPatch2.position.set(0.55, 0.006, 0.45);

  const floorPatchSchoolBench = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.55), floorSilhouetteMat);
  floorPatchSchoolBench.rotation.x = -Math.PI / 2;
  floorPatchSchoolBench.rotation.z = 0.22;
  floorPatchSchoolBench.position.set(-0.25, 0.045, -0.15);

  godRaysGroup.add(floorPatch1, floorPatch2, floorPatchSchoolBench);
  godRaysGroup.visible = false;
  rootGroup.add(godRaysGroup);

  // ===========================================================================
  // 4. SHARED LASER LEVEL GRID & WINE SPILL MESH
  // ===========================================================================
  const laserGridGroup = new THREE.Group();
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0x00ff66,
    transparent: true,
    opacity: 0.75,
  });
  for (let x = -4; x <= 4; x += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 8.5), laserMat);
    line.position.set(x, 0.014, 0);
    laserGridGroup.add(line);
  }
  for (let z = -4; z <= 4; z += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.004, 0.012), laserMat);
    line.position.set(0, 0.014, z);
    laserGridGroup.add(line);
  }
  laserGridGroup.visible = false;
  rootGroup.add(laserGridGroup);

  const wineStainMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 32),
    new THREE.MeshPhysicalMaterial({
      color: 0x580a1c,
      roughness: 0.05,
      transmission: 0.6,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
    })
  );
  wineStainMesh.rotation.x = -Math.PI / 2;
  wineStainMesh.position.set(0.8, 0.006, 1.4);
  wineStainMesh.visible = false;
  rootGroup.add(wineStainMesh);

  // ===========================================================================
  // ENVIRONMENT 0: ESCOLA DE APLICADORES (SALA DE AULA TÉCNICA - 1 m²)
  // Includes: Bancadas de teste de 1 m² com nivelamento prático, sacos de insumos
  // epóxi ao fundo sobre pallet, baldes industriais de Primer/Resina A+B, lousa
  // de instrução técnica e quadro com Diploma Oficial.
  // ===========================================================================
  const schoolW = 7.0;
  const schoolH = 3.4;
  const schoolD = 6.0;
  const schoolGroup = new THREE.Group();
  const schoolMoveis = new THREE.Group();
  schoolGroup.add(schoolMoveis);

  // Active Floor for Training Exam is exactly 1 m² (1.0m x 1.0m)
  const schoolFloors = createFloorPair(1.0, 1.0, tableMarbleTex);
  (schoolFloors.floorBeforeMesh.material as THREE.MeshStandardMaterial).color.setHex(0x64748b);
  schoolFloors.floorBeforeMesh.position.set(0, 0.041, 0);
  schoolFloors.floorAfterMesh.position.set(0, 0.043, 0);
  schoolGroup.add(schoolFloors.floorBeforeMesh, schoolFloors.floorAfterMesh);

  // Classroom surrounding epoxy floor (Cinza industrial)
  const schoolSurroundFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(schoolW, schoolD),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
  );
  schoolSurroundFloor.rotation.x = -Math.PI / 2;
  schoolGroup.add(schoolSurroundFloor);

  // 1 m² Test Station Frame (Bancada técnica niveladora com bordas de aço de precisão)
  const benchSteelFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.04, 1.08),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.85 })
  );
  benchSteelFrame.position.set(0, 0.02, 0);
  schoolGroup.add(benchSteelFrame);

  // Classroom Walls & Ceiling Box Occluder
  const schoolWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.92,
    metalness: 0.02,
  });
  const schoolBackWall = new THREE.Mesh(new THREE.PlaneGeometry(schoolW, schoolH), schoolWallMat);
  schoolBackWall.position.set(0, schoolH / 2, -schoolD / 2);
  schoolBackWall.castShadow = true;
  schoolBackWall.receiveShadow = true;

  const schoolDoorSpec = CLOSED_ROOM_ARCHITECTURE_SPECS.school.door;
  const schoolSideWall = new THREE.Mesh(
    createWallWithDoorOpeningGeometry(
      schoolD,
      schoolH,
      schoolDoorSpec.alongCoord,
      schoolDoorSpec.width,
      schoolDoorSpec.height
    ),
    schoolWallMat.clone()
  );
  schoolSideWall.rotation.y = -Math.PI / 2;
  schoolSideWall.position.set(schoolW / 2, schoolH / 2, 0);
  schoolSideWall.castShadow = true;
  schoolSideWall.receiveShadow = true;

  const schoolCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(schoolW + 0.4, 0.18, schoolD + 0.4),
    ceilingMat
  );
  schoolCeiling.position.set(0, schoolH + 0.09, 0);
  schoolCeiling.castShadow = true;
  schoolCeiling.receiveShadow = true;
  schoolGroup.add(schoolBackWall, schoolSideWall, schoolCeiling);
  const schoolArchGroup = populateClosedRoomArchitecture(schoolGroup, 'school');
  archControllersByEnv.school = schoolArchGroup.userData.archController as ClosedRoomArchitectureController;

  // 0. CENTRO DE TREINAMENTO - CURSOS PROFISSIONALIZANTES (Placa Oficial da Entrada do Centro de Treinamento)
  const tcSignGroup = new THREE.Group();
  const tcSignTex = generateTrainingCenterSignTexture();
  const tcSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.05),
    new THREE.MeshStandardMaterial({
      map: tcSignTex,
      roughness: 0.25,
      metalness: 0.1,
    })
  );
  tcSignMesh.position.set(0, 3.12, -schoolD / 2 + 0.04);

  const tcSignPillarL = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 3.2, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 })
  );
  tcSignPillarL.position.set(-2.2, 1.6, -schoolD / 2 + 0.04);

  const tcSignPillarR = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 3.2, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 })
  );
  tcSignPillarR.position.set(2.2, 1.6, -schoolD / 2 + 0.04);

  tcSignGroup.add(tcSignMesh, tcSignPillarL, tcSignPillarR);
  schoolMoveis.add(tcSignGroup);

  // 1. Large Technical Whiteboard on Back Wall with Leveling & Bubble-bursting diagrams
  const whiteboardMat = new THREE.MeshStandardMaterial({
    map: generateClassroomWhiteboardTexture(),
    roughness: 0.18,
  });
  const whiteboard = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.7), whiteboardMat);
  whiteboard.position.set(0, 1.65, -schoolD / 2 + 0.025);
  schoolMoveis.add(whiteboard);

  // 2. Supply Sacks Stacked on Wooden Pallet at the background (Sacos de Insumos Epóxi 25kg)
  const palletGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.8 });
  for (let p = 0; p < 4; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.12), woodMat);
    plank.position.set(0, 0.06, -0.45 + p * 0.3);
    palletGroup.add(plank);
  }
  const palletBase1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 1.1), woodMat);
  palletBase1.position.set(-0.55, 0.03, 0);
  const palletBase2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 1.1), woodMat);
  palletBase2.position.set(0.55, 0.03, 0);
  palletGroup.add(palletBase1, palletBase2);

  const bagMat = new THREE.MeshStandardMaterial({
    map: generateSupplyBagTexture(),
    roughness: 0.72,
  });
  // Stack of 6 bags of mineral epoxy filler (2 layers of 3 bags)
  for (let layer = 0; layer < 2; layer++) {
    for (let b = 0; b < 3; b++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.65), bagMat);
      bag.position.set(-0.38 + b * 0.38, 0.14 + layer * 0.13, 0);
      bag.rotation.y = (b % 2 === 0 ? 0.04 : -0.04);
      palletGroup.add(bag);
    }
  }
  palletGroup.position.set(-2.2, 0, -2.1);
  schoolMoveis.add(palletGroup);

  // 3. Stacks of Component A (Resina) and Component B (Endurecedor) Chemical Buckets
  const bucketGroup = new THREE.Group();
  const blueBucketMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.1,
  });
  const whiteBucketMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.08,
  });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

  for (let k = 0; k < 4; k++) {
    const isResin = k % 2 === 0;
    const bucket = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.14, 0.38, 20),
      isResin ? blueBucketMat : whiteBucketMat
    );
    body.position.y = 0.19;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20), lidMat);
    lid.position.y = 0.39;
    bucket.add(body, lid);
    bucket.position.set((k % 2) * 0.38, 0, Math.floor(k / 2) * 0.4);
    bucketGroup.add(bucket);
  }
  bucketGroup.position.set(1.9, 0, -2.1);
  schoolMoveis.add(bucketGroup);

  // 4. Metal Tool Storage Rack on Side Wall with Extra Squeegees & Rollers
  const rackGroup = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 });
  for (let r = 0; r < 3; r++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 1.2), steelMat);
    shelf.position.set(0, 0.4 + r * 0.5, 0);
    rackGroup.add(shelf);
  }
  rackGroup.position.set(schoolW / 2 - 0.2, 0, -0.8);
  schoolMoveis.add(rackGroup);

  // 5. Framed Official Diploma Plaque on Classroom Side Wall
  const diplomaFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.65, 0.85),
    brushedBrassMat
  );
  diplomaFrame.position.set(schoolW / 2 - 0.02, 2.0, 0.8);
  const diplomaPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 })
  );
  diplomaPlaque.rotation.y = -Math.PI / 2;
  diplomaPlaque.position.set(schoolW / 2 - 0.045, 2.0, 0.8);
  schoolMoveis.add(diplomaFrame, diplomaPlaque);

  tcSignGroup.visible = false;
  whiteboard.visible = false;
  diplomaFrame.visible = false;
  diplomaPlaque.visible = false;
  schoolMoveis.visible = false;
  schoolGroup.visible = false;
  rootGroup.add(schoolGroup);

  // ===========================================================================
  // 4. SISTEMA DE APLICAÇÃO DE RESINA EPÓXI VINCULADO ÀS MÃOS REALISTAS (2D/3D)
  // O antigo modelo 3D do rodo cinza gigante foi completamente removido.
  // ===========================================================================
  const aluminumSqueegee = new THREE.Group();
  aluminumSqueegee.name = 'aluminumNotchedSqueegeeRemoved';
  aluminumSqueegee.visible = false;

  const spreadMaskCanvas = document.createElement('canvas');
  spreadMaskCanvas.width = 512;
  spreadMaskCanvas.height = 512;
  const spreadMaskCtx = spreadMaskCanvas.getContext('2d')!;
  spreadMaskCtx.fillStyle = '#000000';
  spreadMaskCtx.fillRect(0, 0, 512, 512);

  const spreadMaskTexture = new THREE.CanvasTexture(spreadMaskCanvas);
  spreadMaskTexture.minFilter = THREE.LinearFilter;
  spreadMaskTexture.magFilter = THREE.LinearFilter;

  // 4A. MÁSCARA DE SUJEIRA DINÂMICA COMPARTILHADA (512x512 CanvasTexture unificada entre 1ªP e 3ªP)
  const dirtMaskData = getSharedDirtMaskCanvasTexture(DIRT_MASK_RESOLUTION, '#4a4e54');
  const dirtOverlayMat = new THREE.MeshStandardMaterial({
    map: dirtMaskData.texture,
    transparent: true,
    opacity: 0.92,
    roughness: 0.96,
    metalness: 0.0,
    depthWrite: false,
  });
  const dirtOverlayGeo = new THREE.PlaneGeometry(1, 1, 64, 64);
  const dirtOverlayMesh = new THREE.Mesh(dirtOverlayGeo, dirtOverlayMat);
  dirtOverlayMesh.name = 'floorDirtMaskOverlay';
  dirtOverlayMesh.rotation.x = -Math.PI / 2;
  dirtOverlayMesh.position.set(0, 0.005, 0);
  dirtOverlayMesh.visible = true;
  rootGroup.add(dirtOverlayMesh);

  let prevVacuumCanvasPt: { x: number; y: number } | null = null;

  let prevBladeCanvasPts: { lx: number; ly: number; rx: number; ry: number } | null = null;
  let isInteractiveResinActive = false;
  let resinCuringTimer = 0;
  const RESIN_CURING_DURATION = 12.0;
  let isResinSpreadingThisFrame = false;

  // Local Clipping Planes for Real-Time Floor Leveling Transformation
  const levelingClipAhead = new THREE.Plane(new THREE.Vector3(1, 0, 0), 100);
  const levelingClipBehind = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 100);

  // ===========================================================================
  // 4B. 3D FLOOR DEFECT MESHES (BOLHAS DE AR, ONDULAÇÕES DAS MÃOS E PEGADAS)
  // ===========================================================================
  const defectsRootGroup = new THREE.Group();
  defectsRootGroup.name = 'floorDefectsGroup';

  // 1. Air Bubbles Group (Dezenas de pequenas esferas cinzas/translúcidas flutuando na superfície do piso para simular BOLHAS DE AR por falta do Rolo Fura-Bolhas)
  const airBubblesGroup = new THREE.Group();
  airBubblesGroup.name = 'airBubblesGroup';
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
    clearcoat: 1.0,
  });
  const bubbleRingMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  for (let b = 0; b < 56; b++) {
    const bx = ((b * 73) % 440) / 100 - 2.2;
    const bz = ((b * 127) % 380) / 100 - 1.5;
    const rad = 0.018 + (b % 4) * 0.009;
    const bubbleSphere = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 10), bubbleMat);
    bubbleSphere.scale.set(1.2, 0.55, 1.2);
    bubbleSphere.position.set(bx, 0.012, bz);
    airBubblesGroup.add(bubbleSphere);

    if (b % 2 === 0) {
      const craterRing = new THREE.Mesh(
        new THREE.RingGeometry(rad * 0.9, rad * 1.45, 16),
        bubbleRingMat
      );
      craterRing.rotation.x = -Math.PI / 2;
      craterRing.position.set(bx, 0.009, bz);
      airBubblesGroup.add(craterRing);
    }
  }

  // 2. Undulations Group (Ondulações e marcas de dedos no epóxi por falta do Rodo Dentado)
  const undulationsGroup = new THREE.Group();
  undulationsGroup.name = 'undulationsGroup';
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.68,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
  });
  for (let u = 0; u < 16; u++) {
    const ux = -1.8 + (u % 4) * 1.15;
    const uz = -1.2 + Math.floor(u / 4) * 0.85;
    const waveTube = new THREE.Mesh(
      new THREE.TorusGeometry(0.28 + (u % 3) * 0.08, 0.014, 8, 24, Math.PI * 0.85),
      ridgeMat
    );
    waveTube.rotation.x = -Math.PI / 2;
    waveTube.rotation.z = u * 0.6;
    waveTube.scale.set(1.0, 1.0, 0.35);
    waveTube.position.set(ux, 0.007, uz);
    undulationsGroup.add(waveTube);
  }

  // 3. Footprints Group (Marcas destrutivas de pegadas de botas na resina fresca por falta do Sapato de Prego)
  const footprintsGroup = new THREE.Group();
  footprintsGroup.name = 'footprintsGroup';

  const footprintColorCanvas = document.createElement('canvas');
  footprintColorCanvas.width = 256;
  footprintColorCanvas.height = 512;
  const ctxColor = footprintColorCanvas.getContext('2d');
  if (ctxColor) {
    ctxColor.clearRect(0, 0, 256, 512);

    // Halo / Meniscus of displaced resin around sole
    ctxColor.fillStyle = 'rgba(226, 232, 240, 0.28)';
    ctxColor.beginPath();
    ctxColor.ellipse(128, 256, 76, 220, 0, 0, Math.PI * 2);
    ctxColor.fill();

    // Outer sole shape (anatomical boot sole outline)
    ctxColor.fillStyle = '#1e293b';
    ctxColor.beginPath();
    ctxColor.moveTo(128, 80);
    ctxColor.bezierCurveTo(200, 80, 210, 180, 175, 260);
    ctxColor.bezierCurveTo(155, 300, 155, 340, 180, 410);
    ctxColor.bezierCurveTo(190, 440, 66, 440, 76, 410);
    ctxColor.bezierCurveTo(101, 340, 101, 300, 81, 260);
    ctxColor.bezierCurveTo(46, 180, 56, 80, 128, 80);
    ctxColor.closePath();
    ctxColor.fill();

    // Lugs / cleats inside forefoot and heel
    ctxColor.fillStyle = '#0f172a';
    for (let i = 0; i < 5; i++) {
      ctxColor.fillRect(75, 100 + i * 30, 106, 18);
    }
    for (let i = 0; i < 3; i++) {
      ctxColor.fillRect(85, 370 + i * 22, 86, 14);
    }

    // Lighter grooves / details between cleats
    ctxColor.fillStyle = '#475569';
    for (let i = 0; i < 4; i++) {
      ctxColor.fillRect(80, 115 + i * 30, 96, 6);
    }
  }
  const footprintColorTex = new THREE.CanvasTexture(footprintColorCanvas);

  const footprintBumpCanvas = document.createElement('canvas');
  footprintBumpCanvas.width = 256;
  footprintBumpCanvas.height = 512;
  const ctxBump = footprintBumpCanvas.getContext('2d');
  if (ctxBump) {
    ctxBump.fillStyle = '#808080';
    ctxBump.fillRect(0, 0, 256, 512);

    ctxBump.fillStyle = '#d8d8d8';
    ctxBump.beginPath();
    ctxBump.ellipse(128, 256, 76, 220, 0, 0, Math.PI * 2);
    ctxBump.fill();

    ctxBump.fillStyle = '#707070';
    ctxBump.beginPath();
    ctxBump.moveTo(128, 80);
    ctxBump.bezierCurveTo(200, 80, 210, 180, 175, 260);
    ctxBump.bezierCurveTo(155, 300, 155, 340, 180, 410);
    ctxBump.bezierCurveTo(190, 440, 66, 440, 76, 410);
    ctxBump.bezierCurveTo(101, 340, 101, 300, 81, 260);
    ctxBump.bezierCurveTo(46, 180, 56, 80, 128, 80);
    ctxBump.closePath();
    ctxBump.fill();

    ctxBump.fillStyle = '#282828';
    for (let i = 0; i < 5; i++) {
      ctxBump.fillRect(75, 100 + i * 30, 106, 18);
    }
    for (let i = 0; i < 3; i++) {
      ctxBump.fillRect(85, 370 + i * 22, 86, 14);
    }
  }
  const footprintBumpTex = new THREE.CanvasTexture(footprintBumpCanvas);

  const footprintMat = new THREE.MeshPhysicalMaterial({
    map: footprintColorTex,
    bumpMap: footprintBumpTex,
    bumpScale: 0.008,
    transparent: true,
    opacity: 0.84,
    alphaTest: 0.04,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const bootPrintGeo = new THREE.PlaneGeometry(0.145, 0.31);
  bootPrintGeo.rotateX(-Math.PI / 2);

  for (let f = 0; f < 12; f++) {
    const fx = -1.4 + f * 0.26;
    const fz = 0.25 + (f % 2 === 0 ? -0.16 : 0.16) + Math.sin(f * 0.5) * 0.35;
    const mesh = new THREE.Mesh(bootPrintGeo, footprintMat);
    mesh.scale.x = f % 2 === 0 ? 1 : -1;
    mesh.position.set(fx, 0.0095, fz);
    mesh.rotation.y = 0.45 + (f % 2 === 0 ? 0.08 : -0.08) + Math.sin(f) * 0.15;
    footprintsGroup.add(mesh);
  }

  defectsRootGroup.add(airBubblesGroup, undulationsGroup, footprintsGroup);
  rootGroup.add(defectsRootGroup);

  // ===========================================================================
  // 4B. ÁREA DE APOIO / RECUO EXTERNA (FORA DA ÁREA DE APLICAÇÃO DE CADA CÔMODO)
  // ===========================================================================
  const supportAreaByEnv: Record<EnvironmentId, SupportAreaSpec> = {
    school: {
      minX: -3.5,
      maxX: 3.5,
      minZ: 3.0,
      maxZ: 8.4,
      doorMinX: -3.5,
      doorMaxX: 3.5,
      isExteriorRecess: true,
      workstationPos: { x: 0.25, y: 0.005, z: 5.95 },
    },
    living_room: {
      minX: -10.0,
      maxX: 10.0,
      minZ: 7.5,
      maxZ: 12.9,
      doorMinX: -10.0,
      doorMaxX: 10.0,
      isExteriorRecess: true,
      workstationPos: { x: 4.2, y: 0.005, z: 10.45 },
    },
    kitchen: {
      minX: -6.2,
      maxX: 6.2,
      minZ: 5.1,
      maxZ: 10.5,
      doorMinX: -6.2,
      doorMaxX: 6.2,
      isExteriorRecess: true,
      workstationPos: { x: 1.6, y: 0.005, z: 8.05 },
    },
    bathroom: {
      minX: -6.1,
      maxX: 6.1,
      minZ: 5.1,
      maxZ: 10.5,
      doorMinX: -6.1,
      doorMaxX: 6.1,
      isExteriorRecess: true,
      workstationPos: { x: 1.6, y: 0.005, z: 8.05 },
    },
    garage: {
      minX: -7.8,
      maxX: 7.8,
      minZ: 6.4,
      maxZ: 11.8,
      doorMinX: -7.8,
      doorMaxX: 7.8,
      isExteriorRecess: true,
      workstationPos: { x: 2.8, y: 0.005, z: 9.35 },
    },
    backyard: {
      minX: -5.4,
      maxX: 5.4,
      minZ: 5.6,
      maxZ: 11.4,
      doorMinX: -5.4,
      doorMaxX: 5.4,
      isExteriorRecess: false,
      workstationPos: { x: 0.3, y: 0.005, z: 8.65 },
    },
  };

  // Textura procedural sutil de piso arquitetônico (pedra/porcelanato acetinado de ante-sala/hall)
  // para transição contínua e natural sem faixa cinza artificial.
  const createNaturalSupportFloorTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ebe6dd';
      ctx.fillRect(0, 0, 512, 512);
      // Grão mineral suave e natural de revestimento acetinado
      for (let i = 0; i < 4200; i++) {
        const x = (i * 197 + ((i * 37) % 89)) % 512;
        const y = (i * 311 + ((i * 53) % 97)) % 512;
        const shade = 224 + ((i * 29) % 24);
        ctx.fillStyle = `rgba(${shade},${shade - 3},${shade - 8},0.22)`;
        ctx.fillRect(x, y, 2 + (i % 3), 2 + ((i >> 1) % 3));
      }
      // Paginação ampla 2x2 de porcelanato/pedra com rejunte muito discreto
      ctx.strokeStyle = 'rgba(130, 124, 114, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.lineTo(512, 256);
      ctx.moveTo(256, 0);
      ctx.lineTo(256, 512);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };
  const naturalSupportFloorTex = createNaturalSupportFloorTexture();

  const supportPaletteByEnv: Record<
    EnvironmentId,
    {
      floorColor: number;
      floorRoughness: number;
      sillColor: number;
      sillMetalness: number;
      sillRoughness: number;
      trimColor: number;
      pilasterColor: number;
      pilasterHeight: number;
    }
  > = {
    school: {
      floorColor: 0x334155,
      floorRoughness: 0.78,
      sillColor: 0x94a3b8,
      sillMetalness: 0.35,
      sillRoughness: 0.42,
      trimColor: 0x475569,
      pilasterColor: 0xe2e8f0,
      pilasterHeight: 3.4,
    },
    living_room: {
      floorColor: 0xeae4da,
      floorRoughness: 0.62,
      sillColor: 0xd6cdc0,
      sillMetalness: 0.08,
      sillRoughness: 0.34,
      trimColor: 0xc2b6a3,
      pilasterColor: 0xf7f4ee,
      pilasterHeight: 5.8,
    },
    kitchen: {
      floorColor: 0xe6e1d8,
      floorRoughness: 0.58,
      sillColor: 0xd2cabd,
      sillMetalness: 0.10,
      sillRoughness: 0.32,
      trimColor: 0xbeb4a4,
      pilasterColor: 0xf5f2ec,
      pilasterHeight: 4.0,
    },
    bathroom: {
      floorColor: 0xe4dfd6,
      floorRoughness: 0.56,
      sillColor: 0xcfc7ba,
      sillMetalness: 0.08,
      sillRoughness: 0.30,
      trimColor: 0xb8afa0,
      pilasterColor: 0xeee9e0,
      pilasterHeight: 3.9,
    },
    garage: {
      floorColor: 0xd4d2cd,
      floorRoughness: 0.76,
      sillColor: 0x9ca3af,
      sillMetalness: 0.22,
      sillRoughness: 0.44,
      trimColor: 0x8b929a,
      pilasterColor: 0xe5e7eb,
      pilasterHeight: 4.3,
    },
    backyard: {
      floorColor: 0xdcd5c8,
      floorRoughness: 0.80,
      sillColor: 0xc9bfa9,
      sillMetalness: 0.05,
      sillRoughness: 0.58,
      trimColor: 0xb5aa95,
      pilasterColor: 0xe6dfd3,
      pilasterHeight: 0.0,
    },
  };

  const buildSupportAreaVisual = (
    envId: EnvironmentId,
    spec: SupportAreaSpec,
    parentGroup: THREE.Group
  ): THREE.Mesh => {
    const padGroup = new THREE.Group();
    padGroup.name = `support_area_${envId}`;

    const palette = supportPaletteByEnv[envId];
    const padW = spec.maxX - spec.minX;
    const padD = spec.maxZ - spec.minZ;
    const centerX = (spec.minX + spec.maxX) * 0.5;
    const centerZ = (spec.minZ + spec.maxZ) * 0.5;

    const envFloorTex = naturalSupportFloorTex.clone();
    envFloorTex.repeat.set(Math.max(2, Math.round(padW / 1.8)), Math.max(2, Math.round(padD / 1.8)));
    envFloorTex.needsUpdate = true;

    const envFloorMat = new THREE.MeshStandardMaterial({
      map: envFloorTex,
      color: palette.floorColor,
      roughness: palette.floorRoughness,
      metalness: 0.03,
    });

    // Continuação natural do piso na ante-sala/hall de apoio (nivelado a y = 0.001, sem degrau)
    const padGeo = new THREE.PlaneGeometry(padW, padD);
    const padMesh = new THREE.Mesh(padGeo, envFloorMat);
    padMesh.name = `support_floor_${envId}`;
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(centerX, spec.isExteriorRecess ? 0.0008 : 0.002, centerZ);
    padMesh.receiveShadow = true;
    padGroup.add(padMesh);

    // Laje inferior discreta da ante-sala (apenas espessura estrutural abaixo de y = 0, invisível por cima)
    if (spec.isExteriorRecess) {
      const subSlabMat = new THREE.MeshStandardMaterial({
        color: palette.trimColor,
        roughness: 0.78,
        metalness: 0.05,
      });
      const slabMesh = new THREE.Mesh(new THREE.BoxGeometry(padW + 0.06, 0.10, padD + 0.04), subSlabMat);
      slabMesh.position.set(centerX, -0.051, centerZ + 0.01);
      slabMesh.receiveShadow = true;
      padGroup.add(slabMesh);
    }

    // Soleira arquitetônica rente ao piso (pedra/granito natural + filete metálico escovado de dilatação)
    const doorW = Math.max(0.6, spec.doorMaxX - spec.doorMinX);
    const doorCenterX = (spec.doorMinX + spec.doorMaxX) * 0.5;
    const sillMat = new THREE.MeshStandardMaterial({
      color: palette.sillColor,
      roughness: palette.sillRoughness,
      metalness: palette.sillMetalness,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const soleira = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.004, 0.14), sillMat);
    soleira.position.set(doorCenterX, 0.0022, spec.minZ);
    soleira.receiveShadow = true;
    padGroup.add(soleira);

    // Filete de acabamento em alumínio/latão acetinado na junta da soleira
    const jointStripMat = new THREE.MeshStandardMaterial({
      color: envId === 'living_room' || envId === 'kitchen' ? 0xcab38b : 0xa3adb8,
      roughness: 0.36,
      metalness: 0.62,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const jointStrip = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.0045, 0.018), jointStripMat);
    jointStrip.position.set(doorCenterX, 0.0026, spec.minZ - 0.068);
    jointStrip.receiveShadow = true;
    padGroup.add(jointStrip);

    // Acabamento arquitetônico coerente no vão de transição: ombreiras/pilastras laterais alinhadas às paredes
    // e rodapé baixo contínuo nas laterais (sem mureta cinza ou grade fechando o fundo!)
    if (spec.isExteriorRecess) {
      const pilasterMat = new THREE.MeshPhysicalMaterial({
        color: palette.pilasterColor,
        roughness: 0.84,
        metalness: 0.02,
      });
      const baseboardMat = new THREE.MeshStandardMaterial({
        color: 0xbda891,
        roughness: 0.65,
        metalness: 0.04,
      });

      const jambH = Math.max(2.6, palette.pilasterHeight);
      const jambW = 0.14;
      const jambD = 0.22;
      const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(jambW, jambH, jambD), pilasterMat);
      leftJamb.position.set(spec.minX - jambW * 0.5, jambH * 0.5, spec.minZ);
      leftJamb.castShadow = true;
      leftJamb.receiveShadow = true;

      const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(jambW, jambH, jambD), pilasterMat);
      rightJamb.position.set(spec.maxX + jambW * 0.5, jambH * 0.5, spec.minZ);
      rightJamb.castShadow = true;
      rightJamb.receiveShadow = true;
      padGroup.add(leftJamb, rightJamb);

      // Parede de fundo da Área de Apoio (FrontSide voltada para -Z/interior para nunca ocluir câmera externa)
      const backWallH = Math.max(3.6, palette.pilasterHeight || 4.0);
      const backWallMat = new THREE.MeshPhysicalMaterial({
        color: palette.pilasterColor,
        roughness: 0.85,
        metalness: 0.01,
        clearcoat: 0.03,
        bumpMap: livingPlasterBumpTex,
        bumpScale: 0.006,
        side: THREE.FrontSide,
      });
      const supportBackWall = new THREE.Mesh(new THREE.PlaneGeometry(padW, backWallH), backWallMat);
      supportBackWall.name = `support_back_wall_${envId}`;
      supportBackWall.position.set(centerX, backWallH * 0.5, spec.maxZ + 0.04);
      supportBackWall.rotation.y = Math.PI;
      supportBackWall.receiveShadow = true;
      supportBackWall.raycast = () => {};

      // Rodapé arquitetônico contínuo nas bordas laterais e traseira da ante-sala (~8-10 cm, acabamento limpo madeira/bege)
      const baseH = 0.09;
      const baseT = 0.024;
      const leftBase = new THREE.Mesh(new THREE.BoxGeometry(baseT, baseH, padD), baseboardMat);
      leftBase.name = `support_left_base_${envId}`;
      leftBase.position.set(spec.minX - baseT * 0.5, baseH * 0.5, centerZ);
      leftBase.receiveShadow = true;

      const rightBase = new THREE.Mesh(new THREE.BoxGeometry(baseT, baseH, padD), baseboardMat);
      rightBase.name = `support_right_base_${envId}`;
      rightBase.position.set(spec.maxX + baseT * 0.5, baseH * 0.5, centerZ);
      rightBase.receiveShadow = true;

      const rearBase = new THREE.Mesh(new THREE.BoxGeometry(padW + baseT * 2, baseH, baseT), baseboardMat);
      rearBase.name = `support_rear_base_${envId}`;
      rearBase.position.set(centerX, baseH * 0.5, spec.maxZ + baseT * 0.5);
      rearBase.receiveShadow = true;

      leftBase.visible = true;
      rightBase.visible = true;
      rearBase.visible = true;

      if (envId === 'living_room') {
        parentGroup.userData.supportAreaBaseboards = [leftBase, rightBase, rearBase];
      }

      padGroup.add(supportBackWall, leftBase, rightBase, rearBase);

      // Quebrar o paredão atrás da área de recuo com detalhes elétricos reais de obra/residência
      const wallDetailsGroup = new THREE.Group();
      wallDetailsGroup.name = `support_wall_electrical_${envId}`;
      const wsX = spec.workstationPos.x;
      const wsZ = spec.workstationPos.z;
      const clampX = (x: number, margin = 0.55) =>
        Math.max(spec.minX + margin, Math.min(spec.maxX - margin, x));

      const wallSurfaceZ = spec.maxZ + 0.038;
      const outletPlateMat = new THREE.MeshStandardMaterial({
        color: 0xf4f2ec,
        roughness: 0.42,
        metalness: 0.04,
      });
      const outletSocketMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.62,
        metalness: 0.12,
      });
      const outletTapeMat = new THREE.MeshStandardMaterial({
        color: 0xd8cca8,
        roughness: 0.92,
        metalness: 0.01,
      });

      const buildMaskedLowOutlet = (ox: number, oy: number, tag: string) => {
        const g = new THREE.Group();
        g.name = tag;
        g.position.set(ox, oy, wallSurfaceZ);

        // Espelho chanfrado branco/creme
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.132, 0.012), outletPlateMat);
        plate.position.set(0, 0, -0.006);
        plate.castShadow = true;
        plate.receiveShadow = true;
        g.add(plate);

        // Dois módulos recuados padrão NBR-14136 com 3 pinos
        for (const sy of [-0.025, 0.025]) {
          const well = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.006, 6), outletSocketMat);
          well.rotation.x = Math.PI / 2;
          well.position.set(0, sy, -0.011);
          g.add(well);
          for (const px of [-0.006, 0, 0.006]) {
            const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.004, 6), outletSocketMat);
            pin.rotation.x = Math.PI / 2;
            pin.position.set(px, sy + (px === 0 ? 0.004 : -0.002), -0.013);
            g.add(pin);
          }
        }

        // Tiras de fita crepe bege fosca (#d8cca8) coladas ao redor protegendo a tomada
        const tapeStrips: Array<{ x: number; y: number; w: number; h: number; rz: number }> = [
          { x: 0.0, y: 0.068, w: 0.116, h: 0.019, rz: 0.028 },
          { x: 0.0, y: -0.068, w: 0.114, h: 0.019, rz: -0.022 },
          { x: -0.047, y: 0.0, w: 0.018, h: 0.146, rz: 0.018 },
          { x: 0.047, y: 0.0, w: 0.018, h: 0.144, rz: -0.024 },
        ];
        for (const strip of tapeStrips) {
          const tape = new THREE.Mesh(new THREE.BoxGeometry(strip.w, strip.h, 0.003), outletTapeMat);
          tape.position.set(strip.x, strip.y, -0.003);
          tape.rotation.z = strip.rz;
          tape.receiveShadow = true;
          g.add(tape);
        }
        return g;
      };

      const outletLeftX = clampX(wsX - 1.55);
      const outletRightX = clampX(wsX + 2.15);
      wallDetailsGroup.add(
        buildMaskedLowOutlet(outletLeftX, 0.34, `support_outlet_left_${envId}`),
        buildMaskedLowOutlet(outletRightX, 0.34, `support_outlet_right_${envId}`)
      );

      // Quadro de disjuntores simples embutido (altura padrão 1.56m)
      const panelX = clampX(wsX - 0.15, 0.7);
      const breakerGroup = new THREE.Group();
      breakerGroup.name = `support_breaker_panel_${envId}`;
      breakerGroup.position.set(panelX, 1.56, wallSurfaceZ);

      const breakerBezelMat = new THREE.MeshStandardMaterial({
        color: 0xe2e5ea,
        roughness: 0.48,
        metalness: 0.08,
      });
      const breakerDoorMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.38,
        metalness: 0.05,
      });
      const breakerGapMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.72,
        metalness: 0.12,
      });
      const breakerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.012), breakerBezelMat);
      breakerBezel.position.set(0, 0, -0.006);
      breakerBezel.castShadow = true;
      breakerBezel.receiveShadow = true;
      const breakerReveal = new THREE.Mesh(new THREE.BoxGeometry(0.304, 0.404, 0.006), breakerGapMat);
      breakerReveal.position.set(0, 0, -0.011);
      const breakerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.288, 0.388, 0.009), breakerDoorMat);
      breakerDoor.position.set(0, 0, -0.013);
      breakerDoor.castShadow = true;
      breakerDoor.receiveShadow = true;
      const breakerLatch = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.044, 0.008), breakerGapMat);
      breakerLatch.position.set(-0.112, 0, -0.018);
      const warningLabel = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.024, 0.002),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
      );
      warningLabel.position.set(0.082, 0.132, -0.0185);
      breakerGroup.add(breakerBezel, breakerReveal, breakerDoor, breakerLatch, warningLabel);
      wallDetailsGroup.add(breakerGroup);

      // Extensão elétrica laranja fina saindo da tomada direita junto ao rodapé até perto da Vapo/bancada
      const orangeCordMat = new THREE.MeshStandardMaterial({
        color: 0xea580c,
        roughness: 0.46,
        metalness: 0.04,
      });
      const plugBody = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.036, 0.024), orangeCordMat);
      plugBody.position.set(outletRightX, 0.315, wallSurfaceZ - 0.020);
      plugBody.castShadow = true;
      wallDetailsGroup.add(plugBody);

      const cordEndTargetX = clampX(wsX + 1.52);
      const cordEndZ = Math.min(spec.maxZ - 0.18, wsZ + 0.34);
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(outletRightX, 0.302, wallSurfaceZ - 0.026),
        new THREE.Vector3(outletRightX - 0.02, 0.17, wallSurfaceZ - 0.055),
        new THREE.Vector3(outletRightX - 0.06, 0.012, spec.maxZ - 0.07),
        new THREE.Vector3(outletRightX - 0.24, 0.009, spec.maxZ - 0.28),
        new THREE.Vector3((outletRightX + cordEndTargetX) * 0.5 + 0.12, 0.009, (spec.maxZ + cordEndZ) * 0.5),
        new THREE.Vector3(cordEndTargetX + 0.16, 0.009, cordEndZ + 0.16),
        new THREE.Vector3(cordEndTargetX, 0.009, cordEndZ),
      ]);
      const extensionCordMesh = new THREE.Mesh(
        new THREE.TubeGeometry(cordCurve, 44, 0.0082, 8, false),
        orangeCordMat
      );
      extensionCordMesh.name = `support_orange_extension_cord_${envId}`;
      extensionCordMesh.castShadow = true;
      extensionCordMesh.receiveShadow = true;
      wallDetailsGroup.add(extensionCordMesh);

      wallDetailsGroup.traverse((obj) => {
        obj.raycast = () => {};
      });
      padGroup.add(wallDetailsGroup);
    }

    parentGroup.add(padGroup);
    return padMesh;
  };

  const schoolSupportFloorMesh = buildSupportAreaVisual('school', supportAreaByEnv.school, schoolGroup);
  const livingSupportFloorMesh = buildSupportAreaVisual('living_room', supportAreaByEnv.living_room, livingGroup);

  // Acabamento arquitetônico do Hall/Corredor Íntimo no recuo, 3 defeitos localizados realistas,
  // metadados de diagnóstico (desengraxante total, 3 peças ocas, 2 zonas de desnível) e
  // isolamento profissional de obra de 20cm com papel kraft + fita crepe nos rodapés da sala/hall/cozinha
  const livingJobsiteDetails = buildApartmentJobsiteDetails3D({
    roomWidth: livingW,
    roomDepth: livingD,
    roomHeight: livingH,
    supportArea: supportAreaByEnv.living_room,
    wallColorHex: 0xf7f4ee,
    plasterBumpMap: livingPlasterBumpTex,
  });
  legacyLoftShell.add(
    livingJobsiteDetails.hallGroup,
    livingJobsiteDetails.defectsAndDiagnosticsGroup
  );
  livingGroup.add(livingJobsiteDetails.baseboardMaskingGroup);
  livingJobsiteDetails.baseboardMaskingGroup.visible = false;
  livingFloors.floorBeforeMesh.userData.needsDegreaser = true;
  livingFloors.floorBeforeMesh.userData.hollowTiles = livingJobsiteDetails.hollowTileSpecs;
  livingFloors.floorBeforeMesh.userData.unevenZones = livingJobsiteDetails.unevenZones;

  const kitchenSupportFloorMesh = buildSupportAreaVisual('kitchen', supportAreaByEnv.kitchen, kitchenGroup);
  const bathSupportFloorMesh = buildSupportAreaVisual('bathroom', supportAreaByEnv.bathroom, bathGroup);
  const garageSupportFloorMesh = buildSupportAreaVisual('garage', supportAreaByEnv.garage, garageGroup);
  const yardSupportFloorMesh = buildSupportAreaVisual('backyard', supportAreaByEnv.backyard, yardGroup);

  const buildGenericPerimeterMaskingGroup = (w: number, d: number, name: string): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;
    const kraftMat = new THREE.MeshStandardMaterial({
      color: 0xc9a87c,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0xe8d5a8,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const hw = w * 0.5 - 0.004;
    const hd = d * 0.5 - 0.004;
    const runs: Array<{ x: number; z: number; len: number; rotY: number }> = [
      { x: 0, z: -hd, len: Math.max(1, w - 0.1), rotY: 0 },
      { x: hw, z: 0, len: Math.max(1, d - 0.1), rotY: -Math.PI / 2 },
      { x: 0, z: hd, len: Math.max(1, w - 0.1), rotY: Math.PI },
      { x: -hw, z: 0, len: Math.max(1, d - 0.1), rotY: Math.PI / 2 },
    ];
    let totalLen = 0;
    for (let i = 0; i < runs.length; i++) {
      totalLen += runs[i].len;
    }
    let accLen = 0;
    for (const r of runs) {
      const segGroup = new THREE.Group();
      segGroup.position.set(r.x, 0, r.z);
      segGroup.rotation.y = r.rotY;
      segGroup.scale.set(0.0001, 1, 1);
      segGroup.visible = false;
      segGroup.userData.maskSegLen = r.len;
      segGroup.userData.maskBaseX = r.x;
      segGroup.userData.maskBaseZ = r.z;
      segGroup.userData.maskDirX = Math.cos(r.rotY);
      segGroup.userData.maskDirZ = -Math.sin(r.rotY);
      segGroup.userData.maskStartFrac = totalLen > 0 ? accLen / totalLen : 0;
      accLen += r.len;
      segGroup.userData.maskEndFrac = totalLen > 0 ? accLen / totalLen : 1;

      const band = new THREE.Mesh(new THREE.PlaneGeometry(r.len, 0.18), kraftMat);
      band.position.set(0, 0.095, 0.001);
      const topTape = new THREE.Mesh(new THREE.PlaneGeometry(r.len, 0.036), tapeMat);
      topTape.position.set(0, 0.185, 0.003);
      const floorTape = new THREE.Mesh(new THREE.PlaneGeometry(r.len, 0.055), tapeMat);
      floorTape.position.set(0, 0.052, 0.003);
      segGroup.add(band, topTape, floorTape);
      g.add(segGroup);
    }
    g.traverse((o) => {
      o.raycast = () => {};
    });
    g.visible = false;
    return g;
  };

  // Segmentos de isolamento Kraft + Fita Crepe exatamente para o perímetro 5,8m x 4,8m da Sala da Dona Marta
  const buildDonaMartaPerimeterMaskingGroup = (): THREE.Group => {
    const g = new THREE.Group();
    g.name = 'isolamento_obra_rodapes_dona_marta';
    const kraftMat = new THREE.MeshStandardMaterial({
      color: 0xc9a87c,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0xe8d5a8,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const hw = DONA_MARTA_W * 0.5 - 0.019;
    const hd = DONA_MARTA_D * 0.5 - 0.019;
    const DOOR_CLEARANCE = 0.06;
    const ENTRY_DOOR_WIDTH = 0.88;
    const ENTRY_DOOR_JAMB_PAD = 0.08;
    const CORRIDOR_JAMB_PAD = 0.065;

    type MaskInterval = [number, number];
    const mergeIntervals = (raw: MaskInterval[], minBound: number, maxBound: number): MaskInterval[] => {
      const clamped: MaskInterval[] = [];
      for (let i = 0; i < raw.length; i++) {
        const a = Math.max(minBound, Math.min(raw[i][0], raw[i][1]));
        const b = Math.min(maxBound, Math.max(raw[i][0], raw[i][1]));
        if (b > a) clamped.push([a, b]);
      }
      clamped.sort((p, q) => p[0] - q[0]);
      const merged: MaskInterval[] = [];
      for (let i = 0; i < clamped.length; i++) {
        const cur = clamped[i];
        if (merged.length === 0 || cur[0] > merged[merged.length - 1][1]) {
          merged.push([cur[0], cur[1]]);
        } else if (cur[1] > merged[merged.length - 1][1]) {
          merged[merged.length - 1][1] = cur[1];
        }
      }
      return merged;
    };

    const subtractCutouts = (
      minBound: number,
      maxBound: number,
      cutouts: MaskInterval[],
      minSegLen = 0.08
    ): MaskInterval[] => {
      const merged = mergeIntervals(cutouts, minBound, maxBound);
      const out: MaskInterval[] = [];
      let cursor = minBound;
      for (let i = 0; i < merged.length; i++) {
        const [cMin, cMax] = merged[i];
        if (cMin - cursor >= minSegLen) out.push([cursor, cMin]);
        if (cMax > cursor) cursor = cMax;
      }
      if (maxBound - cursor >= minSegLen) out.push([cursor, maxBound]);
      return out;
    };

    // Recortes explícitos com folga de 0.06m fora das guarnições:
    // - Parede Leste (+X): porta de entrada em DOOR_CENTER_Z = 0.85, DOOR_WIDTH = 0.88
    // - Parede Norte (-Z): vão do corredor/hall interno em dmCorridorCenterX = -1.45, dmCorridorW = 1.04
    const southCutouts: MaskInterval[] = [];
    const westCutouts: MaskInterval[] = [];
    const northCutouts: MaskInterval[] = [
      [
        dmCorridorCenterX - dmCorridorW * 0.5 - CORRIDOR_JAMB_PAD - DOOR_CLEARANCE,
        dmCorridorCenterX + dmCorridorW * 0.5 + CORRIDOR_JAMB_PAD + DOOR_CLEARANCE,
      ],
    ];
    const eastCutouts: MaskInterval[] = [
      [
        dmRightDoorZ - ENTRY_DOOR_WIDTH * 0.5 - ENTRY_DOOR_JAMB_PAD - DOOR_CLEARANCE,
        dmRightDoorZ + ENTRY_DOOR_WIDTH * 0.5 + ENTRY_DOOR_JAMB_PAD + DOOR_CLEARANCE,
      ],
    ];

    // Inspeção única na criação sobre donaMartaRoomShell.group para recortar também portas internas do recuo/hall
    const southWallSpans: MaskInterval[] = [];
    const westWallSpans: MaskInterval[] = [];
    const northWallSpans: MaskInterval[] = [];
    const eastWallSpans: MaskInterval[] = [];
    const doorNameRe = /(door|porta|jamb|guarnic|batente|casing|portal|corridor|corredor|soleira|threshold|sill|passagem)/i;
    const jambNameRe = /(jamb|guarnic|batente|casing|trim)/i;
    const sillNameRe = /(soleira|threshold|sill)/i;
    const leafNameRe = /(leaf|folha|panel)/i;
    const ignoreNameRe = /(window|janela|curtain|cortina|gate|portao|rodape|baseboard|floor|piso|ceiling|teto|lamp|light|luz)/i;
    const tmpBox = new THREE.Box3();
    const wallProx = 0.30;

    donaMartaRoomShell.group.updateMatrixWorld(true);
    const scanShellDoorsAndWalls = (obj: THREE.Object3D, inDoorContext: boolean): void => {
      const name = obj.name || '';
      if (ignoreNameRe.test(name)) return;
      const isDoorNamed = doorNameRe.test(name);
      const isDoorNode = inDoorContext || isDoorNamed;

      if (isDoorNode) {
        tmpBox.setFromObject(obj);
        if (!tmpBox.isEmpty()) {
          const isSill = sillNameRe.test(name);
          const isJamb = jambNameRe.test(name);
          const reachesFloor = tmpBox.min.y <= 0.25 && (isSill ? tmpBox.max.y <= 0.25 : tmpBox.max.y >= 1.50);
          if (reachesFloor) {
            const spanX = tmpBox.max.x - tmpBox.min.x;
            const spanZ = tmpBox.max.z - tmpBox.min.z;
            const minSpan = isJamb ? 0.02 : 0.45;
            const maxSpan = isJamb ? 0.30 : 2.30;
            const pad = obj instanceof THREE.Mesh && leafNameRe.test(name)
              ? ENTRY_DOOR_JAMB_PAD + DOOR_CLEARANCE
              : DOOR_CLEARANCE;
            let matched = false;
            if (tmpBox.min.z <= -hd + wallProx && tmpBox.max.z >= -hd - wallProx && spanZ <= 0.65 && spanX >= minSpan && spanX <= maxSpan) {
              northCutouts.push([tmpBox.min.x - pad, tmpBox.max.x + pad]);
              matched = true;
            }
            if (tmpBox.min.z <= hd + wallProx && tmpBox.max.z >= hd - wallProx && spanZ <= 0.65 && spanX >= minSpan && spanX <= maxSpan) {
              southCutouts.push([tmpBox.min.x - pad, tmpBox.max.x + pad]);
              matched = true;
            }
            if (tmpBox.min.x <= -hw + wallProx && tmpBox.max.x >= -hw - wallProx && spanX <= 0.65 && spanZ >= minSpan && spanZ <= maxSpan) {
              westCutouts.push([tmpBox.min.z - pad, tmpBox.max.z + pad]);
              matched = true;
            }
            if (tmpBox.min.x <= hw + wallProx && tmpBox.max.x >= hw - wallProx && spanX <= 0.65 && spanZ >= minSpan && spanZ <= maxSpan) {
              eastCutouts.push([tmpBox.min.z - pad, tmpBox.max.z + pad]);
              matched = true;
            }
            if (matched) return;
          }
        }
      } else if (obj instanceof THREE.Mesh) {
        tmpBox.setFromObject(obj);
        if (!tmpBox.isEmpty() && tmpBox.min.y <= 0.15 && tmpBox.max.y >= 0.45) {
          const spanX = tmpBox.max.x - tmpBox.min.x;
          const spanZ = tmpBox.max.z - tmpBox.min.z;
          if (tmpBox.min.z <= -hd + wallProx && tmpBox.max.z >= -hd - wallProx && spanZ <= 0.35 && spanX >= 0.15) {
            northWallSpans.push([tmpBox.min.x, tmpBox.max.x]);
          }
          if (tmpBox.min.z <= hd + wallProx && tmpBox.max.z >= hd - wallProx && spanZ <= 0.35 && spanX >= 0.15) {
            southWallSpans.push([tmpBox.min.x, tmpBox.max.x]);
          }
          if (tmpBox.min.x <= -hw + wallProx && tmpBox.max.x >= -hw - wallProx && spanX <= 0.35 && spanZ >= 0.15) {
            westWallSpans.push([tmpBox.min.z, tmpBox.max.z]);
          }
          if (tmpBox.min.x <= hw + wallProx && tmpBox.max.x >= hw - wallProx && spanX <= 0.35 && spanZ >= 0.15) {
            eastWallSpans.push([tmpBox.min.z, tmpBox.max.z]);
          }
        }
      }

      for (let i = 0; i < obj.children.length; i++) {
        scanShellDoorsAndWalls(obj.children[i], isDoorNode);
      }
    };
    scanShellDoorsAndWalls(donaMartaRoomShell.group, false);

    // Qualquer abertura estrutural >= 0.45m detectada nas paredes (ex.: vão/portal do hall) vira recorte com folga de 0.06m
    const addWallGapCutouts = (
      spans: MaskInterval[],
      minBound: number,
      maxBound: number,
      targetCutouts: MaskInterval[]
    ): void => {
      if (spans.length === 0) return;
      const gaps = subtractCutouts(minBound, maxBound, spans, 0.45);
      for (let i = 0; i < gaps.length; i++) {
        targetCutouts.push([gaps[i][0] - DOOR_CLEARANCE, gaps[i][1] + DOOR_CLEARANCE]);
      }
    };
    addWallGapCutouts(southWallSpans, -hw, hw, southCutouts);
    addWallGapCutouts(westWallSpans, -hd, hd, westCutouts);
    addWallGapCutouts(northWallSpans, -hw, hw, northCutouts);
    addWallGapCutouts(eastWallSpans, -hd, hd, eastCutouts);
    const otherWallsDetected =
      (southWallSpans.length > 0 ? 1 : 0) +
      (westWallSpans.length > 0 ? 1 : 0) +
      (eastWallSpans.length > 0 ? 1 : 0);
    if (northWallSpans.length === 0 && otherWallsDetected >= 2) {
      northCutouts.push([-hw, hw]);
    }

    const southSegs = subtractCutouts(-hw, hw, southCutouts);
    const westSegs = subtractCutouts(-hd, hd, westCutouts);
    const northSegs = subtractCutouts(-hw, hw, northCutouts);
    const eastSegs = subtractCutouts(-hd, hd, eastCutouts);

    const runs: Array<{ x: number; z: number; len: number; rotY: number }> = [];
    for (let i = southSegs.length - 1; i >= 0; i--) {
      const [a, b] = southSegs[i];
      runs.push({ x: (a + b) * 0.5, z: hd, len: b - a, rotY: Math.PI });
    }
    for (let i = westSegs.length - 1; i >= 0; i--) {
      const [a, b] = westSegs[i];
      runs.push({ x: -hw, z: (a + b) * 0.5, len: b - a, rotY: Math.PI / 2 });
    }
    for (let i = 0; i < northSegs.length; i++) {
      const [a, b] = northSegs[i];
      runs.push({ x: (a + b) * 0.5, z: -hd, len: b - a, rotY: 0 });
    }
    for (let i = 0; i < eastSegs.length; i++) {
      const [a, b] = eastSegs[i];
      runs.push({ x: hw, z: (a + b) * 0.5, len: b - a, rotY: -Math.PI / 2 });
    }
    let totalLen = 0;
    for (let i = 0; i < runs.length; i++) {
      totalLen += runs[i].len;
    }
    let accLen = 0;
    for (const r of runs) {
      const segGroup = new THREE.Group();
      segGroup.position.set(r.x, 0, r.z);
      segGroup.rotation.y = r.rotY;
      segGroup.scale.set(0.0001, 1, 1);
      segGroup.visible = false;
      segGroup.userData.maskSegLen = r.len;
      segGroup.userData.maskBaseX = r.x;
      segGroup.userData.maskBaseZ = r.z;
      segGroup.userData.maskDirX = Math.cos(r.rotY);
      segGroup.userData.maskDirZ = -Math.sin(r.rotY);
      segGroup.userData.maskStartFrac = totalLen > 0 ? accLen / totalLen : 0;
      accLen += r.len;
      segGroup.userData.maskEndFrac = totalLen > 0 ? accLen / totalLen : 1;

      const band = new THREE.Mesh(new THREE.PlaneGeometry(r.len, 0.16), kraftMat);
      band.position.set(0, 0.095, 0.002);
      const topTape = new THREE.Mesh(new THREE.PlaneGeometry(r.len, 0.032), tapeMat);
      topTape.position.set(0, 0.175, 0.0035);
      const floorTape = new THREE.Mesh(new THREE.PlaneGeometry(r.len, 0.055), tapeMat);
      floorTape.position.set(0, 0.050, 0.0035);
      segGroup.add(band, topTape, floorTape);
      g.add(segGroup);
    }
    g.traverse((o) => {
      o.raycast = () => {};
    });
    g.visible = false;
    return g;
  };
  const donaMartaPerimeterMaskingGroup = buildDonaMartaPerimeterMaskingGroup();
  livingGroup.add(donaMartaPerimeterMaskingGroup);

  const kitchenMaskingGroup = buildGenericPerimeterMaskingGroup(kitchenW, kitchenD, 'isolamento_obra_rodapes_kitchen');
  const bathMaskingGroup = buildGenericPerimeterMaskingGroup(bathW, bathD, 'isolamento_obra_rodapes_bathroom');
  const garageMaskingGroup = buildGenericPerimeterMaskingGroup(garageW, garageD, 'isolamento_obra_rodapes_garage');
  const backyardMaskingGroup = buildGenericPerimeterMaskingGroup(12, 10, 'isolamento_obra_rodapes_backyard');
  kitchenGroup.add(kitchenMaskingGroup);
  bathGroup.add(bathMaskingGroup);
  garageGroup.add(garageMaskingGroup);
  yardGroup.add(backyardMaskingGroup);

  const perimeterMaskingByEnv: Record<EnvironmentId, THREE.Group> = {
    school: livingJobsiteDetails.baseboardMaskingGroup,
    living_room: livingJobsiteDetails.baseboardMaskingGroup,
    kitchen: kitchenMaskingGroup,
    bathroom: bathMaskingGroup,
    garage: garageMaskingGroup,
    backyard: backyardMaskingGroup,
  };
  const perimeterMaskingEnvs = Object.keys(perimeterMaskingByEnv) as EnvironmentId[];
  let perimeterMaskingPct = 0;

  let cachedContainmentMaskEnvId: EnvironmentId | null = null;
  let cachedContainmentMaskPreset: 'default' | 'dona_marta' | null = null;
  let cachedContainmentMaskChildSig = -1;
  const containmentMaskWalkStack: THREE.Object3D[] = [];
  const cachedLegacyBlueTapeNodes: THREE.Object3D[] = [];
  const LEGACY_BLUE_TAPE_OR_CONTAINMENT_RE =
    /^(threshold_blue_tape_stripe|(bs|cg|og|cd)_portal_threshold_blue_tape|(cg|pm|og|cd)_containment_masking_tape_group|dona_marta_baseboard_blue_tape_protection)$/;

  const hideObjectTreeZeroGc = (root: THREE.Object3D | null) => {
    if (!root) return;
    root.visible = false;
    containmentMaskWalkStack.length = 0;
    const topChildren = root.children;
    for (let i = topChildren.length - 1; i >= 0; i--) {
      containmentMaskWalkStack.push(topChildren[i]);
    }
    while (containmentMaskWalkStack.length > 0) {
      const node = containmentMaskWalkStack.pop()!;
      node.visible = false;
      const sub = node.children;
      for (let i = sub.length - 1; i >= 0; i--) {
        containmentMaskWalkStack.push(sub[i]);
      }
    }
  };

  const silenceLegacyPerimeterMaskingMeshes = () => {
    for (let i = 0; i < perimeterMaskingEnvs.length; i++) {
      const grp = perimeterMaskingByEnv[perimeterMaskingEnvs[i]];
      if (!grp) continue;
      grp.visible = false;
      const children = grp.children;
      for (let j = 0; j < children.length; j++) {
        children[j].visible = false;
      }
    }
    donaMartaPerimeterMaskingGroup.visible = false;
    for (let j = 0; j < donaMartaPerimeterMaskingGroup.children.length; j++) {
      donaMartaPerimeterMaskingGroup.children[j].visible = false;
    }
    livingJobsiteDetails.baseboardMaskingGroup.visible = false;
    for (let j = 0; j < livingJobsiteDetails.baseboardMaskingGroup.children.length; j++) {
      livingJobsiteDetails.baseboardMaskingGroup.children[j].visible = false;
    }
    hideObjectTreeZeroGc(dmBaseboardAndBlueTapeGroup);

    const parentChildCount = rootGroup.parent ? rootGroup.parent.children.length : 0;
    const currentChildSig = rootGroup.children.length * 10007 + parentChildCount;
    let hasDetachedCache = false;
    for (let i = 0; i < cachedLegacyBlueTapeNodes.length; i++) {
      if (cachedLegacyBlueTapeNodes[i].parent === null) {
        hasDetachedCache = true;
        break;
      }
    }
    const needsLookup =
      cachedContainmentMaskEnvId !== activeEnvId ||
      cachedContainmentMaskPreset !== activeLivingRoomPreset ||
      currentChildSig !== cachedContainmentMaskChildSig ||
      hasDetachedCache;

    if (needsLookup) {
      cachedContainmentMaskEnvId = activeEnvId;
      cachedContainmentMaskPreset = activeLivingRoomPreset;
      cachedContainmentMaskChildSig = currentChildSig;
      cachedLegacyBlueTapeNodes.length = 0;

      const scanRoot: THREE.Object3D = rootGroup.parent ?? rootGroup;
      containmentMaskWalkStack.length = 0;
      containmentMaskWalkStack.push(scanRoot);
      while (containmentMaskWalkStack.length > 0) {
        const node = containmentMaskWalkStack.pop()!;
        const nm = node.name;
        if (nm && LEGACY_BLUE_TAPE_OR_CONTAINMENT_RE.test(nm)) {
          cachedLegacyBlueTapeNodes.push(node);
          continue;
        }
        const sub = node.children;
        for (let i = sub.length - 1; i >= 0; i--) {
          containmentMaskWalkStack.push(sub[i]);
        }
      }
    }

    for (let i = 0; i < cachedLegacyBlueTapeNodes.length; i++) {
      hideObjectTreeZeroGc(cachedLegacyBlueTapeNodes[i]);
    }
  };

  // Pool Único Zero-GC de Tiras Verticais no Rodapé (128 meshes pré-alocados)
  const MAX_TAPE_CELLS = 128;
  const unifiedTapeGeo = new THREE.BoxGeometry(1, 0.055, 0.004);
  const unifiedTapeMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5a8,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const unifiedBaseboardTapeGroup = new THREE.Group();
  unifiedBaseboardTapeGroup.name = 'unified_baseboard_tape_group';
  unifiedBaseboardTapeGroup.renderOrder = 5;
  const unifiedTapeNoopRaycast = () => {};
  unifiedBaseboardTapeGroup.raycast = unifiedTapeNoopRaycast;
  rootGroup.add(unifiedBaseboardTapeGroup);

  const unifiedTapeMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_TAPE_CELLS; i++) {
    const m = new THREE.Mesh(unifiedTapeGeo, unifiedTapeMat);
    m.visible = false;
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 5;
    m.raycast = unifiedTapeNoopRaycast;
    unifiedBaseboardTapeGroup.add(m);
    unifiedTapeMeshes.push(m);
  }

  const tapeCellCovered = new Uint8Array(MAX_TAPE_CELLS);
  const tapeCellCenterX = new Float32Array(MAX_TAPE_CELLS);
  const tapeCellCenterZ = new Float32Array(MAX_TAPE_CELLS);
  const tapeCellNormX = new Float32Array(MAX_TAPE_CELLS);
  const tapeCellNormZ = new Float32Array(MAX_TAPE_CELLS);
  let activeTapeCellCount = 0;
  let coveredTapeCellCount = 0;
  let layoutSig = '';
  let cachedTapeEnvId: EnvironmentId | null = null;
  let cachedTapePreset: 'default' | 'dona_marta' | null = null;
  let cachedTapeW = -1;
  let cachedTapeD = -1;
  let cachedTapeMinZ = Number.NaN;
  let cachedTapeMaxZ = Number.NaN;
  let cachedTapeFloorY = Number.NaN;

  // Scratch pré-alocado para reconstrução de layout (apenas na troca de cômodo/preset)
  const tapeScratchBox = new THREE.Box3();
  const tapeWallRaycaster = new THREE.Raycaster();
  const tapeRayOrigin = new THREE.Vector3();
  const tapeRayDir = new THREE.Vector3();
  const tapeRayHits: THREE.Intersection[] = [];
  const TAPE_BASEBOARD_RE = /(rodape|baseboard)/i;
  const TAPE_DM_IGNORE_RE = /(window|janela|curtain|cortina|gate|portao|rodape|baseboard|floor|piso|ceiling|teto|lamp|light|luz|tarp|lona|moveis|furniture)/i;
  const TAPE_DM_DOOR_RE = /(door|porta|jamb|guarnic|batente|casing|portal|corridor|corredor|soleira|threshold|sill|passagem)/i;
  const MAX_TAPE_RUNS = 24;
  const runWallKind = new Uint8Array(MAX_TAPE_RUNS); // 0=N(-Z), 1=S(+Z), 2=W(-X), 3=E(+X)
  const runStart = new Float32Array(MAX_TAPE_RUNS);
  const runEnd = new Float32Array(MAX_TAPE_RUNS);
  const runWallCoord = new Float32Array(MAX_TAPE_RUNS);
  const runInset = new Float32Array(MAX_TAPE_RUNS);
  let activeRunCount = 0;

  const pushTapeRun = (
    wallKind: number,
    start: number,
    end: number,
    wallCoord: number,
    inset: number
  ) => {
    if (end - start < 0.08 || activeRunCount >= MAX_TAPE_RUNS) return;
    runWallKind[activeRunCount] = wallKind;
    runStart[activeRunCount] = start;
    runEnd[activeRunCount] = end;
    runWallCoord[activeRunCount] = wallCoord;
    runInset[activeRunCount] = inset;
    activeRunCount++;
  };

  const measureBaseboardProtrusionOnWall = (
    searchRoot: THREE.Object3D,
    wallAxis: 'x' | 'z',
    wallCoord: number,
    inwardSign: 1 | -1,
    floorY: number
  ): number => {
    let maxProt = 0;
    containmentMaskWalkStack.length = 0;
    containmentMaskWalkStack.push(searchRoot);
    while (containmentMaskWalkStack.length > 0) {
      const node = containmentMaskWalkStack.pop()!;
      const isNamedBaseboard =
        TAPE_BASEBOARD_RE.test(node.name || '') ||
        (node.parent ? TAPE_BASEBOARD_RE.test(node.parent.name || '') : false) ||
        (node.parent && node.parent.parent ? TAPE_BASEBOARD_RE.test(node.parent.parent.name || '') : false);
      if ((node as THREE.Mesh).isMesh && isNamedBaseboard && node.visible) {
        tapeScratchBox.setFromObject(node);
        if (
          !tapeScratchBox.isEmpty() &&
          tapeScratchBox.min.y <= floorY + 0.04 &&
          tapeScratchBox.max.y >= floorY + 0.04 &&
          tapeScratchBox.max.y <= floorY + 0.25
        ) {
          if (wallAxis === 'z') {
            const spanZ = tapeScratchBox.max.z - tapeScratchBox.min.z;
            if (
              spanZ <= 0.06 &&
              tapeScratchBox.min.z <= wallCoord + 0.05 &&
              tapeScratchBox.max.z >= wallCoord - 0.05
            ) {
              const prot =
                inwardSign > 0
                  ? Math.max(0, tapeScratchBox.max.z - wallCoord)
                  : Math.max(0, wallCoord - tapeScratchBox.min.z);
              if (prot > maxProt) maxProt = prot;
            }
          } else {
            const spanX = tapeScratchBox.max.x - tapeScratchBox.min.x;
            if (
              spanX <= 0.06 &&
              tapeScratchBox.min.x <= wallCoord + 0.05 &&
              tapeScratchBox.max.x >= wallCoord - 0.05
            ) {
              const prot =
                inwardSign > 0
                  ? Math.max(0, tapeScratchBox.max.x - wallCoord)
                  : Math.max(0, wallCoord - tapeScratchBox.min.x);
              if (prot > maxProt) maxProt = prot;
            }
          }
        }
      }
      const sub = node.children;
      for (let i = sub.length - 1; i >= 0; i--) {
        containmentMaskWalkStack.push(sub[i]);
      }
    }
    return Math.min(0.03, Math.max(0, maxProt));
  };

  type TapeInterval = [number, number];
  const mergeAndSubtractIntervals = (
    minBound: number,
    maxBound: number,
    cutouts: TapeInterval[],
    minLen = 0.10
  ): TapeInterval[] => {
    const clamped: TapeInterval[] = [];
    for (let i = 0; i < cutouts.length; i++) {
      const a = Math.max(minBound, Math.min(cutouts[i][0], cutouts[i][1]));
      const b = Math.min(maxBound, Math.max(cutouts[i][0], cutouts[i][1]));
      if (b > a) clamped.push([a, b]);
    }
    clamped.sort((p, q) => p[0] - q[0]);
    const out: TapeInterval[] = [];
    let cursor = minBound;
    for (let i = 0; i < clamped.length; i++) {
      const [cMin, cMax] = clamped[i];
      if (cMin - cursor >= minLen) out.push([cursor, cMin]);
      if (cMax > cursor) cursor = cMax;
    }
    if (maxBound - cursor >= minLen) out.push([cursor, maxBound]);
    return out;
  };

  const scanDonaMartaWallRuns = (
    minX: number,
    maxX: number,
    appMinZ: number,
    appMaxZ: number,
    recessMinZ: number,
    floorY: number,
    insetN: number,
    insetS: number,
    insetW: number,
    insetE: number
  ) => {
    donaMartaRoomShell.group.updateMatrixWorld(true);
    const northCutouts: TapeInterval[] = [];
    const southCutouts: TapeInterval[] = [];
    // Exclui espessura dos pilares divisórios em z ∈ [-2.16, -1.98] nas paredes laterais
    const westCutouts: TapeInterval[] = [[appMinZ - 0.16, appMinZ + 0.02]];
    // Exclui porta principal (+0.85), pilares divisórios e porta interna direita do recuo (-3.20)
    const eastCutouts: TapeInterval[] = [
      [dmRightDoorZ - 0.58, dmRightDoorZ + 0.58],
      [appMinZ - 0.16, appMinZ + 0.02],
      [-3.69, -2.71],
    ];

    // Detecta portas/guarnições no shell da Dona Marta estritamente dentro da área útil + recuo
    const walkDoors = (obj: THREE.Object3D, inDoorCtx: boolean) => {
      if (obj === donaMartaGateGroup) return;
      const name = obj.name || '';
      if (TAPE_DM_IGNORE_RE.test(name)) return;
      const isDoorNode = inDoorCtx || TAPE_DM_DOOR_RE.test(name);
      if (isDoorNode) {
        tapeScratchBox.setFromObject(obj);
        if (!tapeScratchBox.isEmpty()) {
          const reachesFloor = tapeScratchBox.min.y <= floorY + 0.25 && tapeScratchBox.max.y >= floorY + 0.15;
          if (reachesFloor) {
            const spanX = tapeScratchBox.max.x - tapeScratchBox.min.x;
            const spanZ = tapeScratchBox.max.z - tapeScratchBox.min.z;
            const pad = 0.06;
            if (tapeScratchBox.min.z <= appMinZ + 0.30 && tapeScratchBox.max.z >= appMinZ - 0.30 && spanZ <= 0.65 && spanX >= 0.04 && spanX <= 2.40) {
              northCutouts.push([tapeScratchBox.min.x - pad, tapeScratchBox.max.x + pad]);
            }
            if (tapeScratchBox.min.z <= appMaxZ + 0.30 && tapeScratchBox.max.z >= appMaxZ - 0.30 && spanZ <= 0.65 && spanX >= 0.04 && spanX <= 2.40) {
              southCutouts.push([tapeScratchBox.min.x - pad, tapeScratchBox.max.x + pad]);
            }
            if (
              tapeScratchBox.min.x <= minX + 0.30 &&
              tapeScratchBox.max.x >= minX - 0.30 &&
              tapeScratchBox.max.z >= recessMinZ - 0.20 &&
              tapeScratchBox.min.z <= appMaxZ + 0.20 &&
              spanX <= 0.65 &&
              spanZ >= 0.04 &&
              spanZ <= 2.40
            ) {
              westCutouts.push([tapeScratchBox.min.z - pad, tapeScratchBox.max.z + pad]);
            }
            if (
              tapeScratchBox.min.x <= maxX + 0.30 &&
              tapeScratchBox.max.x >= maxX - 0.30 &&
              tapeScratchBox.max.z >= recessMinZ - 0.20 &&
              tapeScratchBox.min.z <= appMaxZ + 0.20 &&
              spanX <= 0.65 &&
              spanZ >= 0.04 &&
              spanZ <= 2.40
            ) {
              eastCutouts.push([tapeScratchBox.min.z - pad, tapeScratchBox.max.z + pad]);
            }
            return;
          }
        }
      }
      const ch = obj.children;
      for (let i = 0; i < ch.length; i++) {
        walkDoors(ch[i], isDoorNode);
      }
    };
    walkDoors(donaMartaRoomShell.group, false);

    // Amostragem geométrica (raycast único na reconstrução) estrita ao perímetro útil (sala + recuo até recessMinZ)
    const sampleWallByRaycast = (
      wallKind: number,
      boundMin: number,
      boundMax: number,
      wallCoord: number,
      inset: number,
      cutouts: TapeInterval[]
    ) => {
      const sampleStep = 0.06;
      const sampleCount = Math.max(8, Math.floor((boundMax - boundMin - 0.06) / sampleStep));
      const span = boundMax - boundMin - 0.06;
      tapeWallRaycaster.near = 0.01;
      tapeWallRaycaster.far = 0.42;
      let segStart = Number.NaN;
      const wallHitsIntervals: TapeInterval[] = [];

      for (let s = 0; s <= sampleCount; s++) {
        const coord = boundMin + 0.03 + (s / sampleCount) * span;
        if (wallKind === 0) {
          tapeRayOrigin.set(coord, floorY + 0.35, wallCoord + 0.25);
          tapeRayDir.set(0, 0, -1);
        } else if (wallKind === 1) {
          tapeRayOrigin.set(coord, floorY + 0.35, wallCoord - 0.25);
          tapeRayDir.set(0, 0, 1);
        } else if (wallKind === 2) {
          tapeRayOrigin.set(wallCoord + 0.25, floorY + 0.35, coord);
          tapeRayDir.set(-1, 0, 0);
        } else {
          tapeRayOrigin.set(wallCoord - 0.25, floorY + 0.35, coord);
          tapeRayDir.set(1, 0, 0);
        }
        tapeWallRaycaster.set(tapeRayOrigin, tapeRayDir);
        tapeRayHits.length = 0;
        tapeWallRaycaster.intersectObject(donaMartaRoomShell.group, true, tapeRayHits);

        let hitWall = false;
        for (let h = 0; h < tapeRayHits.length; h++) {
          const hitObj = tapeRayHits[h].object;
          const nm = hitObj.name || '';
          if (TAPE_DM_IGNORE_RE.test(nm) || TAPE_DM_DOOR_RE.test(nm)) continue;
          let p: THREE.Object3D | null = hitObj;
          let ignoredAncestor = false;
          while (p && p !== donaMartaRoomShell.group) {
            if (p === donaMartaGateGroup || TAPE_DM_IGNORE_RE.test(p.name || '')) {
              ignoredAncestor = true;
              break;
            }
            p = p.parent;
          }
          if (ignoredAncestor) continue;
          hitWall = true;
          break;
        }

        if (hitWall) {
          if (!Number.isFinite(segStart)) segStart = Math.max(boundMin, coord - sampleStep * 0.5);
        } else if (Number.isFinite(segStart)) {
          const segEnd = Math.min(boundMax, coord - sampleStep * 0.5);
          if (segEnd - segStart >= 0.12) {
            wallHitsIntervals.push([segStart, segEnd]);
          }
          segStart = Number.NaN;
        }
      }
      if (Number.isFinite(segStart)) {
        wallHitsIntervals.push([segStart, boundMax]);
      }

      for (let i = 0; i < wallHitsIntervals.length; i++) {
        const [a, b] = wallHitsIntervals[i];
        const cleanSegs = mergeAndSubtractIntervals(a, b, cutouts, 0.10);
        for (let j = 0; j < cleanSegs.length; j++) {
          pushTapeRun(wallKind, cleanSegs[j][0], cleanSegs[j][1], wallCoord, inset);
        }
      }
    };

    const runsBefore = activeRunCount;
    // Pilares divisórios Norte (z = -2.00) — vão central da Copa é ignorado automaticamente pelo raycast
    sampleWallByRaycast(0, minX, maxX, appMinZ, insetN, northCutouts);
    // Parede Sul da área de aplicação (z = +2.00)
    sampleWallByRaycast(1, minX, maxX, appMaxZ, insetS, southCutouts);
    // Paredes laterais Oeste (-2.40) e Leste (+2.40) cobrindo apenas área de aplicação + recuo útil [recessMinZ, appMaxZ]
    // Parede traseira do fundo do recuo (z = -5.00 / corredor) é excluída intencionalmente
    sampleWallByRaycast(2, recessMinZ, appMaxZ, minX, insetW, westCutouts);
    sampleWallByRaycast(3, recessMinZ, appMaxZ, maxX, insetE, eastCutouts);

    // Fallback defensivo restrito estritamente ao perímetro útil (área de aplicação + recuo)
    if (activeRunCount === runsBefore) {
      const sSegs = mergeAndSubtractIntervals(minX, maxX, southCutouts);
      const wSegs = mergeAndSubtractIntervals(recessMinZ, appMaxZ, westCutouts);
      const eSegs = mergeAndSubtractIntervals(recessMinZ, appMaxZ, eastCutouts);
      pushTapeRun(0, minX, minX + 0.45, appMinZ, insetN);
      pushTapeRun(0, maxX - 0.45, maxX, appMinZ, insetN);
      for (let i = 0; i < sSegs.length; i++) pushTapeRun(1, sSegs[i][0], sSegs[i][1], appMaxZ, insetS);
      for (let i = 0; i < wSegs.length; i++) pushTapeRun(2, wSegs[i][0], wSegs[i][1], minX, insetW);
      for (let i = 0; i < eSegs.length; i++) pushTapeRun(3, eSegs[i][0], eSegs[i][1], maxX, insetE);
    }
  };

  const rebuildUnifiedTapeCellsIfNeeded = () => {
    const activeEnv = environments[activeEnvId];
    const floorY = activeEnv.floorBeforeMesh.position.y;
    const isDonaMarta = activeEnvId === 'living_room' && activeLivingRoomPreset === 'dona_marta';
    const roomW = isDonaMarta ? DONA_MARTA_W : (activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM);
    const roomD = isDonaMarta ? DONA_MARTA_D : (activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM);

    const minX = -roomW * 0.5;
    const maxX = roomW * 0.5;
    // Dona Marta: área de aplicação z ∈ [-2.00, +2.00] + recuo útil até supportArea.minZ (-4.40); exclui fundo/corredor (-5.00)
    const dmAppMinZ = -2.0;
    const dmAppMaxZ = 2.0;
    const dmRecessMinZ = isDonaMarta
      ? (activeEnv.supportArea ? Math.max(-4.4, Math.min(dmAppMinZ, activeEnv.supportArea.minZ)) : -4.4)
      : -roomD * 0.5;
    const minZ = isDonaMarta ? dmRecessMinZ : -roomD * 0.5;
    const maxZ = isDonaMarta ? dmAppMaxZ : roomD * 0.5;

    // Fast-path Zero-GC: evita qualquer alocação de string quando nada mudou
    if (
      cachedTapeEnvId === activeEnvId &&
      cachedTapePreset === activeLivingRoomPreset &&
      Math.abs(roomW - cachedTapeW) < 1e-4 &&
      Math.abs(roomD - cachedTapeD) < 1e-4 &&
      Math.abs(minZ - cachedTapeMinZ) < 1e-4 &&
      Math.abs(maxZ - cachedTapeMaxZ) < 1e-4 &&
      Math.abs(floorY - cachedTapeFloorY) < 1e-4
    ) {
      return;
    }

    cachedTapeEnvId = activeEnvId;
    cachedTapePreset = activeLivingRoomPreset;
    cachedTapeW = roomW;
    cachedTapeD = roomD;
    cachedTapeMinZ = minZ;
    cachedTapeMaxZ = maxZ;
    cachedTapeFloorY = floorY;
    layoutSig = `${activeEnvId}|${activeLivingRoomPreset}|${roomW.toFixed(3)}|${minZ.toFixed(3)}|${maxZ.toFixed(3)}|${floorY.toFixed(4)}`;

    const searchRoot = isDonaMarta ? donaMartaRoomShell.group : activeEnv.group;
    const TAPE_EXTRA_CLEARANCE_M = 0.014;
    const northMeasureZ = isDonaMarta ? dmAppMinZ : minZ;
    const insetN = measureBaseboardProtrusionOnWall(searchRoot, 'z', northMeasureZ, 1, floorY) + 0.006 + TAPE_EXTRA_CLEARANCE_M;
    const insetS = measureBaseboardProtrusionOnWall(searchRoot, 'z', maxZ, -1, floorY) + 0.006 + TAPE_EXTRA_CLEARANCE_M;
    const insetW = measureBaseboardProtrusionOnWall(searchRoot, 'x', minX, 1, floorY) + 0.006 + TAPE_EXTRA_CLEARANCE_M;
    const insetE = measureBaseboardProtrusionOnWall(searchRoot, 'x', maxX, -1, floorY) + 0.006 + TAPE_EXTRA_CLEARANCE_M;

    activeRunCount = 0;

    if (isDonaMarta) {
      scanDonaMartaWallRuns(minX, maxX, dmAppMinZ, dmAppMaxZ, dmRecessMinZ, floorY, insetN, insetS, insetW, insetE);
    } else {
      const archSpec = CLOSED_ROOM_ARCHITECTURE_SPECS[activeEnvId as ClosedInteriorRoomId];
      const northCutouts: TapeInterval[] = [];
      const southCutouts: TapeInterval[] = [];
      const westCutouts: TapeInterval[] = [];
      const eastCutouts: TapeInterval[] = [];
      if (archSpec?.door) {
        const dHalf = archSpec.door.width * 0.5 + 0.06;
        if (archSpec.door.wall === 'left') {
          westCutouts.push([archSpec.door.alongCoord - dHalf, archSpec.door.alongCoord + dHalf]);
        } else if (archSpec.door.wall === 'right') {
          eastCutouts.push([archSpec.door.alongCoord - dHalf, archSpec.door.alongCoord + dHalf]);
        }
      }
      // Exclui vão aberto voltado para o recuo externo (onde não há parede/rodapé)
      const sup = activeEnv.supportArea;
      let recessLineZ = Number.NaN;
      let recessLineMinX = 0;
      let recessLineMaxX = 0;
      if (activeEnv.areaM2 !== 1 && sup && sup.isExteriorRecess && sup.doorMaxX > sup.doorMinX) {
        if (sup.minZ >= maxZ - 0.35) {
          southCutouts.push([sup.doorMinX, sup.doorMaxX]);
          recessLineZ = sup.minZ;
          recessLineMinX = sup.doorMinX;
          recessLineMaxX = sup.doorMaxX;
        } else if (sup.maxZ <= minZ + 0.35) {
          northCutouts.push([sup.doorMinX, sup.doorMaxX]);
          recessLineZ = sup.maxZ;
          recessLineMinX = sup.doorMinX;
          recessLineMaxX = sup.doorMaxX;
        }
      }
      const nSegs = mergeAndSubtractIntervals(minX, maxX, northCutouts);
      for (let i = 0; i < nSegs.length; i++) pushTapeRun(0, nSegs[i][0], nSegs[i][1], minZ, insetN);
      const sSegs = mergeAndSubtractIntervals(minX, maxX, southCutouts);
      for (let i = 0; i < sSegs.length; i++) pushTapeRun(1, sSegs[i][0], sSegs[i][1], maxZ, insetS);
      const wSegs = mergeAndSubtractIntervals(minZ, maxZ, westCutouts);
      for (let i = 0; i < wSegs.length; i++) pushTapeRun(2, wSegs[i][0], wSegs[i][1], minX, insetW);
      const eSegs = mergeAndSubtractIntervals(minZ, maxZ, eastCutouts);
      for (let i = 0; i < eSegs.length; i++) pushTapeRun(3, eSegs[i][0], eSegs[i][1], maxX, insetE);
      if (!Number.isNaN(recessLineZ)) {
        pushTapeRun(4, recessLineMinX, recessLineMaxX, recessLineZ, 0);
      }
    }

    let totalRunLen = 0;
    for (let r = 0; r < activeRunCount; r++) {
      totalRunLen += runEnd[r] - runStart[r];
    }

    const budgetCells = Math.max(1, MAX_TAPE_CELLS - activeRunCount);
    const stepLen = Math.max(0.25, totalRunLen / budgetCells);
    let cellIdx = 0;
    const yPos = floorY + 0.050;
    const furnitureBoxes = furnitureCollidersByEnv[activeEnvId];
    const furnitureMargin = 0.18;

    for (let r = 0; r < activeRunCount; r++) {
      if (cellIdx >= MAX_TAPE_CELLS) break;
      const wKind = runWallKind[r];
      const s0 = runStart[r];
      const s1 = runEnd[r];
      const span = s1 - s0;
      const wCoord = runWallCoord[r];
      const inset = runInset[r];
      const remainingBudget = MAX_TAPE_CELLS - cellIdx;
      const rawCells = Math.max(1, Math.floor(span / stepLen + 0.5));
      const numCells = Math.min(remainingBudget, rawCells);
      const cellLen = span / numCells;

      let nx = 0;
      let nz = 1;
      let rotX = 0;
      let rotY = 0;
      let cellY = yPos;
      if (wKind === 0) {
        nx = 0;
        nz = 1;
        rotY = 0;
      } else if (wKind === 1) {
        nx = 0;
        nz = -1;
        rotY = 0;
      } else if (wKind === 2) {
        nx = 1;
        nz = 0;
        rotY = Math.PI * 0.5;
      } else if (wKind === 3) {
        nx = -1;
        nz = 0;
        rotY = Math.PI * 0.5;
      } else {
        nx = 0;
        nz = 1;
        rotX = -Math.PI * 0.5;
        rotY = 0;
        cellY = floorY + 0.004;
      }

      for (let c = 0; c < numCells; c++) {
        if (cellIdx >= MAX_TAPE_CELLS) break;
        const along = s0 + (c + 0.5) * cellLen;
        let cx = along;
        let cz = wCoord;
        if (wKind === 0) {
          cx = along;
          cz = wCoord + inset;
        } else if (wKind === 1) {
          cx = along;
          cz = wCoord - inset;
        } else if (wKind === 2) {
          cx = wCoord + inset;
          cz = along;
        } else if (wKind === 3) {
          cx = wCoord - inset;
          cz = along;
        } else {
          cx = along;
          cz = wCoord;
        }

        if (cx < minX - 0.02 || cx > maxX + 0.02 || (wKind !== 4 && (cz < minZ - 0.02 || cz > maxZ + 0.02))) {
          continue;
        }
        if (
          isDonaMarta &&
          activeEnv.supportArea &&
          cz < dmAppMinZ - 0.02 &&
          cz < activeEnv.supportArea.minZ - 0.02
        ) {
          continue;
        }

        let blockedByFurniture = false;
        if (furnitureBoxes && furnitureBoxes.length > 0) {
          for (let f = 0; f < furnitureBoxes.length; f++) {
            const box = furnitureBoxes[f];
            if (box.isEmpty()) continue;
            if (box.min.y > floorY + 0.95 || box.max.y < floorY - 0.05) continue;
            if (
              cx >= box.min.x - furnitureMargin &&
              cx <= box.max.x + furnitureMargin &&
              cz >= box.min.z - furnitureMargin &&
              cz <= box.max.z + furnitureMargin
            ) {
              blockedByFurniture = true;
              break;
            }
            if (nz !== 0) {
              if (cx >= box.min.x - furnitureMargin && cx <= box.max.x + furnitureMargin) {
                const inwardNear = nz > 0 ? box.min.z - cz : cz - box.max.z;
                const inwardFar = nz > 0 ? box.max.z - cz : cz - box.min.z;
                if (inwardNear >= -furnitureMargin && inwardNear <= 0.42 && inwardFar >= 0.85) {
                  blockedByFurniture = true;
                  break;
                }
              }
            } else if (nx !== 0) {
              if (cz >= box.min.z - furnitureMargin && cz <= box.max.z + furnitureMargin) {
                const inwardNear = nx > 0 ? box.min.x - cx : cx - box.max.x;
                const inwardFar = nx > 0 ? box.max.x - cx : cx - box.min.x;
                if (inwardNear >= -furnitureMargin && inwardNear <= 0.42 && inwardFar >= 0.85) {
                  blockedByFurniture = true;
                  break;
                }
              }
            }
          }
        }
        if (blockedByFurniture) {
          continue;
        }

        const mesh = unifiedTapeMeshes[cellIdx];
        mesh.position.set(cx, cellY, cz);
        mesh.rotation.set(rotX, rotY, 0);
        mesh.scale.set(cellLen, 1, 1);
        mesh.visible = false;

        tapeCellCovered[cellIdx] = 0;
        tapeCellCenterX[cellIdx] = cx;
        tapeCellCenterZ[cellIdx] = cz;
        tapeCellNormX[cellIdx] = nx;
        tapeCellNormZ[cellIdx] = nz;
        cellIdx++;
      }
    }

    activeTapeCellCount = cellIdx;
    coveredTapeCellCount = 0;
    for (let i = activeTapeCellCount; i < MAX_TAPE_CELLS; i++) {
      tapeCellCovered[i] = 0;
      unifiedTapeMeshes[i].visible = false;
    }
  };

  const paintPerimeterTapeAtWorld = (
    wx: number,
    wz: number,
    reachRadius = 0.42
  ): number => {
    silenceLegacyPerimeterMaskingMeshes();
    rebuildUnifiedTapeCellsIfNeeded();
    const effectiveReach = Math.max(reachRadius, 0.92);
    let covered = 0;
    for (let i = 0; i < activeTapeCellCount; i++) {
      if (tapeCellCovered[i] === 0) {
        const dx = wx - tapeCellCenterX[i];
        const dz = wz - tapeCellCenterZ[i];
        const nx = tapeCellNormX[i];
        const nz = tapeCellNormZ[i];
        const isFloorLine = nx === 0 && nz === 0;
        const alongDist = isFloorLine
          ? Math.abs(dx)
          : Math.abs(-dx * nz + dz * nx);
        if (alongDist <= effectiveReach) {
          const perpDist = isFloorLine
            ? Math.abs(dz)
            : Math.abs(dx * nx + dz * nz);
          const maxPerp = Math.max(effectiveReach, isFloorLine ? 0.92 : 0.96);
          if (perpDist <= maxPerp) {
            tapeCellCovered[i] = 1;
            unifiedTapeMeshes[i].visible = true;
          }
        }
      }
      if (tapeCellCovered[i] !== 0) {
        covered++;
      }
    }
    coveredTapeCellCount = covered;
    let pct =
      activeTapeCellCount > 0
        ? (coveredTapeCellCount / activeTapeCellCount) * 100
        : 100;
    if (
      activeTapeCellCount > 0 &&
      (coveredTapeCellCount / activeTapeCellCount >= 0.88 ||
        activeTapeCellCount - coveredTapeCellCount <= 8)
    ) {
      for (let k = 0; k < activeTapeCellCount; k++) {
        if (!tapeCellCovered[k]) {
          tapeCellCovered[k] = 1;
        }
      }
      coveredTapeCellCount = activeTapeCellCount;
      pct = 100;
      perimeterMaskingPct = 100;
    } else {
      perimeterMaskingPct = pct;
    }
    return pct;
  };

  const findNearestUncoveredTapeCell = (
    wx: number,
    wz: number,
    outTarget: { x: number; z: number; wallYaw: number }
  ): boolean => {
    rebuildUnifiedTapeCellsIfNeeded();
    let bestIdx = -1;
    let bestDistSq = Number.POSITIVE_INFINITY;
    for (let i = 0; i < activeTapeCellCount; i++) {
      if (tapeCellCovered[i] !== 0) continue;
      const dx = tapeCellCenterX[i] - wx;
      const dz = tapeCellCenterZ[i] - wz;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) return false;
    const nx = tapeCellNormX[bestIdx];
    const nz = tapeCellNormZ[bestIdx];
    outTarget.x = tapeCellCenterX[bestIdx] + nx * 0.38;
    outTarget.z = tapeCellCenterZ[bestIdx] + nz * 0.38;
    outTarget.wallYaw = Math.atan2(-nx, -nz);
    return true;
  };

  const setPerimeterMaskingProgress = (progress: number, actorX?: number, actorZ?: number) => {
    silenceLegacyPerimeterMaskingMeshes();
    rebuildUnifiedTapeCellsIfNeeded();
    const clamped = THREE.MathUtils.clamp(progress, 0, 100);
    if (progress <= 0.01 || clamped <= 0.01) {
      tapeCellCovered.fill(0);
      coveredTapeCellCount = 0;
      perimeterMaskingPct = 0;
      for (let i = 0; i < MAX_TAPE_CELLS; i++) {
        unifiedTapeMeshes[i].visible = false;
      }
      return;
    }
    if (clamped >= 99.6) {
      for (let i = 0; i < activeTapeCellCount; i++) {
        tapeCellCovered[i] = 1;
      }
      for (let i = activeTapeCellCount; i < MAX_TAPE_CELLS; i++) {
        tapeCellCovered[i] = 0;
        unifiedTapeMeshes[i].visible = false;
      }
      coveredTapeCellCount = activeTapeCellCount;
      perimeterMaskingPct = 100;
      return;
    }
    if (
      typeof actorX === 'number' &&
      typeof actorZ === 'number' &&
      Number.isFinite(actorX) &&
      Number.isFinite(actorZ)
    ) {
      paintPerimeterTapeAtWorld(actorX, actorZ);
      return;
    }
    const targetCount = Math.min(
      activeTapeCellCount,
      Math.max(0, Math.round((clamped / 100) * activeTapeCellCount))
    );
    for (let i = 0; i < activeTapeCellCount; i++) {
      const on = i < targetCount;
      tapeCellCovered[i] = on ? 1 : 0;
      unifiedTapeMeshes[i].visible = on;
    }
    for (let i = activeTapeCellCount; i < MAX_TAPE_CELLS; i++) {
      tapeCellCovered[i] = 0;
      unifiedTapeMeshes[i].visible = false;
    }
    coveredTapeCellCount = targetCount;
    perimeterMaskingPct =
      activeTapeCellCount > 0 ? (targetCount / activeTapeCellCount) * 100 : clamped;
  };

  // ===========================================================================
  // 5. REGISTRY OF ALL 5 INTERACTIVE ENVIRONMENTS
  // ===========================================================================
  const environments: Record<EnvironmentId, EnvironmentRoomNodes> = {
    school: {
      id: 'school',
      group: schoolGroup,
      moveisGroup: schoolMoveis,
      floorBeforeMesh: schoolFloors.floorBeforeMesh,
      floorAfterMesh: schoolFloors.floorAfterMesh,
      supportFloorMesh: schoolSupportFloorMesh,
      backWallMesh: schoolBackWall,
      sideWallMesh: schoolSideWall,
      widthM: schoolW,
      depthM: schoolD,
      wallHeightM: schoolH,
      areaM2: 1,
      ladderCornerPos: new THREE.Vector3(1.6, 0, -1.6),
      paulaoDefaultPos: new THREE.Vector3(0, 0, 2.0),
      supportArea: supportAreaByEnv.school,
    },
    living_room: {
      id: 'living_room',
      group: livingGroup,
      moveisGroup: livingMoveis,
      floorBeforeMesh: livingFloors.floorBeforeMesh,
      floorAfterMesh: livingFloors.floorAfterMesh,
      supportFloorMesh: livingSupportFloorMesh,
      backWallMesh: livingBackWall,
      sideWallMesh: livingSideWall,
      widthM: livingW,
      depthM: livingD,
      wallHeightM: livingH,
      areaM2: 45,
      ladderCornerPos: new THREE.Vector3(-8.2, 0, -6.2),
      paulaoDefaultPos: new THREE.Vector3(5.6, 0, 5.6),
      supportArea: supportAreaByEnv.living_room,
    },
    kitchen: {
      id: 'kitchen',
      group: kitchenGroup,
      moveisGroup: kitchenMoveis,
      floorBeforeMesh: kitchenFloors.floorBeforeMesh,
      floorAfterMesh: kitchenFloors.floorAfterMesh,
      supportFloorMesh: kitchenSupportFloorMesh,
      backWallMesh: kitchenBackWall,
      sideWallMesh: kitchenSideWall,
      widthM: kitchenW,
      depthM: kitchenD,
      wallHeightM: kitchenH,
      areaM2: 24,
      ladderCornerPos: new THREE.Vector3(4.2, 0, 2.0),
      paulaoDefaultPos: new THREE.Vector3(2.2, 0, 3.8),
      supportArea: supportAreaByEnv.kitchen,
    },
    bathroom: {
      id: 'bathroom',
      group: bathGroup,
      moveisGroup: bathMoveis,
      floorBeforeMesh: bathFloors.floorBeforeMesh,
      floorAfterMesh: bathFloors.floorAfterMesh,
      supportFloorMesh: bathSupportFloorMesh,
      backWallMesh: bathBackWall,
      sideWallMesh: bathSideWall,
      widthM: bathW,
      depthM: bathD,
      wallHeightM: bathH,
      areaM2: 6,
      ladderCornerPos: new THREE.Vector3(-4.4, 0, -3.8),
      paulaoDefaultPos: new THREE.Vector3(2.0, 0, 3.8),
      supportArea: supportAreaByEnv.bathroom,
    },
    garage: {
      id: 'garage',
      group: garageGroup,
      moveisGroup: garageMoveis,
      floorBeforeMesh: garageFloors.floorBeforeMesh,
      floorAfterMesh: garageFloors.floorAfterMesh,
      supportFloorMesh: garageSupportFloorMesh,
      backWallMesh: garageBackWall,
      sideWallMesh: garageSideWall,
      widthM: garageW,
      depthM: garageD,
      wallHeightM: garageH,
      areaM2: 25,
      ladderCornerPos: new THREE.Vector3(5.6, 0, -4.6),
      paulaoDefaultPos: new THREE.Vector3(3.0, 0, 4.9),
      supportArea: supportAreaByEnv.garage,
    },
    backyard: {
      id: 'backyard',
      group: yardGroup,
      moveisGroup: yardMoveis,
      floorBeforeMesh: yardFloors.floorBeforeMesh,
      floorAfterMesh: yardFloors.floorAfterMesh,
      supportFloorMesh: yardSupportFloorMesh,
      backWallMesh: yardBackWall,
      sideWallMesh: yardSideWall,
      widthM: 40.0,
      depthM: 32.0,
      wallHeightM: yardH,
      areaM2: 120,
      ladderCornerPos: new THREE.Vector3(10.8, 0, -8.2),
      paulaoDefaultPos: new THREE.Vector3(0.0, 0, 3.2),
      supportArea: supportAreaByEnv.backyard,
    },
  };

  // Separa colisores de paredes perimetrais (sempre ativos) dos colisores de móveis/decoração (ocultos quando sala limpa)
  const wallCollidersByEnv: Record<EnvironmentId, THREE.Box3[]> = {
    school: [],
    living_room: [],
    kitchen: [],
    bathroom: [],
    garage: [],
    backyard: [],
  };
  const furnitureCollidersByEnv: Record<EnvironmentId, THREE.Box3[]> = {
    school: [],
    living_room: [],
    kitchen: [],
    bathroom: [],
    garage: [],
    backyard: [],
  };

  const interactiveTargetsByEnv: Record<EnvironmentId, InteractiveRoomTarget[]> = {
    school: [],
    living_room: [],
    kitchen: [],
    bathroom: [],
    garage: [],
    backyard: [],
  };

  (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
    const env = environments[envKey];
    env.group.updateMatrixWorld(true);
    env.moveisGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    if (envKey === 'backyard') {
      const wallColliders: THREE.Box3[] = [];
      const furnitureColliders: THREE.Box3[] = [];
      // 1. Quatro paredes de perímetro finas nas bordas externas do lote (permitindo caminhar livremente em todo o interior)
      // Muro de fundo (Norte, Z = -16.5)
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-21.5, 0, -17.2), new THREE.Vector3(21.5, 3.8, -15.8)));
      // Muro da frente (Sul, Z = 16.5)
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-21.5, 0, 15.8), new THREE.Vector3(21.5, 3.8, 17.2)));
      // Muro lateral esquerdo (Oeste, X = -21.0)
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-21.8, 0, -17.2), new THREE.Vector3(-20.4, 3.8, 17.2)));
      // Muro lateral direito (Leste, X = +21.0)
      wallColliders.push(new THREE.Box3(new THREE.Vector3(20.4, 0, -17.2), new THREE.Vector3(21.8, 3.8, 17.2)));

      // 2. Bacia profunda da piscina
      const minPoolX = poolCenterX - (poolW / 2 - 0.25);
      const maxPoolX = poolCenterX + (poolW / 2 - 0.25);
      const minPoolZ = poolCenterZ - (poolD / 2 - 0.25);
      const maxPoolZ = poolCenterZ + (poolD / 2 - 0.25);
      furnitureColliders.push(new THREE.Box3(new THREE.Vector3(minPoolX, -2.0, minPoolZ), new THREE.Vector3(maxPoolX, 0.4, maxPoolZ)));

      // 3. Ilha Gourmet e Churrasqueira
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(8.2 + 0.2 - 2.45, 0.0, -8.2 - 0.55),
        new THREE.Vector3(8.2 + 0.2 + 2.45, 1.45, -8.2 + 0.55)
      ));
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(8.2 - 1.95 - 0.50, 0.0, -8.2 + 1.45 - 1.25),
        new THREE.Vector3(8.2 - 1.95 + 0.50, 1.45, -8.2 + 1.45 + 1.25)
      ));

      // 4. Playground infantil
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(-15.5 - 1.15, 0.0, 6.8 - 1.15),
        new THREE.Vector3(-15.5 + 1.15, 2.8, 6.8 + 1.15)
      ));
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(-15.5 - 0.42, 0.0, 6.8 + 0.85),
        new THREE.Vector3(-15.5 + 0.42, 1.2, 6.8 + 2.35)
      ));
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(-15.5 + 3.4 - 0.85, 0.0, 6.8 - 1.85),
        new THREE.Vector3(-15.5 + 3.4 + 0.85, 2.6, 6.8 + 1.85)
      ));
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(-15.5 + 1.6 - 1.65, 0.0, 6.8 + 3.8 - 0.38),
        new THREE.Vector3(-15.5 + 1.6 + 1.65, 0.8, 6.8 + 3.8 + 0.38)
      ));

      // 5. Pergolado Gourmet & Fire Pit
      furnitureColliders.push(new THREE.Box3(
        new THREE.Vector3(13.2 - 0.95, 0.0, 6.2 - 0.95),
        new THREE.Vector3(13.2 + 0.95, 0.55, 6.2 + 0.95)
      ));
      for (const px of [-3.4, 3.4]) {
        for (const pz of [-2.6, 2.6]) {
          furnitureColliders.push(new THREE.Box3(
            new THREE.Vector3(13.2 + px - 0.25, 0.0, 6.2 + pz - 0.25),
            new THREE.Vector3(13.2 + px + 0.25, 3.2, 6.2 + pz + 0.25)
          ));
        }
      }

      // 6. Espreguiçadeiras e Ombrelones
      for (const child of sunLoungersAndUmbrellasGroup.children) {
        const cBox = new THREE.Box3().setFromObject(child);
        if (!cBox.isEmpty() && cBox.max.y > 0.1) {
          furnitureColliders.push(cBox);
        }
      }

      // 7. Caixas de som PA tipo torre
      furnitureColliders.push(new THREE.Box3().setFromObject(paSpeakerLeft));
      furnitureColliders.push(new THREE.Box3().setFromObject(paSpeakerRight));

      wallCollidersByEnv.backyard = wallColliders;
      furnitureCollidersByEnv.backyard = furnitureColliders;
      return;
    }

    const wallColliders: THREE.Box3[] = [];
    const furnitureColliders: THREE.Box3[] = [];
    // Colisores das 4 paredes perimetrais de cada cômodo para impedir o Paulão de atravessar paredes
    const hw = env.widthM / 2;
    const hd = env.depthM / 2;
    const wh = env.wallHeightM || 3.8;
    // Parede traseira (-Z)
    wallColliders.push(
      new THREE.Box3(
        new THREE.Vector3(-hw - 0.5, 0, -hd - 0.6),
        new THREE.Vector3(hw + 0.5, wh, -hd + 0.08)
      )
    );
    // Parede frontal (+Z): abertura total / livre para a ante-sala / Área de Apoio externa
    const sup = env.supportArea;
    const outerMaxZ = sup && sup.isExteriorRecess ? Math.max(hd, sup.maxZ) : hd;
    if (sup && sup.isExteriorRecess) {
      if (sup.doorMinX > -hw + 0.08) {
        wallColliders.push(
          new THREE.Box3(
            new THREE.Vector3(-hw - 0.5, 0, hd - 0.08),
            new THREE.Vector3(sup.doorMinX, wh, hd + 0.6)
          )
        );
      }
      if (sup.doorMaxX < hw - 0.08) {
        wallColliders.push(
          new THREE.Box3(
            new THREE.Vector3(sup.doorMaxX, 0, hd - 0.08),
            new THREE.Vector3(hw + 0.5, wh, hd + 0.6)
          )
        );
      }
      // Limite posterior externo da Área de Apoio (sem barreiras internas ou degraus na transição)
      wallColliders.push(
        new THREE.Box3(
          new THREE.Vector3(-hw - 0.6, 0, outerMaxZ),
          new THREE.Vector3(hw + 0.6, wh, outerMaxZ + 0.6)
        )
      );
    } else {
      wallColliders.push(
        new THREE.Box3(
          new THREE.Vector3(-hw - 0.5, 0, hd - 0.08),
          new THREE.Vector3(hw + 0.5, wh, hd + 0.6)
        )
      );
    }
    // Parede lateral esquerda (-X) contínua do cômodo até o fim da Área de Apoio (sem ressalto interno)
    wallColliders.push(
      new THREE.Box3(
        new THREE.Vector3(-hw - 0.6, 0, -hd - 0.5),
        new THREE.Vector3(-hw + 0.04, wh, outerMaxZ + 0.5)
      )
    );
    // Parede lateral direita (+X) contínua do cômodo até o fim da Área de Apoio (sem ressalto interno)
    wallColliders.push(
      new THREE.Box3(
        new THREE.Vector3(hw - 0.04, 0, -hd - 0.5),
        new THREE.Vector3(hw + 0.6, wh, outerMaxZ + 0.5)
      )
    );

    // #region Furniture Colliders Builder with Strict tvRackGroup.visible Guard
    for (const item of env.moveisGroup.children) {
      if (!item.visible) continue;
      // Ignora o tapete felpudo (rugGroup) e o deck ecológico (ecoWoodDeck) para permitir caminhar sobre eles
      if (item === rugGroup || item === ecoWoodDeck) continue;
      if (item === tvRackGroup && tvRackGroup.visible !== true) continue;
      const box = new THREE.Box3().setFromObject(item);
      if (box.isEmpty()) continue;
      // Considera apenas obstáculos na faixa de altura do corpo do personagem (0.04m a 1.65m)
      if (box.max.y < 0.04 || box.min.y > 1.35) continue;
      furnitureColliders.push(box);
    }
    // #endregion

    if (envKey === 'living_room') {
      wallColliders.push(...livingAmericanKitchen.colliders);
    }

    wallCollidersByEnv[envKey] = wallColliders;
    furnitureCollidersByEnv[envKey] = furnitureColliders;
  });

  // #region Rebuild Living Room Furniture Colliders Respecting tvRackGroup.visible
  const rebuildLivingRoomFurnitureColliders = () => {
    const nextFurniture: THREE.Box3[] = [];
    if (!isRoomClearedState && livingMoveis.visible) {
      for (const item of livingMoveis.children) {
        if (!item.visible) continue;
        if (item === rugGroup || item === ecoWoodDeck) continue;
        if (item === tvRackGroup && tvRackGroup.visible !== true) continue;
        const box = new THREE.Box3().setFromObject(item);
        if (box.isEmpty()) continue;
        if (box.max.y < 0.04 || box.min.y > 1.35) continue;
        nextFurniture.push(box);
      }
    }
    furnitureCollidersByEnv.living_room = nextFurniture;
  };
  // #endregion

  // Registra itens interativos (baldes de resina, ferramentas, bancadas e mobiliário de alto luxo)
  interactiveTargetsByEnv.school = [
    {
      id: 'resin_buckets',
      category: 'bucket',
      label: 'Baldes de Resina Epóxi (Componente A + B)',
      box: new THREE.Box3().setFromObject(bucketGroup),
      object3D: bucketGroup,
      interactionRadius: 0.95,
    },
    {
      id: 'workbench_1m2',
      category: 'workbench',
      label: 'Bancada Técnica Niveladora (1 m²)',
      box: new THREE.Box3().setFromObject(benchSteelFrame),
      object3D: benchSteelFrame,
      interactionRadius: 0.95,
    },
    {
      id: 'tool_rack',
      category: 'tool',
      label: 'Estante de Ferramentas (Rodos e Rolos)',
      box: new THREE.Box3().setFromObject(rackGroup),
      object3D: rackGroup,
      interactionRadius: 0.95,
    },
    {
      id: 'epoxy_supply_pallet',
      category: 'bucket',
      label: 'Pallet de Insumos Epóxi 25kg',
      box: new THREE.Box3().setFromObject(palletGroup),
      object3D: palletGroup,
      interactionRadius: 0.95,
    },
  ];

  interactiveTargetsByEnv.living_room = [
    {
      id: 'living_foyer_credenza',
      category: 'workbench',
      label: 'Aparador Hall de Entrada (Mármore Calacatta & Latão)',
      box: new THREE.Box3().setFromObject(foyerCredenzaGroup),
      object3D: foyerCredenzaGroup,
      interactionRadius: 1.05,
    },
    {
      id: 'living_designer_sideboard',
      category: 'workbench',
      label: 'Aparador de Design Italiano (Nogueira & Calacatta)',
      box: new THREE.Box3().setFromObject(designerSideboardGroup),
      object3D: designerSideboardGroup,
      interactionRadius: 1.15,
    },
    {
      id: 'living_fireplace_hearth',
      category: 'furniture',
      label: 'Lareira Realista em Nicho Oco de Pedra (Toras Cerâmicas & Chamas 3D)',
      box: new THREE.Box3().setFromObject(fireplaceGroup),
      object3D: fireplaceGroup,
      interactionRadius: 1.15,
    },
    {
      id: 'living_italian_sofa',
      category: 'furniture',
      label: 'Sofá Modular Italiano de Alto Luxo (3.40m)',
      box: new THREE.Box3().setFromObject(sofaGroup),
      object3D: sofaGroup,
      interactionRadius: 1.1,
    },
    {
      id: 'living_giant_tv_panel',
      category: 'furniture',
      label: 'Painel Gigante Ripado & Smart TV 115" Embutida',
      box: new THREE.Box3().setFromObject(tvRackGroup),
      object3D: tvRackGroup,
      interactionRadius: 1.15,
    },
  ];

  garageSuvContainer.updateMatrixWorld(true);
  interactiveTargetsByEnv.garage = [
    {
      id: 'garage_luxury_fullsize_suv',
      category: 'furniture',
      label: 'SUV de Grande Porte de Luxo (Suspensão Elevada, Vidros PBR & Faróis LED)',
      box: new THREE.Box3().setFromObject(luxurySuvGroup),
      object3D: luxurySuvGroup,
      interactionRadius: 1.35,
    },
    {
      id: 'garage_forged_wheel_rack',
      category: 'tool',
      label: 'Vitrine Executiva de Rodas de Liga Leve Forjadas 22"',
      box: new THREE.Box3().setFromObject(tireRackGroup),
      object3D: tireRackGroup,
      interactionRadius: 1.05,
    },
  ];

  interactiveTargetsByEnv.kitchen = [
    {
      id: 'kitchen_island_bench',
      category: 'workbench',
      label: 'Ilha Gourmet Waterfall (Cuba Dupla Esculpida, Torneira Monocomando & Cooktop de Indução)',
      box: new THREE.Box3().setFromObject(islandGroup),
      object3D: islandGroup,
      interactionRadius: 1.15,
    },
    {
      id: 'kitchen_builtin_appliances',
      category: 'furniture',
      label: 'Torre Quente Planejada (Forno Elétrico & Micro-ondas Embutidos)',
      box: new THREE.Box3().setFromObject(applianceTowerGroup),
      object3D: applianceTowerGroup,
      interactionRadius: 1.1,
    },
  ];

  interactiveTargetsByEnv.bathroom = [
    {
      id: 'bathroom_freestanding_tub',
      category: 'furniture',
      label: 'Banheira de Imersão Isolada (Ofurô SPA & Torneira de Piso)',
      box: new THREE.Box3().setFromObject(bathtubGroup),
      object3D: bathtubGroup,
      interactionRadius: 1.15,
    },
    {
      id: 'bathroom_sculpted_marble_vanity',
      category: 'workbench',
      label: 'Bancada com Cuba Esculpida em Mármore & Espelho LED Embutido',
      box: new THREE.Box3().setFromObject(vanityGroup),
      object3D: vanityGroup,
      interactionRadius: 1.1,
    },
    {
      id: 'bathroom_glass_shower_box',
      category: 'furniture',
      label: 'Box em Vidro Temperado ao Teto & Ducha Embutida de Alta Vazão',
      box: new THREE.Box3().setFromObject(showerBoxGroup),
      object3D: showerBoxGroup,
      interactionRadius: 1.15,
    },
  ];

  interactiveTargetsByEnv.backyard = [
    {
      id: 'backyard_gourmet_grill',
      category: 'workbench',
      label: 'Churrasqueira Gourmet Realista (Porcelanato Marmorizado, Brasas Acesas & Carnes Assando)',
      box: new THREE.Box3().setFromObject(outdoorGourmetGroup),
      object3D: outdoorGourmetGroup,
      interactionRadius: 1.35,
    },
    {
      id: 'backyard_infinity_pool',
      category: 'furniture',
      label: 'Piscina Profunda de Borda Infinita (Revestimento Azul Profundo & LED Subaquático)',
      box: new THREE.Box3().setFromObject(infinityPoolGroup),
      object3D: infinityPoolGroup,
      interactionRadius: 1.45,
    },
    {
      id: 'backyard_poolside_loungers',
      category: 'furniture',
      label: 'Espreguiçadeiras de Sol Luxuosas & Ombrelones Grandes de Resort',
      box: new THREE.Box3().setFromObject(sunLoungersAndUmbrellasGroup),
      object3D: sunLoungersAndUmbrellasGroup,
      interactionRadius: 1.25,
    },
    {
      id: 'backyard_pa_speaker_left',
      category: 'tool',
      label: 'Caixa de Som Torre / PA Profissional de Alta Potência (L)',
      box: new THREE.Box3().setFromObject(paSpeakerLeft),
      object3D: paSpeakerLeft,
      interactionRadius: 1.05,
    },
    {
      id: 'backyard_pa_speaker_right',
      category: 'tool',
      label: 'Caixa de Som Torre / PA Profissional de Alta Potência (R)',
      box: new THREE.Box3().setFromObject(paSpeakerRight),
      object3D: paSpeakerRight,
      interactionRadius: 1.05,
    },
  ];

  let activeEnvId: EnvironmentId = 'living_room';
  let currentSubstrate: SubstrateType = 'ceramic';
  let currentFloorState: FloorRenovationState = 'CERAMICA_SUJA';
  let currentWeather: WeatherType = 'sunny';
  let isRoomClearedState = true;
  (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
    environments[envKey].moveisGroup.visible = !isRoomClearedState;
  });
  let isNightModeActive = false;
  let lastCheckedPaulaoPos = new THREE.Vector3(1.45, 0, 1.85);
  let lastCheckedCamPos = new THREE.Vector3(0, 1.0, 4.8);

  // ===========================================================================
  // 6. DELIMITADOR DE TETO (THREE.Box3) — ZONEAMENTO INDOOR vs OUTDOOR CORRIGIDO
  // ===========================================================================
  const roofColliderBox = new THREE.Box3();
  const tempParticleVec = new THREE.Vector3();

  const updateRoofColliderForEnvironment = (id: EnvironmentId) => {
    const env = environments[id];
    if (id === 'backyard') {
      roofColliderBox.makeEmpty();
    } else {
      roofColliderBox.set(
        new THREE.Vector3(-env.widthM / 2, -0.5, -env.depthM / 2),
        new THREE.Vector3(env.widthM / 2, env.wallHeightM + 1.0, env.depthM / 2)
      );
    }
  };
  updateRoofColliderForEnvironment(activeEnvId);

  const isPositionUnderRoof = (pos: THREE.Vector3): boolean => {
    if (activeEnvId === 'backyard' || roofColliderBox.isEmpty()) {
      return false;
    }
    return roofColliderBox.containsPoint(pos);
  };

  const updateWeatherOcclusion = (paulaoPos: THREE.Vector3, cameraPos: THREE.Vector3): boolean => {
    lastCheckedPaulaoPos.copy(paulaoPos);
    lastCheckedCamPos.copy(cameraPos);
    if (activeEnvId === 'backyard' || roofColliderBox.isEmpty()) {
      return false;
    }
    return roofColliderBox.containsPoint(paulaoPos);
  };

  // Raycaster vertical para manter a sola dos pés do Paulão exatamente sobre a malha do chão
  const floorRaycaster = new THREE.Raycaster();
  const floorRayOrigin = new THREE.Vector3();
  const floorRayDown = new THREE.Vector3(0, -1, 0);

  const getFloorHeightAt = (x: number, z: number): number => {
    const env = environments[activeEnvId];
    floorRayOrigin.set(x, 4.0, z);
    floorRaycaster.set(floorRayOrigin, floorRayDown);
    const floorTargets: THREE.Object3D[] = [env.floorAfterMesh, env.floorBeforeMesh];
    if (env.supportFloorMesh) {
      floorTargets.push(env.supportFloorMesh);
    }
    if (activeEnvId === 'living_room' && dmSupportFloorBridgeMesh.visible) {
      floorTargets.push(dmSupportFloorBridgeMesh);
    }
    if (activeEnvId === 'school') {
      floorTargets.push(schoolSurroundFloor, benchSteelFrame);
    } else if (activeEnvId === 'backyard') {
      floorTargets.push(grassPerimeter, ecoWoodDeck);
    }
    const hits = floorRaycaster.intersectObjects(floorTargets, true);
    if (hits.length > 0) {
      return Math.max(0, hits[0].point.y);
    }
    return 0;
  };

  // #region Authoritative Obstacle Colliders Getter (No Residual Dona Marta Wall or Hidden TV Rack in Classic Loft)
  const getObstacleColliders = (): THREE.Box3[] => {
    if (activeEnvId === 'living_room') {
      const isClassicLoftDefault =
        activeLivingRoomPreset !== 'dona_marta' ||
        legacyLoftShell.visible ||
        !donaMartaRoomShell.group.visible ||
        environments.living_room.widthM > 10;
      if (isClassicLoftDefault && wallCollidersByEnv.living_room !== defaultLivingWallColliders) {
        wallCollidersByEnv.living_room = defaultLivingWallColliders;
      }
    }
    const rawWalls = wallCollidersByEnv[activeEnvId] || [];
    const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
    let walls = rawWalls;
    if (ctrl && ctrl.doorOpen01 >= 0.45) {
      const spec = CLOSED_ROOM_ARCHITECTURE_SPECS[activeEnvId as ClosedInteriorRoomId];
      const env = environments[activeEnvId];
      if (spec && env) {
        const hw = env.widthM * 0.5;
        const hd = env.depthM * 0.5;
        const gapHalf = spec.door.width * 0.5 - 0.04;
        const gapMin = spec.door.alongCoord - gapHalf;
        const gapMax = spec.door.alongCoord + gapHalf;
        walls = [];
        for (const wBox of rawWalls) {
          const isLeftWall =
            spec.door.wall === 'left' &&
            wBox.min.x < -hw + 0.1 &&
            wBox.max.x <= -hw + 0.2;
          const isRightWall =
            spec.door.wall === 'right' &&
            wBox.min.x >= hw - 0.2 &&
            wBox.max.x > hw - 0.1;
          if ((isLeftWall || isRightWall) && wBox.min.z < gapMin && wBox.max.z > gapMax) {
            walls.push(
              new THREE.Box3(
                new THREE.Vector3(wBox.min.x, wBox.min.y, wBox.min.z),
                new THREE.Vector3(wBox.max.x, wBox.max.y, gapMin)
              ),
              new THREE.Box3(
                new THREE.Vector3(wBox.min.x, wBox.min.y, gapMax),
                new THREE.Vector3(wBox.max.x, wBox.max.y, wBox.max.z)
              )
            );
          } else {
            walls.push(wBox);
          }
        }
      }
    }
    if (isRoomClearedState || !environments[activeEnvId].moveisGroup.visible) return walls;
    if (activeEnvId === 'living_room') {
      rebuildLivingRoomFurnitureColliders();
    }
    const furniture = furnitureCollidersByEnv[activeEnvId] || [];
    return [...walls, ...furniture];
  };
  // #endregion

  const getInteractiveTargets = () => {
    if (isRoomClearedState) return [];
    return interactiveTargetsByEnv[activeEnvId] || [];
  };

  const getActiveEnvironment = () => environments[activeEnvId];

  const syncLightingAndGodRaysForEnv = () => {
    const isBackyardOpenSpace = activeEnvId === 'backyard';
    // Mantém os fachos volumétricos desligados em todos os cômodos para nunca atravessar o teto da Sala
    godRaysGroup.visible = false;

    // Ajusta o frustum da única luz com sombra (sunLight) às dimensões reais do cômodo ativo
    // evitando acúmulo de luzes e mantendo 60 FPS estáveis com sombras suaves sem artefatos
    if (isBackyardOpenSpace) {
      sunLight.shadow.camera.left = -22;
      sunLight.shadow.camera.right = 22;
      sunLight.shadow.camera.top = 20;
      sunLight.shadow.camera.bottom = -20;
      sunLight.shadow.camera.far = 58;
      sunLight.shadow.bias = -0.0003;
      sunLight.shadow.normalBias = 0.025;
    } else {
      const activeEnv = environments[activeEnvId];
      const halfSpan = Math.max(8, Math.max(activeEnv.widthM, activeEnv.depthM) * 0.65);
      sunLight.shadow.camera.left = -halfSpan;
      sunLight.shadow.camera.right = halfSpan;
      sunLight.shadow.camera.top = halfSpan;
      sunLight.shadow.camera.bottom = -halfSpan;
      sunLight.shadow.camera.far = 36;
      sunLight.shadow.bias = -0.00024;
      sunLight.shadow.normalBias = 0.022;
    }
    sunLight.shadow.camera.updateProjectionMatrix();

    if (isNightModeActive) {
      yardSkyDomeMat.color.setHex(0x0b132b);
      return;
    }

    if (currentWeather === 'sunny') {
      if (activeEnvId === 'living_room') {
        if (activeLivingRoomPreset === 'dona_marta') {
          // Obra 01 (Dona Marta): Luz solar residencial morna entrando pela janela oeste (-X) sobre a cerâmica 30x30
          sunLight.intensity = 2.15;
          sunLight.position.set(-6.05, 4.15, 0.75);
          sunLight.target.position.set(0.45, 0.0, -0.10);
          sunLight.target.updateMatrixWorld();
          sunLight.color.setHex(0xffe0ad);
          ambientLight.intensity = 0.58;
          ambientLight.color.setHex(0xfaf0e2);
          hemiLight.intensity = 0.68;
          hemiLight.color.setHex(0xfff4e4);
          hemiLight.groundColor.setHex(0xc9b396);
          coveLight.color.setHex(0xffdfa8);
          coveLight.intensity = 1.45;
          coveLight.position.set(0, 2.52, 0.15);
          mirrorHighlightLight1.color.setHex(0xffe6bd);
          mirrorHighlightLight1.intensity = 1.15;
          mirrorHighlightLight1.position.set(-1.15, 1.55, -2.05);
          mirrorHighlightLight2.color.setHex(0xffeed6);
          mirrorHighlightLight2.intensity = 0.95;
          mirrorHighlightLight2.position.set(1.5, 2.25, 0.6);
        } else {
          // 1. Sala de Estar: Luz do dia natural suave entrando pela janela panorâmica ampla na parede de fundo
          const arch = CLOSED_ROOM_ARCHITECTURE_SPECS.living_room;
          sunLight.intensity = arch.daylightIntensity;
          sunLight.position.set(arch.daylightPos.x, arch.daylightPos.y, arch.daylightPos.z);
          sunLight.target.position.set(arch.daylightTarget.x, arch.daylightTarget.y, arch.daylightTarget.z);
          sunLight.target.updateMatrixWorld();
          sunLight.color.setHex(arch.daylightColorHex);
          ambientLight.intensity = 0.64;
          ambientLight.color.setHex(0xf4f7fb);
          hemiLight.intensity = 0.72;
          hemiLight.color.setHex(0xeef6ff);
          hemiLight.groundColor.setHex(0xcabaa5);
          coveLight.color.setHex(0xffe0b5);
          coveLight.intensity = 2.45;
          coveLight.position.set(0, 5.15, -1.2);
          mirrorHighlightLight1.color.setHex(0xf2f7ff);
          mirrorHighlightLight1.intensity = 2.25;
          mirrorHighlightLight1.position.set(2.1, 3.6, -5.8);
          mirrorHighlightLight2.color.setHex(0xffe8c6);
          mirrorHighlightLight2.intensity = 1.65;
          mirrorHighlightLight2.position.set(-3.2, 4.6, 1.4);
        }
      } else if (activeEnvId === 'kitchen') {
        // 2. Cozinha: Luz do dia natural suave entrando pela janela ampla à direita + luminárias lineares de teto
        const arch = CLOSED_ROOM_ARCHITECTURE_SPECS.kitchen;
        sunLight.intensity = arch.daylightIntensity;
        sunLight.position.set(arch.daylightPos.x, arch.daylightPos.y, arch.daylightPos.z);
        sunLight.target.position.set(arch.daylightTarget.x, arch.daylightTarget.y, arch.daylightTarget.z);
        sunLight.target.updateMatrixWorld();
        sunLight.color.setHex(arch.daylightColorHex);
        ambientLight.intensity = 0.78;
        ambientLight.color.setHex(0xf0f7ff);
        hemiLight.intensity = 0.76;
        hemiLight.color.setHex(0xf4f9ff);
        hemiLight.groundColor.setHex(0xa8b4c2);
        coveLight.color.setHex(0xe8f3ff);
        coveLight.intensity = 2.5;
        coveLight.position.set(-0.2, 3.72, 0.0);
        mirrorHighlightLight1.color.setHex(0xffe7b3);
        mirrorHighlightLight1.intensity = 2.05;
        mirrorHighlightLight1.position.set(-1.2, 1.85, -3.8);
        mirrorHighlightLight2.color.setHex(0xf0f7ff);
        mirrorHighlightLight2.intensity = 2.1;
        mirrorHighlightLight2.position.set(4.8, 2.75, -0.3);
      } else if (activeEnvId === 'bathroom') {
        // 3. Banheiro Spa: Luz natural suave pela janela panorâmica direita + halo acolhedor do espelho
        const arch = CLOSED_ROOM_ARCHITECTURE_SPECS.bathroom;
        sunLight.intensity = arch.daylightIntensity;
        sunLight.position.set(arch.daylightPos.x, arch.daylightPos.y, arch.daylightPos.z);
        sunLight.target.position.set(arch.daylightTarget.x, arch.daylightTarget.y, arch.daylightTarget.z);
        sunLight.target.updateMatrixWorld();
        sunLight.color.setHex(arch.daylightColorHex);
        ambientLight.intensity = 0.66;
        ambientLight.color.setHex(0xeef7fc);
        hemiLight.intensity = 0.68;
        hemiLight.color.setHex(0xe4f5ff);
        hemiLight.groundColor.setHex(0xcab8a3);
        coveLight.color.setHex(0xffcc7a);
        coveLight.intensity = 2.75;
        coveLight.position.set(-0.25, 2.05, -4.3);
        mirrorHighlightLight1.color.setHex(0xe8f7ff);
        mirrorHighlightLight1.intensity = 2.0;
        mirrorHighlightLight1.position.set(4.7, 2.65, 1.3);
        mirrorHighlightLight2.color.setHex(0xffc978);
        mirrorHighlightLight2.intensity = 2.0;
        mirrorHighlightLight2.position.set(3.6, 2.2, -3.8);
      } else if (activeEnvId === 'school') {
        // 3B. Centro de Treinamento: Luz natural entrando pela janela esquerda + calhas LED de teto
        const arch = CLOSED_ROOM_ARCHITECTURE_SPECS.school;
        sunLight.intensity = arch.daylightIntensity;
        sunLight.position.set(arch.daylightPos.x, arch.daylightPos.y, arch.daylightPos.z);
        sunLight.target.position.set(arch.daylightTarget.x, arch.daylightTarget.y, arch.daylightTarget.z);
        sunLight.target.updateMatrixWorld();
        sunLight.color.setHex(arch.daylightColorHex);
        ambientLight.intensity = 0.66;
        ambientLight.color.setHex(0xf1f6fb);
        hemiLight.intensity = 0.7;
        hemiLight.color.setHex(0xeaf5ff);
        hemiLight.groundColor.setHex(0xb7b1a6);
        coveLight.color.setHex(0xf0f7ff);
        coveLight.intensity = 2.35;
        coveLight.position.set(0, 3.55, 0);
        mirrorHighlightLight1.color.setHex(0xf0f7ff);
        mirrorHighlightLight1.intensity = 2.0;
        mirrorHighlightLight1.position.set(-2.5, 2.35, -0.25);
        mirrorHighlightLight2.color.setHex(0xf4f8ff);
        mirrorHighlightLight2.intensity = 1.75;
        mirrorHighlightLight2.position.set(1.8, 3.45, 0.8);
      } else if (activeEnvId === 'garage') {
        // 4. Garagem / Oficina Industrial: Contraste dramático — calhas de LED 5800K de alta potência + sombras profundas valorizando Porsche e Caixa 3D
        sunLight.intensity = 2.75;
        sunLight.position.set(-5.6, 3.85, -3.2);
        sunLight.target.position.set(0.6, 0.0, 0.6);
        sunLight.target.updateMatrixWorld();
        sunLight.color.setHex(0xdbeeff); // Cool 5800K workshop clerestory daylight
        ambientLight.intensity = 0.38; // Contraste industrial marcante
        ambientLight.color.setHex(0xbfd6f2);
        hemiLight.intensity = 0.52;
        hemiLight.color.setHex(0xe0f2fe);
        hemiLight.groundColor.setHex(0x1e293b);
        coveLight.color.setHex(0xe8f5ff);
        coveLight.intensity = 2.9;
        coveLight.position.set(0, 3.95, -3.2);
        mirrorHighlightLight1.color.setHex(0xe8f5ff);
        mirrorHighlightLight1.intensity = 2.6;
        mirrorHighlightLight1.position.set(-2.8, 3.95, 0.2);
        mirrorHighlightLight2.color.setHex(0xe8f5ff);
        mirrorHighlightLight2.intensity = 2.6;
        mirrorHighlightLight2.position.set(2.8, 3.95, 3.0);
      } else {
        // 5. Quintal / Área Gourmet 100m²: Golden Hour marcante (~3300K, sombras longas) + céu azul vivo + reflexo turquesa da piscina e âmbar da churrasqueira
        sunLight.intensity = 4.1;
        sunLight.position.set(-18.5, 7.6, 12.5);
        sunLight.target.position.set(0.0, 0.0, -1.5);
        sunLight.target.updateMatrixWorld();
        sunLight.color.setHex(0xffb45c); // Dramatic late-afternoon golden sun
        ambientLight.intensity = 0.78;
        ambientLight.color.setHex(0xffe9c8);
        hemiLight.intensity = 1.55;
        hemiLight.color.setHex(0x38bdf8); // Céu azul vibrante em cima
        hemiLight.groundColor.setHex(0xd98a4e); // Rebote quente terracota/madeira embaixo
        coveLight.color.setHex(0xff9e44); // Iluminação quente âmbar da churrasqueira
        coveLight.intensity = 2.8;
        coveLight.position.set(6.5, 2.8, -6.8);
        mirrorHighlightLight1.color.setHex(0x0ea5e9); // Brilho especular turquesa da piscina
        mirrorHighlightLight1.intensity = 2.35;
        mirrorHighlightLight1.position.set(-6.2, 1.8, -8.0);
        mirrorHighlightLight2.color.setHex(0xffc978);
        mirrorHighlightLight2.intensity = 2.1;
        mirrorHighlightLight2.position.set(5.5, 2.6, -2.5);
        yardSkyDomeMat.color.setHex(0xfff1d6);
      }
      (skyBackdrop.material as THREE.MeshBasicMaterial).color.setHex(0x7dd3fc);
    } else if (currentWeather === 'rainy') {
      sunLight.intensity = isBackyardOpenSpace ? 1.15 : 0.85;
      sunLight.color.setHex(0x7dd3fc);
      ambientLight.intensity = isBackyardOpenSpace ? 0.88 : 0.58;
      ambientLight.color.setHex(0xcbd5e1);
      yardSkyDomeMat.color.setHex(0x64748b);
      (skyBackdrop.material as THREE.MeshBasicMaterial).color.setHex(0x334155);
    } else if (currentWeather === 'snowy') {
      sunLight.intensity = isBackyardOpenSpace ? 1.85 : 1.35;
      sunLight.color.setHex(0xe2e8f0);
      ambientLight.intensity = isBackyardOpenSpace ? 1.18 : 0.92;
      ambientLight.color.setHex(0xf8fafc);
      yardSkyDomeMat.color.setHex(0xe2e8f0);
      (skyBackdrop.material as THREE.MeshBasicMaterial).color.setHex(0xe2e8f0);
    } else if (currentWeather === 'windy') {
      sunLight.intensity = isBackyardOpenSpace ? 3.25 : 1.75;
      sunLight.color.setHex(0xfffbeb);
      ambientLight.intensity = isBackyardOpenSpace ? 1.28 : 0.82;
      ambientLight.color.setHex(0xf8fafc);
      yardSkyDomeMat.color.setHex(0xe0f2fe);
      (skyBackdrop.material as THREE.MeshBasicMaterial).color.setHex(0x7dd3fc);
    }
  };
  syncLightingAndGodRaysForEnv();

  // ===========================================================================
  // COMUTADOR SEM REGRESSÃO: SALA AMPLA PADRÃO (20m x 15m = 45 m²) vs
  // OBRA 01 — SALA COMPACTA DA DONA MARTA (5,8m x 4,8m = 27,8 m², pé-direito 2,80m)
  // ===========================================================================
  let isCampaignContractSession = false;
  let lastResetMatchTimestamp = -10000;
  let lastSetFloorDefectsTimestamp = -10000;

  // Geometrias e materiais originais do Salão Amplo (20,0m x 15,0m x 5,8m = 45 m²) preservados 100%
  const defaultLivingFloorBeforeGeo = livingFloors.floorBeforeMesh.geometry;
  const defaultLivingFloorAfterGeo = livingFloors.floorAfterMesh.geometry;
  const defaultLivingBackWallGeo = livingBackWall.geometry;
  const defaultLivingSideWallGeo = livingSideWall.geometry;
  const defaultLivingLeftWallGeo = livingLeftWall.geometry;
  const defaultLivingCeilingGeo = ceilingMain.geometry;
  const defaultLivingBackWallMat = livingBackWall.material;
  const defaultLivingSideWallMat = livingSideWall.material;
  const defaultLivingLeftWallMat = livingLeftWall.material;
  const defaultLivingCeilingMat = ceilingMain.material;
  const defaultLivingWallColliders = [...wallCollidersByEnv.living_room];

  // Geometria da parede de fundo da Dona Marta com recortes reais para janela (esquerda) e vão do corredor (direita)
  const createDonaMartaBackWallGeometry = (): THREE.ShapeGeometry => {
    const halfW = DONA_MARTA_W * 0.5;
    const halfH = DONA_MARTA_H * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-halfW, -halfH);
    shape.lineTo(halfW, -halfH);
    shape.lineTo(halfW, halfH);
    shape.lineTo(-halfW, halfH);
    shape.closePath();

    // Furo 1: Janela residencial
    const wx0 = donaMartaWinX - donaMartaWinW * 0.5;
    const wx1 = donaMartaWinX + donaMartaWinW * 0.5;
    const wy0 = donaMartaWinY - halfH - donaMartaWinH * 0.5;
    const wy1 = donaMartaWinY - halfH + donaMartaWinH * 0.5;
    const winHole = new THREE.Path();
    winHole.moveTo(wx0, wy0);
    winHole.lineTo(wx0, wy1);
    winHole.lineTo(wx1, wy1);
    winHole.lineTo(wx1, wy0);
    winHole.closePath();
    shape.holes.push(winHole);

    // Furo 2: Vão residencial do corredor isolado pela lona
    const cx0 = dmCorridorCenterX - dmCorridorW * 0.5;
    const cx1 = dmCorridorCenterX + dmCorridorW * 0.5;
    const cy0 = -halfH + 0.002;
    const cy1 = -halfH + dmCorridorH;
    const corrHole = new THREE.Path();
    corrHole.moveTo(cx0, cy0);
    corrHole.lineTo(cx0, cy1);
    corrHole.lineTo(cx1, cy1);
    corrHole.lineTo(cx1, cy0);
    corrHole.closePath();
    shape.holes.push(corrHole);

    const geo = new THREE.ShapeGeometry(shape, 1);
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const uvArr = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvArr[i * 2] = (posAttr.getX(i) + halfW) / DONA_MARTA_W;
      uvArr[i * 2 + 1] = (posAttr.getY(i) + halfH) / DONA_MARTA_H;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geo.computeVertexNormals();
    return geo;
  };

  // Geometrias estáticas dedicadas para a Sala Compacta da Dona Marta (5,8m x 4,8m x 2,80m = 27,8 m²)
  const donaMartaFloorBeforeGeo = new THREE.PlaneGeometry(DONA_MARTA_W, DONA_MARTA_D);
  const donaMartaFloorAfterGeo = new THREE.PlaneGeometry(DONA_MARTA_W, DONA_MARTA_D);
  const donaMartaBackWallGeo = createDonaMartaBackWallGeometry();
  const donaMartaSideWallGeo = createWallWithDoorOpeningGeometry(
    DONA_MARTA_D,
    DONA_MARTA_H,
    dmRightDoorZ,
    1.04,
    2.25
  );
  const donaMartaLeftWallGeo = new THREE.PlaneGeometry(DONA_MARTA_D, DONA_MARTA_H);
  const donaMartaCeilingGeo = new THREE.BoxGeometry(DONA_MARTA_W + 0.3, 0.18, DONA_MARTA_D + 0.3);

  // Colisores perimetrais da Obra 01 (Dona Marta: Sala + Hall/Copa integrados, z de -4.40 a +2.00, x de -2.40 a +2.40)
  const donaMartaWallColliders: THREE.Box3[] = [
    // Parede norte (fundo do Hall/Copa em z = -4.40)
    new THREE.Box3(
      new THREE.Vector3(-2.40 - 0.5, 0, -4.40 - 0.6),
      new THREE.Vector3(2.40 + 0.5, DONA_MARTA_H, -4.40)
    ),
    // Parede sul (frontal da sala em z = +2.00)
    new THREE.Box3(
      new THREE.Vector3(-2.40 - 0.5, 0, 2.00),
      new THREE.Vector3(2.40 + 0.5, DONA_MARTA_H, 2.00 + 0.6)
    ),
    // Parede lateral esquerda (oeste em x = -2.40, de z = -4.40 a +2.00)
    new THREE.Box3(
      new THREE.Vector3(-2.40 - 0.6, 0, -4.40 - 0.5),
      new THREE.Vector3(-2.40, DONA_MARTA_H, 2.00 + 0.5)
    ),
    // Parede lateral direita (leste em x = +2.40, de z = -4.40 a +2.00)
    new THREE.Box3(
      new THREE.Vector3(2.40, 0, -4.40 - 0.5),
      new THREE.Vector3(2.40 + 0.6, DONA_MARTA_H, 2.00 + 0.5)
    ),
  ];

  // Referências aos sub-nós existentes em livingArchGroup (nomes exatos de roomArchitecture3D.ts)
  const livingSolarFloorBeamNode =
    livingArchGroup.getObjectByName('window_solar_floor_beam_living_room') ??
    livingArchGroup.getObjectByName('living_room_solar_floor_beam');
  const livingFloorLightPoolNode =
    livingArchGroup.getObjectByName(
      `window_floor_light_pool_${CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.window.wall}`
    ) ?? livingArchGroup.getObjectByName('living_room_floor_light_pool');
  const livingElectricalFixturesNode = livingArchGroup.getObjectByName('living_room_electrical_fixtures');
  const livingBaseboardsNode =
    livingArchGroup.getObjectByName('room_baseboards_living_room') ??
    livingArchGroup.getObjectByName('living_room_baseboards');
  const livingCoveredCornerPropsNode = livingArchGroup.getObjectByName('living_room_covered_corner_props');
  const livingDustMotesNode =
    livingArchGroup.getObjectByName('window_breeze_dust_living_room') ??
    livingArchGroup.getObjectByName('living_room_dust_motes');
  const livingUrbanWindowExteriorNode = livingArchCtrl?.windowGroup.getObjectByName(
    `urban_window_exterior_${CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.window.wall}`
  );

  // Salva transformações originais e pré-aloca transformações da Dona Marta fora de applyLivingRoomPreset
  const defaultElectricalTransforms = livingElectricalFixturesNode
    ? livingElectricalFixturesNode.children.map((c) => ({
        pos: c.position.clone(),
        rotY: c.rotation.y,
        scale: c.scale.clone(),
      }))
    : [];
  const defaultFloorLightPoolTransform = livingFloorLightPoolNode
    ? {
        pos: livingFloorLightPoolNode.position.clone(),
        rotZ: livingFloorLightPoolNode.rotation.z,
        scale: livingFloorLightPoolNode.scale.clone(),
      }
    : null;
  const defaultSolarFloorBeamTransform = livingSolarFloorBeamNode
    ? {
        pos: livingSolarFloorBeamNode.position.clone(),
        rotZ: livingSolarFloorBeamNode.rotation.z,
        scale: livingSolarFloorBeamNode.scale.clone(),
      }
    : null;

  const applyLivingRoomPreset = (preset: 'default' | 'dona_marta') => {
    const isDonaMarta = preset === 'dona_marta';
    activeLivingRoomPreset = preset;

    const livingEnv = environments.living_room;

    // Casca antiga do salão (legacyLoftShell) estritamente oculta na Obra 01 e 100% ativa no modo 'default'
    legacyLoftShell.visible = !isDonaMarta;
    americanKitchenGroup.visible = !isDonaMarta;
    donaMartaRoomShell.group.visible = isDonaMarta;
    donaMartaGateGroup.visible = isDonaMarta;
    donaMartaWindowExteriorGroup.visible = false;
    donaMartaCompactGroup.visible = false;
    dmSupportFloorBridgeMesh.visible = isDonaMarta;
    const livingSupportBaseboards = livingGroup.userData.supportAreaBaseboards as THREE.Mesh[] | undefined;
    if (livingSupportBaseboards) {
      for (let i = 0; i < livingSupportBaseboards.length; i++) {
        livingSupportBaseboards[i].visible = !isDonaMarta;
      }
    }
    if (isDonaMarta) {
      godRaysGroup.visible = false;
    }

    if (isDonaMarta) {
      livingEnv.widthM = DONA_MARTA_W;
      livingEnv.depthM = 7.0;
      livingEnv.wallHeightM = DONA_MARTA_H;
      livingEnv.areaM2 = 40.5;
      livingEnv.paulaoDefaultPos.set(0.35, 0, 1.45);
      livingEnv.ladderCornerPos.set(-2.35, 0, -1.85);
      livingEnv.supportArea = {
        minX: -2.4,
        maxX: 2.4,
        minZ: -4.4,
        maxZ: -2.0,
        doorMinX: -2.4,
        doorMaxX: 2.4,
        isExteriorRecess: true,
        workstationPos: { x: 0.90, y: 0.005, z: -3.35 },
        isOpen: true,
        portalMinX: -2.4,
        portalMaxX: 2.4,
      };

      livingFloors.floorBeforeMesh.geometry = donaMartaFloorBeforeGeo;
      livingFloors.floorAfterMesh.geometry = donaMartaFloorAfterGeo;

      livingBackWall.visible = false;
      livingSideWall.visible = false;
      livingLeftWall.visible = false;
      ceilingMain.visible = false;
      sancaOuterFrame.visible = false;
      sancaLedStrip.visible = false;
      livingMoveis.visible = false;
      livingJobsiteDetails.baseboardMaskingGroup.visible = false;
      if (livingFloorLightPoolNode) livingFloorLightPoolNode.visible = false;
      if (livingSolarFloorBeamNode) livingSolarFloorBeamNode.visible = false;
      if (livingDustMotesNode) livingDustMotesNode.visible = false;
      perimeterMaskingByEnv.living_room = donaMartaPerimeterMaskingGroup;

      // Sincroniza livingArchCtrl (hitboxes e âncoras) com a janela oeste (-X) e porta leste (+X) de buildDonaMartaRoomShell()
      if (livingArchCtrl) {
        const specWin = CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.window;
        const winScaleX = 1.68 / specWin.width;
        const winScaleY = 1.30 / specWin.height;
        livingArchCtrl.windowGroup.position.set(-dmHalfW, 1.57, -0.10);
        livingArchCtrl.windowGroup.rotation.y = Math.PI / 2;
        livingArchCtrl.windowGroup.scale.set(winScaleX, winScaleY, 1.0);
        livingArchCtrl.windowWorldPos.set(-dmHalfW, 1.57, -0.10);

        livingArchCtrl.doorGroup.position.set(dmHalfW, 0, dmRightDoorZ);
        livingArchCtrl.doorWorldPos.set(dmHalfW, 1.06, dmRightDoorZ);
        livingArchCtrl.doorStepWorldPos.set(dmHalfW - 0.85, 0, dmRightDoorZ);
        livingArchCtrl.serviceDeliveryAnchorWorldPos.set(dmHalfW + 0.95, 0, dmRightDoorZ);

        donaMartaRoomShell.setWindowOpen(livingArchCtrl.isWindowOpen);
        donaMartaRoomShell.updateWindowAnimation(livingArchCtrl.isWindowOpen ? 1.5 : 0.016);
      }

      wallCollidersByEnv.living_room = donaMartaWallColliders;
    } else {
      // Restaura 100% do Salão Amplo padrão (20,0m x 15,0m x 5,8m = 45 m²) com Cozinha Americana
      livingEnv.widthM = livingW;
      livingEnv.depthM = livingD;
      livingEnv.wallHeightM = livingH;
      livingEnv.areaM2 = 45;
      livingEnv.supportArea = supportAreaByEnv.living_room;
      livingEnv.paulaoDefaultPos.set(5.6, 0, 5.6);
      livingEnv.ladderCornerPos.set(-8.2, 0, -6.2);

      livingFloors.floorBeforeMesh.geometry = defaultLivingFloorBeforeGeo;
      livingFloors.floorAfterMesh.geometry = defaultLivingFloorAfterGeo;

      (livingBackWall as THREE.Mesh<THREE.BufferGeometry>).geometry = defaultLivingBackWallGeo;
      livingBackWall.material = defaultLivingBackWallMat;
      livingBackWall.position.set(0, livingH / 2, -livingD / 2);
      livingBackWall.visible = true;

      (livingSideWall as THREE.Mesh<THREE.BufferGeometry>).geometry = defaultLivingSideWallGeo;
      livingSideWall.material = defaultLivingSideWallMat;
      livingSideWall.position.set(livingW / 2, livingH / 2, 0);
      livingSideWall.visible = true;

      (livingLeftWall as THREE.Mesh<THREE.BufferGeometry>).geometry = defaultLivingLeftWallGeo;
      livingLeftWall.material = defaultLivingLeftWallMat;
      livingLeftWall.position.set(-livingW / 2, livingH / 2, 0);
      livingLeftWall.visible = true;

      ceilingMain.geometry = defaultLivingCeilingGeo;
      ceilingMain.material = defaultLivingCeilingMat;
      ceilingMain.position.set(0, livingH + 0.11, 0);
      ceilingMain.visible = true;
      sancaOuterFrame.visible = ceilingMain.visible;
      sancaLedStrip.visible = ceilingMain.visible;

      // #region Classic Loft Preset Restoration — Clear Dona Marta Residual Collider & Hide TV Rack in Passage
      isCampaignContractSession = false;
      lastResetMatchTimestamp = -10000;
      tvBackdropGroup.visible = true;
      automatedCurtainsGroup.visible = true;
      rightWallCurtainGroup.visible = false;
      livingMoveis.visible = !isRoomClearedState;
      tvRackGroup.visible = false;
      sofaGroup.visible = true;
      livingJobsiteDetails.hallGroup.visible = true;
      livingJobsiteDetails.defectsAndDiagnosticsGroup.visible = true;
      donaMartaPerimeterMaskingGroup.visible = false;
      perimeterMaskingByEnv.living_room = livingJobsiteDetails.baseboardMaskingGroup;
      // #endregion

      if (livingBaseboardsNode) livingBaseboardsNode.visible = true;
      if (livingCoveredCornerPropsNode) livingCoveredCornerPropsNode.visible = true;
      if (livingElectricalFixturesNode) {
        livingElectricalFixturesNode.visible = true;
        livingElectricalFixturesNode.children.forEach((child, idx) => {
          if (idx < defaultElectricalTransforms.length) {
            const t = defaultElectricalTransforms[idx];
            child.position.copy(t.pos);
            child.rotation.y = t.rotY;
            child.scale.copy(t.scale);
          }
        });
      }
      if (livingUrbanWindowExteriorNode) livingUrbanWindowExteriorNode.visible = true;

      if (livingArchCtrl) {
        const specWin = CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.window;
        const specDoor = CLOSED_ROOM_ARCHITECTURE_SPECS.living_room.door;
        const origHalfW = livingW * 0.5;
        const origHalfD = livingD * 0.5;
        livingArchCtrl.windowGroup.position.set(specWin.alongCoord, specWin.centerY, -origHalfD);
        livingArchCtrl.windowGroup.rotation.y = 0;
        livingArchCtrl.windowGroup.scale.set(1, 1, 1);
        livingArchCtrl.windowWorldPos.set(specWin.alongCoord, specWin.centerY, -origHalfD);

        livingArchCtrl.doorGroup.position.set(origHalfW, 0, specDoor.alongCoord);
        livingArchCtrl.doorWorldPos.set(origHalfW, specDoor.height * 0.5, specDoor.alongCoord);
        livingArchCtrl.doorStepWorldPos.set(origHalfW - 1.15, 0, specDoor.alongCoord);
        livingArchCtrl.serviceDeliveryAnchorWorldPos.set(origHalfW + 1.05, 0, specDoor.alongCoord);
      }

      if (livingFloorLightPoolNode && defaultFloorLightPoolTransform) {
        livingFloorLightPoolNode.visible = true;
        livingFloorLightPoolNode.position.copy(defaultFloorLightPoolTransform.pos);
        livingFloorLightPoolNode.rotation.z = defaultFloorLightPoolTransform.rotZ;
        livingFloorLightPoolNode.scale.copy(defaultFloorLightPoolTransform.scale);
      }
      if (livingSolarFloorBeamNode && defaultSolarFloorBeamTransform) {
        livingSolarFloorBeamNode.visible = true;
        livingSolarFloorBeamNode.position.copy(defaultSolarFloorBeamTransform.pos);
        livingSolarFloorBeamNode.rotation.z = defaultSolarFloorBeamTransform.rotZ;
        livingSolarFloorBeamNode.scale.copy(defaultSolarFloorBeamTransform.scale);
      }
      if (livingDustMotesNode) {
        livingDustMotesNode.visible = true;
        livingDustMotesNode.position.set(0, 0, 0);
      }

      // #region Strict defaultLivingWallColliders Assignment for Classic Loft
      wallCollidersByEnv.living_room = defaultLivingWallColliders;
      rebuildLivingRoomFurnitureColliders();
      // #endregion
    }

    livingGroup.updateMatrixWorld(true);
    if (livingArchCtrl) {
      livingArchCtrl.update(0.016, 0, sunLight, activeEnvId === 'living_room', isNightModeActive, true);
    }
    setPerimeterMaskingProgress(perimeterMaskingPct);
    applyFloorBeforeSurfaceMaterial();
    updateRoofColliderForEnvironment(activeEnvId);
    syncLightingAndGodRaysForEnv();
    syncDirtMaskGeometryToActiveEnv();
    syncWetFloorOverlayToActiveEnv();
  };

  // #region Non-Regressive Classic Loft vs Dona Marta Preset Context Resolver
  const syncLivingRoomPresetForCurrentContext = () => {
    const shouldUseDonaMarta =
      isCampaignContractSession && activeEnvId === 'living_room';
    const targetPreset: 'default' | 'dona_marta' = shouldUseDonaMarta ? 'dona_marta' : 'default';
    applyLivingRoomPreset(targetPreset);
    if (targetPreset === 'default') {
      wallCollidersByEnv.living_room = defaultLivingWallColliders;
    }
  };

  const setActiveEnvironment = (id: EnvironmentId): EnvironmentRoomNodes => {
    const resolvedId: EnvironmentId = id === 'school' ? 'living_room' : id;
    if (
      lastResetMatchTimestamp > lastSetFloorDefectsTimestamp &&
      lastResetMatchTimestamp > 0 &&
      lastSetFloorDefectsTimestamp < 0
    ) {
      isCampaignContractSession = true;
    }
    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      environments[envKey].group.visible = envKey !== 'school' && envKey === resolvedId;
      environments[envKey].moveisGroup.visible = envKey !== 'school' && !isRoomClearedState;
    });
    schoolGroup.visible = false;
    schoolMoveis.visible = false;
    const envChanged = resolvedId !== activeEnvId;
    activeEnvId = resolvedId;
    syncLivingRoomPresetForCurrentContext();
    // #endregion
    livingCurtainRetracted = false;
    livingCurtainRetract01 = 0;
    applyLivingCurtainRetractPose(0);
    setPerimeterMaskingProgress(0);
    updateRoofColliderForEnvironment(resolvedId);
    syncLightingAndGodRaysForEnv();
    syncDirtMaskGeometryToActiveEnv();
    syncWetFloorOverlayToActiveEnv();
    clearDynamicWetMask();
    if (envChanged) {
      clearSanderScratchMask();
      clearSanderDustMask();
      setCeramicGroutPuttyVisual(0);
      setCeramicTelegraphEffect(0);
    }
    return environments[resolvedId];
  };

  let ceramicSandingProgress01 = 0;
  let ceramicPrimerProgress01 = 0;
  let floorWetness01 = 0;
  let hasDynamicSandingDust = false;
  let peakDynamicDustAlphaSum = 0;

  // Película reflexiva sutil de piso molhado / poças finas pós-lavagem com Lavadora Vapo
  const createWetPuddleAlphaTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, 0, 512, 512);
      const puddles = [
        [120, 145, 95],
        [330, 120, 115],
        [240, 290, 130],
        [410, 345, 90],
        [105, 390, 88],
        [275, 420, 80],
        [390, 210, 74],
      ];
      for (const [px, py, pr] of puddles) {
        const g = ctx.createRadialGradient(px, py, pr * 0.12, px, py, pr);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.65, 'rgba(255,255,255,0.62)');
        g.addColorStop(1, 'rgba(255,255,255,0.0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
  const wetPuddleAlphaTex = createWetPuddleAlphaTexture();
  const wetFloorOverlayMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.03,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0,
    alphaMap: wetPuddleAlphaTex,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const wetFloorOverlayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    wetFloorOverlayMat
  );
  wetFloorOverlayMesh.name = 'WetFloorSheenOverlay';
  wetFloorOverlayMesh.rotation.x = -Math.PI / 2;
  wetFloorOverlayMesh.position.set(0, 0.004, 0);
  wetFloorOverlayMesh.visible = false;
  wetFloorOverlayMesh.receiveShadow = true;
  rootGroup.add(wetFloorOverlayMesh);

  // 2C. CAMADA DINÂMICA DE ESPUMA BRANCA BORBULHANTE DO DESENGRAXANTE (512x512 com microbolhas e volume GLSL)
  const FOAM_MASK_RES = 512;
  const FOAM_MAX_DEPTH = 2.6;
  const degreaserFoamCanvas = document.createElement('canvas');
  degreaserFoamCanvas.width = FOAM_MASK_RES;
  degreaserFoamCanvas.height = FOAM_MASK_RES;
  const degreaserFoamCtx = degreaserFoamCanvas.getContext('2d', { willReadFrequently: true });
  const degreaserFoamImgData =
    degreaserFoamCtx && typeof degreaserFoamCtx.createImageData === 'function'
      ? degreaserFoamCtx.createImageData(FOAM_MASK_RES, FOAM_MASK_RES)
      : null;
  if (degreaserFoamCtx) {
    degreaserFoamCtx.clearRect(0, 0, FOAM_MASK_RES, FOAM_MASK_RES);
  }
  const degreaserFoamField = new Float32Array(FOAM_MASK_RES * FOAM_MASK_RES);
  const degreaserFoamDirtField = new Float32Array(FOAM_MASK_RES * FOAM_MASK_RES);
  let degreaserFoamActive = false;

  const degreaserFoamTex = new THREE.CanvasTexture(degreaserFoamCanvas);
  degreaserFoamTex.wrapS = THREE.ClampToEdgeWrapping;
  degreaserFoamTex.wrapT = THREE.ClampToEdgeWrapping;
  degreaserFoamTex.minFilter = THREE.LinearFilter;
  degreaserFoamTex.magFilter = THREE.LinearFilter;
  degreaserFoamTex.generateMipmaps = false;
  degreaserFoamTex.needsUpdate = true;

  const degreaserFoamUniforms = {
    uFoamMaskMap: { value: degreaserFoamTex },
    uFoamFloorSize: { value: new THREE.Vector2(20, 15) },
    uFoamTime: { value: 0 },
  };

  const degreaserFoamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: degreaserFoamUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uFoamMaskMap;
      uniform vec2 uFoamFloorSize;
      uniform float uFoamTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float fHash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      vec2 fHash22(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.xx + p3.yz) * p3.zy);
      }
      float fVnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(fHash21(i), fHash21(i + vec2(1.0, 0.0)), u.x),
          mix(fHash21(i + vec2(0.0, 1.0)), fHash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fFbm(vec2 p) {
        return fVnoise(p) * 0.54
             + fVnoise(p * 2.13 + vec2(4.1, 1.9)) * 0.28
             + fVnoise(p * 4.47 + vec2(1.3, 6.2)) * 0.12
             + fVnoise(p * 8.91 + vec2(7.7, 3.4)) * 0.06;
      }

      // Voronoi avançado retornando: xy = vetor deslocamento do centro da bolha (para normal 3D), z = F1 (raio na bolha), w = F2-F1 (parede/borda celular)
      vec4 fVoronoiBubble(vec2 p, float drift) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float f1 = 8.0;
        float f2 = 8.0;
        vec2 bestR = vec2(0.0);
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = fHash22(n + g);
            o = 0.5 + 0.42 * sin(drift + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < f1) {
              f2 = f1;
              f1 = d;
              bestR = r;
            } else if (d < f2) {
              f2 = d;
            }
          }
        }
        float d1 = sqrt(f1);
        float d2 = sqrt(f2);
        return vec4(bestR, d1, d2 - d1);
      }

      void main() {
        vec4 sampleVal = texture2D(uFoamMaskMap, vUv);
        // R = densidade base (0..1), G = acúmulo espesso extra (0..1 -> +1.6), B = reação com gordura (0 = limpo, 1 = sobre gordura)
        float baseDensity = sampleVal.r;
        float thickAccum = sampleVal.g;
        float dirtyMix = sampleVal.b;
        float totalDepth = baseDensity + thickAccum * 1.6;
        if (totalDepth < 0.012) discard;

        vec2 worldXY = (vUv - 0.5) * uFoamFloorSize;
        float edgeFbm = fFbm(worldXY * 6.8) * 0.34 + fVnoise(worldXY * 19.5) * 0.16;
        float shaped = totalDepth + (edgeFbm - 0.24) * smoothstep(0.015, 0.30, totalDepth);

        // 3 camadas Voronoi de tamanhos diferentes de bolhas (grandes de sabão, médias aeradas e micro-mousse cremosa)
        vec4 bLarge = fVoronoiBubble(worldXY * 28.0, uFoamTime * 0.18);
        vec4 bMed   = fVoronoiBubble(worldXY * 66.0 + vec2(3.7, 1.9), uFoamTime * 0.25);
        vec4 bFine  = fVoronoiBubble(worldXY * 148.0 + vec2(7.1, 5.4), uFoamTime * 0.12);

        // Paredes brilhantes das bolhas (F2 - F1 próximo de 0) + domos arredondados (1 - F1)
        float wallLarge = smoothstep(0.18, 0.02, bLarge.w);
        float wallMed   = smoothstep(0.22, 0.03, bMed.w);
        float wallFine  = smoothstep(0.24, 0.04, bFine.w);
        float domeLarge = clamp(1.0 - bLarge.z * 1.48, 0.0, 1.0);
        float domeMed   = clamp(1.0 - bMed.z * 1.55, 0.0, 1.0);
        float domeFine  = clamp(1.0 - bFine.z * 1.65, 0.0, 1.0);

        // Bordas rendadas orgânicas que se desfazem em filme líquido translúcido com bolhas isoladas
        float liquidFilmMask = smoothstep(0.015, 0.18, shaped) * smoothstep(0.55, 0.08, shaped);
        float bubbleCluster = clamp(wallLarge * 0.55 + domeLarge * 0.35 + wallMed * 0.48 + wallFine * 0.30, 0.0, 1.0);
        float laceThreshold = mix(0.32, 0.02, clamp(shaped * 0.88, 0.0, 1.0));
        float creamyFoamMask = smoothstep(laceThreshold, laceThreshold + 0.16, shaped * (0.68 + 0.52 * bubbleCluster));
        float combinedMask = max(creamyFoamMask, liquidFilmMask * (0.28 + 0.52 * wallLarge + 0.35 * wallMed));
        if (combinedMask < 0.015) discard;

        // Relevo / Normal 3D combinando gradiente macro do monte de espuma + domos individuais das bolhas Voronoi
        float stepUv = 1.6 / 512.0;
        vec4 sL = texture2D(uFoamMaskMap, vUv - vec2(stepUv, 0.0));
        vec4 sR = texture2D(uFoamMaskMap, vUv + vec2(stepUv, 0.0));
        vec4 sD = texture2D(uFoamMaskMap, vUv - vec2(0.0, stepUv));
        vec4 sU = texture2D(uFoamMaskMap, vUv + vec2(0.0, stepUv));
        float hL = sL.r + sL.g * 1.6;
        float hR = sR.r + sR.g * 1.6;
        float hD = sD.r + sD.g * 1.6;
        float hU = sU.r + sU.g * 1.6;
        vec2 macroGrad = vec2(hL - hR, hD - hU) * 3.8;

        // Inclinação de cada cúpula de bolha (vetor do centro para a borda) ponderada pela espessura
        float bubbleReliefAmp = mix(0.55, 0.92, clamp(totalDepth * 0.65, 0.0, 1.0));
        vec2 bubbleSlope = (bLarge.xy * 0.55 + bMed.xy * 0.35 + bFine.xy * 0.18) * bubbleReliefAmp;
        vec3 N = normalize(vec3(macroGrad.x + bubbleSlope.x, 1.0, macroGrad.y + bubbleSlope.y));

        // Iluminação física de espuma: luz principal superior + preenchimento ambiente + brilho especular úmido nas bolhas
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L1 = normalize(vec3(0.45, 0.86, 0.32));
        vec3 L2 = normalize(vec3(-0.52, 0.78, -0.35));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);

        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0);
        // Subsurface suave da espuma cremosa + micro-sombra nos poros/depressões entre bolhas
        float poreAO = mix(0.80, 1.0, clamp(domeLarge * 0.45 + domeMed * 0.35 + wallLarge * 0.45 + wallMed * 0.30, 0.0, 1.0));
        float moundLight = 0.68 + diff1 * 0.28 + diff2 * 0.10;

        // Brilho especular úmido distinto nas cúpulas das bolhas grandes e médias + micro-cintilação úmida
        float wetSpecBroad = pow(max(dot(N, H1), 0.0), 34.0) * (0.28 + 0.32 * domeLarge);
        float wetSpecSharp = pow(max(dot(N, H1), 0.0), 110.0) * (0.45 + 0.45 * max(domeLarge, domeMed));
        float wetSpecFill  = pow(max(dot(N, H2), 0.0), 56.0) * 0.16;
        float fresnelWet = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;

        // Cor da espuma: branca pura cremosa em piso limpo vs. levemente acinzentada/amarronzada ao emulsionar gordura
        float thickness01 = clamp(shaped * 0.62, 0.0, 1.0);
        vec3 pureWhiteCore = mix(vec3(0.92, 0.94, 0.96), vec3(0.995, 0.997, 1.0), thickness01);
        vec3 greaseReactTone = mix(vec3(0.68, 0.63, 0.56), vec3(0.84, 0.80, 0.74), thickness01);
        // A sujeira emulsionada concentra-se mais nas bordas/poros e mistura-se organicamente na espuma
        float swirlDirt = clamp(dirtyMix * (0.72 + 0.38 * fFbm(worldXY * 11.5) - 0.18 * wallLarge), 0.0, 0.92);
        vec3 baseFoamCol = mix(pureWhiteCore, greaseReactTone, swirlDirt);

        // Filmes finos de líquido na borda são levemente mais translúcidos e escuros para destacar as bolhas brancas sobre eles
        vec3 liquidEdgeCol = mix(vec3(0.86, 0.89, 0.92), vec3(0.62, 0.57, 0.50), swirlDirt * 0.85);
        vec3 surfaceCol = mix(liquidEdgeCol, baseFoamCol, creamyFoamMask);

        vec3 litFoam = surfaceCol * moundLight * poreAO;
        // Paredes das bolhas refletem luz branca difusa e brilho especular úmido puro
        litFoam += vec3(0.08) * (wallLarge * 0.6 + wallMed * 0.4) * creamyFoamMask;
        litFoam += vec3(1.0, 0.995, 0.985) * (wetSpecBroad + wetSpecSharp + wetSpecFill + fresnelWet) * (0.65 + 0.35 * creamyFoamMask);
        litFoam = clamp(litFoam, 0.0, 1.0);

        // Opacidade: borda líquida translúcida -> espuma rendada -> espuma densa e cremosa no centro acumulado
        float creamyAlpha = creamyFoamMask * mix(0.64, 0.97, clamp(totalDepth * 0.72, 0.0, 1.0));
        float liquidAlpha = liquidFilmMask * (0.20 + 0.34 * wallLarge + 0.22 * wallMed + wetSpecSharp * 0.45);
        float finalAlpha = clamp(max(creamyAlpha, liquidAlpha), 0.0, 0.97);
        gl_FragColor = vec4(litFoam, finalAlpha);
      }
    `,
  });

  const degreaserFoamMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), degreaserFoamMat);
  degreaserFoamMesh.name = 'DegreaserDynamicFoamOverlay';
  degreaserFoamMesh.rotation.x = -Math.PI / 2;
  degreaserFoamMesh.position.set(0, 0.0046, 0);
  degreaserFoamMesh.renderOrder = 4;
  degreaserFoamMesh.visible = false;
  rootGroup.add(degreaserFoamMesh);

  const syncWetFloorOverlayToActiveEnv = () => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    const floorY = activeEnv.areaM2 === 1 ? 0.044 : 0.004;
    wetFloorOverlayMesh.scale.set(floorW, floorD, 1);
    wetFloorOverlayMesh.position.set(0, floorY, 0);
    wetFloorShaderUniforms.uWetFloorSize.value.set(floorW, floorD);

    degreaserFoamMesh.scale.set(floorW, floorD, 1);
    degreaserFoamMesh.position.set(0, floorY + 0.0008, 0);
    degreaserFoamUniforms.uFoamFloorSize.value.set(floorW, floorD);
  };
  syncWetFloorOverlayToActiveEnv();

  const flushDegreaserFoamToTexture = () => {
    const W = FOAM_MASK_RES;
    const total = W * W;
    let hasAny = false;
    if (degreaserFoamCtx && degreaserFoamImgData) {
      const data = degreaserFoamImgData.data;
      for (let i = 0; i < total; i++) {
        const f = degreaserFoamField[i];
        const p = i * 4;
        if (f > 0.006) {
          hasAny = true;
          const rVal = Math.min(1.0, f);
          const gVal = f > 1.0 ? Math.min(1.0, (f - 1.0) / (FOAM_MAX_DEPTH - 1.0)) : 0;
          const bVal = THREE.MathUtils.clamp(degreaserFoamDirtField[i], 0, 1);
          data[p] = Math.round(rVal * 255);
          data[p + 1] = Math.round(gVal * 255);
          data[p + 2] = Math.round(bVal * 255);
          data[p + 3] = 255;
        } else {
          data[p] = 0;
          data[p + 1] = 0;
          data[p + 2] = 0;
          data[p + 3] = 0;
        }
      }
      degreaserFoamCtx.putImageData(degreaserFoamImgData, 0, 0);
      degreaserFoamTex.needsUpdate = true;
    }
    degreaserFoamActive = hasAny;
    degreaserFoamMesh.visible = hasAny;
  };

  const paintDegreaserFoamAtWorld = (
    worldX: number,
    worldZ: number,
    radiusMeters = 0.24,
    amount = 0.28,
    sprayDirX = 0,
    sprayDirZ = 1,
    greaseReaction01 = 0
  ): { prevDepth: number; newDepth: number } => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.20 || Math.abs(worldZ) > floorD * 0.5 + 0.20) {
      return { prevDepth: 0, newDepth: 0 };
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0.004, 0.996);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0.004, 0.996);
    const cx = u * FOAM_MASK_RES;
    const cy = (1 - v) * FOAM_MASK_RES;
    const centerIdx =
      THREE.MathUtils.clamp(Math.round(cy), 0, FOAM_MASK_RES - 1) * FOAM_MASK_RES +
      THREE.MathUtils.clamp(Math.round(cx), 0, FOAM_MASK_RES - 1);
    const prevDepth = degreaserFoamField[centerIdx];

    const rx = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorW)) * FOAM_MASK_RES, 4.0, 56);
    const ry = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorD)) * FOAM_MASK_RES, 4.0, 56);
    const dirLen = Math.hypot(sprayDirX, sprayDirZ);
    const cosY = dirLen > 1e-4 ? sprayDirZ / dirLen : 1;
    const sinY = dirLen > 1e-4 ? -sprayDirX / dirLen : 0;

    // Quando o jogador continua borrifando no mesmo ponto já coberto, a espuma engrossa e se expande levemente
    const overspraySpread = prevDepth > 0.65 ? 1.0 + Math.min(0.42, (prevDepth - 0.65) * 0.30) : 1.0;
    const effRx = rx * overspraySpread;
    const effRy = ry * overspraySpread;
    const pad = Math.ceil(Math.max(effRx, effRy) * 1.45) + 2;
    const minX = Math.max(0, Math.floor(cx - pad));
    const maxX = Math.min(FOAM_MASK_RES - 1, Math.ceil(cx + pad));
    const minY = Math.max(0, Math.floor(cy - pad));
    const maxY = Math.min(FOAM_MASK_RES - 1, Math.ceil(cy + pad));
    const seed = worldX * 17.3 + worldZ * 29.1;
    const targetDirt = THREE.MathUtils.clamp(greaseReaction01, 0, 1);

    for (let gy = minY; gy <= maxY; gy++) {
      const dy = (gy - cy) / Math.max(1, effRy);
      const row = gy * FOAM_MASK_RES;
      for (let gx = minX; gx <= maxX; gx++) {
        const dx = (gx - cx) / Math.max(1, effRx);
        const lx = dx * cosY - dy * sinY;
        const ly = dx * sinY + dy * cosY;
        const ang = Math.atan2(ly, lx);
        const organicR =
          1.0 +
          0.22 * Math.sin(ang * 3.0 + seed) +
          0.14 * Math.cos(ang * 5.0 - seed * 1.7) +
          0.08 * Math.sin(ang * 7.0 + seed * 2.3);
        const ex = lx / (0.94 * organicR);
        const ey = ly / (1.16 * organicR);
        const r2 = ex * ex + ey * ey;
        if (r2 >= 1.0) continue;

        const falloff = (1.0 - r2) * (1.0 - r2 * 0.42);
        // Micro-gotículas aeradas nas bordas da borrifada
        const dropletNoise =
          0.74 + 0.26 * Math.sin(gx * 0.63 + gy * 0.41 + seed) * Math.cos(gx * 0.37 - gy * 0.59);
        const idx = row + gx;
        const prevD = degreaserFoamField[idx];
        const addD = amount * falloff * dropletNoise;
        const nextD = Math.min(FOAM_MAX_DEPTH, prevD + addD);
        degreaserFoamField[idx] = nextD;
        // Mistura ponderada da tonalidade de reação com gordura (espuma limpa = branco puro; sobre gordura = acinzentada/amarronzada)
        if (nextD > 0.004) {
          const blendW = THREE.MathUtils.clamp(addD / Math.max(0.05, nextD), 0.08, 0.85);
          const localDirt = targetDirt * (0.72 + 0.28 * (1.0 - r2));
          degreaserFoamDirtField[idx] = THREE.MathUtils.lerp(
            degreaserFoamDirtField[idx],
            localDirt,
            blendW
          );
        }
      }
    }

    flushDegreaserFoamToTexture();
    return { prevDepth, newDepth: degreaserFoamField[centerIdx] };
  };

  const rinseDegreaserFoamAtWorld = (
    worldX: number,
    worldZ: number,
    radiusMeters = 0.42,
    amount = 0.65,
    blockingBoxes?: ReadonlyArray<THREE.Box3>,
    sourceWorldXZ?: { x: number; z: number }
  ): boolean => {
    if (!degreaserFoamActive || amount <= 0) return false;
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.24 || Math.abs(worldZ) > floorD * 0.5 + 0.24) {
      return false;
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0, 1);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0, 1);
    const cx = u * FOAM_MASK_RES;
    const cy = (1 - v) * FOAM_MASK_RES;
    const rx = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorW)) * FOAM_MASK_RES, 5, 86);
    const ry = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorD)) * FOAM_MASK_RES, 5, 86);
    const minX = Math.max(0, Math.floor(cx - rx - 1));
    const maxX = Math.min(FOAM_MASK_RES - 1, Math.ceil(cx + rx + 1));
    const minY = Math.max(0, Math.floor(cy - ry - 1));
    const maxY = Math.min(FOAM_MASK_RES - 1, Math.ceil(cy + ry + 1));
    const hasBlockers = Boolean(blockingBoxes && blockingBoxes.length > 0);
    const srcX = sourceWorldXZ ? sourceWorldXZ.x : worldX;
    const srcZ = sourceWorldXZ ? sourceWorldXZ.z : worldZ;

    let changed = false;
    for (let gy = minY; gy <= maxY; gy++) {
      const ny = (gy - cy) / ry;
      const row = gy * FOAM_MASK_RES;
      const cellZ = (gy / FOAM_MASK_RES - 0.5) * floorD;
      for (let gx = minX; gx <= maxX; gx++) {
        const nx = (gx - cx) / rx;
        const r2 = nx * nx + ny * ny;
        if (r2 >= 1.0) continue;
        const idx = row + gx;
        const cur = degreaserFoamField[idx];
        if (cur <= 0.004) continue;
        if (hasBlockers) {
          const cellX = (gx / FOAM_MASK_RES - 0.5) * floorW;
          if (isSegmentBlocked2D(srcX, srcZ, cellX, cellZ, blockingBoxes)) {
            continue;
          }
        }
        const next = Math.max(0, cur - amount * (1.0 - r2 * 0.78));
        degreaserFoamField[idx] = next < 0.01 ? 0 : next;
        if (next < 0.01) {
          degreaserFoamDirtField[idx] = 0;
        }
        changed = true;
      }
    }
    if (changed) {
      flushDegreaserFoamToTexture();
    }
    return changed;
  };

  const getDegreaserFoamCoverageStats = () => {
    if (!degreaserFoamActive) {
      return { remainingFoamPct: 0, peakDepth: 0, hasFoam: false };
    }
    const W = FOAM_MASK_RES;
    const step = 4;
    let foamMass = 0;
    let peakDepth = 0;
    let activeSamples = 0;
    for (let y = 0; y < W; y += step) {
      const row = y * W;
      for (let x = 0; x < W; x += step) {
        const d = degreaserFoamField[row + x];
        if (d > 0.05) {
          foamMass += d;
          activeSamples++;
          if (d > peakDepth) peakDepth = d;
        }
      }
    }
    // Converte massa amostrada em indicador percentual legível de espuma residual no piso (0..100%)
    const remainingFoamPct = THREE.MathUtils.clamp((foamMass / 42) * 100, 0, 100);
    return {
      remainingFoamPct,
      peakDepth,
      hasFoam: activeSamples > 2,
    };
  };

  const clearDegreaserFoamMask = () => {
    degreaserFoamField.fill(0);
    degreaserFoamDirtField.fill(0);
    degreaserFoamActive = false;
    degreaserFoamMesh.visible = false;
    if (degreaserFoamCtx) {
      degreaserFoamCtx.clearRect(0, 0, FOAM_MASK_RES, FOAM_MASK_RES);
      degreaserFoamTex.needsUpdate = true;
    }
  };

  let prevWetPaintPt: { x: number; y: number } | null = null;
  let wetDryFadeAccum = 0;
  let wetRelaxTimer = 0;
  let wetLastElapsedTime: number | null = null;
  let wetFieldDirty = false;

  const compressWetVisualDepth = (val: number): number => {
    if (val <= 0) return 0;
    if (val <= 0.85) return val;
    return 0.85 + 0.15 * Math.tanh((val - 0.85) * 1.15);
  };

  const flushWetMaskToTexture = () => {
    const W = WET_MASK_RES;
    const total = W * W;
    // Pass 1: blur horizontal 5-tap [1, 4, 6, 4, 1] / 16 para fusão suave de metaballs entre poças próximas
    for (let y = 0; y < W; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const xm2 = x >= 2 ? x - 2 : 0;
        const xm1 = x >= 1 ? x - 1 : 0;
        const xp1 = x + 1 < W ? x + 1 : W - 1;
        const xp2 = x + 2 < W ? x + 2 : W - 1;
        wetSmoothTemp[row + x] =
          (compressWetVisualDepth(wetDepthField[row + xm2]) +
            compressWetVisualDepth(wetDepthField[row + xm1]) * 4 +
            compressWetVisualDepth(wetDepthField[row + x]) * 6 +
            compressWetVisualDepth(wetDepthField[row + xp1]) * 4 +
            compressWetVisualDepth(wetDepthField[row + xp2])) *
          0.0625;
      }
    }
    // Pass 2: blur vertical 5-tap [1, 4, 6, 4, 1] / 16
    for (let y = 0; y < W; y++) {
      const ym2 = (y >= 2 ? y - 2 : 0) * W;
      const ym1 = (y >= 1 ? y - 1 : 0) * W;
      const y0 = y * W;
      const yp1 = (y + 1 < W ? y + 1 : W - 1) * W;
      const yp2 = (y + 2 < W ? y + 2 : W - 1) * W;
      for (let x = 0; x < W; x++) {
        wetSmoothField[y0 + x] =
          (wetSmoothTemp[ym2 + x] +
            wetSmoothTemp[ym1 + x] * 4 +
            wetSmoothTemp[y0 + x] * 6 +
            wetSmoothTemp[yp1 + x] * 4 +
            wetSmoothTemp[yp2 + x]) *
          0.0625;
      }
    }

    if (wetMaskCtx && wetMaskImgData) {
      const data = wetMaskImgData.data;
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const d = compressWetVisualDepth(wetDepthField[i]);
        const s = wetSmoothField[i];
        const cClean = wetCleanField[i];
        data[p] = Math.min(255, Math.max(0, Math.round(d * 255)));
        data[p + 1] = Math.min(255, Math.max(0, Math.round(s * 255)));
        data[p + 2] = Math.min(255, Math.max(0, Math.round(cClean * 255)));
        data[p + 3] = 255;
      }
      wetMaskCtx.putImageData(wetMaskImgData, 0, 0);
      wetMaskTex.needsUpdate = true;
    }
    wetFieldDirty = false;
  };

  const stepWetPuddleDiffusion = (spreadRate = 0.24, passes = 1): boolean => {
    const W = WET_MASK_RES;
    let movedAnyOverall = false;

    for (let pass = 0; pass < passes; pass++) {
      wetDepthScratch.set(wetDepthField);
      let movedAny = false;

      for (let y = 1; y < W - 1; y++) {
        const row = y * W;
        for (let x = 1; x < W - 1; x++) {
          const idx = row + x;
          if (wetObstacleMask[idx] === 1) continue;
          const d = wetDepthField[idx];
          if (d <= WET_PUDDLE_THRESHOLD) continue;
          const excess = d - WET_PUDDLE_THRESHOLD;
          const hCenter = d + wetFloorRelief[idx];

          const n0 = idx - 1;
          const n1 = idx + 1;
          const n2 = idx - W;
          const n3 = idx + W;
          const n4 = idx - W - 1;
          const n5 = idx - W + 1;
          const n6 = idx + W - 1;
          const n7 = idx + W + 1;

          // Fluxo hidráulico contínuo guiado por carga de pressão + micro-desníveis/rejuntes (bloqueado por obstáculos sólidos)
          const g0 = wetObstacleMask[n0] ? 0 : Math.max(0, hCenter - (wetDepthField[n0] + wetFloorRelief[n0]));
          const g1 = wetObstacleMask[n1] ? 0 : Math.max(0, hCenter - (wetDepthField[n1] + wetFloorRelief[n1]));
          const g2 = wetObstacleMask[n2] ? 0 : Math.max(0, hCenter - (wetDepthField[n2] + wetFloorRelief[n2]));
          const g3 = wetObstacleMask[n3] ? 0 : Math.max(0, hCenter - (wetDepthField[n3] + wetFloorRelief[n3]));
          const g4 = wetObstacleMask[n4] ? 0 : Math.max(0, hCenter - (wetDepthField[n4] + wetFloorRelief[n4])) * 0.707;
          const g5 = wetObstacleMask[n5] ? 0 : Math.max(0, hCenter - (wetDepthField[n5] + wetFloorRelief[n5])) * 0.707;
          const g6 = wetObstacleMask[n6] ? 0 : Math.max(0, hCenter - (wetDepthField[n6] + wetFloorRelief[n6])) * 0.707;
          const g7 = wetObstacleMask[n7] ? 0 : Math.max(0, hCenter - (wetDepthField[n7] + wetFloorRelief[n7])) * 0.707;

          const gSum = g0 + g1 + g2 + g3 + g4 + g5 + g6 + g7;
          if (gSum <= 0.00025) continue;

          // Acúmulo acima de 0.80 gera pressão hidrostática que empurra água continuamente para fora
          const pressureBoost = 1.0 + Math.max(0, d - 0.80) * 1.45;
          const maxOut = Math.min(excess * 0.82, gSum * spreadRate * pressureBoost);
          if (maxOut <= 0.00015) continue;
          const invSum = maxOut / gSum;

          wetDepthScratch[idx] -= maxOut;
          if (g0 > 0) wetDepthScratch[n0] += g0 * invSum;
          if (g1 > 0) wetDepthScratch[n1] += g1 * invSum;
          if (g2 > 0) wetDepthScratch[n2] += g2 * invSum;
          if (g3 > 0) wetDepthScratch[n3] += g3 * invSum;
          if (g4 > 0) wetDepthScratch[n4] += g4 * invSum;
          if (g5 > 0) wetDepthScratch[n5] += g5 * invSum;
          if (g6 > 0) wetDepthScratch[n6] += g6 * invSum;
          if (g7 > 0) wetDepthScratch[n7] += g7 * invSum;
          movedAny = true;
        }
      }

      if (movedAny) {
        for (let i = 0; i < wetDepthField.length; i++) {
          const v = wetDepthScratch[i];
          wetDepthField[i] = v < 0 ? 0 : v > WET_HEAD_SOFT_MAX ? WET_HEAD_SOFT_MAX : v;
        }
        wetFieldDirty = true;
        movedAnyOverall = true;
      } else {
        break;
      }
    }
    return movedAnyOverall;
  };

  const applyFloorBeforeSurfaceMaterial = () => {
    wetFloorShaderUniforms.uIsCeramicSubstrate.value = currentSubstrate === 'ceramic' ? 1.0 : 0.0;
    wetFloorShaderUniforms.uPrimerProgress.value = ceramicPrimerProgress01;
    wetFloorShaderUniforms.uWetMaskMap.value = wetMaskTex;
    wetFloorShaderUniforms.uSanderScratchMap.value = sanderScratchTex;
    wetFloorShaderUniforms.uSanderDustMap.value = sanderDustTexture;
    for (const envKey in environments) {
      const envId = envKey as EnvironmentId;
      const mat = environments[envId].floorBeforeMesh.material as THREE.MeshPhysicalMaterial;
      const prevMap = mat.map;
      const prevRoughnessMap = mat.roughnessMap;
      const prevBumpMap = mat.bumpMap;
      const prevNormalMap = mat.normalMap;
      let shaderHookRebound = false;
      if (mat.customProgramCacheKey !== floorBeforeProgramCacheKey) {
        mat.customProgramCacheKey = floorBeforeProgramCacheKey;
        shaderHookRebound = true;
      }
      if (mat.onBeforeCompile !== floorBeforeOnBeforeCompile) {
        mat.onBeforeCompile = floorBeforeOnBeforeCompile;
        shaderHookRebound = true;
      }
      const isDonaMartaLivingCeramic =
        envId === 'living_room' &&
        activeLivingRoomPreset === 'dona_marta' &&
        currentSubstrate === 'ceramic';
      if (currentSubstrate === 'ceramic') {
        mat.map = isDonaMartaLivingCeramic
          ? donaMartaCeramic30x30.colorTex
          : substrateTextures.ceramic;
        mat.roughnessMap = isDonaMartaLivingCeramic
          ? donaMartaCeramic30x30.roughTex
          : ceramicRoughnessTex;
        mat.bumpMap = isDonaMartaLivingCeramic
          ? donaMartaCeramic30x30.bumpTex
          : ceramicBumpTex;
        mat.bumpScale = isDonaMartaLivingCeramic ? 0.022 : 0.018;
        mat.normalMap = isDonaMartaLivingCeramic ? null : ceramicNormalTex;
        if (!isDonaMartaLivingCeramic) {
          mat.normalScale.set(0.55, 0.55);
        }
        if (ceramicPrimerProgress01 > 0.01) {
          // Primer selador: levemente acetinado/úmido (roughness ~0.22 no shader + verniz selador suave)
          mat.roughness = THREE.MathUtils.lerp(1.0, 0.72, ceramicPrimerProgress01);
          mat.clearcoat = THREE.MathUtils.lerp(0.08, 0.52, ceramicPrimerProgress01);
          mat.clearcoatRoughness = THREE.MathUtils.lerp(0.36, 0.22, ceramicPrimerProgress01);
        } else {
          // Cerâmica antiga com contraste PBR real via roughnessMap (cerâmica acetinada ~0.45–0.55 vs rejunte/poeira/trincas ~0.95)
          mat.roughness = 1.0;
          mat.clearcoat = 0.08;
          mat.clearcoatRoughness = 0.36;
        }
        mat.metalness = 0.01;
      } else if (currentSubstrate === 'burnt_cement') {
        mat.roughnessMap = null;
        mat.bumpMap = null;
        mat.normalMap = null;
        if (ceramicPrimerProgress01 > 0.01) {
          mat.roughness = THREE.MathUtils.lerp(0.26, 0.22, ceramicPrimerProgress01);
          mat.clearcoat = THREE.MathUtils.lerp(0.52, 0.56, ceramicPrimerProgress01);
          mat.clearcoatRoughness = THREE.MathUtils.lerp(0.18, 0.22, ceramicPrimerProgress01);
        } else {
          mat.roughness = 0.26;
          mat.clearcoat = 0.52;
          mat.clearcoatRoughness = 0.18;
        }
        mat.metalness = 0.02;
      } else if (currentSubstrate === 'old_wood') {
        mat.roughnessMap = null;
        mat.bumpMap = null;
        mat.normalMap = null;
        if (ceramicPrimerProgress01 > 0.01) {
          mat.roughness = THREE.MathUtils.lerp(0.36, 0.22, ceramicPrimerProgress01);
          mat.clearcoat = THREE.MathUtils.lerp(0.40, 0.52, ceramicPrimerProgress01);
          mat.clearcoatRoughness = 0.22;
        } else {
          mat.roughness = 0.36;
          mat.clearcoat = 0.40;
          mat.clearcoatRoughness = 0.22;
        }
        mat.metalness = 0.01;
      } else {
        mat.roughnessMap = null;
        mat.bumpMap = null;
        mat.normalMap = null;
        if (ceramicPrimerProgress01 > 0.01) {
          mat.roughness = THREE.MathUtils.lerp(0.86, 0.22, ceramicPrimerProgress01);
          mat.clearcoat = THREE.MathUtils.lerp(0.01, 0.52, ceramicPrimerProgress01);
          mat.clearcoatRoughness = THREE.MathUtils.lerp(0.88, 0.22, ceramicPrimerProgress01);
        } else {
          mat.roughness = 0.90;
          mat.clearcoat = 0.01;
          mat.clearcoatRoughness = 0.88;
        }
        mat.metalness = 0.0;
      }
      const compiledShader = mat.userData.floorWetShader as
        | { uniforms?: Record<string, THREE.IUniform> }
        | undefined;
      if (compiledShader?.uniforms) {
        compiledShader.uniforms.uWetMaskMap = wetFloorShaderUniforms.uWetMaskMap;
        compiledShader.uniforms.uSanderScratchMap = wetFloorShaderUniforms.uSanderScratchMap;
        compiledShader.uniforms.uSanderDustMap = wetFloorShaderUniforms.uSanderDustMap;
        compiledShader.uniforms.uPrimerProgress = wetFloorShaderUniforms.uPrimerProgress;
        compiledShader.uniforms.uIsCeramicSubstrate = wetFloorShaderUniforms.uIsCeramicSubstrate;
      }
      const mapsChanged =
        prevMap !== mat.map ||
        prevRoughnessMap !== mat.roughnessMap ||
        prevBumpMap !== mat.bumpMap ||
        prevNormalMap !== mat.normalMap;
      if (shaderHookRebound || mapsChanged) {
        mat.needsUpdate = true;
      }
    }
    if (currentSubstrate !== 'ceramic') {
      setCeramicGroutPuttyVisual(0);
      setCeramicTelegraphEffect(0);
    } else if (ceramicGroutPuttyMesh && ceramicGroutPuttyMesh.visible) {
      const activeEnv = environments[activeEnvId];
      const floorPlaneParams = (activeEnv.floorBeforeMesh.geometry as THREE.PlaneGeometry)?.parameters;
      const floorW = activeEnv.areaM2 === 1 ? 1.0 : (floorPlaneParams?.width ?? activeEnv.widthM);
      const floorD = activeEnv.areaM2 === 1 ? 1.0 : (floorPlaneParams?.height ?? activeEnv.depthM);
      const activeMatBefore = activeEnv.floorBeforeMesh.material as THREE.MeshPhysicalMaterial;
      if (activeMatBefore.map && ceramicGroutPuttyTex) {
        const wrapChanged =
          ceramicGroutPuttyTex.wrapS !== activeMatBefore.map.wrapS ||
          ceramicGroutPuttyTex.wrapT !== activeMatBefore.map.wrapT;
        ceramicGroutPuttyTex.repeat.copy(activeMatBefore.map.repeat);
        ceramicGroutPuttyTex.offset.copy(activeMatBefore.map.offset);
        ceramicGroutPuttyTex.center.copy(activeMatBefore.map.center);
        ceramicGroutPuttyTex.rotation = activeMatBefore.map.rotation;
        ceramicGroutPuttyTex.wrapS = activeMatBefore.map.wrapS;
        ceramicGroutPuttyTex.wrapT = activeMatBefore.map.wrapT;
        if (wrapChanged) {
          ceramicGroutPuttyTex.needsUpdate = true;
        }
      }
      ceramicGroutPuttyMesh.scale.set(floorW, floorD, 1);
      ceramicGroutPuttyMesh.rotation.copy(activeEnv.floorBeforeMesh.rotation);
      ceramicGroutPuttyMesh.position.set(
        activeEnv.floorBeforeMesh.position.x,
        activeEnv.floorBeforeMesh.position.y + 0.0025,
        activeEnv.floorBeforeMesh.position.z
      );
    }
  };

  let ceramicGroutPuttyTex: THREE.CanvasTexture | null = null;
  let ceramicGroutPuttyMat: THREE.MeshStandardMaterial | null = null;
  let ceramicGroutPuttyMesh: THREE.Mesh | null = null;
  let ceramicTelegraphBumpTex: THREE.CanvasTexture | null = null;

  const ensureCeramicGroutPuttyOverlay = (): void => {
    if (!ceramicGroutPuttyTex) {
      ceramicGroutPuttyTex = generateCeramicGroutPuttyTexture(1, 0.15);
      ceramicGroutPuttyTex.anisotropy = 16;
      ceramicGroutPuttyTex.wrapS = THREE.RepeatWrapping;
      ceramicGroutPuttyTex.wrapT = THREE.RepeatWrapping;
      ceramicGroutPuttyTex.needsUpdate = true;
    }
    if (!ceramicGroutPuttyMat) {
      ceramicGroutPuttyMat = new THREE.MeshStandardMaterial({
        color: 0x9aa2aa,
        map: ceramicGroutPuttyTex,
        transparent: true,
        opacity: 0,
        roughness: 0.92,
        metalness: 0.0,
        depthTest: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
    }
    const activeEnv = environments[activeEnvId];
    const targetParent = activeEnv?.floorBeforeMesh?.parent ?? rootGroup;
    if (!ceramicGroutPuttyMesh) {
      ceramicGroutPuttyMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        ceramicGroutPuttyMat
      );
      ceramicGroutPuttyMesh.name = 'CeramicGroutPuttyOverlay';
      ceramicGroutPuttyMesh.rotation.x = -Math.PI / 2;
      ceramicGroutPuttyMesh.position.set(
        activeEnv?.floorBeforeMesh?.position.x ?? 0,
        (activeEnv?.floorBeforeMesh?.position.y ?? 0) + 0.0025,
        activeEnv?.floorBeforeMesh?.position.z ?? 0
      );
      ceramicGroutPuttyMesh.receiveShadow = true;
      ceramicGroutPuttyMesh.renderOrder = 6;
      ceramicGroutPuttyMesh.visible = false;
      targetParent.add(ceramicGroutPuttyMesh);
    } else if (ceramicGroutPuttyMesh.parent !== targetParent) {
      targetParent.add(ceramicGroutPuttyMesh);
    }
  };

  const setCeramicGroutPuttyVisual = (progress01: number, excessFilm01: number = 0): void => {
    const p01 = THREE.MathUtils.clamp(progress01, 0, 1);
    void excessFilm01;
    if (p01 <= 0) {
      if (ceramicGroutPuttyMesh) {
        ceramicGroutPuttyMesh.visible = false;
      }
      return;
    }
    ensureCeramicGroutPuttyOverlay();
    const activeEnv = environments[activeEnvId];
    const floorBefore = activeEnv.floorBeforeMesh;
    const targetParent = floorBefore.parent ?? rootGroup;
    if (ceramicGroutPuttyMesh && ceramicGroutPuttyMesh.parent !== targetParent) {
      targetParent.add(ceramicGroutPuttyMesh);
    }
    const floorPlaneParams = (floorBefore.geometry as THREE.PlaneGeometry)?.parameters;
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : (floorPlaneParams?.width ?? activeEnv.widthM);
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : (floorPlaneParams?.height ?? activeEnv.depthM);
    const activeMatBefore = (
      Array.isArray(floorBefore.material) ? floorBefore.material[0] : floorBefore.material
    ) as THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial | undefined;
    const beforeMap =
      activeMatBefore?.map ??
      activeMatBefore?.bumpMap ??
      activeMatBefore?.roughnessMap ??
      null;
    if (beforeMap && ceramicGroutPuttyTex) {
      const wrapChanged =
        ceramicGroutPuttyTex.wrapS !== beforeMap.wrapS ||
        ceramicGroutPuttyTex.wrapT !== beforeMap.wrapT;
      ceramicGroutPuttyTex.repeat.copy(beforeMap.repeat);
      ceramicGroutPuttyTex.offset.copy(beforeMap.offset);
      ceramicGroutPuttyTex.center.copy(beforeMap.center);
      ceramicGroutPuttyTex.rotation = beforeMap.rotation;
      ceramicGroutPuttyTex.wrapS = beforeMap.wrapS;
      ceramicGroutPuttyTex.wrapT = beforeMap.wrapT;
      ceramicGroutPuttyTex.updateMatrix();
      if (wrapChanged) {
        ceramicGroutPuttyTex.needsUpdate = true;
      }
    } else if (ceramicGroutPuttyTex) {
      const tileCols = Math.max(1, (floorW * floorBefore.scale.x) / 0.45);
      const tileRows = Math.max(1, (floorD * floorBefore.scale.y) / 0.45);
      ceramicGroutPuttyTex.repeat.set(tileCols, tileRows);
      ceramicGroutPuttyTex.offset.set(0, 0);
      ceramicGroutPuttyTex.updateMatrix();
    }
    if (ceramicGroutPuttyMat) {
      ceramicGroutPuttyMat.color.setHex(0x9aa2aa);
      ceramicGroutPuttyMat.transparent = true;
      ceramicGroutPuttyMat.depthTest = true;
      ceramicGroutPuttyMat.depthWrite = false;
      ceramicGroutPuttyMat.polygonOffset = true;
      ceramicGroutPuttyMat.polygonOffsetFactor = -3;
      ceramicGroutPuttyMat.polygonOffsetUnits = -3;
      ceramicGroutPuttyMat.opacity =
        p01 >= 0.99 ? 0.96 : Math.min(0.96, 0.25 + p01 * 0.71);
    }
    if (ceramicGroutPuttyMesh) {
      ceramicGroutPuttyMesh.renderOrder = 6;
      ceramicGroutPuttyMesh.scale.set(
        floorW * floorBefore.scale.x,
        floorD * floorBefore.scale.y,
        1
      );
      ceramicGroutPuttyMesh.rotation.copy(floorBefore.rotation);
      ceramicGroutPuttyMesh.position.set(
        floorBefore.position.x,
        floorBefore.position.y + 0.0025,
        floorBefore.position.z
      );
      ceramicGroutPuttyMesh.visible = true;
    }
  };

  const setCeramicTelegraphEffect = (intensity01: number): void => {
    const v01 = THREE.MathUtils.clamp(intensity01, 0, 1);
    if (v01 <= 0.01) {
      for (const envKey in environments) {
        const matAfter = environments[envKey as EnvironmentId].floorAfterMesh
          .material as THREE.MeshPhysicalMaterial;
        if (ceramicTelegraphBumpTex && matAfter.bumpMap === ceramicTelegraphBumpTex) {
          matAfter.bumpMap = null;
          matAfter.bumpScale = 0;
          matAfter.needsUpdate = true;
        } else {
          matAfter.bumpScale = 0;
        }
      }
      return;
    }
    if (!ceramicTelegraphBumpTex) {
      ceramicTelegraphBumpTex = generateCeramicTelegraphBumpTexture();
      ceramicTelegraphBumpTex.anisotropy = 16;
    }
    const activeMatBefore = environments[activeEnvId].floorBeforeMesh
      .material as THREE.MeshPhysicalMaterial;
    if (activeMatBefore.map) {
      ceramicTelegraphBumpTex.repeat.copy(activeMatBefore.map.repeat);
    }
    const targetBumpScale = 0.0028 * v01;
    for (const envKey in environments) {
      const matAfter = environments[envKey as EnvironmentId].floorAfterMesh
        .material as THREE.MeshPhysicalMaterial;
      const bumpChanged = matAfter.bumpMap !== ceramicTelegraphBumpTex;
      if (bumpChanged) {
        matAfter.bumpMap = ceramicTelegraphBumpTex;
        matAfter.needsUpdate = true;
      }
      matAfter.bumpScale = targetBumpScale;
    }
  };

  const setCeramicSandingProgress = (progress01: number) => {
    ceramicSandingProgress01 = THREE.MathUtils.clamp(progress01, 0, 1);
    if (ceramicSandingProgress01 <= 0.0001) {
      clearSanderScratchMask();
      clearSanderDustMask();
    }
    applyFloorBeforeSurfaceMaterial();
  };

  // #region Zero-GC Spatial Amber Epoxy Primer Coverage System
  const PRIMER_GRID_W = 24;
  const PRIMER_GRID_H = 24;
  const PRIMER_GRID_TOTAL = PRIMER_GRID_W * PRIMER_GRID_H;
  const primerCoverageGrid = new Uint8Array(PRIMER_GRID_TOTAL);
  let primerCoveredCellCount = 0;
  let primerCachedEnvId: EnvironmentId | null = null;
  let primerCachedPreset: 'default' | 'dona_marta' | null = null;
  let primerCachedRoomW = 1.0;
  let primerCachedRoomD = 1.0;
  let primerCachedFloorY = Number.NaN;
  const primerPaintResult = { newlyCovered: 0, pct: 0 };

  const PRIMER_CANVAS_SIZE = 512;
  const primerSealCanvas = document.createElement('canvas');
  primerSealCanvas.width = PRIMER_CANVAS_SIZE;
  primerSealCanvas.height = PRIMER_CANVAS_SIZE;
  const primerSealCtx = primerSealCanvas.getContext('2d')!;

  // Carimbos radiais âmbar pré-renderizados UMA ÚNICA VEZ (Zero-GC durante pintura)
  // 1) Filme espalhado pelo rolo: âmbar claro translúcido
  const PRIMER_STAMP_SIZE = 128;
  const primerBrushStampCanvas = document.createElement('canvas');
  primerBrushStampCanvas.width = PRIMER_STAMP_SIZE;
  primerBrushStampCanvas.height = PRIMER_STAMP_SIZE;
  const primerBrushStampCtx = primerBrushStampCanvas.getContext('2d')!;
  const primerStampHalf = PRIMER_STAMP_SIZE * 0.5;
  const primerStampGrad = primerBrushStampCtx.createRadialGradient(
    primerStampHalf,
    primerStampHalf,
    primerStampHalf * 0.15,
    primerStampHalf,
    primerStampHalf,
    primerStampHalf
  );
  primerStampGrad.addColorStop(0.0, 'rgba(214, 132, 24, 0.72)');
  primerStampGrad.addColorStop(0.62, 'rgba(224, 148, 38, 0.48)');
  primerStampGrad.addColorStop(1.0, 'rgba(224, 148, 38, 0.0)');
  primerBrushStampCtx.fillStyle = primerStampGrad;
  primerBrushStampCtx.fillRect(0, 0, PRIMER_STAMP_SIZE, PRIMER_STAMP_SIZE);

  // 2) Poça concentrada do despejo: âmbar forte/denso
  const primerPourStampCanvas = document.createElement('canvas');
  primerPourStampCanvas.width = PRIMER_STAMP_SIZE;
  primerPourStampCanvas.height = PRIMER_STAMP_SIZE;
  const primerPourStampCtx = primerPourStampCanvas.getContext('2d')!;
  const primerPourGrad = primerPourStampCtx.createRadialGradient(
    primerStampHalf,
    primerStampHalf,
    primerStampHalf * 0.12,
    primerStampHalf,
    primerStampHalf,
    primerStampHalf
  );
  primerPourGrad.addColorStop(0.0, 'rgba(186, 94, 8, 0.78)');
  primerPourGrad.addColorStop(0.58, 'rgba(210, 120, 18, 0.45)');
  primerPourGrad.addColorStop(1.0, 'rgba(210, 120, 18, 0.0)');
  primerPourStampCtx.fillStyle = primerPourGrad;
  primerPourStampCtx.fillRect(0, 0, PRIMER_STAMP_SIZE, PRIMER_STAMP_SIZE);

  // 3) Máscara suave pré-alocada para clarear/estirar a poça concentrada sem escurecer por cima
  const primerEraseStampCanvas = document.createElement('canvas');
  primerEraseStampCanvas.width = PRIMER_STAMP_SIZE;
  primerEraseStampCanvas.height = PRIMER_STAMP_SIZE;
  const primerEraseStampCtx = primerEraseStampCanvas.getContext('2d')!;
  const primerEraseGrad = primerEraseStampCtx.createRadialGradient(
    primerStampHalf,
    primerStampHalf,
    primerStampHalf * 0.15,
    primerStampHalf,
    primerStampHalf,
    primerStampHalf
  );
  primerEraseGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0.92)');
  primerEraseGrad.addColorStop(0.62, 'rgba(0, 0, 0, 0.72)');
  primerEraseGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  primerEraseStampCtx.fillStyle = primerEraseGrad;
  primerEraseStampCtx.fillRect(0, 0, PRIMER_STAMP_SIZE, PRIMER_STAMP_SIZE);

  const primerSealTexture = new THREE.CanvasTexture(primerSealCanvas);
  primerSealTexture.colorSpace = THREE.SRGBColorSpace;
  primerSealTexture.wrapS = THREE.ClampToEdgeWrapping;
  primerSealTexture.wrapT = THREE.ClampToEdgeWrapping;
  primerSealTexture.minFilter = THREE.LinearFilter;
  primerSealTexture.magFilter = THREE.LinearFilter;
  primerSealTexture.generateMipmaps = false;

  const primerSealGeo = new THREE.PlaneGeometry(1, 1);
  primerSealGeo.rotateX(-Math.PI * 0.5);
  const primerSealMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: primerSealTexture,
    transparent: true,
    opacity: 0.96,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const primerRollerSealFloorMesh = new THREE.Mesh(primerSealGeo, primerSealMat);
  primerRollerSealFloorMesh.name = 'primer_roller_seal_floor_mesh';
  primerRollerSealFloorMesh.visible = false;
  primerRollerSealFloorMesh.castShadow = false;
  primerRollerSealFloorMesh.receiveShadow = true;
  primerRollerSealFloorMesh.renderOrder = 1;
  primerRollerSealFloorMesh.raycast = unifiedTapeNoopRaycast;
  rootGroup.add(primerRollerSealFloorMesh);

  const fillPrimerCanvasUniformAmber = () => {
    primerSealCtx.globalCompositeOperation = 'source-over';
    primerSealCtx.globalAlpha = 1.0;
    primerSealCtx.clearRect(0, 0, PRIMER_CANVAS_SIZE, PRIMER_CANVAS_SIZE);
    primerSealCtx.fillStyle = 'rgba(214, 132, 24, 0.60)';
    primerSealCtx.fillRect(0, 0, PRIMER_CANVAS_SIZE, PRIMER_CANVAS_SIZE);
  };

  const syncPrimerFloorBoundsIfNeeded = () => {
    const activeEnv = environments[activeEnvId];
    const floorY = activeEnv.floorBeforeMesh.position.y;
    const isDonaMarta = activeEnvId === 'living_room' && activeLivingRoomPreset === 'dona_marta';
    const roomW = isDonaMarta ? DONA_MARTA_W : (activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM);
    const roomD = isDonaMarta ? DONA_MARTA_D : (activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM);
    if (
      primerCachedEnvId !== activeEnvId ||
      primerCachedPreset !== activeLivingRoomPreset ||
      Math.abs(roomW - primerCachedRoomW) > 1e-4 ||
      Math.abs(roomD - primerCachedRoomD) > 1e-4 ||
      Math.abs(floorY - primerCachedFloorY) > 1e-4
    ) {
      primerCachedEnvId = activeEnvId;
      primerCachedPreset = activeLivingRoomPreset;
      primerCachedRoomW = roomW;
      primerCachedRoomD = roomD;
      primerCachedFloorY = floorY;
      primerRollerSealFloorMesh.scale.set(roomW, 1, roomD);
      primerRollerSealFloorMesh.position.set(
        0,
        floorY + 0.0012,
        0
      );
    }
  };

  const isPrimerCoveredAtWorld = (
    wx: number,
    wz: number,
    sampleRadius = 0.35
  ): boolean => {
    syncPrimerFloorBoundsIfNeeded();
    const roomW = primerCachedRoomW;
    const roomD = primerCachedRoomD;
    const halfW = roomW * 0.5;
    const halfD = roomD * 0.5;
    const r = Math.max(0.05, sampleRadius);
    if (
      wx < -halfW - r ||
      wx > halfW + r ||
      wz < -halfD - r ||
      wz > halfD + r
    ) {
      return false;
    }
    const cellW = roomW / PRIMER_GRID_W;
    const cellD = roomD / PRIMER_GRID_H;
    const rSq = r * r;
    const minGx = Math.max(0, Math.floor(((wx - r + halfW) / roomW) * PRIMER_GRID_W));
    const maxGx = Math.min(PRIMER_GRID_W - 1, Math.floor(((wx + r + halfW) / roomW) * PRIMER_GRID_W));
    const minGz = Math.max(0, Math.floor(((wz - r + halfD) / roomD) * PRIMER_GRID_H));
    const maxGz = Math.min(PRIMER_GRID_H - 1, Math.floor(((wz + r + halfD) / roomD) * PRIMER_GRID_H));

    let totalInRadius = 0;
    let coveredInRadius = 0;
    for (let gz = minGz; gz <= maxGz; gz++) {
      const cellCenterZ = -halfD + (gz + 0.5) * cellD;
      const dz = cellCenterZ - wz;
      const dzSq = dz * dz;
      const rowOffset = gz * PRIMER_GRID_W;
      for (let gx = minGx; gx <= maxGx; gx++) {
        const cellCenterX = -halfW + (gx + 0.5) * cellW;
        const dx = cellCenterX - wx;
        if (dx * dx + dzSq <= rSq) {
          totalInRadius++;
          if (primerCoverageGrid[rowOffset + gx] >= 1) {
            coveredInRadius++;
          }
        }
      }
    }
    if (totalInRadius === 0) {
      const gx = THREE.MathUtils.clamp(
        Math.floor(((wx + halfW) / roomW) * PRIMER_GRID_W),
        0,
        PRIMER_GRID_W - 1
      );
      const gz = THREE.MathUtils.clamp(
        Math.floor(((wz + halfD) / roomD) * PRIMER_GRID_H),
        0,
        PRIMER_GRID_H - 1
      );
      return primerCoverageGrid[gz * PRIMER_GRID_W + gx] >= 1;
    }
    return coveredInRadius / totalInRadius >= 0.8;
  };

  const paintPrimerAtWorld = (
    wx: number,
    wz: number,
    radius = 0.62,
    mode: 'pour' | 'roll' = 'roll'
  ): { newlyCovered: number; pct: number } => {
    syncPrimerFloorBoundsIfNeeded();
    const roomW = primerCachedRoomW;
    const roomD = primerCachedRoomD;
    const halfW = roomW * 0.5;
    const halfD = roomD * 0.5;
    const r = Math.max(0.08, radius);

    if (
      wx < -halfW - r ||
      wx > halfW + r ||
      wz < -halfD - r ||
      wz > halfD + r
    ) {
      primerPaintResult.newlyCovered = 0;
      primerPaintResult.pct = (primerCoveredCellCount / PRIMER_GRID_TOTAL) * 100;
      return primerPaintResult;
    }

    const cellW = roomW / PRIMER_GRID_W;
    const cellD = roomD / PRIMER_GRID_H;
    const rSq = r * r;
    const minGx = Math.max(0, Math.floor(((wx - r + halfW) / roomW) * PRIMER_GRID_W));
    const maxGx = Math.min(PRIMER_GRID_W - 1, Math.floor(((wx + r + halfW) / roomW) * PRIMER_GRID_W));
    const minGz = Math.max(0, Math.floor(((wz - r + halfD) / roomD) * PRIMER_GRID_H));
    const maxGz = Math.min(PRIMER_GRID_H - 1, Math.floor(((wz + r + halfD) / roomD) * PRIMER_GRID_H));

    let newlyCovered = 0;
    let newlyPoured = 0;
    let spreadFromPuddle = 0;
    let matchedAnyCell = false;

    if (mode === 'pour') {
      for (let gz = minGz; gz <= maxGz; gz++) {
        const cellCenterZ = -halfD + (gz + 0.5) * cellD;
        const dz = cellCenterZ - wz;
        const dzSq = dz * dz;
        const rowOffset = gz * PRIMER_GRID_W;
        for (let gx = minGx; gx <= maxGx; gx++) {
          const cellCenterX = -halfW + (gx + 0.5) * cellW;
          const dx = cellCenterX - wx;
          if (dx * dx + dzSq <= rSq) {
            matchedAnyCell = true;
            const idx = rowOffset + gx;
            const prev = primerCoverageGrid[idx];
            if (prev === 0) {
              primerCoverageGrid[idx] = 2;
              primerCoveredCellCount++;
              newlyCovered++;
              newlyPoured++;
            } else if (prev === 1) {
              primerCoverageGrid[idx] = 2;
              newlyPoured++;
            }
          }
        }
      }
      if (!matchedAnyCell) {
        const cGx = THREE.MathUtils.clamp(
          Math.floor(((wx + halfW) / roomW) * PRIMER_GRID_W),
          0,
          PRIMER_GRID_W - 1
        );
        const cGz = THREE.MathUtils.clamp(
          Math.floor(((wz + halfD) / roomD) * PRIMER_GRID_H),
          0,
          PRIMER_GRID_H - 1
        );
        const idx = cGz * PRIMER_GRID_W + cGx;
        const prev = primerCoverageGrid[idx];
        if (prev === 0) {
          primerCoverageGrid[idx] = 2;
          primerCoveredCellCount++;
          newlyCovered++;
          newlyPoured++;
        } else if (prev === 1) {
          primerCoverageGrid[idx] = 2;
          newlyPoured++;
        }
      }
    } else {
      for (let gz = minGz; gz <= maxGz; gz++) {
        const cellCenterZ = -halfD + (gz + 0.5) * cellD;
        const dz = cellCenterZ - wz;
        const dzSq = dz * dz;
        const rowOffset = gz * PRIMER_GRID_W;
        for (let gx = minGx; gx <= maxGx; gx++) {
          const cellCenterX = -halfW + (gx + 0.5) * cellW;
          const dx = cellCenterX - wx;
          if (dx * dx + dzSq <= rSq) {
            matchedAnyCell = true;
            const idx = rowOffset + gx;
            const prev = primerCoverageGrid[idx];
            if (prev === 0) {
              primerCoverageGrid[idx] = 1;
              primerCoveredCellCount++;
              newlyCovered++;
            } else if (prev === 2) {
              primerCoverageGrid[idx] = 1;
              spreadFromPuddle++;
            }
          }
        }
      }
      if (!matchedAnyCell) {
        const cGx = THREE.MathUtils.clamp(
          Math.floor(((wx + halfW) / roomW) * PRIMER_GRID_W),
          0,
          PRIMER_GRID_W - 1
        );
        const cGz = THREE.MathUtils.clamp(
          Math.floor(((wz + halfD) / roomD) * PRIMER_GRID_H),
          0,
          PRIMER_GRID_H - 1
        );
        const idx = cGz * PRIMER_GRID_W + cGx;
        const prev = primerCoverageGrid[idx];
        if (prev === 0) {
          primerCoverageGrid[idx] = 1;
          primerCoveredCellCount++;
          newlyCovered++;
        } else if (prev === 2) {
          primerCoverageGrid[idx] = 1;
          spreadFromPuddle++;
        }
      }
    }

    let pct = (primerCoveredCellCount / PRIMER_GRID_TOTAL) * 100;
    const shouldRedraw =
      mode === 'pour' ? newlyPoured > 0 : newlyCovered > 0 || spreadFromPuddle > 0;

    if (shouldRedraw) {
      primerRollerSealFloorMesh.position.y =
        (getFloorHeightAt ? getFloorHeightAt(wx, wz) : 0) + 0.0012;
      primerRollerSealFloorMesh.visible = true;
      if (mode === 'roll' && pct >= 93.0) {
        primerCoverageGrid.fill(1);
        primerCoveredCellCount = PRIMER_GRID_TOTAL;
        pct = 100;
        fillPrimerCanvasUniformAmber();
      } else {
        const cx = ((wx + halfW) / roomW) * PRIMER_CANVAS_SIZE;
        const cy = ((wz + halfD) / roomD) * PRIMER_CANVAS_SIZE;
        const rx = (r / roomW) * PRIMER_CANVAS_SIZE;
        const ry = (r / roomD) * PRIMER_CANVAS_SIZE;
        if (mode === 'pour') {
          primerSealCtx.globalCompositeOperation = 'source-over';
          primerSealCtx.globalAlpha = 1.0;
          primerSealCtx.drawImage(primerPourStampCanvas, cx - rx, cy - ry, rx * 2, ry * 2);
        } else {
          if (spreadFromPuddle > 0) {
            // Suaviza poça concentrada (2->1) sem apagar a camada demarcada do piso
            primerSealCtx.globalCompositeOperation = 'destination-out';
            primerSealCtx.globalAlpha = 0.35;
            primerSealCtx.drawImage(primerEraseStampCanvas, cx - rx, cy - ry, rx * 2, ry * 2);
          }
          primerSealCtx.globalCompositeOperation = 'source-over';
          primerSealCtx.globalAlpha = 1.0;
          primerSealCtx.drawImage(primerBrushStampCanvas, cx - rx, cy - ry, rx * 2, ry * 2);
        }
      }
      primerSealTexture.needsUpdate = true;
      ceramicPrimerProgress01 = pct / 100;
      wetFloorShaderUniforms.uPrimerProgress.value = ceramicPrimerProgress01;
    } else if (primerCoveredCellCount > 0 || pct > 0) {
      primerRollerSealFloorMesh.position.y =
        (getFloorHeightAt ? getFloorHeightAt(wx, wz) : 0) + 0.0012;
      primerRollerSealFloorMesh.visible = true;
      primerSealTexture.needsUpdate = true;
    }

    primerPaintResult.newlyCovered = newlyCovered;
    primerPaintResult.pct = pct;
    return primerPaintResult;
  };
  // #endregion

  const setPrimerProgress = (progress01: number) => {
    syncPrimerFloorBoundsIfNeeded();
    const isPctScale = progress01 > 1.005;
    const normalized01 = isPctScale
      ? THREE.MathUtils.clamp(progress01 / 100, 0, 1)
      : THREE.MathUtils.clamp(progress01, 0, 1);

    if (progress01 > 0.01) {
      primerRollerSealFloorMesh.visible = true;
      primerRollerSealFloorMesh.position.y =
        (getFloorHeightAt ? getFloorHeightAt(0, 0) : 0) + 0.0012;
      primerSealTexture.needsUpdate = true;
    }

    if (progress01 <= 0.01) {
      primerCoverageGrid.fill(0);
      primerCoveredCellCount = 0;
      primerSealCtx.clearRect(0, 0, PRIMER_CANVAS_SIZE, PRIMER_CANVAS_SIZE);
      primerSealTexture.needsUpdate = true;
      primerRollerSealFloorMesh.visible = false;
      ceramicPrimerProgress01 = 0;
    } else if (progress01 >= 99.5 || normalized01 >= 0.995) {
      primerCoverageGrid.fill(1);
      primerCoveredCellCount = PRIMER_GRID_TOTAL;
      fillPrimerCanvasUniformAmber();
      primerSealTexture.needsUpdate = true;
      primerRollerSealFloorMesh.position.y = primerCachedFloorY + 0.0012;
      primerRollerSealFloorMesh.visible = true;
      ceramicPrimerProgress01 = 1;
    } else {
      ceramicPrimerProgress01 = normalized01;
      if (primerCoveredCellCount > 0) {
        primerRollerSealFloorMesh.position.y = primerCachedFloorY + 0.0012;
        primerRollerSealFloorMesh.visible = true;
      }
    }

    wetFloorShaderUniforms.uPrimerProgress.value = ceramicPrimerProgress01;
    applyFloorBeforeSurfaceMaterial();
  };

  const clearDynamicWetMask = () => {
    prevWetPaintPt = null;
    wetDryFadeAccum = 0;
    wetRelaxTimer = 0;
    wetFieldDirty = false;
    wetDepthField.fill(0);
    wetSmoothField.fill(0);
    wetFloorShaderUniforms.uJetActive.value = 0;
    // Mantém wetCleanField intacto no canal B para que a cerâmica e rejuntes limpos continuem claros ao secar
    flushWetMaskToTexture();
  };

  const paintFloorCleanlinessAtWorld = (
    worldX: number,
    worldZ: number,
    radiusMeters = 0.62,
    amount = 0.24,
    blockingBoxes?: ReadonlyArray<THREE.Box3>,
    sourceWorldXZ?: { x: number; z: number }
  ) => {
    if (amount <= 0) return;
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.24 || Math.abs(worldZ) > floorD * 0.5 + 0.24) {
      return;
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0.004, 0.996);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0.004, 0.996);
    const cx = u * WET_MASK_RES;
    const cy = (1 - v) * WET_MASK_RES;
    const rx = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorW)) * WET_MASK_RES, 4, 68);
    const ry = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorD)) * WET_MASK_RES, 4, 68);
    const minX = Math.max(0, Math.floor(cx - rx - 1));
    const maxX = Math.min(WET_MASK_RES - 1, Math.ceil(cx + rx + 1));
    const minY = Math.max(0, Math.floor(cy - ry - 1));
    const maxY = Math.min(WET_MASK_RES - 1, Math.ceil(cy + ry + 1));
    const hasBlockers = Boolean(blockingBoxes && blockingBoxes.length > 0);
    const srcX = sourceWorldXZ ? sourceWorldXZ.x : worldX;
    const srcZ = sourceWorldXZ ? sourceWorldXZ.z : worldZ;

    let changed = false;
    for (let gy = minY; gy <= maxY; gy++) {
      const ny = (gy - cy) / ry;
      const row = gy * WET_MASK_RES;
      const cellZ = (gy / WET_MASK_RES - 0.5) * floorD;
      for (let gx = minX; gx <= maxX; gx++) {
        const nx = (gx - cx) / rx;
        const r2 = nx * nx + ny * ny;
        if (r2 >= 1.0) continue;
        if (hasBlockers) {
          const cellX = (gx / WET_MASK_RES - 0.5) * floorW;
          if (isSegmentBlocked2D(srcX, srcZ, cellX, cellZ, blockingBoxes)) {
            continue;
          }
        }
        const falloff = (1.0 - r2) * (1.0 - r2 * 0.45);
        const idx = row + gx;
        const nextVal = Math.min(1.0, wetCleanField[idx] + amount * falloff);
        if (nextVal > wetCleanField[idx] + 0.002) {
          wetCleanField[idx] = nextVal;
          changed = true;
        }
      }
    }
    if (changed) {
      flushWetMaskToTexture();
    }
  };

  const setCeramicCleanliness = (clean01: number) => {
    wetFloorShaderUniforms.uCeramicCleanliness.value = THREE.MathUtils.clamp(clean01, 0, 1);
  };

  // #region Prevent Classic Loft Cleanliness Reset from Hijacking into Dona Marta Colliders
  const resetFloorCleanliness = () => {
    const now = performance.now();
    lastResetMatchTimestamp = now;
    if (lastSetFloorDefectsTimestamp < 0 && now - lastSetFloorDefectsTimestamp > 50) {
      isCampaignContractSession = true;
    }
    wetCleanField.fill(0);
    wetFloorShaderUniforms.uCeramicCleanliness.value = 0;
    flushWetMaskToTexture();
    setCeramicGroutPuttyVisual(0);
    setCeramicTelegraphEffect(0);
    syncLivingRoomPresetForCurrentContext();
  };
  // #endregion

  const setFloorWetness = (wetness01: number) => {
    floorWetness01 = THREE.MathUtils.clamp(wetness01, 0, 1);
    syncWetFloorOverlayToActiveEnv();
    // O realismo da poça é renderizado diretamente pela CanvasTexture + shader PBR do piso (sem overlay estático global)
    wetFloorOverlayMesh.visible = false;
    wetFloorOverlayMat.opacity = 0;
    if (floorWetness01 <= 0.001) {
      clearDynamicWetMask();
    }
  };

  const paintFloorWetnessAtUV = (
    uv: { x: number; y: number },
    radiusMeters = 0.34,
    sprayYawRad = 0,
    intensity = 0.42,
    options?: {
      fanAspect?: number;
      blockingBoxes?: ReadonlyArray<THREE.Box3>;
      sourceWorldXZ?: { x: number; z: number };
      maxDeposit?: number;
    }
  ) => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    const u = THREE.MathUtils.clamp(uv.x, 0.004, 0.996);
    const v = THREE.MathUtils.clamp(uv.y, 0.004, 0.996);
    const cx = u * WET_MASK_RES;
    const cy = (1 - v) * WET_MASK_RES;

    const blockingBoxes = options?.blockingBoxes;
    const hasBlockers = Boolean(blockingBoxes && blockingBoxes.length > 0);
    if (hasBlockers) {
      syncWetObstacleMask(blockingBoxes, floorW, floorD);
    }
    const impactWorldX = (u - 0.5) * floorW;
    const impactWorldZ = (0.5 - v) * floorD;
    const srcWorldX = options?.sourceWorldXZ ? options.sourceWorldXZ.x : impactWorldX;
    const srcWorldZ = options?.sourceWorldXZ ? options.sourceWorldXZ.z : impactWorldZ;

    const rx = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorW)) * WET_MASK_RES, 2.5, 58);
    const ry = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorD)) * WET_MASK_RES, 2.5, 58);
    const baseR = (rx + ry) * 0.5;
    const aspectX = Math.max(0.4, rx / Math.max(1, baseR));
    const aspectY = Math.max(0.4, ry / Math.max(1, baseR));
    const cosY = Math.cos(-sprayYawRad);
    const sinY = Math.sin(-sprayYawRad);

    // Formato do leque no piso: concentrado = quase circular (fanAspect ~ 1.0), leque aberto = faixa larga perpendicular (fanAspect ~ 1.85)
    const fanAspect = THREE.MathUtils.clamp(options?.fanAspect ?? 1.25, 0.85, 2.25);
    const ellipseScaleX = fanAspect;
    const ellipseScaleY = THREE.MathUtils.clamp(1.0 / Math.sqrt(fanAspect), 0.56, 1.05);

    // Depósito físico cumulativo (0.0 -> 0.42 úmido -> 1.0 poça que transborda e se expande)
    const maxDep = THREE.MathUtils.clamp(options?.maxDeposit ?? 0.24, 0.08, 0.36);
    const depositAmount = THREE.MathUtils.clamp(intensity * 0.24, 0.006, maxDep);
    const boundPad = Math.ceil(Math.max(rx, ry) * Math.max(1.45, ellipseScaleX * 1.28)) + 2;

    const depositWetAt = (px: number, py: number, seed: number) => {
      const minX = Math.max(1, Math.floor(px - boundPad));
      const maxX = Math.min(WET_MASK_RES - 2, Math.ceil(px + boundPad));
      const minY = Math.max(1, Math.floor(py - boundPad));
      const maxY = Math.min(WET_MASK_RES - 2, Math.ceil(py + boundPad));

      for (let gy = minY; gy <= maxY; gy++) {
        const dy = (gy - py) / aspectY;
        const row = gy * WET_MASK_RES;
        const cellZ = (gy / WET_MASK_RES - 0.5) * floorD;
        for (let gx = minX; gx <= maxX; gx++) {
          const idx = row + gx;
          if (hasBlockers && wetObstacleMask[idx] === 1) continue;
          const dx = (gx - px) / aspectX;
          // Rotaciona no referencial do leque de alta pressão
          const lx = dx * cosY - dy * sinY;
          const ly = dx * sinY + dy * cosY;
          const ang = Math.atan2(ly, lx);
          const organicRMod =
            1.0 +
            0.14 * Math.sin(ang * 3.0 + seed * 1.3) +
            0.09 * Math.cos(ang * 5.0 - seed * 2.1);
          const ex = lx / (baseR * ellipseScaleX * organicRMod);
          const ey = ly / (baseR * ellipseScaleY * organicRMod);
          const r2 = ex * ex + ey * ey;
          if (r2 >= 1.0) continue;

          if (hasBlockers) {
            const cellX = (gx / WET_MASK_RES - 0.5) * floorW;
            // Bloqueia vazamento através de obstáculos sólidos/paredes tanto a partir do bico quanto a partir do centro do impacto
            if (
              isSegmentBlocked2D(srcWorldX, srcWorldZ, cellX, cellZ, blockingBoxes) ||
              isSegmentBlocked2D(impactWorldX, impactWorldZ, cellX, cellZ, blockingBoxes)
            ) {
              continue;
            }
          }

          const falloff = (1.0 - r2) * (1.0 - r2);
          const reliefBias = 1.0 - wetFloorRelief[idx] * 2.4;
          const added = depositAmount * falloff * THREE.MathUtils.clamp(reliefBias, 0.72, 1.32);
          // Permite carga hidráulica acima de 1.0 (até WET_HEAD_SOFT_MAX) para o excesso escorrer continuamente para fora
          wetDepthField[idx] = Math.min(WET_HEAD_SOFT_MAX, wetDepthField[idx] + added);
        }
      }
      wetFieldDirty = true;
    };

    if (prevWetPaintPt) {
      const dx = cx - prevWetPaintPt.x;
      const dy = cy - prevWetPaintPt.y;
      const dist = Math.hypot(dx, dy);
      const prevWorldX = (prevWetPaintPt.x / WET_MASK_RES - 0.5) * floorW;
      const prevWorldZ = (prevWetPaintPt.y / WET_MASK_RES - 0.5) * floorD;
      const trailBlocked =
        hasBlockers &&
        isSegmentBlocked2D(prevWorldX, prevWorldZ, impactWorldX, impactWorldZ, blockingBoxes);
      if (!trailBlocked && dist > 0.5 && dist <= baseR * 4.5) {
        const steps = Math.min(6, Math.max(1, Math.ceil(dist / Math.max(1.5, baseR * 0.45))));
        const subScale = 1 / steps;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          depositWetAt(
            prevWetPaintPt.x + dx * t,
            prevWetPaintPt.y + dy * t,
            u * 31 + v * 19 + s * subScale
          );
        }
      } else {
        depositWetAt(cx, cy, u * 31 + v * 19);
      }
    } else {
      depositWetAt(cx, cy, u * 31 + v * 19);
    }

    prevWetPaintPt = { x: cx, y: cy };
    // Lavar com o jato pressurizado da Vapo também clareia gradualmente o encardido superficial e rejuntes
    const cleanStep = THREE.MathUtils.clamp(intensity * 0.085, 0.006, 0.065);
    const cMinX = Math.max(0, Math.floor(cx - rx * ellipseScaleX));
    const cMaxX = Math.min(WET_MASK_RES - 1, Math.ceil(cx + rx * ellipseScaleX));
    const cMinY = Math.max(0, Math.floor(cy - ry * ellipseScaleX));
    const cMaxY = Math.min(WET_MASK_RES - 1, Math.ceil(cy + ry * ellipseScaleX));
    for (let gy = cMinY; gy <= cMaxY; gy++) {
      const dy = (gy - cy) / aspectY;
      const row = gy * WET_MASK_RES;
      const cellZ = (gy / WET_MASK_RES - 0.5) * floorD;
      for (let gx = cMinX; gx <= cMaxX; gx++) {
        const idx = row + gx;
        if (hasBlockers && wetObstacleMask[idx] === 1) continue;
        const dx = (gx - cx) / aspectX;
        const lx = dx * cosY - dy * sinY;
        const ly = dx * sinY + dy * cosY;
        const ex = lx / Math.max(1, baseR * ellipseScaleX * 1.05);
        const ey = ly / Math.max(1, baseR * ellipseScaleY * 1.05);
        const r2 = ex * ex + ey * ey;
        if (r2 >= 1.0) continue;
        if (hasBlockers) {
          const cellX = (gx / WET_MASK_RES - 0.5) * floorW;
          if (isSegmentBlocked2D(srcWorldX, srcWorldZ, cellX, cellZ, blockingBoxes)) {
            continue;
          }
        }
        wetCleanField[idx] = Math.min(1.0, wetCleanField[idx] + cleanStep * (1.0 - r2));
      }
    }
    wetRelaxTimer = 3.2;
    stepWetPuddleDiffusion(0.28, 4);
    flushWetMaskToTexture();
  };

  const dryFloorWetnessAtWorld = (
    worldX: number,
    worldZ: number,
    radiusMeters = 0.46,
    delta = 0.016,
    pushDirX = 0,
    pushDirZ = 0
  ) => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.24 || Math.abs(worldZ) > floorD * 0.5 + 0.24) {
      return;
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0, 1);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0, 1);
    const cx = u * WET_MASK_RES;
    const cy = (1 - v) * WET_MASK_RES;

    const rx = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorW)) * WET_MASK_RES, 4, 64);
    const ry = THREE.MathUtils.clamp((radiusMeters / Math.max(0.5, floorD)) * WET_MASK_RES, 4, 64);
    const minX = Math.max(1, Math.floor(cx - rx - 1));
    const maxX = Math.min(WET_MASK_RES - 2, Math.ceil(cx + rx + 1));
    const minY = Math.max(1, Math.floor(cy - ry - 1));
    const maxY = Math.min(WET_MASK_RES - 2, Math.ceil(cy + ry + 1));

    const pushLen = Math.hypot(pushDirX, pushDirZ);
    const stepPushX = pushLen > 0.1 ? Math.round((pushDirX / pushLen) * 1.4) : 0;
    const stepPushY = pushLen > 0.1 ? Math.round((pushDirZ / pushLen) * 1.4) : 0;
    let changed = false;

    for (let gy = minY; gy <= maxY; gy++) {
      const ny = (gy - cy) / ry;
      const row = gy * WET_MASK_RES;
      for (let gx = minX; gx <= maxX; gx++) {
        const nx = (gx - cx) / rx;
        const r2 = nx * nx + ny * ny;
        if (r2 >= 1.0) continue;
        const idx = row + gx;
        const d = wetDepthField[idx];
        if (d <= 0.001) continue;

        const w = 1.0 - r2;
        if ((stepPushX !== 0 || stepPushY !== 0) && d > WET_PUDDLE_THRESHOLD + 0.04) {
          const tx = THREE.MathUtils.clamp(gx + stepPushX, 1, WET_MASK_RES - 2);
          const ty = THREE.MathUtils.clamp(gy + stepPushY, 1, WET_MASK_RES - 2);
          const tIdx = ty * WET_MASK_RES + tx;
          const pushAmt = Math.min(d - WET_PUDDLE_THRESHOLD, delta * 0.45 * w);
          wetDepthField[tIdx] = Math.min(1.0, wetDepthField[tIdx] + pushAmt * 0.45);
        }

        // Reduz primeiro o volume da poça (>0.42 -> úmido) e em seguida seca o piso úmido até 0.0
        const drainRate = d > WET_PUDDLE_THRESHOLD ? 1.95 : 0.78;
        wetDepthField[idx] = Math.max(0, d - delta * drainRate * w);
        changed = true;
      }
    }

    if (changed) {
      wetRelaxTimer = Math.max(wetRelaxTimer, 0.55);
      wetFieldDirty = true;
      flushWetMaskToTexture();
    }
  };

  const vacuumWetFloorAt = (worldX: number, worldZ: number, radiusM = 0.75) => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.24 || Math.abs(worldZ) > floorD * 0.5 + 0.24) {
      return;
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0, 1);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0, 1);
    const cx = u * WET_MASK_RES;
    const cy = (1 - v) * WET_MASK_RES;

    const rx = THREE.MathUtils.clamp((radiusM / Math.max(0.5, floorW)) * WET_MASK_RES, 4, 80);
    const ry = THREE.MathUtils.clamp((radiusM / Math.max(0.5, floorD)) * WET_MASK_RES, 4, 80);
    const minX = Math.max(0, Math.floor(cx - rx - 1));
    const maxX = Math.min(WET_MASK_RES - 1, Math.ceil(cx + rx + 1));
    const minY = Math.max(0, Math.floor(cy - ry - 1));
    const maxY = Math.min(WET_MASK_RES - 1, Math.ceil(cy + ry + 1));

    let changed = false;
    for (let gy = minY; gy <= maxY; gy++) {
      const ny = (gy - cy) / ry;
      const row = gy * WET_MASK_RES;
      for (let gx = minX; gx <= maxX; gx++) {
        const nx = (gx - cx) / rx;
        if (nx * nx + ny * ny >= 1.0) continue;
        const idx = row + gx;
        if (wetDepthField[idx] > 0 || wetSmoothField[idx] > 0) {
          wetDepthField[idx] = 0;
          wetSmoothField[idx] = 0;
          changed = true;
        }
      }
    }

    if (changed) {
      wetFieldDirty = true;
      flushWetMaskToTexture();
    }
  };

  const clearAllWetFloor = () => {
    clearDynamicWetMask();
    floorWetness01 = 0;
  };

  const evaporateFloorWetness = (amount01: number) => {
    if (amount01 <= 0) return;
    wetDryFadeAccum += amount01;
    if (wetDryFadeAccum < 0.012) return;
    const fade = THREE.MathUtils.clamp(wetDryFadeAccum, 0.012, 0.55);
    wetDryFadeAccum = 0;
    let anyWet = false;
    for (let i = 0; i < wetDepthField.length; i++) {
      const d = wetDepthField[i];
      if (d <= 0.0005) {
        wetDepthField[i] = 0;
        continue;
      }
      const step = d > WET_PUDDLE_THRESHOLD ? fade * 1.18 : fade * 0.72;
      const next = Math.max(0, d - step);
      wetDepthField[i] = next;
      if (next > 0.0005) anyWet = true;
    }
    wetFieldDirty = true;
    if (!anyWet) {
      wetRelaxTimer = 0;
    }
    flushWetMaskToTexture();
  };

  const setFloorWetnessImpact = (
    active: boolean,
    uv?: { x: number; y: number },
    elapsedTime?: number
  ) => {
    let dt = 0.016;
    if (elapsedTime !== undefined) {
      if (wetLastElapsedTime !== null) {
        dt = THREE.MathUtils.clamp(elapsedTime - wetLastElapsedTime, 0.001, 0.08);
      }
      wetLastElapsedTime = elapsedTime;
      wetFloorShaderUniforms.uWetTime.value = elapsedTime;
    }
    if (active && uv) {
      wetFloorShaderUniforms.uJetImpactUv.value.set(
        THREE.MathUtils.clamp(uv.x, 0, 1),
        THREE.MathUtils.clamp(uv.y, 0, 1)
      );
      wetFloorShaderUniforms.uJetActive.value = 1.0;
    } else {
      prevWetPaintPt = null;
      wetFloorShaderUniforms.uJetActive.value = Math.max(
        0,
        wetFloorShaderUniforms.uJetActive.value * 0.84
      );
      if (wetFloorShaderUniforms.uJetActive.value < 0.02) {
        wetFloorShaderUniforms.uJetActive.value = 0;
      }
      // Continua relaxando e fundindo poças suavemente por ~1.4s após soltar o gatilho
      if (wetRelaxTimer > 0) {
        wetRelaxTimer = Math.max(0, wetRelaxTimer - dt);
        const moved = stepWetPuddleDiffusion(0.22, 2);
        if (moved || wetFieldDirty) {
          flushWetMaskToTexture();
        }
      }
    }
    if (elapsedTime !== undefined && degreaserFoamActive) {
      degreaserFoamUniforms.uFoamTime.value = elapsedTime;
    }
  };

  const getFloorWetnessMaskPercentage = (): number => {
    const W = WET_MASK_RES;
    const step = 8;
    let sum = 0;
    let samples = 0;
    for (let y = 0; y < W; y += step) {
      const row = y * W;
      for (let x = 0; x < W; x += step) {
        sum += wetDepthField[row + x];
        samples++;
      }
    }
    return samples > 0 ? THREE.MathUtils.clamp((sum / samples) * 100, 0, 100) : 0;
  };

  const getFloorWetnessAtWorld = (worldX: number, worldZ: number): number => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.15 || Math.abs(worldZ) > floorD * 0.5 + 0.15) {
      return 0;
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0, 0.999);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0, 0.999);
    const gx = THREE.MathUtils.clamp(Math.floor(u * WET_MASK_RES), 0, WET_MASK_RES - 1);
    const gy = THREE.MathUtils.clamp(Math.floor((1 - v) * WET_MASK_RES), 0, WET_MASK_RES - 1);
    const localDepth = wetDepthField[gy * WET_MASK_RES + gx];
    return THREE.MathUtils.clamp(Math.max(localDepth, floorWetness01 * 0.32), 0, 1);
  };

  const getFloorDirtinessAtWorld = (worldX: number, worldZ: number): number => {
    if (currentFloorState === 'RESINA_APLICADA') return 0;
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    if (Math.abs(worldX) > floorW * 0.5 + 0.15 || Math.abs(worldZ) > floorD * 0.5 + 0.15) {
      return 0;
    }
    const u = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0, 0.999);
    const v = THREE.MathUtils.clamp(0.5 - worldZ / Math.max(0.5, floorD), 0, 0.999);
    const gx = THREE.MathUtils.clamp(Math.floor(u * WET_MASK_RES), 0, WET_MASK_RES - 1);
    const gy = THREE.MathUtils.clamp(Math.floor((1 - v) * WET_MASK_RES), 0, WET_MASK_RES - 1);
    const cleanVal = wetCleanField[gy * WET_MASK_RES + gx];
    const globalClean = wetFloorShaderUniforms.uCeramicCleanliness.value;
    const effectiveClean = THREE.MathUtils.clamp(Math.max(cleanVal, globalClean * 0.85), 0, 1);
    if (currentFloorState === 'CERAMICA_SUJA') {
      return THREE.MathUtils.clamp(0.85 * (1 - effectiveClean) + 0.15, 0, 1);
    }
    if (currentSubstrate === 'ceramic') {
      return THREE.MathUtils.clamp(0.65 * (1 - effectiveClean), 0, 1);
    }
    if (currentSubstrate === 'concrete') {
      return THREE.MathUtils.clamp(0.45 * (1 - effectiveClean), 0, 1);
    }
    return 0;
  };

  // #region Prevent setSubstrate from Re-Activating Dona Marta Colliders in Classic Loft
  const setSubstrate = (substrate: SubstrateType) => {
    currentSubstrate = substrate;
    if (
      lastResetMatchTimestamp > lastSetFloorDefectsTimestamp &&
      lastResetMatchTimestamp > 0 &&
      lastSetFloorDefectsTimestamp < 0
    ) {
      isCampaignContractSession = true;
    }
    syncLivingRoomPresetForCurrentContext();
  // #endregion
    const tex = substrateTextures[substrate];
    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      const mat = environments[envKey].floorBeforeMesh.material as THREE.MeshPhysicalMaterial;
      mat.map = tex;
    });
    setCeramicGroutPuttyVisual(0);
    setCeramicTelegraphEffect(0);
    applyFloorBeforeSurfaceMaterial();
  };

  const getSubstrate = () => currentSubstrate;

  const setFloorState = (state: FloorRenovationState) => {
    currentFloorState = state;
    applyFloorBeforeSurfaceMaterial();
    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      const env = environments[envKey];

      if (state === 'CERAMICA_SUJA') {
        env.floorBeforeMesh.visible = true;
        env.floorAfterMesh.visible = false;
        dirtOverlayMesh.visible = true;
      } else if (state === 'CERAMICA_LIMPA') {
        env.floorBeforeMesh.visible = true;
        env.floorAfterMesh.visible = false;
        dirtOverlayMesh.visible = false;
      } else {
        // 'RESINA_APLICADA': efeito espelhado vitrificado (sem transmission na malha base para evitar piso preto)
        env.floorBeforeMesh.visible = true;
        env.floorAfterMesh.visible = true;
        const matAfter = env.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
        matAfter.transmission = 0.0;
        matAfter.transparent = false;
        matAfter.opacity = 1.0;
        matAfter.clearcoat = 1.0;
        if (!isInteractiveResinActive && matAfter.roughness > 0.05) {
          matAfter.roughness = 0.05;
        }
        matAfter.needsUpdate = true;
      }
    });
  };

  const getFloorState = () => currentFloorState;

  const setWeather = (_weather: WeatherType) => {
    // Climas (chuva, neve, vento) removidos: mantém apenas iluminação limpa (Dia/Noite)
    currentWeather = 'sunny';
    rainPoints.visible = false;
    snowPoints.visible = false;
    syncLightingAndGodRaysForEnv();
  };

  const getWeather = () => currentWeather;

  const updateEnvironmentAnimation = (
    delta: number,
    elapsedTime: number,
    isDustRiskStage = false
  ) => {
    const isDonaMartaActive =
      activeEnvId === 'living_room' && activeLivingRoomPreset === 'dona_marta';
    if (isDonaMartaActive) {
      if (godRaysGroup.visible) {
        godRaysGroup.visible = false;
      }
    } else if (godRaysGroup.visible) {
      godRayUniforms.uTime.value = elapsedTime;
      floorSilhouetteMat.opacity = 0.44 + Math.sin(elapsedTime * 1.3) * 0.05;
    }

    if (activeEnvId === 'living_room') {
      if (activeLivingRoomPreset === 'dona_marta') {
        if (livingArchCtrl) {
          donaMartaRoomShell.setWindowOpen(livingArchCtrl.isWindowOpen);
        }
        donaMartaRoomShell.updateWindowAnimation(delta);
      }
      const targetCurtain01 = livingCurtainRetracted ? 1 : 0;
      if (Math.abs(livingCurtainRetract01 - targetCurtain01) > 0.001) {
        const step = Math.min(1, Math.max(0, delta) * 2.8);
        livingCurtainRetract01 = THREE.MathUtils.lerp(livingCurtainRetract01, targetCurtain01, Math.min(1, step * 2.2 + 0.08));
        if (Math.abs(livingCurtainRetract01 - targetCurtain01) < 0.01) {
          livingCurtainRetract01 = targetCurtain01;
        }
        applyLivingCurtainRetractPose(livingCurtainRetract01);
      }
      fireShaderUniforms.uTime.value = elapsedTime;
      for (let i = 0; i < flamePlanes.length; i++) {
        const fp = flamePlanes[i];
        const flicker = Math.sin(elapsedTime * fp.speed + fp.phase);
        const sway = Math.cos(elapsedTime * (fp.speed * 0.78) + fp.phase);
        fp.mesh.scale.set(
          1.0 + sway * 0.14,
          0.88 + (flicker * 0.5 + 0.5) * 0.34,
          1.0
        );
        fp.mesh.position.y = fp.baseH + flicker * 0.02;
        fp.mesh.rotation.z = sway * 0.08;
      }
      fireplaceLight.intensity = 2.65 + Math.sin(elapsedTime * 9.5) * 0.28 + Math.cos(elapsedTime * 6.4) * 0.16;
    } else if (activeEnvId === 'backyard') {
      // Ondulações realistas da água translúcida da piscina profunda + LED subaquático azul
      const waterPos = infinityWaterGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < waterPos.count; i++) {
        const vx = waterPos.getX(i);
        const vz = waterPos.getZ(i);
        const waveY =
          Math.sin(vx * 1.85 + elapsedTime * 2.4) * 0.01 +
          Math.cos(vz * 2.5 - elapsedTime * 1.9) * 0.008;
        waterPos.setY(i, waveY);
      }
      waterPos.needsUpdate = true;
      poolUnderwaterLight.intensity = 4.0 + Math.sin(elapsedTime * 2.6) * 0.35;
      poolUnderwaterLight2.intensity = 3.7 + Math.cos(elapsedTime * 2.2) * 0.3;

      // Brilho incandescente oscilante das brasas acesas e leve fumaça subindo na churrasqueira gourmet
      bbqEmberLight.intensity = 3.2 + Math.sin(elapsedTime * 7.2) * 0.38 + Math.cos(elapsedTime * 5.1) * 0.22;
      for (let s = 0; s < bbqSmokePuffs.length; s++) {
        const sp = bbqSmokePuffs[s];
        const cycle = (elapsedTime * sp.speed + sp.phase) % 1.0;
        sp.mesh.position.y = sp.baseY + cycle * 0.72;
        sp.mesh.position.x = sp.baseX + Math.sin(elapsedTime * 1.8 + sp.phase) * 0.06;
        sp.mesh.position.z = sp.baseZ + Math.cos(elapsedTime * 1.5 + sp.phase) * 0.04;
        const puffScale = 0.6 + cycle * 1.6;
        sp.mesh.scale.set(puffScale, puffScale, puffScale);
        (sp.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(cycle * Math.PI) * 0.25;
        sp.mesh.rotation.z = sp.phase + elapsedTime * 0.25;
      }
    } else if (activeEnvId === 'bathroom') {
      tubWaterSurface.position.y = 0.625 + Math.sin(elapsedTime * 2.2) * 0.004;
    }

    // Partículas de chuva/neve e ventania removidas (mantém apenas leve movimento natural da vegetação)
    const windAmp = 0.022;
    const windFreq = 1.35;
    for (let i = 0; i < windFoliagePivots.length; i++) {
      const item = windFoliagePivots[i];
      item.pivot.rotation.z =
        item.baseRotZ + Math.sin(elapsedTime * windFreq + item.phase) * windAmp;
      item.pivot.rotation.x =
        item.baseRotX + Math.cos(elapsedTime * (windFreq * 0.85) + item.phase) * (windAmp * 0.65);
    }

    if (isInteractiveResinActive) {
      if (!isResinSpreadingThisFrame && resinCuringTimer < RESIN_CURING_DURATION) {
        resinCuringTimer += delta;
      }
      isResinSpreadingThisFrame = false;

      const t = THREE.MathUtils.clamp(resinCuringTimer / RESIN_CURING_DURATION, 0, 1);

      const currentRoughness = THREE.MathUtils.lerp(0.6, 0.05, t);
      const currentMetalness = THREE.MathUtils.lerp(0.1, 0.15, t);
      const currentClearcoat = THREE.MathUtils.lerp(0.2, 1.0, t);
      const currentClearcoatRoughness = THREE.MathUtils.lerp(0.4, 0.008, t);

      (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
        const matAfter = environments[envKey].floorAfterMesh.material as THREE.MeshPhysicalMaterial;
        matAfter.roughness = currentRoughness;
        matAfter.metalness = currentMetalness;
        matAfter.clearcoat = currentClearcoat;
        matAfter.clearcoatRoughness = currentClearcoatRoughness;
        matAfter.needsUpdate = true;
      });
    }

    (Object.keys(archControllersByEnv) as ClosedInteriorRoomId[]).forEach((envKey) => {
      const ctrl = archControllersByEnv[envKey];
      if (ctrl) {
        ctrl.update(
          delta,
          elapsedTime,
          sunLight,
          envKey === activeEnvId,
          isNightModeActive,
          envKey === activeEnvId && isDustRiskStage
        );
      }
    });
  };

  const updateDoors = (_openRatio: number) => {
    void _openRatio;
  };
  updateDoors(1.0);

  const setNightMode = (isNight: boolean) => {
    isNightModeActive = isNight;
    if (isNight) {
      godRaysGroup.visible = false;
      sunLight.intensity = 0.15;
      sunLight.color.setHex(0x6082b6);
      ambientLight.intensity = 0.3;
      coveLight.intensity = 2.8;
      (skyBackdrop.material as THREE.MeshBasicMaterial).color.setHex(0x0b132b);
    } else {
      setWeather(currentWeather);
    }
  };

  const setLaserVisible = (visible: boolean) => {
    laserGridGroup.visible = visible;
  };

  const setWineVisible = (visible: boolean) => {
    wineStainMesh.visible = visible;
  };

  // #region Rebuild Living Room Furniture Colliders on setRoomCleared
  const setRoomCleared = (cleared: boolean) => {
    isRoomClearedState = cleared;
    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      const hideDonaMartaMoveis =
        envKey === 'living_room' && activeLivingRoomPreset === 'dona_marta';
      environments[envKey].moveisGroup.visible = !cleared && !hideDonaMartaMoveis;
    });
    rebuildLivingRoomFurnitureColliders();
  };
  // #endregion

  const setFloorDefects = (defectState: DefectState) => {
    // Chamado exclusivamente no Simulador Livre (Sandbox): garante 100% salão amplo padrão sem regressão
    isCampaignContractSession = false;
    lastResetMatchTimestamp = -10000;
    lastSetFloorDefectsTimestamp = performance.now();
    syncLivingRoomPresetForCurrentContext();
    applyFloorBeforeSurfaceMaterial();

    airBubblesGroup.visible = defectState.hasAirBubbles;
    undulationsGroup.visible = defectState.hasUndulations;
    footprintsGroup.visible = defectState.hasFootprints;

    const normalScaleVal = defectState.hasUndulations ? 0.38 : 0.01;
    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      const mat = environments[envKey].floorAfterMesh.material as THREE.MeshPhysicalMaterial;
      mat.roughness = defectState.roughness;
      mat.metalness = defectState.metalness;
      mat.clearcoat = defectState.hasUndulations ? 0.18 : 1.0;
      mat.clearcoatRoughness = defectState.hasUndulations ? 0.45 : 0.008;
      if (mat.normalScale) {
        mat.normalScale.set(normalScaleVal, normalScaleVal);
      }
      mat.needsUpdate = true;
    });
  };

  const setMaterialClipping = (
    mat: THREE.Material | THREE.Material[],
    planes: THREE.Plane[]
  ) => {
    const applyToMat = (m: THREE.Material) => {
      const prevLen = m.clippingPlanes ? m.clippingPlanes.length : 0;
      if (prevLen !== planes.length) {
        m.needsUpdate = true;
      }
      m.clippingPlanes = planes;
    };
    if (Array.isArray(mat)) {
      mat.forEach(applyToMat);
    } else if (mat) {
      applyToMat(mat);
    }
  };

  const setSqueegeeLevelingProgress = (progress: number, customX?: number) => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const minX = -floorW / 2;
    const maxX = floorW / 2;

    if (progress < 0) {
      aluminumSqueegee.visible = false;
      setMaterialClipping(activeEnv.floorBeforeMesh.material, []);
      setMaterialClipping(activeEnv.floorAfterMesh.material, []);
      setMaterialClipping(bubbleMat, []);
      setMaterialClipping(bubbleRingMat, []);
      setMaterialClipping(ridgeMat, []);
      setMaterialClipping(footprintMat, []);
      return;
    }

    if (progress >= 1.0) {
      aluminumSqueegee.visible = false;
      primerRollerSealFloorMesh.visible = false;
      setMaterialClipping(activeEnv.floorBeforeMesh.material, []);
      setMaterialClipping(activeEnv.floorAfterMesh.material, []);
      setMaterialClipping(bubbleMat, []);
      setMaterialClipping(bubbleRingMat, []);
      setMaterialClipping(ridgeMat, []);
      setMaterialClipping(footprintMat, []);
      activeEnv.floorBeforeMesh.visible = false;
      activeEnv.floorAfterMesh.visible = true;
      return;
    }

    const curX = customX !== undefined ? customX : minX + progress * (maxX - minX);
    aluminumSqueegee.visible = false;

    levelingClipAhead.constant = -curX;
    levelingClipBehind.constant = curX;
    setMaterialClipping(activeEnv.floorBeforeMesh.material, [levelingClipAhead]);
    setMaterialClipping(activeEnv.floorAfterMesh.material, [levelingClipBehind]);
    setMaterialClipping(bubbleMat, [levelingClipAhead]);
    setMaterialClipping(bubbleRingMat, [levelingClipAhead]);
    setMaterialClipping(ridgeMat, [levelingClipAhead]);
    setMaterialClipping(footprintMat, [levelingClipAhead]);
    activeEnv.floorBeforeMesh.visible = true;
    activeEnv.floorAfterMesh.visible = true;
  };

  const resetSqueegeeLeveling = () => {
    setSqueegeeLevelingProgress(-1);
  };

  const startInteractiveResinApplication = () => {
    currentFloorState = 'RESINA_APLICADA';
    setSqueegeeLevelingProgress(-1);
    primerRollerSealFloorMesh.position.y = environments[activeEnvId].floorBeforeMesh.position.y + 0.0012;
    spreadMaskCtx.fillStyle = '#000000';
    spreadMaskCtx.fillRect(0, 0, spreadMaskCanvas.width, spreadMaskCanvas.height);
    spreadMaskTexture.needsUpdate = true;
    prevBladeCanvasPts = null;
    isInteractiveResinActive = true;
    resinCuringTimer = 0;
    isResinSpreadingThisFrame = false;

    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      const env = environments[envKey];
      const matAfter = env.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
      matAfter.alphaMap = spreadMaskTexture;
      matAfter.transparent = true;
      matAfter.roughness = 0.6;
      matAfter.metalness = 0.1;
      matAfter.clearcoat = 0.2;
      matAfter.clearcoatRoughness = 0.4;
      matAfter.needsUpdate = true;
      env.floorBeforeMesh.visible = true;
      env.floorAfterMesh.visible = true;
    });
  };

  const stopInteractiveResinApplication = () => {
    prevBladeCanvasPts = null;
    isInteractiveResinActive = false;
    if (currentFloorState === 'RESINA_APLICADA') {
      primerRollerSealFloorMesh.visible = false;
    }
    (Object.keys(environments) as EnvironmentId[]).forEach((envKey) => {
      const env = environments[envKey];
      const matAfter = env.floorAfterMesh.material as THREE.MeshPhysicalMaterial;
      matAfter.alphaMap = null;
      matAfter.transparent = false;
      matAfter.roughness = 0.01;
      matAfter.metalness = 0.15;
      matAfter.clearcoat = 1.0;
      matAfter.clearcoatRoughness = 0.008;
      matAfter.needsUpdate = true;
      if (currentFloorState !== 'RESINA_APLICADA') {
        env.floorBeforeMesh.visible = true;
        env.floorAfterMesh.visible = false;
      }
    });
  };

  const spreadResinAtBlade = (leftX: number, leftZ: number, rightX: number, rightZ: number) => {
    isResinSpreadingThisFrame = true;
    resinCuringTimer = 0;

    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    const halfW = floorW / 2;
    const halfD = floorD / 2;

    const minBladeX = Math.min(leftX, rightX);
    const maxBladeX = Math.max(leftX, rightX);
    const minBladeZ = Math.min(leftZ, rightZ);
    const maxBladeZ = Math.max(leftZ, rightZ);

    if (
      maxBladeX < -halfW - 0.15 ||
      minBladeX > halfW + 0.15 ||
      maxBladeZ < -halfD - 0.15 ||
      minBladeZ > halfD + 0.15
    ) {
      prevBladeCanvasPts = null;
      return;
    }

    const toCanvasX = (wx: number) => ((wx + halfW) / floorW) * spreadMaskCanvas.width;
    const toCanvasY = (wz: number) => ((wz + halfD) / floorD) * spreadMaskCanvas.height;

    const lx = toCanvasX(leftX);
    const ly = toCanvasY(leftZ);
    const rx = toCanvasX(rightX);
    const ry = toCanvasY(rightZ);

    spreadMaskCtx.save();
    spreadMaskCtx.fillStyle = '#ffffff';
    spreadMaskCtx.strokeStyle = '#ffffff';
    spreadMaskCtx.lineCap = 'round';
    spreadMaskCtx.lineJoin = 'round';
    const strokeRadius = activeEnv.areaM2 === 1 ? 34 : 18;
    spreadMaskCtx.lineWidth = strokeRadius;

    if (prevBladeCanvasPts) {
      spreadMaskCtx.beginPath();
      spreadMaskCtx.moveTo(prevBladeCanvasPts.lx, prevBladeCanvasPts.ly);
      spreadMaskCtx.lineTo(prevBladeCanvasPts.rx, prevBladeCanvasPts.ry);
      spreadMaskCtx.lineTo(rx, ry);
      spreadMaskCtx.lineTo(lx, ly);
      spreadMaskCtx.closePath();
      spreadMaskCtx.fill();
      spreadMaskCtx.stroke();
    }

    spreadMaskCtx.beginPath();
    spreadMaskCtx.moveTo(lx, ly);
    spreadMaskCtx.lineTo(rx, ry);
    spreadMaskCtx.stroke();
    spreadMaskCtx.restore();

    prevBladeCanvasPts = { lx, ly, rx, ry };
    spreadMaskTexture.needsUpdate = true;

    activeEnv.floorBeforeMesh.visible = true;
    activeEnv.floorAfterMesh.visible = true;
  };

  const syncDirtMaskGeometryToActiveEnv = () => {
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
    const floorY = activeEnv.areaM2 === 1 ? 0.045 : 0.005;
    dirtOverlayMesh.scale.set(floorW, floorD, 1);
    dirtOverlayMesh.position.set(0, floorY, 0);

    // No Quintal ('backyard'), rebaixa os vértices da máscara de sujeira na bacia da piscina profunda
    const posAttr = dirtOverlayGeo.attributes.position as THREE.BufferAttribute;
    const isBackyard = activeEnvId === 'backyard';
    const minPoolX = poolCenterX - (poolW / 2 - 0.18);
    const maxPoolX = poolCenterX + (poolW / 2 - 0.18);
    const minPoolZ = poolCenterZ - (poolD / 2 - 0.18);
    const maxPoolZ = poolCenterZ + (poolD / 2 - 0.18);

    for (let i = 0; i < posAttr.count; i++) {
      if (!isBackyard) {
        posAttr.setZ(i, 0);
      } else {
        const wx = posAttr.getX(i) * floorW;
        const wz = -posAttr.getY(i) * floorD;
        if (wx >= minPoolX && wx <= maxPoolX && wz >= minPoolZ && wz <= maxPoolZ) {
          posAttr.setZ(i, -1.56);
        } else {
          posAttr.setZ(i, 0);
        }
      }
    }
    posAttr.needsUpdate = true;
  };
  syncDirtMaskGeometryToActiveEnv();

  const sampleCurrentDirtAlphaSum = (): number => {
    if (!dirtMaskData.ctx) return 0;
    const w = dirtMaskData.canvas.width;
    const h = dirtMaskData.canvas.height;
    const data = dirtMaskData.ctx.getImageData(0, 0, w, h).data;
    const step = 16;
    let sum = 0;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const a = data[(y * w + x) * 4 + 3];
        if (a > 12) sum += a;
      }
    }
    return sum;
  };

  const clearFloorDirtMask = () => {
    prevVacuumCanvasPt = null;
    hasPrevSandingPt = false;
    hasDynamicSandingDust = false;
    peakDynamicDustAlphaSum = 0;
    clearSanderDustMask();
    if (dirtMaskData.ctx) {
      dirtMaskData.ctx.clearRect(0, 0, dirtMaskData.canvas.width, dirtMaskData.canvas.height);
      dirtMaskData.texture.needsUpdate = true;
    }
    dirtOverlayMat.opacity = 0.92;
    syncDirtMaskGeometryToActiveEnv();
    dirtOverlayMesh.visible = false;
    if (currentFloorState !== 'RESINA_APLICADA') {
      setFloorState('CERAMICA_LIMPA');
    }
  };

  // Helper Zero-GC pre-alocado para carimbar arranhoes permanentes (sanderScratchCanvas) + fisica centrifuga de po (sanderDustCanvas) + mascara de progresso (dirtMaskData)
  const stampSanderLayersAt = (
    progressDustCtx: CanvasRenderingContext2D,
    scratchX: number,
    scratchY: number,
    scratchRx: number,
    scratchRy: number,
    floorDustRx: number,
    floorDustRy: number,
    progressDustX: number,
    progressDustY: number,
    progressDustRx: number,
    progressDustRy: number,
    stampIndex: number
  ) => {
    const scratchAngle = (stampIndex * 2.399963229728653) % 6.283185307179586;
    const dustAngle = (stampIndex * 1.718281828459045 + 0.85) % 6.283185307179586;
    const jitterAngle = (stampIndex * 3.141592653589793 + 1.1) % 6.283185307179586;
    const floorDustOffsetX = Math.cos(jitterAngle) * floorDustRx * 0.05;
    const floorDustOffsetY = Math.sin(jitterAngle) * floorDustRy * 0.05;
    const progressOffsetX = Math.cos(jitterAngle) * progressDustRx * 0.05;
    const progressOffsetY = Math.sin(jitterAngle) * progressDustRy * 0.05;
    const rimVariantStamp = (stampIndex & 1) === 0 ? sanderRimPileStamps[0] : sanderRimPileStamps[1];

    // 1. Camada permanente de arranhoes orbitais e fosqueamento (nunca apagada pelo aspirador)
    if (sanderScratchCtx) {
      sanderScratchCtx.save();
      sanderScratchCtx.globalCompositeOperation = 'source-over';
      sanderScratchCtx.globalAlpha = 0.88;
      sanderScratchCtx.translate(scratchX, scratchY);
      sanderScratchCtx.scale(scratchRx / SANDER_STAMP_HALF, scratchRy / SANDER_STAMP_HALF);
      sanderScratchCtx.rotate(scratchAngle);
      sanderScratchCtx.drawImage(sanderScratchStamp, -SANDER_STAMP_HALF, -SANDER_STAMP_HALF);
      sanderScratchCtx.restore();
    }

    // 2. Camada dedicada visivel de po ceramico centrifugo no floorBeforeMesh (sanderDustCanvas -> uSanderDustMap)
    if (sanderDustCtx) {
      // Passo A (Varredura sob o disco): remove parcialmente cordoes antigos sob o prato (0.0 -> 0.76 * R)
      sanderDustCtx.save();
      sanderDustCtx.globalCompositeOperation = 'destination-out';
      sanderDustCtx.globalAlpha = 0.42;
      sanderDustCtx.drawImage(
        sanderCenterClearStamp,
        scratchX - scratchRx,
        scratchY - scratchRy,
        scratchRx * 2,
        scratchRy * 2
      );
      sanderDustCtx.restore();

      // Passo B (Deposito do cordao periferico ~1.18x + veu central ultra-leve <= 0.08)
      sanderDustCtx.save();
      sanderDustCtx.globalCompositeOperation = 'source-over';
      sanderDustCtx.globalAlpha = 0.65;
      sanderDustCtx.translate(scratchX + floorDustOffsetX, scratchY + floorDustOffsetY);
      sanderDustCtx.scale(floorDustRx / SANDER_STAMP_HALF, floorDustRy / SANDER_STAMP_HALF);
      sanderDustCtx.rotate(dustAngle);
      sanderDustCtx.drawImage(rimVariantStamp, -SANDER_STAMP_HALF, -SANDER_STAMP_HALF);
      sanderDustCtx.restore();

      sanderDustCtx.save();
      sanderDustCtx.globalCompositeOperation = 'source-over';
      sanderDustCtx.globalAlpha = 0.065;
      sanderDustCtx.drawImage(
        sanderCenterVeilStamp,
        scratchX - scratchRx,
        scratchY - scratchRy,
        scratchRx * 2,
        scratchRy * 2
      );
      sanderDustCtx.restore();

      // Restaura explicitamente estado limpo do contexto ao finalizar
      sanderDustCtx.globalCompositeOperation = 'source-over';
      sanderDustCtx.globalAlpha = 1.0;
    }

    // 3. Mascara auxiliar de contagem de % aspirado (dirtMaskData preservado intacto e monotonicamente aditivo no lixamento)
    progressDustCtx.save();
    progressDustCtx.globalCompositeOperation = 'source-over';
    progressDustCtx.globalAlpha = 0.90;
    progressDustCtx.translate(progressDustX + progressOffsetX, progressDustY + progressOffsetY);
    progressDustCtx.scale(progressDustRx / SANDER_STAMP_HALF, progressDustRy / SANDER_STAMP_HALF);
    progressDustCtx.rotate(dustAngle);
    progressDustCtx.drawImage(rimVariantStamp, -SANDER_STAMP_HALF, -SANDER_STAMP_HALF);
    progressDustCtx.restore();

    progressDustCtx.save();
    progressDustCtx.globalCompositeOperation = 'source-over';
    progressDustCtx.globalAlpha = 0.24;
    progressDustCtx.drawImage(
      sanderCenterVeilStamp,
      progressDustX - progressDustRx * 0.82,
      progressDustY - progressDustRy * 0.82,
      progressDustRx * 1.64,
      progressDustRy * 1.64
    );
    progressDustCtx.restore();
    progressDustCtx.globalCompositeOperation = 'source-over';
    progressDustCtx.globalAlpha = 1.0;
  };

  // Helper Zero-GC pre-alocado para apagar exclusivamente o po em sanderDustCanvas na area do bocal do aspirador
  const eraseSanderDustAtPx = (px: number, py: number, rx: number, ry: number) => {
    if (!sanderDustCtx) return;
    sanderDustCtx.save();
    sanderDustCtx.globalCompositeOperation = 'destination-out';
    sanderDustCtx.globalAlpha = 1.0;
    sanderDustCtx.drawImage(vacuumEraseBrushStamp, px - rx, py - ry, rx * 2, ry * 2);
    sanderDustCtx.restore();
  };

  const addSandingDustAtWorld = (worldX: number, worldZ: number, _radiusPxLegacy?: number) => {
    if (!dirtMaskData.ctx) return;
    const activeEnv = environments[activeEnvId];
    const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
    const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;

    const fbMesh = activeEnv.floorBeforeMesh;
    const fbGeo = fbMesh.geometry;
    let fbW = floorW;
    let fbD = floorD;
    if (fbGeo && fbGeo.boundingBox) {
      fbW = Math.max(0.5, (fbGeo.boundingBox.max.x - fbGeo.boundingBox.min.x) * Math.abs(fbMesh.scale.x));
      fbD = Math.max(0.5, (fbGeo.boundingBox.max.y - fbGeo.boundingBox.min.y) * Math.abs(fbMesh.scale.y));
    } else {
      fbW = Math.max(0.5, floorW * Math.abs(fbMesh.scale.x));
      fbD = Math.max(0.5, floorD * Math.abs(fbMesh.scale.y));
    }

    const boundHalfX = Math.max(floorW * 0.5, Math.abs(fbMesh.position.x) + fbW * 0.5) + 0.16;
    const boundHalfZ = Math.max(floorD * 0.5, Math.abs(fbMesh.position.z) + fbD * 0.5) + 0.16;
    if (Math.abs(worldX) > boundHalfX || Math.abs(worldZ) > boundHalfZ) {
      return;
    }

    const dustW = dirtMaskData.canvas.width;
    const dustH = dirtMaskData.canvas.height;
    const dustCtx = dirtMaskData.ctx;

    // No primeiro contato da lixadeira no piso, limpa apenas a mascara de poeira removivel (preservando arranhoes permanentes)
    if (!hasDynamicSandingDust) {
      dustCtx.clearRect(0, 0, dustW, dustH);
      hasPrevSandingPt = false;
    }

    const uDust = THREE.MathUtils.clamp(worldX / Math.max(0.5, floorW) + 0.5, 0.005, 0.995);
    const vDust = THREE.MathUtils.clamp(worldZ / Math.max(0.5, floorD) + 0.5, 0.005, 0.995);
    const dustCx = uDust * dustW;
    const dustCy = vDust * dustH;

    const uScratch = THREE.MathUtils.clamp((worldX - fbMesh.position.x) / fbW + 0.5, 0.005, 0.995);
    const vScratch = THREE.MathUtils.clamp((worldZ - fbMesh.position.z) / fbD + 0.5, 0.005, 0.995);
    const scratchCx = uScratch * SANDER_SCRATCH_RES;
    const scratchCy = vScratch * SANDER_SCRATCH_RES;

    // Raio fisico do disco da lixadeira orbital (~0.145m) para arranhoes; cordao centrifugo externo (~1.18x) na borda do prato
    const physicalDiscRadiusM = 0.145;
    const dustRingRadiusM = physicalDiscRadiusM * 1.18;

    const scratchRx = Math.max(7.5, (physicalDiscRadiusM / Math.max(1.0, fbW)) * SANDER_SCRATCH_RES);
    const scratchRy = Math.max(7.5, (physicalDiscRadiusM / Math.max(1.0, fbD)) * SANDER_SCRATCH_RES);
    const floorDustRx = Math.max(9.5, (dustRingRadiusM / Math.max(1.0, fbW)) * SANDER_DUST_RES);
    const floorDustRy = Math.max(9.5, (dustRingRadiusM / Math.max(1.0, fbD)) * SANDER_DUST_RES);
    const dustRx = Math.max(5.5, (dustRingRadiusM / Math.max(1.0, floorW)) * dustW);
    const dustRy = Math.max(5.5, (dustRingRadiusM / Math.max(1.0, floorD)) * dustH);
    const dustDiscRadiusAvg = (dustRx + dustRy) * 0.5;

    if (hasPrevSandingPt) {
      const dxDust = dustCx - prevSandingDustX;
      const dyDust = dustCy - prevSandingDustY;
      const dxScratch = scratchCx - prevSandingScratchX;
      const dyScratch = scratchCy - prevSandingScratchY;
      const distDust = Math.hypot(dxDust, dyDust);
      // So interpola se o deslocamento for continuo (evita riscar de um canto a outro ao reposicionar)
      if (distDust > 0.5 && distDust <= dustDiscRadiusAvg * 4.5) {
        const steps = Math.min(10, Math.max(1, Math.ceil(distDust / Math.max(2.0, dustDiscRadiusAvg * 0.42))));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          sanderStampCounter += 1;
          stampSanderLayersAt(
            dustCtx,
            prevSandingScratchX + dxScratch * t,
            prevSandingScratchY + dyScratch * t,
            scratchRx,
            scratchRy,
            floorDustRx,
            floorDustRy,
            prevSandingDustX + dxDust * t,
            prevSandingDustY + dyDust * t,
            dustRx,
            dustRy,
            sanderStampCounter
          );
        }
      } else {
        sanderStampCounter += 1;
        stampSanderLayersAt(
          dustCtx,
          scratchCx,
          scratchCy,
          scratchRx,
          scratchRy,
          floorDustRx,
          floorDustRy,
          dustCx,
          dustCy,
          dustRx,
          dustRy,
          sanderStampCounter
        );
      }
    } else {
      sanderStampCounter += 1;
      stampSanderLayersAt(
        dustCtx,
        scratchCx,
        scratchCy,
        scratchRx,
        scratchRy,
        floorDustRx,
        floorDustRy,
        dustCx,
        dustCy,
        dustRx,
        dustRy,
        sanderStampCounter
      );
    }

    hasPrevSandingPt = true;
    prevSandingDustX = dustCx;
    prevSandingDustY = dustCy;
    prevSandingScratchX = scratchCx;
    prevSandingScratchY = scratchCy;

    if (sanderScratchCtx) {
      hasSandingScratches = true;
      sanderScratchTex.needsUpdate = true;
    }
    if (sanderDustCtx) {
      hasSanderDustOnFloor = true;
      sanderDustTexture.needsUpdate = true;
    }
    dirtMaskData.texture.needsUpdate = true;
    // Evita camada duplicada/desalinhada no dirtOverlayMesh enquanto mantem raycast e contagem de % aspirado ativos
    dirtOverlayMat.opacity = 0.0;
    syncDirtMaskGeometryToActiveEnv();
    hasDynamicSandingDust = true;
    const currentSum = sampleCurrentDirtAlphaSum();
    if (currentSum > peakDynamicDustAlphaSum) {
      peakDynamicDustAlphaSum = currentSum;
    }
    dirtOverlayMesh.visible = true;
    if (currentFloorState !== 'RESINA_APLICADA') {
      currentFloorState = 'CERAMICA_SUJA';
    }
  };

  const hasGeneratedSandingDust = () => hasDynamicSandingDust;

  const startFloorCleaning = (resetMask = false) => {
    prevVacuumCanvasPt = null;
    hasPrevVacuumDustPt = false;
    if (resetMask && dirtMaskData.ctx) {
      hasDynamicSandingDust = false;
      peakDynamicDustAlphaSum = 0;
      clearSanderDustMask();
      dirtOverlayMat.opacity = 0.92;
      resetDirtMaskCanvas(dirtMaskData.ctx, DIRT_MASK_RESOLUTION, '#4a4e54');
      dirtMaskData.texture.needsUpdate = true;
      currentFloorState = 'CERAMICA_SUJA';
    }
    syncDirtMaskGeometryToActiveEnv();
    const shouldShowDirt = hasDynamicSandingDust || currentFloorState === 'CERAMICA_SUJA';
    dirtOverlayMesh.visible = shouldShowDirt;
    if (shouldShowDirt && currentFloorState !== 'RESINA_APLICADA') {
      setFloorState('CERAMICA_SUJA');
    }
  };

  const resetFloorDirtMask = () => {
    startFloorCleaning(true);
  };

  const stopFloorCleaning = () => {
    prevVacuumCanvasPt = null;
    hasPrevVacuumDustPt = false;
    dirtOverlayMesh.visible = false;
    if (currentFloorState === 'CERAMICA_SUJA') {
      setFloorState('CERAMICA_LIMPA');
    }
  };

  const completeFloorCleaning = () => {
    prevVacuumCanvasPt = null;
    hasPrevVacuumDustPt = false;
    hasDynamicSandingDust = false;
    peakDynamicDustAlphaSum = 0;
    // Remove exclusivamente o po de sanderDustCanvas e dirtMaskData (preservando sanderScratchCanvas intacto)
    clearSanderDustMask();
    if (dirtMaskData.ctx) {
      dirtMaskData.ctx.clearRect(0, 0, dirtMaskData.canvas.width, dirtMaskData.canvas.height);
      dirtMaskData.texture.needsUpdate = true;
    }
    dirtOverlayMat.opacity = 0.92;
    dirtOverlayMesh.visible = false;
    if (currentFloorState === 'CERAMICA_SUJA') {
      setFloorState('CERAMICA_LIMPA');
    }
  };

  const vacuumAtUV = (
    uv: { x: number; y: number },
    nozzleRadiusPx: number = DEFAULT_VACUUM_NOZZLE_RADIUS_PX
  ) => {
    if (!dirtMaskData.ctx) return;
    prevVacuumCanvasPt = eraseDirtAtUV(
      dirtMaskData.ctx,
      dirtMaskData.texture,
      uv,
      nozzleRadiusPx,
      prevVacuumCanvasPt
    );

    // Apaga exclusivamente a camada de po visivel (sanderDustCanvas) com pincel circular suave pre-alocado, sem tocar em sanderScratchCanvas
    if (sanderDustCtx && hasSanderDustOnFloor) {
      const activeEnv = environments[activeEnvId];
      const floorW = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.widthM;
      const floorD = activeEnv.areaM2 === 1 ? 1.0 : activeEnv.depthM;
      const fbMesh = activeEnv.floorBeforeMesh;
      const fbGeo = fbMesh.geometry;
      let fbW = floorW;
      let fbD = floorD;
      if (fbGeo && fbGeo.boundingBox) {
        fbW = Math.max(0.5, (fbGeo.boundingBox.max.x - fbGeo.boundingBox.min.x) * Math.abs(fbMesh.scale.x));
        fbD = Math.max(0.5, (fbGeo.boundingBox.max.y - fbGeo.boundingBox.min.y) * Math.abs(fbMesh.scale.y));
      } else {
        fbW = Math.max(0.5, floorW * Math.abs(fbMesh.scale.x));
        fbD = Math.max(0.5, floorD * Math.abs(fbMesh.scale.y));
      }

      const clampedU = THREE.MathUtils.clamp(uv.x, 0, 1);
      const clampedV = THREE.MathUtils.clamp(uv.y, 0, 1);
      let dustPxX = clampedU * SANDER_DUST_RES;
      let dustPxY = (1 - clampedV) * SANDER_DUST_RES;
      if (dirtOverlayMesh.visible) {
        const hitWorldX = (clampedU - 0.5) * floorW;
        const hitWorldZ = (0.5 - clampedV) * floorD;
        dustPxX = THREE.MathUtils.clamp((hitWorldX - fbMesh.position.x) / fbW + 0.5, 0, 1) * SANDER_DUST_RES;
        dustPxY = THREE.MathUtils.clamp((hitWorldZ - fbMesh.position.z) / fbD + 0.5, 0, 1) * SANDER_DUST_RES;
      }

      const resRatio = SANDER_DUST_RES / DIRT_MASK_RESOLUTION;
      const eraseRx = Math.max(12, nozzleRadiusPx * resRatio * (floorW / fbW) * 1.15);
      const eraseRy = Math.max(12, nozzleRadiusPx * resRatio * (floorD / fbD) * 1.15);

      if (hasPrevVacuumDustPt) {
        const dx = dustPxX - prevVacuumDustX;
        const dy = dustPxY - prevVacuumDustY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1.0 && dist < SANDER_DUST_RES * 0.45) {
          const stepDist = Math.max(6, Math.min(eraseRx, eraseRy) * 0.45);
          const steps = Math.min(12, Math.max(1, Math.ceil(dist / stepDist)));
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            eraseSanderDustAtPx(prevVacuumDustX + dx * t, prevVacuumDustY + dy * t, eraseRx, eraseRy);
          }
        } else {
          eraseSanderDustAtPx(dustPxX, dustPxY, eraseRx, eraseRy);
        }
      } else {
        eraseSanderDustAtPx(dustPxX, dustPxY, eraseRx, eraseRy);
      }

      hasPrevVacuumDustPt = true;
      prevVacuumDustX = dustPxX;
      prevVacuumDustY = dustPxY;
      sanderDustTexture.needsUpdate = true;
    }
  };

  const getFloorCleanedPercentage = (): number => {
    if (!dirtMaskData.ctx) return 0;
    if (hasDynamicSandingDust && peakDynamicDustAlphaSum > 0) {
      const remaining = sampleCurrentDirtAlphaSum();
      return THREE.MathUtils.clamp((1 - remaining / peakDynamicDustAlphaSum) * 100, 0, 100);
    }
    return sampleCanvasCleanedPercentage(dirtMaskData.ctx, 32);
  };

  const getDirtMaskMesh = () => dirtOverlayMesh;

  return {
    group: rootGroup,
    environments,
    getActiveEnvironment,
    setActiveEnvironment,
    // #region Expose applyLivingRoomPreset & Material/Dirt Hooks for Authoritative Preset Sync
    applyLivingRoomPreset,
    syncDirtMaskGeometryToActiveEnv,
    applyFloorBeforeSurfaceMaterial,
    // #endregion
    setSubstrate,
    getSubstrate,
    setFloorState,
    getFloorState,
    setWeather,
    getWeather,
    setFloorDefects,
    updateEnvironmentAnimation,
    floorBeforeMesh: livingFloors.floorBeforeMesh,
    floorAfterMesh: livingFloors.floorAfterMesh,
    backWallMesh: livingBackWall,
    laserGridGroup,
    wineStainMesh,
    aluminumSqueegee,
    setSqueegeeLevelingProgress,
    resetSqueegeeLeveling,
    startInteractiveResinApplication,
    stopInteractiveResinApplication,
    spreadResinAtBlade,
    startFloorCleaning,
    resetFloorDirtMask,
    clearFloorDirtMask,
    stopFloorCleaning,
    completeFloorCleaning,
    setCeramicSandingProgress,
    setPrimerProgress,
    isPrimerCoveredAtWorld,
    paintPrimerAtWorld,
    setCeramicGroutPuttyVisual,
    setCeramicTelegraphEffect,
    setFloorWetness,
    paintFloorWetnessAtUV,
    dryFloorWetnessAtWorld,
    vacuumWetFloorAt,
    clearAllWetFloor,
    evaporateFloorWetness,
    setFloorWetnessImpact,
    getFloorWetnessMaskPercentage,
    getFloorWetnessAtWorld,
    getFloorDirtinessAtWorld,
    paintFloorCleanlinessAtWorld,
    setCeramicCleanliness,
    resetFloorCleanliness,
    paintDegreaserFoamAtWorld,
    rinseDegreaserFoamAtWorld,
    getDegreaserFoamCoverageStats,
    clearDegreaserFoamMask,
    addSandingDustAtWorld,
    hasGeneratedSandingDust,
    vacuumAtUV,
    getFloorCleanedPercentage,
    getDirtMaskMesh,
    sunLight,
    ambientLight,
    coveLight,
    updateDoors,
    setNightMode,
    setLaserVisible,
    setWineVisible,
    setRoomCleared,
    setCeilingVisible: (visible: boolean) => {
      ceilingMain.visible = visible;
      sancaOuterFrame.visible = visible && activeLivingRoomPreset === 'default';
      sancaLedStrip.visible = visible && activeLivingRoomPreset === 'default';
      kitchenCeiling.visible = visible;
      kitchenCeilingLightsGroup.visible = visible;
      hoodCeilingPlate.visible = visible;
      bathCeiling.visible = visible;
      bathCeilingLightPanels.visible = visible;
      garageCeiling.visible = visible;
      ledCeilingGridGroup.visible = visible;
      schoolCeiling.visible = visible;
      rootGroup.traverse((child) => {
        if (
          child.name === 'service_room_ceiling' ||
          child.name === 'dona_marta_ceiling' ||
          child.name === 'dona_marta_ceiling_plafond' ||
          child.userData?.isCeilingMesh === true
        ) {
          child.visible = visible;
        }
      });
    },
    roofColliderBox,
    godRaysGroup,
    isPositionUnderRoof,
    updateWeatherOcclusion,
    getObstacleColliders,
    getArchitecturalEquipmentFootprints: () =>
      activeEnvId === 'living_room' && activeLivingRoomPreset === 'default'
        ? livingAmericanKitchen.equipmentFootprints
        : [],
    getInteractiveTargets,
    getFloorHeightAt,
    loadGarageSuvGLB,
    isGarageSuvGLBLoaded,
    toggleActiveRoomDoor: () => {
      const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
      return ctrl ? ctrl.toggleDoor() : false;
    },
    setActiveRoomDoorOpen: (open: boolean) => {
      const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
      return ctrl ? ctrl.setDoorOpen(open) : false;
    },
    toggleActiveRoomWindow: () => {
      const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
      return ctrl ? ctrl.toggleWindow() : false;
    },
    toggleActiveRoomWindowLeaf: (leaf: 'left' | 'right') => {
      const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
      return ctrl ? ctrl.toggleWindowLeaf(leaf) : false;
    },
    setActiveRoomWindowOpen: (open: boolean) => {
      const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
      return ctrl ? ctrl.setWindowOpen(open) : false;
    },
    getActiveRoomArchState: () => {
      const ctrl = archControllersByEnv[activeEnvId as ClosedInteriorRoomId];
      if (!ctrl) {
        return {
          hasArch: false,
          isDoorOpen: false,
          doorOpen01: 0,
          isWindowOpen: false,
          isLeftLeafOpen: false,
          isRightLeafOpen: false,
          windowOpen01: 0,
          leftLeafOpen01: 0,
          rightLeafOpen01: 0,
          doorWorldPos: null,
          windowWorldPos: null,
          doorHandleWorldPos: null,
          windowLeftHandleWorldPos: null,
          windowRightHandleWorldPos: null,
          doorHandleObject: null,
          leftHandleObject: null,
          rightHandleObject: null,
          doorGroup: null,
          windowGroup: null,
          doorStepWorldPos: null,
          serviceDeliveryAnchorWorldPos: null,
          serviceDeliveryInwardDir: null,
          serviceRoomWalkZone: null,
          doorHitbox: null,
          windowHitbox: null,
          windowLeftHitbox: null,
          windowRightHitbox: null,
        };
      }
      return {
        hasArch: true,
        isDoorOpen: ctrl.isDoorOpen,
        doorOpen01: ctrl.doorOpen01,
        isWindowOpen: ctrl.isWindowOpen,
        isLeftLeafOpen: ctrl.isLeftLeafOpen,
        isRightLeafOpen: ctrl.isRightLeafOpen,
        windowOpen01: ctrl.windowOpen01,
        leftLeafOpen01: ctrl.leftLeafOpen01,
        rightLeafOpen01: ctrl.rightLeafOpen01,
        doorWorldPos: ctrl.doorWorldPos,
        windowWorldPos: ctrl.windowWorldPos,
        doorHandleWorldPos: ctrl.doorHandleWorldPos,
        windowLeftHandleWorldPos: ctrl.windowLeftHandleWorldPos,
        windowRightHandleWorldPos: ctrl.windowRightHandleWorldPos,
        doorHandleObject: ctrl.doorHandleObject,
        leftHandleObject: ctrl.leftHandleObject,
        rightHandleObject: ctrl.rightHandleObject,
        doorGroup: ctrl.doorGroup,
        windowGroup: ctrl.windowGroup,
        doorStepWorldPos: ctrl.doorStepWorldPos,
        serviceDeliveryAnchorWorldPos: ctrl.serviceDeliveryAnchorWorldPos,
        serviceDeliveryInwardDir: ctrl.serviceDeliveryInwardDir,
        serviceRoomWalkZone: ctrl.serviceRoomWalkZone,
        doorHitbox: ctrl.doorHitbox,
        windowHitbox: ctrl.windowHitbox,
        windowLeftHitbox: ctrl.windowLeftHitbox,
        windowRightHitbox: ctrl.windowRightHitbox,
      };
    },
    hasActiveCurtain: () => activeEnvId === 'living_room' && activeLivingRoomPreset === 'default',
    isActiveCurtainRetracted: () =>
      activeEnvId === 'living_room' &&
      (activeLivingRoomPreset !== 'default' || livingCurtainRetracted),
    retractActiveCurtain: (retracted: boolean = true) => {
      if (activeEnvId !== 'living_room') return false;
      livingCurtainRetracted = retracted;
      if (!retracted) {
        livingCurtainRetract01 = 0;
        applyLivingCurtainRetractPose(0);
      }
      return true;
    },
    getActiveCurtainWorldPos: () =>
      activeEnvId === 'living_room' && activeLivingRoomPreset === 'default'
        ? new THREE.Vector3(-livingW / 2 + 0.65, 1.35, 0)
        : null,
    getActiveCurtainObjects: () =>
      activeEnvId === 'living_room' && activeLivingRoomPreset === 'default'
        ? [drapeLeft, drapeRight, drapeCenter1, drapeCenter2]
        : [],
    setPerimeterMaskingProgress,
    paintPerimeterTapeAtWorld,
    findNearestUncoveredTapeCell,
    isPerimeterMaskedDone: () => perimeterMaskingPct >= 100,
  };
}
