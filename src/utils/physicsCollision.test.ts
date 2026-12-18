import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HEAVY_OBSTACLE_FILL_RATIO,
  HEAVY_OBSTACLE_WEIGHT_KG,
  LOOSE_BUMP_SPECS,
  RUNNING_TOPPLE_SPEED_THRESHOLD,
  TOPPLE_REST_ANGLE_RAD,
  circleIntersectsAabb2D,
  cycleNearbyTargetId,
  findNearestFreeBenchPosition,
  findNearestFreeFloorPosition,
  getDiegeticRingRadius,
  getEffectiveLooseBodyMass,
  getItemOccupancyRadius,
  isLooseBodyHeavyStable,
  resetLooseFloorBodyUpright,
  resolveCircleOutOfAabb2D,
  stepLooseFloorPhysics,
  type Aabb2D,
  type LooseFloorBody,
  type RoomBounds2D,
} from './physicsCollision.ts';

const ROOM_BOUNDS: RoomBounds2D = {
  minX: -4.2,
  maxX: 4.2,
  minZ: -3.4,
  maxZ: 3.4,
};

function createBody(
  id: string,
  x: number,
  z: number,
  contentsKg = 0,
  fillRatio01 = 0
): LooseFloorBody {
  const spec = LOOSE_BUMP_SPECS[id];
  assert.ok(spec, `Spec fisica esperada para ${id}`);
  const isHeavy = isLooseBodyHeavyStable({ contentsKg, fillRatio01 });
  return {
    id,
    x,
    z,
    vx: 0,
    vz: 0,
    tiltX: 0,
    tiltZ: 0,
    tiltVelX: 0,
    tiltVelZ: 0,
    radius: spec.radius,
    massKg: getEffectiveLooseBodyMass(id, contentsKg),
    floorFriction: spec.floorFriction,
    maxTiltRad: spec.maxTiltRad,
    isHollowPlastic: isHeavy ? false : spec.isHollowPlastic,
    bumpCooldownSec: 0,
    sideLiftRadius: spec.sideLiftRadius,
    isToppled: false,
    toppleDirX: 0,
    toppleDirZ: 1,
    toppleAngleRad: 0,
    toppleVelRad: 0,
    toppleBounceCount: 0,
    rollAngleRad: 0,
    rollVelRad: 0,
    yOffset: 0,
    contentsKg,
    fillRatio01,
  };
}

describe('1. Troca de Alvo Proximo (R1 / Tab) e Separacao Primer vs Desengraxante', () => {
  it('alterna ciclicamente entre multiplos alvos com wrap-around sem pular itens', () => {
    const candidates = ['mixing_bucket', 'balde_resina', 'drill_mixer', 'workbench'] as const;
    assert.equal(cycleNearbyTargetId(candidates, 'mixing_bucket'), 'balde_resina');
    assert.equal(cycleNearbyTargetId(candidates, 'balde_resina'), 'drill_mixer');
    assert.equal(cycleNearbyTargetId(candidates, 'drill_mixer'), 'workbench');
    assert.equal(cycleNearbyTargetId(candidates, 'workbench'), 'mixing_bucket');
  });

  it('separa claramente primer_gallon e degreaser_bottle permitindo alternar via TAB / R1', () => {
    const toolboxTopCandidates = ['primer_gallon', 'degreaser_bottle', 'toolbox'] as const;
    assert.equal(cycleNearbyTargetId(toolboxTopCandidates, 'primer_gallon'), 'degreaser_bottle');
    assert.equal(cycleNearbyTargetId(toolboxTopCandidates, 'degreaser_bottle'), 'toolbox');
    assert.equal(cycleNearbyTargetId(toolboxTopCandidates, 'toolbox'), 'primer_gallon');
    assert.ok(LOOSE_BUMP_SPECS.primer_gallon, 'primer_gallon deve possuir spec fisica propria');
    assert.ok(getItemOccupancyRadius('primer_gallon') > getItemOccupancyRadius('degreaser_bottle'));
    assert.ok(getDiegeticRingRadius('primer_gallon') > getDiegeticRingRadius('degreaser_bottle'));
  });

  it('trata listas vazias, alvo unitario e alvo fora da lista com seguranca', () => {
    assert.equal(cycleNearbyTargetId([], null), null);
    assert.equal(cycleNearbyTargetId(['mixing_bucket'], 'mixing_bucket'), 'mixing_bucket');
    assert.equal(cycleNearbyTargetId(['mixing_bucket', 'bucket_2'], null), 'mixing_bucket');
    assert.equal(cycleNearbyTargetId(['mixing_bucket', 'bucket_2'], 'unknown' as never), 'mixing_bucket');
  });

  it('define raios diegeticos coerentes por porte do objeto', () => {
    assert.ok(getDiegeticRingRadius('workbench') > getDiegeticRingRadius('pallet_gallons'));
    assert.ok(getDiegeticRingRadius('pallet_gallons') > getDiegeticRingRadius('toolbox'));
    assert.ok(getDiegeticRingRadius('toolbox') > getDiegeticRingRadius('mixing_bucket'));
    assert.ok(getDiegeticRingRadius('mixing_bucket') > getDiegeticRingRadius('degreaser_bottle'));
  });
});

