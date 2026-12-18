import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  GLB_REAL_SIZE_TARGET_SPECS,
  REPLACEABLE_SCENE_TARGETS,
  normalizeGlbObjectToTargetMeters,
} from '../scene/glbModelManager.ts';

test('trash_bin is intentionally excluded from real-size auto-normalization so its exact position and scale stay untouched', () => {
  assert.equal(GLB_REAL_SIZE_TARGET_SPECS.trash_bin, undefined);
});

test('normalizeGlbObjectToTargetMeters shrinks giant imported meshes to exact real-world meters and grounds min.y = 0', () => {
  const cases: Array<{
    targetId: string;
    giantDims: [number, number, number];
    expectedMaxDim: number;
    expectGroundedZero: boolean;
  }> = [
    {
      targetId: 'laser_meter',
      giantDims: [10.0, 4.0, 6.0],
      expectedMaxDim: 0.09,
      expectGroundedZero: true,
    },
    {
      targetId: 'orbital_sander',
      giantDims: [5.4, 3.2, 4.0],
      expectedMaxDim: 0.27,
      expectGroundedZero: true,
    },
    {
      targetId: 'espatula_acabamento',
      giantDims: [2.0, 0.4, 8.8],
      expectedMaxDim: 0.22,
      expectGroundedZero: true,
    },
    {
      targetId: 'estilete',
      giantDims: [0.8, 6.0, 1.2],
      expectedMaxDim: 0.15,
      expectGroundedZero: false,
    },
    {
      targetId: 'oculos_protecao',
      giantDims: [4.5, 1.5, 3.6],
      expectedMaxDim: 0.15,
      expectGroundedZero: true,
    },
    {
      targetId: 'luvas_limpas',
      giantDims: [7.2, 1.0, 5.0],
      expectedMaxDim: 0.24,
      expectGroundedZero: true,
    },
    {
      targetId: 'luvas_sujas',
      giantDims: [7.2, 1.0, 5.0],
      expectedMaxDim: 0.24,
      expectGroundedZero: true,
    },
  ];

  for (const tc of cases) {
    const spec = GLB_REAL_SIZE_TARGET_SPECS[tc.targetId];
    assert.ok(spec, `Expected real-size spec for ${tc.targetId}`);
    assert.equal(spec.targetSizeM, tc.expectedMaxDim);

    const parsedRoot = new THREE.Group();
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(tc.giantDims[0], tc.giantDims[1], tc.giantDims[2]),
      new THREE.MeshBasicMaterial()
    );
    // Offset mesh far off origin to verify centering + grounding
    mesh.position.set(12.5, -4.2, 8.3);
    parsedRoot.add(mesh);

    const result = normalizeGlbObjectToTargetMeters(parsedRoot, spec, 1);
    assert.ok(result, `Expected normalization result for ${tc.targetId}`);

    parsedRoot.updateMatrixWorld(true);
    const finalBox = new THREE.Box3().setFromObject(parsedRoot);
    const finalSize = new THREE.Vector3();
    const finalCenter = new THREE.Vector3();
    finalBox.getSize(finalSize);
    finalBox.getCenter(finalCenter);

    const maxDim = Math.max(finalSize.x, finalSize.y, finalSize.z);
    assert.ok(
      Math.abs(maxDim - tc.expectedMaxDim) < 1e-4,
      `${tc.targetId}: expected maxDim=${tc.expectedMaxDim}, got ${maxDim}`
    );
    assert.ok(Math.abs(finalCenter.x) < 1e-4, `${tc.targetId}: expected centered X`);
    assert.ok(Math.abs(finalCenter.z) < 1e-4, `${tc.targetId}: expected centered Z`);
    if (tc.expectGroundedZero) {
      assert.ok(
        Math.abs(finalBox.min.y) < 1e-4,
        `${tc.targetId}: expected grounded min.y=0, got ${finalBox.min.y}`
      );
    } else {
      assert.ok(
        Math.abs(finalCenter.y) < 1e-4,
        `${tc.targetId}: expected centered Y for pocket/hand item, got ${finalCenter.y}`
      );
    }
  }
});

test('F9 Modo A exposes estilete, oculos_protecao, luvas_limpas, and luvas_sujas under EPI & Personagem', () => {
  const byId = new Map(REPLACEABLE_SCENE_TARGETS.map((t) => [t.id, t]));
  for (const id of ['estilete', 'oculos_protecao', 'luvas_limpas', 'luvas_sujas']) {
    const entry = byId.get(id);
    assert.ok(entry, `Missing F9 Modo A target: ${id}`);
    assert.equal(entry.groupLabel, 'EPI & Personagem');
  }

  const panelSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DevCalibrationPanel.tsx'),
    'utf8'
  );
  assert.match(panelSrc, /'EPI & Personagem'/);
});

test('workstation, paulao, and engine wire spatula on old radio spot, radio on kitchen peninsula, sander on left tarp, trena on bench, estilete in pocket, and clean/dirty gloves', () => {
  const workstationSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/scene/workstation.ts'),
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

  // Espátula ocupando exatamente a antiga vaga da caixa Bluetooth (-0.84, 0.800, -0.56)
  assert.match(
    workstationSrc,
    /espatula_acabamento:\s*\{\s*position:\s*\{\s*x:\s*-0\.84,\s*y:\s*0\.800,\s*z:\s*-0\.56\s*\}/
  );
  // Trena apoiada sobre a bancada
  assert.match(
    workstationSrc,
    /laser_meter:\s*\{\s*position:\s*\{\s*x:\s*-2\.62,\s*y:\s*0\.800,\s*z:\s*-0\.34\s*\}/
  );
  // Lixadeira apoiada sobre a lona preta ao lado esquerdo da bancada
  assert.match(
    workstationSrc,
    /orbital_sander:\s*\{\s*position:\s*\{\s*x:\s*-2\.96,\s*y:\s*0\.004,\s*z:\s*0\.24\s*\}/
  );
  // Caixa Bluetooth movida para o balcão de granito da Cozinha Americana
  assert.match(workstationSrc, /private alignJobsiteRadioForEnv\(/);
  assert.match(workstationSrc, /const worldX = 6\.25;\s*const worldY = 0\.920;\s*const worldZ = -4\.12;/);
  // Slots de EPI (óculos, luvas limpas e luvas sujas)
  assert.match(workstationSrc, /clean_nitrile_gloves_pair/);
  assert.match(workstationSrc, /used_nitrile_gloves_pair/);
  assert.match(workstationSrc, /if \(itemId === 'oculos_protecao'\) return this\.safetyGlassesGroup;/);
  assert.match(workstationSrc, /if \(itemId === 'luvas_limpas'\) return this\.cleanNitrileGlovesPair;/);
  assert.match(workstationSrc, /if \(itemId === 'luvas_sujas'\) return this\.usedNitrileGlovesPair;/);

  // Estilete no bolso da calça do Paulão (Hips) + empunhável no rightHandSocket
  assert.match(paulaoSrc, /paulao_pocket_estilete_socket/);
  assert.match(paulaoSrc, /getPocketEstileteGroup:\s*\(\)\s*=>\s*estiletePocketGroup/);
  assert.match(paulaoSrc, /if \(toolId === 'estilete'\)/);

  // Engine ligando todos os novos slots no registerGlbSceneHost
  assert.match(engineSrc, /if \(targetId === 'estilete'\) return paulao\.getPocketEstileteGroup\(\);/);
  assert.match(engineSrc, /if \(targetId === 'luvas_sujas'\)/);
  assert.match(engineSrc, /if \(targetId === 'luvas_limpas'\)/);
});
