import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GALLON_A_CAPACITY_KG,
  GALLON_B_CAPACITY_KG,
  JOBSITE_AREA_M2,
  SCALE_WEIGHING_CAMERA_LOCAL,
  computePalletLocalPlacement,
  computeProtectedTarpBounds,
  computeScaleLcdState,
  consumeActiveGallon,
  createInitial45m2LogisticsState,
  formatScaleWeight,
  getLogisticsSummary,
  takeGallonFromPallet,
} from './scalePalletLogistics';

test('formatScaleWeight displays grams under 1kg and kilograms at or above 1kg', () => {
  assert.deepEqual(formatScaleWeight(0), { value: '0', unit: 'g', fullText: '0 g' });
  assert.deepEqual(formatScaleWeight(0.45), { value: '450', unit: 'g', fullText: '450 g' });
  assert.deepEqual(formatScaleWeight(1.0), { value: '1.00', unit: 'kg', fullText: '1.00 kg' });
  assert.deepEqual(formatScaleWeight(12.35), { value: '12.35', unit: 'kg', fullText: '12.35 kg' });
  assert.deepEqual(formatScaleWeight(-2), { value: '0', unit: 'g', fullText: '0 g' });
});

test('computeScaleLcdState reflects blue/amber below target, green at exact 2:1, and red on excess', () => {
  const idle = computeScaleLcdState({
    displayKg: 0,
    grossKg: 0,
    resinKg: 0,
    catalystKg: 0,
    resinTargetKg: 12,
    catalystTargetKg: 6,
    totalTargetKg: 18,
    isTared: false,
    isBucketOnScale: true,
    activeComponent: 'A',
    isPouring: false,
    isCompleted2to1: false,
  });
  assert.equal(idle.status, 'idle');
  assert.equal(idle.palette.border, '#38bdf8');

  const pouringA = computeScaleLcdState({
    displayKg: 5.4,
    grossKg: 5.4,
    resinKg: 5.4,
    catalystKg: 0,
    resinTargetKg: 12,
    catalystTargetKg: 6,
    totalTargetKg: 18,
    isTared: false,
    isBucketOnScale: true,
    activeComponent: 'A',
    isPouring: true,
    isCompleted2to1: false,
  });
  assert.equal(pouringA.status, 'pouring');
  assert.equal(pouringA.palette.border, '#f59e0b');

  const ideal2to1 = computeScaleLcdState({
    displayKg: 6.0,
    grossKg: 18.0,
    resinKg: 12.0,
    catalystKg: 6.0,
    resinTargetKg: 12,
    catalystTargetKg: 6,
    totalTargetKg: 18,
    isTared: true,
    isBucketOnScale: true,
    activeComponent: 'B',
    isPouring: false,
    isCompleted2to1: true,
  });
  assert.equal(ideal2to1.status, 'ideal');
  assert.equal(ideal2to1.tareActive, true);
  assert.equal(ideal2to1.palette.border, '#10b981');
  assert.match(ideal2to1.ratioHeadline, /2:1 EXATO/);

  const overB = computeScaleLcdState({
    displayKg: 7.4,
    grossKg: 19.4,
    resinKg: 12.0,
    catalystKg: 7.4,
    resinTargetKg: 12,
    catalystTargetKg: 6,
    totalTargetKg: 18,
    isTared: true,
    isBucketOnScale: true,
    activeComponent: 'B',
    isPouring: false,
    isCompleted2to1: false,
  });
  assert.equal(overB.status, 'over');
  assert.equal(overB.palette.border, '#ef4444');
});

test('45m² pallet logistics maintains exact 2:1 ratio and covers >= 45m²', () => {
  const state = createInitial45m2LogisticsState();
  const summary = getLogisticsSummary(state);

  assert.equal(state.areaM2, JOBSITE_AREA_M2);
  assert.equal(summary.palletRemainingA, 3);
  assert.equal(summary.palletRemainingB, 3);

  const palletAKg = summary.palletRemainingA * GALLON_A_CAPACITY_KG;
  const palletBKg = summary.palletRemainingB * GALLON_B_CAPACITY_KG;
  assert.equal(palletAKg / palletBKg, 2);
  assert.equal(summary.palletTotalKg, 54); // 45 m² * 1.2 kg/m²
  assert.ok(summary.coverageM2Remaining >= 45);
});

