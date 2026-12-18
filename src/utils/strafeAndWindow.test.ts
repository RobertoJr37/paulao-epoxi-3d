import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeArchHandleIkBlend,
  computeAssistedWindowSideStepDelta,
  computeBodyLocalPlanarSpeeds,
  computeTargetLocomotionWeights,
  resolveTargetedWindowLeaf,
  solveAnalyticalTwoBonePositions,
} from './locomotionAndWindowHelpers.ts';

test('computeBodyLocalPlanarSpeeds preserves locked profile orientation and detects reverse/side-step speeds accurately', () => {
  const dt = 0.016;
  // Paulão facing +Z (yaw = 0)
  const forward = computeBodyLocalPlanarSpeeds(0, 2.0 * dt, dt, 0);
  assert.ok(forward.forwardDot > 1.9);
  assert.ok(Math.abs(forward.rightDot) < 1e-6);

  // Backpedal moving along -Z while still facing +Z
  const reverse = computeBodyLocalPlanarSpeeds(0, -1.6 * dt, dt, 0);
  assert.ok(reverse.forwardDot < -1.5);
  assert.ok(Math.abs(reverse.rightDot) < 1e-6);

  // Lateral step along -X (body right when facing +Z)
  const stepRight = computeBodyLocalPlanarSpeeds(-1.4 * dt, 0, dt, 0);
  assert.ok(stepRight.rightDot > 1.3);
  assert.ok(Math.abs(stepRight.forwardDot) < 1e-6);

  // Profile locked (yaw = Math.PI / 2, body facing +X):
  // Moving +Z now corresponds to rightDot (+Z * sin(pi/2) = +1)
  const profileStrafe = computeBodyLocalPlanarSpeeds(0, 1.5 * dt, dt, Math.PI / 2);
  assert.ok(profileStrafe.rightDot > 1.4);
  assert.ok(Math.abs(profileStrafe.forwardDot) < 1e-6);
});

test('computeTargetLocomotionWeights selects reverse, side-step, forward, and zero-idle weights cleanly', () => {
  // Standing still -> all weights zero (no wall-skating)
  const idle = computeTargetLocomotionWeights(0, 0, false);
  assert.equal(idle.forwardWeight, 0);
  assert.equal(idle.reverseWeight, 0);
  assert.equal(idle.sideStepWeight, 0);
  assert.equal(idle.isReverseDominant, false);
  assert.equal(idle.isSideStepDominant, false);

  const blocked = computeTargetLocomotionWeights(1.5, 0, false);
  assert.equal(blocked.forwardWeight, 0);
  assert.equal(blocked.sideStepWeight, 0);

  // Forward dominant
  const fwd = computeTargetLocomotionWeights(2.0, 0.1, true);
  assert.ok(fwd.forwardWeight > 0.85);
  assert.equal(fwd.reverseWeight, 0);
  assert.equal(fwd.isReverseDominant, false);
  assert.equal(fwd.isSideStepDominant, false);

  // Reverse dominant (forwardDot < -0.2)
  const rev = computeTargetLocomotionWeights(-1.5, 0.1, true);
  assert.ok(rev.reverseWeight > 0.85);
  assert.ok(rev.forwardWeight < 0.01);
  assert.equal(rev.isReverseDominant, true);
  assert.equal(rev.isSideStepDominant, false);

  // Lateral side-step dominant (|rightDot| > |forwardDot|)
  const lat = computeTargetLocomotionWeights(0.15, -1.6, true);
  assert.ok(lat.sideStepWeight >= 0.85);
  assert.equal(lat.isSideStepDominant, true);
  assert.equal(lat.isReverseDominant, false);
});

test('resolveTargetedWindowLeaf prioritizes aimed leaf and falls back to nearest handle', () => {
  const leftHandlePos = { x: -1.1, z: -2.0 };
  const rightHandlePos = { x: 1.1, z: -2.0 };

  // Direct aim overrides proximity
  assert.equal(
    resolveTargetedWindowLeaf({
      aimedLeaf: 'right',
      playerPos: { x: -1.0, z: -1.3 },
      leftHandlePos,
      rightHandlePos,
    }),
    'right'
  );
  assert.equal(
    resolveTargetedWindowLeaf({
      aimedLeaf: 'left',
      playerPos: { x: 1.0, z: -1.3 },
      leftHandlePos,
      rightHandlePos,
    }),
    'left'
  );

  // Proximity fallback when not directly aiming
  assert.equal(
    resolveTargetedWindowLeaf({
      aimedLeaf: null,
      playerPos: { x: 0.9, z: -1.2 },
      leftHandlePos,
      rightHandlePos,
    }),
    'right'
  );
  assert.equal(
    resolveTargetedWindowLeaf({
      aimedLeaf: null,
      playerPos: { x: -0.85, z: -1.2 },
      leftHandlePos,
      rightHandlePos,
    }),
    'left'
  );
});

