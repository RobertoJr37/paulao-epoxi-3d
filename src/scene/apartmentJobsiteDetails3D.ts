import * as THREE from 'three';

export interface UnevenFloorZoneSpec {
  id: string;
  x: number;
  z: number;
  radiusM: number;
  deviationMm: number;
  isUnevenZone: true;
}

export interface HollowTileSpec {
  id: string;
  x: number;
  z: number;
  isHollowTile: true;
}

export interface ApartmentJobsiteDetailsResult {
  hallGroup: THREE.Group;
  defectsAndDiagnosticsGroup: THREE.Group;
  baseboardMaskingGroup: THREE.Group;
  unevenZones: UnevenFloorZoneSpec[];
  hollowTileSpecs: HollowTileSpec[];
}

function createWoodDoorTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const baseGrad = ctx.createLinearGradient(0, 0, w, 0);
  baseGrad.addColorStop(0.0, '#a67b52');
  baseGrad.addColorStop(0.35, '#b4875c');
  baseGrad.addColorStop(0.7, '#a2764d');
  baseGrad.addColorStop(1.0, '#966b43');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Veios longitudinais sutis de madeira semi-fosca (freijó/tauari residencial)
  let seed = 7319;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 220; i++) {
    const x = rand() * w;
    const lw = 0.8 + rand() * 2.2;
    ctx.strokeStyle =
      i % 2 === 0
        ? `rgba(74, 48, 28, ${(0.06 + rand() * 0.1).toFixed(3)})`
        : `rgba(214, 182, 144, ${(0.05 + rand() * 0.08).toFixed(3)})`;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 14,
      h * 0.33,
      x + (rand() - 0.5) * 14,
      h * 0.66,
      x + (rand() - 0.5) * 8,
      h
    );
    ctx.stroke();
  }

  // Frisos horizontais arquitetônicos discretos (porta lisa frisada brasileira)
  ctx.strokeStyle = 'rgba(66, 42, 24, 0.42)';
  ctx.lineWidth = 3;
  for (const fy of [105, 205, 305, 405]) {
    ctx.beginPath();
    ctx.moveTo(14, fy);
    ctx.lineTo(w - 14, fy);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235, 210, 180, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, fy + 2.5);
    ctx.lineTo(w - 14, fy + 2.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(66, 42, 24, 0.42)';
    ctx.lineWidth = 3;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createBaseboardMaskingProtectionTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let seed = 91841;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. Corpo principal de papel kraft protetor (faixa central ~15.2 cm dos 20 cm)
  const kraftGrad = ctx.createLinearGradient(0, 0, 0, h);
  kraftGrad.addColorStop(0.0, '#c69e70');
  kraftGrad.addColorStop(0.55, '#bc9264');
  kraftGrad.addColorStop(1.0, '#b08658');
  ctx.fillStyle = kraftGrad;
  ctx.fillRect(0, 0, w, h);

  // Fibras e amassados sutis de papel kraft de obra desenrolado
  for (let i = 0; i < 1600; i++) {
    const fx = rand() * w;
    const fy = 26 + rand() * (h - 52);
    const fl = 4 + rand() * 14;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(118, 82, 48, 0.14)' : 'rgba(226, 198, 162, 0.13)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + fl, fy + (rand() - 0.5) * 4);
    ctx.stroke();
  }

  // Vincos suaves diagonais de papel kraft colado no rodapé
  for (let c = 0; c < 18; c++) {
    const cx = rand() * w;
    ctx.strokeStyle = 'rgba(92, 64, 38, 0.14)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, 28);
    ctx.lineTo(cx + (rand() - 0.5) * 48, h - 28);
    ctx.stroke();
  }

  // Emenda vertical discreta de sobreposição do rolo de papel kraft
  ctx.fillStyle = 'rgba(92, 66, 40, 0.18)';
  ctx.fillRect(254, 24, 3, h - 48);

  // 2. Gradiente muito sutil de poeira fina apenas nos primeiros centímetros próximos ao chão (base da faixa)
  const dustGrad = ctx.createLinearGradient(0, h - 82, 0, h);
  dustGrad.addColorStop(0.0, 'rgba(232, 226, 214, 0.0)');
  dustGrad.addColorStop(0.62, 'rgba(232, 226, 214, 0.18)');
  dustGrad.addColorStop(1.0, 'rgba(236, 230, 220, 0.34)');
  ctx.fillStyle = dustGrad;
  ctx.fillRect(0, h - 82, w, 82);

  // 3. Linha contínua de fita crepe bege na borda SUPERIOR (0..30px = ~2.4cm)
  const topTapeH = 30;
  ctx.fillStyle = '#dfd4b4';
  ctx.fillRect(0, 0, w, topTapeH);
  ctx.fillStyle = 'rgba(130, 114, 82, 0.24)';
  ctx.fillRect(0, topTapeH - 2, w, 2);
  ctx.fillStyle = 'rgba(255, 250, 236, 0.32)';
  ctx.fillRect(0, 0, w, 2);

  // 4. Linha contínua de fita crepe bege na junção INFERIOR com o chão (h-28..h = ~2.2cm)
  const botTapeH = 28;
  ctx.fillStyle = '#d8cca8';
  ctx.fillRect(0, h - botTapeH, w, botTapeH);
  ctx.fillStyle = 'rgba(120, 106, 78, 0.26)';
  ctx.fillRect(0, h - botTapeH, w, 2);

  // Micro-textura crepada horizontal nas duas fitas crepe
  for (let t = 0; t < 260; t++) {
    const tx = rand() * w;
    ctx.fillStyle = t % 2 === 0 ? 'rgba(165, 148, 114, 0.18)' : 'rgba(255, 250, 236, 0.16)';
    ctx.fillRect(tx, 2 + rand() * (topTapeH - 5), 2, 3);
    ctx.fillRect(tx, h - botTapeH + 2 + rand() * (botTapeH - 5), 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createFloorEdgeDustGradientTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(222, 216, 204, 0.0)');
  grad.addColorStop(0.55, 'rgba(218, 211, 198, 0.06)');
  grad.addColorStop(0.85, 'rgba(210, 202, 188, 0.14)');
  grad.addColorStop(1.0, 'rgba(196, 188, 174, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createLocalizedDefectTexture(
  kind: 'chipped_corner' | 'single_hairline_crack' | 'small_old_hole'
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  if (kind === 'chipped_corner') {
    // Quina lascada realista em UMA única cerâmica expondo o biscoito terracota fosco
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(22, 22);
    ctx.lineTo(138, 24);
    ctx.lineTo(112, 46);
    ctx.lineTo(84, 62);
    ctx.lineTo(58, 92);
    ctx.lineTo(36, 126);
    ctx.lineTo(22, 134);
    ctx.closePath();

    const clayGrad = ctx.createLinearGradient(22, 22, 118, 112);
    clayGrad.addColorStop(0.0, 'rgba(142, 92, 64, 0.94)');
    clayGrad.addColorStop(0.55, 'rgba(166, 114, 80, 0.92)');
    clayGrad.addColorStop(1.0, 'rgba(188, 140, 102, 0.88)');
    ctx.fillStyle = clayGrad;
    ctx.fill();

    // Borda fina esmaltada lascada
    ctx.strokeStyle = 'rgba(242, 236, 224, 0.82)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Sombra interna da quebra
    ctx.strokeStyle = 'rgba(68, 44, 28, 0.58)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(126, 28);
    ctx.lineTo(78, 60);
    ctx.lineTo(28, 122);
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'single_hairline_crack') {
    // Trinco bem fino contido estritamente dentro de uma única placa cerâmica
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = [
      { x: 26, y: 118 },
      { x: 64, y: 112 },
      { x: 108, y: 126 },
      { x: 152, y: 119 },
      { x: 196, y: 134 },
      { x: 228, y: 129 },
    ];
    // Brilho sutil da borda do esmalte partido
    ctx.strokeStyle = 'rgba(245, 240, 230, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 1, pts[0].y + 1.2);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x + 1, pts[i].y + 1.2);
    ctx.stroke();

    // Fissura fina central
    ctx.strokeStyle = 'rgba(84, 68, 54, 0.82)';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  } else {
    // Pequeno furo antigo de bucha/fixação (~3.5 cm) com micro-lascado ao redor
    const cx = 128;
    const cy = 128;
    const outerGrad = ctx.createRadialGradient(cx, cy, 14, cx, cy, 56);
    outerGrad.addColorStop(0.0, 'rgba(176, 134, 98, 0.85)');
    outerGrad.addColorStop(0.62, 'rgba(186, 150, 114, 0.65)');
    outerGrad.addColorStop(0.84, 'rgba(238, 232, 220, 0.52)');
    outerGrad.addColorStop(1.0, 'rgba(238, 232, 220, 0.0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();

    // Miolo escuro de argamassa antiga no fundo do furo
    const coreGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 24);
    coreGrad.addColorStop(0.0, 'rgba(54, 46, 38, 0.94)');
    coreGrad.addColorStop(0.7, 'rgba(88, 76, 64, 0.92)');
    coreGrad.addColorStop(1.0, 'rgba(148, 114, 84, 0.85)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createClosedApartmentDoor3D(
  name: string,
  doorW: number,
  doorH: number,
  woodMat: THREE.Material,
  trimMat: THREE.Material,
  metalMat: THREE.Material,
  graniteSillMat: THREE.Material,
  maskingTapeMat: THREE.Material,
  kraftProtMat: THREE.Material,
  hasPrivacyThumbTurn = false
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  const frameT = 0.075;
  const frameD = 0.055;

  // Batente e guarnição superior e laterais
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(frameT, doorH + frameT, frameD), trimMat);
  leftJamb.position.set(-doorW * 0.5 - frameT * 0.5, (doorH + frameT) * 0.5, frameD * 0.5);
  leftJamb.castShadow = true;
  leftJamb.receiveShadow = true;

  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(frameT, doorH + frameT, frameD), trimMat);
  rightJamb.position.set(doorW * 0.5 + frameT * 0.5, (doorH + frameT) * 0.5, frameD * 0.5);
  rightJamb.castShadow = true;
  rightJamb.receiveShadow = true;

  const topHeader = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + frameT * 2, frameT, frameD + 0.008),
    trimMat
  );
  topHeader.position.set(0, doorH + frameT * 0.5, frameD * 0.5);
  topHeader.castShadow = true;
  topHeader.receiveShadow = true;

  // Folha de madeira fechada
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.006, doorH - 0.008, 0.036), woodMat);
  leaf.position.set(0, doorH * 0.5 + 0.004, 0.022);
  leaf.castShadow = true;
  leaf.receiveShadow = true;

  // 3 dobradiças metálicas à esquerda
  for (const hy of [0.32, doorH * 0.5, doorH - 0.28]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.082, 10), metalMat);
    hinge.position.set(-doorW * 0.5 + 0.005, hy, 0.044);
    g.add(hinge);
  }

  // Maçaneta tipo alavanca + roseta + espelho fechadura à direita
  const handleX = doorW * 0.5 - 0.085;
  const handleY = 1.02;
  const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 16), metalMat);
  rosette.rotation.x = Math.PI / 2;
  rosette.position.set(handleX, handleY, 0.044);

  const leverNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.036, 12), metalMat);
  leverNeck.rotation.x = Math.PI / 2;
  leverNeck.position.set(handleX, handleY, 0.062);

  const leverBar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.016, 0.014), metalMat);
  leverBar.position.set(handleX - 0.048, handleY, 0.078);
  leverBar.castShadow = true;

  const lockPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14), metalMat);
  lockPlate.rotation.x = Math.PI / 2;
  lockPlate.position.set(handleX, handleY - 0.072, 0.043);
  g.add(rosette, leverNeck, leverBar, lockPlate);

  if (hasPrivacyThumbTurn) {
    const turnBar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.014), metalMat);
    turnBar.position.set(handleX, handleY - 0.072, 0.052);
    g.add(turnBar);
  }

  // Proteção de obra na base da porta fechada: soleira de granito + papel kraft nos 20cm inferiores + fita crepe bege
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + frameT * 2 + 0.04, 0.014, 0.14),
    graniteSillMat
  );
  sill.position.set(0, 0.007, 0.068);
  sill.receiveShadow = true;

  const doorBaseMasking = new THREE.Mesh(
    new THREE.PlaneGeometry(doorW + frameT * 2 + 0.02, 0.20),
    kraftProtMat
  );
  doorBaseMasking.position.set(0, 0.102, 0.058);
  doorBaseMasking.receiveShadow = true;

  const floorSeamTape = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + frameT * 2 + 0.08, 0.004, 0.042),
    maskingTapeMat
  );
  floorSeamTape.position.set(0, 0.003, 0.132);
  floorSeamTape.receiveShadow = true;

  g.add(leftJamb, rightJamb, topHeader, leaf, sill, doorBaseMasking, floorSeamTape);
  return g;
}