test('real consumption empties active gallons and pallet replenishment restores full weight', () => {
  const state = createInitial45m2LogisticsState();

  const firstPour = consumeActiveGallon(state, 'A', 7.5);
  assert.equal(firstPour.actualConsumedKg, 7.5);
  assert.equal(firstPour.isEmpty, false);
  assert.equal(state.activeAKg, 4.5);

  const drainPour = consumeActiveGallon(state, 'A', 6.0);
  assert.equal(drainPour.actualConsumedKg, 4.5);
  assert.equal(drainPour.justEmptied, true);
  assert.equal(drainPour.isEmpty, true);
  assert.equal(state.activeAEmpty, true);

  // Cannot pour from empty gallon
  const dryPour = consumeActiveGallon(state, 'A', 1.0);
  assert.equal(dryPour.actualConsumedKg, 0);
  assert.equal(dryPour.isEmpty, true);

  // Take replacement Comp. A gallon from wooden pallet
  const refill = takeGallonFromPallet(state, 'A');
  assert.equal(refill.success, true);
  assert.equal(refill.component, 'A');
  assert.equal(refill.remainingAOnPallet, 2);
  assert.equal(state.activeAKg, GALLON_A_CAPACITY_KG);
  assert.equal(state.activeAEmpty, false);

  // Total freedom: player can freely pick up another pallet gallon even when the bench gallon is already full
  const secondPick = takeGallonFromPallet(state, 'A');
  assert.equal(secondPick.success, true);
  assert.equal(secondPick.remainingAOnPallet, 1);
});

test('weighing camera local pose sits cleanly in front of the digital scale (+Z local)', () => {
  assert.ok(SCALE_WEIGHING_CAMERA_LOCAL.eye.z > 0.5);
  assert.ok(SCALE_WEIGHING_CAMERA_LOCAL.eye.y > SCALE_WEIGHING_CAMERA_LOCAL.target.y);
  assert.ok(SCALE_WEIGHING_CAMERA_LOCAL.fov >= 32 && SCALE_WEIGHING_CAMERA_LOCAL.fov <= 48);
});

test('pallet and protected tarp bounds stay strictly inside support area across all 6 environments', () => {
  const envs: Array<{ id: string; pos: { x: number; z: number }; minZ: number; maxZ: number; minX: number; maxX: number }> = [
    { id: 'school', pos: { x: 0.25, z: 5.95 }, minX: -3.50, maxX: 3.50, minZ: 3.00, maxZ: 8.40 },
    { id: 'living_room', pos: { x: 4.20, z: 10.45 }, minX: -10.0, maxX: 10.0, minZ: 7.50, maxZ: 12.90 },
    { id: 'kitchen', pos: { x: 1.60, z: 8.05 }, minX: -6.20, maxX: 6.20, minZ: 5.10, maxZ: 10.50 },
    { id: 'bathroom', pos: { x: 1.60, z: 8.05 }, minX: -6.10, maxX: 6.10, minZ: 5.10, maxZ: 10.50 },
    { id: 'garage', pos: { x: 2.80, z: 9.35 }, minX: -7.80, maxX: 7.80, minZ: 6.40, maxZ: 11.80 },
    { id: 'backyard', pos: { x: 0.30, z: 9.05 }, minX: -5.40, maxX: 5.40, minZ: 6.00, maxZ: 11.80 },
  ];

  for (const env of envs) {
    const pallet = computePalletLocalPlacement(env.id, env.pos);
    const tarp = computeProtectedTarpBounds(env.id, env.pos, pallet);

    const palletWorldMinX = env.pos.x + pallet.x - pallet.halfW;
    const palletWorldMaxX = env.pos.x + pallet.x + pallet.halfW;
    assert.ok(palletWorldMinX >= env.minX, `${env.id} pallet minX clipped left wall`);
    assert.ok(palletWorldMaxX <= env.maxX, `${env.id} pallet maxX clipped right wall`);

    const tarpWorldMinX = env.pos.x + tarp.minX;
    const tarpWorldMaxX = env.pos.x + tarp.maxX;
    const tarpWorldMinZ = env.pos.z + tarp.minZ;
    const tarpWorldMaxZ = env.pos.z + tarp.maxZ;
    assert.ok(tarpWorldMinX >= env.minX, `${env.id} tarp minX clipped left wall`);
    assert.ok(tarpWorldMaxX <= env.maxX, `${env.id} tarp maxX clipped right wall`);
    assert.ok(tarpWorldMinZ >= env.minZ, `${env.id} tarp crossed into porcelain floor`);
    assert.ok(tarpWorldMaxZ <= env.maxZ, `${env.id} tarp clipped back wall`);
  }
});

