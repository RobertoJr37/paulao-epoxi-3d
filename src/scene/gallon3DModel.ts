import * as THREE from 'three';

/**
 * Escalas calibradas proporcionais 2:1:
 * - Endurecedor B (5 kg): escala reduzida em ~16.7% (multiplicador 0.833x, de 1.32 para 1.10)
 * - Resina A (12 kg): escala aumentada em 1.373x em relação ao Endurecedor B (escala 1.51)
 *   proporcionando visualmente > 2.5x do volume (sensação de mais que o dobro do volume).
 */
export const GALLON_RESIN_A_SCALE = 1.51;
export const GALLON_HARDENER_B_SCALE = 1.10;

/**
 * Geometria procedural de bombona soprada ergonômica HDPE com cantos curvos e ombro afunilado.
 */
export function buildBlowMoldedHdpeJerrycanGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Com bevelSize = 0.035, o contorno se expande 0.035m para todos os lados
  shape.moveTo(-0.088, 0.035);
  shape.lineTo(0.088, 0.035);
  shape.quadraticCurveTo(0.112, 0.035, 0.112, 0.062);
  shape.lineTo(0.112, 0.235);
  // Ombro direito curvando para a alça ergonômica
  shape.bezierCurveTo(0.112, 0.285, 0.102, 0.326, 0.068, 0.330);
  shape.bezierCurveTo(0.034, 0.332, 0.008, 0.312, -0.018, 0.322);
  // Ombro esquerdo afunilando para o gargalo
  shape.bezierCurveTo(-0.035, 0.336, -0.052, 0.342, -0.088, 0.340);
  shape.quadraticCurveTo(-0.112, 0.325, -0.112, 0.265);
  shape.lineTo(-0.112, 0.062);
  shape.quadraticCurveTo(-0.112, 0.035, -0.088, 0.035);

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.130,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 2,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    curveSegments: 24,
  };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.translate(0, 0, -0.065);
  geo.computeVertexNormals();
  return geo;
}

export function buildJerrycanIntegratedHollowHandleGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(0.005, 0.258);
  outer.lineTo(0.122, 0.258);
  outer.quadraticCurveTo(0.138, 0.258, 0.138, 0.278);
  outer.lineTo(0.138, 0.348);
  outer.quadraticCurveTo(0.138, 0.376, 0.105, 0.378);
  outer.lineTo(0.022, 0.372);
  outer.quadraticCurveTo(0.002, 0.368, 0.002, 0.344);
  outer.lineTo(0.002, 0.272);
  outer.quadraticCurveTo(0.002, 0.258, 0.005, 0.258);

  const hole = new THREE.Path();
  hole.moveTo(0.034, 0.286);
  hole.lineTo(0.098, 0.286);
  hole.quadraticCurveTo(0.110, 0.286, 0.110, 0.300);
  hole.lineTo(0.110, 0.332);
  hole.quadraticCurveTo(0.110, 0.346, 0.094, 0.346);
  hole.lineTo(0.036, 0.342);
  hole.quadraticCurveTo(0.024, 0.340, 0.024, 0.326);
  hole.lineTo(0.024, 0.298);
  hole.quadraticCurveTo(0.024, 0.286, 0.034, 0.286);
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.064,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 20,
  });
  geo.translate(0, 0, -0.032);
  geo.computeVertexNormals();
  return geo;
}

export function buildCurvedJerrycanLabelGeometry(
  width: number = 0.242,
  height: number = 0.212
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 24, 12);
  const posAttr = geo.getAttribute('position');
  if (posAttr) {
    const halfW = width * 0.5;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const nx = vx / Math.max(0.001, halfW);
      const curveZ = (Math.cos(nx * 0.72) - 1.0) * 0.018;
      posAttr.setZ(i, curveZ);
      posAttr.setY(i, vy);
    }
    posAttr.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

