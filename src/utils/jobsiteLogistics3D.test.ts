import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  BOX_UNPACK_HOLD_SEC,
  CARDBOARD_BOX_SPECS,
  CART_WHEEL_RADIUS,
  MAX_CART_BOX_SLOTS,
  advanceBoxUnpackHoldTimer,
  computeDeliveryBoxPositions,
  createCardboardBox3D,
  createCardboardBoxPool,
  createConstructionTrashBin3D,
  createPlatformTransportCart3D,
  disposeObject3DResources,
  resolveCartWallSlideStep,
  resolveR2TriggerMode,
  syncCardboardBoxFlaps,
  type CardboardBoxEntity,
} from '../scene/jobsiteLogistics3D.ts';

test('cardboard box specs are strictly proportional to ordered item sizes', () => {
  const vol = (id: keyof typeof CARDBOARD_BOX_SPECS) => {
    const s = CARDBOARD_BOX_SPECS[id];
    return s.w * s.h * s.d;
  };
  assert.ok(vol('resin_a') > vol('hardener_b'), 'Resin A box must be larger than Hardener B');
  assert.ok(vol('hardener_b') > vol('primer'), 'Hardener B box must be larger than Primer');
  assert.ok(vol('primer') > vol('degreaser'), 'Primer box must be larger than Degreaser');
});

test('cardboard box 3D assembly opens all 4 flaps cleanly and hides tape when unpacked', () => {
  const box = createCardboardBox3D('box_test_1', 'resin_a');
  assert.equal(box.status, 'sealed_floor');
  assert.equal(box.openProgress01, 0);
  assert.equal(box.tapeMesh.visible, true);

  box.openProgress01 = 0.5;
  syncCardboardBoxFlaps(box);
  assert.ok(box.flapLeftPivot.rotation.z > 0.5);
  assert.ok(box.flapRightPivot.rotation.z < -0.5);
  assert.equal(box.tapeMesh.visible, false);

  box.openProgress01 = 1;
  syncCardboardBoxFlaps(box);
  assert.ok(box.flapFrontPivot.rotation.x > 1.5);
  assert.ok(box.flapBackPivot.rotation.x < -1.5);
});

test('delivery box layout spawns exact ordered count in grounded non-overlapping grid/stack', () => {
  const items = [
    'resin_a',
    'resin_a',
    'hardener_b',
    'primer',
    'degreaser',
    'resin_a',
    'hardener_b',
  ] as const;
  const positions = computeDeliveryBoxPositions(
    [...items],
    { x: 0, y: 0, z: 2.0 },
    { x: 0, z: -1 }
  );
  assert.equal(positions.length, items.length);
  for (let i = 0; i < 6; i++) {
    assert.equal(positions[i].y, 0, 'First 6 base slots sit directly on the floor');
  }
  assert.ok(positions[6].y > 0.2, '7th box stacks cleanly on top of column 0');
});

test('construction 200L trash bin animates lid, accumulates internal waste, and resets cleanly', () => {
  const bin = createConstructionTrashBin3D();
  assert.equal(bin.discardedCount, 0);
  assert.equal(bin.lidPivot.rotation.x, 0);

  bin.addDiscardedWaste(true);
  bin.addDiscardedWaste(false);
  assert.equal(bin.discardedCount, 2);

  bin.update(0.25);
  assert.ok(bin.lidPivot.rotation.x < -0.1, 'Lid should swing open after discard');
  assert.ok(bin.wasteStackGroup.children[0].visible, 'Discarded waste piece should become visible');

  const box3 = bin.getColliderBox(new THREE.Box3());
  assert.ok(box3.max.y - box3.min.y > 0.7, 'Trash bin must provide a solid collider');

  bin.reset();
  assert.equal(bin.discardedCount, 0);
  assert.equal(bin.lidPivot.rotation.x, 0);
  assert.equal(bin.wasteStackGroup.children[0].visible, false);
});

