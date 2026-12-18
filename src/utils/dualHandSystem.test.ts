import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CLOSE_FLOOR_DROP_OFFSET_M,
  STRICT_INTERACT_REACH_M,
  TRANSLUCENT_SELECT_OPACITY,
  applyClearHand,
  applyEquipToHand,
  createClosedProximitySelector,
  createInitialDualHandState,
  filterStrictProximityCandidates,
  isBimanualItem,
  pickBestCandidateForHeight,
  resolveActiveActionItem,
  stepProximitySelector,
  type ProximityCandidate,
} from './dualHandSystem.ts';

test('Strict physical reach cutoff (<= 1.15m) rejects distant items and prioritizes nearest', () => {
  assert.equal(STRICT_INTERACT_REACH_M, 1.15);
  assert.equal(CLOSE_FLOOR_DROP_OFFSET_M, 0.45);
  assert.equal(TRANSLUCENT_SELECT_OPACITY, 0.55);

  const candidates: ProximityCandidate[] = [
    { id: 'balde_resina', label: 'Resina A', shortLabel: 'Resina', dist: 1.45, heightZone: 'high', dot: 1 },
    { id: 'spirit_level', label: 'Nível', shortLabel: 'Nível', dist: 1.16, heightZone: 'high', dot: 1 },
    { id: 'mixing_bucket', label: 'Balde 1', shortLabel: 'Balde 1', dist: 0.92, heightZone: 'low', dot: 0.3 },
    { id: 'catalyst_bottle', label: 'Endurecedor B', shortLabel: 'Comp. B', dist: 0.58, heightZone: 'high', dot: 0.2 },
    { id: 'bucket_2', label: 'Balde 2', shortLabel: 'Balde 2', dist: 1.15, heightZone: 'low', dot: 0.8 },
  ];

  const filtered = filterStrictProximityCandidates(candidates);
  assert.deepEqual(
    filtered.map((c) => c.id),
    ['catalyst_bottle', 'mixing_bucket', 'bucket_2']
  );
  assert.ok(filtered.every((c) => c.dist <= 1.15));
});

test('Simultaneous dual-hand state holds independent Left and Right items and clears per hand', () => {
  let state = createInitialDualHandState();

  const eqRight = applyEquipToHand(state, 'right', 'balde_resina');
  state = eqRight.next;
  assert.equal(state.rightItemId, 'balde_resina');
  assert.equal(state.leftItemId, null);
  assert.equal(state.isBimanual, false);
  assert.deepEqual(eqRight.displacedItemIds, []);

  const eqLeft = applyEquipToHand(state, 'left', 'catalyst_bottle');
  state = eqLeft.next;
  assert.equal(state.rightItemId, 'balde_resina');
  assert.equal(state.leftItemId, 'catalyst_bottle');
  assert.equal(state.isBimanual, false);
  assert.deepEqual(eqLeft.displacedItemIds, []);

  // R2 uses Right Hand first when both hands are occupied
  assert.deepEqual(resolveActiveActionItem(state), {
    hand: 'right',
    itemId: 'balde_resina',
  });

  // Dropping Right Hand keeps Left Hand item intact and falls back R2 to Left Hand
  const clearRight = applyClearHand(state, 'right');
  state = clearRight.next;
  assert.equal(clearRight.clearedItemId, 'balde_resina');
  assert.equal(state.rightItemId, null);
  assert.equal(state.leftItemId, 'catalyst_bottle');
  assert.deepEqual(resolveActiveActionItem(state), {
    hand: 'left',
    itemId: 'catalyst_bottle',
  });
});