describe('2. Anti-Sobreposicao ao Soltar Objetos (Drop Seguro)', () => {
  it('mantem o ponto exato quando o piso esta livre', () => {
    const res = findNearestFreeFloorPosition({
      desiredX: 0.5,
      desiredZ: 0.5,
      itemRadius: getItemOccupancyRadius('mixing_bucket'),
      roomBounds: ROOM_BOUNDS,
      solidBoxes: [],
      otherCircles: [],
      playerCircle: { x: 0.5, z: 1.2, radius: 0.34 },
    });
    assert.equal(res.shifted, false);
    assert.ok(Math.hypot(res.x - 0.5, res.z - 0.5) < 1e-6);
  });

  it('desloca automaticamente para espaco livre ao tentar soltar sobre outro balde', () => {
    const r1 = getItemOccupancyRadius('mixing_bucket');
    const r2 = getItemOccupancyRadius('bucket_2');
    const res = findNearestFreeFloorPosition({
      desiredX: 1.0,
      desiredZ: 1.0,
      itemRadius: r2,
      roomBounds: ROOM_BOUNDS,
      solidBoxes: [],
      otherCircles: [{ id: 'mixing_bucket', x: 1.0, z: 1.0, radius: r1 }],
      playerCircle: { x: 1.0, z: 1.75, radius: 0.34 },
      itemGap: 0.06,
    });
    assert.equal(res.shifted, true);
    const sep = Math.hypot(res.x - 1.0, res.z - 1.0);
    assert.ok(sep >= r1 + r2 + 0.055, `Esperada separacao >= ${r1 + r2 + 0.06}, obtido ${sep}`);
    assert.ok(res.x >= ROOM_BOUNDS.minX + r2 && res.x <= ROOM_BOUNDS.maxX - r2);
    assert.ok(res.z >= ROOM_BOUNDS.minZ + r2 && res.z <= ROOM_BOUNDS.maxZ - r2);
  });

  it('evita bancada, palete e paredes no drop no chao', () => {
    const workbenchBox: Aabb2D = { minX: 1.5, maxX: 3.6, minZ: -2.8, maxZ: -1.9 };
    const palletBox: Aabb2D = { minX: -3.8, maxX: -2.4, minZ: -2.8, maxZ: -1.6 };
    const r = getItemOccupancyRadius('balde_resina');
    const res = findNearestFreeFloorPosition({
      desiredX: 2.5,
      desiredZ: -2.3,
      itemRadius: r,
      roomBounds: ROOM_BOUNDS,
      solidBoxes: [workbenchBox, palletBox],
      otherCircles: [],
      playerCircle: { x: 2.5, z: -1.2, radius: 0.34 },
    });
    assert.equal(res.shifted, true);
    assert.equal(circleIntersectsAabb2D(res.x, res.z, r + 0.04, workbenchBox), false);
    assert.equal(circleIntersectsAabb2D(res.x, res.z, r + 0.04, palletBox), false);
  });

  it('posiciona na bancada sem sobrepor balanca nem galoes e retorna null se tampo cheio', () => {
    const scaleCircle = { id: 'digital_scale', x: -0.45, z: 0.0, radius: 0.24 };
    const gallonCircle = { id: 'balde_resina', x: 0.25, z: 0.0, radius: 0.18 };
    const rCat = getItemOccupancyRadius('catalyst_bottle');

    const spot = findNearestFreeBenchPosition({
      desiredLocalX: -0.45,
      desiredLocalZ: 0.0,
      itemRadius: rCat,
      halfW: 0.98,
      halfD: 0.28,
      occupiedLocalCircles: [scaleCircle, gallonCircle],
    });
    assert.ok(spot, 'Deveria encontrar espaco livre no tampo da bancada');
    assert.equal(spot.shifted, true);
    assert.ok(Math.hypot(spot.localX - scaleCircle.x, spot.localZ - scaleCircle.z) >= rCat + scaleCircle.radius + 0.039);
    assert.ok(Math.hypot(spot.localX - gallonCircle.x, spot.localZ - gallonCircle.z) >= rCat + gallonCircle.radius + 0.039);

    // Tampo completamente lotado -> retorna null para fallback seguro no chao
    const fullSpots = [
      { id: 'a', x: -0.75, z: 0, radius: 0.24 },
      { id: 'b', x: -0.25, z: 0, radius: 0.24 },
      { id: 'c', x: 0.25, z: 0, radius: 0.24 },
      { id: 'd', x: 0.75, z: 0, radius: 0.24 },
    ];
    const noSpot = findNearestFreeBenchPosition({
      desiredLocalX: 0,
      desiredLocalZ: 0,
      itemRadius: 0.22,
      halfW: 0.98,
      halfD: 0.28,
      occupiedLocalCircles: fullSpots,
    });
    assert.equal(noSpot, null);
  });
});