export function addJerrycanStructuralRibsAndHandleCutout(
  targetGroup: THREE.Group,
  whiteHdpeMat: THREE.Material
): void {
  const handleMesh = new THREE.Mesh(
    buildJerrycanIntegratedHollowHandleGeometry(),
    whiteHdpeMat
  );
  handleMesh.name = 'jerrycan_integrated_hollow_handle';
  handleMesh.castShadow = true;
  handleMesh.receiveShadow = true;
  targetGroup.add(handleMesh);

  const recessMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.65,
    metalness: 0.02,
  });
  for (const sideZ of [-0.098, 0.098]) {
    const gripIndent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.082, 20),
      recessMat
    );
    gripIndent.name = 'jerrycan_handle_grip_indent';
    gripIndent.rotation.z = Math.PI / 2;
    gripIndent.scale.set(0.68, 1.0, 0.22);
    gripIndent.position.set(0.066, 0.314, sideZ);
    targetGroup.add(gripIndent);
  }

  const grooveMat = new THREE.MeshStandardMaterial({
    color: 0xdbe0e8,
    roughness: 0.50,
    metalness: 0.03,
  });
  const ribYs = [0.132, 0.198];
  ribYs.forEach((ribY, idx) => {
    const ribShape = new THREE.Shape();
    ribShape.moveTo(-0.122, -0.072);
    ribShape.lineTo(0.122, -0.072);
    ribShape.quadraticCurveTo(0.148, -0.072, 0.148, -0.044);
    ribShape.lineTo(0.148, 0.044);
    ribShape.quadraticCurveTo(0.148, 0.072, 0.122, 0.072);
    ribShape.lineTo(-0.122, 0.072);
    ribShape.quadraticCurveTo(-0.148, 0.072, -0.148, 0.044);
    ribShape.lineTo(-0.148, -0.044);
    ribShape.quadraticCurveTo(-0.148, -0.072, -0.122, -0.072);

    const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
      depth: 0.010,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      curveSegments: 16,
    });
    ribGeo.rotateX(Math.PI / 2);
    const ribMesh = new THREE.Mesh(ribGeo, grooveMat);
    ribMesh.name = `jerrycan_structural_rib_${idx}`;
    ribMesh.position.set(0, ribY, 0);
    ribMesh.castShadow = true;
    ribMesh.receiveShadow = true;
    targetGroup.add(ribMesh);
  });
}

export function buildRibbedJerrycanSpoutAndCap(
  whiteHdpeMat: THREE.Material,
  blackCapMat: THREE.Material,
  capName: string
): { neckMesh: THREE.Mesh; capMesh: THREE.Mesh } {
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.031, 0.036, 0.026, 24),
    whiteHdpeMat
  );
  neckMesh.position.set(-0.068, 0.376, 0);
  neckMesh.castShadow = true;

  const capMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.037, 0.036, 28),
    blackCapMat
  );
  capMesh.name = capName;
  capMesh.position.set(-0.068, 0.398, 0);
  capMesh.castShadow = true;

  return { neckMesh, capMesh };
}

let cachedLabelTexA: THREE.CanvasTexture | null = null;
let cachedLabelTexB: THREE.CanvasTexture | null = null;

