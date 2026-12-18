import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildAmericanKitchen3D } from '../scene/americanKitchen3D.ts';

test('buildAmericanKitchen3D constructs peninsula, sink, backsplash, overhead cabinet and quadro_disjuntores with safe clearances', () => {
  const built = buildAmericanKitchen3D({
    roomWidth: 20.0,
    roomDepth: 15.0,
    roomHeight: 5.8,
  });

  assert.equal(built.group.name, 'cozinha_americana_integrada');
  assert.ok(built.group.getObjectByName('cozinha_peninsula_granito'));
  assert.ok(built.group.getObjectByName('cozinha_balcao_pia'));
  assert.ok(built.group.getObjectByName('cuba_inox_cozinha'));
  assert.ok(built.group.getObjectByName('torneira_cozinha_americana'));
  assert.ok(built.group.getObjectByName('backsplash_ceramico_cozinha'));
  assert.ok(built.group.getObjectByName('armario_aereo_cozinha'));
  assert.ok(built.group.getObjectByName('pilar_cozinha_americana'));

  const breaker = built.group.getObjectByName('quadro_disjuntores');
  assert.ok(breaker, 'quadro_disjuntores must exist with explicit name');
  assert.equal(breaker.userData.interactiveType, 'breaker_panel');
  const doorMesh = breaker.getObjectByName('quadro_disjuntores_tampa') as THREE.Mesh | undefined;
  assert.ok(doorMesh, 'breaker panel should have a semi-transparent cover door');
  assert.equal((doorMesh.material as THREE.MeshPhysicalMaterial).transparent, true);

  // Granite countertop roughness should be polished (~0.24)
  const peninsulaTop = built.group.getObjectByName('tampo_peninsula_granito_escuro') as THREE.Mesh | undefined;
  assert.ok(peninsulaTop);
  const topMat = peninsulaTop.material as THREE.MeshPhysicalMaterial;
  assert.ok(topMat.roughness >= 0.2 && topMat.roughness <= 0.3);

  // Solid colliders and equipment footprints match
  assert.equal(built.colliders.length, 3);
  assert.equal(built.equipmentFootprints.length, 3);

  const [backCounterBox, pillarBox, peninsulaBox] = built.colliders;

  // Clear of panoramic window (X <= 5.0), Área de Serviço door (Z >= -2.92), and support area (Z >= 7.5)
  for (const box of built.colliders) {
    assert.ok(box.min.x > 5.08, `collider min.x (${box.min.x}) must stay right of window`);
    assert.ok(box.max.z < -3.7, `collider max.z (${box.max.z}) must leave wide corridor to service door`);
    assert.ok(box.max.x <= 10.02, `collider max.x (${box.max.x}) must remain inside room`);
  }

  // Comfortable passage corridor between peninsula right edge and right wall (X = 10.0)
  const rightCorridorWidth = 10.0 - peninsulaBox.max.x;
  assert.ok(
    rightCorridorWidth >= 1.5,
    `expected >= 1.50m corridor to kitchen and service door, got ${rightCorridorWidth.toFixed(2)}m`
  );

  // Comfortable interior kitchen aisle between back counter and peninsula
  const kitchenAisleDepth = peninsulaBox.min.z - backCounterBox.max.z;
  assert.ok(
    kitchenAisleDepth >= 2.0,
    `expected >= 2.00m interior kitchen aisle, got ${kitchenAisleDepth.toFixed(2)}m`
  );

  // Pillar anchors the peninsula cleanly
  assert.ok(Math.abs(pillarBox.max.x - peninsulaBox.min.x) < 0.05);
});
