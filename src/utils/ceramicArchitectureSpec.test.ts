import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CERAMIC_BASE_RGB,
  CERAMIC_GRID_COUNT,
  CERAMIC_GROUT_PX,
  CERAMIC_GROUT_RGB,
  CERAMIC_INTACT_ROUGHNESS_MAX,
  CERAMIC_INTACT_ROUGHNESS_MIN,
  CERAMIC_MATTE_FEATURE_ROUGHNESS,
  CLOSED_ROOM_ARCHITECTURE_SPECS,
  computeRoomBaseboardSegments,
  generateRealisticCeramicLayout,
  getLocalizedGreaseCount,
} from './ceramicArchitectureSpec.ts';

const ROOT_DIR = process.cwd();

test('realistic ceramic layout uses thin tone-on-tone grout and light beige/cream residential base', () => {
  const layout = generateRealisticCeramicLayout();
  assert.equal(layout.tiles.length, CERAMIC_GRID_COUNT * CERAMIC_GRID_COUNT);
  assert.ok(CERAMIC_GROUT_PX > 1.5 && CERAMIC_GROUT_PX <= 3.0, 'grout must be thin and natural');

  // Light beige / cream base tone (ACES-calibrated)
  assert.ok(CERAMIC_BASE_RGB.r > CERAMIC_BASE_RGB.g && CERAMIC_BASE_RGB.g > CERAMIC_BASE_RGB.b);
  assert.ok(CERAMIC_BASE_RGB.r >= 198 && CERAMIC_BASE_RGB.b >= 165);

  // Grout is encardido gray/beige tone-on-tone (never pitch black)
  assert.ok(CERAMIC_GROUT_RGB.r >= 135 && CERAMIC_GROUT_RGB.g >= 125 && CERAMIC_GROUT_RGB.b >= 115);
  assert.ok(CERAMIC_GROUT_RGB.r < CERAMIC_BASE_RGB.r - 35);
});

test('per-tile tonal variation stays within realistic ~3% to 5% range and roughness contrast is PBR-accurate', () => {
  const layout = generateRealisticCeramicLayout();
  let minScale = Infinity;
  let maxScale = -Infinity;

  for (const tile of layout.tiles) {
    minScale = Math.min(minScale, tile.toneScale);
    maxScale = Math.max(maxScale, tile.toneScale);
    assert.ok(
      tile.toneScale >= 0.95 && tile.toneScale <= 1.05,
      `tile toneScale ${tile.toneScale} should stay within ±5%`
    );
    assert.ok(
      tile.intactRoughness >= CERAMIC_INTACT_ROUGHNESS_MIN &&
        tile.intactRoughness <= CERAMIC_INTACT_ROUGHNESS_MAX,
      `intact roughness ${tile.intactRoughness} must be within 0.45..0.55`
    );
  }

  assert.ok(maxScale - minScale >= 0.05 && maxScale - minScale <= 0.1, 'tiles should vary subtly by ~3-5%');
  assert.equal(CERAMIC_MATTE_FEATURE_ROUGHNESS, 0.95);
});

test('fine angular cracks are concentrated in 10% to 15% of tiles with zero repeated round blotches', () => {
  const layout = generateRealisticCeramicLayout();
  assert.ok(
    layout.crackedTileRatio >= 0.1 && layout.crackedTileRatio <= 0.15,
    `crackedTileRatio ${layout.crackedTileRatio} must be between 10% and 15%`
  );
  assert.equal(layout.crackedTileCount, 5);

  for (const tile of layout.tiles) {
    for (const crack of tile.cracks) {
      assert.ok(crack.points.length >= 3, 'angular crack should have multiple straight segments');
      assert.ok(crack.width > 0.4 && crack.width <= 1.35, 'crack line must remain fine');
    }
  }

  // Diffuse dust veils are very low alpha (not dark circles on every tile)
  assert.ok(layout.dustVeils.length > 0 && layout.dustVeils.length <= 8);
  for (const veil of layout.dustVeils) {
    assert.ok(veil.alpha > 0 && veil.alpha <= 0.1);
  }
});

test('localized grease/oil stains are restricted to 2 or 3 organic spots per environment', () => {
  const envs = ['living_room', 'kitchen', 'bathroom', 'school', 'garage', 'backyard'] as const;
  for (const env of envs) {
    const count = getLocalizedGreaseCount(env);
    assert.ok(count === 2 || count === 3, `${env} grease stain count (${count}) must be 2 or 3`);
  }
});

