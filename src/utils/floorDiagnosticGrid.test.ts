import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DIAGNOSTIC_CELL_SIZE_M,
  CELL_DEGREASED,
  CELL_VACUUMED,
  CELL_PRIMED,
  CELL_EPOXY_POURED,
  CELL_EPOXY_SPREAD_RODO,
  CELL_ROLLER_PASSED,
  CELL_ERR_UNCLEAN_SUBSTRATE,
  CELL_ERR_NO_PRIMER,
  CELL_ERR_WINDOW_OPEN,
  CELL_ERR_RATIO_OFF,
  CELL_ERR_POT_LIFE_EXPIRED,
  FloorDiagnosticGrid,
  getPotLifeSpreadDragFactor,
} from './floorDiagnosticGrid.ts';

test('FloorDiagnosticGrid configures ~0.5m x 0.5m cells over a 45 m² room', () => {
  assert.equal(DIAGNOSTIC_CELL_SIZE_M, 0.5);
  const grid = new FloorDiagnosticGrid({ minX: -3.75, maxX: 3.75, minZ: -3.0, maxZ: 3.0 }, 45);
  assert.equal(grid.cols, 15);
  assert.equal(grid.rows, 12);
  assert.equal(grid.flags.length, 180);
});

test('FloorDiagnosticGrid tracks substrate prep and flags fisheye & microbubble defects until spiked roller passes', () => {
  const grid = new FloorDiagnosticGrid({ minX: -3.75, maxX: 3.75, minZ: -3.0, maxZ: 3.0 }, 45);

  // Pour and spread epoxy with rodo on an uncleaned, unprimed region at (-1, -1)
  const defectEvents = grid.recordEpoxyApplicationAtWorld({
    wx: -1.0,
    wz: -1.0,
    radiusM: 0.85,
    isRodoSpread: true,
    dragAngleRad: 0.4,
    isWindowOpen: false,
    isRatio2to1Accurate: true,
    usedDoublePotting: true,
    isPotLifeExpired: false,
  });

  assert.ok(defectEvents.length > 0, 'Should emit cell defect events on newly painted cells');
  assert.ok(defectEvents.every((e) => e.hasFisheye), 'Uncleaned cells must flag fisheye defect');
  assert.ok(
    defectEvents.every((e) => e.hasMicrobubbles),
    'Rodo-spread cells without spiked roller must keep visible microbubbles'
  );

  const statsBeforeRoller = grid.getStats();
  assert.ok(statsBeforeRoller.fisheyeDefectCells > 0);
  assert.ok(statsBeforeRoller.noPrimerDefectCells > 0);
  assert.equal(statsBeforeRoller.microbubbleDefectCells, statsBeforeRoller.epoxyCells);

  // Pass spiked roller over the same region: microbubbles must be eliminated while fisheyes remain
  const clearedCount = grid.markRollerPassedAtWorld(-1.0, -1.0, 1.2);
  assert.equal(clearedCount, statsBeforeRoller.epoxyCells);

  const statsAfterRoller = grid.getStats();
  assert.equal(statsAfterRoller.microbubbleDefectCells, 0);
  assert.equal(statsAfterRoller.rollerPassedCells, statsAfterRoller.epoxyCells);
  assert.equal(statsAfterRoller.fisheyeDefectCells, statsBeforeRoller.fisheyeDefectCells);
});

test('Pot Life expiration reduces rodo spread fluidity and records matte drag marks & open-window dust', () => {
  assert.equal(getPotLifeSpreadDragFactor(false, 240), 1.0);
  assert.ok(getPotLifeSpreadDragFactor(false, 45) < 1.0);
  assert.equal(getPotLifeSpreadDragFactor(true, 0), 0.34);

  const grid = new FloorDiagnosticGrid({ minX: -3.75, maxX: 3.75, minZ: -3.0, maxZ: 3.0 }, 45);
  grid.markAllDegreasedAndVacuumed();
  grid.markAllPrimed();

  const events = grid.recordEpoxyApplicationAtWorld({
    wx: 0.5,
    wz: 0.5,
    radiusM: 1.1,
    isRodoSpread: true,
    dragAngleRad: 1.25,
    isWindowOpen: true,
    isRatio2to1Accurate: false,
    usedDoublePotting: false,
    isPotLifeExpired: true,
  });

  assert.ok(events.length > 0);
  for (const ev of events) {
    assert.equal(ev.hasFisheye, false);
    assert.equal(ev.hasPotLifeDrag, true);
    assert.equal(ev.hasWindowDust, true);
    assert.ok(Math.abs(ev.dragAngleRad - 1.25) < 1e-5);
  }

  const stats = grid.getStats();
  assert.equal(stats.fisheyeDefectCells, 0);
  assert.equal(stats.potLifeDefectCells, stats.epoxyCells);
  assert.equal(stats.windowDustDefectCells, stats.epoxyCells);
  assert.equal(stats.ratioDefectCells, stats.epoxyCells);
});

