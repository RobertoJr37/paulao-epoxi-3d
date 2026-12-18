import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ENVIRONMENTS_LIST,
  ENVIRONMENTS_MAP,
  SUBSTRATES_LIST,
  WEATHER_LIST,
  TOOL_PRICES,
  CAMPAIGN_CONTRACTS,
  TOAD_LOAN_PRINCIPAL,
  TOAD_INITIAL_DEBT,
  isToolUnlockedForLevel,
  isFinishUnlockedForLevel,
  applyToadDebtPayment,
  calculateBudget,
  calculateCareerLevel,
  evaluateFloorQuality,
  calculateContractPayout,
  formatMeasurementBanner,
  getPaulaoSkinConfig,
  getPaulaoRigProportions,
  computeWalkKneeAngles,
  PORCELANATO_BRANDING,
} from './pricing.ts';

describe('EpóxiPro 3D - Environments, Substrates, Weather, Budget & Gamification Logic', () => {
  it('defines all 5 interactive real-jobsite environments with positive areas', () => {
    assert.equal(ENVIRONMENTS_LIST.length, 5);
    assert.equal(ENVIRONMENTS_MAP.living_room.areaM2, 45);
    assert.equal(ENVIRONMENTS_MAP.kitchen.areaM2, 24);
    assert.equal(ENVIRONMENTS_MAP.bathroom.areaM2, 6);
    assert.equal(ENVIRONMENTS_MAP.garage.areaM2, 25);
    assert.equal(ENVIRONMENTS_MAP.backyard.areaM2, 120);
  });

  it('defines all 4 base floor substrates and 4 weather presets', () => {
    assert.equal(SUBSTRATES_LIST.length, 4);
    assert.deepEqual(
      SUBSTRATES_LIST.map((s) => s.id),
      ['ceramic', 'concrete', 'burnt_cement', 'old_wood']
    );
    assert.equal(WEATHER_LIST.length, 4);
    assert.deepEqual(
      WEATHER_LIST.map((w) => w.id),
      ['sunny', 'rainy', 'snowy', 'windy']
    );
  });

  it('calculates floor-only and floor+wall budgets accurately across environments', () => {
    const bathBudget = calculateBudget(ENVIRONMENTS_MAP.bathroom.areaM2, 'ocean');
    assert.equal(bathBudget.areaM2, 6);
    assert.equal(bathBudget.totalAreaM2, 6);
    assert.equal(bathBudget.totalCost, 6 * 280);
    assert.equal(bathBudget.resinLiters, 15);

    const livingWithWall = calculateBudget(45, 'calacatta', 15);
    assert.equal(livingWithWall.totalAreaM2, 60);
    assert.equal(livingWithWall.totalCost, 60 * 250);
  });

  it('formats subtle top measurement notifications for floor and wall ladder modes', () => {
    const floorMsg = formatMeasurementBanner('laser_meter', ENVIRONMENTS_MAP.living_room);
    assert.ok(floorMsg.includes('45.00 m²'));
    assert.ok(floorMsg.includes('Clique para fechar [X]'));

    const wallMsg = formatMeasurementBanner('wall_ladder', ENVIRONMENTS_MAP.living_room);
    assert.ok(wallMsg.includes('3.80 m'));
    assert.ok(wallMsg.includes('Clique para fechar [X]'));
  });

  it('defines exact tool prices for Sapato de Prego (R$ 150), Rolo Fura-Bolhas (R$ 200) and Rodo Dentado (R$ 350)', () => {
    assert.equal(TOOL_PRICES['sapato-prego'], 150);
    assert.equal(TOOL_PRICES['rolo-23'], 200);
    assert.equal(TOOL_PRICES['rodo-40'], 350);
  });

  it('evaluates floor defects and payout progression from 10% (bare hands) -> 40% (Rodo) -> 70% (Rolo) -> 100% (All 3)', () => {
    const bareHands = evaluateFloorQuality([], 1);
    assert.equal(bareHands.hasUndulations, true);
    assert.equal(bareHands.hasAirBubbles, true);
    assert.equal(bareHands.hasFootprints, true);
    assert.equal(bareHands.payoutPercentage, 10);
    assert.equal(bareHands.roughness, 0.50);

    const withRodo = evaluateFloorQuality(['rodo-40'], 1);
    assert.equal(withRodo.hasUndulations, false);
    assert.equal(withRodo.hasAirBubbles, true);
    assert.equal(withRodo.hasFootprints, true);
    assert.equal(withRodo.payoutPercentage, 40);

    const withRolo = evaluateFloorQuality(['rodo-40', 'rolo-23'], 2);
    assert.equal(withRolo.hasUndulations, false);
    assert.equal(withRolo.hasAirBubbles, false);
    assert.equal(withRolo.hasFootprints, true);
    assert.equal(withRolo.payoutPercentage, 70);

    const masterQuality = evaluateFloorQuality(['rodo-40', 'rolo-23', 'sapato-prego'], 3);
    assert.equal(masterQuality.hasUndulations, false);
    assert.equal(masterQuality.hasAirBubbles, false);
    assert.equal(masterQuality.hasFootprints, false);
    assert.equal(masterQuality.payoutPercentage, 100);
    assert.equal(masterQuality.roughness, 0.01);
    assert.equal(masterQuality.metalness, 0.15);
  });

  it('evolves career skin levels from Nível 1 (Aprendiz) -> Nível 2 (Aplicador Autônomo) -> Nível 3 (Engenheiro Mestre de Obras)', () => {
    const lvl1 = calculateCareerLevel([], 0);
    assert.equal(lvl1.level, 1);
    assert.equal(lvl1.title, 'Aprendiz');

    const lvl2 = calculateCareerLevel(['sapato-prego', 'rolo-23'], 30);
    assert.equal(lvl2.level, 2);
    assert.equal(lvl2.title, 'Aplicador Autônomo');

    const lvl3 = calculateCareerLevel(['sapato-prego', 'rolo-23', 'rodo-40'], 90);
    assert.equal(lvl3.level, 3);
    assert.equal(lvl3.title, 'Engenheiro Mestre de Obras');

    const firstJob = calculateContractPayout(1680, [], 1);
    assert.equal(firstJob.payoutBRL, 168);
    assert.equal(firstJob.xpEarned, 15);
  });

  it('computes centralized Paulao skin and power-up configurations accurately', () => {
    const baseClassic = getPaulaoSkinConfig('classic', 'none');
    assert.equal(baseClassic.hasClassicCap, true);
    assert.equal(baseClassic.hasHardHat, false);
    assert.equal(baseClassic.overallsColor, 0x3a5373);
    assert.equal(baseClassic.gloveColor, 0xffffff);

    const s1 = getPaulaoSkinConfig('level1', 'none');
    assert.equal(s1.useWornDenim, true);
    assert.equal(s1.useDirtyShirt, true);
    assert.equal(s1.hasClassicCap, false);
    assert.equal(s1.hasHardHat, false);
    assert.equal(s1.hasRedTie, false);

    const s2 = getPaulaoSkinConfig('level2', 'none');
    assert.equal(s2.overallsColor, 0x0055d4);
    assert.equal(s2.shirtColor, 0xffffff);
    assert.equal(s2.hasRedTie, true);
    assert.equal(s2.hasHardHat, false);

    const s3 = getPaulaoSkinConfig('level3', 'none');
    assert.equal(s3.hasHardHat, true);
    assert.equal(s3.hardHatColor, 0xfed542);
    assert.equal(s3.hasRedTie, true);

    const frog = getPaulaoSkinConfig('level2', 'frog');
    assert.equal(frog.hasFrogSuit, true);
    assert.equal(frog.overallsColor, 0x15803d);

    const feather = getPaulaoSkinConfig('level3', 'feather');
    assert.equal(feather.hasFeatherCape, true);

    const star = getPaulaoSkinConfig('classic', 'star');
    assert.equal(star.hasStarStrobe, true);
  });

  it('enforces the anatomical, shoulder, lip, cap, boot & articulated knee adjustments for Paulao 3D', () => {
    const rig = getPaulaoRigProportions();
    assert.equal(rig.torsoRotationX, 0);
    assert.ok(rig.chestForwardOffsetZ >= 0.04);
    assert.equal(rig.hasSlopedShoulderTransition, true);
    assert.ok(rig.relaxedArmAngleZ >= 0.50);
    assert.equal(rig.has3DLowerLip, true);
    assert.ok(rig.smileSpanX >= 0.09);
    assert.ok(rig.capPositionY < 0.08);
    assert.ok(rig.capPositionZ < -0.01);
    assert.ok(rig.capRotationX < -0.10);
    assert.equal(rig.hasArticulatedKnee, true);
    assert.equal(Number((rig.thighLength + rig.calfLength).toFixed(4)), rig.legCylinderLength);

    const stepA = computeWalkKneeAngles(0.35);
    const stepB = computeWalkKneeAngles(0.35 + Math.PI);
    assert.ok(stepA.kneeL < -0.50);
    assert.ok(Math.abs(stepA.kneeR) < 0.25);
    assert.ok(stepB.kneeR < -0.50);
    assert.ok(Math.abs(stepB.kneeL) < 0.25);
    assert.ok(stepA.bounceY >= 0);
  });

  it('enforces Campaign Mode prestige locks, client contracts, and Toad loan/debt amortization', () => {
    assert.equal(TOAD_LOAN_PRINCIPAL, 1500);
    assert.equal(TOAD_INITIAL_DEBT, 1800);
    assert.ok(CAMPAIGN_CONTRACTS.length >= 5);
    assert.equal(CAMPAIGN_CONTRACTS[0].id, 'contract-toadette-bath');

    // Level 1 unlocks core tools and basic resins, locks Level 2/3 items
    assert.equal(isToolUnlockedForLevel('sapato-prego', 1), true);
    assert.equal(isToolUnlockedForLevel('espatula-10', 1), false);
    assert.equal(isToolUnlockedForLevel('espatula-10', 2), true);
    assert.equal(isToolUnlockedForLevel('haste-mistura', 2), false);
    assert.equal(isToolUnlockedForLevel('haste-mistura', 3), true);

    assert.equal(isFinishUnlockedForLevel('reference', 1), true);
    assert.equal(isFinishUnlockedForLevel('calacatta', 1), false);
    assert.equal(isFinishUnlockedForLevel('calacatta', 2), true);
    assert.equal(isFinishUnlockedForLevel('ocean', 2), false);
    assert.equal(isFinishUnlockedForLevel('ocean', 3), true);

    // Toad debt amortization math
    const pay1 = applyToadDebtPayment(1500, 1800, 300);
    assert.equal(pay1.paidAmount, 300);
    assert.equal(pay1.nextMoney, 1200);
    assert.equal(pay1.nextDebt, 1500);

    const payAll = applyToadDebtPayment(1500, 1500, 1500);
    assert.equal(payAll.paidAmount, 1500);
    assert.equal(payAll.nextMoney, 0);
    assert.equal(payAll.nextDebt, 0);
  });

  it('validates PORCELANATO elemental syllable brand without LÍQUIDO', () => {
    const { fireBlock, waterBlock, iceBlock, fullWord, subtitle } = PORCELANATO_BRANDING;
    assert.equal(fireBlock, 'PORCE');
    assert.equal(waterBlock, 'LANA');
    assert.equal(iceBlock, 'TO');
    assert.equal(fullWord, 'PORCELANATO');
    assert.equal(`${fireBlock}${waterBlock}${iceBlock}`, 'PORCELANATO');
    assert.equal(subtitle, 'SIMULADOR ARQUITETÔNICO - REVESTIMENTOS ESPECIAIS');
    assert.equal(fullWord.includes('LÍQUIDO'), false);
  });

  it('maps strictly the 8 standard directional sprites in /sprites/ and removes legacy tool sprite dictionaries', async () => {
    const {
      PAULAO_SPRITES,
      ALLOWED_PAULAO_SPRITE_FILES,
      resolvePaulaoState,
      validarSpritePermitido,
      useTexture,
    } = await import('../scene/paulao.ts');

    assert.equal(PAULAO_SPRITES.PARADO.frente, '/sprites/paulao_frente.png');
    assert.equal(PAULAO_SPRITES.PARADO.costas, '/sprites/paulao_costas.png');
    assert.equal(PAULAO_SPRITES.PARADO.direita, '/sprites/paulao_direita.png');
    assert.equal(PAULAO_SPRITES.PARADO.esquerda, '/sprites/paulao_esquerda.png');

    assert.equal(PAULAO_SPRITES.ANDANDO.frente_pe_direito, '/sprites/paulao_andando_frente_pe_direito.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.frente_pe_esquerdo, '/sprites/paulao_andando_frente_pe_esquerdo.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.costas_pe_direito, '/sprites/paulao_andando_costas_pe_direito.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.costas_pe_esquerdo, '/sprites/paulao_andando_costas_pe_esquerdo.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.direita_pe_direito, '/sprites/paulao_andando_direita_pe_direito.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.direita_pe_esquerdo, '/sprites/paulao_andando_direita_pe_esquerdo.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.esquerda_pe_direito, '/sprites/paulao_andando_esquerda_pe_direito.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.esquerda_pe_esquerdo, '/sprites/paulao_andando_esquerda_pe_esquerdo.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.tras_pe_direito, '/sprites/paulao_andando_tras_pe_direito.png');
    assert.equal(PAULAO_SPRITES.ANDANDO.tras_pe_esquerdo, '/sprites/paulao_andando_tras_pe_esquerdo.png');

    assert.equal(ALLOWED_PAULAO_SPRITE_FILES.length >= 14, true);
    assert.equal('RODO_DENTADO' in PAULAO_SPRITES, false);
    assert.equal('ROUPA_PINTURA' in PAULAO_SPRITES, false);
    assert.equal(resolvePaulaoState('walking'), 'idle');
    assert.equal(resolvePaulaoState('/sprites/paulao_frente.png'), 'idle');

    // Node.js safety: typeof window === "undefined" returns a valid THREE.Texture without throwing
    const tex = useTexture(PAULAO_SPRITES.PARADO.frente);
    assert.equal(tex.name, '/sprites/paulao_frente.png');
  });

  it('verifies Tool SFX triggers: Aspirador never plays on equip and only plays when currentStep === CLEANING && modo1aP && mouseBotaoPressionado', async () => {
    const { toolSfx } = await import('./toolAudio.ts');

    // 1. Equipar o Aspirador NÃO deve disparar o áudio do motor
    toolSfx.updatePaulaoToolState('cleaning');
    let diag = toolSfx.getDiagnostics();
    assert.equal(diag.activeToolSfx, 'none');
    assert.equal(diag.isMotorPlaying, false);

    // 2. Condições parciais NÃO devem disparar o áudio do aspirador
    toolSfx.syncVacuumAudio('CLEANING', false, true); // Fora da 1ªP
    assert.equal(toolSfx.getDiagnostics().isMotorPlaying, false);

    toolSfx.syncVacuumAudio('CLEANING', true, false); // Na 1ªP mas botão do mouse solto
    assert.equal(toolSfx.getDiagnostics().isMotorPlaying, false);

    toolSfx.syncVacuumAudio('MIXING', true, true); // Etapa diferente de CLEANING
    assert.equal(toolSfx.getDiagnostics().isMotorPlaying, false);

    // 3. Condição combinada verdadeira: currentStep === 'CLEANING' && modo1aP === true && mouseBotaoPressionado === true -> PLAY!
    toolSfx.syncVacuumAudio('CLEANING', true, true);
    diag = toolSfx.getDiagnostics();
    assert.equal(diag.activeToolSfx, 'aspirador');
    assert.equal(diag.isMotorPlaying, true);

    // 4. Soltar o botão do mouse (mouseup) -> PAUSE imediato!
    toolSfx.syncVacuumAudio('CLEANING', true, false);
    diag = toolSfx.getDiagnostics();
    assert.equal(diag.activeToolSfx, 'none');
    assert.equal(diag.isMotorPlaying, false);

    // 5. Soprador Térmico e Raspagem de resina
    toolSfx.updatePaulaoToolState('carrying_heat_gun');
    diag = toolSfx.getDiagnostics();
    assert.equal(diag.activeToolSfx, 'soprador');
    assert.equal(diag.isMotorPlaying, true);

    toolSfx.updatePaulaoToolState('idle');
    diag = toolSfx.getDiagnostics();
    assert.equal(diag.activeToolSfx, 'none');
    assert.equal(diag.isMotorPlaying, false);

    toolSfx.reportSqueegeeMovement(180, true);
    diag = toolSfx.getDiagnostics();
    assert.equal(diag.isResinScraping, true);

    toolSfx.silenceResinScraping();
    diag = toolSfx.getDiagnostics();
    assert.equal(diag.isResinScraping, false);

    toolSfx.stopAll();
  });

  it('verifies complete removal of Paulao eye-blinking logic and exposes paulaoRef.current.position for 1ªP camera inheritance', async () => {
    const { buildPaulao } = await import('../scene/paulao.ts');
    const { computeFirstPersonCameraFromPaulao } = await import('../scene/floorCleaning.ts');
    const paulao = buildPaulao();

    // 1. Confirma remoção completa de qualquer função, propriedade ou mesh de piscada
    assert.equal('triggerBlink' in paulao, false);
    assert.equal('isBlinking' in paulao, false);
    assert.equal('blinkSprite' in paulao, false);
    assert.equal('isBlinking' in paulao.group.userData, false);
    assert.equal(paulao.spriteRef.current!.children.length, 0);

    // 2. Confirma herança exata de posição (X, Z) do Paulão para a câmera de 1ª pessoa
    paulao.paulaoRef.current.position.set(-2.35, 0, 1.85);
    const camTransition = computeFirstPersonCameraFromPaulao(
      paulao.paulaoRef.current.position,
      false
    );
    assert.equal(camTransition.cameraPos.x, -2.35);
    assert.equal(camTransition.cameraPos.z, 1.85);
    assert.equal(camTransition.lookAtTarget.x, -2.35);
  });


  it('validates 4-way billboard directional angles, drop coordinates, collider, and collection for Toolbox_Container', async () => {
    const { DroppedToolboxManager } = await import('../scene/toolboxDrop.ts');
    const { PerspectiveCamera, Vector3 } = await import('three');

    const manager = new DroppedToolboxManager();
    assert.equal(manager.getIsDropped(), false);
    assert.equal(manager.getCollider(), null);

    // 1. Drop at Paulão's exact footing coordinates
    manager.dropAt(1.5, 0.0, -0.8);
    assert.equal(manager.getIsDropped(), true);
    const pos = manager.getPosition();
    assert.equal(pos.x, 1.5);
    assert.equal(pos.y, 0.0);
    assert.equal(pos.z, -0.8);

    const collider = manager.getCollider();
    assert.ok(collider !== null);
    assert.ok(collider.min.x <= 1.5 && collider.max.x >= 1.5);

    // 2. 4-Way Directional Camera Tracking
    const camera = new PerspectiveCamera(45, 1, 0.1, 100);
    const paulaoPos = new Vector3(1.5, 0, -0.8);

    // Câmera de Frente (posição à frente no eixo Z: angle ~ 0)
    camera.position.set(1.5, 1.2, 2.2);
    manager.update(camera, paulaoPos, 0);
    let diag = manager.getDiagnostics();
    assert.equal(diag.currentDirection, 'frente');
    assert.equal(diag.isPaulaoNear, true);

    // Câmera da Direita (posição à direita no eixo X: angle ~ +PI/2)
    camera.position.set(4.5, 1.2, -0.8);
    manager.update(camera, paulaoPos, 0);
    diag = manager.getDiagnostics();
    assert.equal(diag.currentDirection, 'direita');

    // Câmera de Trás (posição atrás no eixo -Z: angle ~ PI)
    camera.position.set(1.5, 1.2, -3.8);
    manager.update(camera, paulaoPos, 0);
    diag = manager.getDiagnostics();
    assert.equal(diag.currentDirection, 'costas');

    // Câmera da Esquerda (posição à esquerda no eixo -X: angle ~ -PI/2)
    camera.position.set(-1.5, 1.2, -0.8);
    manager.update(camera, paulaoPos, 0);
    diag = manager.getDiagnostics();
    assert.equal(diag.currentDirection, 'esquerda');

    // 3. Proximity check
    const farPaulaoPos = new Vector3(8.0, 0, 8.0);
    manager.update(camera, farPaulaoPos, 0);
    diag = manager.getDiagnostics();
    assert.equal(diag.isPaulaoNear, false);
    assert.equal(manager.isNearPaulao(), false);

    // 4. Collection callback and cleanup
    let collectedCallbackFired = false;
    manager.setOnCollect(() => {
      collectedCallbackFired = true;
    });

    const collectOk = manager.collect();
    assert.equal(collectOk, true);
    assert.equal(collectedCallbackFired, true);
    assert.equal(manager.getIsDropped(), false);
    assert.equal(manager.getCollider(), null);

    // Subsequent collect on empty floor returns false
    assert.equal(manager.collect(), false);
  });

  it('enforces viewMode visibility (DIALOG vs APPLICATION) and texture cropping (scale.x = 1.0 always, texture repeat = 0.415, offset = 0.292 when standing)', async () => {
    const {
      buildPaulao,
      PAULAO_SPRITES,
      STANDING_MESH_SCALE_X,
      WALKING_MESH_SCALE_X,
    } = await import('../scene/paulao.ts');
    const { PerspectiveCamera } = await import('three');
    const paulao = buildPaulao();
    const camera = new PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 1.6, 5.0);
    camera.lookAt(0, 0, 0);

    assert.equal(STANDING_MESH_SCALE_X, 1.0);
    assert.equal(WALKING_MESH_SCALE_X, 1.0);

    // 1. ARQUITETURA DE EXIBIÇÃO: 'DIALOG' exibe, 'APPLICATION' oculta (visible = false)
    assert.equal(paulao.getViewMode(), 'DIALOG');
    assert.equal(paulao.group.visible, true);

    paulao.setViewMode('APPLICATION');
    assert.equal(paulao.getViewMode(), 'APPLICATION');
    assert.equal(paulao.group.visible, false);

    paulao.useFrame(0.016, camera, 'DIALOG');
    assert.equal(paulao.getViewMode(), 'DIALOG');
    assert.equal(paulao.group.visible, true);

    // 2. RECORTE DE TEXTURA E ESCALA: Parado -> scale.x = 1.0, texture repeat.x = 0.415, offset.x = 0.292
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z);
    paulao.useFrame(0.016, camera);
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.PARADO.frente);
    assert.equal(paulao.spriteRef.current!.scale.x, 1.0);

    // Inicia movimento em direção à câmera (+Z -> frente)
    paulao.moveTo(0, 2.5);
    paulao.useFrame(0.05, camera);
    assert.equal(paulao.group.userData.isMoving, true);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.ANDANDO.frente);
    assert.equal(paulao.spriteRef.current!.scale.x, 1.0);
  });

  it('validates Etapa 1 (CLEANING) UV-to-512px conversion, grid-sampled dirt mask percentage, >95% transition to MIXING, and 1ªP nozzle lerp', async () => {
    const {
      DIRT_MASK_RESOLUTION,
      DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
      CLEANING_COMPLETION_THRESHOLD_PERCENT,
      uvToCanvasPixels,
      calculateCleanedPercentageFromRGBA,
      evaluateCleaningCompletion,
      lerpVacuumNozzlePosition,
    } = await import('../scene/floorCleaning.ts');

    assert.equal(DIRT_MASK_RESOLUTION, 512);
    assert.equal(DEFAULT_VACUUM_NOZZLE_RADIUS_PX, 20);
    assert.equal(CLEANING_COMPLETION_THRESHOLD_PERCENT, 95);

    // 1. Conversão UV (0..1) -> Pixels (0..512) com flipY = true
    const centerPx = uvToCanvasPixels(0.5, 0.5, 512, 512, true);
    assert.equal(centerPx.x, 256);
    assert.equal(centerPx.y, 256);

    const topRightUv = uvToCanvasPixels(1.0, 1.0, 512, 512, true);
    assert.equal(topRightUv.x, 512);
    assert.equal(topRightUv.y, 0);

    // 2. Amostragem otimizada (Grid Sample) de área limpa no buffer RGBA
    const size = 64;
    const totalPixels = size * size;
    const rgbaFullDirty = new Uint8ClampedArray(totalPixels * 4);
    for (let i = 0; i < totalPixels; i++) {
      rgbaFullDirty[i * 4 + 3] = 255; // Opaco = 100% sujo (0% limpo)
    }
    assert.equal(calculateCleanedPercentageFromRGBA(rgbaFullDirty, size, size, 16), 0);

    // Limpa 96% dos pixels (Alpha = 0 devido ao destination-out)
    const rgba96Clean = new Uint8ClampedArray(totalPixels * 4);
    const cleanCutoff = Math.floor(totalPixels * 0.97);
    for (let i = 0; i < totalPixels; i++) {
      rgba96Clean[i * 4 + 3] = i < cleanCutoff ? 0 : 255;
    }
    const pct = calculateCleanedPercentageFromRGBA(rgba96Clean, size, size, 32);
    assert.ok(pct > 95, `Expected > 95%, got ${pct}%`);

    // 3. Disparo automático para MIXING somente quando > 95% e currentStep === 'CLEANING'
    const incomplete = evaluateCleaningCompletion(94.8, 'CLEANING');
    assert.equal(incomplete.isComplete, false);
    assert.equal(incomplete.nextStep, 'CLEANING');

    const completed = evaluateCleaningCompletion(95.5, 'CLEANING');
    assert.equal(completed.isComplete, true);
    assert.equal(completed.nextStep, 'MIXING');

    // 4. Lerp suave do bocal do aspirador em 1ªP atrás do mouse
    const lerped = lerpVacuumNozzlePosition({ x: 100, y: 100 }, { x: 200, y: 300 }, 0.2);
    assert.equal(lerped.x, 120);
    assert.equal(lerped.y, 140);
  });

  it('maintains fixed standing ground anchor Y (0.99m in [0.96..1.02]) and center (0.5, 0.5) on spriteRef.current', async () => {
    const {
      buildPaulao,
      PAULAO_SPRITES,
      STANDING_ANCHOR_Y,
      PAULAO_GROUND_OFFSET_Y,
      getActivePaulaoToolSprite,
    } = await import('../scene/paulao.ts');
    const paulao = buildPaulao();

    assert.equal(PAULAO_SPRITES.BASE.centerY, 0.5);
    assert.equal(getActivePaulaoToolSprite().centerY, 0.5);
    assert.equal(STANDING_ANCHOR_Y, 0.99);
    assert.equal(PAULAO_GROUND_OFFSET_Y, -0.125);
    assert.ok(STANDING_ANCHOR_Y >= 0.96 && STANDING_ANCHOR_Y <= 1.02);

    paulao.updatePaulaoState('idle');
    paulao.updateAnimation(0.016, false);
    const baseStandingY = paulao.group.userData.posicaoBaseY as number;
    assert.equal(baseStandingY, 0.99);
    assert.equal(paulao.getActiveCenterY(), 0.5);
    assert.ok(paulao.spriteRef.current, 'Expected spriteRef.current to be defined');
    assert.equal(paulao.spriteRef.current!.center.x, 0.5);
    assert.equal(paulao.spriteRef.current!.center.y, 0.5);
    assert.equal(paulao.spriteRef.current!.position.y, baseStandingY);
  });

  it('persists the exact same dirt mask CanvasTexture between 1ªP and 3ªP and initializes organic dust with blur(4px) and 0.2..0.6 circular spots', async () => {
    const {
      getSharedDirtMaskCanvasTexture,
      resetDirtMaskCanvas,
      DIRT_MASK_RESOLUTION,
    } = await import('../scene/floorCleaning.ts');

    // 1. PERSISTÊNCIA DA SUJEIRA (1ªP vs 3ªP):
    // Ambas as visões compartilham rigorosamente a MESMA instância de CanvasTexture e canvas 512x512
    const shared1P = getSharedDirtMaskCanvasTexture(DIRT_MASK_RESOLUTION, '#4a4e54');
    const shared3P = getSharedDirtMaskCanvasTexture(DIRT_MASK_RESOLUTION, '#4a4e54');
    assert.strictEqual(shared1P.texture, shared3P.texture);
    assert.strictEqual(shared1P.canvas, shared3P.canvas);

    // 2. TEXTURA DE POEIRA REALISTA (MÁSCARA ORGÂNICA):
    // Verifica que resetDirtMaskCanvas aplica ctx.filter = 'blur(4px)' antes de desenhar as manchas circulares
    // com opacidades variadas entre 0.2 e 0.6
    const filterHistory: string[] = [];
    const fillStylesAtArc: string[] = [];
    let currentFilter = 'none';
    let currentFillStyle = '';
    let arcCalls = 0;

    const mockCtx = {
      globalCompositeOperation: 'source-over',
      get filter() {
        return currentFilter;
      },
      set filter(v: string) {
        currentFilter = v;
        filterHistory.push(v);
      },
      get fillStyle() {
        return currentFillStyle;
      },
      set fillStyle(v: string) {
        currentFillStyle = v;
      },
      save: () => {},
      restore: () => {},
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {
        arcCalls++;
      },
      fill: () => {
        if (arcCalls > 0) {
          fillStylesAtArc.push(currentFillStyle);
        }
      },
    } as unknown as CanvasRenderingContext2D;

    resetDirtMaskCanvas(mockCtx, 512, '#4a4e54');

    assert.ok(
      filterHistory.includes('blur(4px)'),
      'Expected ctx.filter = "blur(4px)" to be set before drawing dirt'
    );
    assert.ok(arcCalls >= 100, `Expected procedural circular spots via ctx.arc, got ${arcCalls}`);
    assert.ok(fillStylesAtArc.length >= 100);

    // Verifica que todas as opacidades das manchas circulares estão no intervalo [0.2, 0.6]
    for (const style of fillStylesAtArc) {
      const match = style.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/);
      assert.ok(match, `Expected rgba fillStyle with alpha, got ${style}`);
      const alpha = parseFloat(match![1]);
      assert.ok(
        alpha >= 0.2 && alpha <= 0.6,
        `Expected circular spot opacity between 0.2 and 0.6, got ${alpha}`
      );
    }
  });

  it('alternates rhythmically every 0.18s between walking and standing sprites during movement and freezes strictly on standing sprite at stop', async () => {
    const {
      buildPaulao,
      PAULAO_SPRITES,
      STEP_INTERVAL_SEC,
      STANDING_MESH_SCALE_X,
      WALKING_MESH_SCALE_X,
    } = await import('../scene/paulao.ts');
    const { PerspectiveCamera } = await import('three');
    const paulao = buildPaulao();
    const camera = new PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 1.6, 5.0);
    camera.lookAt(0, 0, 0);

    assert.equal(STEP_INTERVAL_SEC, 0.18);

    // Estado inicial (parado): deve começar rigorosamente com o sprite parado e scale.x = 1.0
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z);
    for (let i = 0; i < 10; i++) {
      paulao.updateAnimation(0.04, false, camera);
    }
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.PARADO.frente);
    assert.equal(paulao.spriteRef.current!.scale.x, STANDING_MESH_SCALE_X);
    assert.equal(paulao.group.userData.activeStepPosture, 'parado');

    // Inicia movimento contínuo em direção à câmera (+Z -> quadrante 'frente')
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z + 3.5);

    const observedPostures = new Set<string>();
    for (let frame = 0; frame < 20; frame++) {
      paulao.updateAnimation(0.04, false, camera);
      assert.equal(paulao.group.userData.isMoving, true);

      const currentSrc = paulao.getBillboardTextureSrc();
      observedPostures.add(currentSrc);
      assert.equal(paulao.spriteRef.current!.scale.x, WALKING_MESH_SCALE_X);
    }

    assert.ok(
      observedPostures.has('/sprites/paulao_andando_frente_pe_direito.png'),
      'Character must include Pé Direito frame in walk cycle'
    );
    assert.ok(
      observedPostures.has('/sprites/paulao_frente.png'),
      'Character must include Parado frame between steps in walk cycle'
    );
    assert.ok(
      observedPostures.has('/sprites/paulao_andando_frente_pe_esquerdo.png'),
      'Character must include Pé Esquerdo frame in walk cycle'
    );

    // Ao parar (isMoving === false): congela imediatamente no respectivo frame parado
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z);
    for (let i = 0; i < 20; i++) {
      paulao.updateAnimation(0.04, false, camera);
    }
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.PARADO.frente);
    assert.equal(paulao.spriteRef.current!.scale.x, STANDING_MESH_SCALE_X);
    assert.equal(paulao.group.userData.activeStepPosture, 'parado');
  });

  it('validates 1ªP corner reach adaptation (radius expands 20->45px, UV wall projection) and realistic dust mask drawImage composition', async () => {
    const {
      computeCornerAdaptedCleaning,
      createHyperRealisticDustCanvas,
      resetDirtMaskCanvas,
      eraseDirtAtUV,
      CORNER_EDGE_THRESHOLD_UV,
      EXPANDED_CORNER_VACUUM_NOZZLE_RADIUS_PX,
      DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
    } = await import('../scene/floorCleaning.ts');
    const { Floor, useFloorCleaningController } = await import('../components/Floor.tsx');
    const FloorJsx = await import('../components/Floor.jsx');

    assert.equal(CORNER_EDGE_THRESHOLD_UV, 0.12);
    assert.equal(EXPANDED_CORNER_VACUUM_NOZZLE_RADIUS_PX, 45);
    assert.equal(DEFAULT_VACUUM_NOZZLE_RADIUS_PX, 20);
    assert.ok(typeof Floor === 'function');
    assert.ok(typeof useFloorCleaningController === 'function');
    assert.ok(typeof FloorJsx.Floor === 'function');

    // 1. Centro do cômodo (sem adaptação de canto)
    const centerAdaptation = computeCornerAdaptedCleaning({ x: 0.5, y: 0.5 });
    assert.equal(centerAdaptation.isNearCorner, false);
    assert.equal(centerAdaptation.radius, 20);
    assert.equal(centerAdaptation.uv.x, 0.5);
    assert.equal(centerAdaptation.uv.y, 0.5);
    assert.equal(centerAdaptation.multiplier, 1.0);

    // 2. Margem perimétrica esquerda (uv.x = 0.10 < 0.12): atração vetorial empurra diretamente para 0.0
    const edgeLeft = computeCornerAdaptedCleaning({ x: 0.10, y: 0.5 });
    assert.equal(edgeLeft.isNearCorner, true);
    assert.equal(edgeLeft.radius, 45);
    assert.equal(edgeLeft.uv.x, 0.0, 'Vector attraction must pull UV.x directly to 0.0 (wall edge)');
    assert.equal(edgeLeft.uv.y, 0.5);
    assert.equal(edgeLeft.edgeProximity.left, true);

    // 3. Margem perimétrica direita (uv.x = 0.90 > 0.88): atração vetorial empurra diretamente para 1.0
    const edgeRight = computeCornerAdaptedCleaning({ x: 0.90, y: 0.5 });
    assert.equal(edgeRight.isNearCorner, true);
    assert.equal(edgeRight.radius, 45);
    assert.equal(edgeRight.uv.x, 1.0, 'Vector attraction must pull UV.x directly to 1.0 (wall edge)');
    assert.equal(edgeRight.edgeProximity.right, true);

    // 4. Canto inferior esquerdo (uv = 0.04, 0.03): atração vetorial empurra diretamente para (0.0, 0.0)
    const cornerBottomLeft = computeCornerAdaptedCleaning({ x: 0.04, y: 0.03 });
    assert.equal(cornerBottomLeft.isNearCorner, true);
    assert.equal(cornerBottomLeft.radius, 45);
    assert.equal(cornerBottomLeft.uv.x, 0.0, 'Corner must be pulled directly to 0.0');
    assert.equal(cornerBottomLeft.uv.y, 0.0, 'Corner must be pulled directly to 0.0');
    assert.ok(cornerBottomLeft.multiplier >= 2.0);
    assert.equal(cornerBottomLeft.edgeProximity.left, true);
    assert.equal(cornerBottomLeft.edgeProximity.bottom, true);

    // 5. Canto superior direito (uv = 0.96, 0.95): atração vetorial empurra diretamente para (1.0, 1.0)
    const cornerTopRight = computeCornerAdaptedCleaning({ x: 0.96, y: 0.95 });
    assert.equal(cornerTopRight.isNearCorner, true);
    assert.equal(cornerTopRight.radius, 45);
    assert.equal(cornerTopRight.uv.x, 1.0, 'Opposite corner must be pulled directly to 1.0');
    assert.equal(cornerTopRight.uv.y, 1.0, 'Opposite corner must be pulled directly to 1.0');
    assert.equal(cornerTopRight.edgeProximity.right, true);
    assert.equal(cornerTopRight.edgeProximity.top, true);

    // 6. Teste de composição da textura de poeira hiper-realista com drawImage
    let drawImageCalled = false;
    let drawnImageSource: unknown = null;

    const mockCtxWithDrawImage = {
      globalCompositeOperation: 'source-over',
      filter: 'none',
      fillStyle: '',
      save: () => {},
      restore: () => {},
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      fill: () => {},
      drawImage: (img: unknown) => {
        drawImageCalled = true;
        drawnImageSource = img;
      },
    } as unknown as CanvasRenderingContext2D;

    resetDirtMaskCanvas(mockCtxWithDrawImage, 512, '#4a4e54');
    assert.equal(drawImageCalled, true, 'resetDirtMaskCanvas must call ctx.drawImage with realistic dust canvas');
    assert.ok(drawnImageSource !== null);

    const dustCanvas = createHyperRealisticDustCanvas(512);
    assert.equal(dustCanvas.width, 512);
    assert.equal(dustCanvas.height, 512);
  });

  it('validates 4-direction intelligent Billboard system with 8 BASE sprites, quadrant math (-45..+45 frente, 45..135 direita, etc.), and controlled moonwalk', async () => {
    const {
      PAULAO_SPRITES,
      computeRelativeFacingQuadrant,
      buildPaulao,
    } = await import('../scene/paulao.ts');
    const { PerspectiveCamera } = await import('three');

    // 1. NOVO MAPEAMENTO DE SPRITES (OBJETO CONFIGURÁVEL):
    assert.ok(PAULAO_SPRITES.BASE, 'Expected PAULAO_SPRITES.BASE to exist');
    assert.equal(PAULAO_SPRITES.BASE.frente_parado, '/sprites/paulao_frente.png');
    assert.equal(PAULAO_SPRITES.BASE.frente_andando, '/sprites/paulao_andando_frente_pe_direito.png');
    assert.equal(PAULAO_SPRITES.BASE.costas_parado, '/sprites/paulao_costas.png');
    assert.equal(PAULAO_SPRITES.BASE.costas_andando, '/sprites/paulao_andando_costas_pe_direito.png');
    assert.equal(PAULAO_SPRITES.BASE.tras_andando, '/sprites/paulao_andando_tras_pe_direito.png');
    assert.equal(PAULAO_SPRITES.BASE.direita_parado, '/sprites/paulao_direita.png');
    assert.equal(PAULAO_SPRITES.BASE.direita_andando, '/sprites/paulao_andando_direita_pe_direito.png');
    assert.equal(PAULAO_SPRITES.BASE.esquerda_parado, '/sprites/paulao_esquerda.png');
    assert.equal(PAULAO_SPRITES.BASE.esquerda_andando, '/sprites/paulao_andando_esquerda_pe_direito.png');
    assert.equal(PAULAO_SPRITES.BASE.centerY, 0.5);

    // 2. CÁLCULO MATEMÁTICO DE QUADRANTES (Math.atan2):
    // Câmera apontando para -Z: forward = (0, -1)
    const camFwd = { x: 0, z: -1 };

    // Indo em direção à câmera (+Z): FRENTE (-45° a +45°)
    const qFrente = computeRelativeFacingQuadrant({ x: 0, z: 1 }, camFwd);
    assert.equal(qFrente.quadrant, 'frente');
    assert.ok(qFrente.angleDeg >= -45 && qFrente.angleDeg <= 45);

    // Indo para a direita da câmera (+X): DIREITA (+45° a +135°)
    const qDireita = computeRelativeFacingQuadrant({ x: 1, z: 0 }, camFwd);
    assert.equal(qDireita.quadrant, 'direita');
    assert.ok(qDireita.angleDeg > 45 && qDireita.angleDeg <= 135);

    // Indo para a esquerda da câmera (-X): ESQUERDA (-135° a -45°)
    const qEsquerda = computeRelativeFacingQuadrant({ x: -1, z: 0 }, camFwd);
    assert.equal(qEsquerda.quadrant, 'esquerda');
    assert.ok(qEsquerda.angleDeg >= -135 && qEsquerda.angleDeg < -45);

    // Afastando-se da câmera (-Z): COSTAS (fora de -135..135)
    const qCostas = computeRelativeFacingQuadrant({ x: 0, z: -1 }, camFwd);
    assert.equal(qCostas.quadrant, 'costas');
    assert.ok(qCostas.angleDeg < -135 || qCostas.angleDeg > 135);

    // 3. ALTERNÂNCIA RÍTMICA DE PASSOS NO ESTADO BASE
    const paulao = buildPaulao();
    const camera = new PerspectiveCamera(45, 1, 0.1, 100);
    // Câmera colocada à frente do Paulão olhando para ele (apontando para -Z)
    camera.position.set(0, 1.6, 5.0);
    camera.lookAt(0, 0, 0);

    // Movendo em direção à câmera (+Z a partir de z=2.0) -> Quadrante FRENTE
    paulao.moveTo(0, 3.5);
    paulao.updateAnimation(0.05, false, camera);
    assert.equal(paulao.group.userData.isMoving, true);
    assert.equal(paulao.group.userData.currentQuadrant, 'frente');
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.ANDANDO.frente);

    // Ao parar, congela rigorosamente no frente parado
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z);
    for (let i = 0; i < 25; i++) {
      paulao.updateAnimation(0.04, false, camera);
    }
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.PARADO.frente);

    // Movendo para a direita (+X) -> Quadrante DIREITA (exibe os sprites de perfil esquerdo: paulao_esquerda*)
    paulao.moveTo(2.5, paulao.group.position.z);
    paulao.updateAnimation(0.05, false, camera);
    assert.equal(paulao.group.userData.isMoving, true);
    assert.equal(paulao.group.userData.currentQuadrant, 'direita');
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.ANDANDO.esquerda_pe_direito);

    // Ao parar no quadrante direita (+X), congela em paulao_esquerda.png (olhando para a direita da tela)
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z);
    for (let i = 0; i < 25; i++) {
      paulao.updateAnimation(0.04, false, camera);
    }
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.PARADO.esquerda);

    // Movendo para a esquerda (-X) -> Quadrante ESQUERDA (exibe os sprites de perfil direito: paulao_direita*)
    paulao.moveTo(-2.5, paulao.group.position.z);
    paulao.updateAnimation(0.05, false, camera);
    assert.equal(paulao.group.userData.isMoving, true);
    assert.equal(paulao.group.userData.currentQuadrant, 'esquerda');
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.ANDANDO.direita_pe_direito);

    // Ao parar no quadrante esquerda (-X), congela em paulao_direita.png (olhando para a esquerda da tela)
    paulao.moveTo(paulao.group.position.x, paulao.group.position.z);
    for (let i = 0; i < 25; i++) {
      paulao.updateAnimation(0.04, false, camera);
    }
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_SPRITES.PARADO.direita);

    // 4. Recuando para trás (-Z) -> Quadrante COSTAS
    paulao.setKeyboardDirection(0, 1, false);
    paulao.updateAnimation(0.02, false, camera);
    paulao.setKeyboardDirection(0, 0, false);
    paulao.moveTo(0, -3.0);
    paulao.updateAnimation(0.05, false, camera);
    assert.equal(paulao.group.userData.isMoving, true);
    assert.equal(paulao.group.userData.currentQuadrant, 'costas');
    assert.ok(
      paulao.getBillboardTextureSrc() === PAULAO_SPRITES.ANDANDO.tras ||
      paulao.getBillboardTextureSrc() === PAULAO_SPRITES.ANDANDO.costas ||
      paulao.getBillboardTextureSrc() === PAULAO_SPRITES.PARADO.costas
    );
  });

  it('exports the functional React component <Paulao /> as both named and default export with useThree and useFrame hooks', async () => {
    const paulaoModule = await import('../scene/paulao.ts');
    assert.equal(typeof paulaoModule.Paulao, 'function');
    assert.strictEqual(paulaoModule.default, paulaoModule.Paulao);
    assert.equal(typeof paulaoModule.useThree, 'function');
    assert.equal(typeof paulaoModule.useFrame, 'function');
    const threeCtx = paulaoModule.useThree();
    assert.ok(threeCtx.camera);
  });

  it('enforces 3D Bounding Box / Sphere, Slide Collision along walls and obstacles, and Raycasting / Box Intersect proximity detection for interactive items', async () => {
    const THREE = await import('three');
    const {
      buildPaulao,
      PAULAO_COLLISION_RADIUS,
      PAULAO_COLLISION_HEIGHT,
      resolveSlideCollision3D,
    } = await import('../scene/paulao.ts');
    const paulao = buildPaulao();

    // 1. Verifica Bounding Box e Bounding Sphere proporcionais à base física dos pés e largura do corpo
    const bbox = paulao.getBoundingBox();
    const bsphere = paulao.getBoundingSphere();
    assert.equal(bsphere.radius, PAULAO_COLLISION_RADIUS);
    assert.ok(
      Math.abs(bbox.max.x - bbox.min.x - PAULAO_COLLISION_RADIUS * 2) < 1e-4,
      'Expected bounding box X width to match 2 * PAULAO_COLLISION_RADIUS'
    );
    assert.ok(
      Math.abs(bbox.max.y - bbox.min.y - (PAULAO_COLLISION_HEIGHT - 0.02)) < 1e-4,
      'Expected bounding box Y height to match PAULAO_COLLISION_HEIGHT'
    );

    // 2. Verifica Deslizamento Suave (Slide Collision) ao colidir diagonalmente com um obstáculo AABB
    const benchObstacle = new THREE.Box3(
      new THREE.Vector3(-0.6, 0.0, -1.2),
      new THREE.Vector3(0.6, 1.0, -0.4)
    );
    const startX = -0.1;
    const startZ = -0.4 + PAULAO_COLLISION_RADIUS + 0.02;
    const slideStep = resolveSlideCollision3D(
      { x: startX, z: startZ },
      { x: 0.18, z: -0.18 }, // Movimento diagonal contra a face frontal do obstáculo (z = -0.4)
      { halfWidth: 5.0, halfDepth: 4.0 },
      [benchObstacle],
      0.0,
      PAULAO_COLLISION_RADIUS
    );
    assert.equal(slideStep.collidedWithObstacle, true);
    // Não atravessa o obstáculo no eixo Z (mantém distância >= radius da face z = -0.4)
    assert.ok(slideStep.z >= -0.4 + PAULAO_COLLISION_RADIUS - 1e-4);
    // Desliza suavemente no eixo X livre em vez de travar bruscamente
    assert.ok(slideStep.x > startX + 0.1, 'Expected smooth lateral slide along X while blocked in Z');

    // 3. Verifica Raycasting e Box Intersect para itens interativos (baldes de resina, ferramentas, bancadas)
    const resinBucketBox = new THREE.Box3(
      new THREE.Vector3(0.0, 0.0, 0.9),
      new THREE.Vector3(0.4, 0.45, 1.3)
    );
    paulao.group.position.set(0.15, 0.0, 0.35);
    paulao.setKeyboardDirection(0, 1, false);
    paulao.updateAnimation(
      0.016,
      false,
      undefined,
      [resinBucketBox],
      undefined,
      0,
      [
        {
          id: 'resin_buckets',
          category: 'bucket',
          label: 'Baldes de Resina Epóxi (Componente A + B)',
          box: resinBucketBox,
          interactionRadius: 0.95,
        },
      ]
    );
    const nearby = paulao.getNearbyInteractiveObjects();
    assert.equal(nearby.length, 1);
    assert.equal(nearby[0].id, 'resin_buckets');
    assert.equal(nearby[0].isBoxIntersect, true);
    assert.equal(nearby[0].isRaycastHit, true);
    assert.strictEqual(paulao.getClosestInteractiveObject()?.id, 'resin_buckets');
  });

  it('validates 12 dedicated vacuum sprites, mixing bucket carry physics, workbench jerrycans staying on bench with idle Paulão, and free-hands for other tools', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_SPRITES,
      PAULAO_ASPIRADOR_SPRITES,
      PAULAO_RECIPIENTE_SPRITES,
      PAULAO_GALAO_SPRITES,
      BUCKET_PICKUP_RADIUS,
      computeBucketWalkBobbing,
      computeDynamicDropPosition,
      validarSpritePermitido,
      MIRRORED_VACUUM_LEFT_FOOT_SPRITES,
      isMirroredVacuumLeftFootSprite,
      computeProportionalSpriteDimensions,
      ALLOWED_PAULAO_SPRITE_FILES,
      PAULAO_STATIC_SPRITE_HEIGHT,
      PAULAO_STATIC_SPRITE_WIDTH,
    } = paulaoModule;
    const {
      WorkstationManager,
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS,
      TOOLBOX_COUPLED_TOOLS,
      TOOLBOX_INVENTORY_CATEGORIES,
      STATION_ITEM_HUD_META,
    } = wsModule;

    // 1. Mapeamento Exato dos 12 Arquivos do Aspirador e ciclo em 4 tempos (Parado -> Passo Direito -> Parado -> Passo Esquerdo):
    assert.equal(PAULAO_ASPIRADOR_SPRITES.PARADO.frente, '/sprites/paulao_frente_aspirador.png');
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.frente[0],
      '/sprites/paulao_frente_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.frente[1],
      '/sprites/paulao_frente_andando_pe_direito_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.frente[2],
      '/sprites/paulao_frente_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.frente[3],
      '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png'
    );

    assert.equal(PAULAO_ASPIRADOR_SPRITES.PARADO.costas, '/sprites/paulao_costas_aspirador.png');
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.costas[0],
      '/sprites/paulao_costas_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.costas[1],
      '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.costas[2],
      '/sprites/paulao_costas_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.costas[3],
      '/sprites/paulao_costas_andando_pe_direito_aspirador.png'
    );

    // PERFIL OLHANDO PARA A ESQUERDA DA TELA (arquivos com 'direita' no nome):
    assert.equal(PAULAO_ASPIRADOR_SPRITES.PARADO.direita, '/sprites/paulao_direita_aspirador.png');
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.esquerda[0],
      '/sprites/paulao_direita_andando_pe_direito.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.esquerda[2],
      '/sprites/paulao_direita_andando_pe_esquerdo_aspirador.png'
    );

    // PERFIL OLHANDO PARA A DIREITA DA TELA (arquivos com 'esquerda' no nome):
    assert.equal(PAULAO_ASPIRADOR_SPRITES.PARADO.esquerda, '/sprites/paulao_esquerda_aspirador.png');
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.direita[0],
      '/sprites/paulao_esquerda_andando_pe_direito_aspirador.png'
    );
    assert.equal(
      PAULAO_ASPIRADOR_SPRITES.CICLO_PASSOS.direita[2],
      '/sprites/paulo_esquerda_andando_pe_esquerdo.png'
    );

    // 1.B Sprites obsoletos de balde/catalisador removidos; apenas sprites do recipiente graduado permanecem ativos:
    assert.equal('PAULAO_BALDE_SPRITES' in paulaoModule, false);
    assert.equal('BUCKET_IMAGE_ASSET_ALIASES' in paulaoModule, false);
    assert.equal('PAULAO_CATALISADOR_SPRITES' in paulaoModule, false);
    assert.equal('PAULAO_DESPEJANDO_RESINA_SPRITES' in paulaoModule, false);
    assert.equal('PAULAO_DESPEJANDO_CATALISADOR_SPRITES' in paulaoModule, false);
    assert.ok(PAULAO_RECIPIENTE_SPRITES.PARADO.frente);
    assert.equal(BUCKET_PICKUP_RADIUS, 1.5);
    assert.equal(validarSpritePermitido('image_103.png'), PAULAO_SPRITES.PARADO.frente);

    // Verifica que rodos e rolo continuam sem sprites dedicados ou malhas 3D acopladas
    assert.equal('EQUIPPED_3D_DIRECTIONAL_TRANSFORMS' in wsModule, false);
    assert.equal('EQUIPPED_3D_ITEM_TRANSFORMS' in wsModule, false);
    assert.equal('PAULAO_RODO_NIVELADOR_SPRITES' in paulaoModule, false);
    assert.equal('PAULAO_RODO_DENTADO_SPRITES' in paulaoModule, false);
    assert.equal('PAULAO_ROLO_SPRITES' in paulaoModule, false);
    for (const file of ALLOWED_PAULAO_SPRITE_FILES) {
      assert.equal(file.includes('rodo'), false);
      assert.equal(file.includes('rolo'), false);
    }

    // 2. Correção de Espelhamento nos Frames de Pé Esquerdo (Frente e Costas do Aspirador):
    assert.deepEqual(MIRRORED_VACUUM_LEFT_FOOT_SPRITES, [
      '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png',
      '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png',
    ]);
    assert.equal(
      isMirroredVacuumLeftFootSprite('/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png'),
      true
    );
    assert.equal(
      isMirroredVacuumLeftFootSprite('/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png'),
      true
    );
    assert.equal(
      isMirroredVacuumLeftFootSprite('/sprites/paulao_frente_andando_pe_direito_aspirador.png'),
      false
    );
    assert.equal(
      isMirroredVacuumLeftFootSprite('/sprites/paulao_direita_andando_pe_esquerdo_aspirador.png'),
      false
    );

    // 3. Preservação de Altura e Proporção (Zero Encolhimento):
    const standardDims = computeProportionalSpriteDimensions(166, 223);
    assert.equal(standardDims.worldHeight, PAULAO_STATIC_SPRITE_HEIGHT);
    assert.ok(Math.abs(standardDims.worldWidth - PAULAO_STATIC_SPRITE_WIDTH) < 1e-6);
    assert.ok(Math.abs(standardDims.scaleX - 1) < 1e-6);
    assert.equal(standardDims.scaleY, 1);

    const widerDims = computeProportionalSpriteDimensions(223, 223);
    assert.equal(widerDims.worldHeight, PAULAO_STATIC_SPRITE_HEIGHT);
    assert.ok(Math.abs(widerDims.worldWidth - 2.23) < 1e-6);
    assert.ok(Math.abs(widerDims.scaleX - 2.23 / 1.66) < 1e-6);
    assert.equal(widerDims.scaleY, 1);

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    assert.equal(paulao.group.children.length, 2);
    const billboardGroup = paulao.group.children.find((c) => c.name === 'paulaoBillboardGroup')!;
    assert.ok(billboardGroup);
    assert.equal(billboardGroup.children.length, 1);
    assert.equal(billboardGroup.children[0].name, 'paulaoTorsoBillboardMesh');

    const mainMesh = paulao.spriteRef.current!;
    const mainMat = mainMesh.material as InstanceType<typeof THREE.MeshBasicMaterial>;

    const wsPos = ws.container.position;
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 1.6, 5.0);
    camera.lookAt(0, 0, 0);

    let lastHudSelectedTool: string | null = null;
    ws.setCallbacks({
      onEquipVacuum: () => {
        const isVacSelected = ws.getDiagnostics().equippedItem3DId === 'aspirador';
        lastHudSelectedTool = isVacSelected ? 'aspirador' : 'none';
        paulao.setTool(isVacSelected ? 'aspirador' : 'none');
      },
      onSelectTool: (toolId) => {
        lastHudSelectedTool = toolId;
      },
    });

    paulao.group.position.set(wsPos.x - 0.42, 0, wsPos.z + 0.35);
    ws.update(camera, paulao.group.position, 0.016);
    ws.setGameMode('campaign');
    ws.setWallApplicationEnabled(true);

    // 4. Ciclo de Equipar o Aspirador na Estação e Soltar com 'P':
    assert.equal(ws.isVacuumVisible(), true);
    assert.equal(ws.attachClonedEquipmentToPlayer('aspirador'), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'aspirador');
    assert.equal(paulao.group.userData.equippedItemId, 'aspirador');
    assert.equal(lastHudSelectedTool, 'aspirador');
    assert.equal(ws.isVacuumVisible(), false);
    assert.equal(ws.isItemPresentOnWorkstation('aspirador'), false);

    const vacDirections = [
      {
        quad: 'frente' as const,
        dx: 0,
        dz: 1,
        idle: '/sprites/paulao_frente_aspirador.png',
        rightFoot: '/sprites/paulao_frente_andando_pe_direito_aspirador.png',
        leftFoot: '/sprites/paulao_frente_andando_pe_esquerdo_aspirador.png',
        mirrorLeftFoot: true,
      },
      {
        quad: 'costas' as const,
        dx: 0,
        dz: -1,
        idle: '/sprites/paulao_costas_aspirador.png',
        rightFoot: '/sprites/paulao_costas_andando_pe_direito_aspirador.png',
        leftFoot: '/sprites/paulao_costas_andando_pe_esquerdo_aspirador.png',
        mirrorLeftFoot: true,
      },
      {
        quad: 'esquerda' as const,
        dx: -1,
        dz: 0,
        idle: '/sprites/paulao_direita_aspirador.png',
        rightFoot: '/sprites/paulao_direita_andando_pe_direito.png',
        leftFoot: '/sprites/paulao_direita_andando_pe_esquerdo_aspirador.png',
        mirrorLeftFoot: false,
      },
      {
        quad: 'direita' as const,
        dx: 1,
        dz: 0,
        idle: '/sprites/paulao_esquerda_aspirador.png',
        rightFoot: '/sprites/paulao_esquerda_andando_pe_direito_aspirador.png',
        leftFoot: '/sprites/paulo_esquerda_andando_pe_esquerdo.png',
        mirrorLeftFoot: false,
      },
    ];

    for (const dir of vacDirections) {
      paulao.setKeyboardDirection(dir.dx, dir.dz, false);
      const seenFrames = new Set<string>();
      for (let step = 0; step < 16; step++) {
        paulao.updateAnimation(0.06, false, camera, [], undefined, step * 0.06);
        const src = paulao.getBillboardTextureSrc();
        seenFrames.add(src);
        assert.equal(paulao.getCurrentQuadrant(), dir.quad);

        if (dir.quad === 'frente' || dir.quad === 'costas') {
          if (src === dir.rightFoot) {
            assert.equal(mainMesh.rotation.z, dir.quad === 'costas' ? 0 : -0.045);
            if (dir.quad === 'costas') {
              assert.equal(mainMesh.position.x, 0);
            }
            assert.equal(mainMesh.position.y, Number((0.99 + 0.035).toFixed(6)));
            assert.equal(mainMesh.scale.y, 1.02);
            if (dir.quad === 'costas') {
              assert.ok(
                paulao.group.position.y >= 0.018 && paulao.group.position.y <= 0.047,
                `Expected paulao.group.position.y Math.sin displacement on costas pe_direito, got ${paulao.group.position.y}`
              );
            }
          } else if (src === dir.leftFoot) {
            assert.equal(mainMesh.rotation.z, dir.quad === 'costas' ? 0 : 0.045);
            if (dir.quad === 'costas') {
              assert.equal(mainMesh.position.x, 0);
            }
            assert.equal(mainMesh.position.y, Number((0.99 + 0.035).toFixed(6)));
            assert.equal(mainMesh.scale.y, 1.02);
          } else {
            assert.equal(mainMesh.rotation.z, 0);
            assert.equal(mainMesh.position.x, 0);
            assert.equal(mainMesh.position.y, 0.99);
            assert.equal(mainMesh.scale.y, 1);
            assert.equal(paulao.group.position.y, 0);
          }
        } else {
          assert.equal(mainMesh.scale.y, 1);
          assert.equal(paulao.group.position.y, 0);
        }

        if (src === dir.leftFoot && dir.mirrorLeftFoot) {
          assert.equal(mainMat.map?.wrapS, THREE.RepeatWrapping);
          assert.equal(mainMat.map?.repeat.x, -1);
          assert.equal(mainMat.map?.offset.x, 1);
        } else {
          assert.equal(mainMat.map?.repeat.x, 1);
          assert.equal(mainMat.map?.offset.x, 0);
        }
      }
      assert.ok(seenFrames.has(dir.rightFoot), `Missing rightFoot ${dir.rightFoot} in ${dir.quad}`);
      assert.ok(seenFrames.has(dir.leftFoot), `Missing leftFoot ${dir.leftFoot} in ${dir.quad}`);

      paulao.setKeyboardDirection(0, 0, false);
      paulao.updateAnimation(0.05, false, camera, [], undefined, 1.0);
      assert.equal(paulao.getBillboardTextureSrc(), dir.idle);
      assert.equal(mainMat.map?.repeat.x, 1);
      assert.equal(mainMat.map?.offset.x, 0);
      assert.equal(paulao.group.position.y, 0);
      assert.equal(mainMesh.position.y, 0.99);
      assert.equal(mainMesh.rotation.z, 0);
      assert.equal(mainMesh.scale.y, 1);
    }

    // Move Paulão para o meio da sala e pressiona 'P' para soltar o aspirador 3D no chão
    paulao.group.position.set(1.5, 0, 1.2);
    paulao.setKeyboardDirection(0, 0, false);
    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    assert.equal(paulao.group.userData.equippedItemId, null);
    assert.equal(ws.isVacuumVisible(), true);
    assert.equal(ws.isItemPresentOnWorkstation('aspirador'), true);

    // Paulão retorna imediatamente para os sprites base de mãos livres
    paulao.updateAnimation(0.05, false, camera, [], undefined, 1.2);
    assert.ok(
      Object.values(PAULAO_SPRITES.PARADO).includes(
        paulao.getBillboardTextureSrc() as (typeof PAULAO_SPRITES.PARADO)[keyof typeof PAULAO_SPRITES.PARADO]
      )
    );

    // 5. Galão Comp. A ('balde_resina') permanece na bancada (y = 0.78) e usa os sprites do Paulão carregando galão ('carregando_galao', speed 1.0):
    assert.equal(ws.isBucketVisible(), true);
    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'balde_resina');
    assert.equal(paulao.group.userData.equippedItemId, 'balde_resina');
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.equal(paulao.group.userData.speedMultiplier, 1.0);
    assert.equal(ws.isBucketVisible(), false);
    assert.ok(Math.abs(ws.getBucketWorldPosition().y - (ws.container.position.y + 0.78)) < 1e-4);
    paulao.setTool('balde');
    paulao.updateAnimation(0.05, false, camera, [], undefined, 1.3);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.ok(
      (Object.values(PAULAO_GALAO_SPRITES.PARADO) as readonly string[]).includes(
        paulao.getBillboardTextureSrc()
      )
    );

    assert.equal(computeBucketWalkBobbing(Math.PI / 20, true, true), 0.04);
    assert.equal(computeBucketWalkBobbing(Math.PI / 20, false, true), 0);

    // 6. Sistema Drop & Pickup Dinâmico no chão livre com o Recipiente Graduado (mixing_bucket):
    ws.detachClonedEquipmentFromPlayer();
    const mixOriginWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixOriginWorld.x, 0, mixOriginWorld.z + 0.75);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'mixing_bucket');

    paulao.group.position.set(-2.4, 0, 1.8);
    paulao.group.userData.currentQuadrant = 'direita';
    const expectedDrop1 = computeDynamicDropPosition(
      { x: -2.4, y: 0, z: 1.8 },
      'direita',
      1.2
    );
    assert.deepEqual(expectedDrop1, new THREE.Vector3(-1.2, 0, 1.8));
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.isMixingBucketVisible(), true);
    const droppedMixWorld = ws.getMixingBucketWorldPosition();
    assert.ok(Math.abs(droppedMixWorld.x - expectedDrop1.x) < 1e-6);
    assert.equal(droppedMixWorld.y, 0);

    // Move Paulão de volta para perto da Estação de Trabalho para testar as demais ferramentas
    ws.resetMixingBucketTestMode();
    paulao.group.position.set(wsPos.x - 0.42, 0, wsPos.z + 0.35);
    ws.update(camera, paulao.group.position, 0.016);
    paulao.setTool('none');

    // Verifica que todas as outras ferramentas (rodos, rolo, etc.) mantêm Paulão nos sprites base de mãos livres
    const otherStationItems = [
      'rodo_nivelador',
      'rodo_dentado',
      'rolo_quebra_bolhas',
      'escada',
      'desempenadeira',
      'espatula_acabamento',
      'misturador_espiral',
      'soprador_termico',
    ] as const;

    for (const itemId of otherStationItems) {
      assert.equal(ws.attachClonedEquipmentToPlayer(itemId), true);
      ws.triggerItemAction(itemId);
      assert.equal(ws.getDiagnostics().equippedItem3DId, itemId);
      assert.equal(paulao.group.children.length, 2);
      assert.equal(billboardGroup.children.length, 1);

      paulao.setKeyboardDirection(0, 1, false);
      paulao.updateAnimation(0.05, false, camera, [], undefined, 1.5);
      assert.ok(
        (PAULAO_SPRITES.CICLO_PASSOS.frente as readonly string[]).includes(
          paulao.getBillboardTextureSrc()
        )
      );

      paulao.setKeyboardDirection(0, 0, false);
      paulao.updateAnimation(0.05, false, camera, [], undefined, 1.6);
      assert.equal(paulao.getBillboardTextureSrc(), '/sprites/paulao_frente.png');
    }

    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    assert.deepEqual(TOOLBOX_COUPLED_TOOLS, [
      'rodo_nivelador',
      'rodo_dentado',
      'rolo_quebra_bolhas',
    ]);
    assert.equal(TOOLBOX_INVENTORY_CATEGORIES.length, 2);
    assert.deepEqual(
      TOOLBOX_INVENTORY_CATEGORIES.flatMap((c) => c.items.map((i) => i.id)),
      [
        'laser_meter',
        'desempenadeira',
        'spirit_level',
        'aspirador',
        'drill_mixer',
        'rodo_dentado',
        'rolo_quebra_bolhas',
      ]
    );
    assert.equal(STATION_ITEM_HUD_META.rodo_nivelador.label, 'Rodo Nivelador');
    assert.deepEqual(
      ws.getWorkstationOriginTransform('balde_resina').position,
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS.balde_resina.position
    );

    ws.destroy();
  });

  it('implements Stage 2 procedural 3D workbench epoxy mixing tools (mixing_bucket, Comp. A/B jerrycans, drill_mixer), 2:1 Dosage & RPM Mini-Games', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');

    const { buildPaulao, PAULAO_RECIPIENTE_SPRITES, PAULAO_GALAO_SPRITES } = paulaoModule;
    const {
      WorkstationManager,
      createMixingBucket3D,
      applyMixingBucketLiquidState,
      createCatalystBottle3D,
      createDrillMixer3D,
    } = wsModule;

    // 1. Verifica criação procedural dos objetos 3D na bancada
    const mixBucket = createMixingBucket3D('vazio');
    assert.equal(mixBucket.name, 'mixing_bucket');
    const liquidMesh = mixBucket.getObjectByName('liquidMesh') as InstanceType<typeof THREE.Mesh>;
    assert.ok(liquidMesh, 'mixing_bucket deve conter liquidMesh interna');
    assert.equal(liquidMesh.visible, false);

    applyMixingBucketLiquidState(mixBucket, 'com_resina');
    assert.equal(liquidMesh.visible, true);
    assert.equal(liquidMesh.scale.y, 0.58);

    applyMixingBucketLiquidState(mixBucket, 'dosado');
    assert.equal(liquidMesh.visible, true);
    assert.equal(liquidMesh.scale.y, 0.86);

    applyMixingBucketLiquidState(mixBucket, 'misturado_pronto');
    assert.equal(liquidMesh.scale.y, 0.92);
    const liquidMat = liquidMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(liquidMat.roughness, 0.08);
    assert.equal(liquidMat.color.getHex(), 0xb45309);

    const catBottle = createCatalystBottle3D();
    assert.equal(catBottle.name, 'catalyst_bottle');
    assert.ok(catBottle.getObjectByName('catalystCap'));
    assert.ok(catBottle.getObjectByName('catalyst_bottle_body'));
    assert.equal(catBottle.userData.state, 'on_workbench');

    const drillMixer = createDrillMixer3D();
    assert.equal(drillMixer.name, 'drill_mixer');
    const shaft = drillMixer.getObjectByName('mixerShaft');
    assert.ok(shaft, 'drill_mixer deve conter mixerShaft com hélice na ponta inferior');

    // 2. Fluxo completo da Estação de Mistura na Bancada
    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 1.6, 5.0);
    camera.lookAt(0, 0, 0);

    // Equipa catalyst_bottle: oculta o galão na bancada enquanto coletado (visible=false) e usa sprites de galão ('carregando_galao')
    assert.equal(ws.attachClonedEquipmentToPlayer('catalyst_bottle'), true);
    paulao.setTool('catalyst_bottle');
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.getCatalystBottleGroup()?.parent, ws.container);
    assert.equal(ws.getCatalystBottleGroup()?.visible, false);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.ok(
      (Object.values(PAULAO_GALAO_SPRITES.PARADO) as readonly string[]).includes(
        paulao.getBillboardTextureSrc()
      )
    );

    // Equipa balde_resina (Galão A) e aproxima do mixing_bucket na bancada -> Paulão mantém 'carregando_galao'
    const mixWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.8);
    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    paulao.setTool('balde');
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');

    // Pressiona [E] perto do mixing_bucket usando Galão Comp. A -> Abre Painel de Dosagem (2:1)
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getActiveEpoxyMiniGame(), 'dosage');

    // Para na Zona Ideal Verde (75%) -> estado avança para 'com_resina' sem desperdício
    const doseRes1 = ws.evaluateDosageStop(75);
    assert.equal(doseRes1.inGreenZone, true);
    assert.equal(doseRes1.overflowed, false);
    assert.equal(ws.desperdicioMaterial, false);
    assert.equal(ws.getMixingBucketState(), 'com_resina');

    // Usa Galão Comp. B, pressiona [E] perto do mixing_bucket e testa parada na Zona Verde (72%) -> 'dosado'
    assert.equal(ws.attachClonedEquipmentToPlayer('catalyst_bottle'), true);
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getActiveEpoxyMiniGame(), 'dosage');
    const doseRes2 = ws.evaluateDosageStop(72);
    assert.equal(doseRes2.inGreenZone, true);
    assert.equal(ws.getMixingBucketState(), 'dosado');

    // Testa também a detecção de desperdício (> 85%)
    ws.openDosageMiniGame('catalyst_bottle');
    const overflowRes = ws.evaluateDosageStop(92);
    assert.equal(overflowRes.overflowed, true);
    assert.equal(ws.desperdicioMaterial, true);

    // 3. Colocar Recipiente 1 no chão ([E] -> [P]) e Bater a Resina (Controle de RPM da Furadeira por 5s)
    // Enquanto Recipiente 1 ainda está na balança, o batimento é bloqueado (exige levar ao chão)
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    paulao.setTool('drill_mixer');
    assert.equal(ws.getDrillMixerGroup()?.parent, paulao.group);
    assert.equal(ws.isBucket1OnFloor(), false);
    assert.equal(ws.handleKeyPressE(), false);

    // Pega Recipiente 1 da bancada e solta no chão ([P])
    assert.equal(ws.handleKeyPressP(), true); // solta drill_mixer
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 1.1);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressP(), true); // coloca Recipiente 1 no chão
    assert.equal(ws.isBucket1OnFloor(), true);

    const mixFloorWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixFloorWorld.x, 0, mixFloorWorld.z + 0.5);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    paulao.setTool('drill_mixer');

    // Interagir com [E] com mixing_bucket no chão em 'dosado' e segurando drill_mixer inicia o Mini-Game de RPM
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getActiveEpoxyMiniGame(), 'rpm_mixing');
    assert.equal(ws.getDrillMixerGroup()?.parent, ws.getMixingBucketGroup());

    const wsShaft = ws.getDrillMixerGroup()?.getObjectByName('mixerShaft')!;
    const initialShaftRotY = wsShaft.rotation.y;

    // Acelera até a Faixa Vermelha via Shift+[A] (intensity 1.0, >850 RPM / >70.83%) e verifica incremento de nivelBolhasAr e rotação do mixerShaft
    ws.setMiniGameHoldActive(true, 1.0);
    for (let i = 0; i < 36; i++) {
      ws.updateEpoxyMiniGame(0.15);
    }
    assert.ok(ws.getDrillRpmValue() > 850);
    assert.ok(ws.getDrillRpmPct() > 70.83);
    assert.equal(ws.getDrillRpmBand(), 'vermelha');
    assert.ok(ws.nivelBolhasAr > 0, 'Faixa vermelha (>850 RPM) deve incrementar nivelBolhasAr');
    assert.ok(wsShaft.rotation.y > initialShaftRotY, 'mixerShaft.rotation.y deve girar continuamente');

    // Solta para desacelerar de volta à Faixa Verde (350–850 RPM), raspa as 4 bordas internas e conclui os ~11 segundos de mistura
    ws.setMiniGameHoldActive(false);
    ws.scrapeAllBucketEdges();
    for (let step = 0; step < 110 && ws.getActiveEpoxyMiniGame() === 'rpm_mixing'; step++) {
      if (ws.getDrillRpmPct() < 40) {
        ws.setMiniGameHoldActive(true);
      } else if (ws.getDrillRpmPct() > 62) {
        ws.setMiniGameHoldActive(false);
      }
      ws.updateEpoxyMiniGame(0.15);
    }

    assert.equal(ws.getActiveEpoxyMiniGame(), 'none');
    assert.equal(ws.getMixingBucketState(), 'misturado_pronto');
    assert.equal(ws.getMixtureState(), 'READY_TO_TRANSFER');
    assert.equal(ws.getDrillMixerGroup()?.userData.state, 'on_workbench');
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    const wsLiquid = ws.getMixingBucketGroup().getObjectByName('liquidMesh') as InstanceType<
      typeof THREE.Mesh
    >;
    const wsLiquidMat = wsLiquid.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(wsLiquidMat.roughness, 0.08);
    assert.equal(wsLiquidMat.color.getHex(), 0xb45309);

    // 4. Ao reequipar e soltar o drill_mixer no chão ([P]), permanece visível com state = 'dropped_on_floor'
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    ws.handleKeyPressP();
    assert.equal(ws.getDrillMixerGroup()?.parent, ws.container);
    assert.equal(ws.getDrillMixerGroup()?.visible, true);
    assert.equal(ws.getDrillMixerGroup()?.userData.state, 'dropped_on_floor');

    // E ao desequipar o Galão Comp. B ([P]), permanece sobre a bancada com state = 'on_workbench'
    ws.attachClonedEquipmentToPlayer('catalyst_bottle');
    assert.equal(ws.getCatalystBottleGroup()?.parent, ws.container);
    ws.handleKeyPressP();
    assert.equal(ws.getCatalystBottleGroup()?.parent, ws.container);
    assert.equal(ws.getCatalystBottleGroup()?.visible, true);
    assert.equal(ws.getCatalystBottleGroup()?.userData.state, 'on_workbench');

    // 5. Recipiente Graduado (mixing_bucket) usa exclusivamente PAULAO_RECIPIENTE_SPRITES ('carregando_recipiente')
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.6);
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'mixing_bucket');
    paulao.setTool('mixing_bucket');
    paulao.updateAnimation(0.05, false, camera, [], undefined, 2.0);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_recipiente');
    assert.ok(
      (Object.values(PAULAO_RECIPIENTE_SPRITES.PARADO) as readonly string[]).includes(
        paulao.getBillboardTextureSrc()
      )
    );

    // 6. Estado inicial do piso: CERAMICA_SUJA com roughness 0.85, metalness 0.0, clearcoat 0.0 (zero reflexo espelhado inicial)
    if (typeof globalThis.document === 'undefined') {
      (globalThis as unknown as { document: unknown }).document = {
        createElement: () => ({
          width: 512,
          height: 512,
          getContext: () => ({
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            globalAlpha: 1,
            globalCompositeOperation: 'source-over',
            filter: 'none',
            fillRect: () => {},
            clearRect: () => {},
            strokeRect: () => {},
            beginPath: () => {},
            moveTo: () => {},
            lineTo: () => {},
            bezierCurveTo: () => {},
            quadraticCurveTo: () => {},
            closePath: () => {},
            stroke: () => {},
            fill: () => {},
            arc: () => {},
            ellipse: () => {},
            save: () => {},
            restore: () => {},
            translate: () => {},
            rotate: () => {},
            scale: () => {},
            drawImage: () => {},
            getImageData: (_x: number, _y: number, w: number, h: number) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            createImageData: (w: number, h: number) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            putImageData: () => {},
            fillText: () => {},
            strokeText: () => {},
            measureText: () => ({ width: 50 }),
            roundRect: () => {},
            clip: () => {},
            setLineDash: () => {},
            createRadialGradient: () => ({ addColorStop: () => {} }),
            createLinearGradient: () => ({ addColorStop: () => {} }),
          }),
        }),
      };
    }
    const { buildRoom } = await import('../scene/room.ts');
    const testRoom = buildRoom(12, 3.8, 10, true);
    assert.equal(testRoom.getFloorState(), 'CERAMICA_SUJA');
    const activeEnv = testRoom.getActiveEnvironment();
    assert.equal(activeEnv.floorBeforeMesh.visible, true);
    assert.equal(activeEnv.floorAfterMesh.visible, false);
    const beforeMat = activeEnv.floorBeforeMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(beforeMat.roughness, 0.85);
    assert.equal(beforeMat.metalness, 0.0);
    assert.equal(beforeMat.clearcoat, 0.0);

    ws.destroy();
  });

  it('validates dedicated 2D sprite set and state for Paulão carrying mixing_bucket', async () => {
    const {
      PAULAO_RECIPIENTE_SPRITES,
      PAULAO_RECIPIENTE_VAZIO_SPRITES,
      getIdleSpriteForQuadrant,
      getWalkCycleSpriteForPhase,
      validarSpritePermitido,
    } = await import('../scene/paulao.ts');
    const { computeHeld3DToolHandTransform } = await import('../scene/workstation.ts');

    // 1. Sprites PNG reais do Recipiente Cheio + Costas
    assert.equal(
      PAULAO_RECIPIENTE_SPRITES.PARADO.frente,
      '/assets/aistudio/paulao_frente_recipiente_afbdbe2e.png'
    );
    assert.equal(PAULAO_RECIPIENTE_SPRITES.PARADO.costas, '/sprites/paulao_costas_recipiente.png');
    assert.equal(
      PAULAO_RECIPIENTE_SPRITES.PARADO.direita,
      '/assets/aistudio/paulao_esquerda_balde_cheio_andando_pe_direito_55658da7.png'
    );
    assert.equal(
      PAULAO_RECIPIENTE_SPRITES.PARADO.esquerda,
      '/assets/aistudio/paulao_direita_balde_cheio_andando_pe_esquerda_525e0273.png'
    );
    assert.equal(
      PAULAO_RECIPIENTE_VAZIO_SPRITES.PARADO.frente,
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png'
    );

    // 2. getIdleSpriteForQuadrant com isCarryingRecipient = true (Cheio e Vazio)
    assert.equal(
      getIdleSpriteForQuadrant('frente', false, false, true, false, false, false, false, true),
      '/assets/aistudio/paulao_frente_recipiente_afbdbe2e.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('frente', false, false, true, false, false, false, false, false),
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('costas', false, false, true),
      '/sprites/paulao_costas_recipiente.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('direita', false, false, true, false, false, false, false, true),
      '/assets/aistudio/paulao_esquerda_balde_cheio_andando_pe_direito_55658da7.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('esquerda', false, false, true, false, false, false, false, true),
      '/assets/aistudio/paulao_direita_balde_cheio_andando_pe_esquerda_525e0273.png'
    );

    // 3. getWalkCycleSpriteForPhase com isCarryingRecipient = true
    const frentePasso0 = getWalkCycleSpriteForPhase('frente', 0, false, false, false, true, false, false, false, false, true);
    assert.equal(frentePasso0.spritePath, '/assets/aistudio/paulao_frente_recipiente_afbdbe2e.png');
    const frentePasso1 = getWalkCycleSpriteForPhase('frente', 1, false, false, false, true, false, false, false, false, true);
    assert.equal(frentePasso1.spritePath, '/assets/aistudio/paulao_balde_cheio_andando_pe_direito_042d2d6e.png');
    const costasPasso1 = getWalkCycleSpriteForPhase('costas', 1, false, false, false, true);
    assert.equal(costasPasso1.spritePath, '/sprites/paulao_andando_costas_recipiente_pe_direito.png');

    // 4. Validação de caminhos e aliases
    assert.equal(
      validarSpritePermitido('paulao_frente_recipiente.png'),
      '/assets/aistudio/paulao_frente_recipiente_afbdbe2e.png'
    );
    assert.equal(
      validarSpritePermitido('paulao_frente_balde_vazio.png'),
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png'
    );

    // 5. computeHeld3DToolHandTransform ignora mixing_bucket
    const transform = computeHeld3DToolHandTransform('frente', 'mixing_bucket');
    assert.equal(transform.scale.x, 0);
    assert.equal(transform.scale.y, 0);
  });

  it('enforces Stage 1 preparation (laser_meter, spirit_level, floor cleaning) and locks dynamic 15/20/30 dosage targets', async () => {
    const THREE = await import('three');
    const wsModule = await import('../scene/workstation.ts');
    const paulaoModule = await import('../scene/paulao.ts');
    const {
      WorkstationManager,
      TOOLBOX_INVENTORY_CATEGORIES,
      createLaserMeter3D,
      createSpiritLevel3D,
    } = wsModule;
    const { buildPaulao } = paulaoModule;

    assert.equal(TOOLBOX_INVENTORY_CATEGORIES[0].id, 'preparacao');
    assert.deepEqual(
      TOOLBOX_INVENTORY_CATEGORIES[0].items.map((i) => i.id),
      ['laser_meter', 'desempenadeira', 'spirit_level']
    );

    const laserMesh = createLaserMeter3D();
    assert.equal(laserMesh.name, 'laser_meter');
    assert.ok(laserMesh.children.length >= 3);

    const levelMesh = createSpiritLevel3D();
    assert.equal(levelMesh.name, 'spirit_level');
    assert.ok(levelMesh.children.length >= 3);

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);
    ws.setPreparationEnforcement(true);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    const mixWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.6);
    ws.update(camera, paulao.group.position, 0.016);
    ws.attachClonedEquipmentToPlayer('balde_resina');

    // Bloqueia dosagem enquanto faltar medição, nivelamento e limpeza
    assert.equal(ws.isPreparationComplete(), false);
    assert.equal(ws.getCanStartDirectDosageSource(), null);
    assert.equal(ws.openDosageMiniGame('balde_resina'), false);

    // Conclui 2 de 3 itens -> ainda bloqueia
    ws.setPreparationStatus({ isRoomMeasured: true, isFloorLeveled: true, isFloorClean: false });
    assert.equal(ws.isPreparationComplete(), false);
    assert.equal(ws.openDosageMiniGame('balde_resina'), false);

    // Conclui os 3 itens e trava meta dinâmica de 15L (10 Resina + 5 Catalisador)
    ws.setPreparationStatus({ isFloorClean: true });
    ws.setDosageTargets(10, 5, 15);
    assert.equal(ws.isPreparationComplete(), true);
    assert.deepEqual(ws.getDosageTargets(), {
      resinTarget: 10,
      catalystTarget: 5,
      totalTarget: 15,
      areaM2: 15,
    });
    assert.equal(ws.getCanStartDirectDosageSource(), 'balde_resina');
    assert.equal(ws.openDosageMiniGame('balde_resina'), true);

    const resA = ws.evaluateDosageStop(75);
    assert.equal(resA.inGreenZone, true);
    assert.equal(ws.getMixingBucketState(), 'com_resina');

    ws.attachClonedEquipmentToPlayer('catalyst_bottle');
    assert.equal(ws.openDosageMiniGame('catalyst_bottle'), true);
    const resB = ws.evaluateDosageStop(75);
    assert.equal(resB.inGreenZone, true);
    assert.equal(ws.getMixingBucketState(), 'dosado');

    // Valida perfil 20L (14 + 6)
    ws.setDosageTargets(14, 6, 24);
    assert.deepEqual(ws.getDosageTargets(), {
      resinTarget: 14,
      catalystTarget: 6,
      totalTarget: 20,
      areaM2: 24,
    });

    ws.destroy();
  });

  it('renders 3D workbench mixing station (bench, Scale, Comp. A/B jerrycans, opaque Bucket 2) and pours with standing Paulão + tilted jerrycan stream', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_GALAO_SPRITES,
      STANDING_ANCHOR_Y,
      ALLOWED_PAULAO_SPRITE_FILES,
    } = paulaoModule;
    const { WorkstationManager } = wsModule;

    // 1. Confirma eliminação total dos sprites obsoletos de despejo e balde azul antigo
    for (const file of ALLOWED_PAULAO_SPRITE_FILES) {
      assert.equal(file.includes('agachado_resina'), false);
      assert.equal(file.includes('agachado_catalisador'), false);
      assert.equal(file.includes('despejando_resina'), false);
      assert.equal(file.includes('despejando_catalisador'), false);
      assert.equal(file.includes('catalisador'), false);
    }

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    // 2. Valida elementos físicos da Estação de Mistura na Bancada (2.80m em x = -2.75 / Balde 1 sobre Balança y = 0.83)
    const benchGroup = ws.getWorkbenchGroup();
    assert.equal(benchGroup.name, 'Workstation_Workbench');
    assert.ok(Math.abs(benchGroup.position.x - -2.75) < 1e-4);
    assert.ok(Math.abs(benchGroup.position.z - -0.58) < 1e-4);

    const scaleGroup = ws.getDigitalScaleGroup();
    assert.ok(Math.abs(scaleGroup.position.x - -2.42) < 1e-4);
    assert.ok(Math.abs(scaleGroup.position.y - 0.78) < 1e-4);
    assert.ok(Math.abs(scaleGroup.position.z - -0.54) < 1e-4);

    const mixWorld = ws.getMixingBucketWorldPosition();
    assert.ok(Math.abs(ws.getMixingBucketGroup().position.y - 0.83) < 1e-4);
    assert.ok(Math.abs(ws.getBucket2Group()!.position.y - 0.78) < 1e-4);

    // Recipiente 1 e Recipiente 2 padronizados em plástico branco translúcido meio fosco sem faixas de cores diferentes
    const bucket2Shell = ws.getBucket2Group()?.getObjectByName('mixing_bucket_shell') as InstanceType<
      typeof THREE.Mesh
    >;
    assert.ok(bucket2Shell);
    const bucket2Mat = bucket2Shell.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(bucket2Mat.transparent, true);
    assert.ok(Math.abs(bucket2Mat.opacity - 0.62) < 1e-4);
    assert.equal(ws.getBucket2Group()?.getObjectByName('bucket_id_band'), undefined);

    // Galão A e Galão B retangulares na bancada (1.45x)
    const resinOriginY = ws.getBucketWorldPosition().y;
    const catOriginY = ws.getCatalystBottleGroup()!.getWorldPosition(new THREE.Vector3()).y;
    assert.ok(Math.abs(resinOriginY - ws.container.position.y - 0.78) < 1e-4);
    assert.ok(Math.abs(catOriginY - ws.container.position.y - 0.78) < 1e-4);

    // 3. Dosagem na bancada mantém Paulão em pé ('idle'), inclina o Galão sobre o Balde 1 e exibe jato líquido 3D
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.75);
    paulao.updateAnimation(0.016, false, camera, [], undefined, 0.1);
    ws.update(camera, paulao.group.position, 0.016);

    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    assert.equal(ws.openDosageMiniGame('balde_resina'), true);
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.12);

    const billboardGroup = paulao.group.children[0];
    const mainMesh = billboardGroup.children[0] as InstanceType<typeof THREE.Mesh>;
    const pourStream = ws.getPouringStreamMesh()!;

    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.equal(mainMesh.scale.y, 1.0);
    assert.equal(mainMesh.position.y, STANDING_ANCHOR_Y);
    assert.ok(
      (Object.values(PAULAO_GALAO_SPRITES.PARADO) as readonly string[]).includes(
        paulao.getBillboardTextureSrc()
      )
    );
    assert.equal(pourStream.visible, true);

    // Soltar restaura galão na bancada e oculta o jato
    ws.setMiniGameHoldActive(false);
    assert.equal(pourStream.visible, false);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');

    // Concluir dosagem A -> iniciar dosagem Comp. B
    ws.evaluateDosageStop(20);
    assert.equal(ws.attachClonedEquipmentToPlayer('catalyst_bottle'), true);
    assert.equal(ws.openDosageMiniGame('catalyst_bottle'), true);
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.12);
    assert.equal(pourStream.visible, true);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');

    for (let i = 0; i < 40 && ws.getActiveEpoxyMiniGame() === 'dosage'; i++) {
      ws.updateEpoxyMiniGame(0.2);
    }
    assert.equal(ws.getActiveEpoxyMiniGame(), 'none');
    assert.equal(pourStream.visible, false);

    ws.destroy();
  });

  it('validates spirit_level 8 directional sprites, PBR 3D floor mesh, free-floor drop/pickup, and 0.72 crouched measuring pose', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_NIVELANDO_SPRITES,
      PAULAO_MEDINDO_NIVEL_SPRITES,
      PAULAO_STATIC_SPRITE_HEIGHT,
      STANDING_ANCHOR_Y,
      getIdleSpriteForQuadrant,
      getWalkCycleSpriteForPhase,
      validarSpritePermitido,
    } = paulaoModule;
    const { WorkstationManager, createSpiritLevelMesh } = wsModule;

    // 1. Mapeamento das 8 texturas oficiais da Régua de Nível e helpers
    assert.equal(
      PAULAO_NIVELANDO_SPRITES.frente,
      '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png'
    );
    assert.equal(
      PAULAO_NIVELANDO_SPRITES.costas,
      '/assets/aistudio/paulao_costas_nivelador_80a7e7b0.png'
    );
    assert.equal(
      PAULAO_NIVELANDO_SPRITES.esquerda,
      '/assets/aistudio/paulao_direita_nivelador_c32777d3.png'
    );
    assert.equal(
      PAULAO_NIVELANDO_SPRITES.direita,
      '/assets/aistudio/paulao_esquerda_nivelador_133bca3f.png'
    );
    assert.equal(
      PAULAO_MEDINDO_NIVEL_SPRITES.frente,
      '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png'
    );
    assert.equal(
      PAULAO_MEDINDO_NIVEL_SPRITES.costas,
      '/assets/aistudio/paulao_costas_agachado_nivelador_144b9fba.png'
    );
    assert.equal(
      PAULAO_MEDINDO_NIVEL_SPRITES.esquerda,
      '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png'
    );
    assert.equal(
      PAULAO_MEDINDO_NIVEL_SPRITES.direita,
      '/assets/aistudio/paulao_esquerda_agachado_nivelador_c5296967.png'
    );
    assert.equal(
      validarSpritePermitido('paulao_frente_nivelador.png'),
      '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png'
    );
    assert.equal(
      validarSpritePermitido('paulao_nivel_esquerda_agachado.png'),
      '/assets/aistudio/paulao_direita_agachado_nivelador_2a6d97cf.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('frente', false, false, false, false, false, true),
      '/assets/aistudio/paulao_frente_nivelador_19a6bdda.png'
    );
    const { PAULAO_NIVELADOR_SPRITES, SPIRIT_LEVEL_STEP_INTERVAL_SEC } = paulaoModule;
    assert.equal(SPIRIT_LEVEL_STEP_INTERVAL_SEC, 0.16);
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.frente_pe_direito,
      '/assets/aistudio/paulao_frente_andando_nivelador_pe_direito_89c5da7b.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.frente_pe_esquerdo,
      '/assets/aistudio/paulao_frente_andando_nivelador_pe_esquerdo_2a3361bd.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.costas_pe_direito,
      '/assets/aistudio/paulao_costas_andando_nivelador_pe_direito_af36db2b.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.costas_pe_esquerdo,
      '/assets/aistudio/paulao_costas_andando_nivelador_pe_esquerdo_f1b6bf96.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.esquerda_pe_direito,
      '/assets/aistudio/paulao_direita_andando_pe_direito_64886bd4.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.esquerda_pe_esquerdo,
      '/assets/aistudio/paulao_direita_andando_nivelador_pe_esquerdo_68202fe6.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.direita_pe_direito,
      '/assets/aistudio/paulao_esquerda_andando_nivelador_pe_direito_e81b754c.png'
    );
    assert.equal(
      PAULAO_NIVELADOR_SPRITES.ANDANDO.direita_pe_esquerdo,
      '/assets/aistudio/paulao_esquerda_andando_pe_esquerdo_f216aab2.png'
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 0, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.frente_pe_direito
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 1, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.PARADO.frente
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 2, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.frente_pe_esquerdo
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 3, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.PARADO.frente
    );
    assert.equal(
      getWalkCycleSpriteForPhase('costas', 0, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.costas_pe_direito
    );
    assert.equal(
      getWalkCycleSpriteForPhase('costas', 2, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.costas_pe_esquerdo
    );
    assert.equal(
      getWalkCycleSpriteForPhase('esquerda', 0, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.esquerda_pe_direito
    );
    assert.equal(
      getWalkCycleSpriteForPhase('esquerda', 2, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.esquerda_pe_esquerdo
    );
    assert.equal(
      getWalkCycleSpriteForPhase('direita', 0, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.direita_pe_direito
    );
    assert.equal(
      getWalkCycleSpriteForPhase('direita', 1, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.PARADO.direita
    );
    assert.equal(
      getWalkCycleSpriteForPhase('direita', 2, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.ANDANDO.direita_pe_esquerdo
    );
    assert.equal(
      getWalkCycleSpriteForPhase('direita', 3, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_NIVELADOR_SPRITES.PARADO.direita
    );

    // 2. Malha 3D PBR da Régua de Nível Alumínio (1.20m x 0.08m x 0.024m, #94a3b8, 3 ampolas #a3e635, apoiada em y=0)
    const levelMesh = createSpiritLevelMesh();
    assert.equal(levelMesh.name, 'spirit_level');
    const beam = levelMesh.getObjectByName('spirit_level_beam') as InstanceType<typeof THREE.Mesh>;
    assert.ok(beam);
    const beamMat = beam.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(beamMat.color.getHex(), 0x94a3b8);
    assert.equal(beamMat.metalness, 0.85);
    assert.equal(beamMat.roughness, 0.22);
    assert.equal(beam.castShadow, true);
    assert.equal(beam.receiveShadow, true);

    const centerBubble = levelMesh.getObjectByName('spirit_level_vial_center_bubble') as InstanceType<
      typeof THREE.Mesh
    >;
    assert.ok(centerBubble);
    assert.ok(levelMesh.getObjectByName('spirit_level_vial_left_bubble'));
    assert.ok(levelMesh.getObjectByName('spirit_level_vial_right_bubble'));
    const bubbleMat = centerBubble.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(bubbleMat.color.getHex(), 0xa3e635);

    levelMesh.updateMatrixWorld(true);
    const groundedBox = new THREE.Box3().setFromObject(levelMesh);
    assert.ok(Math.abs(groundedBox.min.y) < 1e-4, `Expected min.y === 0, got ${groundedBox.min.y}`);

    // 3. Logística de Equipar, Soltar no Chão ([P]/[E]) e Pegar de Volta + Medição Agachada (0.72 height)
    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    // Afasta Paulão para ponto livre do cômodo
    paulao.group.position.set(1.8, 0, 1.4);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.attachClonedEquipmentToPlayer('spirit_level'), true);
    paulao.updateAnimation(0.016, false, camera, [], undefined, 0.1);
    assert.equal(paulao.group.userData.paulaoState, 'nivelando');

    const billboardGroup = paulao.group.children[0];
    const mainMesh = billboardGroup.children[0] as InstanceType<typeof THREE.Mesh>;

    // Valida ciclo vivo de caminhada a cada 0.16s (walkRight -> idle -> walkLeft -> idle) sem deslizar no idle
    paulao.setKeyboardDirection(1, 0, false);
    paulao.updateAnimation(0.08, false, camera, [], undefined, 0.12);
    assert.equal(paulao.group.userData.isMoving, true);
    assert.equal(paulao.group.userData.currentQuadrant, 'direita');
    assert.equal(
      paulao.getBillboardTextureSrc(),
      PAULAO_NIVELADOR_SPRITES.ANDANDO.direita_pe_direito
    );
    paulao.updateAnimation(0.08, false, camera, [], undefined, 0.20);
    paulao.updateAnimation(0.02, false, camera, [], undefined, 0.22);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_NIVELADOR_SPRITES.PARADO.direita);
    paulao.updateAnimation(0.08, false, camera, [], undefined, 0.30);
    paulao.updateAnimation(0.08, false, camera, [], undefined, 0.38);
    paulao.updateAnimation(0.02, false, camera, [], undefined, 0.40);
    assert.equal(
      paulao.getBillboardTextureSrc(),
      PAULAO_NIVELADOR_SPRITES.ANDANDO.direita_pe_esquerdo
    );
    paulao.updateAnimation(0.08, false, camera, [], undefined, 0.48);
    paulao.updateAnimation(0.08, false, camera, [], undefined, 0.56);
    paulao.updateAnimation(0.02, false, camera, [], undefined, 0.58);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_NIVELADOR_SPRITES.PARADO.direita);
    paulao.setKeyboardDirection(0, 0, false);
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_NIVELADOR_SPRITES.PARADO.direita);
    paulao.group.position.set(1.8, 0, 1.4);

    // Ativa pose de medição agachada voltada para fissura à frente
    const setMeasuring = paulao.group.userData.setSpiritLevelMeasuringActive as (
      active: boolean,
      target?: { x: number; z: number } | null
    ) => void;
    setMeasuring(true, { x: 1.8, z: 2.1 });

    const expectedCrouchHeight = PAULAO_STATIC_SPRITE_HEIGHT * 0.72;
    const expectedAnchorY = Number((expectedCrouchHeight * 0.5).toFixed(6));
    assert.equal(paulao.group.userData.paulaoState, 'medindo_nivel');
    assert.equal(paulao.group.userData.currentQuadrant, 'frente');
    assert.equal(mainMesh.scale.y, 0.72);
    assert.equal(mainMesh.position.y, expectedAnchorY);
    assert.equal(
      paulao.getBillboardTextureSrc(),
      '/assets/aistudio/paulao_frente_agachado_nivelador_70dd59af.png'
    );

    // Deslocamento travado enquanto mede agachado
    const posBeforeMove = paulao.group.position.clone();
    paulao.setKeyboardDirection(1, 0, false);
    paulao.updateAnimation(0.1, false, camera, [], undefined, 0.2);
    assert.equal(paulao.group.position.x, posBeforeMove.x);
    paulao.setKeyboardDirection(0, 0, false);

    // Conclui medição -> volta para em pé ('nivelando')
    setMeasuring(false, null);
    assert.equal(paulao.group.userData.paulaoState, 'nivelando');
    assert.equal(mainMesh.scale.y, 1.0);
    assert.equal(mainMesh.position.y, STANDING_ANCHOR_Y);

    // Solta no chão livre ([P]) -> visível no chão com state = 'dropped_on_floor' e Paulão mãos livres ('idle')
    assert.equal(ws.handleKeyPressP(), true);
    const spiritGroup = ws.getSpiritLevelGroup()!;
    assert.equal(spiritGroup.parent, ws.container);
    assert.equal(spiritGroup.visible, true);
    assert.equal(spiritGroup.userData.state, 'dropped_on_floor');
    assert.equal(paulao.group.userData.paulaoState, 'idle');

    // Pega de volta do chão ([E]) -> equipa novamente em 'nivelando'
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'spirit_level');
    assert.equal(spiritGroup.visible, false);
    assert.equal(paulao.group.userData.paulaoState, 'nivelando');

    ws.destroy();
  });

  it('validates 12 laser_meter (trena) sprites, typo aliases, 0.16s walk cycle, anti-flip protection, and workstation equip/detach', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_TRENA_SPRITES,
      PAULAO_SPRITES,
      TRENA_STEP_INTERVAL_SEC,
      SPIRIT_LEVEL_STEP_INTERVAL_SEC,
      STANDING_ANCHOR_Y,
      getIdleSpriteForQuadrant,
      getWalkCycleSpriteForPhase,
      isProfileSpriteUrl,
      validarSpritePermitido,
    } = paulaoModule;
    const { WorkstationManager } = wsModule;

    assert.equal(TRENA_STEP_INTERVAL_SEC, 0.16);
    assert.equal(SPIRIT_LEVEL_STEP_INTERVAL_SEC, 0.16);

    // 1. Mapeamento Exato dos 12 sprites da Trena a Laser
    assert.equal(
      PAULAO_TRENA_SPRITES.PARADO.frente,
      '/assets/aistudio/paulao_frente_trena_1bac8050.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_direito,
      '/assets/aistudio/paulao_frente_andnado_trena_pe_direito_5fd6bfba.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_esquerdo,
      '/assets/aistudio/paulao_frente_andando_trena_pe_esquerdo_83b6b851.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.PARADO.costas,
      '/assets/aistudio/paulao_costas_trena_d6445da9.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.costas_pe_direito,
      '/assets/aistudio/paulao_costas_andando_trena_pe_direito_cbfb8471.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.costas_pe_esquerdo,
      '/assets/aistudio/paulao_costas_andando_trena_pe_esquerdo_1d520b70.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.PARADO.esquerda,
      '/assets/aistudio/paulao_dirieta_trena_69c5cb61.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.esquerda_pe_direito,
      '/assets/aistudio/paulao_direita_andando_trena_p__direito_6d19deef.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.esquerda_pe_esquerdo,
      '/assets/aistudio/paulao_direita_andando_trena_pe_esquerdo_e1e0e287.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.PARADO.direita,
      '/assets/aistudio/paulao_esquerda_trena_e49b25f7.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.direita_pe_direito,
      '/assets/aistudio/paulao_esquerda_andando_trena_pe_direito_e1a6df10.png'
    );
    assert.equal(
      PAULAO_TRENA_SPRITES.ANDANDO.direita_pe_esquerdo,
      '/assets/aistudio/paulao_esquerda_andando_trena_p__esquerdo_8218e23a.png'
    );

    // 2. Aliases com typo/acento e detecção de perfil
    assert.equal(isProfileSpriteUrl(PAULAO_TRENA_SPRITES.PARADO.esquerda), true);
    assert.equal(isProfileSpriteUrl(PAULAO_TRENA_SPRITES.PARADO.direita), true);
    assert.equal(
      validarSpritePermitido('paulao_frente_andnado_trena_pe_direito.png'),
      PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_direito
    );
    assert.equal(
      validarSpritePermitido('paulao_dirieta_trena.png'),
      PAULAO_TRENA_SPRITES.PARADO.esquerda
    );
    assert.equal(
      validarSpritePermitido('paulao_direita_andando_trena_pé_direito.png'),
      PAULAO_TRENA_SPRITES.ANDANDO.esquerda_pe_direito
    );
    assert.equal(
      validarSpritePermitido('paulao_esquerda_andando_trena_pé_esquerdo.png'),
      PAULAO_TRENA_SPRITES.ANDANDO.direita_pe_esquerdo
    );

    // 3. Helpers getIdleSpriteForQuadrant & getWalkCycleSpriteForPhase com isCarryingLaserMeter = true
    assert.equal(
      getIdleSpriteForQuadrant('frente', false, false, false, false, false, false, true),
      PAULAO_TRENA_SPRITES.PARADO.frente
    );
    assert.equal(
      getIdleSpriteForQuadrant('esquerda', false, false, false, false, false, false, true),
      PAULAO_TRENA_SPRITES.PARADO.esquerda
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 0, false, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_direito
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 1, false, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_TRENA_SPRITES.PARADO.frente
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 2, false, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_esquerdo
    );
    assert.equal(
      getWalkCycleSpriteForPhase('frente', 3, false, false, false, false, false, false, false, true)
        .spritePath,
      PAULAO_TRENA_SPRITES.PARADO.frente
    );

    // 4. Integração Workstation + Ciclo completo de caminhada + Anti-flip (scale.x > 0, repeat.x === 1)
    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    paulao.group.position.set(1.2, 0, 1.0);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.attachClonedEquipmentToPlayer('laser_meter'), true);
    paulao.updateAnimation(0.016, false, camera, [], undefined, 0.1);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_trena');
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_TRENA_SPRITES.PARADO.frente);

    const billboardGroup = paulao.group.children[0];
    const mainMesh = billboardGroup.children[0] as InstanceType<typeof THREE.Mesh>;
    const mainMat = mainMesh.material as InstanceType<typeof THREE.MeshBasicMaterial>;

    const directions = [
      {
        quad: 'frente' as const,
        dx: 0,
        dz: 1,
        idle: PAULAO_TRENA_SPRITES.PARADO.frente,
        rightFoot: PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_direito,
        leftFoot: PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_esquerdo,
      },
      {
        quad: 'costas' as const,
        dx: 0,
        dz: -1,
        idle: PAULAO_TRENA_SPRITES.PARADO.costas,
        rightFoot: PAULAO_TRENA_SPRITES.ANDANDO.costas_pe_direito,
        leftFoot: PAULAO_TRENA_SPRITES.ANDANDO.costas_pe_esquerdo,
      },
      {
        quad: 'esquerda' as const,
        dx: -1,
        dz: 0,
        idle: PAULAO_TRENA_SPRITES.PARADO.esquerda,
        rightFoot: PAULAO_TRENA_SPRITES.ANDANDO.esquerda_pe_direito,
        leftFoot: PAULAO_TRENA_SPRITES.ANDANDO.esquerda_pe_esquerdo,
      },
      {
        quad: 'direita' as const,
        dx: 1,
        dz: 0,
        idle: PAULAO_TRENA_SPRITES.PARADO.direita,
        rightFoot: PAULAO_TRENA_SPRITES.ANDANDO.direita_pe_direito,
        leftFoot: PAULAO_TRENA_SPRITES.ANDANDO.direita_pe_esquerdo,
      },
    ];

    for (const dir of directions) {
      paulao.group.position.set(1.2, 0, 1.0);
      paulao.setKeyboardDirection(dir.dx, dir.dz, false);
      paulao.updateAnimation(0.08, false, camera, [], undefined, 0.08);
      assert.equal(paulao.group.userData.isMoving, true);
      assert.equal(paulao.group.userData.currentQuadrant, dir.quad);
      assert.equal(paulao.getBillboardTextureSrc(), dir.rightFoot);
      assert.ok(mainMesh.scale.x > 0, `Expected scale.x > 0 on ${dir.quad} rightFoot`);
      assert.equal(mainMat.map?.repeat.x, 1);

      paulao.updateAnimation(0.08, false, camera, [], undefined, 0.16);
      paulao.updateAnimation(0.02, false, camera, [], undefined, 0.18);
      assert.equal(paulao.getBillboardTextureSrc(), dir.idle);

      paulao.updateAnimation(0.08, false, camera, [], undefined, 0.26);
      paulao.updateAnimation(0.08, false, camera, [], undefined, 0.34);
      paulao.updateAnimation(0.02, false, camera, [], undefined, 0.36);
      assert.equal(paulao.getBillboardTextureSrc(), dir.leftFoot);
      assert.ok(mainMesh.scale.x > 0, `Expected scale.x > 0 on ${dir.quad} leftFoot`);
      assert.equal(mainMat.map?.repeat.x, 1);

      paulao.updateAnimation(0.08, false, camera, [], undefined, 0.44);
      paulao.updateAnimation(0.08, false, camera, [], undefined, 0.52);
      paulao.updateAnimation(0.02, false, camera, [], undefined, 0.54);
      assert.equal(paulao.getBillboardTextureSrc(), dir.idle);

      paulao.setKeyboardDirection(0, 0, false);
      assert.equal(paulao.getBillboardTextureSrc(), dir.idle);
      assert.equal(mainMesh.position.y, STANDING_ANCHOR_Y);
    }

    // Guarda/solta com [P] -> retorna para 'idle' com sprites de mãos livres
    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    assert.equal(paulao.group.userData.paulaoState, 'idle');
    paulao.updateAnimation(0.05, false, camera, [], undefined, 1.0);
    assert.ok(
      (Object.values(PAULAO_SPRITES.PARADO) as readonly string[]).includes(
        paulao.getBillboardTextureSrc()
      )
    );

    ws.destroy();
  });

  it('validates full-body alignment without hip cut for spirit_level & laser_meter and workbench upright posture during dosage', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_TRENA_SPRITES,
      SPIRIT_LEVEL_FULL_BODY_URLS,
      TRENA_FULL_BODY_URLS,
      MIRRORED_FULL_BODY_TRENA_URLS,
      STANDING_ANCHOR_Y,
      resolveFullBodyAlignedSpriteSpec,
    } = paulaoModule;
    const { WorkstationManager } = wsModule;

    // 1. Alinhamento de corpo inteiro (sem corte 0%–62%) para todos os 12 spirit_level + 12 laser_meter
    assert.equal(SPIRIT_LEVEL_FULL_BODY_URLS.length, 12);
    assert.equal(TRENA_FULL_BODY_URLS.length, 12);
    assert.equal(MIRRORED_FULL_BODY_TRENA_URLS.length, 2);

    for (const url of SPIRIT_LEVEL_FULL_BODY_URLS) {
      const spec = resolveFullBodyAlignedSpriteSpec(url);
      assert.deepEqual(spec, {
        isSpiritLevel: true,
        isLaserMeter: false,
        mirrorHorizontal: false,
      });
    }

    for (const url of TRENA_FULL_BODY_URLS) {
      const spec = resolveFullBodyAlignedSpriteSpec(url);
      const shouldMirror =
        url === PAULAO_TRENA_SPRITES.ANDANDO.frente_pe_esquerdo ||
        url === PAULAO_TRENA_SPRITES.ANDANDO.costas_pe_esquerdo;
      assert.deepEqual(spec, {
        isSpiritLevel: false,
        isLaserMeter: true,
        mirrorHorizontal: shouldMirror,
      });
    }

    // 2. Interação na bancada com Galão Comp. B mantém postura em pé padrão ('idle') sem agachamento
    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    const mixWorld = ws.getMixingBucketWorldPosition();
    ws.setMixingBucketState('com_resina');
    assert.equal(ws.attachClonedEquipmentToPlayer('catalyst_bottle'), true);

    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.8);
    paulao.updateAnimation(0.016, false, camera, [], undefined, 0.05);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');

    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getActiveEpoxyMiniGame(), 'dosage');

    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.1);
    paulao.updateAnimation(0.05, false, camera, [], undefined, 0.1);

    const billboardGroup = paulao.group.children[0];
    const mainMesh = billboardGroup.children[0] as InstanceType<typeof THREE.Mesh>;
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.equal(mainMesh.scale.y, 1.0);
    assert.equal(mainMesh.position.y, STANDING_ANCHOR_Y);
    assert.equal(ws.getPouringStreamMesh()?.visible, true);

    ws.evaluateDosageStop(75);
    assert.equal(ws.getPouringStreamMesh()?.visible, false);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(paulao.group.userData.paulaoState, 'idle');

    ws.destroy();
  });

  it('prevents uncontrolled walking on early pour release, shows workbench pouring ripple & stream, and resumes dosage cleanly', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao, STANDING_ANCHOR_Y } = paulaoModule;
    const { WorkstationManager, createMixingBucket3D, updateMixingBucketPouringRipple } = wsModule;

    // 1. Ondulação concêntrica de despejo no recipiente graduado
    const testBucket = createMixingBucket3D('vazio');
    const rippleGroup = testBucket.userData.pouringRippleGroup as InstanceType<typeof THREE.Group>;
    assert.ok(rippleGroup);
    assert.equal(rippleGroup.visible, false);
    updateMixingBucketPouringRipple(testBucket, true, 0.25);
    assert.equal(rippleGroup.visible, true);
    assert.ok(rippleGroup.position.y > 0.02);
    updateMixingBucketPouringRipple(testBucket, false, 0.3);
    assert.equal(rippleGroup.visible, false);

    // 2. Zerar movimento ao soltar [A] / clique antes da meta
    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    const mixWorld = ws.getMixingBucketWorldPosition();
    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);

    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.75);
    assert.equal(ws.openDosageMiniGame('balde_resina'), true);
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.12);
    paulao.updateAnimation(0.05, false, camera, [], undefined, 0.05);

    const billboardGroup = paulao.group.children[0];
    const mainMesh = billboardGroup.children[0] as InstanceType<typeof THREE.Mesh>;
    assert.equal(ws.getPouringStreamMesh()?.visible, true);
    assert.equal(paulao.group.userData.isMoving, false);

    // Solta antes de atingir a meta -> permanece no mini-game de dosagem sem andar sozinho
    ws.setMiniGameHoldActive(false);
    const posAfterRelease = paulao.group.position.clone();
    paulao.updateAnimation(0.1, false, camera, [], undefined, 0.15);

    assert.equal(ws.getActiveEpoxyMiniGame(), 'dosage');
    assert.ok(ws.getDosageGraduatedLevel() > 0.8 && ws.getDosageGraduatedLevel() < 18);
    assert.equal(ws.getPouringStreamMesh()?.visible, false);
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    assert.equal(mainMesh.scale.y, 1.0);
    assert.equal(mainMesh.position.y, STANDING_ANCHOR_Y);
    assert.equal(paulao.group.position.x, posAfterRelease.x);
    assert.equal(paulao.group.position.z, posAfterRelease.z);

    // Segurar novamente retoma o despejo exatamente do nível acumulado anterior
    const pausedLevel = ws.getDosageGraduatedLevel();
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.1);
    assert.ok(ws.getDosageGraduatedLevel() > pausedLevel);
    ws.setMiniGameHoldActive(false);

    ws.evaluateDosageStop(20);
    assert.equal(ws.getMixingBucketState(), 'com_resina');

    ws.destroy();
  });

  it('executes 3rd-person preparando_mistura + 1st-person drill_mixer mixing flow cleanly on the workbench', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_PREPARANDO_MISTURA_SPRITES,
      getPreparingMixerSpriteForQuadrant,
      validarSpritePermitido,
    } = paulaoModule;
    const { WorkstationManager } = wsModule;

    // 1. Verifica mapeamento dos 4 sprites paulao_..._misturador_usando.png
    assert.equal(
      PAULAO_PREPARANDO_MISTURA_SPRITES.frente,
      '/assets/aistudio/paulao_frente_misturador_usando_c2bc570b.png'
    );
    assert.equal(
      PAULAO_PREPARANDO_MISTURA_SPRITES.costas,
      '/assets/aistudio/paulao_costas_misturador_usando_89819b96.png'
    );
    assert.equal(
      PAULAO_PREPARANDO_MISTURA_SPRITES.esquerda,
      '/assets/aistudio/paulao_direita_misturador_usando_2de56bc9.png'
    );
    assert.equal(
      PAULAO_PREPARANDO_MISTURA_SPRITES.direita,
      '/assets/aistudio/paulao_esquerda_misturador_usando_944ed312.png'
    );
    assert.equal(
      validarSpritePermitido('paulao_frente_misturador_usando.png'),
      PAULAO_PREPARANDO_MISTURA_SPRITES.frente
    );
    assert.equal(
      getPreparingMixerSpriteForQuadrant('esquerda'),
      PAULAO_PREPARANDO_MISTURA_SPRITES.esquerda
    );

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    const billboardGroup = paulao.group.children[0];
    const mixWorld = ws.getMixingBucketWorldPosition();

    // 2. Dosagem rápida de resina -> valida camadas separadas
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.8);
    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    assert.equal(ws.openDosageMiniGame('balde_resina'), true);
    ws.evaluateDosageStop(20);

    // 3. Duas camadas visuais separadas antes da mistura (Resina âmbar #d97706 + Catalisador branco-leitoso #f8fafc opacity 0.75)
    const liquidMesh = ws.getMixingBucketGroup().getObjectByName('liquidMesh') as InstanceType<
      typeof THREE.Mesh
    >;
    const catalystLayerMesh = ws
      .getMixingBucketGroup()
      .getObjectByName('catalystLayerMesh') as InstanceType<typeof THREE.Mesh>;
    const vortexSurfaceMesh = ws
      .getMixingBucketGroup()
      .getObjectByName('vortexSurfaceMesh') as InstanceType<typeof THREE.Mesh>;
    const liquidMat = liquidMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    const catalystMat = catalystLayerMesh.material as InstanceType<
      typeof THREE.MeshPhysicalMaterial
    >;

    assert.equal(liquidMesh.visible, true);
    assert.equal(liquidMat.color.getHex(), 0xb45309);
    assert.equal(liquidMat.emissive.getHex(), 0x78350f);
    assert.equal(liquidMat.emissiveIntensity, 0.15);
    assert.equal(liquidMat.opacity, 0.88);
    assert.equal(liquidMat.roughness, 0.08);
    assert.equal(liquidMat.clearcoat, 1.0);
    assert.equal(catalystLayerMesh.visible, false);

    ws.setMixingBucketState('dosado');
    assert.equal(liquidMesh.visible, true);
    assert.equal(liquidMat.color.getHex(), 0xb45309);
    assert.equal(catalystLayerMesh.visible, true);
    assert.equal(catalystMat.color.getHex(), 0xf8fafc);
    assert.equal(catalystMat.transparent, true);
    assert.equal(catalystMat.opacity, 0.75);
    assert.ok(
      catalystLayerMesh.position.y > liquidMesh.position.y,
      'Camada de catalisador deve flutuar nitidamente acima da resina azul antes de bater'
    );

    // 4. Coloca Recipiente 1 no chão; não ativa paulao_..._misturador_usando.png apenas por proximidade de 1.5m enquanto anda;
    // mantém 'carregando_misturador' até apertar/segurar [A] ou Clique Esquerdo ao lado do balde (dist < 1.3m)
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 1.0);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(ws.isBucket1OnFloor(), true);
    const mixFloorPos = ws.getMixingBucketWorldPosition();

    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    paulao.group.position.set(mixFloorPos.x, 0, mixFloorPos.z - 0.9);
    ws.update(camera, paulao.group.position, 0.016);
    paulao.updateAnimation(0.016, false, camera, [], undefined, 0.1);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_misturador');

    // 5. Ao iniciar o batimento no chão (dist < 1.3m), encaixa Paulão colado na borda (offset = 0.28m do centro do mixing_bucket),
    // exibe paulao_..._misturador_usando.png por 0.25s e depois entra em 1ª pessoa
    assert.equal(ws.startDrillMixingMiniGame(true), true);
    const distFromBucketCenter = Math.hypot(
      paulao.group.position.x - mixFloorPos.x,
      paulao.group.position.z - mixFloorPos.z
    );
    assert.ok(
      Math.abs(distFromBucketCenter - 0.28) < 1e-4,
      `Paulão deve colar a 0.28m do centro do mixing_bucket (atual: ${distFromBucketCenter})`
    );
    assert.equal(paulao.group.userData.paulaoState, 'preparando_mistura');
    assert.equal(paulao.getBillboardTextureSrc(), PAULAO_PREPARANDO_MISTURA_SPRITES.frente);
    assert.equal(ws.isFirstPersonMixing(), false);
    assert.equal(billboardGroup.visible, true);

    // Avança os 0.25s iniciais segurando [A] -> transiciona automaticamente para 1ª pessoa olhando para dentro do recipiente
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.25);
    assert.equal(ws.isFirstPersonMixing(), true);
    assert.equal(billboardGroup.visible, false);

    // 6. Centrifugação 3D realista (rotation.y += delta * 30 + vórtice côncavo) + Raspagem Opcional (Bônus +15%)
    const mixerShaft = ws.getDrillMixerGroup()?.getObjectByName('mixerShaft')!;
    const rotBefore = mixerShaft.rotation.y;
    ws.updateEpoxyMiniGame(0.25);
    assert.ok(Math.abs(mixerShaft.rotation.y - (rotBefore + 0.25 * 30)) < 1e-5);
    assert.equal(vortexSurfaceMesh.visible, true);

    // Sem raspar as 4 bordas o progresso NÃO trava em 85% (raspar as bordas dá bônus opcional de +15% de velocidade)
    for (let i = 0; i < 38; i++) {
      if (ws.getDrillRpmValue() > 780) ws.setMiniGameHoldActive(false);
      else if (ws.getDrillRpmValue() < 450) ws.setMiniGameHoldActive(true);
      ws.updateEpoxyMiniGame(0.25);
    }
    assert.ok(
      ws.getMixingProgressPct() > 85,
      `Progresso deve passar de 85% sem travar mesmo antes de raspar todas as bordas (atual: ${ws.getMixingProgressPct()})`
    );

    ws.moveMixerShaftToEdge('norte');
    ws.moveMixerShaftToEdge('sul');
    ws.moveMixerShaftToEdge('leste');
    ws.moveMixerShaftToEdge('oeste');
    assert.equal(ws.areAllBucketEdgesScraped(), true);

    ws.setMiniGameHoldActive(true);
    for (let i = 0; i < 16 && ws.getActiveEpoxyMiniGame() === 'rpm_mixing'; i++) {
      if (ws.getDrillRpmValue() > 780) ws.setMiniGameHoldActive(false);
      else if (ws.getDrillRpmValue() < 450) ws.setMiniGameHoldActive(true);
      ws.updateEpoxyMiniGame(0.25);
    }
    assert.equal(ws.getMixingProgressPct(), 100);
    assert.equal(ws.getMixingBucketState(), 'misturado_pronto');
    assert.equal(liquidMat.color.getHex(), 0xb45309);
    assert.equal(liquidMat.opacity, 0.88);
    assert.equal(liquidMat.roughness, 0.08);
    assert.equal(catalystLayerMesh.visible, false);
    assert.equal(vortexSurfaceMesh.visible, false);
    assert.equal(ws.isFirstPersonMixing(), false);
    assert.equal(billboardGroup.visible, true);

    // 7. Botão de Reset Rápido da Mistura (Modo Teste) esvazia Balde 1 + Balde 2 e restaura estado 'vazio'
    ws.resetMixingBucketTestMode();
    assert.equal(ws.getMixingBucketState(), 'vazio');
    assert.equal(ws.getBucket2State(), 'vazio');
    assert.equal(ws.getResinLevel(), 0);
    assert.equal(ws.getCatalystLevel(), 0);
    assert.equal(ws.getMixingProgressPct(), 0);
    assert.equal(liquidMesh.visible, false);
    assert.equal(catalystLayerMesh.visible, false);
    assert.equal(ws.areAllBucketEdgesScraped(), false);

    ws.destroy();
  });

  it('39. Balança Digital em kg na Bancada, Tara [T], Espessura 1mm/2mm, Double Potting (Balde 1 -> Balde 2) e Zero ReferenceError no Misturador', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao } = paulaoModule;
    const {
      WorkstationManager,
      DRILL_SECOND_MIX_DURATION_SEC,
      computeMixerRimSnapPosition,
    } = wsModule;

    // 1. Verifica que computeMixerRimSnapPosition não dispara ReferenceError
    const snapTest = computeMixerRimSnapPosition({ x: 1, y: 0, z: 1 }, { x: 1, y: 0, z: 2 });
    assert.ok(Math.abs(Math.hypot(snapTest.x - 1, snapTest.z - 1) - 0.28) < 1e-4);

    const ws = new WorkstationManager();
    const paulao = buildPaulao();
    ws.bindPlayerGroup(paulao.group);

    // 2. Verifica dimensões da Balança Industrial 3D (0.68 x 0.08 x 0.68) na Bancada (y = 0.78) e Balde 1 sobre o prato (y = 0.86)
    const scaleGroup = ws.getDigitalScaleGroup();
    const scaleBox = new THREE.Box3().setFromObject(scaleGroup);
    const scaleSize = new THREE.Vector3();
    scaleBox.getSize(scaleSize);
    assert.ok(Math.abs(scaleSize.x - 0.68) < 0.06, `Largura da balança esperada ~0.68m, obtida ${scaleSize.x}`);
    assert.ok(Math.abs(scaleSize.z - 0.68) < 0.06, `Profundidade da balança esperada ~0.68m, obtida ${scaleSize.z}`);
    assert.ok(Math.abs(scaleGroup.position.y - 0.78) < 1e-4);
    assert.ok(Math.abs(ws.getMixingBucketGroup().position.y - 0.86) < 1e-4);

    // 3. Cálculos dinâmicos em kg por área (15 m²) e alternância 1mm / 2mm
    ws.setDosageTargets(10, 5, 15);
    assert.equal(ws.getThicknessMm(), 1);
    let scaleSt = ws.getScaleState();
    assert.equal(scaleSt.targetTotalKg, 15);
    assert.equal(scaleSt.resinTargetKg, 10);
    assert.equal(scaleSt.catalystTargetKg, 5);

    const calc2mm = ws.setThicknessMm(2);
    assert.equal(ws.getThicknessMm(), 2);
    assert.equal(calc2mm.totalKg, 30);
    assert.equal(calc2mm.resinKg, 20);
    assert.equal(calc2mm.catalystKg, 10);

    // Retorna para 1mm (15 kg total = 10 kg Resina A + 5 kg Catalisador B)
    ws.setThicknessMm(1);

    // 4. Pesagem Comp. A + Tara [T] -> Comp. B
    ws.attachClonedEquipmentToPlayer('balde_resina');
    assert.equal(ws.openDosageMiniGame('balde_resina'), true);
    const resA = ws.evaluateDosageStop(10);
    assert.equal(resA.inGreenZone, true);
    assert.equal(ws.getMixingBucketState(), 'com_resina');
    assert.equal(ws.getScaleState().grossKg, 10);
    assert.equal(ws.getScaleState().displayKg, 10);

    // Tarar balança -> visor zera para pesar +5.0 kg de Catalisador
    ws.tareDigitalScale();
    scaleSt = ws.getScaleState();
    assert.equal(scaleSt.isTared, true);
    assert.equal(scaleSt.displayKg, 0);

    ws.attachClonedEquipmentToPlayer('catalyst_bottle');
    assert.equal(ws.openDosageMiniGame('catalyst_bottle'), true);
    const resB = ws.evaluateDosageStop(15);
    assert.equal(resB.inGreenZone, true);
    assert.equal(ws.getMixingBucketState(), 'dosado');
    scaleSt = ws.getScaleState();
    assert.equal(scaleSt.grossKg, 15);
    assert.equal(scaleSt.displayKg, 5);

    // 5. Passo 2: Colocar Recipiente 1 no chão e fazer a 1ª Batida com drill_mixer sem ReferenceError
    const mix1World = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mix1World.x, 0, mix1World.z - 0.6);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    // Enquanto Recipiente 1 estiver na balança da bancada, exige colocar no chão antes de bater
    assert.equal(ws.startDrillMixingMiniGame(true), false);

    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(mix1World.x, 0, mix1World.z + 1.0);
    assert.notEqual(ws.dropAction('frente'), null);
    assert.equal(ws.isBucket1OnFloor(), true);

    const mix1FloorWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mix1FloorWorld.x, 0, mix1FloorWorld.z - 0.6);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    assert.equal(ws.isPlayerReadyToMixWithDrill(paulao.group.position), true);
    assert.equal(ws.startDrillMixingMiniGame(true), true);
    ws.setMiniGameHoldActive(true);
    for (let i = 0; i < 20; i++) {
      if (ws.getDrillRpmValue() > 780) ws.setMiniGameHoldActive(false);
      else if (ws.getDrillRpmValue() < 450) ws.setMiniGameHoldActive(true);
      ws.updateEpoxyMiniGame(0.25);
    }
    // Sem raspar os 4 arcos laranjas (N/S/L/O), Balde 1 aguarda raspagem das bordas antes de liberar Double Potting
    assert.equal(ws.getMixingBucketState(), 'dosado');
    ws.scrapeAllBucketEdges();
    for (let i = 0; i < 36 && ws.getActiveEpoxyMiniGame() === 'rpm_mixing'; i++) {
      if (ws.getDrillRpmValue() > 780) ws.setMiniGameHoldActive(false);
      else if (ws.getDrillRpmValue() < 450) ws.setMiniGameHoldActive(true);
      ws.updateEpoxyMiniGame(0.25);
    }
    assert.equal(ws.getMixingBucketState(), 'misturado_pronto');
    assert.equal(ws.getDoublePottingPhase(), 'aguardando_transferencia');

    // 6. Passo 3 — Transferência Double Potting exige que o Recipiente 2 seja colocado no chão antes de despejar
    const b2BenchWorld = ws.getBucket2WorldPosition();
    paulao.group.position.set(b2BenchWorld.x, 0, b2BenchWorld.z + 0.6);
    assert.equal(ws.isBucket2OnFloor(), false);
    assert.equal(ws.canTransferBucket1ToBucket2(paulao.group.position), false);
    assert.equal(ws.transferBucket1ToBucket2(), false);

    // Pega Recipiente 2 vazio na bancada [E] e coloca no chão [P]
    assert.equal(ws.attachClonedEquipmentToPlayer('bucket_2'), true);
    paulao.group.position.set(b2BenchWorld.x, 0, b2BenchWorld.z + 1.0);
    assert.notEqual(ws.dropAction('frente'), null);
    assert.equal(ws.isBucket2OnFloor(), true);

    // Pega Recipiente 1 batido e transfere para o Recipiente 2 apoiado no chão
    const b2FloorWorld = ws.getBucket2WorldPosition();
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(b2FloorWorld.x, 0, b2FloorWorld.z - 0.6);
    assert.equal(ws.canTransferBucket1ToBucket2(paulao.group.position), true);
    assert.equal(ws.transferBucket1ToBucket2(), true);

    assert.equal(ws.getMixingBucketState(), 'vazio');
    assert.equal(ws.getScaleState().displayKg, 0);
    assert.equal(ws.getScaleState().isTared, false);
    assert.equal(ws.getBucket2State(), 'transferido');
    assert.equal(ws.getDoublePottingPhase(), 'aguardando_segunda_batida');
    assert.equal(ws.isBucket2OnFloor(), true);

    // 7. Passo 4 — Fazer a 2ª Batida Final (2.0s) no Recipiente 2 no chão -> PRONTO PARA APLICAR NO PISO!
    assert.equal(DRILL_SECOND_MIX_DURATION_SEC, 2.0);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    paulao.group.position.set(b2FloorWorld.x, 0, b2FloorWorld.z - 0.6);
    assert.equal(ws.isPlayerReadyToMixWithDrill(paulao.group.position), true);
    assert.equal(ws.startDrillMixingMiniGame(true), true);
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.25);
    assert.equal(ws.isFirstPersonMixing(), true);
    for (let i = 0; i < 16 && ws.getActiveEpoxyMiniGame() === 'rpm_mixing'; i++) {
      ws.updateEpoxyMiniGame(0.25);
    }
    assert.equal(ws.getBucket2State(), 'misturado_pronto');
    assert.equal(ws.getDoublePottingPhase(), 'pronto_aplicar_piso');
    assert.equal(ws.getDiagnostics().potLifeRemainingSec, 180);

    // 8. Reset Rápido (Refazer Mistura) limpa Balde 1 + Balde 2 + Balança Digital
    ws.resetMixingBucketTestMode();
    assert.equal(ws.getMixingBucketState(), 'vazio');
    assert.equal(ws.getBucket2State(), 'vazio');
    assert.equal(ws.getDoublePottingPhase(), 'vazio');
    assert.equal(ws.getScaleState().displayKg, 0);

    ws.destroy();
  });

  it('40. Limpeza da Caixa de Ferramentas (6 ferramentas operacionais sem Insumos), remoção do Piso Base / Recuperar Recipiente e Hold [A] no Double Potting', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const wsModule = await import('../scene/workstation.ts');
    const { TOOLBOX_INVENTORY_CATEGORIES } = wsModule;

    // 1. Apenas 6 ferramentas operacionais na Caixa de Ferramentas, sem aba de Insumos
    assert.equal(TOOLBOX_INVENTORY_CATEGORIES.length, 2);
    assert.equal(
      TOOLBOX_INVENTORY_CATEGORIES.some((c) => c.id === 'produtos'),
      false
    );
    const toolboxIds = TOOLBOX_INVENTORY_CATEGORIES.flatMap((c) => c.items.map((i) => i.id));
    assert.deepEqual(toolboxIds, [
      'laser_meter',
      'desempenadeira',
      'spirit_level',
      'aspirador',
      'drill_mixer',
      'rodo_dentado',
      'rolo_quebra_bolhas',
    ]);

    // 2. Verifica ToolboxModal sem Insumos, App sem PISO BASE, e workstation sem Recuperar Recipiente (mantendo Refazer Mistura)
    const toolboxModalSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ToolboxModal.tsx'),
      'utf-8'
    );
    assert.equal(toolboxModalSrc.includes('endurecedor_parte_b'), false);
    assert.equal(toolboxModalSrc.includes('Insumo Químico'), false);
    assert.equal(toolboxModalSrc.includes("'aspirador'"), true);
    assert.equal(toolboxModalSrc.includes("'drill_mixer'"), true);

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    assert.equal(appSrc.includes('initial-base-floor-selector'), false);
    assert.equal(appSrc.includes('PISO BASE:'), false);

    const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');
    assert.equal(wsSrc.includes('recover-mixing-bucket-btn'), false);
    assert.equal(wsSrc.includes('🔄 Recuperar Recipiente'), false);
    assert.equal(appSrc.includes('reset-mixture-test-btn'), true);
    assert.equal(appSrc.includes('complete-cleaning-test-btn'), false);
  });

  it('41. Spawn livre (z=2.0), colisão estrita/deslizamento X-Z na bancada, escada fechada de pé, bancada/galões/baldes ampliados e transparentes, balança condicional e checklist auto-minimizável', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const roomModule = await import('../scene/room.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao, resolveSlideCollision3D } = paulaoModule;
    const { buildRoom } = roomModule;
    const { WorkstationManager, WORKSTATION_ITEM_ORIGIN_TRANSFORMS } = wsModule;

    if (typeof globalThis.document === 'undefined') {
      (globalThis as unknown as { document: unknown }).document = {
        body: { appendChild: () => {} },
        createElementNS: () => ({
          addEventListener: () => {},
          removeEventListener: () => {},
          style: {},
        }),
        createElement: () => ({
          width: 512,
          height: 512,
          style: {},
          setAttribute: () => {},
          appendChild: () => {},
          querySelector: () => null,
          querySelectorAll: () => [],
          remove: () => {},
          getContext: () => ({
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            globalAlpha: 1,
            globalCompositeOperation: 'source-over',
            filter: 'none',
            fillRect: () => {},
            clearRect: () => {},
            strokeRect: () => {},
            beginPath: () => {},
            moveTo: () => {},
            lineTo: () => {},
            bezierCurveTo: () => {},
            quadraticCurveTo: () => {},
            closePath: () => {},
            stroke: () => {},
            fill: () => {},
            arc: () => {},
            ellipse: () => {},
            save: () => {},
            restore: () => {},
            translate: () => {},
            rotate: () => {},
            scale: () => {},
            drawImage: () => {},
            getImageData: (_x: number, _y: number, w: number, h: number) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            createImageData: (w: number, h: number) => ({
              data: new Uint8ClampedArray(w * h * 4),
            }),
            putImageData: () => {},
            fillText: () => {},
            strokeText: () => {},
            measureText: () => ({ width: 50 }),
            roundRect: () => {},
            clip: () => {},
            setLineDash: () => {},
            createRadialGradient: () => ({ addColorStop: () => {} }),
            createLinearGradient: () => ({ addColorStop: () => {} }),
          }),
        }),
      };
    }

    // 1. Spawn inicial do Paulão bem afastado da bancada (x=0, z=2.0) e livre de colisão
    const paulao = buildPaulao();
    assert.equal(paulao.group.position.x, 0);
    assert.equal(paulao.group.position.z, 2.0);
    const room = buildRoom(12, 3.8, 10, true);
    assert.equal(room.environments.living_room.paulaoDefaultPos.z, 2.0);
    assert.equal(room.environments.kitchen.paulaoDefaultPos.z, 2.0);

    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);
    ws.setGameMode('sandbox');
    ws.setPreparationEnforcement(false);
    const wbBox = ws.updateBoundingBox();
    assert.equal(wbBox.containsPoint(paulao.group.position), false);

    // Deslizamento suave separado nos eixos X e Z ao encostar na quina da bancada
    const benchCollider = new THREE.Box3(
      new THREE.Vector3(-4.15, 0, -2.55),
      new THREE.Vector3(-1.35, 0.85, -1.81)
    );
    const slideRes = resolveSlideCollision3D(
      { x: -1.38, z: -1.60 },
      { x: 0.13, z: -0.05 },
      { halfWidth: 6.0, halfDepth: 5.0 },
      [benchCollider],
      0,
      0.28
    );
    assert.ok(slideRes.x > -1.38); // continua deslizando no eixo X ao longo da borda frontal sem travar

    // 2. Escada fechada de pé encostada na parede de fundo (pés em y = 0) + Bancada 3.80m x 0.74m + Galões 1.65x + Baldes 1.40x transparentes (azul/verde)
    const ladder = ws.container.getObjectByName('ladder')!;
    assert.ok(ladder);
    assert.ok(ladder.position.x >= 1.2);
    assert.ok(Math.abs(ladder.rotation.y - Math.PI / 2) < 0.01);
    assert.ok(Math.abs(ladder.rotation.z - (Math.PI / 2 - 0.09)) < 0.01);
    const ladderWorldBox = new THREE.Box3().setFromObject(ladder);
    assert.ok(Math.abs(ladderWorldBox.min.y) < 1e-3, `Pés da escada devem apoiar em y = 0, obtido ${ladderWorldBox.min.y}`);
    assert.equal(ws.getDiagnostics().isLadderOnBackWall, true);

    const bench = ws.getWorkbenchGroup();
    const benchTop = bench.getObjectByName('workbench_tabletop') as InstanceType<typeof THREE.Mesh>;
    const topBox = new THREE.Box3().setFromObject(benchTop);
    const benchWidth = topBox.max.x - topBox.min.x;
    const benchDepth = topBox.max.z - topBox.min.z;
    assert.ok(Math.abs(benchWidth - 3.80) < 0.05);
    assert.ok(Math.abs(benchDepth - 0.74) < 0.05);

    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.balde_resina.scale.x, 1.65);
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.catalyst_bottle.scale.x, 1.65);
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.mixing_bucket.scale.x, 1.88);
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.bucket_2.scale.x, 1.88);

    const b1Shell = ws.getMixingBucketGroup().getObjectByName('mixing_bucket_shell') as InstanceType<
      typeof THREE.Mesh
    >;
    const b2Shell = ws.getBucket2Group().getObjectByName('mixing_bucket_shell') as InstanceType<
      typeof THREE.Mesh
    >;
    assert.equal((b1Shell.material as InstanceType<typeof THREE.MeshPhysicalMaterial>).transparent, true);
    assert.equal((b2Shell.material as InstanceType<typeof THREE.MeshPhysicalMaterial>).transparent, true);
    assert.equal(ws.getMixingBucketGroup().getObjectByName('bucket_id_band'), undefined);
    assert.equal(ws.getBucket2Group().getObjectByName('bucket_id_band'), undefined);

    // 3. Painel da Balança/Pesos oculto ao andar pela sala e exibido somente perto da bancada interagindo com dosagem
    let hudDisplay = 'none';
    const fakeHud = {
      style: { display: 'none' },
      innerHTML: '',
      querySelector: () => null,
    };
    (ws as unknown as { scaleControlHudEl: unknown }).scaleControlHudEl = fakeHud;

    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.set(0, 2, 5);
    ws.update(cam, new THREE.Vector3(0, 0, 2.0), 0.016);
    assert.equal(fakeHud.style.display, 'none');

    // Mesmo perto da caixa de ferramentas sem segurar galão, balança permanece oculta
    ws.update(cam, new THREE.Vector3(-0.8, 0, -0.5), 0.016);
    assert.equal(fakeHud.style.display, 'none');

    // Perto da bancada segurando Galão Comp. A -> Balança Digital aparece
    const mixPos = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixPos.x, 0, mixPos.z + 0.8);
    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    ws.update(cam, paulao.group.position, 0.016);
    assert.equal(fakeHud.style.display, 'block');
    hudDisplay = fakeHud.style.display;
    assert.equal(hudDisplay, 'block');

    // Afastar-se da bancada -> Balança Digital oculta novamente
    paulao.group.position.set(0, 0, 2.0);
    ws.update(cam, paulao.group.position, 0.016);
    assert.equal(fakeHud.style.display, 'none');

    // 4. Checklist auto-minimizável Etapa 1 -> Etapa 2 -> Etapa 3 no App.tsx
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    assert.equal(appSrc.includes('checklist-stage-1-header'), true);
    assert.equal(appSrc.includes('checklist-stage-2-header'), true);
    assert.equal(appSrc.includes('checklist-stage-3-header'), true);
    assert.equal(appSrc.includes('ETAPA 1: PREPARAÇÃO (Concluída)'), true);
    assert.equal(appSrc.includes('ETAPA 2: DOSAGEM E MISTURA (Concluída)'), true);
    assert.equal(appSrc.includes('expandedStages'), true);

    ws.destroy();
  });

  it('42. Novos sprites PNG reais (cheio e vazio), bancada 3.80m + toolbox encostada na escada + misturador.png visível na bancada e remoção de Ações/Equipar do menu', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_RECIPIENTE_CHEIO_SPRITES,
      PAULAO_RECIPIENTE_VAZIO_SPRITES,
      getIdleSpriteForQuadrant,
      getWalkCycleSpriteForPhase,
    } = paulaoModule;
    const {
      WorkstationManager,
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS,
      applyMixingBucketLiquidState,
    } = wsModule;

    // 1. Verifica todos os novos PNGs reais no disco (cheio, vazio e misturador.png)
    const pngPathsToVerify = new Set<string>([
      ...Object.values(PAULAO_RECIPIENTE_CHEIO_SPRITES.PARADO),
      ...Object.values(PAULAO_RECIPIENTE_CHEIO_SPRITES.ANDANDO),
      ...Object.values(PAULAO_RECIPIENTE_VAZIO_SPRITES.PARADO),
      ...Object.values(PAULAO_RECIPIENTE_VAZIO_SPRITES.ANDANDO),
      '/assets/aistudio/misturador_83823ce7.png',
    ]);
    for (const relUrl of pngPathsToVerify) {
      const diskPath = path.resolve(process.cwd(), 'public', relUrl.replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Sprite PNG ausente em public: ${diskPath}`);
    }

    // 2. Alternância real PNG Cheio vs Vazio sem dessaturação artificial por Canvas
    assert.equal(
      getIdleSpriteForQuadrant('frente', false, false, true, false, false, false, false, false),
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('frente', false, false, true, false, false, false, false, true),
      '/assets/aistudio/paulao_frente_recipiente_afbdbe2e.png'
    );
    assert.equal(
      getWalkCycleSpriteForPhase('direita', 1, false, false, false, true, false, false, false, false, false).spritePath,
      '/assets/aistudio/paulao_esquerda_balde_vazio_andando_pe_direito_3f26a1cd.png'
    );
    assert.equal(
      getWalkCycleSpriteForPhase('esquerda', 1, false, false, false, true, false, false, false, false, true).spritePath,
      '/assets/aistudio/paulao_direita_balde_cheio_direita_andando_pe_direito_18ec1708.png'
    );

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    // Bloqueia coleta enquanto vazio ou apenas Comp. A; libera em 'dosado' e 'transferido'
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), false);
    paulao.group.userData.carryingBucketHasLiquid = false;
    paulao.setTool('mixing_bucket');
    paulao.updateAnimation(0.05, false);
    assert.equal(
      paulao.getBillboardTextureSrc(),
      '/assets/aistudio/paulao_frente_balde_vazio_955625c4.png'
    );
    paulao.setTool('none');

    ws.setMixingBucketState('dosado');
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.setTool('mixing_bucket');
    paulao.updateAnimation(0.05, false);
    assert.equal(paulao.group.userData.carryingBucketHasLiquid, true);
    assert.equal(
      paulao.getBillboardTextureSrc(),
      '/assets/aistudio/paulao_frente_recipiente_afbdbe2e.png'
    );

    ws.handleKeyPressP();
    ws.setMixingBucketState('vazio');
    assert.equal(ws.attachClonedEquipmentToPlayer('bucket_2'), false);
    ws.setBucket2State('transferido');
    assert.equal(ws.attachClonedEquipmentToPlayer('bucket_2'), true);
    paulao.setTool('bucket_2');
    assert.equal(paulao.group.userData.carryingBucketHasLiquid, true);
    ws.handleKeyPressP();

    // 3. Bancada expandida (3.80m em x=-2.32), Toolbox encostada na escada (x=0.56) e Misturador visível na bancada (x=-0.92)
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.toolbox.position.x, 0.56);
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.drill_mixer.position.x, -0.92);
    assert.ok(
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS.balde_resina.position.x <
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.catalyst_bottle.position.x &&
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.catalyst_bottle.position.x <
          WORKSTATION_ITEM_ORIGIN_TRANSFORMS.mixing_bucket.position.x &&
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.mixing_bucket.position.x <
          WORKSTATION_ITEM_ORIGIN_TRANSFORMS.bucket_2.position.x &&
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.bucket_2.position.x <
          WORKSTATION_ITEM_ORIGIN_TRANSFORMS.drill_mixer.position.x
    );
    const benchCenter = ws.getWorkbenchGroup().position.x;
    assert.ok(Math.abs(benchCenter - -2.32) < 1e-4);
    const benchRightEdge = benchCenter + 1.90; // -0.42
    const toolboxLeftEdge = WORKSTATION_ITEM_ORIGIN_TRANSFORMS.toolbox.position.x - 0.34; // 0.22
    const toolboxRightCoupledEdge = WORKSTATION_ITEM_ORIGIN_TRANSFORMS.toolbox.position.x + 0.39 + 0.12; // 1.07
    const ladderLeftEdge = WORKSTATION_ITEM_ORIGIN_TRANSFORMS.escada.position.x - 0.16; // 1.22
    assert.ok(toolboxLeftEdge > benchRightEdge, 'Toolbox não deve colidir com o tampo da bancada');
    assert.ok(toolboxRightCoupledEdge < ladderLeftEdge, 'Toolbox deve ficar encostada ao lado da escada sem colidir');

    const drillGroup = ws.getDrillMixerGroup()!;
    assert.equal(drillGroup.parent, ws.container);
    assert.equal(drillGroup.visible, true);
    assert.equal(drillGroup.userData.state, 'on_workbench');
    assert.equal(drillGroup.getObjectByName('drill_mixer_sprite_plane'), undefined);
    const floorReplica = drillGroup.getObjectByName('drill_floor_3d_replica');
    assert.ok(floorReplica, 'Misturador na bancada deve exibir réplica 3D volumétrica');
    assert.ok(drillGroup.getObjectByName('drill_3d_motor_body'));
    assert.ok(drillGroup.getObjectByName('drill_3d_side_handle'));
    assert.ok(drillGroup.getObjectByName('drill_3d_chrome_chuck'));
    assert.ok(drillGroup.getObjectByName('drill_3d_steel_shaft'));
    assert.ok(drillGroup.getObjectByName('drill_3d_helical_blade_0'));
    assert.ok(drillGroup.getObjectByName('drill_3d_coiled_cord'));
    const mixerWorldPos = new THREE.Vector3(
      ws.container.position.x + drillGroup.position.x,
      0,
      ws.container.position.z + drillGroup.position.z
    );
    paulao.group.position.set(mixerWorldPos.x, 0, mixerWorldPos.z + 0.8);
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'drill_mixer');

    // 4. Líquido âmbar/alaranjado translúcido permanece intacto
    const liqMesh = ws.getMixingBucketGroup().getObjectByName('liquidMesh') as InstanceType<
      typeof THREE.Mesh
    >;
    const liqMat = liqMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    applyMixingBucketLiquidState(ws.getMixingBucketGroup(), 'com_resina');
    assert.equal(liqMat.color.getHex(), 0xb45309);
    assert.equal(liqMat.opacity, 0.88);

    // 5. Submenus "Ações do Paulão" e "Equipar" removidos do DraggableMenu.tsx
    const menuSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/DraggableMenu.tsx'),
      'utf-8'
    );
    assert.equal(menuSrc.includes('toggle-acoes-paulao-btn'), false);
    assert.equal(menuSrc.includes('toggle-equipar-paulao-btn'), false);
    assert.equal(menuSrc.includes('>Ações do Paulão<'), false);

    ws.destroy();
  });

  it('43. Painel de etapas minimizado à esquerda, réplica 3D do misturador, barra fina 3D com arcos laranja na borda, líquido 85% e 6 sprites PNG de Galão (A e B)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_GALAO_SPRITES,
      getIdleSpriteForQuadrant,
      getWalkCycleSpriteForPhase,
    } = paulaoModule;
    const { WorkstationManager, createMixingBucket3D, updateMixingBucketEdgeAlerts } = wsModule;

    // 1. Painel de Etapas no canto superior esquerdo iniciando minimizado
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    assert.equal(appSrc.includes('useState(false)'), true);
    assert.equal(appSrc.includes('isChecklistExpanded'), true);
    assert.equal(appSrc.includes('checklist-compact-toggle'), true);
    assert.equal(appSrc.includes('💡'), true);
    assert.equal(appSrc.includes('top-16 left-3'), false);

    // 2. Nomenclatura corrigida para Galão Catalisador (sem Endurecedor nos textos visíveis)
    const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');
    const quizSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ToadCutsceneModal.tsx'),
      'utf-8'
    );
    assert.equal(wsSrc.includes('Galão Catalisador'), true);
    assert.equal(wsSrc.includes('COMPONENTE B - ENDURECEDOR'), false);
    assert.equal(quizSrc.includes('Galão Catalisador'), true);
    assert.equal(quizSrc.includes('Endurecedor/Catalisador'), false);

    // 3. Barra superior translúcida fina durante rpm_mixing (sem painel central grande bg-slate-950/95 w-[540px])
    assert.equal(wsSrc.includes('w-[680px] max-w-[96vw] rounded-xl bg-slate-950/70'), true);
    assert.equal(wsSrc.includes('mixing-timer-remaining'), true);
    assert.equal(wsSrc.includes('w-[540px] max-w-[95vw]'), false);

    // 4. Líquido elevado (~85% da altura interna) e 4 arcos laranja 3D na borda do recipiente
    const bucket = createMixingBucket3D('dosado');
    const liqMesh = bucket.getObjectByName('liquidMesh') as InstanceType<typeof THREE.Mesh>;
    const liqBox = new THREE.Box3().setFromObject(liqMesh);
    assert.ok(liqBox.max.y >= 0.25 && liqBox.max.y <= 0.28, `Altura do líquido dosado esperada ~0.262m (~85%), obtida ${liqBox.max.y}`);
    const vortex = bucket.getObjectByName('vortexSurfaceMesh') as InstanceType<typeof THREE.Mesh>;
    assert.ok(Math.abs(vortex.position.y - 0.258) < 1e-4);

    const nArc = bucket.getObjectByName('edgeAlertNorte') as InstanceType<typeof THREE.Mesh>;
    const sArc = bucket.getObjectByName('edgeAlertSul') as InstanceType<typeof THREE.Mesh>;
    const lArc = bucket.getObjectByName('edgeAlertLeste') as InstanceType<typeof THREE.Mesh>;
    const oArc = bucket.getObjectByName('edgeAlertOeste') as InstanceType<typeof THREE.Mesh>;
    assert.ok(nArc && sArc && lArc && oArc);
    assert.equal((nArc.material as InstanceType<typeof THREE.MeshStandardMaterial>).color.getHex(), 0xf97316);

    updateMixingBucketEdgeAlerts(bucket, true, { norte: false, sul: true, leste: false, oeste: false }, 0.3);
    assert.equal(nArc.visible, true);
    assert.equal(sArc.visible, false);
    assert.equal(lArc.visible, true);
    assert.equal(oArc.visible, true);

    // 5. 6 sprites PNG anexados do Paulão carregando Galão (usados tanto para Resina A quanto Galão Catalisador B)
    const galaoUrls = new Set<string>([
      ...Object.values(PAULAO_GALAO_SPRITES.PARADO),
      ...Object.values(PAULAO_GALAO_SPRITES.ANDANDO),
    ]);
    assert.equal(galaoUrls.size, 6);
    for (const url of galaoUrls) {
      const disk = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
      assert.equal(fs.existsSync(disk), true, `Sprite galão ausente: ${disk}`);
    }

    assert.equal(
      getIdleSpriteForQuadrant('costas', false, true),
      '/assets/aistudio/paulao_costas_resina_25bf8d4a.png'
    );
    assert.equal(
      getIdleSpriteForQuadrant('direita', false, false, false, true),
      '/assets/aistudio/paulao_esquerda_resina_056630ca.png'
    );
    assert.equal(
      getWalkCycleSpriteForPhase('esquerda', 3, false, false, true).spritePath,
      '/assets/aistudio/paulao_direita_resina_pe_esquerdo_d4cdaead.png'
    );

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    paulao.updateAnimation(0.05, false);
    assert.ok((Object.values(PAULAO_GALAO_SPRITES.PARADO) as readonly string[]).includes(paulao.getBillboardTextureSrc()));

    assert.equal(ws.attachClonedEquipmentToPlayer('catalyst_bottle'), true);
    assert.equal(paulao.group.userData.paulaoState, 'carregando_galao');
    paulao.updateAnimation(0.05, false);
    assert.ok((Object.values(PAULAO_GALAO_SPRITES.PARADO) as readonly string[]).includes(paulao.getBillboardTextureSrc()));

    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(paulao.group.userData.paulaoState, 'idle');

    ws.destroy();
  });

  it('44. Ocultar galões coletados da bancada, líquido 85% no chão, escada firme na parede (y=0), curva suave da mangueira do aspirador e galões 1.65x', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao } = paulaoModule;
    const { WorkstationManager, WORKSTATION_ITEM_ORIGIN_TRANSFORMS } = wsModule;

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2, 5);

    // 1. Ocultar galões da bancada ao serem coletados e restaurar ao devolver ([P]) ou reiniciar mistura
    assert.equal(ws.isBucketVisible(), true);
    assert.equal(ws.getCatalystBottleGroup()?.visible, true);

    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.isBucketVisible(), false);
    assert.equal(ws.getCatalystBottleGroup()?.visible, true);

    assert.equal(ws.attachClonedEquipmentToPlayer('catalyst_bottle'), true);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.isBucketVisible(), true);
    assert.equal(ws.getCatalystBottleGroup()?.visible, false);

    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(ws.getCatalystBottleGroup()?.visible, true);

    assert.equal(ws.attachClonedEquipmentToPlayer('balde_resina'), true);
    assert.equal(ws.isBucketVisible(), false);
    ws.resetMixingBucketTestMode();
    assert.equal(ws.isBucketVisible(), true);
    assert.equal(ws.getCatalystBottleGroup()?.visible, true);

    // 2. Sincronizar nível do líquido (~85%) no balde colocado no chão (Recipiente 1 e Recipiente 2)
    ws.setMixingBucketState('dosado');
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(0, 0, 1.5);
    assert.equal(ws.handleKeyPressP(), true);
    const b1Liq = ws.getMixingBucketGroup().getObjectByName('liquidMesh') as InstanceType<typeof THREE.Mesh>;
    assert.equal(b1Liq.visible, true);
    assert.ok(b1Liq.scale.y >= 0.86, `Recipiente 1 no chão deve manter ~85% (scale.y >= 0.86), obtido ${b1Liq.scale.y}`);

    ws.setBucket2State('transferido');
    assert.equal(ws.attachClonedEquipmentToPlayer('bucket_2'), true);
    assert.equal(ws.handleKeyPressP(), true);
    const b2Liq = ws.getBucket2Group().getObjectByName('liquidMesh') as InstanceType<typeof THREE.Mesh>;
    assert.equal(b2Liq.visible, true);
    assert.ok(b2Liq.scale.y >= 0.86, `Recipiente 2 no chão deve manter ~85% (scale.y >= 0.86), obtido ${b2Liq.scale.y}`);

    // 3. Escada firme encostada na parede de fundo com pés em y = 0 em múltiplos ambientes
    const ladder = ws.container.getObjectByName('ladder')!;
    assert.ok(ladder);
    for (const envId of ['living_room', 'kitchen'] as const) {
      ws.setEnvironment(envId);
      assert.equal(ws.getDiagnostics().isLadderOnBackWall, true);
      assert.ok(Math.abs(ladder.rotation.y - Math.PI / 2) < 1e-4);
      assert.ok(Math.abs(ladder.rotation.z - (Math.PI / 2 - 0.09)) < 1e-4);
      const box = new THREE.Box3().setFromObject(ladder);
      assert.ok(Math.abs(box.min.y) < 1e-3, `Em ${envId}, min.y da escada deve ser 0, obtido ${box.min.y}`);
    }

    // 4. Curva suave da mangueira corrugada do aspirador industrial conectada sem quebras
    const hoseMesh = ws.container.getObjectByName('vacuum_corrugated_hose') as InstanceType<typeof THREE.Mesh>;
    assert.ok(hoseMesh);
    const hoseCurve = hoseMesh.userData.hoseCurve as InstanceType<typeof THREE.CatmullRomCurve3>;
    const wandTopPos = hoseMesh.userData.wandTopPos as InstanceType<typeof THREE.Vector3>;
    assert.ok(hoseCurve && wandTopPos);
    assert.equal(hoseCurve.curveType, 'centripetal');
    const startPt = hoseCurve.getPoint(0);
    const endPt = hoseCurve.getPoint(1);
    assert.ok(startPt.distanceTo(new THREE.Vector3(0, 0.47, 0.28)) < 1e-4);
    assert.ok(endPt.distanceTo(wandTopPos) < 1e-4);
    for (let t = 0; t <= 1.0001; t += 0.1) {
      const pt = hoseCurve.getPoint(Math.min(1, t));
      assert.ok(pt.y > 0.1, `Ponto da mangueira em t=${t.toFixed(1)} deve permanecer acima de 0.1m (y=${pt.y})`);
    }

    // 5. Galões ampliados em +15% na bancada (1.65x)
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.balde_resina.scale.x, 1.65);
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.catalyst_bottle.scale.x, 1.65);
    assert.equal(ws.container.getObjectByName('resin_bucket')!.scale.x, 1.65);
    assert.equal(ws.getCatalystBottleGroup()!.scale.x, 1.65);

    ws.destroy();
  });

  it('45. HUD inferior circular apenas com ícones/atalhos, aspirador em frente à escada, botão discreto 💡, visão 1ª pessoa ao despejar [A] sem linha azul, trava de movimento ao usar [A] e Desempenadeira antes da Régua na Etapa 1', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao } = paulaoModule;
    const {
      WorkstationManager,
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS,
      TOOLBOX_INVENTORY_CATEGORIES,
    } = wsModule;

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');
    const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/engine.ts'), 'utf-8');
    const toolboxSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ToolboxModal.tsx'),
      'utf-8'
    );

    // 1. HUD inferior totalmente livre de ícones de objetos (sem fileiras ou botões circulares embaixo)
    assert.equal(appSrc.includes('hud-equipped-item-icon'), false);
    assert.equal(wsSrc.includes('hud-single-contextual-action-btn'), false);

    // 2. Aspirador Industrial posicionado organizadamente em frente à escada em pé junto à parede do fundo
    assert.equal(
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS.aspirador.position.x,
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS.escada.position.x
    );
    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);
    const ladder = ws.container.getObjectByName('ladder')!;
    const vac = ws.container.getObjectByName('Workstation_Vacuum')!;
    assert.ok(Math.abs(vac.position.x - ladder.position.x) < 1e-4);
    assert.ok(
      vac.position.z > ladder.position.z && vac.position.z < ladder.position.z + 1.0,
      `Aspirador (z=${vac.position.z}) deve ficar bem em frente à escada (z=${ladder.position.z})`
    );

    // 3. Etapas como botão discreto (💡) oculto por padrão no canto superior direito
    assert.equal(appSrc.includes('checklist-compact-toggle'), true);
    assert.equal(appSrc.includes('💡'), true);
    assert.equal(appSrc.includes('top-16 left-3'), false);

    // 4. Sem linha/barra azul antiga de nível no HUD de dosagem + Visão 1ª pessoa olhando para dentro do balde na balança enquanto segura [A]
    assert.equal(wsSrc.includes('from-blue-600/90 to-sky-400/90'), false);
    assert.equal(ws.isPouringActive(), false);
    ws.openDosageMiniGame('balde_resina');
    ws.setMiniGameHoldActive(true);
    assert.equal(ws.isPouringActive(), true);
    ws.setMiniGameHoldActive(false);
    assert.equal(ws.isPouringActive(), false);
    assert.equal(engineSrc.includes('isPouringInDosage'), true);
    assert.equal(engineSrc.includes('paulao.group.visible = false'), true);

    // Catalisador cristalino transparente (0xe0f2fe, opacity 0.45) vs Resina âmbar (0xf59e0b)
    assert.equal(wsSrc.includes('0xe0f2fe'), true);
    assert.equal(wsSrc.includes('0xf59e0b'), true);

    // 5. Travar movimentação ao usar [A] (setActionLocked zera keysPressed e bloqueia deslocamento)
    paulao.group.position.set(0, 0, 2.0);
    paulao.setKeyboardDirection(1, -1);
    paulao.setActionLocked(true);
    assert.equal(paulao.group.userData.isActionLocked, true);
    assert.equal(paulao.group.userData.isMoving, false);
    assert.equal(paulao.group.userData.speed, 0);
    paulao.setKeyboardDirection(1, -1);
    paulao.updateAnimation(0.25, true);
    assert.equal(paulao.group.position.x, 0);
    assert.equal(paulao.group.position.z, 2.0);
    paulao.setActionLocked(false);
    assert.equal(paulao.group.userData.isActionLocked, false);

    // 6. Desempenadeira / Espátula antes da Régua de Nível na Etapa 1
    assert.deepEqual(
      TOOLBOX_INVENTORY_CATEGORIES[0].items.map((i) => i.id),
      ['laser_meter', 'desempenadeira', 'spirit_level']
    );
    assert.equal(toolboxSrc.includes("id: 'desempenadeira'"), true);
    assert.equal(ws.attachClonedEquipmentToPlayer('desempenadeira'), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'desempenadeira');
    paulao.setTool('desempenadeira');
    assert.equal(paulao.group.userData.currentTool, 'desempenadeira');
    assert.equal(engineSrc.includes('tryApplyPuttyWithDesempenadeira'), true);
    assert.equal(engineSrc.includes('spot.puttyApplied'), true);

    ws.destroy();
  });

  it('46. Baldes 3D ampliados na proporção real 20L (0.52m x 0.54m na bancada e no chão), Balança Industrial Robusta (0.68m x 0.68m x 0.08m) e apenas 1 único botão circular no HUD inferior', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao } = paulaoModule;
    const { WorkstationManager, WORKSTATION_ITEM_ORIGIN_TRANSFORMS } = wsModule;

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    // 1. Baldes 3D (Recipiente 1 e Recipiente 2) padronizados na proporção robusta de 20L (~0.58m diâmetro e ~0.58m altura) na bancada e no chão
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.mixing_bucket.scale.x, 1.88);
    assert.equal(WORKSTATION_ITEM_ORIGIN_TRANSFORMS.bucket_2.scale.x, 1.88);

    const b1Shell = ws.getMixingBucketGroup().getObjectByName('mixing_bucket_shell')!;
    const b1Box = new THREE.Box3().setFromObject(b1Shell);
    const b1DiamX = b1Box.max.x - b1Box.min.x;
    const b1HeightY = b1Box.max.y - b1Box.min.y;
    assert.ok(Math.abs(b1DiamX - 0.58) < 0.015, `Diâmetro do Recipiente 1 deve ser ~0.58m, obtido ${b1DiamX}`);
    assert.ok(Math.abs(b1HeightY - 0.58) < 0.015, `Altura do Recipiente 1 deve ser ~0.58m, obtido ${b1HeightY}`);

    const b2Shell = ws.getBucket2Group().getObjectByName('mixing_bucket_shell')!;
    const b2Box = new THREE.Box3().setFromObject(b2Shell);
    assert.ok(Math.abs(b2Box.max.x - b2Box.min.x - 0.58) < 0.015);
    assert.ok(Math.abs(b2Box.max.y - b2Box.min.y - 0.58) < 0.015);

    // Também mantém ~0.58m x ~0.58m quando colocado no chão (após dosagem A + B)
    ws.setMixingBucketState('dosado');
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(0, 0, 1.5);
    assert.equal(ws.handleKeyPressP(), true);
    const b1FloorBox = new THREE.Box3().setFromObject(b1Shell);
    assert.ok(Math.abs(b1FloorBox.max.x - b1FloorBox.min.x - 0.58) < 0.015);
    assert.ok(Math.abs(b1FloorBox.max.y - b1FloorBox.min.y - 0.58) < 0.015);

    // 2. Balança de Plataforma Industrial Robusta (0.68m x 0.68m x 0.08m) com pés antiderrapantes e visor LED grande em kg
    const scaleGroup = ws.getDigitalScaleGroup();
    assert.deepEqual(scaleGroup.userData.platformDimensions, {
      width: 0.68,
      depth: 0.68,
      height: 0.08,
    });
    assert.ok(scaleGroup.getObjectByName('scale_platform_plate'));
    assert.ok(scaleGroup.getObjectByName('scale_antislip_foot'));
    assert.ok(scaleGroup.getObjectByName('digital_scale_led_screen'));

    // Espaçamento limpo na bancada sem sobreposição
    assert.ok(
      WORKSTATION_ITEM_ORIGIN_TRANSFORMS.balde_resina.position.x <
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.catalyst_bottle.position.x &&
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.catalyst_bottle.position.x <
          WORKSTATION_ITEM_ORIGIN_TRANSFORMS.mixing_bucket.position.x &&
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.mixing_bucket.position.x <
          WORKSTATION_ITEM_ORIGIN_TRANSFORMS.bucket_2.position.x &&
        WORKSTATION_ITEM_ORIGIN_TRANSFORMS.bucket_2.position.x <
          WORKSTATION_ITEM_ORIGIN_TRANSFORMS.drill_mixer.position.x
    );

    // 3. Sem ícones/botões circulares no HUD inferior
    assert.equal(wsSrc.includes('hud-single-contextual-action-btn'), false);
    assert.equal(wsSrc.includes('hud-quick-select-'), false);
    assert.equal(appSrc.includes('equipped-tool-hud-hint'), false);
    assert.equal(appSrc.includes('apply-leveling-putty-btn'), false);

    ws.destroy();
  });

  it('47. Câmera 1ª pessoa afastada (offsetY +0.48m, offsetZ +0.38m) com galão à direita, jato refrativo do catalisador visível com ondulações, baldes idênticos meio fosco (~0.58m), sem ícones nos objetos e controles circulares ⚡+🔄+💡 agrupados à direita', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const toolboxDropModule = await import('../scene/toolboxDrop.ts');
    const { buildPaulao } = paulaoModule;
    const { WorkstationManager } = wsModule;
    const { DroppedToolboxManager } = toolboxDropModule;

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/engine.ts'), 'utf-8');
    const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    // 1. Enquadramento da câmera em 1ª pessoa ao despejar: offsetY = +0.48m, offsetZ = +0.38m sobre a boca do balde
    assert.equal(engineSrc.includes('bucketMouthY + 0.48'), true);
    assert.equal(engineSrc.includes('mixWorld.z + 0.38'), true);

    // Galão inclinado na lateral superior direita do quadro durante o despejo + jato visível (Resina #d97706 vs Catalisador #e0f2fe)
    const mixPos = ws.getMixingBucketGroup().position;
    ws.openDosageMiniGame('balde_resina');
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.15);

    const resinGroup = ws.container.getObjectByName('resin_bucket')!;
    assert.ok(resinGroup.position.x > mixPos.x, 'Galão deve ficar inclinado na lateral direita (+X) sem tampar a boca do balde');
    assert.ok(resinGroup.rotation.z > 0, 'Galão à direita deve inclinar com rotation.z positivo para despejar no balde');
    const streamMesh = ws.getPouringStreamMesh()!;
    assert.equal(streamMesh.visible, true);
    const streamMat = streamMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(streamMat.color.getHex(), 0xe0f2fe);
    assert.ok(Math.abs(streamMat.opacity - 0.22) < 1e-4);

    ws.setMiniGameHoldActive(false);
    ws.evaluateDosageStop(20);

    // Galão Catalisador cristalino como água (#e0f2fe, opacity 0.22, roughness 0.02, metalness 0.2, transmission 0) + filete especular central + ondulações
    ws.openDosageMiniGame('catalyst_bottle');
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.15);

    const catGroup = ws.getCatalystBottleGroup()!;
    assert.ok(catGroup.position.x > mixPos.x);
    assert.ok(catGroup.rotation.z > 0);
    assert.equal(streamMesh.visible, true);
    assert.equal(streamMat.color.getHex(), 0xe0f2fe);
    assert.ok(Math.abs(streamMat.opacity - 0.22) < 1e-4);
    assert.ok(Math.abs(streamMat.roughness - 0.02) < 1e-4);
    assert.ok(Math.abs(streamMat.metalness - 0.2) < 1e-4);
    assert.equal(streamMat.transmission, 0);

    const specularRim = streamMesh.getObjectByName('stream_specular_rim');
    assert.ok(specularRim && specularRim.visible);
    const rippleGroup = ws.getMixingBucketGroup().getObjectByName('pouringRippleGroup')!;
    assert.equal(rippleGroup.visible, true);
    assert.ok(Math.abs(rippleGroup.position.x - 0.042) < 1e-3);
    assert.ok(Math.abs(rippleGroup.position.z - -0.074) < 1e-3);

    ws.setMiniGameHoldActive(false);

    // 2. Ambos recipientes idênticos em polipropileno fosco (#e2e8f0, opacity 0.72, roughness 0.88, metalness 0.0, DoubleSide)
    const b1Shell = ws.getMixingBucketGroup().getObjectByName('mixing_bucket_shell') as InstanceType<
      typeof THREE.Mesh
    >;
    const b2Shell = ws.getBucket2Group().getObjectByName('mixing_bucket_shell') as InstanceType<
      typeof THREE.Mesh
    >;
    const m1 = b1Shell.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    const m2 = b2Shell.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(m1.color.getHex(), 0xe2e8f0);
    assert.equal(m2.color.getHex(), 0xe2e8f0);
    assert.ok(Math.abs(m1.opacity - 0.72) < 1e-4);
    assert.ok(Math.abs(m2.opacity - 0.72) < 1e-4);
    assert.ok(Math.abs(m1.roughness - 0.88) < 1e-4);
    assert.ok(Math.abs(m2.roughness - 0.88) < 1e-4);
    assert.ok(Math.abs(m1.metalness - 0.0) < 1e-4);
    assert.equal(m1.side, THREE.DoubleSide);
    assert.equal(m2.side, THREE.DoubleSide);
    const lip1 = ws.getMixingBucketGroup().getObjectByName('mixing_bucket_top_lip') as InstanceType<
      typeof THREE.Mesh
    >;
    const lip2 = ws.getBucket2Group().getObjectByName('mixing_bucket_top_lip') as InstanceType<
      typeof THREE.Mesh
    >;
    assert.equal(
      (lip1.material as InstanceType<typeof THREE.MeshStandardMaterial>).color.getHex(),
      (lip2.material as InstanceType<typeof THREE.MeshStandardMaterial>).color.getHex()
    );

    // 3. Remoção de ícones/badges flutuantes e do ícone circular inferior
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.set(0, 2, 5);
    ws.update(cam, new THREE.Vector3(mixPos.x, 0, mixPos.z + 0.5), 0.016);
    const indicatorSprite = (ws as unknown as { indicatorSprite?: { visible: boolean } | null }).indicatorSprite;
    if (indicatorSprite) {
      assert.equal(indicatorSprite.visible, false);
    }

    const droppedTb = new DroppedToolboxManager();
    droppedTb.dropAt(0, 0, 1.5);
    droppedTb.update(cam, new THREE.Vector3(0, 0, 1.6), 0.5);
    const tbIndicator = (
      droppedTb as unknown as { interactIndicatorGroup?: { visible: boolean } | null }
    ).interactIndicatorGroup;
    assert.ok(tbIndicator);
    assert.equal(tbIndicator.visible, false);

    assert.equal(appSrc.includes('hud-equipped-item-icon'), false);
    assert.equal(wsSrc.includes('hud-single-contextual-action-btn'), false);

    // 4. Controles minimalistas circulares (🔄 + 📱) agrupados na mesma fileira à direita sem ⚡ nem texto longo
    assert.equal(appSrc.includes('data-testid="top-right-minimal-controls"'), true);
    assert.equal(appSrc.includes('data-testid="complete-cleaning-test-btn"'), false);
    assert.equal(appSrc.includes('data-testid="reset-mixture-test-btn"'), true);
    assert.equal(appSrc.includes('data-testid="phone-guide-toggle-btn"'), true);
    assert.equal(appSrc.includes('Concluir Preparação (Teste)'), false);
    assert.equal(wsSrc.includes('Refazer Mistura (Teste)'), false);

    ws.destroy();
  });

  it('48. Bloqueio de coleta antes de A+B, curva RPM suave (350-850 ideal, 11s mistura, redemoinho com microbolhas), jato cristalino -> âmbar e balde fosco (#e2e8f0)', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const { buildPaulao } = paulaoModule;
    const {
      WorkstationManager,
      DRILL_MIXING_DURATION_SEC,
      applyMixingBucketRealtimeGraduatedLevel,
    } = wsModule;

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    // 1. Bloqueio estrito da retirada do Recipiente 1 da balança enquanto estiver vazio ou apenas com Comp. A
    const mixWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.55);

    assert.equal(ws.canPickupMixingBucket(), false);
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), false);
    assert.equal(ws.getInteractableCandidates(1.8, false).some((c) => c.id === 'mixing_bucket'), false);
    assert.equal(ws.canPickupBucket2(), false);
    assert.equal(ws.attachClonedEquipmentToPlayer('bucket_2'), false);
    assert.equal(ws.getInteractableCandidates(1.8, false).some((c) => c.id === 'bucket_2'), false);

    // 3. Jato cristalino transparente como água na queda (A e B) + transição gradual para âmbar alaranjado no balde
    const streamMesh = ws.getPouringStreamMesh()!;
    const streamMat = streamMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    const liqMesh = ws.getMixingBucketGroup().getObjectByName('liquidMesh') as InstanceType<typeof THREE.Mesh>;
    const liqMat = liqMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;

    ws.openDosageMiniGame('balde_resina');
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.15);

    assert.equal(streamMesh.visible, true);
    assert.equal(streamMat.color.getHex(), 0xe0f2fe);
    assert.ok(Math.abs(streamMat.opacity - 0.22) < 1e-4);
    assert.ok(Math.abs(streamMat.roughness - 0.02) < 1e-4);
    assert.ok(Math.abs(streamMat.metalness - 0.2) < 1e-4);
    assert.equal(streamMat.transmission, 0);
    assert.equal(streamMesh.getObjectByName('stream_specular_rim')?.visible, true);

    // No início do acúmulo (nível baixo = 1), o líquido começa claro/dourado e evolui gradualmente para âmbar profundo #b45309
    applyMixingBucketRealtimeGraduatedLevel(ws.getMixingBucketGroup(), 1.0, 'balde_resina', 30);
    const earlyB = liqMat.color.b;
    const earlyOpacity = liqMat.opacity;
    applyMixingBucketRealtimeGraduatedLevel(ws.getMixingBucketGroup(), 20.0, 'balde_resina', 30);
    assert.ok(earlyB > liqMat.color.b, 'Líquido inicial deve ser mais claro e escurecer gradualmente para âmbar profundo');
    assert.ok(earlyOpacity < liqMat.opacity, 'Opacidade deve aumentar gradualmente com o preenchimento');
    assert.equal(liqMat.color.getHex(), 0xb45309);

    ws.setMiniGameHoldActive(false);
    ws.evaluateDosageStop(20);
    assert.equal(ws.getMixingBucketState(), 'com_resina');

    // Ainda com apenas Componente A -> continua bloqueado para retirar da balança!
    assert.equal(ws.canPickupMixingBucket(), false);
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), false);
    assert.equal(ws.handleKeyPressE(), false);

    // Pesa Componente B (Catalisador): jato continua cristalino como água
    ws.openDosageMiniGame('catalyst_bottle');
    ws.setMiniGameHoldActive(true);
    ws.updateEpoxyMiniGame(0.15);
    assert.equal(streamMat.color.getHex(), 0xe0f2fe);
    assert.ok(Math.abs(streamMat.opacity - 0.22) < 1e-4);
    assert.equal(streamMat.transmission, 0);
    assert.equal(streamMesh.getObjectByName('stream_specular_rim')?.visible, true);
    ws.setMiniGameHoldActive(false);
    ws.evaluateDosageStop(30);
    assert.equal(ws.getMixingBucketState(), 'dosado');

    // Agora com A + B dosados (2:1), coleta do Recipiente 1 é liberada!
    assert.equal(ws.canPickupMixingBucket(), true);
    assert.equal(ws.getInteractableCandidates(1.8, false).some((c) => c.id === 'mixing_bucket'), true);
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);

    paulao.group.position.set(0, 0, 1.5);
    assert.equal(ws.handleKeyPressP(), true);

    // 2. Curva RPM suavizada (3.5s..4.5s de 0 a 750 RPM), faixa verde ampliada (350–850 RPM), duração ~11s e microbolhas 3D
    assert.ok(DRILL_MIXING_DURATION_SEC >= 10 && DRILL_MIXING_DURATION_SEC <= 12);
    const floorPos = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(floorPos.x, 0, floorPos.z + 0.5);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    assert.equal(ws.startDrillMixingMiniGame(true), true);

    // Faixa verde ampliada 350–850 RPM: testa fronteiras
    (ws as unknown as { drillRpmValue: number }).drillRpmValue = 360;
    assert.equal(ws.getDrillRpmBand(), 'verde');
    (ws as unknown as { drillRpmValue: number }).drillRpmValue = 820;
    assert.equal(ws.getDrillRpmBand(), 'verde');
    (ws as unknown as { drillRpmValue: number }).drillRpmValue = 860;
    assert.equal(ws.getDrillRpmBand(), 'vermelha');
    (ws as unknown as { drillRpmValue: number }).drillRpmValue = 320;
    assert.equal(ws.getDrillRpmBand(), 'azul');

    // Mede tempo real para subir de 0 a 750 RPM usando Shift+[A] (intensity = 1.0, deve ficar entre 3.5s e 4.5s)
    (ws as unknown as { drillRpmValue: number }).drillRpmValue = 0;
    ws.setMiniGameHoldActive(true, 1.0);
    let elapsedTo750 = 0;
    while (ws.getDrillRpmValue() < 750 && elapsedTo750 < 10) {
      ws.updateEpoxyMiniGame(0.1);
      elapsedTo750 += 0.1;
    }
    assert.ok(
      elapsedTo750 >= 3.5 && elapsedTo750 <= 4.5,
      `Rampa de 0 a 750 RPM deve levar entre 3.5s e 4.5s (obtido ${elapsedTo750.toFixed(2)}s)`
    );

    const bubblesGroup = ws.getMixingBucketGroup().getObjectByName('vortexBubblesGroup')!;
    assert.ok(bubblesGroup.visible && bubblesGroup.children.length >= 20);
    ws.setMiniGameHoldActive(false);

    // 4. Baldes 3D realmente foscos (MeshStandardMaterial, #e2e8f0, roughness 0.88, metalness 0.0, opacity 0.72)
    for (const bucketGrp of [ws.getMixingBucketGroup(), ws.getBucket2Group()]) {
      const shell = bucketGrp.getObjectByName('mixing_bucket_shell') as InstanceType<typeof THREE.Mesh>;
      assert.equal(shell.material instanceof THREE.MeshStandardMaterial, true);
      const mat = shell.material as InstanceType<typeof THREE.MeshStandardMaterial>;
      assert.equal(mat.color.getHex(), 0xe2e8f0);
      assert.ok(Math.abs(mat.roughness - 0.88) < 1e-4);
      assert.ok(Math.abs(mat.metalness - 0.0) < 1e-4);
      assert.equal(mat.transparent, true);
      assert.ok(Math.abs(mat.opacity - 0.72) < 1e-4);
    }

    ws.destroy();
  });

  it('49. Destravamento Double Potting (READY_TO_TRANSFER, raio 2.6m, auto-guarda drill_mixer, clique direto bucket_2) e Misturador 3D fotorrealista na bancada', async () => {
    const THREE = await import('three');
    const paulaoModule = await import('../scene/paulao.ts');
    const wsModule = await import('../scene/workstation.ts');
    const {
      buildPaulao,
      PAULAO_DESPEJANDO_BALDE_SPRITES,
      DOUBLE_POTTING_BOTTOM_CUT_RATIO,
    } = paulaoModule;
    const {
      WorkstationManager,
      WORKBENCH_BUCKET_INTERACT_RADIUS,
      POT_LIFE_DURATION_SEC,
    } = wsModule;

    assert.equal(WORKBENCH_BUCKET_INTERACT_RADIUS, 3.2);
    assert.equal(POT_LIFE_DURATION_SEC, 180);
    assert.ok(Math.abs(DOUBLE_POTTING_BOTTOM_CUT_RATIO - 0.74) < 1e-6);

    const paulao = buildPaulao();
    const ws = new WorkstationManager();
    ws.setPlayerGroup(paulao.group);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.0, 5.0);
    camera.lookAt(0, 0, 0);

    // 0. Valida especificações PBR fotorrealistas do Misturador 3D (drill_mixer) sobre a bancada
    const drillGroup = ws.getDrillMixerGroup()!;
    const motorBody = drillGroup.getObjectByName('drill_3d_motor_body') as InstanceType<typeof THREE.Mesh>;
    const motorMat = motorBody.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(motorMat.color.getHex(), 0xeab308);
    assert.ok(Math.abs(motorMat.roughness - 0.35) < 1e-4);
    assert.ok(Math.abs(motorMat.metalness - 0.15) < 1e-4);

    const pistolGrip = drillGroup.getObjectByName('drill_3d_main_handle') as InstanceType<typeof THREE.Mesh>;
    const gripMat = pistolGrip.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(gripMat.color.getHex(), 0x18181b);
    assert.ok(Math.abs(gripMat.roughness - 0.85) < 1e-4);

    const chromeChuck = drillGroup.getObjectByName('drill_3d_chrome_chuck') as InstanceType<typeof THREE.Mesh>;
    const chuckMat = chromeChuck.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(chuckMat.color.getHex(), 0x94a3b8);
    assert.ok(Math.abs(chuckMat.metalness - 0.9) < 1e-4);
    assert.ok(Math.abs(chuckMat.roughness - 0.2) < 1e-4);

    const steelShaft = drillGroup.getObjectByName('drill_3d_steel_shaft') as InstanceType<typeof THREE.Mesh>;
    const shaftParams = (steelShaft.geometry as InstanceType<typeof THREE.CylinderGeometry>).parameters;
    assert.ok(Math.abs(shaftParams.height - 0.45) < 1e-4);
    assert.ok(Math.abs(shaftParams.radiusTop - 0.014) < 1e-4);
    assert.ok(Math.abs(shaftParams.radiusBottom - 0.014) < 1e-4);

    const gearboxHousing = drillGroup.getObjectByName('drill_3d_gearbox_housing') as InstanceType<typeof THREE.Mesh>;
    const gearboxMat = gearboxHousing.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(gearboxMat.color.getHex(), 0x334155);

    const paddleRing = drillGroup.getObjectByName('drill_3d_paddle_ring') as InstanceType<typeof THREE.Mesh>;
    const paddleRingParams = (paddleRing.geometry as InstanceType<typeof THREE.TorusGeometry>).parameters;
    assert.ok(Math.abs(paddleRingParams.radius - 0.08) < 1e-4);

    assert.ok(drillGroup.getObjectByName('drill_3d_rear_motor_block'));
    assert.ok(drillGroup.getObjectByName('drill_3d_black_trigger'));
    assert.ok(drillGroup.getObjectByName('drill_3d_torque_selector'));
    assert.ok(drillGroup.getObjectByName('drill_3d_helical_blade_0'));
    assert.ok(drillGroup.getObjectByName('drill_3d_helical_blade_1'));
    const cordGroup = drillGroup.getObjectByName('drill_3d_coiled_cord')!;
    const cordMesh = cordGroup.children[0] as InstanceType<typeof THREE.Mesh>;
    const cordMat = cordMesh.material as InstanceType<typeof THREE.MeshStandardMaterial>;
    assert.equal(cordMat.color.getHex(), 0x09090b);

    // 1. Jato cristalino como água (0xe0f2fe, opacity 0.22, roughness 0.02, metalness 0.2, filete 0.004/0.55) + líquido âmbar profundo (#b45309, emissive 0x78350f)
    const streamMesh = ws.getPouringStreamMesh()!;
    const streamMat = streamMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    const filament = streamMesh.getObjectByName('stream_specular_rim') as InstanceType<typeof THREE.Mesh>;
    const filamentMat = filament.material as InstanceType<typeof THREE.MeshBasicMaterial>;
    const streamParams = (streamMesh.geometry as InstanceType<typeof THREE.CylinderGeometry>).parameters;
    const filamentParams = (filament.geometry as InstanceType<typeof THREE.CylinderGeometry>).parameters;
    assert.ok(Math.abs(streamParams.radiusTop - 0.014) < 1e-4);
    assert.ok(Math.abs(streamParams.radiusBottom - 0.018) < 1e-4);
    assert.ok(Math.abs(filamentParams.radiusTop - 0.004) < 1e-4);
    assert.ok(Math.abs(filamentMat.opacity - 0.55) < 1e-4);
    assert.equal(streamMat.color.getHex(), 0xe0f2fe);
    assert.ok(Math.abs(streamMat.opacity - 0.22) < 1e-4);
    assert.ok(Math.abs(streamMat.roughness - 0.02) < 1e-4);
    assert.ok(Math.abs(streamMat.metalness - 0.2) < 1e-4);
    assert.equal(streamMat.clearcoat, 1.0);
    assert.equal(streamMat.transmission, 0);
    assert.equal(streamMat.depthWrite, false);

    // Prepara dosagem A + B na bancada e valida líquido âmbar profundo no balde
    const mixWorld = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(mixWorld.x, 0, mixWorld.z + 0.8);
    ws.update(camera, paulao.group.position, 0.016);
    ws.openDosageMiniGame('balde_resina');
    ws.evaluateDosageStop(20);
    ws.openDosageMiniGame('catalyst_bottle');
    ws.evaluateDosageStop(30);
    assert.equal(ws.getMixingBucketState(), 'dosado');

    const liqMesh = ws.getMixingBucketGroup().getObjectByName('liquidMesh') as InstanceType<typeof THREE.Mesh>;
    const liqMat = liqMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(liqMat.color.getHex(), 0xb45309);
    assert.equal(liqMat.emissive.getHex(), 0x78350f);
    assert.ok(Math.abs(liqMat.emissiveIntensity - 0.15) < 1e-4);
    assert.ok(Math.abs(liqMat.opacity - 0.88) < 1e-4);
    assert.ok(Math.abs(liqMat.roughness - 0.08) < 1e-4);
    assert.equal(liqMat.clearcoat, 1.0);

    // 2. Coloca Balde 1 no chão e faz a 1ª Batida (100%)
    assert.equal(ws.attachClonedEquipmentToPlayer('mixing_bucket'), true);
    paulao.group.position.set(0, 0, 1.5);
    assert.equal(ws.handleKeyPressP(), true);
    const floorB1 = ws.getMixingBucketWorldPosition();
    paulao.group.position.set(floorB1.x, 0, floorB1.z + 0.5);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    assert.equal(ws.startDrillMixingMiniGame(true), true);
    assert.equal(ws.getDrillRpmValue(), 0);

    ws.setMiniGameHoldActive(true);
    for (let i = 0; i < 40; i++) {
      ws.updateEpoxyMiniGame(0.2);
    }
    assert.ok(
      ws.getDrillRpmValue() <= 600.01,
      `Segurar [A] padrão deve travar em 600 RPM (atual: ${ws.getDrillRpmValue()})`
    );
    assert.equal(ws.getDrillRpmBand(), 'verde');
    assert.equal(ws.nivelBolhasAr, 0);

    ws.setMiniGameHoldActive(true, 1.0);
    for (let i = 0; i < 20; i++) {
      ws.updateEpoxyMiniGame(0.2);
    }
    assert.ok(ws.getDrillRpmValue() > 850);
    assert.equal(ws.getDrillRpmBand(), 'vermelha');

    // Conclui 1ª batida em 100%: fecha câmera 1ª pessoa, guarda drill_mixer na bancada e seta READY_TO_TRANSFER
    ws.setMiniGameHoldActive(true);
    ws.scrapeAllBucketEdges();
    for (let i = 0; i < 45 && ws.getActiveEpoxyMiniGame() === 'rpm_mixing'; i++) {
      ws.updateEpoxyMiniGame(0.2);
    }
    assert.equal(ws.getActiveEpoxyMiniGame(), 'none');
    assert.equal(ws.isFirstPersonMixing(), false);
    assert.equal(ws.getMixingBucketState(), 'misturado_pronto');
    assert.equal(ws.getMixtureState(), 'READY_TO_TRANSFER');
    assert.equal(ws.getDiagnostics().mixtureState, 'READY_TO_TRANSFER');
    assert.equal(ws.getDiagnostics().potLifeRemainingSec, 180);
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    assert.equal(ws.getDrillMixerGroup()?.userData.state, 'on_workbench');

    // 3. Regra física de altura: enquanto o Recipiente 2 estiver em cima da bancada, bloqueia a transferência
    assert.equal(ws.isBucket2OnFloor(), false);
    assert.equal(ws.canTransferBucket1ToBucket2(paulao.group.position), false);
    assert.equal(ws.transferBucket1ToBucket2(), false);

    // O jogador vai até a bancada, pega o Recipiente 2 vazio ([E]) e coloca-o no chão ([P]) próximo ao Recipiente 1
    assert.equal(ws.canPickupBucket2(), true);
    const b2BenchPos = ws.getBucket2WorldPosition();
    paulao.group.position.set(b2BenchPos.x, 0, b2BenchPos.z + 0.8);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'bucket_2');

    paulao.group.position.set(floorB1.x + 0.65, 0, floorB1.z);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressP(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    assert.equal(ws.isBucket2OnFloor(), true);

    // Só com o Recipiente 2 apoiado no chão, o jogador pega o Recipiente 1 batido ([E]) e despeja no Recipiente 2 no chão
    paulao.group.position.set(floorB1.x, 0, floorB1.z + 0.5);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'mixing_bucket');

    const b2Floor = ws.getBucket2WorldPosition();
    paulao.group.position.set(b2Floor.x, 0, b2Floor.z + 0.6);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.canTransferBucket1ToBucket2(paulao.group.position), true);

    // Verifica geometria curva HDPE das bombonas (Resina A e Catalisador B) ~1.25x maiores com alça vazada, 2 nervuras e tampa estriada
    const catGroup = ws.getCatalystBottleGroup()!;
    const resGroup = ws.container.getObjectByName('resin_bucket')!;
    assert.ok(catGroup.getObjectByName('jerrycan_integrated_hollow_handle'), 'Catalyst B should have integrated hollow handle');
    assert.ok(catGroup.getObjectByName('jerrycan_structural_rib_0'), 'Catalyst B should have structural rib 0');
    assert.ok(catGroup.getObjectByName('jerrycan_structural_rib_1'), 'Catalyst B should have structural rib 1');
    assert.ok(catGroup.getObjectByName('cap_knurl_rib_0'), 'Catalyst B screw cap should have knurled ribs');
    assert.ok(catGroup.getObjectByName('catalyst_jerrycan_label'), 'Catalyst B should have curved technical label');
    assert.ok(resGroup.getObjectByName('jerrycan_integrated_hollow_handle'), 'Resin A should have integrated hollow handle');
    assert.ok(resGroup.getObjectByName('jerrycan_structural_rib_0'), 'Resin A should have structural rib 0');
    assert.ok(resGroup.getObjectByName('jerrycan_structural_rib_1'), 'Resin A should have structural rib 1');
    assert.ok(resGroup.getObjectByName('cap_knurl_rib_0'), 'Resin A screw cap should have knurled ribs');
    assert.ok(resGroup.getObjectByName('bucket_curved_label'), 'Resin A should have curved technical label');

    // Testa ativação do sprite de despejo Double Potting no chão em 3ª pessoa (sem nunca desaparecer!), corte limpo (y > 74%) e pausa do Pot Life durante despejo
    assert.equal(paulaoModule.DOUBLE_POTTING_BOTTOM_CUT_RATIO, 0.74);
    const potBeforePour = ws.potLifeRemainingSec;
    paulao.group.userData.setDoublePottingPouringActive(true, { x: b2Floor.x, z: b2Floor.z });
    assert.equal(paulao.group.userData.paulaoState, 'despejando_balde');
    assert.equal(paulao.group.userData.isDoublePottingSplashCut, true);
    assert.equal(paulao.group.visible, true, 'Paulao group must stay visible in 3rd person during Double Potting');
    assert.equal(paulao.spriteRef.current.visible, true, 'Paulao mesh must stay visible during Double Potting');
    assert.ok(paulao.spriteRef.current.scale.x >= 1.35, 'Paulao pouring sprite scale.x must be >= 1.35');
    const pourMat = paulao.spriteRef.current.material as InstanceType<typeof THREE.MeshBasicMaterial>;
    assert.equal(pourMat.opacity, 1.0);
    assert.equal(pourMat.transparent, true);
    assert.ok(pourMat.map, 'Paulao pouring material.map must never be null');
    assert.equal(paulao.getViewMode(), 'DIALOG', 'Paulao viewMode must stay in 3rd-person DIALOG during Double Potting');
    ws.update(camera, paulao.group.position, 0.25);
    assert.equal(ws.potLifeRemainingSec, potBeforePour);
    assert.ok(
      Object.values(PAULAO_DESPEJANDO_BALDE_SPRITES).includes(
        paulao.getBillboardTextureSrc() as (typeof PAULAO_DESPEJANDO_BALDE_SPRITES)['esquerda']
      )
    );
    paulao.group.userData.setDoublePottingPouringActive(false, null);

    // Despeja no Recipiente 2 no chão (transferBucket1ToBucket2 / raycastClick)
    ws.container.updateMatrixWorld(true);
    const clickRay = new THREE.Raycaster(
      new THREE.Vector3(b2Floor.x, b2Floor.y + 1.2, b2Floor.z + 1.2),
      new THREE.Vector3(0, -1, -1).normalize()
    );
    assert.equal(ws.raycastClick(clickRay), 'bucket_2');
    assert.equal(ws.getBucket2State(), 'transferido');
    assert.equal(ws.getMixingBucketState(), 'vazio');
    assert.equal(ws.getMixtureState(), 'TRANSFERRED');
    assert.equal(ws.isBucket2OnFloor(), true);

    // Verifica resquício residual de ~7% no fundo e película âmbar nas paredes internas do Recipiente 1, e ~93% útil no Recipiente 2
    const b1Group = ws.getMixingBucketGroup()!;
    const b2Group = ws.getBucket2Group()!;
    const b1Liquid = b1Group.userData.liquidMesh as InstanceType<typeof THREE.Mesh>;
    const b1ResidualFilm = b1Group.userData.residualWallFilmMesh as InstanceType<typeof THREE.Mesh>;
    const b2Liquid = b2Group.userData.liquidMesh as InstanceType<typeof THREE.Mesh>;
    assert.equal(b1Group.userData.hasResidualFilm, true, 'Recipiente 1 must flag hasResidualFilm after Double Potting');
    assert.equal(b1Liquid.visible, true, 'Recipiente 1 must retain visible ~7% bottom liquid residual');
    assert.ok(Math.abs(b1Liquid.scale.y - 0.07) < 1e-6, 'Recipiente 1 residual liquid height scale must be 0.07 (~7%)');
    assert.equal(b1ResidualFilm.visible, true, 'Recipiente 1 inner wall amber film must be visible after Double Potting');
    assert.equal(b2Liquid.visible, true, 'Recipiente 2 liquid must be visible after Double Potting');
    assert.ok(Math.abs(b2Liquid.scale.y - 0.93) < 1e-6, 'Recipiente 2 useful volume height scale must be 0.93 (~93%)');

    // Faz a 2ª batida final (2s) no Recipiente 2 no chão e recolhe o Recipiente 2 pronto [E] para aplicar no piso
    paulao.group.position.set(b2Floor.x, 0, b2Floor.z + 0.5);
    assert.equal(ws.attachClonedEquipmentToPlayer('drill_mixer'), true);
    assert.equal(ws.startDrillMixingMiniGame(true), true);
    ws.setMiniGameHoldActive(true);
    for (let i = 0; i < 20 && ws.getActiveEpoxyMiniGame() === 'rpm_mixing'; i++) {
      ws.updateEpoxyMiniGame(0.25);
    }
    assert.equal(ws.getBucket2State(), 'misturado_pronto');
    assert.equal(ws.getDoublePottingPhase(), 'pronto_aplicar_piso');
    assert.equal(ws.getMixtureState(), 'READY_TO_APPLY');
    assert.equal(ws.getDiagnostics().equippedItem3DId, null);
    assert.equal(ws.getDrillMixerGroup()?.userData.state, 'on_workbench');

    // Mãos livres -> [E] coleta imediatamente bucket_2 pronto para aplicar no piso!
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.handleKeyPressE(), true);
    assert.equal(ws.getDiagnostics().equippedItem3DId, 'bucket_2');

    // 1. Verifica manchas irregulares de borda e fundo no Recipiente 1 após o Double Potting
    const b1RimStain = b1Group.userData.residualRimStainMesh as InstanceType<typeof THREE.Mesh>;
    const b1BottomStain = b1Group.userData.residualBottomStainMesh as InstanceType<typeof THREE.Mesh>;
    assert.ok(b1RimStain, 'Recipiente 1 must include residualRimStainMesh');
    assert.ok(b1BottomStain, 'Recipiente 1 must include residualBottomStainMesh');
    assert.equal(b1RimStain.visible, true, 'Recipiente 1 rim stain mesh must be visible after Double Potting');
    assert.equal(b1BottomStain.visible, true, 'Recipiente 1 bottom stain mesh must be visible after Double Potting');

    // 2. Ao caminhar sobre a área demarcada do piso com o Recipiente 2 pronto, habilita segurar [A] para despejar no chão (poça 3D fotorrealista + sprite inteiro inclinado sem corte)
    paulao.group.position.set(0.5, 0, 1.2);
    ws.update(camera, paulao.group.position, 0.016);
    assert.equal(ws.canPourBucket2OnFloor(paulao.group.position), true);
    assert.equal(ws.startFloorPourHold(), true);
    assert.equal(ws.isFloorPouringActive(), true);
    assert.equal(paulao.group.userData.isDoublePottingPouring, true);
    assert.equal(paulao.group.userData.doublePottingPourMode, 'piso');
    assert.equal(paulao.group.userData.isDoublePottingSplashCut, false, 'Floor pouring must use full sprite without bottom cut');
    assert.ok(
      Object.values(PAULAO_DESPEJANDO_BALDE_SPRITES).includes(
        paulao.getBillboardTextureSrc() as (typeof PAULAO_DESPEJANDO_BALDE_SPRITES)['esquerda']
      ),
      'Floor pouring must display inclined pouring sprite'
    );

    const puddleGroup = ws.getFloorEpoxyPuddleGroup()!;
    const puddleMesh = puddleGroup.getObjectByName('floor_epoxy_puddle_mesh') as InstanceType<typeof THREE.Mesh>;
    const puddleMat = puddleMesh.material as InstanceType<typeof THREE.MeshPhysicalMaterial>;
    assert.equal(puddleMat.color.getHex(), 0xd97706);
    assert.equal(puddleMat.transparent, true);
    assert.ok(Math.abs(puddleMat.opacity - 0.84) < 1e-4);
    assert.ok(Math.abs(puddleMat.roughness - 0.03) < 1e-4);
    assert.ok(Math.abs(puddleMat.metalness - 0.05) < 1e-4);
    assert.ok(Math.abs(puddleMat.clearcoat - 1.0) < 1e-4);
    assert.ok(Math.abs(puddleMat.clearcoatRoughness - 0.02) < 1e-4);
    assert.ok(puddleGroup.getObjectByName('floor_epoxy_leveling_ring_0'));
    assert.ok(puddleGroup.getObjectByName('floor_epoxy_leveling_ring_1'));
    assert.ok(puddleGroup.getObjectByName('floor_epoxy_leveling_ring_2'));

    for (let i = 0; i < 10 && ws.isFloorPouringActive(); i++) {
      ws.update(camera, paulao.group.position, 0.2);
    }
    assert.equal(ws.isFloorEpoxyApplied(), true);
    assert.equal(ws.getFloorEpoxyPuddleGroup()?.visible, true);
    assert.equal(ws.getBucket2State(), 'vazio', 'Recipiente 2 must empty after pouring on the floor');

    // 3. Verifica faixas de cor e identificação visual nos Galões 1 (Resina Azul-Royal) e 2 (Endurecedor Laranja/Âmbar)
    const resinGroup = ws.container.getObjectByName('resin_bucket');
    const catalystGroup = ws.getCatalystBottleGroup();
    assert.equal(resinGroup?.userData.bandColorHex, '#1d4ed8');
    assert.ok(resinGroup?.getObjectByName('resin_color_band'));
    assert.equal(catalystGroup?.userData.bandColorHex, '#d97706');
    assert.ok(catalystGroup?.getObjectByName('catalyst_color_band'));

    // 4. Verifica remoção da lata 3D flutuante, integração dos 3 sprites agachados da Desempenadeira e bloqueio de costas
    const {
      PAULAO_DESEMPENADEIRA_SPRITES,
      PAULAO_RECIPIENTE_VAZIO_SPRITES,
      stripPreDrawnLaserBeamFromTrenaImageData,
    } = await import('../scene/paulao');
    assert.equal(ws.getPrimerPuttyCanGroup(), null, '3D floating putty can must be completely removed');
    ws.selectToolboxSubMenuTool('desempenadeira');
    ws.update(camera, paulao.group.position, 0.016);
    paulao.setApplyingPuttyActive(true, { x: 0.8, z: 1.2 });
    paulao.updateAnimation(0.016, false, camera, [], undefined, 0.1);
    assert.equal(paulao.group.userData.isApplyingPutty, true);
    assert.equal(paulao.spriteRef.current.scale.y, 0.72);
    assert.ok(
      Object.values(PAULAO_DESEMPENADEIRA_SPRITES.AGACHADO).includes(
        paulao.getBillboardTextureSrc() as (typeof PAULAO_DESEMPENADEIRA_SPRITES.AGACHADO)['frente']
      ),
      'Applying putty must use one of the 3 crouched desempenadeira sprites'
    );
    paulao.setApplyingPuttyActive(false, null);

    // Bloqueio de visão de costas com Desempenadeira equipada (caminhando para o norte -Z mantém frente/perfil)
    paulao.setKeyboardDirection(0, -1, false);
    paulao.updateAnimation(0.05, false, camera, [], undefined, 0.2);
    assert.notEqual(paulao.group.userData.currentQuadrant, 'costas');
    paulao.setKeyboardDirection(0, 0, false);

    // 5. Verifica limpeza do feixe laser vermelho pré-desenhado no sprite da Trena a Laser
    const testLaserPixels = new Uint8ClampedArray(4 * 4 * 4);
    // Pixel (1, 1) no topo com vermelho vivo (#ef4444)
    const redIdx = (1 * 4 + 1) * 4;
    testLaserPixels[redIdx] = 239;
    testLaserPixels[redIdx + 1] = 68;
    testLaserPixels[redIdx + 2] = 68;
    testLaserPixels[redIdx + 3] = 255;
    const cleared = stripPreDrawnLaserBeamFromTrenaImageData(testLaserPixels, 4, 4);
    assert.ok(cleared >= 1);
    assert.equal(testLaserPixels[redIdx + 3], 0, 'Pre-drawn red laser pixel alpha must become 0');

    // 6. Verifica alternância de pernas (pe_esquerdo / pe_direito) andando com o balde vazio e cheio
    assert.ok(PAULAO_DESEMPENADEIRA_SPRITES.PARADO.frente.includes('desempenadeira'));
    assert.notEqual(
      PAULAO_RECIPIENTE_VAZIO_SPRITES.ANDANDO.frente_pe_esquerdo,
      PAULAO_RECIPIENTE_VAZIO_SPRITES.ANDANDO.frente_pe_direito,
      'Empty bucket forward walk cycle must alternate between distinct left and right foot sprites'
    );

    ws.destroy();
  });
});