test('all closed interior rooms have a wide window, a 3D door on a distinct wall, and door-cleared baseboards', () => {
  const closedRooms = ['living_room', 'kitchen', 'bathroom', 'school'] as const;
  for (const roomId of closedRooms) {
    const spec = CLOSED_ROOM_ARCHITECTURE_SPECS[roomId];
    assert.ok(spec, `missing architecture spec for ${roomId}`);
    assert.notEqual(
      spec.window.wall,
      spec.door.wall,
      `${roomId} window and door should be on separate walls`
    );
    assert.ok(spec.window.width >= 3.0 && spec.window.height >= 1.4, `${roomId} window must be wide`);
    assert.ok(spec.door.width >= 0.88 && spec.door.height >= 2.1, `${roomId} door must be full height`);

    const segments = computeRoomBaseboardSegments(spec);
    assert.ok(segments.length >= 3, `${roomId} must have baseboards across walls`);

    const doorHalf = spec.door.width * 0.5;
    const doorMin = spec.door.alongCoord - doorHalf;
    const doorMax = spec.door.alongCoord + doorHalf;

    for (const seg of segments) {
      assert.ok(seg.end > seg.start, 'baseboard segment must have positive length');
      if (seg.wall === spec.door.wall) {
        const overlapsDoor = seg.start < doorMax && seg.end > doorMin;
        assert.equal(overlapsDoor, false, `${roomId} baseboard segment must not cross the 3D door opening`);
      }
    }
  }
});

test('PBR ceramic maps, architectural daylight window/door, and epoxy reflection envMap are wired in scene modules', () => {
  const texturesSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/textures.ts'), 'utf8');
  const roomSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/room.ts'), 'utf8');
  const archSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/roomArchitecture3D.ts'), 'utf8');
  const engineSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/engine.ts'), 'utf8');

  // PBR ceramic textures
  assert.match(texturesSrc, /export function generateOldTileNormalTexture/);
  assert.match(texturesSrc, /generateRealisticCeramicLayout/);
  assert.match(texturesSrc, /CERAMIC_MATTE_FEATURE_ROUGHNESS/);

  // Room wiring: normalMap + bumpMap + roughnessMap + architecture across closed rooms
  assert.match(roomSrc, /ceramicNormalTex\s*=\s*generateOldTileNormalTexture/);
  assert.match(roomSrc, /normalMap:\s*ceramicNormalTex/);
  assert.match(roomSrc, /populateClosedRoomArchitecture\(livingGroup,\s*'living_room'\)/);
  assert.match(roomSrc, /populateClosedRoomArchitecture\(kitchenGroup,\s*'kitchen'\)/);
  assert.match(roomSrc, /populateClosedRoomArchitecture\(bathGroup,\s*'bathroom'\)/);
  assert.match(roomSrc, /populateClosedRoomArchitecture\(schoolGroup,\s*'school'\)/);

  // Architecture 3D elements: matte black aluminum window, floor daylight pool, 3D door with handle, baseboards
  assert.match(archSrc, /createWideDaylightWindow3D/);
  assert.match(archSrc, /createWindowFloorLightPool3D/);
  assert.match(archSrc, /createArchitecturalDoor3D/);
  assert.match(archSrc, /createRoomBaseboards3D/);
  assert.match(archSrc, /color:\s*0x181b20/); // matte black aluminum frame

  // Engine wiring: localized grease count + PMREM window/mullion reflections + high-gloss epoxy
  assert.match(engineSrc, /getLocalizedGreaseCount\(activeEnv\.id\)/);
  assert.match(engineSrc, /buildPerRoomEnvironmentTexture\('school'\)/);
  assert.match(engineSrc, /0xd8ecff,\s*3\.1/);
  assert.match(engineSrc, /envMapIntensity:\s*2\.2/);
  assert.match(engineSrc, /clearcoat:\s*1\.0/);
});

