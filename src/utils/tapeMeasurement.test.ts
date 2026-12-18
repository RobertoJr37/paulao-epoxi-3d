import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EPOXY_YIELD_KG_PER_M2,
  LASER_METER_BODY_LENGTH_M,
  buildTapeMeasurementHudSnapshot,
  commitAndStartSection,
  computeMeasuredScaleTargets,
  computeRearReferencedLaserDistance,
  computeSceneToRealMeterScale,
  createInitialUsefulAreaLedger,
  formatMassKgOrGramsPtBr,
  getUsefulAreaSummary,
  recordAxisMeasurement,
  resetMeasurementLedger,
  swapActiveMeasureAxis,
} from './tapeMeasurement';

test('auto-alternates length (C) then width (L) and supports manual swap', () => {
  let ledger = createInitialUsefulAreaLedger();
  assert.equal(ledger.nextAxis, 'length');

  const first = recordAxisMeasurement(ledger, 4.254);
  ledger = first.ledger;
  assert.equal(first.recordedAxis, 'length');
  assert.equal(first.recordedMeters, 4.25);
  assert.equal(ledger.activeLengthM, 4.25);
  assert.equal(ledger.activeWidthM, null);
  assert.equal(ledger.nextAxis, 'width');

  const second = recordAxisMeasurement(ledger, 3.5);
  ledger = second.ledger;
  assert.equal(second.recordedAxis, 'width');
  assert.equal(ledger.activeWidthM, 3.5);
  assert.equal(ledger.nextAxis, 'length');

  ledger = swapActiveMeasureAxis(ledger);
  assert.equal(ledger.nextAxis, 'width');

  const overrideWidth = recordAxisMeasurement(ledger, 3.8);
  ledger = overrideWidth.ledger;
  assert.equal(ledger.activeWidthM, 3.8);
  assert.equal(ledger.activeLengthM, 4.25);
});

test('computes L-shaped additions, furniture subtractions, non-negative clamp, and reset', () => {
  let ledger = createInitialUsefulAreaLedger();
  // Main room: 5.00 x 4.00 = 20.00 m2
  ledger = recordAxisMeasurement(ledger, 5.0).ledger;
  ledger = recordAxisMeasurement(ledger, 4.0).ledger;

  // Start second positive section (alcove 2.00 x 1.50 = +3.00 m2)
  ledger = commitAndStartSection(ledger, 1);
  assert.equal(ledger.sections.length, 1);
  assert.equal(ledger.activeLengthM, null);
  assert.equal(ledger.activeWidthM, null);
  assert.equal(ledger.pendingSign, 1);

  ledger = recordAxisMeasurement(ledger, 2.0).ledger;
  ledger = recordAxisMeasurement(ledger, 1.5).ledger;

  // Start deduction for kitchen island (2.50 x 1.00 = -2.50 m2)
  ledger = commitAndStartSection(ledger, -1);
  assert.equal(ledger.sections.length, 2);
  assert.equal(ledger.pendingSign, -1);

  ledger = recordAxisMeasurement(ledger, 2.5).ledger;
  ledger = recordAxisMeasurement(ledger, 1.0).ledger;

  const summary = getUsefulAreaSummary(ledger);
  assert.equal(summary.activeSectionAreaM2, 2.5);
  assert.equal(summary.committedAreaM2, 23.0);
  assert.equal(summary.totalUsefulAreaM2, 20.5);
  assert.equal(summary.positiveSectionsCount, 2);

  // Over-subtraction clamps cleanly at 0
  ledger = commitAndStartSection(ledger, -1);
  ledger = recordAxisMeasurement(ledger, 10.0).ledger;
  ledger = recordAxisMeasurement(ledger, 5.0).ledger;
  assert.equal(getUsefulAreaSummary(ledger).totalUsefulAreaM2, 0);

  // Reset restores blank state
  ledger = resetMeasurementLedger();
  assert.equal(getUsefulAreaSummary(ledger).totalUsefulAreaM2, 0);
  assert.equal(ledger.sections.length, 0);
  assert.equal(ledger.nextAxis, 'length');
});