export function createGallonLabelTexture(component: 'A' | 'B'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (component === 'A' && cachedLabelTexA) return cachedLabelTexA;
  if (component === 'B' && cachedLabelTexB) return cachedLabelTexB;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isA = component === 'A';
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);

  // Faixa superior: Amarelo/Azul para Componente A (12 kg); Vermelho para Endurecedor B (5 kg)
  const topGrad = ctx.createLinearGradient(0, 0, 512, 132);
  if (isA) {
    topGrad.addColorStop(0, '#facc15');
    topGrad.addColorStop(1, '#eab308');
  } else {
    topGrad.addColorStop(0, '#ef4444');
    topGrad.addColorStop(1, '#dc2626');
  }
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 132);

  ctx.fillStyle = isA ? '#0f172a' : '#ffffff';
  ctx.font = '900 50px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAULÃO', 256, 48);

  ctx.fillStyle = isA ? '#0f294a' : '#7f1d1d';
  ctx.fillRect(126, 80, 260, 38);
  ctx.fillStyle = isA ? '#facc15' : '#ffffff';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('EPÓXI PRO • 2:1', 256, 100);

  // Corpo central do rótulo
  ctx.fillStyle = isA ? '#0f294a' : '#991b1b';
  ctx.fillRect(0, 132, 512, 178);

  ctx.fillStyle = isA ? '#1d4ed8' : '#dc2626';
  ctx.fillRect(0, 272, 512, 40);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px sans-serif';
  ctx.fillText(isA ? 'RESINA EPÓXI' : 'ENDURECEDOR', 256, 184);

  ctx.fillStyle = isA ? '#facc15' : '#fecaca';
  ctx.font = '900 32px sans-serif';
  ctx.fillText(isA ? 'COMPONENTE A' : 'COMPONENTE B', 256, 238);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    isA ? 'Alta Transparência • Kit 45 m²' : 'Catalisador Epóxi • Kit 45 m²',
    256,
    292
  );

  // Peso líquido grande e legível (12 kg para Resina A, 5 kg para Endurecedor B)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 312, 512, 122);
  ctx.fillStyle = isA ? '#1e3a8a' : '#b91c1c';
  ctx.font = '900 80px monospace';
  ctx.fillText(isA ? '12 kg' : '5 kg', 256, 374);

  // Rodapé contrastado
  ctx.fillStyle = isA ? '#eab308' : '#dc2626';
  ctx.fillRect(0, 434, 512, 78);
  ctx.fillStyle = isA ? '#0f172a' : '#ffffff';
  ctx.font = '900 32px sans-serif';
  ctx.fillText(isA ? '12 kg • COMP. A (RESINA)' : '5 kg • COMP. B (ENDURECEDOR)', 256, 474);

  // Borda externa
  ctx.strokeStyle = isA ? '#1d4ed8' : '#b91c1c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 504);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  if (isA) cachedLabelTexA = tex;
  else cachedLabelTexB = tex;
  return tex;
}

/**
 * Garante que qualquer clone .glb tenha rótulos frontais e traseiros visíveis
 * (caso o template clonado não traga os meshes conformados `gallon_glb_label_front/back`).
 */
