import * as THREE from 'three';

export type DisposableTrashKind =
  | 'empty_gallon_a'
  | 'empty_gallon_b'
  | 'empty_primer_gallon'
  | 'empty_degreaser_bottle'
  | 'empty_delivery_carton'
  | 'hardened_bucket_1'
  | 'hardened_bucket_2'
  | 'dirty_roller_consumable'
  | 'dirty_bucket_2';

export interface TrashBag200LState {
  discardedItems: DisposableTrashKind[];
  isTied: boolean;
  isCarried: boolean;
  isDepositedAtDoor: boolean;
  volume01: number;
  worldPos: { x: number; z: number; rotY: number };
}

export const TRASH_BAG_200L_COLOR_HEX = 0x16181c;
export const TRASH_BAG_200L_ROUGHNESS = 0.45;
export const TRASH_BAG_TIE_ITEM_THRESHOLD = 3;

export const TRASH_KIND_LABELS: Record<DisposableTrashKind, string> = {
  empty_gallon_a: 'Galão Vazio Comp. A',
  empty_gallon_b: 'Galão Vazio Comp. B',
  empty_primer_gallon: 'Galão Vazio de Primer',
  empty_degreaser_bottle: 'Borrifador Vazio de Desengraxante',
  empty_delivery_carton: 'Caixa de Papelão Vazia',
  hardened_bucket_1: 'Balde 1 com Resina Endurecida',
  hardened_bucket_2: 'Balde 2 com Resina Endurecida',
  dirty_roller_consumable: 'Refil Sujo do Rolo Fura-Bolhas',
  dirty_bucket_2: 'Balde 2 Sujo Usado',
};

export function createInitialTrashBagState(
  worldPos: { x: number; z: number; rotY: number } = { x: 0, z: 0, rotY: 0 }
): TrashBag200LState {
  return {
    discardedItems: [],
    isTied: false,
    isCarried: false,
    isDepositedAtDoor: false,
    volume01: 0,
    worldPos: { ...worldPos },
  };
}

export function computeTrashBagVolume01(itemCount: number): number {
  if (itemCount <= 0) return 0;
  return Math.max(0, Math.min(1, itemCount / 5));
}

export function computeTrashBagScale(volume01: number): { scaleXZ: number; scaleY: number } {
  const v = Math.max(0, Math.min(1, volume01));
  return {
    scaleXZ: Number((0.74 + v * 0.42).toFixed(4)),
    scaleY: Number((0.56 + v * 0.56).toFixed(4)),
  };
}

export function canTieTrashBag(
  state: Pick<TrashBag200LState, 'discardedItems' | 'isTied' | 'isCarried' | 'isDepositedAtDoor'>,
  isWorkCompleted: boolean
): boolean {
  if (state.isTied || state.isCarried || state.isDepositedAtDoor) return false;
  if (state.discardedItems.length >= TRASH_BAG_TIE_ITEM_THRESHOLD) return true;
  return isWorkCompleted && state.discardedItems.length >= 1;
}

export function discardItemIntoTrashBagState(
  state: TrashBag200LState,
  kind: DisposableTrashKind
): { accepted: boolean; reason?: string } {
  if (state.isTied || state.isCarried || state.isDepositedAtDoor) {
    return { accepted: false, reason: 'O Saco de Lixo 200L já foi fechado e amarrado.' };
  }
  state.discardedItems.push(kind);
  state.volume01 = computeTrashBagVolume01(state.discardedItems.length);
  return { accepted: true };
}

export function tieTrashBagState(
  state: TrashBag200LState,
  isWorkCompleted: boolean
): boolean {
  if (!canTieTrashBag(state, isWorkCompleted)) return false;
  state.isTied = true;
  return true;
}

export function computeTrashBagPlacement(
  _envId: string,
  supportArea: { minX: number; maxX: number; minZ: number; maxZ: number },
  tarpWorldBounds: { minX: number; maxX: number; minZ: number; maxZ: number }
): { x: number; z: number; rotY: number } {
  const marginWall = 0.46;
  const preferredRightX = tarpWorldBounds.maxX + 0.54;
  const fallbackLeftX = tarpWorldBounds.minX - 0.54;
  let x = preferredRightX;
  if (preferredRightX > supportArea.maxX - marginWall) {
    x = Math.max(supportArea.minX + marginWall, fallbackLeftX);
  } else {
    x = Math.min(supportArea.maxX - marginWall, preferredRightX);
  }
  const desiredZ = (tarpWorldBounds.minZ + tarpWorldBounds.maxZ) * 0.5 + 0.36;
  const z = Math.max(
    supportArea.minZ + 0.56,
    Math.min(supportArea.maxZ - 0.56, desiredZ)
  );
  return {
    x: Number(x.toFixed(3)),
    z: Number(z.toFixed(3)),
    rotY: -0.28,
  };
}

