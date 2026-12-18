import * as THREE from 'three';

export interface ArchitecturalFootprint2D {
  cx: number;
  cz: number;
  hw: number;
  hd: number;
}

export interface AmericanKitchenBuildResult {
  group: THREE.Group;
  breakerPanelGroup: THREE.Group;
  colliders: THREE.Box3[];
  equipmentFootprints: ArchitecturalFootprint2D[];
}

export interface AmericanKitchenLayoutOptions {
  roomWidth: number;
  roomDepth: number;
  roomHeight: number;
  wallColorHex?: number;
  plasterBumpMap?: THREE.Texture | null;
}

function createDarkGraniteTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { map: null, bumpMap: null };
  }
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (!ctx || !bCtx) {
    return { map: null, bumpMap: null };
  }

  // Granito São Gabriel / Cinza Escuro Polido
  ctx.fillStyle = '#2c3035';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let seed = 18427;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Nuvens minerais sutis de fundo
  for (let i = 0; i < 420; i++) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const r = 6 + nextRand() * 24;
    const v = 34 + Math.floor(nextRand() * 26);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cristais característicos de quartzo, feldspato e mica (Granito São Gabriel)
  for (let i = 0; i < 12000; i++) {
    const x = Math.floor(nextRand() * size);
    const y = Math.floor(nextRand() * size);
    const w = 1 + Math.floor(nextRand() * 3);
    const h = 1 + Math.floor(nextRand() * 3);
    const pick = nextRand();
    if (pick < 0.42) {
      // Biotita escura
      const v = 18 + Math.floor(nextRand() * 18);
      ctx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.78)`;
      bCtx.fillStyle = 'rgb(112,112,112)';
    } else if (pick < 0.82) {
      // Feldspato cinza médio
      const v = 56 + Math.floor(nextRand() * 34);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.55)`;
      bCtx.fillStyle = 'rgb(138,138,138)';
    } else {
      // Brilho sutil de quartzo claro
      const v = 112 + Math.floor(nextRand() * 48);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.34)`;
      bCtx.fillStyle = 'rgb(154,154,154)';
    }
    ctx.fillRect(x, y, w, h);
    bCtx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.2, 1.0);
  map.anisotropy = 8;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 1.0);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createSubwayBacksplashTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Rejunte cinza-areia claro
  ctx.fillStyle = '#d4d0c8';
  ctx.fillRect(0, 0, w, h);

  const rows = 8;
  const cols = 4;
  const tileH = h / rows;
  const tileW = w / cols;
  const grout = 3;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? tileW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const tx = c * tileW + offset + grout * 0.5;
      const ty = r * tileH + grout * 0.5;
      const tw = tileW - grout;
      const th = tileH - grout;

      const shade = 244 + ((r * 7 + c * 13 + 16) % 7);
      const grad = ctx.createLinearGradient(tx, ty, tx, ty + th);
      grad.addColorStop(0.0, `rgb(${shade},${shade - 1},${shade - 3})`);
      grad.addColorStop(0.14, `rgb(${Math.min(255, shade + 4)},${Math.min(255, shade + 3)},${Math.min(255, shade + 1)})`);
      grad.addColorStop(0.86, `rgb(${shade - 3},${shade - 4},${shade - 6})`);
      grad.addColorStop(1.0, `rgb(${shade - 11},${shade - 12},${shade - 14})`);
      ctx.fillStyle = grad;
      ctx.fillRect(tx, ty, tw, th);

      // Chanfro cerâmico discreto (metro tile)
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tx + 2, ty + 2, tw - 4, th - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 1.0);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createBreakerPanelLabelTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Faixa superior discreta de identificação elétrica
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(10, 10, 236, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('QDC · DISJUNTORES', 128, 25);

  // Ícone amarelo discreto de atenção elétrica (220V)
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(32, 54);
  ctx.lineTo(50, 86);
  ctx.lineTo(14, 86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('!', 32, 76);

  // Legenda de circuitos
  ctx.fillStyle = '#334155';
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GERAL 50A · 127/220V', 62, 62);
  ctx.fillStyle = '#64748b';
  ctx.font = '12px sans-serif';
  ctx.fillText('C1 ILUM  C2 TOM  C3 COZ', 62, 82);
  ctx.fillText('C4 SERV  C5 EQUIP OBRA', 62, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildNbrWallOutlet(
  plateMat: THREE.Material,
  socketMat: THREE.Material,
  tag: string
): THREE.Group {
  const g = new THREE.Group();
  g.name = tag;

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.124, 0.011), plateMat);
  plate.position.set(0, 0, 0.0055);
  plate.castShadow = true;
  plate.receiveShadow = true;
  g.add(plate);

  const innerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.092, 0.004), plateMat);
  innerTrim.position.set(0, 0, 0.0115);
  g.add(innerTrim);

  for (const sy of [-0.024, 0.024]) {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.005, 6), socketMat);
    well.rotation.x = Math.PI / 2;
    well.position.set(0, sy, 0.012);
    g.add(well);

    for (const px of [-0.0055, 0, 0.0055]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.004, 6), socketMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(px, sy + (px === 0 ? 0.0038 : -0.0018), 0.0135);
      g.add(pin);
    }
  }

  return g;
}

/**
 * Constrói uma Cozinha Americana / Copa Integrada brasileira no recuo adjacente à sala
 * (canto direito-fundo de living_room, ao lado da janela panorâmica e da porta da Área de Serviço),
 * mantendo o piso contínuo em "L" para aplicação do porcelanato líquido e incluindo:
 * - Pilar arquitetônico estrutural + Quadro de Disjuntores (`name = "quadro_disjuntores"`)
 * - Bancada/Península em granito escuro polido (roughness ~0.24) sobre gabinete MDF fosco
 * - Balcão de fundo com cuba inox embutida, torneira curva cromada, backsplash cerâmico,
 *   armário aéreo compacto e pontos de tomada NBR
 * - Colisões sólidas (Box3 + footprints 2D para Paulão e carrinho plataforma)
 */
export function buildAmericanKitchen3D(
  options: AmericanKitchenLayoutOptions
): AmericanKitchenBuildResult {
  const {
    roomWidth,
    roomDepth,
    roomHeight,
    wallColorHex = 0xf7f4ee,
    plasterBumpMap = null,
  } = options;

  const halfW = roomWidth * 0.5; // +10.0
  const halfD = roomDepth * 0.5; // +7.5

  const root = new THREE.Group();
  root.name = 'cozinha_americana_integrada';

  // Materiais PBR compartilhados
  const graniteTex = createDarkGraniteTextures();
  const darkGraniteMat = new THREE.MeshPhysicalMaterial({
    color: graniteTex.map ? 0xffffff : 0x2e3238,
    map: graniteTex.map ?? undefined,
    bumpMap: graniteTex.bumpMap ?? undefined,
    bumpScale: 0.003,
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.58,
    clearcoatRoughness: 0.18,
  });

  const mdfMatteMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c7, // MDF fosco neutro (greige/areia claro brasileiro)
    roughness: 0.78,
    metalness: 0.02,
  });

  const mdfCarcassMat = new THREE.MeshStandardMaterial({
    color: 0xcbc4b7,
    roughness: 0.82,
    metalness: 0.02,
  });

  const mdfRevealMat = new THREE.MeshStandardMaterial({
    color: 0x6f6a62,
    roughness: 0.88,
    metalness: 0.02,
  });

  const toeKickMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d40, // Rodapé recuado escuro em MDF/granito
    roughness: 0.68,
    metalness: 0.06,
  });

  const warmWoodNicheMat = new THREE.MeshStandardMaterial({
    color: 0xb68b5c, // Freijó natural fosco para nicho aéreo
    roughness: 0.72,
    metalness: 0.02,
  });

  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae0,
    roughness: 0.26,
    metalness: 0.88,
  });

  const sinkBasinInnerMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ad,
    roughness: 0.34,
    metalness: 0.82,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.94,
  });

  const backsplashTex = createSubwayBacksplashTexture();
  const backsplashMat = new THREE.MeshPhysicalMaterial({
    color: backsplashTex ? 0xffffff : 0xf4f2ed,
    map: backsplashTex ?? undefined,
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
  });

  const pillarPlasterMat = new THREE.MeshPhysicalMaterial({
    color: wallColorHex,
    roughness: 0.85,
    metalness: 0.01,
    clearcoat: 0.03,
    bumpMap: plasterBumpMap ?? undefined,
    bumpScale: 0.006,
  });

  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0xbda891,
    roughness: 0.65,
    metalness: 0.04,
  });

  const outletPlateMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.36,
    metalness: 0.04,
  });

  const outletSocketMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.62,
    metalness: 0.1,
  });

  // Coordenadas exatas da Cozinha Americana (canto direito-fundo, livre da janela X∈[-0.8,5.0] e da porta X=10,Z=-2.4)
  const backWallZ = -halfD; // -7.50
  const rightWallX = halfW; // +10.00

  const pillarCenterX = rightWallX - 4.52; // +5.48 (27cm livre à direita da janela!)
  const pillarCenterZ = backWallZ + 3.22; // -4.28
  const pillarSizeX = 0.42; // X ∈ [5.27, 5.69]
  const pillarSizeZ = 0.42; // Z ∈ [-4.49, -4.07]

  // ===========================================================================
  // 1. PILAR ESTRUTURAL & SANCA/FORRO REBAIXADO DE TRANSIÇÃO DA COZINHA
  // ===========================================================================
  const pillarGroup = new THREE.Group();
  pillarGroup.name = 'pilar_cozinha_americana';

  const pillarShaft = new THREE.Mesh(
    new THREE.BoxGeometry(pillarSizeX, roomHeight, pillarSizeZ),
    pillarPlasterMat
  );
  pillarShaft.position.set(pillarCenterX, roomHeight * 0.5, pillarCenterZ);
  pillarShaft.castShadow = true;
  pillarShaft.receiveShadow = true;
  pillarGroup.add(pillarShaft);

  // Rodapé arquitetônico na base do pilar (altura 9cm, acabamento limpo em madeira/bege)
  const pillarBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(pillarSizeX + 0.024, 0.09, pillarSizeZ + 0.024),
    baseboardMat
  );
  pillarBaseboard.position.set(pillarCenterX, 0.045, pillarCenterZ);
  pillarBaseboard.receiveShadow = true;
  pillarBaseboard.visible = true;
  pillarGroup.add(pillarBaseboard);

  // Viga/forro rebaixado de gesso enquadrando o recuo da cozinha americana (Y = 3.12m..5.80m)
  const soffitBottomY = 3.12;
  const soffitH = Math.max(0.45, roomHeight - soffitBottomY);
  const soffitMinX = pillarCenterX - pillarSizeX * 0.5; // 5.27
  const soffitMaxX = rightWallX; // 10.00
  const soffitMinZ = backWallZ; // -7.50
  const soffitMaxZ = pillarCenterZ + pillarSizeZ * 0.5; // -4.07
  const soffitW = soffitMaxX - soffitMinX; // 4.73
  const soffitD = soffitMaxZ - soffitMinZ; // 3.43

  const kitchenSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(soffitW, soffitH, soffitD),
    pillarPlasterMat
  );
  kitchenSoffit.name = 'forro_rebaixado_cozinha_americana';
  kitchenSoffit.position.set(
    (soffitMinX + soffitMaxX) * 0.5,
    soffitBottomY + soffitH * 0.5,
    (soffitMinZ + soffitMaxZ) * 0.5
  );
  kitchenSoffit.receiveShadow = true;
  pillarGroup.add(kitchenSoffit);

  // 4 spots embutidos de LED branco-neutro no forro rebaixado da cozinha
  const spotTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.25,
  });
  const spotLensMat = new THREE.MeshBasicMaterial({ color: 0xfff6e5 });
  for (const sx of [6.55, 8.75]) {
    for (const sz of [-6.62, -5.05]) {
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 18), spotTrimMat);
      trim.position.set(sx, soffitBottomY - 0.005, sz);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 16), spotLensMat);
      lens.position.set(sx, soffitBottomY - 0.006, sz);
      pillarGroup.add(trim, lens);
    }
  }

  // Iluminação ambiente suave sobre a bancada e a pia (sem shadow caster extra)
  const kitchenWarmFill = new THREE.PointLight(0xfff1dc, 1.35, 7.6, 1.6);
  kitchenWarmFill.position.set(7.75, soffitBottomY - 0.18, -5.85);
  pillarGroup.add(kitchenWarmFill);

  root.add(pillarGroup);

  // ===========================================================================
  // 2. QUADRO DE DISJUNTORES EMBUTIDO NA PAREDE DO PILAR (name = "quadro_disjuntores")
  // ===========================================================================
  const breakerPanelGroup = new THREE.Group();
  breakerPanelGroup.name = 'quadro_disjuntores';
  breakerPanelGroup.userData = {
    interactiveType: 'breaker_panel',
    circuitsPowered: true,
    label: 'Quadro de Disjuntores',
  };
  // Montado na face frontal (+Z) do pilar voltada para a sala, altura ergonômica 1.56m (~30x40cm)
  breakerPanelGroup.position.set(pillarCenterX, 1.56, pillarCenterZ + pillarSizeZ * 0.5 + 0.002);

  const panelW = 0.30;
  const panelH = 0.40;
  const panelFrameMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.34,
    metalness: 0.05,
  });
  const panelInteriorMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.58,
    metalness: 0.08,
  });
  const dinRailMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.78,
  });
  const breakerBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.42,
    metalness: 0.04,
  });
  const breakerToggleBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.42,
    metalness: 0.06,
  });
  const breakerToggleMainMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.08,
  });
  const breakerSmokeDoorMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });

  // Moldura branca de embutir (30 x 40 cm)
  const outerBezel = new THREE.Mesh(new THREE.BoxGeometry(panelW, panelH, 0.014), panelFrameMat);
  outerBezel.name = 'quadro_disjuntores_moldura';
  outerBezel.position.set(0, 0, 0.007);
  outerBezel.castShadow = true;
  outerBezel.receiveShadow = true;
  breakerPanelGroup.add(outerBezel);

  // Espelho interno recuado com trilho DIN e mini-disjuntores visíveis através da tampa fumê
  const innerBack = new THREE.Mesh(
    new THREE.BoxGeometry(panelW - 0.036, panelH - 0.04, 0.006),
    panelInteriorMat
  );
  innerBack.position.set(0, 0, 0.0145);
  breakerPanelGroup.add(innerBack);

  // Duas fileiras de disjuntores DIN (geral + circuitos da sala/cozinha/serviço)
  for (const rowY of [0.072, -0.025]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.004), dinRailMat);
    rail.position.set(0, rowY, 0.018);
    breakerPanelGroup.add(rail);

    for (let i = 0; i < 6; i++) {
      const bx = -0.09 + i * 0.036;
      const moduleMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.031, 0.062, 0.012),
        breakerBodyMat
      );
      moduleMesh.position.set(bx, rowY, 0.021);
      const isMain = rowY > 0 && i === 0;
      const toggle = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.014, 0.008),
        isMain ? breakerToggleMainMat : breakerToggleBlueMat
      );
      toggle.position.set(bx, rowY + 0.006, 0.028);
      breakerPanelGroup.add(moduleMesh, toggle);
    }
  }

  // Etiqueta discreta de circuitos + aviso elétrico na base interna
  const labelTex = createBreakerPanelLabelTexture();
  const labelPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.088),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: labelTex ?? undefined,
      roughness: 0.45,
      metalness: 0.02,
    })
  );
  labelPlate.position.set(0, -0.125, 0.0185);
  breakerPanelGroup.add(labelPlate);

  // Indicador discreto de rede energizada
  const powerLed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  powerLed.rotation.x = Math.PI / 2;
  powerLed.position.set(0.112, 0.155, 0.019);
  breakerPanelGroup.add(powerLed);

  // Tampa frontal fechada semitransparente (acrílico leitoso/fumê claro) + trinco lateral
  const coverDoor = new THREE.Mesh(
    new THREE.BoxGeometry(panelW - 0.026, panelH - 0.026, 0.008),
    breakerSmokeDoorMat
  );
  coverDoor.name = 'quadro_disjuntores_tampa';
  coverDoor.position.set(0, 0, 0.032);
  coverDoor.renderOrder = 2;
  breakerPanelGroup.add(coverDoor);

  // Moldura fina perimetral da tampa e fecho push-click
  const doorLipTop = new THREE.Mesh(new THREE.BoxGeometry(panelW - 0.024, 0.012, 0.01), panelFrameMat);
  doorLipTop.position.set(0, (panelH - 0.036) * 0.5, 0.032);
  const doorLipBot = new THREE.Mesh(new THREE.BoxGeometry(panelW - 0.024, 0.012, 0.01), panelFrameMat);
  doorLipBot.position.set(0, -(panelH - 0.036) * 0.5, 0.032);
  const doorLatch = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.01), brushedSteelMat);
  doorLatch.position.set(panelW * 0.5 - 0.022, 0, 0.035);
  breakerPanelGroup.add(doorLipTop, doorLipBot, doorLatch);

  root.add(breakerPanelGroup);

  // ===========================================================================
  // 3. BALCÃO DE FUNDO (PIA INOX + TORNEIRA CURVA + BACKSPLASH + ARMÁRIO AÉREO)
  // ===========================================================================
  const backCounterGroup = new THREE.Group();
  backCounterGroup.name = 'cozinha_balcao_pia';

  const backMinX = pillarCenterX + pillarSizeX * 0.5 + 0.01; // 5.70
  const backMaxX = rightWallX - 0.02; // 9.98
  const backLen = backMaxX - backMinX; // 4.28m
  const backCenterX = (backMinX + backMaxX) * 0.5; // 7.84
  const cabinetDepth = 0.62;
  const toeKickH = 0.12;
  const cabinetBodyH = 0.75; // topo em Y = 0.87
  const counterThick = 0.045; // topo do granito em Y = 0.915

  // Rodapé recuado do balcão de fundo
  const backToeKick = new THREE.Mesh(
    new THREE.BoxGeometry(backLen - 0.02, toeKickH, cabinetDepth - 0.08),
    toeKickMat
  );
  backToeKick.position.set(backCenterX, toeKickH * 0.5, backWallZ + (cabinetDepth - 0.08) * 0.5);
  backToeKick.castShadow = true;
  backToeKick.receiveShadow = true;
  backCounterGroup.add(backToeKick);

  // Carcaça do gabinete inferior
  const backCarcass = new THREE.Mesh(
    new THREE.BoxGeometry(backLen, cabinetBodyH, cabinetDepth - 0.02),
    mdfCarcassMat
  );
  backCarcass.position.set(
    backCenterX,
    toeKickH + cabinetBodyH * 0.5,
    backWallZ + (cabinetDepth - 0.02) * 0.5
  );
  backCarcass.castShadow = true;
  backCarcass.receiveShadow = true;
  backCounterGroup.add(backCarcass);

  // Frentes de portas e gavetas em MDF fosco (4 portas + 1 coluna de 3 gavetas à direita)
  const frontZ = backWallZ + cabinetDepth;
  const doorModuleCount = 5;
  const modW = (backLen - 0.04) / doorModuleCount;
  for (let m = 0; m < doorModuleCount; m++) {
    const mx = backMinX + 0.02 + modW * (m + 0.5);
    if (m === doorModuleCount - 1) {
      // Módulo direito com 3 gavetas (talheres + 2 panelas)
      const drawerHeights = [0.16, 0.27, 0.27];
      let curY = toeKickH + cabinetBodyH - 0.012;
      for (const dh of drawerHeights) {
        const dy = curY - dh * 0.5;
        const dFront = new THREE.Mesh(
          new THREE.BoxGeometry(modW - 0.012, dh - 0.01, 0.022),
          mdfMatteMat
        );
        dFront.position.set(mx, dy, frontZ);
        dFront.castShadow = true;
        dFront.receiveShadow = true;
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.012, 0.022),
          brushedSteelMat
        );
        handle.position.set(mx, dy + dh * 0.22, frontZ + 0.018);
        backCounterGroup.add(dFront, handle);
        curY -= dh + 0.008;
      }
    } else {
      // Portas de abrir com friso de sombra e puxador metálico discreto
      const doorMesh = new THREE.Mesh(
        new THREE.BoxGeometry(modW - 0.012, cabinetBodyH - 0.016, 0.022),
        mdfMatteMat
      );
      doorMesh.position.set(mx, toeKickH + cabinetBodyH * 0.5, frontZ);
      doorMesh.castShadow = true;
      doorMesh.receiveShadow = true;

      const pullSide = m % 2 === 0 ? 1 : -1;
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.16, 0.022),
        brushedSteelMat
      );
      handle.position.set(
        mx + pullSide * (modW * 0.5 - 0.065),
        toeKickH + cabinetBodyH - 0.14,
        frontZ + 0.018
      );
      backCounterGroup.add(doorMesh, handle);
    }
  }

  // Tampo de granito escuro polido com recorte limpo para a cuba de aço inox (X = 7.85, Z = -7.14)
  const counterTopY = toeKickH + cabinetBodyH; // 0.87
  const counterDepth = cabinetDepth + 0.045; // 0.665 -> Z ∈ [-7.50, -6.835]
  const sinkCenterX = backCenterX + 0.02; // 7.86
  const sinkW = 0.60;
  const sinkD = 0.40;
  const sinkMinX = sinkCenterX - sinkW * 0.5;
  const sinkMaxX = sinkCenterX + sinkW * 0.5;
  const sinkCenterZ = backWallZ + 0.35; // -7.15
  const sinkMinZ = sinkCenterZ - sinkD * 0.5;
  const sinkMaxZ = sinkCenterZ + sinkD * 0.5;

  const addGraniteSlab = (x0: number, x1: number, z0: number, z1: number, y0: number, h: number) => {
    const sw = x1 - x0;
    const sd = z1 - z0;
    if (sw <= 0.005 || sd <= 0.005) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sw, h, sd), darkGraniteMat);
    mesh.position.set((x0 + x1) * 0.5, y0 + h * 0.5, (z0 + z1) * 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    backCounterGroup.add(mesh);
  };

  // 4 peças coplanares em volta do recorte da cuba (evita z-fighting e cria cavidade real!)
  addGraniteSlab(backMinX - 0.01, sinkMinX, backWallZ, backWallZ + counterDepth, counterTopY, counterThick);
  addGraniteSlab(sinkMaxX, backMaxX + 0.01, backWallZ, backWallZ + counterDepth, counterTopY, counterThick);
  addGraniteSlab(sinkMinX, sinkMaxX, backWallZ, sinkMinZ, counterTopY, counterThick);
  addGraniteSlab(sinkMinX, sinkMaxX, sinkMaxZ, backWallZ + counterDepth, counterTopY, counterThick);

  // Frontão de granito de 12cm encostado na parede de fundo e lateral direita
  const frontaoH = 0.12;
  addGraniteSlab(
    backMinX - 0.01,
    backMaxX + 0.01,
    backWallZ,
    backWallZ + 0.024,
    counterTopY + counterThick,
    frontaoH
  );
  addGraniteSlab(
    backMaxX - 0.022,
    backMaxX + 0.01,
    backWallZ + 0.024,
    backWallZ + counterDepth,
    counterTopY + counterThick,
    frontaoH
  );

  // Cuba de aço inox embutida com borda chanfrada, fundo e ralo metálico
  const sinkGroup = new THREE.Group();
  sinkGroup.name = 'cuba_inox_cozinha';
  const sinkDepthY = 0.17;
  const sinkRimY = counterTopY + counterThick; // 0.915

  const sinkBottom = new THREE.Mesh(
    new THREE.BoxGeometry(sinkW, 0.014, sinkD),
    sinkBasinInnerMat
  );
  sinkBottom.position.set(sinkCenterX, sinkRimY - sinkDepthY, sinkCenterZ);
  sinkBottom.receiveShadow = true;

  const sinkWallBack = new THREE.Mesh(
    new THREE.BoxGeometry(sinkW, sinkDepthY, 0.012),
    sinkBasinInnerMat
  );
  sinkWallBack.position.set(sinkCenterX, sinkRimY - sinkDepthY * 0.5, sinkMinZ + 0.006);

  const sinkWallFront = new THREE.Mesh(
    new THREE.BoxGeometry(sinkW, sinkDepthY, 0.012),
    sinkBasinInnerMat
  );
  sinkWallFront.position.set(sinkCenterX, sinkRimY - sinkDepthY * 0.5, sinkMaxZ - 0.006);

  const sinkWallLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, sinkDepthY, sinkD),
    sinkBasinInnerMat
  );
  sinkWallLeft.position.set(sinkMinX + 0.006, sinkRimY - sinkDepthY * 0.5, sinkCenterZ);

  const sinkWallRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, sinkDepthY, sinkD),
    sinkBasinInnerMat
  );
  sinkWallRight.position.set(sinkMaxX - 0.006, sinkRimY - sinkDepthY * 0.5, sinkCenterZ);

  // Borda superior em aço inox escovado
  const rimT = 0.022;
  const rimH = 0.007;
  const rimBack = new THREE.Mesh(new THREE.BoxGeometry(sinkW + rimT * 2, rimH, rimT), brushedSteelMat);
  rimBack.position.set(sinkCenterX, sinkRimY + rimH * 0.5, sinkMinZ - rimT * 0.45);
  const rimFront = new THREE.Mesh(new THREE.BoxGeometry(sinkW + rimT * 2, rimH, rimT), brushedSteelMat);
  rimFront.position.set(sinkCenterX, sinkRimY + rimH * 0.5, sinkMaxZ + rimT * 0.45);
  const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, sinkD), brushedSteelMat);
  rimLeft.position.set(sinkMinX - rimT * 0.45, sinkRimY + rimH * 0.5, sinkCenterZ);
  const rimRight = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, sinkD), brushedSteelMat);
  rimRight.position.set(sinkMaxX + rimT * 0.45, sinkRimY + rimH * 0.5, sinkCenterZ);

  // Válvula/ralo inox no fundo da cuba
  const drainRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.006, 20),
    brushedSteelMat
  );
  drainRing.position.set(sinkCenterX, sinkRimY - sinkDepthY + 0.009, sinkCenterZ - 0.02);
  const drainHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16),
    outletSocketMat
  );
  drainHole.position.set(sinkCenterX, sinkRimY - sinkDepthY + 0.01, sinkCenterZ - 0.02);

  sinkGroup.add(
    sinkBottom,
    sinkWallBack,
    sinkWallFront,
    sinkWallLeft,
    sinkWallRight,
    rimBack,
    rimFront,
    rimLeft,
    rimRight,
    drainRing,
    drainHole
  );
  backCounterGroup.add(sinkGroup);

  // Torneira metálica curva (bica alta cromada com monocomando lateral)
  const faucetGroup = new THREE.Group();
  faucetGroup.name = 'torneira_cozinha_americana';
  const faucetBaseZ = sinkMinZ - 0.075;
  faucetGroup.position.set(sinkCenterX, sinkRimY, faucetBaseZ);

  const faucetDeckFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.03, 0.018, 18),
    chromeMat
  );
  faucetDeckFlange.position.set(0, 0.009, 0);

  const faucetBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.023, 0.115, 18),
    chromeMat
  );
  faucetBody.position.set(0, 0.068, 0);
  faucetBody.castShadow = true;

  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.11, 0),
    new THREE.Vector3(0, 0.255, 0.012),
    new THREE.Vector3(0, 0.345, 0.078),
    new THREE.Vector3(0, 0.348, 0.165),
    new THREE.Vector3(0, 0.285, 0.215),
    new THREE.Vector3(0, 0.238, 0.222),
  ]);
  const spoutMesh = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 28, 0.0115, 12, false), chromeMat);
  spoutMesh.castShadow = true;

  const aerator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0135, 0.0125, 0.022, 14),
    brushedSteelMat
  );
  aerator.position.set(0, 0.23, 0.223);

  const leverHub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 12), chromeMat);
  leverHub.rotation.z = Math.PI / 2;
  leverHub.position.set(0.03, 0.088, 0.004);
  const leverHandle = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.085), chromeMat);
  leverHandle.position.set(0.044, 0.095, 0.032);
  leverHandle.rotation.x = -0.18;

  faucetGroup.add(faucetDeckFlange, faucetBody, spoutMesh, aerator, leverHub, leverHandle);
  backCounterGroup.add(faucetGroup);

  // Faixa de revestimento cerâmico (backsplash) na parede de fundo e retorno direito
  const backsplashMinY = sinkRimY + frontaoH; // 1.035
  const backsplashMaxY = 1.68;
  const backsplashH = backsplashMaxY - backsplashMinY; // 0.645m
  const backsplashPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(backLen + 0.02, backsplashH),
    backsplashMat
  );
  backsplashPlane.name = 'backsplash_ceramico_cozinha';
  backsplashPlane.position.set(backCenterX, backsplashMinY + backsplashH * 0.5, backWallZ + 0.012);
  backsplashPlane.receiveShadow = true;
  backCounterGroup.add(backsplashPlane);

  const backsplashReturnMat = backsplashMat.clone();
  if (backsplashTex) {
    const returnTex = backsplashTex.clone();
    returnTex.repeat.set(0.85, 1.0);
    returnTex.needsUpdate = true;
    backsplashReturnMat.map = returnTex;
  }
  const backsplashReturn = new THREE.Mesh(
    new THREE.PlaneGeometry(counterDepth, backsplashH),
    backsplashReturnMat
  );
  backsplashReturn.rotation.y = -Math.PI / 2;
  backsplashReturn.position.set(
    rightWallX - 0.012,
    backsplashMinY + backsplashH * 0.5,
    backWallZ + counterDepth * 0.5
  );
  backsplashReturn.receiveShadow = true;
  backCounterGroup.add(backsplashReturn);

  // Pontos de tomada NBR-14136 sobre a bancada (no backsplash)
  for (const [idx, ox] of [backMinX + 0.85, backMaxX - 0.72].entries()) {
    const outlet = buildNbrWallOutlet(outletPlateMat, outletSocketMat, `tomada_cozinha_${idx + 1}`);
    outlet.position.set(ox, 1.24, backWallZ + 0.013);
    backCounterGroup.add(outlet);
  }

  // Armário aéreo compacto (MDF fosco + nicho aberto em madeira freijó + fita LED inferior)
  const upperGroup = new THREE.Group();
  upperGroup.name = 'armario_aereo_cozinha';
  const upperMinY = backsplashMaxY; // 1.68
  const upperH = 0.72; // topo em Y = 2.40
  const upperD = 0.36;
  const upperMinX = backMinX + 0.04; // 5.74
  const upperMaxX = backMaxX - 0.04; // 9.94
  const nicheW = 0.92;
  const closedW = upperMaxX - (upperMinX + nicheW);

  // Nicho aberto esquerdo em madeira freijó
  const nicheCenterX = upperMinX + nicheW * 0.5;
  const nicheThick = 0.024;
  const nicheTop = new THREE.Mesh(new THREE.BoxGeometry(nicheW, nicheThick, upperD), warmWoodNicheMat);
  nicheTop.position.set(nicheCenterX, upperMinY + upperH - nicheThick * 0.5, backWallZ + upperD * 0.5);
  const nicheBot = new THREE.Mesh(new THREE.BoxGeometry(nicheW, nicheThick, upperD), warmWoodNicheMat);
  nicheBot.position.set(nicheCenterX, upperMinY + nicheThick * 0.5, backWallZ + upperD * 0.5);
  const nicheMid = new THREE.Mesh(new THREE.BoxGeometry(nicheW - 0.04, 0.02, upperD - 0.04), warmWoodNicheMat);
  nicheMid.position.set(nicheCenterX, upperMinY + upperH * 0.5, backWallZ + (upperD - 0.04) * 0.5);
  const nicheLeft = new THREE.Mesh(new THREE.BoxGeometry(nicheThick, upperH, upperD), warmWoodNicheMat);
  nicheLeft.position.set(upperMinX + nicheThick * 0.5, upperMinY + upperH * 0.5, backWallZ + upperD * 0.5);
  const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(nicheW, upperH, 0.018), warmWoodNicheMat);
  nicheBack.position.set(nicheCenterX, upperMinY + upperH * 0.5, backWallZ + 0.009);
  upperGroup.add(nicheTop, nicheBot, nicheMid, nicheLeft, nicheBack);

  // Corpo fechado do armário aéreo (3 portas de MDF fosco)
  const closedStartX = upperMinX + nicheW;
  const closedCenterX = closedStartX + closedW * 0.5;
  const upperCarcass = new THREE.Mesh(
    new THREE.BoxGeometry(closedW, upperH, upperD - 0.022),
    mdfCarcassMat
  );
  upperCarcass.position.set(
    closedCenterX,
    upperMinY + upperH * 0.5,
    backWallZ + (upperD - 0.022) * 0.5
  );
  upperCarcass.castShadow = true;
  upperCarcass.receiveShadow = true;
  upperGroup.add(upperCarcass);

  const upperDoorCount = 4;
  const upperDoorW = closedW / upperDoorCount;
  for (let d = 0; d < upperDoorCount; d++) {
    const dx = closedStartX + upperDoorW * (d + 0.5);
    const uDoor = new THREE.Mesh(
      new THREE.BoxGeometry(upperDoorW - 0.012, upperH - 0.014, 0.022),
      mdfMatteMat
    );
    uDoor.position.set(dx, upperMinY + upperH * 0.5, backWallZ + upperD - 0.011);
    uDoor.castShadow = true;
    uDoor.receiveShadow = true;

    // Puxador perfil metálico discreto na base inferior da porta aérea
    const edgePull = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.012, 0.016),
      brushedSteelMat
    );
    edgePull.position.set(dx, upperMinY + 0.032, backWallZ + upperD + 0.004);
    upperGroup.add(uDoor, edgePull);
  }

  // Perfil LED quente embutido sob o armário aéreo iluminando a pia
  const underCabLed = new THREE.Mesh(
    new THREE.BoxGeometry(upperMaxX - upperMinX - 0.16, 0.012, 0.022),
    new THREE.MeshBasicMaterial({ color: 0xffe8bd })
  );
  underCabLed.position.set(
    (upperMinX + upperMaxX) * 0.5,
    upperMinY - 0.006,
    backWallZ + upperD * 0.55
  );
  upperGroup.add(underCabLed);

  backCounterGroup.add(upperGroup);
  root.add(backCounterGroup);

  // ===========================================================================
  // 4. BANCADA / PENÍNSULA EM GRANITO ESCURO DIVIDINDO PARCIALMENTE A SALA
  //    Ancorada ao pilar (X = 5.69..8.38, Z = -4.64..-3.86)
  //    Deixa corredor generoso de 1.62m entre X = 8.38 e X = 10.00 até a porta da Área de Serviço!
  // ===========================================================================
  const peninsulaGroup = new THREE.Group();
  peninsulaGroup.name = 'cozinha_peninsula_granito';

  const penMinX = pillarCenterX + pillarSizeX * 0.5; // 5.69
  const penMaxX = 8.36; // corredor livre de 1.64m até a parede direita (X = 10.00)
  const penLen = penMaxX - penMinX; // 2.67m
  const penCenterX = (penMinX + penMaxX) * 0.5; // 7.025
  const penCabinetD = 0.54;
  const penCabinetCenterZ = pillarCenterZ - 0.03; // -4.31 -> gabinete Z ∈ [-4.58, -4.04]
  const penTopMinZ = penCabinetCenterZ - penCabinetD * 0.5 - 0.04; // -4.62 (lado cozinha)
  const penTopMaxZ = penCabinetCenterZ + penCabinetD * 0.5 + 0.18; // -3.86 (beiral p/ banquetas lado sala!)
  const penTopD = penTopMaxZ - penTopMinZ; // 0.76m
  const penTopCenterZ = (penTopMinZ + penTopMaxZ) * 0.5; // -4.24
  const penSlabThick = 0.05; // tampo em meia-esquadria 5cm (Y = 0.87..0.92)

  // Rodapé recuado do gabinete da península
  const penToeKick = new THREE.Mesh(
    new THREE.BoxGeometry(penLen - 0.08, toeKickH, penCabinetD - 0.10),
    toeKickMat
  );
  penToeKick.position.set(penCenterX - 0.02, toeKickH * 0.5, penCabinetCenterZ);
  penToeKick.castShadow = true;
  penToeKick.receiveShadow = true;
  peninsulaGroup.add(penToeKick);

  // Carcaça central em MDF fosco
  const penCarcass = new THREE.Mesh(
    new THREE.BoxGeometry(penLen - 0.04, cabinetBodyH, penCabinetD - 0.02),
    mdfCarcassMat
  );
  penCarcass.position.set(penCenterX - 0.02, toeKickH + cabinetBodyH * 0.5, penCabinetCenterZ);
  penCarcass.castShadow = true;
  penCarcass.receiveShadow = true;
  peninsulaGroup.add(penCarcass);

  // Portas e gavetas na face interna da cozinha (-Z)
  const penDoorCount = 4;
  const penDoorW = (penLen - 0.08) / penDoorCount;
  const penInnerFaceZ = penCabinetCenterZ - penCabinetD * 0.5;
  for (let i = 0; i < penDoorCount; i++) {
    const px = penMinX + 0.02 + penDoorW * (i + 0.5);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(penDoorW - 0.012, cabinetBodyH - 0.016, 0.022),
      mdfMatteMat
    );
    door.position.set(px, toeKickH + cabinetBodyH * 0.5, penInnerFaceZ);
    door.castShadow = true;
    door.receiveShadow = true;

    const pullSide = i % 2 === 0 ? 1 : -1;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.16, 0.022),
      brushedSteelMat
    );
    handle.position.set(
      px + pullSide * (penDoorW * 0.5 - 0.06),
      toeKickH + cabinetBodyH - 0.14,
      penInnerFaceZ - 0.018
    );
    peninsulaGroup.add(door, handle);
  }

  // Painel frontal voltado para a sala (+Z) em MDF fosco com divisórias sutis
  const penOuterFaceZ = penCabinetCenterZ + penCabinetD * 0.5;
  const panelSections = 3;
  const secW = (penLen - 0.06) / panelSections;
  for (let s = 0; s < panelSections; s++) {
    const sx = penMinX + 0.02 + secW * (s + 0.5);
    const frontPanel = new THREE.Mesh(
      new THREE.BoxGeometry(secW - 0.014, cabinetBodyH - 0.012, 0.022),
      mdfMatteMat
    );
    frontPanel.position.set(sx, toeKickH + cabinetBodyH * 0.5, penOuterFaceZ);
    frontPanel.castShadow = true;
    frontPanel.receiveShadow = true;
    peninsulaGroup.add(frontPanel);

    if (s < panelSections - 1) {
      const groove = new THREE.Mesh(
        new THREE.BoxGeometry(0.01, cabinetBodyH - 0.016, 0.016),
        mdfRevealMat
      );
      groove.position.set(sx + secW * 0.5, toeKickH + cabinetBodyH * 0.5, penOuterFaceZ - 0.002);
      peninsulaGroup.add(groove);
    }
  }

  // Fechamento lateral direito da península (MDF fosco + cascata/borda de granito)
  const penRightCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, cabinetBodyH, penCabinetD),
    mdfMatteMat
  );
  penRightCap.position.set(penMaxX - 0.032, toeKickH + cabinetBodyH * 0.5, penCabinetCenterZ);
  penRightCap.castShadow = true;
  penRightCap.receiveShadow = true;
  peninsulaGroup.add(penRightCap);

  // Tampo principal da península em granito escuro polido (roughness ~0.24)
  const penGraniteTop = new THREE.Mesh(
    new THREE.BoxGeometry(penLen + 0.02, penSlabThick, penTopD),
    darkGraniteMat
  );
  penGraniteTop.name = 'tampo_peninsula_granito_escuro';
  penGraniteTop.position.set(
    penCenterX + 0.01,
    counterTopY + penSlabThick * 0.5,
    penTopCenterZ
  );
  penGraniteTop.castShadow = true;
  penGraniteTop.receiveShadow = true;
  peninsulaGroup.add(penGraniteTop);

  // Tomada de apoio integrada na face lateral do pilar junto à península
  const penOutlet = buildNbrWallOutlet(outletPlateMat, outletSocketMat, 'tomada_peninsula_cozinha');
  penOutlet.rotation.y = Math.PI / 2;
  penOutlet.position.set(pillarCenterX + pillarSizeX * 0.5 + 0.002, 1.08, penTopCenterZ);
  peninsulaGroup.add(penOutlet);

  root.add(peninsulaGroup);

  // ===========================================================================
  // 5. COLISORES SÓLIDOS (BOX3 PARA PAULÃO + FOOTPRINTS 2D PARA CARRINHO)
  // ===========================================================================
  const colliders: THREE.Box3[] = [
    // Balcão de fundo (pia + gabinete)
    new THREE.Box3(
      new THREE.Vector3(backMinX - 0.02, 0.0, backWallZ),
      new THREE.Vector3(rightWallX, 2.45, backWallZ + counterDepth + 0.02)
    ),
    // Pilar estrutural com Quadro de Disjuntores
    new THREE.Box3(
      new THREE.Vector3(
        pillarCenterX - pillarSizeX * 0.5 - 0.01,
        0.0,
        pillarCenterZ - pillarSizeZ * 0.5 - 0.01
      ),
      new THREE.Vector3(
        pillarCenterX + pillarSizeX * 0.5 + 0.01,
        roomHeight,
        pillarCenterZ + pillarSizeZ * 0.5 + 0.02
      )
    ),
    // Bancada / Península em granito e gabinete inferior
    new THREE.Box3(
      new THREE.Vector3(penMinX - 0.01, 0.0, penTopMinZ - 0.01),
      new THREE.Vector3(penMaxX + 0.03, 1.05, penTopMaxZ + 0.01)
    ),
  ];

  const equipmentFootprints: ArchitecturalFootprint2D[] = colliders.map((box) => ({
    cx: (box.min.x + box.max.x) * 0.5,
    cz: (box.min.z + box.max.z) * 0.5,
    hw: (box.max.x - box.min.x) * 0.5,
    hd: (box.max.z - box.min.z) * 0.5,
  }));

  return {
    group: root,
    breakerPanelGroup,
    colliders,
    equipmentFootprints,
  };
}