export function ensureGlbCloneHasLabels(
  glbClone: THREE.Object3D,
  component: 'A' | 'B'
): void {
  const labelTex = createGallonLabelTexture(component);
  if (!labelTex) return;

  const existingFront = glbClone.getObjectByName('gallon_glb_label_front') as THREE.Mesh | undefined;
  const existingBack = glbClone.getObjectByName('gallon_glb_label_back') as THREE.Mesh | undefined;

  const syncLabelMeshTexture = (labelMesh: THREE.Mesh | undefined) => {
    if (!labelMesh) return;
    labelMesh.visible = true;
    const mats = Array.isArray(labelMesh.material) ? labelMesh.material : [labelMesh.material];
    const updatedMats = mats.map((m) => {
      const std = (m ? m.clone() : new THREE.MeshStandardMaterial()) as THREE.MeshStandardMaterial;
      std.color.setHex(0xffffff);
      std.map = labelTex;
      std.roughness = 0.34;
      std.metalness = 0.04;
      std.transparent = false;
      std.opacity = 1.0;
      std.polygonOffset = true;
      std.polygonOffsetFactor = -2;
      std.polygonOffsetUnits = -2;
      std.needsUpdate = true;
      return std;
    });
    labelMesh.material = Array.isArray(labelMesh.material) ? updatedMats : updatedMats[0];
  };

  if (existingFront) syncLabelMeshTexture(existingFront);
  if (existingBack) syncLabelMeshTexture(existingBack);
  if (existingFront && existingBack) return;

  glbClone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(glbClone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const labelW = THREE.MathUtils.clamp(size.x * 0.72, 0.12, Math.max(0.14, size.x * 0.84));
  const labelH = THREE.MathUtils.clamp(size.y * 0.46, 0.12, Math.max(0.14, size.y * 0.56));
  const centerY = box.min.y + size.y * 0.43;

  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: labelTex,
    roughness: 0.34,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  if (!existingFront) {
    const frontMesh = new THREE.Mesh(
      buildCurvedJerrycanLabelGeometry(labelW, labelH),
      labelMat
    );
    frontMesh.name = 'gallon_glb_label_front';
    frontMesh.position.set(center.x, centerY, box.max.z + 0.003);
    frontMesh.castShadow = false;
    frontMesh.receiveShadow = true;
    glbClone.add(frontMesh);
  }

  if (!existingBack) {
    const backMesh = new THREE.Mesh(
      buildCurvedJerrycanLabelGeometry(labelW, labelH),
      labelMat.clone()
    );
    backMesh.name = 'gallon_glb_label_back';
    backMesh.position.set(center.x, centerY, box.min.z - 0.003);
    backMesh.rotation.y = Math.PI;
    backMesh.castShadow = false;
    backMesh.receiveShadow = true;
    glbClone.add(backMesh);
  }
}

/**
 * Constrói o galão 3D detalhado (blow-molded jerrycan) exatamente idêntico ao modelo
 * da bancada/chão, ou utiliza um clone do modelo .glb real carregado com seus rótulos.
 */
export function createDetailedGallonMesh3D(
  component: 'A' | 'B',
  options?: {
    glbModel?: THREE.Object3D | null;
    slotId?: string;
  }
): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const isA = component === 'A';
  const group = new THREE.Group();
  const slotId = options?.slotId ?? `gallon_${component}`;
  group.name = `detailed_gallon_${component}_${slotId}`;
  group.userData.palletSlotId = slotId;
  group.userData.palletComponent = component;

  // Escala calibrada: Resina A (1.51) vs Endurecedor B (1.10) => proporção ~1.373x
  const scale = isA ? GALLON_RESIN_A_SCALE : GALLON_HARDENER_B_SCALE;

  if (options?.glbModel) {
    const glbClone = options.glbModel.clone(true);
    glbClone.name = `gallon_glb_clone_${slotId}`;
    glbClone.visible = true;

    // Clona materiais para isolar opacidade/visibilidade dos galões do palete dos galões ativos na bancada
    glbClone.traverse((child) => {
      child.visible = true;
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const isLabel = mesh.name.includes('label');
      mesh.castShadow = !isLabel;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const clonedMats = mats.map((m) => {
        const cloned = m.clone();
        const std = cloned as THREE.MeshStandardMaterial;
        if (typeof std.opacity === 'number') {
          std.transparent = false;
          std.opacity = 1.0;
        }
        std.needsUpdate = true;
        return cloned;
      });
      mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
    });

    ensureGlbCloneHasLabels(glbClone, component);
    group.add(glbClone);
  } else {
    // Modelo detalhado de bombona industrial idêntico ao da bancada
    const whiteHdpeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f4f6,
      roughness: 0.34,
      metalness: 0.04,
    });
    // #region Cores Padronizadas Tampas dos Galões 3D (Azul Comp. A / Vermelha Comp. B)
    const capColorHex =
      component === 'A'
        ? 0x1d4ed8
        : component === 'B'
          ? 0xdc2626
          : 0x18181b;
    const capMat = new THREE.MeshStandardMaterial({
      color: capColorHex,
      roughness: 0.40,
      metalness: 0.08,
    });
    const blackCapMat = capMat;
    // #endregion
    const bandMat = new THREE.MeshStandardMaterial({
      color: isA ? 0x1d4ed8 : 0xdc2626,
      roughness: 0.30,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });

    const body = new THREE.Mesh(
      buildBlowMoldedHdpeJerrycanGeometry(),
      whiteHdpeMat
    );
    body.name = `pallet_gallon_body_${slotId}`;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    addJerrycanStructuralRibsAndHandleCutout(group, whiteHdpeMat);

    const colorBand = new THREE.Mesh(
      buildCurvedJerrycanLabelGeometry(0.252, 0.046),
      bandMat
    );
    colorBand.position.set(0, 0.252, 0.103);
    group.add(colorBand);

    const { neckMesh, capMesh } = buildRibbedJerrycanSpoutAndCap(
      whiteHdpeMat,
      blackCapMat,
      `pallet_gallon_cap_${slotId}`
    );
    group.add(neckMesh, capMesh);

    const labelTex = createGallonLabelTexture(component);
    if (labelTex) {
      const labelMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: labelTex,
        roughness: 0.42,
        metalness: 0.03,
        side: THREE.DoubleSide,
      });
      const frontLabel = new THREE.Mesh(
        buildCurvedJerrycanLabelGeometry(0.242, 0.212),
        labelMat
      );
      frontLabel.name = 'gallon_glb_label_front';
      frontLabel.position.set(0, 0.165, 0.102);
      group.add(frontLabel);

      const backLabel = new THREE.Mesh(
        buildCurvedJerrycanLabelGeometry(0.242, 0.212),
        labelMat
      );
      backLabel.name = 'gallon_glb_label_back';
      backLabel.position.set(0, 0.165, -0.102);
      backLabel.rotation.y = Math.PI;
      group.add(backLabel);
    }
  }

  // Aplica a escala proporcional 2:1 no modelo
  group.scale.set(scale, scale, scale);

  // Hitbox dedicada dimensionada com folga ao redor do galão escalado
  const hitW = isA ? 0.32 : 0.26;
  const hitH = isA ? 0.48 : 0.38;
  const hitD = isA ? 0.24 : 0.20;
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(hitW, hitH, hitD),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.name = `pallet_gallon_hitbox_${slotId}`;
  hitMesh.position.set(0, hitH * 0.5, 0);
  hitMesh.userData.palletSlotId = slotId;
  hitMesh.userData.palletComponent = component;
  group.add(hitMesh);

  return { group, hitMesh };
}

