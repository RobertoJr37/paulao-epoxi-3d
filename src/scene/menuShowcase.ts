import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { PorcelainFinish, WallFinish } from '../types.ts';
import {
  createOrganicGreaseStainPool,
  generateIndustrialBrickWallTexture,
  generateMarbleTexture,
  generateOldTileNormalTexture,
  generateOldTileRoughnessTexture,
  generateOldTileTexture,
  generateWoodSlatsTexture,
} from './textures.ts';
import { createPressureWasher3D } from './workstation.ts';
import { createPortfolioShowroom } from './portfolioShowroom.ts';
import type {
  ShowroomCustomSurfaceTarget,
  ShowroomCustomTextureSettings,
  ShowroomLightingPreset,
  ShowroomRoomPresetId,
} from '../utils/showroomCustomUpload.ts';

export interface MenuShowcaseController {
  group: THREE.Group;
  setMode: (mode: 'menu' | 'portfolio' | 'hidden') => void;
  setPortfolioFinish: (
    finish: PorcelainFinish,
    marbleTextures: Record<string, THREE.CanvasTexture>
  ) => void;
  setPortfolioWall: (
    wall: WallFinish,
    wallTextures: Record<string, THREE.CanvasTexture>
  ) => void;
  setPortfolioSplitRatio: (ratio: number) => void;
  setPortfolioNightMode: (isNight: boolean) => void;
  setPortfolioLightingPreset: (preset: ShowroomLightingPreset) => void;
  setPortfolioRoomPreset: (preset: ShowroomRoomPresetId) => void;
  setPortfolioResinGloss: (gloss01: number) => void;
  setPortfolioCustomTexture: (
    target: ShowroomCustomSurfaceTarget,
    settings: ShowroomCustomTextureSettings
  ) => void;
  update: (delta: number, elapsedTime: number) => void;
  dispose: () => void;
}

/**
 * Normal da divisão diagonal "Antes e Depois":
 * Na câmera frontal (~(-0.08, 1.32, 4.35) olhando para (0, 1.02, 0)),
 * o corte nasce próximo ao centro-esquerdo no primeiro plano do piso (z > 0)
 * e sobe diagonalmente para a direita passando atrás do Paulão até o teto e parede de fundo.
 *
 * Equação do plano: dot(p, diagNormal) - cutOffset = 0
 *   - Lado Direito (Porcelanato / Showroom): dot(p, diagNormal) - cutOffset >= 0
 *   - Lado Esquerdo (Oficina / Cerâmica suja): -dot(p, diagNormal) + cutOffset >= 0
 */
const DIAG_NORMAL = new THREE.Vector3(1.0, -0.17, 0.085).normalize();
const DEFAULT_MENU_SPLIT_OFFSET = -0.02;

