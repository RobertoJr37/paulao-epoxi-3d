import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  RESIN_PBR_CONSTANTS,
  createFloorSpreadShaderUniforms,
  createPuddleMeniscusUniforms,
  applyFloorSpreadResinShader,
  applyPuddleMeniscusDetailShader,
} from './liquidResinPbr.ts';
import {
  DisposableTrashKind,
  TRASH_BAG_200L_COLOR_HEX,
  TRASH_BAG_200L_ROUGHNESS,
  TRASH_BAG_TIE_ITEM_THRESHOLD,
  TRASH_KIND_LABELS,
  createInitialTrashBagState,
  computeTrashBagVolume01,
  computeTrashBagScale,
  canTieTrashBag,
  discardItemIntoTrashBagState,
  tieTrashBagState,
  computeTrashBagPlacement,
  createTrashBag200L3D,
  createEmptyCartonBox3D,
} from './trashBag200L.ts';

test('RESIN_PBR_CONSTANTS enforce 2.5-3.0mm thickness, opaque body and mirror gloss', () => {
  assert.ok(RESIN_PBR_CONSTANTS.puddleThicknessM >= 0.0025);
  assert.ok(RESIN_PBR_CONSTANTS.puddleThicknessM <= 0.003);
  assert.ok(RESIN_PBR_CONSTANTS.opaqueCoverageAlpha >= 0.97);
  assert.equal(RESIN_PBR_CONSTANTS.clearcoat, 1.0);
  assert.ok(RESIN_PBR_CONSTANTS.clearcoatRoughness <= 0.025);
  assert.ok(RESIN_PBR_CONSTANTS.roughness <= 0.05);
  assert.ok(RESIN_PBR_CONSTANTS.envMapIntensity >= 2.2);
});

test('Shader uniform factories and material hooks attach cleanly without errors', () => {
  const spreadUniforms = createFloorSpreadShaderUniforms(null);
  assert.equal(spreadUniforms.uThicknessM.value, RESIN_PBR_CONSTANTS.puddleThicknessM);
  assert.equal(spreadUniforms.uFreshSurface01.value, 1);
  assert.equal(spreadUniforms.uTarpActive.value, 0);

  const puddleUniforms = createPuddleMeniscusUniforms();
  assert.equal(puddleUniforms.uFreshSurface01.value, 1);

  const spreadMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc });
  applyFloorSpreadResinShader(spreadMat, spreadUniforms);
  assert.equal(typeof spreadMat.customProgramCacheKey, 'function');
  assert.equal(spreadMat.customProgramCacheKey(), 'epoxy_floor_spread_meniscus_v1');
  assert.equal(typeof spreadMat.onBeforeCompile, 'function');

  const puddleMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc });
  applyPuddleMeniscusDetailShader(puddleMat, puddleUniforms);
  assert.equal(puddleMat.customProgramCacheKey(), 'epoxy_puddle_meniscus_v1');
});

test('200L Trash Bag 3D assembly uses heavy-duty dark polyethylene (#16181c, roughness 0.45) and base pivot', () => {
  assert.equal(TRASH_BAG_200L_COLOR_HEX, 0x16181c);
  assert.equal(TRASH_BAG_200L_ROUGHNESS, 0.45);

  const bag = createTrashBag200L3D('test_bag');
  assert.equal(bag.openMouthGroup.visible, true);
  assert.equal(bag.tiedKnotGroup.visible, false);
  assert.equal(bag.innerTrashPeekGroup.visible, false);

  const bodyMat = bag.bodyMesh.material as THREE.MeshStandardMaterial;
  assert.equal(bodyMat.color.getHex(), TRASH_BAG_200L_COLOR_HEX);
  assert.equal(bodyMat.roughness, TRASH_BAG_200L_ROUGHNESS);

  const box = new THREE.Box3().setFromObject(bag.root);
  assert.ok(box.min.y >= -0.05 && box.min.y <= 0.05);
  assert.ok(box.max.y > 0.7);

  const carton = createEmptyCartonBox3D('test_carton');
  assert.equal(carton.name, 'test_carton');
  assert.ok(carton.children.length >= 4);
});