test('2-leaf sliding window opens left and right leaves independently within frame clamps and updates live handle positions', async () => {
  const THREE = await import('three');
  const { populateClosedRoomArchitecture } = await import('../scene/roomArchitecture3D.ts');

  const roomGroup = new THREE.Group();
  const archGroup = populateClosedRoomArchitecture(roomGroup, 'living_room');
  const ctrl = archGroup.userData.archController;
  assert.ok(ctrl, 'archController must exist');

  const leftLeaf = ctrl.windowGroup.getObjectByName('window_leaf_left')!;
  const rightLeaf = ctrl.windowGroup.getObjectByName('window_leaf_right')!;
  assert.ok(leftLeaf && rightLeaf, 'left and right leaves must exist');

  const minLeafCenterX = Number(ctrl.windowGroup.userData.minLeafCenterX);
  const maxLeafCenterX = Number(ctrl.windowGroup.userData.maxLeafCenterX);

  const initialLeftX = leftLeaf.position.x;
  const initialRightX = rightLeaf.position.x;
  const initialLeftHandleWorld = ctrl.windowLeftHandleWorldPos.clone();
  const initialRightHandleWorld = ctrl.windowRightHandleWorldPos.clone();

  // Nearest leaf detection checks handle world positions
  const nearLeftPlayer = initialLeftHandleWorld.clone().add(new THREE.Vector3(0, 0, 0.7));
  const nearRightPlayer = initialRightHandleWorld.clone().add(new THREE.Vector3(0, 0, 0.7));
  assert.equal(ctrl.getNearestWindowLeaf(nearLeftPlayer), 'left');
  assert.equal(ctrl.getNearestWindowLeaf(nearRightPlayer), 'right');

  // 1. Open ONLY left leaf
  ctrl.toggleWindowLeaf('left');
  for (let i = 0; i < 30; i++) {
    ctrl.update(0.04, i * 0.04, null, true, false);
  }
  assert.equal(ctrl.isLeftLeafOpen, true);
  assert.equal(ctrl.isRightLeafOpen, false);
  assert.ok(ctrl.leftLeafOpen01 > 0.99);
  assert.ok(ctrl.rightLeafOpen01 < 0.01);
  assert.notEqual(leftLeaf.position.x, initialLeftX);
  assert.ok(Math.abs(rightLeaf.position.x - initialRightX) < 1e-4);
  assert.ok(leftLeaf.position.x >= minLeafCenterX - 1e-4 && leftLeaf.position.x <= maxLeafCenterX + 1e-4);
  assert.ok(ctrl.windowLeftHandleWorldPos.distanceTo(initialLeftHandleWorld) > 0.4);

  // 2. Now open right leaf while keeping left open, then close left leaf independently
  const resRight = ctrl.toggleNearestWindowLeaf(nearRightPlayer);
  assert.equal(resRight.leaf, 'right');
  assert.equal(resRight.isOpen, true);
  ctrl.toggleWindowLeaf('left');
  for (let i = 0; i < 30; i++) {
    ctrl.update(0.04, 1.2 + i * 0.04, null, true, false);
  }
  assert.equal(ctrl.isLeftLeafOpen, false);
  assert.equal(ctrl.isRightLeafOpen, true);
  assert.ok(ctrl.leftLeafOpen01 < 0.01);
  assert.ok(ctrl.rightLeafOpen01 > 0.99);
  assert.notEqual(rightLeaf.position.x, initialRightX);
  assert.ok(rightLeaf.position.x >= minLeafCenterX - 1e-4 && rightLeaf.position.x <= maxLeafCenterX + 1e-4);
  assert.ok(ctrl.windowRightHandleWorldPos.distanceTo(initialRightHandleWorld) > 0.4);

  // 3. Sliding door exposes live doorHandleObject & doorHandleWorldPos tracking during open/close
  assert.ok(ctrl.doorHandleObject, 'doorHandleObject must exist');
  const initialDoorHandleWorld = ctrl.doorHandleWorldPos.clone();
  ctrl.toggleDoor();
  for (let i = 0; i < 30; i++) {
    ctrl.update(0.04, 2.5 + i * 0.04, null, true, false);
  }
  assert.equal(ctrl.isDoorOpen, true);
  assert.ok(ctrl.doorHandleWorldPos.distanceTo(initialDoorHandleWorld) > 0.5);
});

