import test from 'node:test';
import assert from 'node:assert/strict';
import type { PreparationState } from '../types.ts';
import { computeMeasuredScaleTargets } from './tapeMeasurement.ts';
import {
  CAMPAIGN_CONTRACTS_V2,
  CAMPAIGN_UPGRADES_V2,
  CAMPAIGN_V2_STORAGE_KEY,
  canAcceptContract,
  computeCampaignEngineModifiers,
  createInitialCampaignCareerState,
  deriveCampaignStats,
  evaluateCampaignContractDelivery,
  getCampaignClientReaction,
  isContractUnlocked,
  loadCampaignCareerState,
  purchaseCampaignUpgrade,
  recordCampaignContractCompletion,
  resetCampaignCareerState,
  saveCampaignCareerState,
} from './campaignV2.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, val: string) => {
      map.set(key, val);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

function makePrepState(overrides: Partial<PreparationState> = {}): PreparationState {
  return {
    isRoomMeasured: false,
    measuredAxisX: null,
    measuredAxisZ: null,
    measuredAreaM2: null,
    targetResinLiters: 0,
    targetCatalystLiters: 0,
    targetTotalLiters: 0,
    isFloorLeveled: false,
    leveledSpotsCount: 0,
    totalSpotsCount: 4,
    isFloorClean: false,
    isAllPrepComplete: false,
    ...overrides,
  };
}

test('Campaign v2 persistence uses exclusive storage key and resets cleanly', () => {
  const storage = createMemoryStorage();
  const initial = loadCampaignCareerState(storage);
  assert.equal(initial.prologueSeen, false);
  assert.equal(initial.cashBRL, 0);
  assert.deepEqual(initial.unlockedUpgradeIds, []);

  const updated = {
    ...initial,
    prologueSeen: true,
    cashBRL: 1850,
    unlockedUpgradeIds: ['laser_meter' as const],
  };
  saveCampaignCareerState(updated, storage);
  assert.ok(storage.getItem(CAMPAIGN_V2_STORAGE_KEY));

  const reloaded = loadCampaignCareerState(storage);
  assert.equal(reloaded.prologueSeen, true);
  assert.equal(reloaded.cashBRL, 1850);
  assert.deepEqual(reloaded.unlockedUpgradeIds, ['laser_meter']);

  const reset = resetCampaignCareerState(storage);
  assert.equal(reset.prologueSeen, false);
  assert.equal(storage.getItem(CAMPAIGN_V2_STORAGE_KEY), null);
});

test('Sequential contract unlocking allows replay and enforces metallic_3d_kit on Contract 5', () => {
  let state = createInitialCampaignCareerState();
  assert.equal(isContractUnlocked(state, 'c1_solid_room'), true);
  assert.equal(isContractUnlocked(state, 'c2_marble_suite'), false);

  const perfectPrep = makePrepState({
    isRoomMeasured: true,
    measuredAreaM2: 45,
    isFloorClean: true,
    isFloorSanded: true,
    isPrimerApplied: true,
    isFloorLeveled: true,
    isStage2Complete: true,
    ratio2to1Accurate: true,
    usedDoublePotting: true,
    completedBatchesCount: 3,
    totalBatchesNeeded: 3,
    totalRoomSpreadPct: 100,
    squeegeeSpreadPct: 100,
    rollerBubblesPct: 100,
    heatGunFinishPct: 100,
    isResinSpread: true,
    isBubblesPopped: true,
    isHeatGunFinished: true,
    isWorkCompleted: true,
  });

  // Complete contracts 1..4
  for (const contract of CAMPAIGN_CONTRACTS_V2.slice(0, 4)) {
    const evalRes = evaluateCampaignContractDelivery(
      contract,
      {
        ...perfectPrep,
        measuredAreaM2: contract.nominalAreaM2,
        totalBatchesNeeded: contract.expectedBatches,
        completedBatchesCount: contract.expectedBatches,
      },
      null,
      state.unlockedUpgradeIds,
      true
    );
    state = recordCampaignContractCompletion(state, evalRes);
  }

  // Contract 1 can still be replayed, and Contract 5 is sequentially unlocked
  assert.equal(isContractUnlocked(state, 'c1_solid_room'), true);
  assert.equal(isContractUnlocked(state, 'c5_showcase_3d'), true);

  // Contract 5 requires metallic_3d_kit
  const c5 = CAMPAIGN_CONTRACTS_V2[4];
  const beforeKit = canAcceptContract(state, c5);
  assert.equal(beforeKit.allowed, false);

  // Economy check: cash earned from C1..C4 easily affords laser_meter + metallic_3d_kit
  const buyLaser = purchaseCampaignUpgrade(state, 'laser_meter');
  assert.equal(buyLaser.ok, true);
  state = buyLaser.state;

  const buyKit = purchaseCampaignUpgrade(state, 'metallic_3d_kit');
  assert.equal(buyKit.ok, true);
  state = buyKit.state;

  const afterKit = canAcceptContract(state, c5);
  assert.equal(afterKit.allowed, true);
});