test('strict R2 priority state machine isolates 1P tools, 0.35s carried box unpack, and sprint', () => {
  // Priority 1: 1st-person with operable tool ALWAYS wins (even if carrying state were somehow true)
  for (const toolId of [
    'aspirador',
    'desempenadeira',
    'rodo_nivelador',
    'rodo_dentado',
    'rolo_quebra_bolhas',
    'drill_mixer',
  ]) {
    assert.equal(
      resolveR2TriggerMode({
        isFirstPerson: true,
        equippedToolId: toolId,
        isCarryingSealedBoxTwoHanded: false,
      }),
      'first_person_tool',
      `1P with ${toolId} must map strictly to first_person_tool`
    );
  }

  // Priority 2: Carrying a sealed cardboard box two-handed (without 1P tool) -> unpack_carried_box
  assert.equal(
    resolveR2TriggerMode({
      isFirstPerson: false,
      equippedToolId: null,
      isCarryingSealedBoxTwoHanded: true,
    }),
    'unpack_carried_box'
  );
  assert.equal(
    resolveR2TriggerMode({
      isFirstPerson: true,
      equippedToolId: null,
      isCarryingSealedBoxTwoHanded: true,
    }),
    'unpack_carried_box'
  );

  // Priority 3: Any other situation (3P with tool, walking near floor/cart boxes, empty hands) -> sprint
  assert.equal(
    resolveR2TriggerMode({
      isFirstPerson: false,
      equippedToolId: 'rodo_nivelador',
      isCarryingSealedBoxTwoHanded: false,
    }),
    'sprint'
  );
  assert.equal(
    resolveR2TriggerMode({
      isFirstPerson: true,
      equippedToolId: null,
      isCarryingSealedBoxTwoHanded: false,
    }),
    'sprint'
  );

  // Continuous 0.35s hold requirement for opening carried box
  assert.equal(BOX_UNPACK_HOLD_SEC, 0.35);
  let hold = 0;
  let step = advanceBoxUnpackHoldTimer(hold, true, 0.2);
  hold = step.nextHoldSec;
  assert.equal(step.shouldUnpack, false, '0.20s hold must NOT open box early');
  assert.ok(step.progress01 > 0.5 && step.progress01 < 0.7);

  // Early release resets progress immediately to 0
  step = advanceBoxUnpackHoldTimer(hold, false, 0.016);
  assert.equal(step.nextHoldSec, 0);
  assert.equal(step.progress01, 0);
  assert.equal(step.shouldUnpack, false);

  // Holding continuously across 0.35s triggers unpack
  step = advanceBoxUnpackHoldTimer(0, true, 0.2);
  step = advanceBoxUnpackHoldTimer(step.nextHoldSec, true, 0.16);
  assert.equal(step.shouldUnpack, true, 'Continuous >= 0.35s hold must unpack carried box');
  assert.equal(step.progress01, 1);
});