export interface TrashBag200LAssembly {
  root: THREE.Group;
  scaleGroup: THREE.Group;
  bodyMesh: THREE.Mesh;
  openMouthGroup: THREE.Group;
  tiedKnotGroup: THREE.Group;
  innerTrashPeekGroup: THREE.Group;
  hitboxMesh: THREE.Mesh;
}

/**
 * Constrói o modelo 3D realista de Saco de Lixo 200L Reforçado de Obra:
 * - Polietileno preto pesado (#16181c, roughness: 0.45) com dobras/vincos orgânicos
 * - Pivô centrado na base (y = 0)
 * - Boca aberta com aba dobrada para fora (openMouthGroup) + interior escuro
 * - Nó amarrado realista com orelhas de plástico torcidas (tiedKnotGroup)
 */
export function createTrashBag200L3D(namePrefix = 'trash_bag_200l'): TrashBag200LAssembly {
  const root = new THREE.Group();
  root.name = `${namePrefix}_root`;

  const scaleGroup = new THREE.Group();
  scaleGroup.name = `${namePrefix}_scale_group`;
  root.add(scaleGroup);

  const plasticMat = new THREE.MeshStandardMaterial({
    color: TRASH_BAG_200L_COLOR_HEX,
    roughness: TRASH_BAG_200L_ROUGHNESS,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // 1. Corpo principal esculpido (altura base 0.76m, raio médio ~0.27m — porte 200L robusto)
  const radSegs = 36;
  const heightSegs = 18;
  const bodyGeo = new THREE.CylinderGeometry(0.245, 0.285, 0.72, radSegs, heightSegs, true);
  bodyGeo.translate(0, 0.36, 0);
  const posAttr = bodyGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const h01 = Math.max(0, Math.min(1, y / 0.72));
    const angle = Math.atan2(z, x);

    // Barriga orgânica cheia no terço médio + estreitamento sutil próximo à boca
    const belly = Math.sin(h01 * Math.PI) * 0.036;
    // Dobras verticais/diagonais típicas de saco reforçado 200L
    const creaseA = Math.sin(angle * 7 + h01 * 4.2) * 0.015 * (0.35 + h01 * 0.65);
    const creaseB = Math.cos(angle * 11 - h01 * 5.8) * 0.009 * (0.25 + h01 * 0.75);
    const foldWave = Math.sin(h01 * Math.PI * 3.0 + Math.cos(angle * 3.0) * 1.1) * 0.008;

    const rNow = Math.hypot(x, z);
    if (rNow > 1e-4) {
      const targetR = Math.max(0.08, rNow + belly + creaseA + creaseB + foldWave);
      const ratio = targetR / rNow;
      posAttr.setX(i, x * ratio);
      posAttr.setZ(i, z * ratio);
    }
    // Base assentada com leve achatamento e topo com variação orgânica
    if (h01 < 0.05) {
      posAttr.setY(i, 0);
    } else if (h01 > 0.94) {
      posAttr.setY(i, y + Math.sin(angle * 5) * 0.014);
    }
  }
  bodyGeo.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(bodyGeo, plasticMat);
  bodyMesh.name = `${namePrefix}_body`;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  scaleGroup.add(bodyMesh);

  // Fundo fechado para nunca vazar luz por baixo
  const bottomDisc = new THREE.Mesh(new THREE.CircleGeometry(0.285, 24), plasticMat);
  bottomDisc.rotation.x = -Math.PI / 2;
  bottomDisc.position.y = 0.003;
  bottomDisc.receiveShadow = true;
  scaleGroup.add(bottomDisc);

  // 2. Boca aberta dobrada para fora (openMouthGroup)
  const openMouthGroup = new THREE.Group();
  openMouthGroup.name = `${namePrefix}_open_mouth`;

  // Aba dobrada para fora com pequenas ondas de plástico amassado
  const rimGeo = new THREE.TorusGeometry(0.242, 0.032, 12, 36);
  rimGeo.rotateX(Math.PI / 2);
  const rimPos = rimGeo.attributes.position;
  for (let i = 0; i < rimPos.count; i++) {
    const rx = rimPos.getX(i);
    const ry = rimPos.getY(i);
    const rz = rimPos.getZ(i);
    const ang = Math.atan2(rz, rx);
    const crinkle = Math.sin(ang * 6) * 0.012 + Math.cos(ang * 10) * 0.007;
    rimPos.setX(i, rx * (1 + crinkle * 1.4));
    rimPos.setZ(i, rz * (1 - crinkle * 1.2));
    rimPos.setY(i, ry + Math.sin(ang * 5 + 0.8) * 0.014);
  }
  rimGeo.computeVertexNormals();
  const rimMesh = new THREE.Mesh(rimGeo, plasticMat);
  rimMesh.position.y = 0.715;
  rimMesh.castShadow = true;
  openMouthGroup.add(rimMesh);

  // Cavidade escura interna
  const cavityGeo = new THREE.CylinderGeometry(0.228, 0.19, 0.24, 24, 1, true);
  cavityGeo.translate(0, 0.60, 0);
  const cavityMesh = new THREE.Mesh(cavityGeo, darkCavityMat);
  const cavityBottom = new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), darkCavityMat);
  cavityBottom.rotation.x = -Math.PI / 2;
  cavityBottom.position.y = 0.48;
  openMouthGroup.add(cavityMesh, cavityBottom);

  // Silhuetas internas sutis de lixo descartado visíveis na boca conforme volume enche
  const innerTrashPeekGroup = new THREE.Group();
  innerTrashPeekGroup.name = `${namePrefix}_inner_peek`;
  innerTrashPeekGroup.visible = false;
  const scrapBoxMat = new THREE.MeshStandardMaterial({ color: 0x9c744c, roughness: 0.88 });
  const scrapHdpeMat = new THREE.MeshStandardMaterial({ color: 0x2c4b75, roughness: 0.44 });
  const scrapPlasticMat = new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.55 });
  const scrap1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.10), scrapBoxMat);
  scrap1.position.set(-0.05, 0.56, 0.03);
  scrap1.rotation.set(0.35, 0.4, -0.25);
  const scrap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.14, 12), scrapHdpeMat);
  scrap2.position.set(0.06, 0.57, -0.02);
  scrap2.rotation.set(-0.42, 0.2, 0.38);
  const scrap3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.072, 0), scrapPlasticMat);
  scrap3.position.set(0.01, 0.55, 0.07);
  innerTrashPeekGroup.add(scrap1, scrap2, scrap3);
  openMouthGroup.add(innerTrashPeekGroup);

  scaleGroup.add(openMouthGroup);

  // 3. Nó amarrado no topo (tiedKnotGroup — exibido quando isTied === true)
  const tiedKnotGroup = new THREE.Group();
  tiedKnotGroup.name = `${namePrefix}_tied_knot`;
  tiedKnotGroup.visible = false;

  const gatheredNeckGeo = new THREE.ConeGeometry(0.245, 0.20, 24);
  gatheredNeckGeo.translate(0, 0.78, 0);
  const gPos = gatheredNeckGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i);
    const ang = Math.atan2(gz, gx);
    const pinch = 1 + Math.sin(ang * 9) * 0.14;
    gPos.setX(i, gx * pinch);
    gPos.setZ(i, gz * pinch);
  }
  gatheredNeckGeo.computeVertexNormals();
  const gatheredNeckMesh = new THREE.Mesh(gatheredNeckGeo, plasticMat);
  gatheredNeckMesh.castShadow = true;

  const knotCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), plasticMat);
  knotCore.scale.set(1.15, 0.88, 1.05);
  knotCore.position.set(0, 0.87, 0);
  knotCore.castShadow = true;

  const earGeo = new THREE.ConeGeometry(0.055, 0.14, 10);
  const earA = new THREE.Mesh(earGeo, plasticMat);
  earA.position.set(-0.048, 0.93, 0.015);
  earA.rotation.set(0.18, 0.2, 0.56);
  const earB = new THREE.Mesh(earGeo, plasticMat);
  earB.position.set(0.048, 0.925, -0.018);
  earB.rotation.set(-0.15, -0.3, -0.62);
  tiedKnotGroup.add(gatheredNeckMesh, knotCore, earA, earB);

  scaleGroup.add(tiedKnotGroup);

  // 4. Hitbox invisível para clique / raycast
  const hitboxMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.38, 0.98, 14),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitboxMesh.name = `${namePrefix}_hitbox`;
  hitboxMesh.position.y = 0.49;
  root.add(hitboxMesh);

  return {
    root,
    scaleGroup,
    bodyMesh,
    openMouthGroup,
    tiedKnotGroup,
    innerTrashPeekGroup,
    hitboxMesh,
  };
}

export function createEmptyCartonBox3D(name = 'empty_delivery_carton'): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xb98b58,
    roughness: 0.88,
    metalness: 0.02,
  });
  const innerCardMat = new THREE.MeshStandardMaterial({
    color: 0x8f653b,
    roughness: 0.92,
    metalness: 0.01,
  });

  // Base aberta da caixa de papelão vazia
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.34), cardMat);
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;

  const hollow = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.31), innerCardMat);
  hollow.rotation.x = -Math.PI / 2;
  hollow.position.y = 0.181;

  // Abas abertas tombadas para os lados indicando caixa vazia já aberta
  const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.33), cardMat);
  flapL.position.set(-0.24, 0.21, 0);
  flapL.rotation.z = 0.55;
  const flapR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.33), cardMat);
  flapR.position.set(0.24, 0.21, 0);
  flapR.rotation.z = -0.55;

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.36, 0.46),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.name = `${name}_hitbox`;
  hitbox.position.y = 0.18;

  group.add(base, hollow, flapL, flapR, hitbox);
  return group;
}