test('computeTechnicalReport generates 0-100% score, 5 real criteria, strengths, and concrete defect sentences', () => {
  const grid = new FloorDiagnosticGrid({ minX: -3.75, maxX: 3.75, minZ: -3.0, maxZ: 3.0 }, 45);
  grid.markAllDegreasedAndVacuumed();
  grid.markAllPrimed();

  // Spread epoxy across all cells cleanly
  for (let i = 0; i < grid.flags.length; i++) {
    grid.flags[i] |= CELL_DEGREASED | CELL_VACUUMED | CELL_PRIMED | CELL_EPOXY_POURED | CELL_EPOXY_SPREAD_RODO;
  }
  // Leave 20% of cells without spiked roller pass
  const rollerCutoff = Math.round(grid.flags.length * 0.8);
  for (let i = 0; i < rollerCutoff; i++) {
    grid.flags[i] |= CELL_ROLLER_PASSED;
  }

  const partialRollerReport = grid.computeTechnicalReport({
    areaM2: 45,
    environmentName: 'Sala de Estar',
    isFloorClean: true,
    isPrimerApplied: true,
    isResinSpread: true,
    isBubblesPopped: false,
    ratio2to1Accurate: true,
    usedDoublePotting: true,
    potLifeRemainingSec: 180,
    isWindowOpenNow: false,
    isDoorOpenNow: false,
    squeegeeSpreadPct: 100,
    rollerBubblesPct: 80,
  });

  assert.equal(partialRollerReport.criteria.length, 5);
  assert.equal(partialRollerReport.defectMetrics.microbubblePct, 20);
  assert.ok(
    partialRollerReport.defects.some((d) =>
      d.includes('20% do piso apresentou microbolhas por falta do rolo fura-bolhas.')
    ),
    'Report must include exact quantified microbubble defect sentence'
  );

  // Now complete spiked roller pass across remaining 20%
  for (let i = rollerCutoff; i < grid.flags.length; i++) {
    grid.flags[i] |= CELL_ROLLER_PASSED;
  }
  const perfectReport = grid.computeTechnicalReport({
    areaM2: 45,
    environmentName: 'Sala de Estar',
    isFloorClean: true,
    isPrimerApplied: true,
    isResinSpread: true,
    isBubblesPopped: true,
    ratio2to1Accurate: true,
    usedDoublePotting: true,
    potLifeRemainingSec: 180,
    isWindowOpenNow: false,
    isDoorOpenNow: false,
    squeegeeSpreadPct: 100,
    rollerBubblesPct: 100,
  });

  assert.equal(perfectReport.overallScore, 100);
  assert.equal(perfectReport.statusLabel, 'Excelente');
  assert.equal(perfectReport.defects.length, 0);
  assert.ok(perfectReport.strengths.length >= 4);
});

test('Engine and Phone UI wire FloorDiagnosticGrid, real defect overlay, and Laudo da Obra tab', () => {
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/engine.ts'), 'utf8');
  const phoneSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PaulaoPhoneModal.tsx'),
    'utf8'
  );

  assert.ok(engineSrc.includes('new FloorDiagnosticGrid()'));
  assert.ok(engineSrc.includes('stage3_real_defects_overlay'));
  assert.ok(engineSrc.includes('getPotLifeSpreadDragFactor'));
  assert.ok(engineSrc.includes('finalizeAndEvaluateWork'));
  assert.ok(phoneSrc.includes('Laudo da Obra'));
  assert.ok(phoneSrc.includes('Finalizar e Avaliar Obra'));
});