test('Bimanual drill_mixer occupies both hands, displaces held items, and clears both hands', () => {
  assert.equal(isBimanualItem('drill_mixer'), true);
  assert.equal(isBimanualItem('catalyst_bottle'), false);

  let state = createInitialDualHandState();
  state = applyEquipToHand(state, 'left', 'catalyst_bottle').next;
  state = applyEquipToHand(state, 'right', 'spirit_level').next;

  const eqMixer = applyEquipToHand(state, 'right', 'drill_mixer');
  state = eqMixer.next;
  assert.equal(state.isBimanual, true);
  assert.equal(state.leftItemId, 'drill_mixer');
  assert.equal(state.rightItemId, 'drill_mixer');
  assert.deepEqual(eqMixer.displacedItemIds.sort(), ['catalyst_bottle', 'spirit_level']);

  const cleared = applyClearHand(state, 'left');
  assert.equal(cleared.clearedItemId, 'drill_mixer');
  assert.equal(cleared.next.leftItemId, null);
  assert.equal(cleared.next.rightItemId, null);
  assert.equal(cleared.next.isBimanual, false);
});

test('L1/R1 selector requires ambiguity (>= 2 items <= 1.15m) and cycles on repeated taps', () => {
  let sel = createClosedProximitySelector();
  assert.equal(sel.openHand, null);

  // Far items (> 1.15m) must NEVER open selector
  const farOnly: ProximityCandidate[] = [
    { id: 'balde_resina', label: 'Resina', shortLabel: 'Resina', dist: 1.5, heightZone: 'high' },
    { id: 'mixing_bucket', label: 'Balde 1', shortLabel: 'Balde 1', dist: 1.8, heightZone: 'low' },
  ];
  sel = stepProximitySelector(sel, 'left', farOnly);
  assert.equal(sel.openHand, null);
  assert.equal(sel.candidates.length, 0);

  // Only 1 close item (no ambiguity) must NOT activate selector
  const singleClose: ProximityCandidate[] = [
    { id: 'balde_resina', label: 'Resina', shortLabel: 'Resina', dist: 0.65, heightZone: 'high' },
    { id: 'mixing_bucket', label: 'Balde 1', shortLabel: 'Balde 1', dist: 1.4, heightZone: 'low' },
  ];
  sel = stepProximitySelector(sel, 'left', singleClose);
  assert.equal(sel.openHand, null);
  assert.equal(sel.candidates.length, 0);

  // >= 2 close items (<= 1.15m) activate translucent selection for Left (L1) and cycle on repeated L1 taps
  const closeItems: ProximityCandidate[] = [
    { id: 'mixing_bucket', label: 'Balde 1', shortLabel: 'Balde 1', dist: 0.85, heightZone: 'low' },
    { id: 'balde_resina', label: 'Resina A', shortLabel: 'Resina A', dist: 0.52, heightZone: 'high' },
    { id: 'catalyst_bottle', label: 'Endurecedor B', shortLabel: 'Comp. B', dist: 1.05, heightZone: 'high' },
  ];

  sel = stepProximitySelector(sel, 'left', closeItems);
  assert.equal(sel.openHand, 'left');
  assert.equal(sel.highlightedIndex, 0);
  assert.equal(sel.candidates[0].id, 'balde_resina');

  sel = stepProximitySelector(sel, 'left', closeItems);
  assert.equal(sel.openHand, 'left');
  assert.equal(sel.highlightedIndex, 1);
  assert.equal(sel.candidates[1].id, 'mixing_bucket');

  // Switching to Right (R1) resets highlight to nearest item for Right Hand
  sel = stepProximitySelector(sel, 'right', closeItems);
  assert.equal(sel.openHand, 'right');
  assert.equal(sel.highlightedIndex, 0);
});

test('Height-zone selector picks nearest high or low candidate strictly within <= 1.15m', () => {
  const candidates: ProximityCandidate[] = [
    { id: 'mixing_bucket', label: 'Balde 1', shortLabel: 'Balde 1', dist: 0.45, heightZone: 'low' },
    { id: 'balde_resina', label: 'Resina A', shortLabel: 'Resina A', dist: 0.78, heightZone: 'high' },
    { id: 'far_high', label: 'Longe', shortLabel: 'Longe', dist: 1.4, heightZone: 'high' },
  ];

  assert.equal(pickBestCandidateForHeight(candidates, 'high')?.id, 'balde_resina');
  assert.equal(pickBestCandidateForHeight(candidates, 'low')?.id, 'mixing_bucket');
});