test('platform transport cart uses fixed hierarchical slots (no overlap after detach) and spins wheels', () => {
  const cart = createPlatformTransportCart3D();
  const allBoxes: CardboardBoxEntity[] = [];

  for (let i = 0; i < MAX_CART_BOX_SLOTS; i++) {
    const itemId = i % 2 === 0 ? 'resin_a' : 'hardener_b';
    const box = createCardboardBox3D(`cart_box_${i}`, itemId);
    allBoxes.push(box);
    const assignedSlot = cart.attachBoxToSlot(box, allBoxes, false);
    assert.equal(assignedSlot, i, `Box ${i} should snap into exact slot ${i}`);
    assert.equal(box.root.parent, cart.cargoAnchor, 'Attached box must be parented directly under cart.cargoAnchor');
    if (i < 2) {
      assert.ok(Math.abs(box.root.position.y) < 1e-4, 'Bottom row sits flush on cargoAnchor (y=0)');
    } else {
      assert.ok(box.root.position.y > 0.25, 'Stacked boxes sit cleanly on top of lower column height');
    }
  }

  // Attempting to attach a 7th box returns -1 cleanly
  const overflowBox = createCardboardBox3D('cart_box_overflow', 'degreaser');
  assert.equal(cart.attachBoxToSlot(overflowBox, allBoxes, false), -1);

  // Detaching bottom slot 0 repacks column 0 downward with zero floating gap, freeing top slot 4
  const detached = cart.detachBoxFromSlot(allBoxes[0], allBoxes);
  assert.equal(detached, true);
  assert.equal(allBoxes[0].cartSlotIndex, null);
  assert.equal(allBoxes[2].cartSlotIndex, 0, 'Box formerly in slot 2 settles cleanly to slot 0');
  assert.ok(Math.abs(allBoxes[2].root.position.y) < 1e-4, 'Repacked bottom box sits flush at y=0');
  assert.equal(allBoxes[4].cartSlotIndex, 2, 'Box formerly in slot 4 settles cleanly to slot 2');
  assert.equal(cart.findFirstFreeSlotIndex(), 4, 'Next free slot is strictly 4 (no collision with occupied slots)');

  const prevWheelRot = cart.frontWheels[0].rotation.x;
  cart.updateWheelKinematics(1.5, 0.8, 0.2);
  const expectedDelta = (1.5 * 0.2) / CART_WHEEL_RADIUS;
  assert.ok(
    Math.abs(cart.frontWheels[0].rotation.x - (prevWheelRot + expectedDelta)) < 1e-4,
    'Cart wheels must spin strictly proportional to linear travel / wheel radius'
  );
  assert.ok(
    Math.abs(cart.rearCasterSwivels[0].rotation.y) > 0.05,
    'Rear caster swivels must deflect when turning'
  );
});

test('cart single-AABB wall-slide glides smoothly past walls and workbench corners without snagging', () => {
  const workbenchBox = new THREE.Box3(
    new THREE.Vector3(1.0, 0, -0.5),
    new THREE.Vector3(2.2, 1.0, 1.5)
  );
  // Pushing diagonally into the -X face of the workbench should slide freely along +Z
  const res = resolveCartWallSlideStep({
    currentX: 0.55,
    currentZ: 0.0,
    targetX: 0.95, // penetrates workbench min.x=1.0 when halfExtX=0.40
    targetZ: 0.45, // unobstructed along +Z
    halfExtX: 0.4,
    halfExtZ: 0.45,
    floorY: 0,
    roomBounds: { minX: -4, maxX: 4, minZ: -4, maxZ: 4 },
    colliders: [workbenchBox],
  });
  assert.equal(res.collidedX, true, 'X motion into workbench face is blocked');
  assert.equal(res.collidedZ, false, 'Z wall-slide remains completely free');
  assert.ok(res.z > 0.4, 'Cart must slide smoothly along +Z without snagging');
  assert.ok(res.x <= 0.6 + 1e-4, 'Cart must never clip into workbench');

  // Pushing diagonally into room wall boundary clamps wall axis and preserves parallel slide
  const wallRes = resolveCartWallSlideStep({
    currentX: 3.4,
    currentZ: 0.0,
    targetX: 4.5,
    targetZ: 0.8,
    halfExtX: 0.4,
    halfExtZ: 0.45,
    floorY: 0,
    roomBounds: { minX: -4, maxX: 4, minZ: -4, maxZ: 4 },
    colliders: [],
  });
  assert.ok(Math.abs(wallRes.x - 3.6) < 1e-4, 'Cart stays flush against room wall');
  assert.ok(Math.abs(wallRes.z - 0.8) < 1e-4, 'Cart slides smoothly parallel to room wall');
});