describe('3. Colisao Solida + Esbarrao Fisico e Tombamento Realista ao Correr', () => {
  it('resolveCircleOutOfAabb2D empurra para fora pelo menor eixo permitindo deslizamento', () => {
    const box: Aabb2D = { minX: 0, maxX: 2, minZ: 0, maxZ: 1 };
    const res = resolveCircleOutOfAabb2D(1.0, 1.15, 0.3, box);
    assert.equal(res.collided, true);
    assert.ok(res.z >= 1.3, `Esperado z >= 1.3, obtido ${res.z}`);
    assert.equal(res.nx, 0);
    assert.equal(res.nz, 1);
  });

  it('balde/galao cheio (>0.5kg ou >10%) atua como obstaculo pesado estavel bloqueando o Paulao sem tombar nem deslizar', () => {
    assert.equal(isLooseBodyHeavyStable({ contentsKg: 0.51, fillRatio01: 0 }), true);
    assert.equal(isLooseBodyHeavyStable({ contentsKg: 0, fillRatio01: 0.11 }), true);
    assert.equal(
      isLooseBodyHeavyStable({ contentsKg: HEAVY_OBSTACLE_WEIGHT_KG, fillRatio01: HEAVY_OBSTACLE_FILL_RATIO }),
      false
    );

    const fullResin = createBody('balde_resina', 0.42, 0.0, 12.0, 1.0);
    const partialBucket = createBody('mixing_bucket', 0.42, 0.0, 0.35, 0.25); // > 10%
    const partialPrimer = createBody('primer_gallon', 0.42, 0.0, 1.8, 0.5);
    const runSpeed = 3.9; // correndo forte acima de RUNNING_TOPPLE_SPEED_THRESHOLD

    for (const heavy of [fullResin, partialBucket, partialPrimer]) {
      const startX = heavy.x;
      const startZ = heavy.z;
      const res = stepLooseFloorPhysics(
        [heavy],
        { x: 0.0, z: 0.0, vx: runSpeed, vz: 0.0, radius: 0.31 },
        ROOM_BOUNDS,
        [],
        1 / 60
      );

      assert.equal(heavy.isToppled, false, `${heavy.id} cheio nunca pode tombar`);
      assert.equal(heavy.vx, 0, `${heavy.id} cheio nao pode sair deslizando`);
      assert.equal(heavy.vz, 0, `${heavy.id} cheio nao pode sair deslizando`);
      assert.equal(heavy.x, startX, `${heavy.id} cheio deve permanecer firme no lugar`);
      assert.equal(heavy.z, startZ, `${heavy.id} cheio deve permanecer firme no lugar`);
      assert.equal(heavy.tiltX, 0, `${heavy.id} cheio nao pode inclinar`);
      assert.equal(heavy.tiltZ, 0, `${heavy.id} cheio nao pode inclinar`);
      assert.ok(
        res.playerPushbackX < -0.01,
        `${heavy.id} cheio deve bloquear suavemente o avanco do Paulao`
      );
    }
  });

  it('ao caminhar, balde vazio desliza e inclina suavemente enquanto galao pesado permanece imovel e bloqueia o personagem', () => {
    const emptyBucket = createBody('mixing_bucket', 0.42, 0.0, 0, 0);
    const heavyGallon = createBody('balde_resina', 0.42, 0.0, 12.0, 1.0);
    const walkSpeed = 2.1; // < RUNNING_TOPPLE_SPEED_THRESHOLD (2.65)
    assert.ok(walkSpeed < RUNNING_TOPPLE_SPEED_THRESHOLD);

    const resBucket = stepLooseFloorPhysics(
      [emptyBucket],
      { x: 0.0, z: 0.0, vx: walkSpeed, vz: 0.0, radius: 0.31 },
      ROOM_BOUNDS,
      [],
      1 / 60
    );
    const resGallon = stepLooseFloorPhysics(
      [heavyGallon],
      { x: 0.0, z: 0.0, vx: walkSpeed, vz: 0.0, radius: 0.31 },
      ROOM_BOUNDS,
      [],
      1 / 60
    );

    assert.equal(resBucket.bumpEvents.length, 1);
    assert.equal(resBucket.bumpEvents[0].isHollowPlastic, true);
    assert.equal(resGallon.bumpEvents.length, 1);
    assert.equal(resGallon.bumpEvents[0].isHollowPlastic, false);
    assert.equal(emptyBucket.isToppled, false);
    assert.equal(heavyGallon.vx, 0);
    assert.ok(emptyBucket.vx > heavyGallon.vx, 'Balde vazio deve deslizar enquanto galao cheio permanece firme');
    assert.ok(resGallon.playerPushbackX < -0.01, 'Galao cheio deve bloquear suavemente o Paulao');

    let maxObservedTilt = 0;
    for (let f = 0; f < 90; f++) {
      stepLooseFloorPhysics(
        [emptyBucket],
        { x: -2.0, z: -2.0, vx: 0, vz: 0, radius: 0.31 },
        ROOM_BOUNDS,
        [],
        1 / 60
      );
      stepLooseFloorPhysics(
        [heavyGallon],
        { x: -2.0, z: -2.0, vx: 0, vz: 0, radius: 0.31 },
        ROOM_BOUNDS,
        [],
        1 / 60
      );
      maxObservedTilt = Math.max(maxObservedTilt, Math.abs(emptyBucket.tiltZ), Math.abs(emptyBucket.tiltX));
    }

    assert.ok(maxObservedTilt > 0.02, 'Balde vazio deve inclinar levemente no impacto de caminhada');
    assert.ok(maxObservedTilt <= emptyBucket.maxTiltRad + 1e-6, 'Inclinacao de caminhada nao excede limite');
    assert.ok(Math.abs(emptyBucket.tiltX) < 0.01 && Math.abs(emptyBucket.tiltZ) < 0.01, 'Balde deve voltar a vertical');
    assert.equal(emptyBucket.vx, 0, 'Atrito no piso deve parar o balde');
    assert.ok(emptyBucket.x > heavyGallon.x, 'Balde vazio deve deslizar enquanto galao cheio nao se desloca');
  });

  it('balde vazio rolando rebate contra galao cheio sem mover o galao cheio', () => {
    const emptyBucket = createBody('mixing_bucket', 0.0, 0.0, 0, 0);
    const fullGallon = createBody('balde_resina', 0.45, 0.0, 12.0, 1.0);
    emptyBucket.vx = 2.4;

    for (let f = 0; f < 30; f++) {
      stepLooseFloorPhysics(
        [emptyBucket, fullGallon],
        { x: -3.0, z: -3.0, vx: 0, vz: 0, radius: 0.31 },
        ROOM_BOUNDS,
        [],
        1 / 60
      );
    }

    assert.equal(fullGallon.x, 0.45, 'Galao cheio nao deve ser empurrado por balde vazio');
    assert.equal(fullGallon.vx, 0);
    assert.ok(emptyBucket.x <= fullGallon.x - (emptyBucket.radius + fullGallon.radius));
  });

  it('somente quando vazio (<=0.5kg e <=10%) tomba fisicamente ate ~85-90 graus com compensacao Y, quique/rolamento e restaura ao pegar', () => {
    const bucket = createBody('mixing_bucket', 0.42, 0.0, 0, 0);
    const primer = createBody('primer_gallon', 0.0, 0.42, 0, 0);
    const runSpeed = 3.8; // >= RUNNING_TOPPLE_SPEED_THRESHOLD (2.65)

    // Impacto correndo em +X no balde e em +Z no galao de primer
    const hit1 = stepLooseFloorPhysics(
      [bucket],
      { x: 0.0, z: 0.0, vx: runSpeed, vz: 0.0, radius: 0.31 },
      ROOM_BOUNDS,
      [],
      1 / 60
    );
    const hit2 = stepLooseFloorPhysics(
      [primer],
      { x: 0.0, z: 0.0, vx: 0.0, vz: runSpeed, radius: 0.31 },
      ROOM_BOUNDS,
      [],
      1 / 60
    );

    assert.equal(hit1.bumpEvents.length, 1);
    assert.equal(hit2.bumpEvents.length, 1);
    assert.equal(bucket.isToppled, true, 'Balde atingido correndo deve iniciar tombamento');
    assert.equal(primer.isToppled, true, 'Galao de Primer atingido correndo deve iniciar tombamento');

    let secondaryBounceSounds = 0;
    for (let f = 0; f < 110; f++) {
      const s1 = stepLooseFloorPhysics(
        [bucket, primer],
        { x: -3.0, z: -3.0, vx: 0, vz: 0, radius: 0.31 },
        ROOM_BOUNDS,
        [],
        1 / 60
      );
      secondaryBounceSounds += s1.bumpEvents.length;
    }

    // Verifica que girou suavemente ate ~85-90 graus (~1.52 rad) deitando de lado no chao
    const restDegBucket = ((bucket.toppleAngleRad ?? 0) * 180) / Math.PI;
    const restDegPrimer = ((primer.toppleAngleRad ?? 0) * 180) / Math.PI;
    assert.ok(restDegBucket >= 85 && restDegBucket <= 90, `Angulo de tombamento esperado 85..90 deg, obtido ${restDegBucket}`);
    assert.ok(restDegPrimer >= 85 && restDegPrimer <= 90, `Angulo de tombamento esperado 85..90 deg, obtido ${restDegPrimer}`);
    assert.ok(Math.abs(bucket.tiltZ) > 1.45, 'Impacto em +X deve tombar o balde em torno do eixo Z');
    assert.ok(Math.abs(primer.tiltX) > 1.45, 'Impacto em +Z deve tombar o galao em torno do eixo X');
    assert.ok((bucket.yOffset ?? 0) >= 0.14, 'Ajuste vertical yOffset deve impedir o balde deitado de afundar no piso');
    assert.ok((primer.yOffset ?? 0) >= 0.11, 'Ajuste vertical yOffset deve impedir o galao deitado de afundar no piso');
    assert.ok((bucket.toppleBounceCount ?? 0) >= 1, 'Deve registrar quique amortecido ao tocar de lado no chao');
    assert.ok(secondaryBounceSounds >= 1, 'Quique do tombamento deve emitir som procedural de impacto');

    // Ao pegar o galao ou balde tombado, restaura automaticamente para a posicao vertical
    resetLooseFloorBodyUpright(bucket);
    resetLooseFloorBodyUpright(primer);
    assert.equal(bucket.isToppled, false);
    assert.equal(bucket.tiltX, 0);
    assert.equal(bucket.tiltZ, 0);
    assert.equal(bucket.yOffset, 0);
    assert.equal(primer.isToppled, false);
    assert.equal(primer.tiltX, 0);
    assert.equal(primer.tiltZ, 0);
    assert.equal(primer.yOffset, 0);
  });

  it('impede baldes empurrados de atravessar paredes, obstaculos solidos ou uns aos outros', () => {
    const b1 = createBody('mixing_bucket', ROOM_BOUNDS.maxX - 0.32, 0.0);
    const b2 = createBody('bucket_2', ROOM_BOUNDS.maxX - 0.72, 0.0);
    const solidBench: Aabb2D = { minX: -2.0, maxX: -0.5, minZ: -1.0, maxZ: 1.0 };

    let lastPushbackX = 0;
    for (let f = 0; f < 45; f++) {
      const step = stepLooseFloorPhysics(
        [b1, b2],
        { x: ROOM_BOUNDS.maxX - 1.05, z: 0.0, vx: 3.6, vz: 0.0, radius: 0.31 },
        ROOM_BOUNDS,
        [solidBench],
        1 / 60
      );
      if (Math.abs(step.playerPushbackX) > 0) {
        lastPushbackX = step.playerPushbackX;
      }
    }

    assert.ok(b1.x <= ROOM_BOUNDS.maxX - b1.radius - 0.059, 'Balde 1 nunca pode atravessar a parede');
    assert.ok(b2.x <= ROOM_BOUNDS.maxX - b2.radius - 0.059, 'Balde 2 nunca pode atravessar a parede');
    const distBetween = Math.hypot(b1.x - b2.x, b1.z - b2.z);
    assert.ok(distBetween >= b1.radius + b2.radius - 0.02, 'Baldes nao podem se sobrepor apos esbarrao');
    assert.ok(lastPushbackX <= 0, 'Pushback deve manter Paulao fora do objeto prensado na parede');
    assert.ok(Math.abs((b2.toppleAngleRad ?? 0) - TOPPLE_REST_ANGLE_RAD) < 0.25);
  });
});