const CAP_NAME_REGEX = /(?:^|_|-)(?:cap|tampa|lid|bocal|stopper)(?:$|_|-|[A-Z0-9])/i;
const CAP_SUBSTRING_REGEX = /(?:closed_lid|catalystCap|primerCap|pallet_gallon_cap)/i;
const CAP_EXCLUDE_REGEX = /(?:body|label|hitbox|handle|rib|band|neck|open_mixer|opening_ring)/i;

function isDedicatedCapNodeName(name: string): boolean {
  if (!name || CAP_EXCLUDE_REGEX.test(name)) return false;
  return CAP_SUBSTRING_REGEX.test(name) || CAP_NAME_REGEX.test(name);
}

const scratchCapBox = new THREE.Box3();
const scratchChildBox = new THREE.Box3();
const scratchCapSize = new THREE.Vector3();
const scratchChildSize = new THREE.Vector3();
const scratchClipNormal = new THREE.Vector3();
const scratchClipPoint = new THREE.Vector3();
const scratchCapWorldMat = new THREE.Matrix4();

function ensurePourOpeningRing(gallonGroup: THREE.Object3D, spoutLocalPos: THREE.Vector3): THREE.Mesh {
  let ring = gallonGroup.getObjectByName('gallon_pour_opening_ring') as THREE.Mesh | undefined;
  if (!ring) {
    const geo = new THREE.CylinderGeometry(0.022, 0.022, 0.008, 20);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.1,
    });
    ring = new THREE.Mesh(geo, mat);
    ring.name = 'gallon_pour_opening_ring';
    ring.castShadow = false;
    ring.receiveShadow = false;
    gallonGroup.add(ring);
  }
  ring.position.copy(spoutLocalPos);
  return ring;
}

/**
 * Atualiza o plano de corte mundial quando um galão .GLB de malha única está inclinado sem tampa separada.
 */