test('Integration contracts: single-instance buckets, upright hand grip, zero rings/HUD, translucent L1/R1, and low/high storage', () => {
  const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');
  const workstationSrc = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
  const paulaoSrc = fs.readFileSync(path.resolve('src/scene/paulao.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  // Auto-cycle removed from L1/R1 & App.tsx
  assert.ok(!engineSrc.includes('onGamepadCycleTool?.('));
  assert.ok(!appSrc.includes('const cycleOrder ='));

  // PS4 DualShock 4 dual-hand + L1/R1 selectors wired
  assert.ok(engineSrc.includes("workstation.handleHandButton('left', 'high')"));
  assert.ok(engineSrc.includes("workstation.handleHandButton('right', 'high')"));
  assert.ok(engineSrc.includes("workstation.handleHandButton('left', 'low')"));
  assert.ok(engineSrc.includes("workstation.handleHandButton('right', 'low')"));
  assert.ok(engineSrc.includes("workstation.triggerProximitySelector('left')"));
  assert.ok(engineSrc.includes("workstation.triggerProximitySelector('right')"));

  // Single-instance visibility guards in workstation (zero duplicate/ghost buckets)
  assert.ok(workstationSrc.includes("const shouldMixBucketBeVisible = !this.isItemHeldInEitherHand('mixing_bucket');"));
  assert.ok(workstationSrc.includes("const shouldBucket2BeVisible = !this.isItemHeldInEitherHand('bucket_2');"));
  assert.ok(workstationSrc.includes("visible && !this.isItemHeldInEitherHand('mixing_bucket')"));
  assert.ok(workstationSrc.includes("visible && !this.isItemHeldInEitherHand('bucket_2')"));

  // Mirrored leftHandSocket with gravitational upright alignment and zero socket duplication in paulao.ts
  assert.ok(paulaoSrc.includes('leftHandSocket'));
  assert.ok(paulaoSrc.includes('equipLeftTool3D'));
  assert.ok(paulaoSrc.includes('leftEquippedTool3DId !== equippedTool3DId'));
  assert.ok(paulaoSrc.includes('leftHandSocket.getWorldQuaternion(glbSocketWorldQuat).invert()'));

  // All selection circles/rings and bottom DualHandHud completely removed
  assert.ok(!workstationSrc.includes('this.focusRingMesh.visible = true'));
  assert.ok(!workstationSrc.includes('this.focusOuterRingMesh.visible = true'));
  assert.ok(!appSrc.includes('<DualHandHud'));
  assert.ok(!fs.existsSync(path.resolve('src/components/DualHandHud.tsx')));

  // L1/R1 3D translucency highlight wired in workstation.ts
  assert.ok(workstationSrc.includes('applyTranslucentSelectionHighlight'));
  assert.ok(workstationSrc.includes('clearTranslucentSelectionHighlight'));
  assert.ok(workstationSrc.includes('TRANSLUCENT_SELECT_OPACITY'));

  // High vs Low (under workbench -> pallet -> close floor) storage rules wired
  assert.ok(workstationSrc.includes('tryStoreHeldItemUnderWorkbench'));
  assert.ok(workstationSrc.includes('tryStoreHeldItemOnPallet'));
  assert.ok(workstationSrc.includes('forceHighSurfaceOnly: true'));
  assert.ok(workstationSrc.includes('forceFloorOnly: true'));
});

test('Gameplay adjustments: free pallet pickup, zero teleport on drop, no P/L hints, R2 sprint, R3 1P toggle, free 1P look, and full reset on exit', () => {
  const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');
  const workstationSrc = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  // 1. Free pallet pickup & no ladder stage lock
  assert.ok(workstationSrc.includes('takeGallonFromPalletAction(null, null, hand)'));
  assert.ok(workstationSrc.includes('public canUseLadderForWallApplication(): boolean {\n    // Liberdade total'));

  // 2. Zero teleport on drop/store (dropAction uses hidePouringStreamAndDrips instead of resetWorkbenchJerrycansToOrigin)
  const dropActionIdx = workstationSrc.indexOf('public dropAction(');
  const dropActionHead = workstationSrc.slice(dropActionIdx, dropActionIdx + 500);
  assert.ok(dropActionHead.includes('this.hidePouringStreamAndDrips()'));
  assert.ok(!dropActionHead.includes('this.resetWorkbenchJerrycansToOrigin()'));

  // 3. Bottom P and L shortcut pills removed from App.tsx
  assert.ok(!appSrc.includes('workbench-two-level-prompt'));
  assert.ok(!appSrc.includes('workbenchHighItemLabel'));
  assert.ok(!appSrc.includes('workbenchLowItemLabel'));

  // 4. PS4 R2 sprint (> 0.25) and R3 1st-person toggle
  assert.ok(engineSrc.includes('gamepadController.getTrigger(PS4_BUTTONS.R2) > 0.25'));
  assert.ok(engineSrc.includes('gamepadController.isJustPressed(PS4_BUTTONS.R3)'));

  // 5. Free 1st-person camera pitch & yaw across all equipment modes
  assert.ok(engineSrc.includes('const FP_FREE_PITCH_MIN = -1.35;'));
  assert.ok(engineSrc.includes('const FP_FREE_PITCH_MAX = 1.15;'));
  assert.ok(engineSrc.includes('let rodoFpPitch = FP_DEFAULT_WORK_PITCH;'));
  assert.ok(engineSrc.includes('let sanderFpPitch = -0.88;'));
  assert.ok(engineSrc.includes('let cleaningFpPitch = -0.72;'));
  assert.ok(engineSrc.includes('let appFpPitch = FP_DEFAULT_WORK_PITCH;'));

  // 6. Complete match reset when returning to main menu
  assert.ok(workstationSrc.includes('public resetFullMatchState('));
  assert.ok(engineSrc.includes('resetMatch: () => {'));
  assert.ok(appSrc.includes('engineRef.current?.resetMatch();'));
});

test('Diegetic UI improvements: unified supply app inside phone, PS4 Select shortcut, and icon-only gamepad indicator', () => {
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  const phoneSrc = fs.readFileSync(path.resolve('src/components/PaulaoPhoneModal.tsx'), 'utf8');
  const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');

  // 1. Floating "Solicitar Reposição" button removed from App.tsx and unified inside PaulaoPhoneModal.tsx
  assert.ok(!appSrc.includes('data-testid="request-delivery-btn"'));
  assert.ok(!appSrc.includes('Solicitar Reposição'));
  assert.ok(phoneSrc.includes('data-testid="phone-tab-stages"'));
  assert.ok(phoneSrc.includes('data-testid="phone-tab-supply"'));
  assert.ok(phoneSrc.includes('data-testid="phone-supply-app"'));
  assert.ok(phoneSrc.includes('data-testid="supply-confirm-order-btn"'));
  assert.ok(phoneSrc.includes("id: 'resin_a'"));
  assert.ok(phoneSrc.includes("id: 'hardener_b'"));
  assert.ok(phoneSrc.includes("id: 'primer'"));
  assert.ok(phoneSrc.includes("id: 'degreaser'"));
  assert.ok(appSrc.includes('onSubmitSupplyOrder={handleSubmitSupplyOrder}'));

  // PS4 Select / Share (buttons[8]) opens/closes phone + D-Pad/Stick + Cross navigation wired
  assert.ok(engineSrc.includes('gamepadController.isJustPressed(PS4_BUTTONS.SHARE)'));
  assert.ok(engineSrc.includes("new CustomEvent('epoxipro:toggle-phone')"));
  assert.ok(engineSrc.includes("new CustomEvent('epoxipro:phone-gamepad'"));
  assert.ok(appSrc.includes("window.addEventListener('epoxipro:toggle-phone'"));
  assert.ok(appSrc.includes("window.addEventListener('epoxipro:close-phone'"));
  assert.ok(phoneSrc.includes("window.addEventListener('epoxipro:phone-gamepad'"));

  // 2. "Controle Conectado" text replaced by discreet text-free Gamepad2 icon
  assert.ok(!appSrc.includes('Controle Conectado'));
  assert.ok(appSrc.includes('data-testid="gamepad-connected-badge"'));
  assert.ok(appSrc.includes('<Gamepad2'));
});