test('Sandbox always unlocks all tools while Campaign locks laser_meter until purchased', () => {
  const sandboxMods = computeCampaignEngineModifiers(false, []);
  assert.deepEqual(sandboxMods.lockedItems, []);
  assert.equal(sandboxMods.spreadEfficiencyMult, 1);

  const campaignStartMods = computeCampaignEngineModifiers(true, []);
  assert.deepEqual(campaignStartMods.lockedItems, ['laser_meter']);

  const campaignUpgradedMods = computeCampaignEngineModifiers(true, [
    'laser_meter',
    'pro_spreader',
    'pro_blower_vent',
  ]);
  assert.deepEqual(campaignUpgradedMods.lockedItems, []);
  assert.ok(campaignUpgradedMods.spreadEfficiencyMult > 1.3);
  assert.ok(campaignUpgradedMods.finishEfficiencyMult > 1.3);
  assert.ok(campaignUpgradedMods.dustPenaltyMult < 0.7);
});

test('Evaluation rewards subtraction on kitchen contract and advances tier to Mestre Epoxi', () => {
  const kitchen = CAMPAIGN_CONTRACTS_V2[2];
  const baseKitchenPrep = makePrepState({
    isRoomMeasured: true,
    measuredAreaM2: 21.5,
    isFloorClean: true,
    isFloorSanded: true,
    isPrimerApplied: true,
    isFloorLeveled: true,
    isStage2Complete: true,
    ratio2to1Accurate: true,
    completedBatchesCount: 2,
    totalBatchesNeeded: 2,
    totalRoomSpreadPct: 100,
    rollerBubblesPct: 100,
    heatGunFinishPct: 100,
    isWorkCompleted: true,
  });

  const withoutSubtract = evaluateCampaignContractDelivery(
    kitchen,
    baseKitchenPrep,
    null,
    [],
    true
  );
  const withSubtract = evaluateCampaignContractDelivery(
    kitchen,
    {
      ...baseKitchenPrep,
      tapeMeasurement: {
        activeTool: 'manual_tape',
        liveDistanceMeters: 0,
        manualTapeAnchored: false,
        hasRearWallContact: false,
        rearWallDistanceMeters: null,
        laserBeamArmed: false,
        manualTapeCasePressActive: false,
        activeLengthM: null,
        activeWidthM: null,
        activeSectionAreaM2: null,
        nextAxis: 'length',
        pendingSign: 1,
        sectionsCount: 2,
        positiveSectionsCount: 1,
        subtractedSectionsCount: 1,
        totalUsefulAreaM2: 21.5,
        scaleTargets: computeMeasuredScaleTargets(21.5),
      },
    },
    null,
    ['metallic_3d_kit'],
    true
  );

  const mWithout = withoutSubtract.criteria.find((c) => c.id === 'measurement')!.score;
  const mWith = withSubtract.criteria.find((c) => c.id === 'measurement')!.score;
  assert.ok(mWith > mWithout, 'Kitchen contract should reward using - Subtrair');
  assert.ok(withSubtract.stars >= 4.7);
  assert.equal(CAMPAIGN_UPGRADES_V2.length, 4);

  let state = createInitialCampaignCareerState();
  for (const contract of CAMPAIGN_CONTRACTS_V2) {
    const ev = evaluateCampaignContractDelivery(
      contract,
      {
        ...baseKitchenPrep,
        measuredAreaM2: contract.nominalAreaM2,
        totalBatchesNeeded: contract.expectedBatches,
        completedBatchesCount: contract.expectedBatches,
      },
      null,
      ['metallic_3d_kit'],
      true
    );
    state = recordCampaignContractCompletion(state, ev);
  }
  const stats = deriveCampaignStats(state);
  assert.equal(stats.completedUniqueCount, 5);
  assert.equal(stats.tier.id, 'mestre_epoxi');
  assert.ok(stats.reputationStars >= 4.5);
});