export function createMenuShowcase(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl = false
): MenuShowcaseController {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'menu_diagonal_showcase';
  rootGroup.visible = false;

  // Palco clássico do Menu Inicial (mantido intacto) vs. Novo Showroom Residencial Moderno (Portfólio)
  const menuStageGroup = new THREE.Group();
  menuStageGroup.name = 'menu_initial_stage_group';
  rootGroup.add(menuStageGroup);

  const portfolioStage = createPortfolioShowroom(renderer, isSoftwareGl);
  rootGroup.add(portfolioStage.group);

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  let currentCutOffset = DEFAULT_MENU_SPLIT_OFFSET;

  // Planos de corte reais no espaço mundial para separar exatamente a metade Oficina (esq) e Showroom (dir)
  const rightShowroomPlane = new THREE.Plane(DIAG_NORMAL.clone(), -currentCutOffset);
  const leftWorkshopPlane = new THREE.Plane(DIAG_NORMAL.clone().negate(), currentCutOffset);

  const syncClipPlanesOffset = (offset: number) => {
    currentCutOffset = offset;
    rightShowroomPlane.constant = -offset;
    leftWorkshopPlane.constant = offset;
  };

  // Helper para criar linhas da junta diagonal branca luminosa ao longo do corte (piso + parede de fundo + teto)
  const ROOM_W = 12.0;
  const ROOM_H = 4.05;
  const ROOM_D = 10.2;
  const BACK_Z = -4.25;
  const FRONT_Z = 4.65;

  const diagLineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
    })
  );
  const diagGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );

  const seamGroup = new THREE.Group();
  seamGroup.name = 'menu_diagonal_seam_group';

  // Calcula x onde o plano x - 0.17*y + 0.085*z = offset * normalLen cruza (y, z)
  const normalLen = Math.hypot(1.0, -0.17, 0.085);
  const exactCutX = (y: number, z: number, offset: number) =>
    offset * normalLen + 0.17 * y - 0.085 * z;

  const createSeamSegment = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    radius = 0.011,
    glowRadius = 0.028
  ) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius, radius, len, 10)),
      diagLineMat
    );
    const glow = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(glowRadius, glowRadius, len, 10)),
      diagGlowMat
    );
    const seg = new THREE.Group();
    seg.position.copy(mid);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    seg.add(glow, core);
    return seg;
  };

  let floorSeamObj: THREE.Group | null = null;
  let backWallSeamObj: THREE.Group | null = null;
  let ceilingSeamObj: THREE.Group | null = null;

  const rebuildSeamLines = (offset: number) => {
    if (floorSeamObj) {
      seamGroup.remove(floorSeamObj);
    }
    if (backWallSeamObj) {
      seamGroup.remove(backWallSeamObj);
    }
    if (ceilingSeamObj) {
      seamGroup.remove(ceilingSeamObj);
    }
    const xFront = exactCutX(0.005, FRONT_Z, offset);
    const xBackFloor = exactCutX(0.005, BACK_Z, offset);
    const xBackTop = exactCutX(ROOM_H - 0.01, BACK_Z, offset);
    const xCeilFront = exactCutX(ROOM_H - 0.01, FRONT_Z, offset);

    floorSeamObj = createSeamSegment(
      new THREE.Vector3(xFront, 0.006, FRONT_Z),
      new THREE.Vector3(xBackFloor, 0.006, BACK_Z),
      0.011,
      0.032
    );
    backWallSeamObj = createSeamSegment(
      new THREE.Vector3(xBackFloor, 0.006, BACK_Z + 0.012),
      new THREE.Vector3(xBackTop, ROOM_H - 0.01, BACK_Z + 0.012),
      0.012,
      0.034
    );
    ceilingSeamObj = createSeamSegment(
      new THREE.Vector3(xBackTop, ROOM_H - 0.012, BACK_Z),
      new THREE.Vector3(xCeilFront, ROOM_H - 0.012, FRONT_Z),
      0.011,
      0.030
    );
    seamGroup.add(floorSeamObj, backWallSeamObj, ceilingSeamObj);
  };
  rebuildSeamLines(currentCutOffset);
  menuStageGroup.add(seamGroup);

  // ===========================================================================
  // 1. ILUMINAÇÃO DUAL-TONE DE CONTRASTE (OFICINA FRIA ESQ vs SHOWROOM QUENTE DIR)
  // ===========================================================================
  const menuAmbient = new THREE.AmbientLight(0xf8fafc, 0.56);
  menuStageGroup.add(menuAmbient);

  // Luz fria/natural de oficina pela esquerda (porta da garagem)
  const workshopCoolDir = new THREE.DirectionalLight(0xcbe2ff, 1.55);
  workshopCoolDir.position.set(-5.8, 3.6, 2.2);
  workshopCoolDir.target.position.set(-1.5, 0.4, 0.0);
  menuStageGroup.add(workshopCoolDir, workshopCoolDir.target);

  const workshopFluorescentPoint = new THREE.PointLight(0xdbeafe, 1.45, 11);
  workshopFluorescentPoint.position.set(-2.5, 3.55, -0.6);
  menuStageGroup.add(workshopFluorescentPoint);

  // Luz solar quente e intensa entrando pela janela grande da direita (showroom)
  const showroomSunDir = new THREE.DirectionalLight(0xffe6c2, 2.55);
  showroomSunDir.position.set(6.4, 4.1, 1.6);
  showroomSunDir.target.position.set(0.1, 0.6, 0.2);
  showroomSunDir.castShadow = true;
  showroomSunDir.shadow.mapSize.set(1024, 1024);
  showroomSunDir.shadow.camera.near = 0.5;
  showroomSunDir.shadow.camera.far = 22;
  showroomSunDir.shadow.camera.left = -6.5;
  showroomSunDir.shadow.camera.right = 6.5;
  showroomSunDir.shadow.camera.top = 5.5;
  showroomSunDir.shadow.camera.bottom = -4.5;
  showroomSunDir.shadow.bias = -0.0005;
  menuStageGroup.add(showroomSunDir, showroomSunDir.target);

  // Luz quente das sancas de LED modernas no teto direito + Spots direcionais
  const showroomCovePoint = new THREE.PointLight(0xfff1d6, 2.05, 13);
  showroomCovePoint.position.set(2.35, 3.62, -0.8);
  menuStageGroup.add(showroomCovePoint);

  const showroomCoveSpot = new THREE.SpotLight(0xfff3dc, 3.6, 12, Math.PI * 0.38, 0.72, 1.4);
  showroomCoveSpot.position.set(1.75, ROOM_H - 0.14, -1.15);
  showroomCoveSpot.target.position.set(1.75, 0.0, -0.75);
  menuStageGroup.add(showroomCoveSpot, showroomCoveSpot.target);

  const windowSunSpot = new THREE.SpotLight(0xffe9c8, 4.4, 14, Math.PI * 0.42, 0.68, 1.3);
  windowSunSpot.position.set(4.55, 2.35, 0.65);
  windowSunSpot.target.position.set(0.85, 0.0, 0.35);
  menuStageGroup.add(windowSunSpot, windowSunSpot.target);

  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const ceilingCoveRectLight = new THREE.RectAreaLight(0xfff2dc, 3.4, 3.3, 3.4);
    ceilingCoveRectLight.position.set(1.75, ROOM_H - 0.11, -1.2);
    ceilingCoveRectLight.lookAt(1.75, 0.0, -1.2);
    menuStageGroup.add(ceilingCoveRectLight);

    const windowRectLight = new THREE.RectAreaLight(0xfff6e3, 4.2, 2.55, 1.85);
    windowRectLight.position.set(4.72, 2.25, 0.65);
    windowRectLight.lookAt(0.6, 0.3, 0.25);
    menuStageGroup.add(windowRectLight);
  }

  // Rim light frontal sutil para destacar contorno e sorriso do Paulão no centro
  const heroKeyLight = new THREE.DirectionalLight(0xfffaf2, 0.98);
  heroKeyLight.position.set(-0.45, 2.2, 4.65);
  heroKeyLight.target.position.set(-0.08, 1.05, 0.38);
  menuStageGroup.add(heroKeyLight, heroKeyLight.target);

  // ===========================================================================
  // 2. LADO ESQUERDO ("ANTES" — OFICINA / CERÂMICA 40x40cm ENCARDIDA + PROPS)
  // ===========================================================================
  const leftWorkshopGroup = new THREE.Group();
  leftWorkshopGroup.name = 'menu_left_workshop_group';
  menuStageGroup.add(leftWorkshopGroup);

  // Escala exata de 40x40cm por placa cerâmica (4 placas por ciclo = 1.60m/repetição)
  const TILE_REPEAT_U = ROOM_W / 1.6; // 7.5
  const TILE_REPEAT_V = ROOM_D / 1.6; // 6.375

  const oldTileMap = trackTex(generateOldTileTexture());
  oldTileMap.repeat.set(TILE_REPEAT_U, TILE_REPEAT_V);
  oldTileMap.wrapS = THREE.RepeatWrapping;
  oldTileMap.wrapT = THREE.RepeatWrapping;
  oldTileMap.anisotropy = 16;

  const oldTileRough = trackTex(generateOldTileRoughnessTexture());
  oldTileRough.repeat.set(TILE_REPEAT_U, TILE_REPEAT_V);
  oldTileRough.wrapS = THREE.RepeatWrapping;
  oldTileRough.wrapT = THREE.RepeatWrapping;

  const oldTileNormal = trackTex(generateOldTileNormalTexture());
  oldTileNormal.repeat.set(TILE_REPEAT_U, TILE_REPEAT_V);
  oldTileNormal.wrapS = THREE.RepeatWrapping;
  oldTileNormal.wrapT = THREE.RepeatWrapping;

  const workshopFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b9198,
      map: oldTileMap,
      roughnessMap: oldTileRough,
      normalMap: oldTileNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.88,
      metalness: 0.04,
      clippingPlanes: [leftWorkshopPlane],
      clipShadows: true,
    })
  );

  const workshopFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    workshopFloorMat
  );
  workshopFloor.rotation.x = -Math.PI / 2;
  workshopFloor.position.set(0, 0, (BACK_Z + FRONT_Z) * 0.5);
  workshopFloor.receiveShadow = true;
  leftWorkshopGroup.add(workshopFloor);

  // Manchas orgânicas de óleo e gordura encrostada no lado esquerdo da oficina
  const greasePool = createOrganicGreaseStainPool(5);
  greasePool.forEach((v) => {
    trackTex(v.greaseMap);
    trackTex(v.foamMap);
  });
  const greasePositions: Array<[number, number, number, number, number]> = [
    [-1.42, 1.38, 1.48, 0.32, 0.88],
    [-2.62, 1.68, 1.26, 2.10, 0.84],
    [-2.48, 0.32, 1.18, 1.40, 0.82],
    [-0.92, -0.78, 1.05, 2.25, 0.84],
    [-2.14, -1.68, 1.35, 0.82, 0.80],
    [-1.12, 2.15, 1.12, 1.75, 0.85],
    [-3.15, -0.72, 1.28, 0.55, 0.78],
  ];
  greasePositions.forEach(([gx, gz, gSize, gRot, gOpacity], idx) => {
    const variant = greasePool[idx % greasePool.length];
    const gMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: variant.greaseMap,
        transparent: true,
        opacity: gOpacity,
        roughness: 0.28,
        metalness: 0.08,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        clippingPlanes: [leftWorkshopPlane],
      })
    );
    const gMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(gSize, gSize)), gMat);
    gMesh.rotation.x = -Math.PI / 2;
    gMesh.rotation.z = gRot;
    gMesh.position.set(gx, 0.0025, gz);
    leftWorkshopGroup.add(gMesh);
  });

  // Poça úmida espelhada no piso esquerdo sob o jato da Vapo
  const puddleCanvas = document.createElement('canvas');
  puddleCanvas.width = 256;
  puddleCanvas.height = 256;
  const pCtx = puddleCanvas.getContext('2d');
  if (pCtx) {
    pCtx.clearRect(0, 0, 256, 256);
    const grad = pCtx.createRadialGradient(128, 128, 14, 128, 128, 120);
    grad.addColorStop(0, 'rgba(30, 41, 59, 0.72)');
    grad.addColorStop(0.58, 'rgba(51, 65, 85, 0.56)');
    grad.addColorStop(0.84, 'rgba(71, 85, 105, 0.28)');
    grad.addColorStop(1, 'rgba(71, 85, 105, 0.0)');
    pCtx.fillStyle = grad;
    pCtx.beginPath();
    pCtx.moveTo(40, 124);
    pCtx.bezierCurveTo(45, 58, 108, 36, 168, 56);
    pCtx.bezierCurveTo(222, 74, 224, 152, 184, 194);
    pCtx.bezierCurveTo(136, 228, 42, 206, 40, 124);
    pCtx.closePath();
    pCtx.fill();
  }
  const puddleTex = trackTex(new THREE.CanvasTexture(puddleCanvas));
  puddleTex.colorSpace = THREE.SRGBColorSpace;
  const puddleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      map: puddleTex,
      transparent: true,
      opacity: 0.88,
      roughness: 0.03,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 1.0,
      depthWrite: false,
      clippingPlanes: [leftWorkshopPlane],
    })
  );
  const workshopPuddle = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.15, 1.75)),
    puddleMat
  );
  workshopPuddle.rotation.x = -Math.PI / 2;
  workshopPuddle.rotation.z = -0.22;
  workshopPuddle.position.set(-2.35, 0.003, 0.92);
  leftWorkshopGroup.add(workshopPuddle);

  // Paredes e teto de concreto industrial envelhecido (Lado Esquerdo)
  const concreteCanvas = document.createElement('canvas');
  concreteCanvas.width = 512;
  concreteCanvas.height = 512;
  const cCtx = concreteCanvas.getContext('2d');
  if (cCtx) {
    cCtx.fillStyle = '#6f757c';
    cCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      const shade = 82 + ((i * 37) % 44);
      cCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.22)`;
      cCtx.fillRect((i * 73) % 512, (i * 113) % 512, 18 + (i % 26), 14 + ((i * 5) % 24));
    }
    // Marcas verticais sutis de umidade próxima ao rodapé
    const dampGrad = cCtx.createLinearGradient(0, 390, 0, 512);
    dampGrad.addColorStop(0, 'rgba(30, 34, 38, 0)');
    dampGrad.addColorStop(1, 'rgba(28, 32, 36, 0.42)');
    cCtx.fillStyle = dampGrad;
    cCtx.fillRect(0, 390, 512, 122);
  }
  const concreteTex = trackTex(new THREE.CanvasTexture(concreteCanvas));
  concreteTex.colorSpace = THREE.SRGBColorSpace;
  concreteTex.wrapS = THREE.RepeatWrapping;
  concreteTex.wrapT = THREE.RepeatWrapping;
  concreteTex.repeat.set(2.4, 1.5);

  const concreteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa1a7ad,
      map: concreteTex,
      roughness: 0.92,
      metalness: 0.03,
      clippingPlanes: [leftWorkshopPlane],
    })
  );
  const concreteCeilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x697077,
      map: concreteTex,
      roughness: 0.94,
      metalness: 0.02,
      clippingPlanes: [leftWorkshopPlane],
    })
  );

  const leftBackWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)),
    concreteWallMat
  );
  leftBackWall.position.set(0, ROOM_H * 0.5, BACK_Z);
  leftBackWall.receiveShadow = true;
  leftWorkshopGroup.add(leftBackWall);

  const leftCeiling = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    concreteCeilMat
  );
  leftCeiling.rotation.x = Math.PI / 2;
  leftCeiling.position.set(0, ROOM_H, (BACK_Z + FRONT_Z) * 0.5);
  leftWorkshopGroup.add(leftCeiling);

  // Parede esquerda da oficina + Porta de garagem basculante com vidros superiores
  const leftSideWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)),
    concreteWallMat
  );
  leftSideWall.rotation.y = Math.PI / 2;
  leftSideWall.position.set(-4.85, ROOM_H * 0.5, (BACK_Z + FRONT_Z) * 0.5);
  leftWorkshopGroup.add(leftSideWall);

  const garageDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c646d,
      roughness: 0.72,
      metalness: 0.28,
    })
  );
  const garageDoorFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x333940,
      roughness: 0.65,
      metalness: 0.35,
    })
  );
  const frostedWindowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
    })
  );

  const garageDoorGroup = new THREE.Group();
  garageDoorGroup.position.set(-4.78, 0, -0.35);
  for (let slat = 0; slat < 6; slat++) {
    const panel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.38, 4.4)),
      garageDoorMat
    );
    panel.position.set(0, 0.21 + slat * 0.41, 0);
    garageDoorGroup.add(panel);
  }
  const topTransomBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.52, 4.45)),
    garageDoorFrameMat
  );
  topTransomBar.position.set(0, 2.74, 0);
  garageDoorGroup.add(topTransomBar);
  for (let w = -1; w <= 1; w++) {
    const glassPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.125, 0.36, 1.24)),
      frostedWindowMat
    );
    glassPane.position.set(0, 2.74, w * 1.42);
    garageDoorGroup.add(glassPane);
  }
  leftWorkshopGroup.add(garageDoorGroup);

  // Luminária fluorescente simples no teto da oficina
  const fluoHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 0.06, 0.16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }))
  );
  fluoHousing.position.set(-1.65, ROOM_H - 0.04, -1.85);
  const fluoTube = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.03, 0.10)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf0f9ff,
        emissive: 0xdbeafe,
        emissiveIntensity: 1.5,
      })
    )
  );
  fluoTube.position.set(-1.65, ROOM_H - 0.07, -1.85);
  leftWorkshopGroup.add(fluoHousing, fluoTube);

  // Fiação aparente industrial (conduítes metálicos/PVC escuros, caixas de passagem e tomadas na parede de concreto)
  const conduitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x272b30,
      roughness: 0.56,
      metalness: 0.42,
      clippingPlanes: [leftWorkshopPlane],
    })
  );
  const junctionBoxMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.48,
      metalness: 0.55,
      clippingPlanes: [leftWorkshopPlane],
    })
  );

  // Eletroduto horizontal superior + descidas para caixas de tomada na parede de fundo
  const hConduitBack = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 4.4, 10)),
    conduitMat
  );
  hConduitBack.rotation.z = Math.PI / 2;
  hConduitBack.position.set(-2.35, 3.32, BACK_Z + 0.035);
  leftWorkshopGroup.add(hConduitBack);

  const conduitDrops: Array<[number, number, number]> = [
    [-2.78, 1.35, 1.98],
    [-1.48, 1.55, 1.78],
  ];
  for (const [cx, bottomY, len] of conduitDrops) {
    const vPipe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.012, len, 10)),
      conduitMat
    );
    vPipe.position.set(cx, bottomY + len * 0.5, BACK_Z + 0.035);
    const jBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.055)),
      junctionBoxMat
    );
    jBox.position.set(cx, bottomY, BACK_Z + 0.038);
    const outletPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.075, 0.10, 0.062)),
      conduitMat
    );
    outletPlate.position.set(cx, bottomY, BACK_Z + 0.042);
    leftWorkshopGroup.add(vPipe, jBox, outletPlate);
  }

  // Conduíte lateral esquerdo ligando a luminária do teto à caixa elétrica junto à porta da garagem
  const sideConduit = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 2.35, 10)),
    conduitMat
  );
  sideConduit.position.set(-4.81, 2.25, -3.15);
  const sideJBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.16, 0.12)),
    junctionBoxMat
  );
  sideJBox.position.set(-4.80, 1.25, -3.15);
  leftWorkshopGroup.add(sideConduit, sideJBox);

  // --- PROPS DA OFICINA (ESQUERDA) ---
  // 1) Lavadora de Alta Pressão (Vapo) Amarela + Lança jorrando jato de água na poça
  const vapoMachine = createPressureWasher3D();
  vapoMachine.position.set(-2.95, 0, 0.45);
  vapoMachine.rotation.y = 0.72;
  vapoMachine.scale.setScalar(1.22);
  leftWorkshopGroup.add(vapoMachine);

  // Mangueira preta curva conectando a Vapo à lança apontada para a poça
  const hoseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78, metalness: 0.08 })
  );
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.78, 0.12, 0.60),
    new THREE.Vector3(-3.35, 0.04, 0.78),
    new THREE.Vector3(-3.28, 0.03, 1.32),
    new THREE.Vector3(-2.70, 0.08, 1.25),
    new THREE.Vector3(-2.48, 0.34, 0.88),
  ]);
  const vapoHoseMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(hoseCurve, 28, 0.014, 10, false)),
    hoseMat
  );
  vapoHoseMesh.castShadow = true;
  leftWorkshopGroup.add(vapoHoseMesh);

  // Lança/pistola de alta pressão apoiada inclinando sobre a Vapo e mirando a poça úmida
  const vapoGunGroup = new THREE.Group();
  vapoGunGroup.position.set(-2.52, 0.36, 0.86);
  vapoGunGroup.rotation.set(0.46, 0.92, 0.06);
  const gunHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.14, 0.05)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }))
  );
  const gunWand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.56, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 }))
  );
  gunWand.rotation.x = Math.PI / 2;
  gunWand.position.set(0, 0.05, 0.28);
  vapoGunGroup.add(gunHandle, gunWand);
  leftWorkshopGroup.add(vapoGunGroup);

  // Jato de água pressurizado em leque branco saindo da lança até a poça
  const jetFanMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const jetFanMesh = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.16, 0.62, 16, 1, true)),
    jetFanMat
  );
  jetFanMesh.position.set(-2.12, 0.12, 1.05);
  jetFanMesh.rotation.set(1.12, 0.2, -0.95);
  leftWorkshopGroup.add(jetFanMesh);

  // 2) Balde de Obra Metálico (galvanizado)
  const metalBucketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      metalness: 0.72,
      roughness: 0.38,
    })
  );
  const metalBucketGroup = new THREE.Group();
  metalBucketGroup.position.set(-1.68, 0, 0.38);
  const bucketShell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.185, 0.142, 0.34, 24, 1, true)),
    metalBucketMat
  );
  bucketShell.position.y = 0.17;
  bucketShell.castShadow = true;
  const bucketBottom = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.142, 24)),
    metalBucketMat
  );
  bucketBottom.rotation.x = -Math.PI / 2;
  bucketBottom.position.y = 0.004;
  const bucketRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.186, 0.008, 10, 24)),
    metalBucketMat
  );
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.y = 0.34;
  const bucketWaterSurface = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.165, 22)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x334155,
        roughness: 0.06,
        clearcoat: 1.0,
      })
    )
  );
  bucketWaterSurface.rotation.x = -Math.PI / 2;
  bucketWaterSurface.position.y = 0.24;
  const bucketHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.19, 0.005, 8, 22, Math.PI)),
    metalBucketMat
  );
  bucketHandle.position.set(0, 0.33, 0);
  bucketHandle.rotation.x = 0.95;
  metalBucketGroup.add(bucketShell, bucketBottom, bucketRim, bucketWaterSurface, bucketHandle);
  leftWorkshopGroup.add(metalBucketGroup);

  // 3) Rodo de Borracha encostado/apoiado na oficina à esquerda do Paulão
  const squeegeeGroup = new THREE.Group();
  squeegeeGroup.position.set(-1.02, 0, -0.35);
  squeegeeGroup.rotation.set(-0.20, 0.38, -0.22);
  const sqRubberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.82 }));
  const sqFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 }));
  const sqPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.28 }));
  const sqHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.055, 0.035)), sqFrameMat);
  sqHead.position.y = 0.045;
  sqHead.castShadow = true;
  const sqBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.535, 0.036, 0.016)), sqRubberMat);
  sqBlade.position.y = 0.018;
  const sqShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.48, 14)), sqPoleMat);
  sqShaft.position.y = 0.78;
  sqShaft.castShadow = true;
  squeegeeGroup.add(sqHead, sqBlade, sqShaft);
  leftWorkshopGroup.add(squeegeeGroup);

  // 4) Aspirador Industrial Amarelo/Preto ao fundo da oficina + balde laranja + mangueira pendurada
  const vacGroup = new THREE.Group();
  vacGroup.position.set(-2.38, 0, -2.15);
  vacGroup.rotation.y = 0.42;
  const vacDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 }));
  const vacYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 }));
  const vacSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 }));

  const vacBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.07, 24)), vacDarkMat);
  vacBase.position.y = 0.055;
  const vacDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.40, 24)), vacSteelMat);
  vacDrum.position.y = 0.28;
  vacDrum.castShadow = true;
  const vacYellowHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 24)), vacYellowMat);
  vacYellowHead.position.y = 0.56;
  vacYellowHead.castShadow = true;
  const vacCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.17, 0.06, 20)), vacDarkMat);
  vacCap.position.y = 0.66;
  const vacHoseLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.21, 0.32, 0.04),
    new THREE.Vector3(0.36, 0.22, 0.16),
    new THREE.Vector3(0.45, 0.04, 0.05),
    new THREE.Vector3(0.38, 0.04, -0.20),
  ]);
  const vacHose = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(vacHoseLoopCurve, 18, 0.018, 10, false)),
    hoseMat
  );
  vacGroup.add(vacBase, vacDrum, vacYellowHead, vacCap, vacHose);
  leftWorkshopGroup.add(vacGroup);

  // Mangueira enrolada pendurada na parede de concreto ao fundo esquerdo
  const wallHoseCoil = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.024, 12, 28)),
    hoseMat
  );
  wallHoseCoil.position.set(-3.45, 1.72, BACK_Z + 0.06);
  const wallHoseCoil2 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.20, 0.022, 12, 26)),
    hoseMat
  );
  wallHoseCoil2.position.set(-3.45, 1.72, BACK_Z + 0.09);
  leftWorkshopGroup.add(wallHoseCoil, wallHoseCoil2);

  // Balde laranja industrial encostado na parede do fundo esquerdo
  const orangeShopBucket = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.17, 0.14, 0.36, 20)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 }))
  );
  orangeShopBucket.position.set(-3.38, 0.18, -3.55);
  orangeShopBucket.castShadow = true;
  leftWorkshopGroup.add(orangeShopBucket);

  // ===========================================================================
  // 3. LADO DIREITO ("DEPOIS" — SHOWROOM LUXUOSO + PORCELANATO ULTRAESPELHADO)
  // ===========================================================================
  const rightShowroomGroup = new THREE.Group();
  rightShowroomGroup.name = 'menu_right_showroom_group';
  menuStageGroup.add(rightShowroomGroup);

  // Textura padrão do showroom: porcelanato líquido branco puro perolado com veios cinza-platinados delicados
  const showroomPearlMarbleTex = trackTex(
    generateMarbleTexture(
      '#ffffff',
      'rgba(148, 163, 184, 0.24)',
      'rgba(203, 213, 225, 0.22)'
    )
  );
  showroomPearlMarbleTex.anisotropy = 16;

  // Materiais de arquitetura do showroom (também renderizados para o CubeMap estático de reflexos reais no piso!)
  const brickTex = trackTex(generateIndustrialBrickWallTexture());
  brickTex.wrapS = THREE.RepeatWrapping;
  brickTex.wrapT = THREE.RepeatWrapping;
  brickTex.repeat.set(3.2, 1.6);

  const brickWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8a88c,
      map: brickTex,
      roughness: 0.78,
      metalness: 0.02,
      clippingPlanes: [rightShowroomPlane],
    })
  );

  const backBrickWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)),
    brickWallMat
  );
  backBrickWall.position.set(0, ROOM_H * 0.5, BACK_Z);
  backBrickWall.receiveShadow = true;
  rightShowroomGroup.add(backBrickWall);

  // Teto moderno em gesso branco com sancas de LED embutidas iluminadas
  const gypsumCeilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.55,
      metalness: 0.05,
      clippingPlanes: [rightShowroomPlane],
    })
  );
  const recessedCoveCeilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.35,
      clippingPlanes: [rightShowroomPlane],
    })
  );
  const ledCoveEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xffedd5,
      emissiveIntensity: 2.65,
      clippingPlanes: [rightShowroomPlane],
    })
  );

  const showroomCeiling = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    gypsumCeilingMat
  );
  showroomCeiling.rotation.x = Math.PI / 2;
  showroomCeiling.position.set(0, ROOM_H, (BACK_Z + FRONT_Z) * 0.5);
  rightShowroomGroup.add(showroomCeiling);

  // Sanca retangular embutida com faixas LED quentes refletindo nitidamente no porcelanato
  const coveTray = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.45, 0.08, 3.6)),
    recessedCoveCeilingMat
  );
  coveTray.position.set(1.75, ROOM_H - 0.04, -1.2);
  rightShowroomGroup.add(coveTray);

  const coveLedLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.04, 3.45)),
    ledCoveEmissiveMat
  );
  coveLedLeft.position.set(0.08, ROOM_H - 0.08, -1.2);
  const coveLedRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.04, 3.45)),
    ledCoveEmissiveMat
  );
  coveLedRight.position.set(3.42, ROOM_H - 0.08, -1.2);
  const coveLedBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.40, 0.04, 0.06)),
    ledCoveEmissiveMat
  );
  coveLedBack.position.set(1.75, ROOM_H - 0.08, -2.92);
  const coveLedFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.40, 0.04, 0.06)),
    ledCoveEmissiveMat
  );
  coveLedFront.position.set(1.75, ROOM_H - 0.08, 0.52);
  rightShowroomGroup.add(coveLedLeft, coveLedRight, coveLedBack, coveLedFront);

  // Painel ripado de madeira quente na parede direita e transição do teto
  const woodSlatsTex = trackTex(generateWoodSlatsTexture());
  woodSlatsTex.wrapS = THREE.RepeatWrapping;
  woodSlatsTex.wrapT = THREE.RepeatWrapping;
  woodSlatsTex.repeat.set(2.5, 1.4);

  const slatWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa47148,
      map: woodSlatsTex,
      roughness: 0.46,
      metalness: 0.05,
    })
  );
  const slatBackingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.82 })
  );
  const slat3DMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9c663b, roughness: 0.42, metalness: 0.04 })
  );

  // Painel ripado vertical no fundo direito (ao lado dos armários de ferramentas)
  const rightCornerSlatWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.3, ROOM_H, 0.06)),
    slatBackingMat
  );
  rightCornerSlatWall.position.set(3.75, ROOM_H * 0.5, BACK_Z + 0.04);
  rightShowroomGroup.add(rightCornerSlatWall);

  for (let s = 0; s < 22; s++) {
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.052, ROOM_H - 0.05, 0.045)),
      slat3DMat
    );
    slat.position.set(2.68 + s * 0.102, ROOM_H * 0.5, BACK_Z + 0.08);
    slat.castShadow = true;
    rightShowroomGroup.add(slat);
  }

  // Parede direita com painel ripado + janela ampla iluminada pelo sol
  const rightSideWallBase = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)),
    brickWallMat
  );
  rightSideWallBase.rotation.y = -Math.PI / 2;
  rightSideWallBase.position.set(4.85, ROOM_H * 0.5, (BACK_Z + FRONT_Z) * 0.5);
  rightShowroomGroup.add(rightSideWallBase);

  const rightWoodPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, ROOM_H, 3.6)),
    slatWallMat
  );
  rightWoodPanel.position.set(4.81, ROOM_H * 0.5, -2.4);
  rightShowroomGroup.add(rightWoodPanel);

  // Janela ensolarada na parede direita lançando luz natural quente
  const winFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 })
  );
  const winGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  const showroomWindow = new THREE.Group();
  showroomWindow.position.set(4.80, 2.25, 0.65);
  const winGlowPane = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 1.95, 2.65)),
    winGlowMat
  );
  showroomWindow.add(winGlowPane);
  for (const mulZ of [-1.32, -0.44, 0.44, 1.32]) {
    const mullionV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 2.02, 0.055)),
      winFrameMat
    );
    mullionV.position.set(0, 0, mulZ);
    showroomWindow.add(mullionV);
  }
  for (const mulY of [-0.98, 0, 0.98]) {
    const mullionH = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.055, 2.70)),
      winFrameMat
    );
    mullionH.position.set(0, mulY, 0);
    showroomWindow.add(mullionH);
  }
  rightShowroomGroup.add(showroomWindow);

  // Bancada/armários cinza escuros + painel pegboard de ferramentas na parede de tijolos direita
  const cabMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.45 })
  );
  const benchWoodTopMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2956b, roughness: 0.52 })
  );
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(1.42, 0, BACK_Z + 0.36);

  // Armários inferiores
  const lowerCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.88, 0.62)), cabMat);
  lowerCab.position.set(0, 0.44, 0);
  lowerCab.castShadow = true;
  lowerCab.receiveShadow = true;
  const woodTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.20, 0.05, 0.66)), benchWoodTopMat);
  woodTop.position.set(0, 0.90, 0);
  // Armários superiores suspensos
  const upperCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.56, 0.42)), cabMat);
  upperCab.position.set(0, 2.26, -0.10);
  upperCab.castShadow = true;
  // Pegboard com ferramentas alinhadas
  const pegboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.10, 0.92, 0.04)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }))
  );
  pegboard.position.set(0, 1.48, -0.28);
  const toolChromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.22 })
  );
  for (let t = 0; t < 7; t++) {
    const toolBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.035, 0.22 + (t % 3) * 0.06, 0.025)),
      toolChromeMat
    );
    toolBar.position.set(-0.78 + t * 0.25, 1.46, -0.24);
    cabinetGroup.add(toolBar);
  }
  // Faixa LED quente sob os armários superiores
  const underCabLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.02, 0.025, 0.04)),
    ledCoveEmissiveMat
  );
  underCabLed.position.set(0, 1.97, -0.05);
  cabinetGroup.add(lowerCab, woodTop, upperCab, pegboard, underCabLed);
  rightShowroomGroup.add(cabinetGroup);

  // Trilho preto com spots direcionais no teto acima da bancada
  const trackRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.0, 0.035, 0.05)),
    winFrameMat
  );
  trackRail.position.set(1.42, ROOM_H - 0.10, BACK_Z + 0.62);
  rightShowroomGroup.add(trackRail);
  for (let sp = -1; sp <= 1; sp++) {
    const spotCan = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.11, 14)),
      winFrameMat
    );
    spotCan.position.set(1.42 + sp * 0.65, ROOM_H - 0.17, BACK_Z + 0.62);
    spotCan.rotation.x = -0.35;
    rightShowroomGroup.add(spotCan);
  }

  // Carrinho/gaveteiro metálico de ferramentas junto à janela direita + planta em vaso
  const chestGroup = new THREE.Group();
  chestGroup.position.set(4.18, 0, 0.72);
  const chestBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.92, 1.38)),
    cabMat
  );
  chestBody.position.y = 0.54;
  chestBody.castShadow = true;
  const chestTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.72, 0.05, 1.42)),
    benchWoodTopMat
  );
  chestTop.position.y = 1.02;
  chestGroup.add(chestBody, chestTop);
  rightShowroomGroup.add(chestGroup);

  // Vaso decorativo com folhagem verde exuberante no canto direito
  const plantGroup = new THREE.Group();
  plantGroup.position.set(3.85, 0, -2.55);
  const potMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 20)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 }))
  );
  potMesh.position.y = 0.21;
  potMesh.castShadow = true;
  plantGroup.add(potMesh);
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f7d32,
      roughness: 0.36,
      side: THREE.DoubleSide,
    })
  );
  for (let l = 0; l < 12; l++) {
    const ang = (l / 12) * Math.PI * 2;
    const leaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.76, 5)), leafMat);
    leaf.position.set(Math.cos(ang) * 0.16, 0.72 + (l % 3) * 0.12, Math.sin(ang) * 0.16);
    leaf.rotation.set(Math.sin(ang) * 0.58, ang, -Math.cos(ang) * 0.58);
    leaf.castShadow = true;
    plantGroup.add(leaf);
  }
  rightShowroomGroup.add(plantGroup);

  // Gera Environment Map local a partir da arquitetura do showroom (captura LEDs, janela, ripado e tijolos!)
  let showroomEnvMap: THREE.Texture | null = null;
  try {
    const pmremGen = new THREE.PMREMGenerator(renderer);
    pmremGen.compileEquirectangularShader();
    const reflectionProbeScene = new THREE.Scene();
    reflectionProbeScene.background = new THREE.Color(0xf8f3eb);
    const probeShowroom = rightShowroomGroup.clone();
    // Remove clippingPlanes no probe para capturar todo o showroom para o reflexo espelhado do piso
    probeShowroom.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => {
            const c = m.clone();
            c.clippingPlanes = null;
            return c;
          });
        } else {
          const c = mesh.material.clone();
          c.clippingPlanes = null;
          mesh.material = c;
        }
      }
    });
    const probeLight = new THREE.AmbientLight(0xfff7ed, 1.5);
    const probeCove = new THREE.PointLight(0xfff1d6, 2.6, 15);
    probeCove.position.set(1.8, 3.5, -1.0);
    reflectionProbeScene.add(probeShowroom, probeLight, probeCove);
    const pmremTarget = pmremGen.fromScene(reflectionProbeScene, 0.012);
    showroomEnvMap = trackTex(pmremTarget.texture);
    pmremGen.dispose();
  } catch {
    showroomEnvMap = null;
  }

  // Espelho Planar Real (Reflector) recortado pelo corte diagonal sob o porcelanato líquido branco
  const clippedReflectorShader = {
    name: 'ClippedShowroomReflectorShader',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      #include <common>
      #include <clipping_planes_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      void main() {
        vUv = textureMatrix * vec4( position, 1.0 );
        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform sampler2D tDiffuse;
      varying vec4 vUv;
      #include <clipping_planes_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        #include <logdepthbuf_fragment>
        vec4 base = texture2DProj( tDiffuse, vUv );
        gl_FragColor = vec4( base.rgb * color, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  };

  const showroomReflectorGeo = trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D));
  const reflectorTexRes = isSoftwareGl ? 256 : 1024;
  const showroomReflector = new Reflector(showroomReflectorGeo, {
    clipBias: 0.003,
    textureWidth: reflectorTexRes,
    textureHeight: reflectorTexRes,
    color: 0xf8fafc,
    multisample: isSoftwareGl ? 0 : 4,
    shader: clippedReflectorShader,
  });
  const reflectorMat = showroomReflector.material as THREE.ShaderMaterial;
  reflectorMat.clipping = true;
  reflectorMat.clippingPlanes = [rightShowroomPlane];
  showroomReflector.rotation.x = -Math.PI / 2;
  showroomReflector.position.set(0, 0.0006, (BACK_Z + FRONT_Z) * 0.5);
  rightShowroomGroup.add(showroomReflector);

  // Camada superior translúcida de Porcelanato Líquido Branco Puro com Clearcoat (deixa o reflexo real nítido transparecer!)
  const showroomFloorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: showroomPearlMarbleTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      roughness: 0.032,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      reflectivity: 1.0,
      ior: 1.56,
      envMap: showroomEnvMap,
      envMapIntensity: 2.25,
      clippingPlanes: [rightShowroomPlane],
      clipShadows: true,
    })
  );
  const showroomFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    showroomFloorMat
  );
  showroomFloor.rotation.x = -Math.PI / 2;
  showroomFloor.position.set(0, 0.0020, (BACK_Z + FRONT_Z) * 0.5);
  showroomFloor.receiveShadow = true;
  rightShowroomGroup.add(showroomFloor);

  // Brilho especular suave da luz da janela sobre o porcelanato branco
  const sunStreakCanvas = document.createElement('canvas');
  sunStreakCanvas.width = 512;
  sunStreakCanvas.height = 512;
  const sCtx = sunStreakCanvas.getContext('2d');
  if (sCtx) {
    sCtx.clearRect(0, 0, 512, 512);
    const sunGrad = sCtx.createLinearGradient(512, 120, 40, 420);
    sunGrad.addColorStop(0, 'rgba(255, 250, 240, 0.44)');
    sunGrad.addColorStop(0.45, 'rgba(255, 246, 224, 0.18)');
    sunGrad.addColorStop(1, 'rgba(255, 246, 224, 0.0)');
    sCtx.fillStyle = sunGrad;
    sCtx.fillRect(0, 0, 512, 512);
  }
  const sunStreakTex = trackTex(new THREE.CanvasTexture(sunStreakCanvas));
  sunStreakTex.colorSpace = THREE.SRGBColorSpace;
  const floorReflectionOverlay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.8, 6.4)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: sunStreakTex,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        clippingPlanes: [rightShowroomPlane],
      })
    )
  );
  floorReflectionOverlay.rotation.x = -Math.PI / 2;
  floorReflectionOverlay.position.set(1.95, 0.0028, 0.25);
  rightShowroomGroup.add(floorReflectionOverlay);

  const setMode = (mode: 'menu' | 'portfolio' | 'hidden') => {
    rootGroup.visible = mode !== 'hidden';
    menuStageGroup.visible = mode === 'menu';
    portfolioStage.group.visible = mode === 'portfolio';

    if (mode === 'menu') {
      syncClipPlanesOffset(DEFAULT_MENU_SPLIT_OFFSET);
      rebuildSeamLines(DEFAULT_MENU_SPLIT_OFFSET);
      seamGroup.visible = true;
      showroomFloorMat.color.setHex(0xffffff);
      showroomFloorMat.map = showroomPearlMarbleTex;
      showroomFloorMat.opacity = 0.56;
      showroomFloorMat.roughness = 0.032;
      showroomFloorMat.metalness = 0.08;
      showroomFloorMat.clearcoat = 1.0;
      showroomFloorMat.clearcoatRoughness = 0.015;
      showroomFloorMat.needsUpdate = true;
    }
  };

  const setPortfolioFinish = (
    finish: PorcelainFinish,
    marbleTextures: Record<string, THREE.CanvasTexture>
  ) => {
    portfolioStage.setFinish(finish, marbleTextures);
  };

  const setPortfolioWall = (
    wall: WallFinish,
    wallTextures: Record<string, THREE.CanvasTexture>
  ) => {
    portfolioStage.setWall(wall, wallTextures);
  };

  const setPortfolioSplitRatio = (ratio: number) => {
    portfolioStage.setSplitRatio(ratio);
  };

  const setPortfolioNightMode = (isNight: boolean) => {
    portfolioStage.setNightMode(isNight);
  };

  const setPortfolioLightingPreset = (preset: ShowroomLightingPreset) => {
    portfolioStage.setLightingPreset(preset);
  };

  const setPortfolioRoomPreset = (preset: ShowroomRoomPresetId) => {
    portfolioStage.setRoomPreset(preset);
  };

  const setPortfolioResinGloss = (gloss01: number) => {
    portfolioStage.setResinGlossLevel(gloss01);
  };

  const setPortfolioCustomTexture = (
    target: ShowroomCustomSurfaceTarget,
    settings: ShowroomCustomTextureSettings
  ) => {
    portfolioStage.setCustomSurfaceTexture(target, settings);
  };

  const update = (delta: number, elapsedTime: number) => {
    if (!rootGroup.visible) return;
    if (menuStageGroup.visible) {
      // Pulso sutil na névoa/jato da Vapo na oficina à esquerda (Menu Inicial)
      const pulse = 0.94 + Math.sin(elapsedTime * 28) * 0.06;
      jetFanMesh.scale.set(pulse, 1.0 + Math.cos(elapsedTime * 22) * 0.04, pulse);
      jetFanMat.opacity = 0.54 + Math.sin(elapsedTime * 24) * 0.08;
    }
    if (portfolioStage.group.visible) {
      portfolioStage.update(delta, elapsedTime);
    }
  };

  const dispose = () => {
    showroomReflector.dispose();
    portfolioStage.dispose();
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    group: rootGroup,
    setMode,
    setPortfolioFinish,
    setPortfolioWall,
    setPortfolioSplitRatio,
    setPortfolioNightMode,
    setPortfolioLightingPreset,
    setPortfolioRoomPreset,
    setPortfolioResinGloss,
    setPortfolioCustomTexture,
    update,
    dispose,
  };
}