test('workstation and engine enforce 100% diegetic scale UI (no floating modal, backlit 3D LCD, pallet & tarp)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const wsSource = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
  const engineSource = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');

  // Minimal bottom footer for weighing mode (Tara, Despejar A, Despejar B, Sair)
  assert.match(wsSource, /\[T\] Tara • \[A\] Despejar A • \[B\] Despejar B • \[ESC \/ O\] Sair/);
  // No floating black right-side dosage modal or digital-scale-hud rendering
  assert.doesNotMatch(wsSource, /data-testid="dosage-hold-btn"/);
  assert.doesNotMatch(wsSource, /data-testid="digital-scale-hud"/);
  // Real consumption & wooden pallet replenishment wired
  assert.match(wsSource, /consumeActiveGallon\(this\.logisticsState/);
  assert.match(wsSource, /takeGallonFromPalletAction\(/);
  assert.match(wsSource, /populateProtectedTarpZone\(this\.tarpGroup/);
  // Weighing camera uses front-facing local-to-world digital scale pose
  assert.match(engineSource, /workstation\.getDigitalScaleWeighingCameraPose\(/);
});

test('detailed gallon scales enforce 2:1 volume proportions with B reduced and A enlarged', async () => {
  const { GALLON_RESIN_A_SCALE, GALLON_HARDENER_B_SCALE } = await import('../scene/gallon3DModel');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const wsSource = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');

  // Endurecedor B reduced by 15% to 20% (0.82x - 0.85x) relative to original 1.32
  const ratioB = GALLON_HARDENER_B_SCALE / 1.32;
  assert.ok(ratioB >= 0.82 && ratioB <= 0.85, `Hardener B ratio (${ratioB}) must be within 0.82x - 0.85x`);
  assert.equal(GALLON_HARDENER_B_SCALE, 1.10);

  // Resina A enlarged by 1.35x to 1.40x relative to new Endurecedor B
  const ratioAB = GALLON_RESIN_A_SCALE / GALLON_HARDENER_B_SCALE;
  assert.ok(ratioAB >= 1.35 && ratioAB <= 1.40, `Resin A / Hardener B ratio (${ratioAB}) must be within 1.35x - 1.40x`);
  assert.equal(GALLON_RESIN_A_SCALE, 1.51);

  // Visual volume gives > 2.5x volume (more than double)
  const volumeRatio = Math.pow(ratioAB, 3);
  assert.ok(volumeRatio > 2.5, `Volume ratio (${volumeRatio}) must be > 2.5x`);

  // Same scales in WORKSTATION_ITEM_ORIGIN_TRANSFORMS
  assert.match(wsSource, /balde_resina:\s*\{[\s\S]*?scale:\s*\{\s*x:\s*1\.51,\s*y:\s*1\.51,\s*z:\s*1\.51\s*\}/);
  assert.match(wsSource, /catalyst_bottle:\s*\{[\s\S]*?scale:\s*\{\s*x:\s*1\.10,\s*y:\s*1\.10,\s*z:\s*1\.10\s*\}/);
});

test('wooden pallet is enlarged (1.72m x 1.16m) with generous slot clearance, labeled GLB bundles, 32x32 black tarp (#1d2024), and matte beige masking tape (#d8cca8)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const jobsiteSource = fs.readFileSync(path.resolve('src/scene/jobsiteLogistics3D.ts'), 'utf8');
  const wsSource = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
  const gallonSource = fs.readFileSync(path.resolve('src/scene/gallon3DModel.ts'), 'utf8');

  // Enlarged pallet dimensions (1.72m x 1.16m) with 56cm column spacing and 58cm row spacing for GLB clearance
  assert.match(jobsiteSource, /palletW\s*=\s*1\.72/);
  assert.match(jobsiteSource, /palletD\s*=\s*1\.16/);
  assert.match(jobsiteSource, /colPositionsX\s*=\s*\[-0\.56,\s*0\.0,\s*0\.56\]/);
  assert.match(jobsiteSource, /px\s*=\s*isA\s*\?\s*-0\.44\s*:\s*0\.44/);

  // Pallet uses detailed/GLB clones with labels rather than primitive boxes
  assert.match(jobsiteSource, /createDetailedGallonMesh3D/);
  assert.doesNotMatch(jobsiteSource, /new THREE\.BoxGeometry\(bodyW,\s*bodyH,\s*bodyD\)/);
  assert.match(wsSource, /labeledBundle\.add\(frontLabel\)/);
  assert.match(wsSource, /labeledBundle\.add\(backLabel\)/);
  assert.match(wsSource, /12 kg — COMP\. A \(RESINA\)/);
  assert.match(wsSource, /5 kg — COMP\. B \(ENDURECEDOR\)/);
  assert.match(wsSource, /this\.buildPalletOfGallons3D\(\);\s*this\.alignPalletAndProtectedTarp\(this\.currentEnv\)/);
  assert.match(gallonSource, /ensureGlbCloneHasLabels/);

  // Realistic black construction plastic tarp (#1d2024) with 32x32 subdivision, 0.002m-0.012m Y folds, roughness 0.42-0.62, and computeVertexNormals
  assert.match(jobsiteSource, /color:\s*0x1d2024/);
  assert.match(jobsiteSource, /createNaturalWrinkledTarpGeometry\(32,\s*32\)/);
  assert.match(jobsiteSource, /Math\.max\(0\.002,\s*Math\.min\(0\.012,\s*organicHeight\)\)/);
  assert.match(jobsiteSource, /roughnessRange\s*=\s*\{\s*min:\s*0\.42,\s*max:\s*0\.62\s*\}/);
  assert.match(jobsiteSource, /geo\.computeVertexNormals\(\)/);

  // Matte beige/cream masking tape (#d8cca8, roughness: 0.92) with 4 corner reinforcement strips
  assert.match(jobsiteSource, /color:\s*0xd8cca8/);
  assert.match(jobsiteSource, /roughness:\s*0\.92/);
  assert.match(jobsiteSource, /masking_tape_corner_nw/);

  // Generous tarp clearance around pallet and toolbox cart in living_room
  const livingPos = { x: 4.20, z: 10.45 };
  const pallet = computePalletLocalPlacement('living_room', livingPos);
  const tarp = computeProtectedTarpBounds('living_room', livingPos, pallet);
  assert.ok(pallet.x - pallet.halfW - tarp.minX >= 0.45, 'left pallet edge has comfortable tarp margin');
  assert.ok(tarp.maxX - 0.92 >= 0.45, 'right toolbox wheels have comfortable tarp margin');
  assert.ok(pallet.z - pallet.halfD - tarp.minZ >= 0.80, 'front pallet/bench edge has comfortable tarp margin');
  assert.ok(tarp.maxZ - (pallet.z + pallet.halfD) >= 0.50, 'rear pallet/toolbox edge has comfortable tarp margin');
});