test('interactive 3D door (0°->85°), sliding window sash, dust motes, and doorstep delivery work end-to-end', async () => {
  const THREE = await import('three');
  const {
    MAX_DOOR_OPEN_RAD,
    createWallWithDoorOpeningGeometry,
    populateClosedRoomArchitecture,
  } = await import('../scene/roomArchitecture3D.ts');
  const {
    chooseNeededDeliveryComponent,
    createInitial45m2LogisticsState,
    deliverReplacementGallonToLogistics,
  } = await import('./scalePalletLogistics.ts');

  // 1. Cutout real da parede para o vão da porta
  const cutoutGeo = createWallWithDoorOpeningGeometry(10, 4, 1.8, 1.0, 2.2);
  assert.ok(cutoutGeo.attributes.position.count > 4, 'wall with doorway cutout should have polygon vertices');
  assert.ok(cutoutGeo.attributes.uv.count === cutoutGeo.attributes.position.count);

  // 2. Popula arquitetura interativa e valida porta 0°->85°, luz dinâmica, janela de correr e partículas de brisa
  const roomGroup = new THREE.Group();
  const archGroup = populateClosedRoomArchitecture(roomGroup, 'living_room');
  const ctrl = archGroup.userData.archController as {
    isDoorOpen: boolean;
    isWindowOpen: boolean;
    isLeftLeafOpen: boolean;
    isRightLeafOpen: boolean;
    doorOpen01: number;
    windowOpen01: number;
    leftLeafOpen01: number;
    rightLeafOpen01: number;
    doorGroup: InstanceType<typeof THREE.Group>;
    windowGroup: InstanceType<typeof THREE.Group>;
    windowLeftHandleWorldPos: InstanceType<typeof THREE.Vector3>;
    windowRightHandleWorldPos: InstanceType<typeof THREE.Vector3>;
    toggleDoor: () => boolean;
    toggleWindow: () => boolean;
    toggleWindowLeaf: (leaf: 'left' | 'right') => boolean;
    update: (dt: number, t: number, sun: InstanceType<typeof THREE.DirectionalLight> | null, active: boolean, night: boolean) => void;
  };
  assert.ok(ctrl, 'populateClosedRoomArchitecture must attach archController');
  assert.equal(ctrl.isDoorOpen, false);
  assert.equal(ctrl.isWindowOpen, false);
  assert.equal(ctrl.isLeftLeafOpen, false);
  assert.equal(ctrl.isRightLeafOpen, false);

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.85);
  ctrl.toggleDoor();
  ctrl.toggleWindowLeaf('right');
  for (let i = 0; i < 40; i++) {
    ctrl.update(0.05, i * 0.05, sunLight, true, false);
  }
  assert.ok(ctrl.doorOpen01 > 0.99, 'door should smoothly open to 1.0');
  assert.ok(ctrl.windowOpen01 > 0.99, 'window should report open when right leaf opens');
  assert.ok(ctrl.rightLeafOpen01 > 0.99, 'right sliding leaf should smoothly open to 1.0');
  assert.ok(ctrl.leftLeafOpen01 < 0.01, 'left sliding leaf must stay closed when only right leaf is opened');

  const doorSpot = ctrl.doorGroup.getObjectByName('door_dynamic_spotlight') as InstanceType<typeof THREE.SpotLight>;
  assert.ok(doorSpot && doorSpot.intensity > 3.0 && doorSpot.castShadow === true, 'open door must cast dynamic spotlight');

  const leftLeaf = ctrl.windowGroup.getObjectByName('window_leaf_left');
  const rightLeaf = ctrl.windowGroup.getObjectByName('window_leaf_right');
  const leftHandle = ctrl.windowGroup.getObjectByName('window_leaf_left_latch_handle');
  const rightHandle = ctrl.windowGroup.getObjectByName('window_leaf_right_latch_handle');
  assert.ok(leftLeaf && rightLeaf, 'both independent sliding window leaves must exist');
  assert.ok(leftHandle && rightHandle, 'both independent leaf handles must exist');
  const dustPoints = archGroup.getObjectByName('window_breeze_dust_living_room');
  assert.ok(dustPoints && dustPoints.visible === true, 'breeze dust particles should appear when window is open');

  // 3. Logística de Entrega na Porta (reposição inteligente e estoque)
  const { getLogisticsSummary } = await import('./scalePalletLogistics.ts');
  const logistics = createInitial45m2LogisticsState();
  logistics.activeAEmpty = true;
  logistics.activeAKg = 0;
  logistics.palletSlots
    .filter((s) => s.component === 'A')
    .forEach((s) => {
      s.taken = true;
      s.remainingKg = 0;
    });
  assert.equal(chooseNeededDeliveryComponent(logistics), 'A');

  const deliveredA = deliverReplacementGallonToLogistics(logistics, 'A');
  assert.equal(deliveredA.success, true);
  assert.equal(deliveredA.stockedTo, 'active');
  assert.equal(logistics.activeAEmpty, false);
  assert.equal(logistics.activeAKg, 12);

  // Entrega adicional com galão ativo já cheio vai para o palete se houver vaga
  logistics.palletSlots
    .filter((s) => s.component === 'B')
    .forEach((s) => {
      s.taken = true;
      s.remainingKg = 0;
    });
  const deliveredB = deliverReplacementGallonToLogistics(logistics, 'B');
  assert.equal(deliveredB.success, true);
  assert.equal(deliveredB.stockedTo, 'pallet');
  assert.equal(deliveredB.remainingBOnPallet, 1);
  assert.equal(getLogisticsSummary(logistics).palletRemainingB, 1);

  // 4. Wiring de áudio procedural, Workstation, Engine e UI de aviso de poeira + botão Solicitar Reposição
  const audioSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/utils/toolAudio.ts'), 'utf8');
  const wsSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/workstation.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/App.tsx'), 'utf8');
  assert.match(audioSrc, /playDoorToggleSound/);
  assert.match(audioSrc, /playWindowSlideSound/);
  assert.match(audioSrc, /playDoorDeliveryAlertSound/);
  assert.match(wsSrc, /setExternalArchTargetProvider/);
  const phoneSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/components/PaulaoPhoneModal.tsx'), 'utf8');
  assert.match(phoneSrc, /data-testid="supply-confirm-order-btn"/);
  assert.match(appSrc, /data-testid="window-resin-dust-warning"/);
});