test('Window-open telemetry during prep/sanding and resin reduces Preparo & Controle de Poeira score', () => {
  const c1 = CAMPAIGN_CONTRACTS_V2[0];
  const basePrep = makePrepState({
    isRoomMeasured: true,
    measuredAreaM2: c1.nominalAreaM2,
    isFloorClean: true,
    isFloorSanded: true,
    isPrimerApplied: true,
    isFloorLeveled: true,
    isStage2Complete: true,
    ratio2to1Accurate: true,
    completedBatchesCount: c1.expectedBatches,
    totalBatchesNeeded: c1.expectedBatches,
    totalRoomSpreadPct: 100,
    rollerBubblesPct: 100,
    heatGunFinishPct: 100,
    isWorkCompleted: true,
    isArchWindowOpen: false,
    windowOpenDuringPrepSec: 0,
    windowOpenDuringResinSec: 0,
  });

  const closedEval = evaluateCampaignContractDelivery(c1, basePrep, null, [], true);
  const prepOpenEval = evaluateCampaignContractDelivery(
    c1,
    { ...basePrep, isWindowOpenDuringPrepStage: true, windowOpenDuringPrepSec: 18 },
    null,
    [],
    true
  );
  const resinOpenEval = evaluateCampaignContractDelivery(
    c1,
    { ...basePrep, isWindowOpenDuringResinStage: true, windowOpenDuringResinSec: 14 },
    null,
    [],
    true
  );
  const resinOpenWithBlower = evaluateCampaignContractDelivery(
    c1,
    { ...basePrep, isWindowOpenDuringResinStage: true, windowOpenDuringResinSec: 14 },
    null,
    ['pro_blower_vent'],
    true
  );

  const closedScore = closedEval.criteria.find((c) => c.id === 'prep_dust')!.score;
  const prepOpenCrit = prepOpenEval.criteria.find((c) => c.id === 'prep_dust')!;
  const resinOpenCrit = resinOpenEval.criteria.find((c) => c.id === 'prep_dust')!;
  const blowerScore = resinOpenWithBlower.criteria.find((c) => c.id === 'prep_dust')!.score;

  assert.equal(closedScore, 100);
  assert.ok(prepOpenCrit.score < closedScore, 'Open window during prep/sanding should reduce dust score');
  assert.ok(resinOpenCrit.score < prepOpenCrit.score, 'Open window during resin should penalize more strongly');
  assert.ok(blowerScore > resinOpenCrit.score, 'Pro blower upgrade should mitigate window dust penalty');
  assert.match(prepOpenCrit.detail, /preparo\/lixamento/i);
  assert.match(resinOpenCrit.detail, /aplicação da resina/i);
});

test('Unstarted delivery scores 0% honestly on all criteria, fails approval, pays R$ 0, and does not unlock next contract', () => {
  const c1 = CAMPAIGN_CONTRACTS_V2[0];
  const emptyPrep = makePrepState({
    isRoomMeasured: false,
    isFloorClean: false,
    isFloorSanded: false,
    isPrimerApplied: false,
    isFloorLeveled: false,
    isStage2Complete: false,
    isFloorEpoxyPoured: false,
    totalRoomSpreadPct: 0,
    squeegeeSpreadPct: 0,
    rollerBubblesPct: 0,
    heatGunFinishPct: 0,
    substrateAdhesion: {
      substrate: 'ceramic',
      profileKey: 'ceramica',
      adhesionIndex: 35,
      riskLevel: 'critico',
      qualityLabel: 'Crítico',
      qualityMultiplier: 0.6,
      completedEssentials: 0,
      totalEssentials: 3,
      steps: [],
      warnings: ['Sem preparo'],
    },
  });

  const ev = evaluateCampaignContractDelivery(c1, emptyPrep, null, ['metallic_3d_kit'], true);
  assert.equal(ev.passed, false);
  assert.equal(ev.overallScore, 0);
  assert.equal(ev.stars, 0);
  assert.equal(ev.totalPayoutBRL, 0);
  assert.equal(ev.basePayoutBRL, 0);
  assert.equal(ev.excellenceBonusBRL, 0);
  assert.equal(ev.unlockedNextContractTitle, null);
  assert.ok(ev.failReason && ev.failReason.length > 10);
  for (const crit of ev.criteria) {
    assert.equal(crit.score, 0, `Unstarted criterion ${crit.id} must be 0%`);
  }

  const initial = createInitialCampaignCareerState();
  const afterFail = recordCampaignContractCompletion(initial, ev);
  assert.equal(afterFail.cashBRL, 0);
  assert.equal(afterFail.totalJobsDelivered, 0);
  assert.equal(isContractUnlocked(afterFail, 'c2_marble_suite'), false);
  assert.equal(afterFail.activeContractId, c1.id);
});