test('calculates exact 2:1 (1.2 kg/m2) single and multi-batch scale targets', () => {
  assert.equal(EPOXY_YIELD_KG_PER_M2, 1.2);

  // 1 m2 -> 1.2 kg total = 0.8 kg A (800g) + 0.4 kg B (400g), single batch
  const small = computeMeasuredScaleTargets(1.0);
  assert.equal(small.hasMeasurement, true);
  assert.equal(small.projectTotalKg, 1.2);
  assert.equal(small.projectResinAKg, 0.8);
  assert.equal(small.projectCatalystBKg, 0.4);
  assert.equal(small.totalBatchesNeeded, 1);
  assert.equal(formatMassKgOrGramsPtBr(small.batchResinAKg), '800 g');
  assert.equal(formatMassKgOrGramsPtBr(small.batchCatalystBKg), '400 g');

  // 15 m2 -> 18.0 kg = 12.0 kg A + 6.0 kg B (single batch <= 20 kg)
  const med = computeMeasuredScaleTargets(15.0);
  assert.equal(med.projectTotalKg, 18.0);
  assert.equal(med.projectResinAKg, 12.0);
  assert.equal(med.projectCatalystBKg, 6.0);
  assert.equal(med.totalBatchesNeeded, 1);

  // 30 m2 -> 36.0 kg = 24.0 kg A + 12.0 kg B -> 2 batches of 18.0 kg (12 + 6)
  const large = computeMeasuredScaleTargets(30.0);
  assert.equal(large.projectTotalKg, 36.0);
  assert.equal(large.projectResinAKg, 24.0);
  assert.equal(large.projectCatalystBKg, 12.0);
  assert.equal(large.totalBatchesNeeded, 2);
  assert.equal(large.batchTotalKg, 18.0);
  assert.equal(large.batchResinAKg, 12.0);
  assert.equal(large.batchCatalystBKg, 6.0);
});

test('computes rear-referenced laser distance and builds HUD snapshot', () => {
  const rearBase = { x: 0, y: 1.4, z: 0 };
  const wallHit = { x: 0, y: 1.4, z: 3.45 };
  const d = computeRearReferencedLaserDistance(rearBase, wallHit);
  assert.equal(d, 3.45);
  assert.ok(LASER_METER_BODY_LENGTH_M > 0.05 && LASER_METER_BODY_LENGTH_M < 0.15);

  let ledger = createInitialUsefulAreaLedger();
  ledger = recordAxisMeasurement(ledger, 4.0).ledger;
  const snap = buildTapeMeasurementHudSnapshot(ledger, 'laser_meter', d, false);
  assert.equal(snap.activeTool, 'laser_meter');
  assert.equal(snap.liveDistanceMeters, 3.45);
  assert.equal(snap.hasRearWallContact, false);
  assert.equal(snap.rearWallDistanceMeters, null);
  assert.equal(snap.activeLengthM, 4.0);
  assert.equal(snap.nextAxis, 'width');
  assert.equal(snap.scaleTargets.hasMeasurement, false);
});

test('supports rear wall contact wall-to-wall distance calculation and HUD indicator', () => {
  const frontDist = 4.20;
  const rearDist = 0.85;
  const totalWallToWall = frontDist + rearDist;

  let ledger = createInitialUsefulAreaLedger();
  const snap = buildTapeMeasurementHudSnapshot(
    ledger,
    'laser_meter',
    totalWallToWall,
    false,
    true,
    rearDist
  );

  assert.equal(snap.activeTool, 'laser_meter');
  assert.equal(snap.liveDistanceMeters, 5.05);
  assert.equal(snap.hasRearWallContact, true);
  assert.equal(snap.rearWallDistanceMeters, 0.85);

  const recorded = recordAxisMeasurement(ledger, totalWallToWall);
  assert.equal(recorded.recordedMeters, 5.05);
  assert.equal(recorded.recordedAxis, 'length');
});

test('calibrates 3D scene room dimensions to realistic construction metric scale', () => {
  // Living room: 20 x 15 scene units, nominal 45 m2 -> ~7.75 m x 5.81 m = 45.03 m2
  const livingScale = computeSceneToRealMeterScale(20, 15, 45);
  const livingL = Math.round(20 * livingScale * 100) / 100;
  const livingW = Math.round(15 * livingScale * 100) / 100;
  assert.equal(livingL, 7.75);
  assert.equal(livingW, 5.81);
  assert.ok(Math.abs(livingL * livingW - 45) < 0.1);

  // Kitchen: 12.4 x 10.2 scene units, nominal 24 m2 -> ~5.40 m x 4.44 m = 23.98 m2
  const kitchenScale = computeSceneToRealMeterScale(12.4, 10.2, 24);
  const kitchenL = Math.round(12.4 * kitchenScale * 100) / 100;
  const kitchenW = Math.round(10.2 * kitchenScale * 100) / 100;
  assert.equal(kitchenL, 5.4);
  assert.equal(kitchenW, 4.44);
  assert.ok(Math.abs(kitchenL * kitchenW - 24) < 0.1);
});