test('200L Trash Bag volume scaling and tying rules support >=3 items or completed job', () => {
  const state = createInitialTrashBagState({ x: 1.5, z: -2.0, rotY: -0.28 });
  assert.equal(state.volume01, 0);
  assert.equal(canTieTrashBag(state, false), false);
  assert.equal(canTieTrashBag(state, true), false);

  const emptyScale = computeTrashBagScale(0);
  assert.equal(emptyScale.scaleXZ, 0.74);
  assert.equal(emptyScale.scaleY, 0.56);

  const allKinds: DisposableTrashKind[] = [
    'empty_gallon_a',
    'empty_gallon_b',
    'empty_primer_gallon',
    'empty_degreaser_bottle',
    'empty_delivery_carton',
    'hardened_bucket_1',
    'hardened_bucket_2',
    'dirty_roller_consumable',
    'dirty_bucket_2',
  ];
  allKinds.forEach((k) => {
    assert.ok(TRASH_KIND_LABELS[k].length > 3);
  });

  // 1 item: cannot tie before work completion, CAN tie if work is completed
  assert.equal(discardItemIntoTrashBagState(state, 'empty_gallon_a').accepted, true);
  assert.equal(canTieTrashBag(state, false), false);
  assert.equal(canTieTrashBag(state, true), true);

  // 2 items: still below threshold while work in progress
  assert.equal(discardItemIntoTrashBagState(state, 'empty_delivery_carton').accepted, true);
  assert.equal(canTieTrashBag(state, false), false);

  // 3 items: threshold met, volume grows noticeably
  assert.equal(discardItemIntoTrashBagState(state, 'dirty_roller_consumable').accepted, true);
  assert.equal(state.discardedItems.length, TRASH_BAG_TIE_ITEM_THRESHOLD);
  assert.ok(state.volume01 > 0.5);
  const midScale = computeTrashBagScale(state.volume01);
  assert.ok(midScale.scaleXZ > emptyScale.scaleXZ);
  assert.ok(midScale.scaleY > emptyScale.scaleY);
  assert.equal(canTieTrashBag(state, false), true);

  // Full bag scale check
  assert.equal(computeTrashBagVolume01(5), 1);
  const fullScale = computeTrashBagScale(1);
  assert.equal(fullScale.scaleXZ, 1.16);
  assert.equal(fullScale.scaleY, 1.12);

  // Tying locks further discards
  assert.equal(tieTrashBagState(state, false), true);
  assert.equal(state.isTied, true);
  assert.equal(tieTrashBagState(state, true), false);
  assert.equal(discardItemIntoTrashBagState(state, 'empty_gallon_b').accepted, false);
});

test('computeTrashBagPlacement positions bag inside supportArea and clear of tarp bounds', () => {
  const supportArea = { minX: -5.2, maxX: -0.4, minZ: -5.0, maxZ: -1.8 };
  const tarpRightRoom = { minX: -4.4, maxX: -1.8, minZ: -4.6, maxZ: -2.2 };
  const posRight = computeTrashBagPlacement('living_room', supportArea, tarpRightRoom);
  assert.ok(posRight.x >= supportArea.minX + 0.4 && posRight.x <= supportArea.maxX - 0.4);
  assert.ok(posRight.z >= supportArea.minZ + 0.4 && posRight.z <= supportArea.maxZ - 0.4);
  assert.ok(posRight.x > tarpRightRoom.maxX);

  // Tight right edge forces fallback to left of tarp
  const tarpTightRight = { minX: -3.2, maxX: -0.7, minZ: -4.6, maxZ: -2.2 };
  const posLeft = computeTrashBagPlacement('kitchen', supportArea, tarpTightRight);
  assert.ok(posLeft.x >= supportArea.minX + 0.4);
  assert.ok(posLeft.x < tarpTightRight.minX);
});