test('Minimum passing rule rejects 0% floor coating even with 70% prep/mix and approves when >= 3.0 stars with floor applied', () => {
  const c1 = CAMPAIGN_CONTRACTS_V2[0];
  const noFloorAppliedPrep = makePrepState({
    isRoomMeasured: true,
    measuredAreaM2: c1.nominalAreaM2,
    isFloorClean: true,
    isFloorSanded: true,
    isPrimerApplied: true,
    isFloorLeveled: true,
    isStage2Complete: true,
    ratio2to1Accurate: true,
    completedBatchesCount: c1.expectedBatches,
    totalBatchesNeeded: c1.expectedBatches,
    isFloorEpoxyPoured: false,
    totalRoomSpreadPct: 0,
    squeegeeSpreadPct: 0,
    rollerBubblesPct: 0,
    heatGunFinishPct: 0,
  });

  const rejectedNoResin = evaluateCampaignContractDelivery(c1, noFloorAppliedPrep, null, [], true);
  assert.equal(rejectedNoResin.criteria.find((c) => c.id === 'final_finish')!.score, 0);
  assert.equal(rejectedNoResin.passed, false);
  assert.equal(rejectedNoResin.totalPayoutBRL, 0);
  assert.equal(rejectedNoResin.unlockedNextContractTitle, null);

  const passingPrep = makePrepState({
    ...noFloorAppliedPrep,
    isFloorEpoxyPoured: true,
    totalRoomSpreadPct: 75,
    squeegeeSpreadPct: 75,
    rollerBubblesPct: 60,
    heatGunFinishPct: 50,
  });

  const approved = evaluateCampaignContractDelivery(c1, passingPrep, null, [], true);
  assert.equal(approved.passed, true);
  assert.ok(approved.stars >= 3.0);
  assert.equal(approved.basePayoutBRL, c1.basePayoutBRL);
  assert.ok(approved.unlockedNextContractTitle);

  const initial = createInitialCampaignCareerState();
  const afterPass = recordCampaignContractCompletion(initial, approved);
  assert.equal(afterPass.cashBRL, approved.totalPayoutBRL);
  assert.equal(isContractUnlocked(afterPass, 'c2_marble_suite'), true);
});

test('WhatsApp Business catalog metadata and client profile reactions cover all contracts and stages', () => {
  for (const upgrade of CAMPAIGN_UPGRADES_V2) {
    assert.ok(upgrade.catalogCode.startsWith('EPX-'));
    assert.ok(upgrade.worksiteUtilitySummary.length > 30);
    assert.ok(upgrade.worksiteChecklistTip.length > 15);
    assert.ok(upgrade.requirementLabel.length > 10);
  }

  for (const contract of CAMPAIGN_CONTRACTS_V2) {
    assert.ok(contract.clientRoleLabel.length > 5);
    assert.ok(contract.clientStatusText.length > 5);
  }

  const c1 = CAMPAIGN_CONTRACTS_V2[0];
  const c5 = CAMPAIGN_CONTRACTS_V2[4];

  const lockedReaction = getCampaignClientReaction({
    contract: c5,
    isUnlocked: false,
    isActiveJob: false,
  });
  assert.equal(lockedReaction.tone, 'locked');

  const missingUpgradeReaction = getCampaignClientReaction({
    contract: c5,
    isUnlocked: true,
    isActiveJob: false,
    hasRequiredUpgrade: false,
  });
  assert.equal(missingUpgradeReaction.tone, 'warning');

  const failedEval = evaluateCampaignContractDelivery(c1, makePrepState(), null, [], true);
  const failedReaction = getCampaignClientReaction({
    contract: c1,
    isUnlocked: true,
    isActiveJob: false,
    evaluation: failedEval,
  });
  assert.equal(failedReaction.tone, 'warning');
  assert.match(failedReaction.label, /reprovada/i);

  const excellentEval = evaluateCampaignContractDelivery(
    c1,
    makePrepState({
      isRoomMeasured: true,
      measuredAreaM2: c1.nominalAreaM2,
      isFloorClean: true,
      isFloorSanded: true,
      isPrimerApplied: true,
      isFloorLeveled: true,
      isStage2Complete: true,
      ratio2to1Accurate: true,
      usedDoublePotting: true,
      completedBatchesCount: c1.expectedBatches,
      totalBatchesNeeded: c1.expectedBatches,
      totalRoomSpreadPct: 100,
      squeegeeSpreadPct: 100,
      rollerBubblesPct: 100,
      heatGunFinishPct: 100,
      isWorkCompleted: true,
    }),
    null,
    [],
    true
  );
  const excellentReaction = getCampaignClientReaction({
    contract: c1,
    isUnlocked: true,
    isActiveJob: false,
    evaluation: excellentEval,
  });
  assert.equal(excellentReaction.tone, 'positive');
});