export function updateGallonPouringCapClipping(
  gallonGroup: THREE.Object3D | null | undefined
): void {
  if (!gallonGroup) return;
  const clipPlane = gallonGroup.userData.__pourCapClipPlane as THREE.Plane | undefined;
  const cutLocalY = gallonGroup.userData.__pourCapCutLocalY as number | undefined;
  if (!clipPlane || typeof cutLocalY !== 'number') return;

  gallonGroup.updateMatrixWorld(true);
  scratchCapWorldMat.copy(gallonGroup.matrixWorld);
  // Normal aponta para baixo (-Y local) para descartar apenas a região acima de cutLocalY (tampa superior)
  scratchClipPoint.set(0, cutLocalY, 0).applyMatrix4(scratchCapWorldMat);
  scratchClipNormal.set(0, -1, 0).transformDirection(scratchCapWorldMat).normalize();
  clipPlane.setFromNormalAndCoplanarPoint(scratchClipNormal, scratchClipPoint);
}

/**
 * Oculta a tampa do galão (procedural ou .GLB) ao inclinar/despejar e restaura ao encerrar.
 * Suporta sub-malhas nomeadas/separadas no .GLB ou recorte limpo por Plano + anel de bocal em malha única.
 */
export function setGallonPouringCapHidden(
  gallonGroup: THREE.Object3D | null | undefined,
  isPouring: boolean
): void {
  if (!gallonGroup) return;
  gallonGroup.userData.isPourCapHidden = isPouring;

  const glbAnchor = gallonGroup.getObjectByName('gallon_glb_anchor');
  const isGlb = Boolean(gallonGroup.userData?.isGlbGallon || glbAnchor);

  if (!isGlb) {
    let foundCap = false;
    gallonGroup.traverse((child) => {
      if (child === gallonGroup) return;
      if (isDedicatedCapNodeName(child.name)) {
        child.visible = !isPouring;
        foundCap = true;
      }
    });
    if (foundCap) {
      const opening = ensurePourOpeningRing(gallonGroup, new THREE.Vector3(-0.068, 0.388, 0));
      opening.visible = isPouring;
    }
    return;
  }

  // Galão .GLB: procura sub-malhas de tampa dentro de gallon_glb_anchor
  const rootSearch = glbAnchor ?? gallonGroup;
  const capMeshes: THREE.Mesh[] = [];
  const bodyMeshes: THREE.Mesh[] = [];

  rootSearch.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.name.includes('label') || mesh.name.endsWith('_hitbox') || mesh.name === 'gallon_pour_opening_ring') {
      return;
    }
    if (isDedicatedCapNodeName(mesh.name)) {
      capMeshes.push(mesh);
    } else {
      bodyMeshes.push(mesh);
    }
  });

  // Se houver múltiplos meshes sem nome de tampa, identifica sub-malha pequena no topo do galão
  if (capMeshes.length === 0 && bodyMeshes.length > 1) {
    gallonGroup.updateMatrixWorld(true);
    scratchCapBox.makeEmpty();
    for (const m of bodyMeshes) {
      scratchCapBox.expandByObject(m);
    }
    scratchCapBox.getSize(scratchCapSize);
    const minCapY = scratchCapBox.min.y + scratchCapSize.y * 0.82;
    for (const m of bodyMeshes) {
      scratchChildBox.setFromObject(m);
      scratchChildBox.getSize(scratchChildSize);
      if (
        scratchChildBox.min.y >= minCapY &&
        scratchChildSize.x < scratchCapSize.x * 0.45 &&
        scratchChildSize.z < scratchCapSize.z * 0.55
      ) {
        capMeshes.push(m);
      }
    }
  }

  if (gallonGroup.userData?.__isCaplessGlb === true) {
    const opening = gallonGroup.getObjectByName('gallon_pour_opening_ring');
    if (opening) opening.visible = false;
    for (const mesh of [...capMeshes, ...bodyMeshes]) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.userData.__origClipSaved) {
          m.clippingPlanes = (m.userData.__origClippingPlanes as THREE.Plane[] | null) ?? null;
          if (typeof m.userData.__origSide === 'number') {
            m.side = m.userData.__origSide as THREE.Side;
          }
          m.needsUpdate = true;
        } else if (m.clippingPlanes && m.clippingPlanes.length > 0) {
          m.clippingPlanes = null;
          m.needsUpdate = true;
        }
      }
    }
    return;
  }

  if (capMeshes.length > 0) {
    const spoutPos = new THREE.Vector3(-0.068, 0.36, 0);
    for (const cap of capMeshes) {
      cap.visible = !isPouring;
      spoutPos.copy(cap.position);
      if (cap.parent && cap.parent !== gallonGroup) {
        cap.parent.updateMatrixWorld(true);
        gallonGroup.updateMatrixWorld(true);
        cap.getWorldPosition(spoutPos);
        gallonGroup.worldToLocal(spoutPos);
      }
    }
    const opening = ensurePourOpeningRing(gallonGroup, spoutPos);
    opening.visible = isPouring;
    return;
  }

  // Fallback para .GLB de malha única mesclada: usa Plane clipping local no topo da tampa + anel de bocal
  if (bodyMeshes.length === 1) {
    const singleMesh = bodyMeshes[0];
    if (isPouring) {
      gallonGroup.updateMatrixWorld(true);
      if (typeof gallonGroup.userData.__pourCapCutLocalY !== 'number') {
        scratchCapBox.setFromObject(singleMesh);
        const minLocal = scratchCapBox.min.clone();
        const maxLocal = scratchCapBox.max.clone();
        gallonGroup.worldToLocal(minLocal);
        gallonGroup.worldToLocal(maxLocal);
        const localHeight = Math.max(0.2, Math.abs(maxLocal.y - minLocal.y));
        const localWidth = Math.max(0.15, Math.abs(maxLocal.x - minLocal.x));
        gallonGroup.userData.__pourCapCutLocalY = maxLocal.y - localHeight * 0.088;
        gallonGroup.userData.__pourSpoutLocalPos = new THREE.Vector3(
          (minLocal.x + maxLocal.x) * 0.5 - localWidth * 0.24,
          maxLocal.y - localHeight * 0.095,
          (minLocal.z + maxLocal.z) * 0.5
        );
      }
      if (!gallonGroup.userData.__pourCapClipPlane) {
        gallonGroup.userData.__pourCapClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.36);
      }
      const clipPlane = gallonGroup.userData.__pourCapClipPlane as THREE.Plane;
      const mats = Array.isArray(singleMesh.material) ? singleMesh.material : [singleMesh.material];
      for (const m of mats) {
        if (!m) continue;
        if (!m.userData.__origClipSaved) {
          m.userData.__origClipSaved = true;
          m.userData.__origClippingPlanes = m.clippingPlanes ?? null;
          m.userData.__origSide = m.side;
        }
        m.clippingPlanes = [clipPlane];
        m.clipShadows = true;
        m.side = THREE.DoubleSide;
        m.needsUpdate = true;
      }
      updateGallonPouringCapClipping(gallonGroup);
      const spoutPos =
        (gallonGroup.userData.__pourSpoutLocalPos as THREE.Vector3 | undefined) ??
        new THREE.Vector3(-0.068, 0.355, 0);
      const opening = ensurePourOpeningRing(gallonGroup, spoutPos);
      opening.visible = true;
    } else {
      const mats = Array.isArray(singleMesh.material) ? singleMesh.material : [singleMesh.material];
      for (const m of mats) {
        if (!m || !m.userData.__origClipSaved) continue;
        m.clippingPlanes = (m.userData.__origClippingPlanes as THREE.Plane[] | null) ?? null;
        if (typeof m.userData.__origSide === 'number') {
          m.side = m.userData.__origSide as THREE.Side;
        }
        m.needsUpdate = true;
      }
      const opening = gallonGroup.getObjectByName('gallon_pour_opening_ring');
      if (opening) opening.visible = false;
    }
  }
}