test('computeArchHandleIkBlend blends smoothly in (~0.12s), holds at 1.0, and blends smoothly out (~0.18s)', () => {
  assert.equal(
    computeArchHandleIkBlend({ phase: 'idle', elapsedSec: 0.2, releaseElapsedSec: 0 }),
    0
  );
  assert.equal(
    computeArchHandleIkBlend({ phase: 'active', elapsedSec: 0, releaseElapsedSec: 0 }),
    0
  );
  const midIn = computeArchHandleIkBlend({ phase: 'active', elapsedSec: 0.06, releaseElapsedSec: 0 });
  assert.ok(midIn > 0.4 && midIn < 0.6);
  const fullActive = computeArchHandleIkBlend({ phase: 'active', elapsedSec: 0.2, releaseElapsedSec: 0 });
  assert.equal(fullActive, 1);
  const midOut = computeArchHandleIkBlend({
    phase: 'releasing',
    elapsedSec: 0.6,
    releaseElapsedSec: 0.09,
  });
  assert.ok(midOut > 0.4 && midOut < 0.6);
  const doneOut = computeArchHandleIkBlend({
    phase: 'releasing',
    elapsedSec: 0.6,
    releaseElapsedSec: 0.18,
  });
  assert.equal(doneOut, 0);
});

test('computeAssistedWindowSideStepDelta is exclusive to window, proportional along track, and cancels immediately on manual input', () => {
  // Door action -> always zero
  const doorStep = computeAssistedWindowSideStepDelta({
    isWindowAction: false,
    hasManualInput: false,
    handleDeltaX: 0.05,
    handleDeltaZ: 0,
    trackDirX: 1,
    trackDirZ: 0,
  });
  assert.equal(doorStep.dx, 0);
  assert.equal(doorStep.dz, 0);

  // Manual WASD / Stick input -> immediately cancels assisted step
  const cancelledStep = computeAssistedWindowSideStepDelta({
    isWindowAction: true,
    hasManualInput: true,
    handleDeltaX: 0.05,
    handleDeltaZ: 0,
    trackDirX: 1,
    trackDirZ: 0,
  });
  assert.equal(cancelledStep.dx, 0);
  assert.equal(cancelledStep.dz, 0);

  // Window action along Z-rotated track projects exclusively along trackDir with ~0.42 ratio
  const winStep = computeAssistedWindowSideStepDelta({
    isWindowAction: true,
    hasManualInput: false,
    handleDeltaX: 0.04,
    handleDeltaZ: -0.10,
    trackDirX: 0,
    trackDirZ: -1,
    stepRatio: 0.42,
  });
  assert.ok(Math.abs(winStep.dx) < 1e-6);
  assert.ok(Math.abs(winStep.dz - -0.042) < 1e-5);
});

test('solveAnalyticalTwoBonePositions preserves exact bone lengths and clamps safely on over-reach', () => {
  const sol = solveAnalyticalTwoBonePositions({
    shoulderPos: { x: 0, y: 1.4, z: 0 },
    targetPos: { x: 0.15, y: 1.25, z: 0.42 },
    upperLen: 0.30,
    lowerLen: 0.28,
    poleDir: { x: 0.78, y: -0.58, z: -0.24 },
  });
  assert.ok(sol !== null);
  const d1 = Math.hypot(
    sol!.elbowPos.x - 0,
    sol!.elbowPos.y - 1.4,
    sol!.elbowPos.z - 0
  );
  const d2 = Math.hypot(
    sol!.clampedWristPos.x - sol!.elbowPos.x,
    sol!.clampedWristPos.y - sol!.elbowPos.y,
    sol!.clampedWristPos.z - sol!.elbowPos.z
  );
  assert.ok(Math.abs(d1 - 0.30) < 1e-4, `upperLen preserved (${d1})`);
  assert.ok(Math.abs(d2 - 0.28) < 1e-4, `lowerLen preserved (${d2})`);
  // Pole hints elbow outward (+x) and downward relative to target
  assert.ok(sol!.elbowPos.x > 0.1);

  // Over-reach beyond l1+l2 clamps to physical maxReach without stretching
  const farSol = solveAnalyticalTwoBonePositions({
    shoulderPos: { x: 0, y: 1.4, z: 0 },
    targetPos: { x: 0, y: 1.4, z: 2.0 },
    upperLen: 0.30,
    lowerLen: 0.28,
    poleDir: { x: 1, y: -1, z: 0 },
  });
  assert.ok(farSol !== null);
  assert.ok(farSol!.reachedDistance <= (0.30 + 0.28) * 0.99);
});