describe('4. Contratos de Integracao e Protecao de Escopo', () => {
  it('engine.ts conecta TAB/L1 e R/R1 para seletor sob demanda, suporta primer_gallon e stepLooseFloorBumpPhysics sem alterar gamepadController.ts', () => {
    const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');
    assert.ok(engineSrc.includes("workstation.triggerProximitySelector('left')"));
    assert.ok(engineSrc.includes("workstation.triggerProximitySelector('right')"));
    assert.ok(engineSrc.includes('workstation.stepLooseFloorBumpPhysics('));
    assert.ok(engineSrc.includes("primer_gallon: 'primer_gallon'"));
  });

  it('workstation.ts separa primer_gallon do degreaser_bottle e aplica tombamento com yOffset e reset ao pegar', () => {
    const wsSrc = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
    assert.ok(wsSrc.includes("pushCandidate('degreaser_bottle', rawDegDist)"));
    assert.ok(wsSrc.includes("pushCandidate('primer_gallon', rawPrimerDist)"));
    assert.ok(wsSrc.includes('resetLooseFloorBodyUpright('));
    assert.ok(wsSrc.includes('obj.position.y = -stationPos.y + (body.yOffset ?? 0)'));
    assert.ok(wsSrc.includes('playPlasticBumpSound('));
  });

  it('workstation.ts mantém Trena a Laser na Gaveta 5 deitada e Régua de Nível visível no suporte lateral externo da caixa', () => {
    const wsSrc = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
    assert.ok(wsSrc.includes("title: 'Gaveta 5 — Trena'"));
    assert.ok(wsSrc.includes("items: ['laser_meter']"));
    assert.ok(wsSrc.includes('toolboxSocketLeftSpiritLevel'));
    assert.ok(wsSrc.includes('this.toolboxSocketLeftSpiritLevel.add(spiritLevelLateralGroup)'));
    assert.ok(wsSrc.includes("'spirit_level',\n      this.toolboxSocketLeftSpiritLevel"));
    assert.ok(wsSrc.includes('isMountedOnToolboxSide'));
    assert.ok(wsSrc.includes('isLooseBodyHeavyStable('));
  });

  it('toolAudio.ts exporta playPlasticBumpSound', () => {
    const audioSrc = fs.readFileSync(path.resolve('src/utils/toolAudio.ts'), 'utf8');
    assert.ok(audioSrc.includes('export function playPlasticBumpSound('));
  });
});