test('CardboardBoxPool recycles discarded boxes cleanly and disposes GPU resources on overflow/drain', () => {
  const pool = createCardboardBoxPool(2);
  const scene = new THREE.Group();

  const b1 = pool.acquire('box_1', 'resin_a');
  const b2 = pool.acquire('box_2', 'resin_a');
  const b3 = pool.acquire('box_3', 'resin_a');
  scene.add(b1.root, b2.root, b3.root);

  // Open b1 before discarding to verify reset upon reuse
  b1.openProgress01 = 1;
  syncCardboardBoxFlaps(b1);
  assert.equal(b1.tapeMesh.visible, false);

  assert.equal(pool.release(b1), 'pooled');
  assert.equal(b1.root.parent, null, 'Discarded box must be completely removed from scene graph');
  assert.equal(pool.release(b2), 'pooled');
  assert.equal(pool.release(b3), 'disposed', 'Boxes beyond pool cap must immediately dispose GPU memory');
  assert.equal(pool.getPooledCount('resin_a'), 2);

  // Re-acquiring reuses pooled instance cleanly with closed flaps and intact tape
  const reused = pool.acquire('box_reused', 'resin_a');
  assert.equal(reused.id, 'box_reused');
  assert.equal(reused.status, 'sealed_floor');
  assert.equal(reused.openProgress01, 0);
  assert.equal(reused.tapeMesh.visible, true);
  assert.equal(reused.root.visible, true);
  assert.equal(pool.getPooledCount('resin_a'), 1);

  const drained = pool.disposeAll();
  assert.ok(drained.geometriesDisposed > 0, 'disposeAll must dispose pooled geometries');
  assert.ok(drained.materialsDisposed > 0, 'disposeAll must dispose pooled materials');
  assert.equal(pool.getPooledCount(), 0);

  // Explicit helper disposal check on standalone object
  const standaloneStats = disposeObject3DResources(reused.root, { preserveSharedTextures: true });
  assert.ok(standaloneStats.geometriesDisposed > 0);
  assert.ok(standaloneStats.materialsDisposed > 0);
});

test('source integration contracts: phone steppers, strict R2 state machine, cart wall-slide & GPU disposal', () => {
  const phoneSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PaulaoPhoneModal.tsx'),
    'utf8'
  );
  const paulaoSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/scene/paulao.ts'),
    'utf8'
  );
  const engineSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/scene/engine.ts'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');

  // 1. Phone modal numeric steppers & SupplyOrderLine
  assert.ok(phoneSrc.includes('export interface SupplyOrderLine'));
  assert.ok(phoneSrc.includes('supply-qty-inc-'));
  assert.ok(phoneSrc.includes('supply-qty-dec-'));
  assert.ok(appSrc.includes('engineRef.current.requestSupplyOrder(validLines)'));

  // 2. Real 1P arms & tools in paulao.ts (rodos, roller, trowel, vacuum, two-hand box/cart)
  assert.ok(paulaoSrc.includes('isLongPoleTool'));
  assert.ok(paulaoSrc.includes('desempenadeira'));
  assert.ok(paulaoSrc.includes('aspirador'));
  assert.ok(paulaoSrc.includes('spiked_roller_drum'));
  assert.ok(paulaoSrc.includes('setExternalTwoHandPose'));
  assert.ok(paulaoSrc.includes('setSpikedRollerDrumSpin'));

  // 3. Engine strict R2 priority machine, 0.35s hold, cart removal, & R2 never prematurely completing work
  assert.ok(engineSrc.includes('allowR2SprintNow'));
  assert.ok(engineSrc.includes('resolveR2TriggerMode'));
  assert.ok(engineSrc.includes('advanceBoxUnpackHoldTimer'));
  assert.ok(engineSrc.includes('BOX_UNPACK_HOLD_SEC'));
  assert.ok(engineSrc.includes('tryUnpackBoxWithR2'));
  assert.ok(engineSrc.includes('tryInteractLogisticsAction'));
  assert.ok(engineSrc.includes('createCardboardBoxPool'));
  assert.ok(engineSrc.includes('disposeObject3DResources'));
  assert.ok(engineSrc.includes('createConstructionTrashBin3D'));
  assert.ok(!engineSrc.includes('createPlatformTransportCart3D'));
  assert.ok(engineSrc.includes('setSpikedRollerDrumSpin'));
  assert.ok(engineSrc.includes('requestSupplyOrder'));
  const workCompletedAssignMatches = engineSrc.match(/isWorkCompleted\s*=\s*true/g) ?? [];
  assert.equal(
    workCompletedAssignMatches.length,
    1,
    'isWorkCompleted = true must only exist inside finalizeAndEvaluateWork()'
  );
});