/**
 * Constrói os 4 acabamentos arquitetônicos e de preparação de obra do apartamento (living_room):
 * 1. Hall / Corredor Íntimo no vão recuado (paredes/teto contínuos, 2 portas fechadas quarto/banheiro,
 *    interfone/interruptor, iluminação discreta e proteção na base das portas) sem mover equipamentos.
 * 2. 3 defeitos pequenos e localizados realistas na cerâmica antiga (quina lascada, trinco fino em peça única, pequeno furo antigo).
 * 3. Metadados & camadas de diagnóstico (película sutil de desengraxante com gordura concentrada perto da cozinha + 2 zonas sutis de desnível).
 * 4. Isolamento profissional de obra nos rodapés e paredes (faixa 20cm papel kraft + fita crepe bege superior/inferior + gradiente sutil de poeira rente ao chão).
 */
export function buildApartmentJobsiteDetails3D(options: {
  roomWidth: number;
  roomDepth: number;
  roomHeight: number;
  supportArea: { minX: number; maxX: number; minZ: number; maxZ: number };
  wallColorHex?: number;
  plasterBumpMap?: THREE.Texture | null;
}): ApartmentJobsiteDetailsResult {
  const {
    roomWidth,
    roomDepth,
    roomHeight,
    supportArea,
    wallColorHex = 0xf7f4ee,
    plasterBumpMap = null,
  } = options;

  const halfW = roomWidth * 0.5; // 10.0
  const halfD = roomDepth * 0.5; // 7.5

  const hallWallMat = new THREE.MeshPhysicalMaterial({
    color: wallColorHex,
    roughness: 0.85,
    metalness: 0.01,
    clearcoat: 0.03,
    bumpMap: plasterBumpMap ?? undefined,
    bumpScale: 0.006,
    side: THREE.FrontSide,
  });

  const hallCeilingMat = new THREE.MeshStandardMaterial({
    color: 0xf8f6f1,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  const woodDoorTex = createWoodDoorTexture();
  const woodDoorMat = new THREE.MeshStandardMaterial({
    color: woodDoorTex ? 0xffffff : 0xa67b52,
    map: woodDoorTex ?? undefined,
    roughness: 0.62,
    metalness: 0.04,
  });

  const doorTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5f2eb,
    roughness: 0.52,
    metalness: 0.03,
  });

  const brushedMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.24,
    metalness: 0.88,
  });

  const graniteSillMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.34,
    metalness: 0.08,
  });

  const maskingTex = createBaseboardMaskingProtectionTexture();
  const makeMaskingMat = (repeatX: number) => {
    const tex = maskingTex ? maskingTex.clone() : null;
    if (tex) {
      tex.repeat.set(Math.max(1, repeatX), 1);
      tex.needsUpdate = true;
    }
    return new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : 0xc29a6c,
      map: tex ?? undefined,
      roughness: 0.84,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  };

  const beigeTapeMat = new THREE.MeshStandardMaterial({
    color: 0xd8cca8,
    roughness: 0.9,
    metalness: 0.01,
  });

  const dustGradTex = createFloorEdgeDustGradientTexture();
  const dustGradMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: dustGradTex ?? undefined,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // ===========================================================================
  // 1. HALL / CORREDOR ÍNTIMO NO VÃO RECUADO (Z ∈ [7.5, 12.9])
  //    Mantém 100% dos equipamentos da direita (lona/palete/bancada 2:1) intactos!
  // ===========================================================================
  const hallGroup = new THREE.Group();
  hallGroup.name = 'hall_corredor_intimo_living_room';

  const recW = supportArea.maxX - supportArea.minX; // 20.0
  const recD = supportArea.maxZ - supportArea.minZ; // 5.4
  const recCenterX = (supportArea.minX + supportArea.maxX) * 0.5; // 0.0
  const recCenterZ = (supportArea.minZ + supportArea.maxZ) * 0.5; // 10.2

  // Continuidade das paredes laterais esquerda (-X) e direita (+X) + teto sobre todo o recuo
  const hallLeftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(recD + 0.08, roomHeight),
    hallWallMat
  );
  hallLeftWall.name = 'hall_parede_esquerda';
  hallLeftWall.rotation.y = Math.PI / 2;
  hallLeftWall.position.set(supportArea.minX + 0.005, roomHeight * 0.5, recCenterZ + 0.02);
  hallLeftWall.receiveShadow = true;

  const hallRightWall = new THREE.Mesh(
    new THREE.PlaneGeometry(recD + 0.08, roomHeight),
    hallWallMat
  );
  hallRightWall.name = 'hall_parede_direita';
  hallRightWall.rotation.y = -Math.PI / 2;
  hallRightWall.position.set(supportArea.maxX - 0.005, roomHeight * 0.5, recCenterZ + 0.02);
  hallRightWall.receiveShadow = true;

  const hallMainCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(recW + 0.1, recD + 0.1),
    hallCeilingMat
  );
  hallMainCeiling.name = 'hall_teto_continuo';
  hallMainCeiling.rotation.x = Math.PI / 2;
  hallMainCeiling.position.set(recCenterX, roomHeight - 0.01, recCenterZ + 0.02);

  // Forro rebaixado acolhedor sobre a ala esquerda do Hall/Corredor Íntimo (X ∈ [-10.0, -2.1], livre da lona!)
  const hallSoffitMinX = supportArea.minX;
  const hallSoffitMaxX = -2.1;
  const hallSoffitW = hallSoffitMaxX - hallSoffitMinX; // 7.9m
  const hallSoffitBottomY = 3.12;
  const hallSoffitH = roomHeight - hallSoffitBottomY;
  const hallSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(hallSoffitW, hallSoffitH, recD + 0.04),
    hallCeilingMat
  );
  hallSoffit.name = 'hall_forro_rebaixado';
  hallSoffit.position.set(
    (hallSoffitMinX + hallSoffitMaxX) * 0.5,
    hallSoffitBottomY + hallSoffitH * 0.5,
    recCenterZ + 0.02
  );
  hallSoffit.receiveShadow = true;

  // 2 plafons de LED discretos no teto do Hall + iluminação quente suave
  const plafonFrameMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.12,
  });
  const plafonLensMat = new THREE.MeshBasicMaterial({ color: 0xfff5e4 });
  for (const lx of [-7.6, -4.4]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.28), plafonFrameMat);
    rim.position.set(lx, hallSoffitBottomY - 0.012, 10.25);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.018, 0.23), plafonLensMat);
    lens.position.set(lx, hallSoffitBottomY - 0.018, 10.25);
    hallGroup.add(rim, lens);
  }
  const hallWarmLight = new THREE.PointLight(0xffe9c7, 1.35, 9.5, 1.55);
  hallWarmLight.position.set(-6.0, hallSoffitBottomY - 0.22, 10.2);

  hallGroup.add(hallLeftWall, hallRightWall, hallMainCeiling, hallSoffit, hallWarmLight);

  // Porta 1 (Quarto) na parede de fundo do Hall (Z = +12.92, X = -5.65, voltada para -Z)
  const bedroomDoor = createClosedApartmentDoor3D(
    'hall_porta_quarto',
    0.86,
    2.14,
    woodDoorMat,
    doorTrimMat,
    brushedMetalMat,
    graniteSillMat,
    beigeTapeMat,
    makeMaskingMat(1.1),
    false
  );
  bedroomDoor.position.set(-5.65, 0, supportArea.maxZ + 0.025);
  bedroomDoor.rotation.y = Math.PI; // voltada para o interior da sala (-Z)
  hallGroup.add(bedroomDoor);

  // Porta 2 (Banheiro) na parede lateral esquerda do Hall (X = -9.98, Z = +10.35, voltada para +X)
  const bathroomDoor = createClosedApartmentDoor3D(
    'hall_porta_banheiro',
    0.78,
    2.14,
    woodDoorMat,
    doorTrimMat,
    brushedMetalMat,
    graniteSillMat,
    beigeTapeMat,
    makeMaskingMat(1.0),
    true
  );
  bathroomDoor.position.set(supportArea.minX + 0.015, 0, 10.35);
  bathroomDoor.rotation.y = Math.PI / 2; // voltada para +X
  hallGroup.add(bathroomDoor);

  // Ponto de Interfone + Interruptor 3 teclas na parede do Hall (ao lado da porta do quarto)
  const intercomSwitchGroup = new THREE.Group();
  intercomSwitchGroup.name = 'hall_interfone_interruptor';
  intercomSwitchGroup.position.set(-4.58, 1.42, supportArea.maxZ + 0.025);
  intercomSwitchGroup.rotation.y = Math.PI;

  const plasticWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    metalness: 0.04,
  });
  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.56,
    metalness: 0.14,
  });

  // Base do interfone residencial brasileiro
  const intercomBase = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.21, 0.026), plasticWhiteMat);
  intercomBase.position.set(0, 0.06, 0.013);
  intercomBase.castShadow = true;
  const handset = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.185, 0.024), plasticWhiteMat);
  handset.position.set(-0.02, 0.062, 0.032);
  handset.castShadow = true;
  const speakerGrille = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.056, 0.004), darkAccentMat);
  speakerGrille.position.set(0.024, 0.108, 0.027);
  const unlockBtn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.008), darkAccentMat);
  unlockBtn.position.set(0.024, 0.022, 0.028);

  // Espelho interruptor 3 teclas logo abaixo do interfone (Y = 1.18m)
  const switchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.126, 0.011), plasticWhiteMat);
  switchPlate.position.set(0, -0.22, 0.0055);
  switchPlate.castShadow = true;
  for (const ky of [-0.026, 0.0, 0.026]) {
    const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.02, 0.008), doorTrimMat);
    keyMesh.position.set(0, -0.22 + ky, 0.012);
    intercomSwitchGroup.add(keyMesh);
  }
  intercomSwitchGroup.add(intercomBase, handset, speakerGrille, unlockBtn, switchPlate);
  hallGroup.add(intercomSwitchGroup);

  hallGroup.traverse((obj) => {
    obj.raycast = () => {};
  });

  // ===========================================================================
  // 2 & 3. DEFEITOS LOCALIZADOS REALISTAS + METADADOS DE DIAGNÓSTICO DO PISO
  // ===========================================================================
  const defectsAndDiagnosticsGroup = new THREE.Group();
  defectsAndDiagnosticsGroup.name = 'diagnostico_piso_ceramico_living_room';

  // 3 defeitos pequenos, discretos e localizados em placas isoladas (sem buracos grandes nem raios repetitivos)
  const defectDefs: Array<{
    name: string;
    kind: 'chipped_corner' | 'single_hairline_crack' | 'small_old_hole';
    x: number;
    z: number;
    size: number;
    rotY: number;
  }> = [
    {
      name: 'defeito_quina_lascada',
      kind: 'chipped_corner',
      x: -2.85,
      z: -1.45,
      size: 0.22,
      rotY: 0.0,
    },
    {
      name: 'defeito_trinco_fino_unico',
      kind: 'single_hairline_crack',
      x: 1.65,
      z: 2.35,
      size: 0.44,
      rotY: 0.18,
    },
    {
      name: 'defeito_pequeno_furo_antigo',
      kind: 'small_old_hole',
      x: 4.15,
      z: -0.65,
      size: 0.14,
      rotY: 0.45,
    },
  ];

  for (const def of defectDefs) {
    const dTex = createLocalizedDefectTexture(def.kind);
    const dMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: dTex ?? undefined,
      roughness: 0.92,
      metalness: 0.01,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const dMesh = new THREE.Mesh(new THREE.PlaneGeometry(def.size, def.size), dMat);
    dMesh.name = def.name;
    dMesh.rotation.x = -Math.PI / 2;
    dMesh.rotation.z = def.rotY;
    dMesh.position.set(def.x, 0.0028, def.z);
    dMesh.receiveShadow = true;
    dMesh.userData = {
      needsDegreaser: true,
      localizedCeramicDefect: def.kind,
    };
    dMesh.raycast = () => {};
    defectsAndDiagnosticsGroup.add(dMesh);
  }

  // Camada sutil de encardido/cera antiga em TODO o piso de aplicação (sala + cozinha integrada)
  // exigindo desengraxante, com concentração um pouco mais visível perto da bancada da Cozinha Americana
  const createFullFloorWaxFilmTexture = (): THREE.CanvasTexture | null => {
    if (typeof document === 'undefined') return null;
    const w = 512;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Película uniforme ultra-sutil de cera antiga amarelada/opaca em toda a cerâmica
    ctx.fillStyle = 'rgba(176, 162, 134, 0.11)';
    ctx.fillRect(0, 0, w, h);

    // Tráfego sutil no centro da sala
    const hallTraffic = ctx.createRadialGradient(270, 290, 20, 270, 290, 195);
    hallTraffic.addColorStop(0.0, 'rgba(156, 144, 122, 0.12)');
    hallTraffic.addColorStop(1.0, 'rgba(156, 144, 122, 0.0)');
    ctx.fillStyle = hallTraffic;
    ctx.fillRect(0, 0, w, h);

    // Gordura de preparo mais concentrada no piso próximo à pia e península da Cozinha Americana
    // Em UV da sala (20m x 15m): X ∈ [5.7, 9.8] -> u ∈ [0.785, 0.99], Z ∈ [-6.8, -3.2] -> v ∈ [0.047, 0.287]
    const kitchenCenterU = 0.88 * w;
    const kitchenCenterV = 0.15 * h;
    const kitchenGrease = ctx.createRadialGradient(
      kitchenCenterU,
      kitchenCenterV,
      10,
      kitchenCenterU,
      kitchenCenterV,
      96
    );
    kitchenGrease.addColorStop(0.0, 'rgba(138, 114, 78, 0.34)');
    kitchenGrease.addColorStop(0.55, 'rgba(150, 126, 88, 0.20)');
    kitchenGrease.addColorStop(1.0, 'rgba(150, 126, 88, 0.0)');
    ctx.fillStyle = kitchenGrease;
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const waxFilmTex = createFullFloorWaxFilmTexture();
  const waxFilmMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roomWidth - 0.04, roomDepth - 0.04),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: waxFilmTex ?? undefined,
      roughness: 0.62,
      metalness: 0.02,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  waxFilmMesh.name = 'piso_pelicula_desengraxante_living_room';
  waxFilmMesh.rotation.x = -Math.PI / 2;
  waxFilmMesh.position.set(0, 0.0018, 0);
  waxFilmMesh.receiveShadow = true;
  waxFilmMesh.userData = {
    needsDegreaser: true,
    degreased: false,
    kitchenConcentratedZone: { minX: 5.7, maxX: 9.9, minZ: -6.8, maxZ: -3.0 },
  };
  waxFilmMesh.raycast = () => {};
  defectsAndDiagnosticsGroup.add(waxFilmMesh);

  // 2 zonas sutis de desnível (Régua de Nível: userData.isUnevenZone = true)
  const unevenZones: UnevenFloorZoneSpec[] = [
    {
      id: 'zona_desnivel_1',
      x: -1.45,
      z: -2.15,
      radiusM: 1.15,
      deviationMm: -4.2,
      isUnevenZone: true,
    },
    {
      id: 'zona_desnivel_2',
      x: 3.85,
      z: 2.15,
      radiusM: 1.05,
      deviationMm: 3.6,
      isUnevenZone: true,
    },
  ];

  for (const zone of unevenZones) {
    const zMesh = new THREE.Mesh(
      new THREE.CircleGeometry(zone.radiusM, 32),
      new THREE.MeshStandardMaterial({
        color: zone.deviationMm < 0 ? 0x9c9282 : 0xd6ccb8,
        roughness: 0.78,
        metalness: 0.01,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    zMesh.name = zone.id;
    zMesh.rotation.x = -Math.PI / 2;
    zMesh.position.set(zone.x, 0.0021, zone.z);
    zMesh.userData = {
      isUnevenZone: true,
      needsDegreaser: true,
      deviationMm: zone.deviationMm,
      radiusM: zone.radiusM,
    };
    zMesh.raycast = () => {};
    defectsAndDiagnosticsGroup.add(zMesh);
  }

  // 3 peças ocas determinísticas (usadas para metadados do piso e sincronizadas com o Martelo de Borracha)
  const hollowTileSpecs: HollowTileSpec[] = [
    { id: 'ceramic_hollow_0', x: -2.2, z: 1.4, isHollowTile: true },
    { id: 'ceramic_hollow_1', x: 2.6, z: -1.6, isHollowTile: true },
    { id: 'ceramic_hollow_2', x: 7.1, z: -5.45, isHollowTile: true },
  ];

  // ===========================================================================
  // 4. ISOLAMENTO PROFISSIONAL DE OBRA NOS RODAPÉS E PAREDES (FAIXA 20 CM KRAFT + FITA CREPE BEGE)
  // ===========================================================================
  const baseboardMaskingGroup = new THREE.Group();
  baseboardMaskingGroup.name = 'isolamento_obra_rodapes_living_room';

  const maskH = 0.20; // 20 cm exatos de proteção rente ao piso
  const dustH = 0.14; // Gradiente muito sutil de poeira fina nos primeiros centímetros junto ao chão

  const addMaskingRun = (
    x: number,
    z: number,
    length: number,
    rotY: number,
    height = maskH,
    _includeDustGradient = false
  ) => {
    if (length <= 0.04) return;
    const mat = makeMaskingMat(length / 0.85);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(length, height), mat);
    strip.position.set(x, height * 0.5 + 0.002, z);
    strip.rotation.y = rotY;
    strip.receiveShadow = true;
    baseboardMaskingGroup.add(strip);

    // Pequena aba de fita crepe dobrada sobre o chão (1.6cm) para acabamento real de pintura/epóxi
    const floorLip = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.018), beigeTapeMat);
    floorLip.rotation.x = -Math.PI / 2;
    floorLip.rotation.z = rotY;
    const nx = Math.sin(rotY);
    const nz = Math.cos(rotY);
    floorLip.position.set(x + nx * 0.009, 0.0025, z + nz * 0.009);
    floorLip.receiveShadow = true;
    baseboardMaskingGroup.add(floorLip);
  };

  // A. Parede de fundo da sala (Z = -7.50, de X = -9.98 até X = +5.68, onde começa o balcão da cozinha)
  addMaskingRun((-9.98 + 5.68) * 0.5, -halfD + 0.028, 5.68 - -9.98, 0);

  // B. Parede esquerda da sala + base do painel arquitetônico/TV (X = -10.0)
  //    Trecho antes do painel (Z = -7.48..-4.92), base do painel (Z = -4.92..+6.52 em X = -9.88), e trecho após (Z = +6.52..+7.48)
  addMaskingRun(-halfW + 0.028, (-7.48 + -4.92) * 0.5, 2.56, Math.PI / 2);
  addMaskingRun(-halfW + 0.125, (-4.92 + 6.52) * 0.5, 11.44, Math.PI / 2);
  addMaskingRun(-halfW + 0.028, (6.52 + 7.48) * 0.5, 0.96, Math.PI / 2);

  // C. Parede direita da sala (X = +10.0), respeitando o vão aberto da porta da Área de Serviço (Z ∈ [-2.96, -1.84])
  addMaskingRun(halfW - 0.028, (-6.82 + -2.98) * 0.5, 3.84, -Math.PI / 2);
  addMaskingRun(halfW - 0.028, (-1.82 + 7.48) * 0.5, 9.3, -Math.PI / 2);

  // D. Pilar estrutural da Cozinha Americana (X ∈ [5.27, 5.69], Z ∈ [-4.49, -4.07]) — 3 faces livres + rodapé
  const pilMinX = 5.27;
  const pilMaxX = 5.69;
  const pilMinZ = -4.49;
  const pilMaxZ = -4.07;
  addMaskingRun(pilMinX - 0.015, (pilMinZ + pilMaxZ) * 0.5, 0.44, -Math.PI / 2);
  addMaskingRun((pilMinX + pilMaxX) * 0.5, pilMaxZ + 0.015, 0.44, 0);
  addMaskingRun((pilMinX + pilMaxX) * 0.5, pilMinZ - 0.015, 0.44, Math.PI);

  // E. Base / Rodapé recuado dos gabinetes da Cozinha Americana (altura 12.2cm encaixada no recuo do rodapé)
  const cabToeH = 0.122;
  // Balcão da pia (face frontal do rodapé recuado em Z = -6.96)
  addMaskingRun((5.71 + 9.96) * 0.5, -6.955, 9.96 - 5.71, 0, cabToeH, false);
  // Península em granito (rodapé lado sala +Z, lado cozinha -Z, e fechamento lateral direito +X)
  addMaskingRun((5.70 + 8.30) * 0.5, -4.085, 2.6, 0, cabToeH, false);
  addMaskingRun((5.70 + 8.30) * 0.5, -4.535, 2.6, Math.PI, cabToeH, false);
  addMaskingRun(8.305, -4.31, 0.45, Math.PI / 2, cabToeH, false);

  // F. Perímetro do Hall / Corredor Íntimo (Z ∈ [7.50, 12.92]), respeitando as 2 portas fechadas que já têm soleira protegida
  // Parede esquerda do hall (X = -9.98), antes e depois da porta do banheiro (Z ∈ [9.88, 10.82])
  addMaskingRun(supportArea.minX + 0.032, (7.52 + 9.86) * 0.5, 2.34, Math.PI / 2);
  addMaskingRun(supportArea.minX + 0.032, (10.84 + 12.92) * 0.5, 2.08, Math.PI / 2);
  // Parede direita do hall (X = +9.98)
  addMaskingRun(supportArea.maxX - 0.032, (7.52 + 12.92) * 0.5, 5.4, -Math.PI / 2);
  // Parede de fundo do hall (Z = +12.92), esquerda e direita da porta do quarto (X ∈ [-6.16, -5.14])
  addMaskingRun((-9.96 + -6.18) * 0.5, supportArea.maxZ + 0.012, 3.78, Math.PI);
  addMaskingRun((-5.12 + 9.96) * 0.5, supportArea.maxZ + 0.012, 15.08, Math.PI);

  baseboardMaskingGroup.traverse((obj) => {
    obj.raycast = () => {};
  });
  // Oculto no estado inicial para manter o encontro das paredes com o piso limpo sem faixa nos rodapés
  baseboardMaskingGroup.visible = false;

  return {
    hallGroup,
    defectsAndDiagnosticsGroup,
    baseboardMaskingGroup,
    unevenZones,
    hollowTileSpecs,
  };
}