test('PBR ceramic cracks, translucent oil stains, recess wall electrical details, workbench static props, and corner ladders', () => {
  const layout = generateRealisticCeramicLayout();
  assert.equal(layout.crackedTileCount, 5);
  assert.ok(layout.seamContinuations.length >= 5, 'cracks should continue across grout seams into adjacent tiles');
  for (const cont of layout.seamContinuations) {
    assert.ok(cont.points.length >= 3);
    assert.ok(cont.width > 0.4 && cont.width <= 1.35);
  }
  assert.ok(layout.dryPlasterPatches.length >= 4, 'dry plaster/dust patches must be present');
  for (const patch of layout.dryPlasterPatches) {
    assert.ok(patch.lobes.length >= 4, 'dry plaster patches must be multi-lobed organic shapes');
    assert.ok(patch.alpha > 0 && patch.alpha <= 0.35);
  }

  const texturesSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/textures.ts'), 'utf8');
  assert.doesNotMatch(texturesSrc, /for \(const cont of layout\.seamContinuations\)/);
  assert.doesNotMatch(texturesSrc, /for \(const crack of tile\.cracks\)/);
  assert.match(texturesSrc, /wornRoughness/);
  assert.match(texturesSrc, /dryPlasterPatches/);
  assert.match(texturesSrc, /plasterRoughVal = Math\.round\(0\.92 \* 255\)/);

  const engineSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/engine.ts'), 'utf8');
  assert.match(engineSrc, /organic-grease-grout-v2/);
  assert.match(engineSrc, /material\.roughness = mix\( 0\.58, 0\.12, gOilPool \)/);

  const roomSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/room.ts'), 'utf8');
  assert.match(roomSrc, /support_back_wall_/);
  assert.match(roomSrc, /support_outlet_left_/);
  assert.match(roomSrc, /support_outlet_right_/);
  assert.match(roomSrc, /support_breaker_panel_/);
  assert.match(roomSrc, /support_orange_extension_cord_/);
  assert.doesNotMatch(roomSrc, /createFoldedAluminumLadderMesh/);
  assert.doesNotMatch(roomSrc, /corner_folded_ladder_/);

  const wsSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/workstation.ts'), 'utf8');
  assert.match(wsSrc, /buildWorkbenchStaticTabletopProps3D/);
  assert.match(wsSrc, /static_prop_masking_tape_roll/);
  assert.match(wsSrc, /static_prop_folded_shop_rag/);
  assert.match(wsSrc, /static_prop_nitrile_gloves/);
  assert.match(wsSrc, /static_prop_safety_glasses/);
});
