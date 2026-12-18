import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { buildApartmentJobsiteDetails3D } from '../scene/apartmentJobsiteDetails3D.ts';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');

test('Hall/Corredor Íntimo recess finishes left side without encroaching on shielded workstation area', () => {
  const details = buildApartmentJobsiteDetails3D({
    roomWidth: 20.0,
    roomDepth: 15.0,
    roomHeight: 5.8,
    supportArea: {
      minX: -10.0,
      maxX: 10.0,
      minZ: 7.5,
      maxZ: 12.9,
    },
  });

  assert.equal(details.hallGroup.name, 'hall_corredor_intimo_living_room');

  const bedroomDoor = details.hallGroup.getObjectByName('hall_porta_quarto');
  const bathroomDoor = details.hallGroup.getObjectByName('hall_porta_banheiro');
  const intercomAndSwitch = details.hallGroup.getObjectByName('hall_interfone_interruptor');

  assert.ok(bedroomDoor, 'Hall recess must include closed bedroom door (hall_porta_quarto)');
  assert.ok(bathroomDoor, 'Hall recess must include closed bathroom door (hall_porta_banheiro)');
  assert.ok(intercomAndSwitch, 'Hall recess must include intercom and wall switch');

  details.hallGroup.updateMatrixWorld(true);
  const bedroomPos = new THREE.Vector3();
  const bathroomPos = new THREE.Vector3();
  bedroomDoor.getWorldPosition(bedroomPos);
  bathroomDoor.getWorldPosition(bathroomPos);

  // Both doors live in the empty left recess (X < -2.1) and never touch the right-side work equipment (X >= -1.18)
  assert.ok(bedroomPos.x < -2.5 && bedroomPos.z > 12.5, `bedroomDoor should sit on back wall of left recess, got (${bedroomPos.x}, ${bedroomPos.z})`);
  assert.ok(bathroomPos.x < -9.5 && bathroomPos.z > 8.5 && bathroomPos.z < 12.5, `bathroomDoor should sit on left wall of recess, got (${bathroomPos.x}, ${bathroomPos.z})`);

  // Hall ceiling/plafon lighting must exist
  let pointLightCount = 0;
  details.hallGroup.traverse((obj) => {
    if (obj instanceof THREE.PointLight) pointLightCount += 1;
  });
  assert.ok(pointLightCount >= 1, 'Hall recess should include discrete ceiling illumination');
});

test('Realistic worn ceramic has exactly 3 localized defects and diagnostic metadata (degreaser, 3 hollow tiles, 2 uneven zones)', () => {
  const details = buildApartmentJobsiteDetails3D({
    roomWidth: 20.0,
    roomDepth: 15.0,
    roomHeight: 5.8,
    supportArea: {
      minX: -10.0,
      maxX: 10.0,
      minZ: 7.5,
      maxZ: 12.9,
    },
  });

  // 1. Exactly 3 subtle localized ceramic defects
  const chip = details.defectsAndDiagnosticsGroup.getObjectByName('defeito_quina_lascada');
  const hairline = details.defectsAndDiagnosticsGroup.getObjectByName('defeito_trinco_fino_unico');
  const pit = details.defectsAndDiagnosticsGroup.getObjectByName('defeito_pequeno_furo_antigo');
  assert.ok(chip, 'Expected localized chipped ceramic corner (defeito_quina_lascada)');
  assert.ok(hairline, 'Expected single-tile hairline crack (defeito_trinco_fino_unico)');
  assert.ok(pit, 'Expected small old floor pit (defeito_pequeno_furo_antigo)');

  // 2. Full-floor aged wax / degreaser film marked with userData.needsDegreaser = true
  const degreaserFilm = details.defectsAndDiagnosticsGroup.getObjectByName('piso_pelicula_desengraxante_living_room');
  assert.ok(degreaserFilm, 'Expected full-floor aged wax/encardido film');
  assert.equal(degreaserFilm.userData.needsDegreaser, true);

  // 3. Exactly 3 hollow tiles tagged isHollowTile = true
  assert.equal(details.hollowTileSpecs.length, 3);
  for (const tile of details.hollowTileSpecs) {
    assert.equal(tile.isHollowTile, true);
    assert.ok(Math.abs(tile.x) < 9.2 && Math.abs(tile.z) < 6.8, `hollow tile ${tile.id} must be inside walkable living/kitchen floor`);
  }

  // 4. Exactly 2 subtle uneven zones tagged isUnevenZone = true
  assert.equal(details.unevenZones.length, 2);
  for (const zone of details.unevenZones) {
    assert.equal(zone.isUnevenZone, true);
    assert.ok(Math.abs(zone.deviationMm) >= 2.0 && Math.abs(zone.deviationMm) <= 6.0);
  }
  const uneven1 = details.defectsAndDiagnosticsGroup.getObjectByName('zona_desnivel_1');
  const uneven2 = details.defectsAndDiagnosticsGroup.getObjectByName('zona_desnivel_2');
  assert.ok(uneven1 && uneven1.userData.isUnevenZone === true);
  assert.ok(uneven2 && uneven2.userData.isUnevenZone === true);
});

test('Professional 20cm jobsite baseboard masking wraps perimeter and is wired into room.ts and engine.ts', () => {
  const details = buildApartmentJobsiteDetails3D({
    roomWidth: 20.0,
    roomDepth: 15.0,
    roomHeight: 5.8,
    supportArea: {
      minX: -10.0,
      maxX: 10.0,
      minZ: 7.5,
      maxZ: 12.9,
    },
  });

  assert.equal(details.baseboardMaskingGroup.name, 'isolamento_obra_rodapes_living_room');
  let maskingMeshCount = 0;
  details.baseboardMaskingGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) maskingMeshCount += 1;
  });
  assert.ok(maskingMeshCount >= 12, `Expected perimeter baseboard kraft + tape strips across walls, TV panel, kitchen toe-kicks, and hall, found ${maskingMeshCount}`);

  const roomSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/room.ts'), 'utf8');
  assert.match(roomSrc, /buildApartmentJobsiteDetails3D/);
  assert.match(roomSrc, /floorBeforeMesh\.userData\.needsDegreaser = true/);
  assert.match(roomSrc, /floorBeforeMesh\.userData\.hollowTiles = livingJobsiteDetails\.hollowTileSpecs/);
  assert.match(roomSrc, /floorBeforeMesh\.userData\.unevenZones = livingJobsiteDetails\.unevenZones/);

  const engineSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/scene/engine.ts'), 'utf8');
  assert.match(engineSrc, /hollow_tile_broken_grout_/);
  assert.match(engineSrc, /group\.userData\.isHollowTile = true/);
  assert.match(engineSrc, /group\.userData\.needsDegreaser = true/);
  assert.match(engineSrc, /spotGroup\.userData\.isUnevenZone = true/);
});
