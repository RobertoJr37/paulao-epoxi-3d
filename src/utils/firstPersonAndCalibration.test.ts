import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  DEV_CALIBRATION_TARGETS,
  DEV_STATIC_TIMELINE_FRAME_STEP,
  buildDevCalibrationExportJson,
  clearDevStaticPoseFreeze,
  createDefaultDevCalibrationState,
  getDevCalibrationState,
  getDevStaticPoseFreezeState,
  getHandSurfaceClampEnabled,
  isStaticPoseTargetId,
  resetDevCalibrationTarget,
  setDevCalibrationAxis,
  setDevPosture,
  setDevStaticPoseFreeze,
  setDevStaticPoseTimeline,
  stepDevStaticPoseFrame,
} from '../scene/devCalibration.ts';
import { setGallonPouringCapHidden } from '../scene/gallon3DModel.ts';
import {
  applyRawDosageLiquidMaterial,
  createParabolicStreamBufferGeometry,
  updateParabolicStreamGeometry,
} from '../scene/workstation.ts';

describe('DevCalibration — JSON Calibrado Padrão, Poses Estáticas e Timeline Quadro-a-Quadro', () => {
  beforeEach(() => {
    clearDevStaticPoseFreeze();
    resetDevCalibrationTarget('bucket_transfer_pose');
    resetDevCalibrationTarget('floor_pour_pose');
    resetDevCalibrationTarget('run_pose');
  });

  it('aplica o JSON calibrado padrão em left_hand, right_hand, pouring_resin e floor_pour_pose', () => {
    const defaults = createDefaultDevCalibrationState();

    assert.equal(getHandSurfaceClampEnabled(), false);

    assert.deepEqual(defaults.left_hand.pos, { x: -0.19, y: 0.285, z: 0.2 });
    assert.deepEqual(defaults.left_hand.rotDeg, { x: 30, y: 101.5, z: -11 });
    assert.equal(defaults.left_hand.elbowHeightPct, -45);
    assert.deepEqual(defaults.left_hand.fingerPose, {
      enabled: true,
      fingersCurlPct: 50,
      thumbCurlPct: 0,
      thumbSpreadDeg: 45,
    });

    assert.deepEqual(defaults.right_hand.pos, { x: 0.455, y: -1, z: 0.075 });
    assert.deepEqual(defaults.right_hand.rotDeg, { x: 58, y: 180, z: 11 });
    assert.equal(defaults.right_hand.elbowHeightPct, 25);
    assert.deepEqual(defaults.right_hand.fingerPose, {
      enabled: true,
      fingersCurlPct: 5,
      thumbCurlPct: 0,
      thumbSpreadDeg: -45,
    });

    assert.deepEqual(defaults.pouring_resin.pos, { x: -0.175, y: 0, z: 0 });
    assert.deepEqual(defaults.pouring_resin.rotDeg, { x: 15, y: 0, z: 0 });
    assert.deepEqual(defaults.pouring_resin.posture, { crouchKneesPct: 0, spineLeanDeg: 0 });

    assert.deepEqual(defaults.floor_pour_pose.pos, { x: 0.15, y: -0.105, z: -0.08 });
    assert.deepEqual(defaults.floor_pour_pose.rotDeg, { x: -9, y: -3, z: 2 });
    assert.deepEqual(defaults.floor_pour_pose.posture, { crouchKneesPct: 58, spineLeanDeg: -14 });

    for (const poseId of ['bucket_transfer_pose', 'run_pose'] as const) {
      assert.deepEqual(defaults[poseId].pos, { x: 0, y: 0, z: 0 });
      assert.deepEqual(defaults[poseId].rotDeg, { x: 0, y: 0, z: 0 });
      assert.deepEqual(defaults[poseId].posture, { crouchKneesPct: 0, spineLeanDeg: 0 });
    }
  });

  it('inclui os 3 alvos de pose estática na lista e diferencia alvos normais', () => {
    const ids = DEV_CALIBRATION_TARGETS.map((m) => m.id);
    assert.ok(ids.includes('bucket_transfer_pose'));
    assert.ok(ids.includes('floor_pour_pose'));
    assert.ok(ids.includes('run_pose'));
    assert.equal(isStaticPoseTargetId('bucket_transfer_pose'), true);
    assert.equal(isStaticPoseTargetId('floor_pour_pose'), true);
    assert.equal(isStaticPoseTargetId('run_pose'), true);
    assert.equal(isStaticPoseTargetId('left_hand'), false);
    assert.equal(isStaticPoseTargetId('pouring_resin'), false);
  });

  it('gerencia congelamento estático, timeline padrão e avanço/retrocesso quadro a quadro', () => {
    assert.deepEqual(getDevStaticPoseFreezeState(), {
      enabled: false,
      poseId: null,
      timelineProgress01: 0.28,
    });

    setDevStaticPoseFreeze(true, 'bucket_transfer_pose');
    assert.deepEqual(getDevStaticPoseFreezeState(), {
      enabled: true,
      poseId: 'bucket_transfer_pose',
      timelineProgress01: 0.55,
    });

    // Avança 1 frame e verifica incremento exato de 1/30
    stepDevStaticPoseFrame(1);
    const afterStepForward = getDevStaticPoseFreezeState().timelineProgress01;
    assert.ok(
      Math.abs(afterStepForward - (0.55 + DEV_STATIC_TIMELINE_FRAME_STEP)) < 1e-3,
      `esperado ~${0.55 + DEV_STATIC_TIMELINE_FRAME_STEP}, recebido ${afterStepForward}`
    );

    // Clamping em [0, 1] para poses de despejo
    setDevStaticPoseTimeline(0.99);
    stepDevStaticPoseFrame(2);
    assert.equal(getDevStaticPoseFreezeState().timelineProgress01, 1);

    setDevStaticPoseTimeline(0.01);
    stepDevStaticPoseFrame(-2);
    assert.equal(getDevStaticPoseFreezeState().timelineProgress01, 0);

    // Wrap cíclico em [0, 1) para corrida (run_pose)
    setDevStaticPoseFreeze(true, 'run_pose');
    assert.equal(getDevStaticPoseFreezeState().timelineProgress01, 0.28);
    setDevStaticPoseTimeline(0.99);
    stepDevStaticPoseFrame(1);
    assert.ok(getDevStaticPoseFreezeState().timelineProgress01 < 0.1);

    setDevStaticPoseFreeze(false);
    assert.equal(getDevStaticPoseFreezeState().enabled, false);
    assert.equal(getDevStaticPoseFreezeState().poseId, null);

    setDevStaticPoseFreeze(true, 'floor_pour_pose');
    clearDevStaticPoseFreeze();
    assert.equal(getDevStaticPoseFreezeState().enabled, false);
    assert.equal(getDevStaticPoseFreezeState().poseId, null);
  });

  it('persiste e exporta pos, rotDeg, rotRad e posture dos 3 alvos de pose estática', () => {
    setDevCalibrationAxis('bucket_transfer_pose', 'pos', 'y', 0.085);
    setDevCalibrationAxis('bucket_transfer_pose', 'rotDeg', 'x', 22.5);
    setDevPosture('bucket_transfer_pose', { crouchKneesPct: 18, spineLeanDeg: 14.5 });

    setDevCalibrationAxis('floor_pour_pose', 'pos', 'z', -0.06);
    setDevPosture('floor_pour_pose', { crouchKneesPct: 62, spineLeanDeg: 31 });

    setDevCalibrationAxis('run_pose', 'pos', 'y', -0.04);
    setDevCalibrationAxis('run_pose', 'rotDeg', 'y', 6);
    setDevPosture('run_pose', { crouchKneesPct: 24, spineLeanDeg: 16 });

    const st = getDevCalibrationState();
    assert.equal(st.bucket_transfer_pose.pos.y, 0.085);
    assert.equal(st.bucket_transfer_pose.rotDeg.x, 22.5);
    assert.deepEqual(st.bucket_transfer_pose.posture, { crouchKneesPct: 18, spineLeanDeg: 14.5 });
    assert.deepEqual(st.floor_pour_pose.posture, { crouchKneesPct: 62, spineLeanDeg: 31 });
    assert.deepEqual(st.run_pose.posture, { crouchKneesPct: 24, spineLeanDeg: 16 });

    const exported = JSON.parse(buildDevCalibrationExportJson());
    assert.equal(exported.bucket_transfer_pose.pos.y, 0.085);
    assert.equal(exported.bucket_transfer_pose.posture.crouchKneesPct, 18);
    assert.equal(exported.floor_pour_pose.pos.z, -0.06);
    assert.equal(exported.floor_pour_pose.posture.spineLeanDeg, 31);
    assert.equal(exported.run_pose.pos.y, -0.04);
    assert.equal(exported.run_pose.posture.crouchKneesPct, 24);
  });
});

describe('Tampa no Despejo, Resina Viscosa, Jato Parabólico e F9 Timeline', () => {
  it('esconde a tampa do galão procedural ao despejar e exibe bocal escuro, restaurando ao parar', () => {
    const jerrycan = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.34, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    body.name = 'jerrycan_body';
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.037, 0.036, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    cap.name = 'jerrycan_cap_resin_a';
    cap.position.set(-0.068, 0.398, 0);
    jerrycan.add(body, cap);

    setGallonPouringCapHidden(jerrycan, true);
    assert.equal(cap.visible, false);
    const openingDuringPour = jerrycan.getObjectByName('gallon_pour_opening_ring');
    assert.ok(openingDuringPour);
    assert.equal(openingDuringPour.visible, true);

    setGallonPouringCapHidden(jerrycan, false);
    assert.equal(cap.visible, true);
    assert.equal(openingDuringPour.visible, false);
  });

  it('aplica clipping plane em galão .GLB de malha única durante despejo e restaura ao finalizar', () => {
    const glbGallon = new THREE.Group();
    glbGallon.userData.isGlbGallon = true;
    const anchor = new THREE.Group();
    anchor.name = 'gallon_glb_anchor';
    const mat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
    const mergedMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.38, 16), mat);
    mergedMesh.position.set(0, 0.19, 0);
    anchor.add(mergedMesh);
    glbGallon.add(anchor);

    setGallonPouringCapHidden(glbGallon, true);
    assert.ok(Array.isArray(mat.clippingPlanes) && mat.clippingPlanes.length === 1);
    const opening = glbGallon.getObjectByName('gallon_pour_opening_ring');
    assert.ok(opening && opening.visible);

    setGallonPouringCapHidden(glbGallon, false);
    assert.equal(mat.clippingPlanes, null);
    assert.equal(opening.visible, false);
  });

  it('configura Resina A cristalina e Endurecedor B âmbar sem textura leitosa opaca', () => {
    const matA = new THREE.MeshPhysicalMaterial();
    applyRawDosageLiquidMaterial(matA, 'balde_resina');
    assert.equal(matA.map, null);
    assert.equal(matA.transparent, true);
    assert.equal(matA.clearcoat, 1.0);
    assert.ok(matA.roughness <= 0.1);
    assert.ok(matA.opacity > 0.75 && matA.opacity < 0.95);

    const matB = new THREE.MeshPhysicalMaterial();
    applyRawDosageLiquidMaterial(matB, 'catalyst_bottle');
    assert.equal(matB.map, null);
    assert.equal(matB.transparent, true);
    assert.equal(matB.clearcoat, 1.0);
    assert.ok(matB.opacity < matA.opacity);
    assert.notEqual(matA.color.getHex(), matB.color.getHex());
  });

  it('gera jato parabólico contínuo da ponta inicial até a superfície de destino sem lacunas', () => {
    const geo = createParabolicStreamBufferGeometry(18, 14);
    const start = new THREE.Vector3(0.05, 0.42, 0.08);
    const end = new THREE.Vector3(0.18, 0.04, 0.12);
    updateParabolicStreamGeometry(geo, start, end, 0.024, 0.015, 0.03, 1.2);

    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const cols = 15;
    const firstRingCenter = new THREE.Vector3();
    const lastRingCenter = new THREE.Vector3();
    for (let j = 0; j < 14; j++) {
      firstRingCenter.x += posAttr.getX(j);
      firstRingCenter.y += posAttr.getY(j);
      firstRingCenter.z += posAttr.getZ(j);
      const lastIdx = 18 * cols + j;
      lastRingCenter.x += posAttr.getX(lastIdx);
      lastRingCenter.y += posAttr.getY(lastIdx);
      lastRingCenter.z += posAttr.getZ(lastIdx);
    }
    firstRingCenter.divideScalar(14);
    lastRingCenter.divideScalar(14);

    assert.ok(firstRingCenter.distanceTo(start) < 0.005);
    assert.ok(lastRingCenter.distanceTo(end) < 0.005);
  });

  it('App.tsx, engine.ts, DevCalibrationPanel.tsx, paulao.ts e workstation.ts preservam contratos de 1ªP, timeline F9 e batidinhas', () => {
    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    assert.match(appSrc, /keyLower === 'v'[\s\S]*panoramicView\(\)/);
    assert.doesNotMatch(appSrc, /data-testid="view-panoramic-btn"/);

    const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');
    assert.match(engineSrc, /PS4_BUTTONS\.R3[\s\S]*toggleDynamicFirstPersonMode\(\)/);
    assert.match(engineSrc, /camera\.near\s*!==\s*0\.04/);
    assert.match(engineSrc, /paulao\.syncDynamicFirstPersonRig\?\.\(/);
    assert.doesNotMatch(engineSrc, /isPersistentFirstPerson\s*&&\s*!hasAnyEquippedFrameNow/);

    const panelSrc = fs.readFileSync(path.resolve('src/components/DevCalibrationPanel.tsx'), 'utf8');
    assert.match(panelSrc, /Congelar Postura para Ajuste/);
    assert.match(panelSrc, /dev-calib-freeze-pose-btn/);
    assert.match(panelSrc, /dev-calib-timeline-controls/);
    assert.match(panelSrc, /dev-calib-timeline-slider/);
    assert.match(panelSrc, /dev-calib-prev-frame-btn/);
    assert.match(panelSrc, /dev-calib-next-frame-btn/);
    assert.match(panelSrc, /clearDevStaticPoseFreeze/);

    const paulaoSrc = fs.readFileSync(path.resolve('src/scene/paulao.ts'), 'utf8');
    const wsSrc = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');
    assert.match(paulaoSrc, /syncDynamicFirstPersonRig:/);
    assert.match(paulaoSrc, /getDevStaticPoseFreezeState/);
    assert.match(paulaoSrc, /timelineProgress01/);
    assert.match(paulaoSrc, /pourTapHit/);
    assert.match(paulaoSrc, /bucket_transfer_pose/);
    assert.match(paulaoSrc, /floor_pour_pose/);
    assert.match(paulaoSrc, /run_pose/);
    assert.match(wsSrc, /getDevStaticPoseFreezeState/);
    assert.match(wsSrc, /setGallonPouringCapHidden/);
    assert.match(wsSrc, /updateParabolicStreamGeometry/);
    assert.match(wsSrc, /playPlasticBumpSound/);
    assert.match(panelSrc, /Calibrador de Encaixes/);
    assert.match(panelSrc, /Travar Pose \(Preview\)/);
    assert.match(panelSrc, /Resetar Pose Atual/);
    assert.match(panelSrc, /Resetar Tudo/);
    assert.match(panelSrc, /Copiar JSON/);
  });

  it('provides Calibrador de Encaixes with all 6 pose targets, arm & socket offsets, preview lock, and JSON export', async () => {
    const mod = await import('../scene/devCalibration.ts');
    const poseIds = mod.DEV_SOCKET_POSE_TARGETS.map((p) => p.id);
    assert.deepEqual(poseIds, [
      'carry_box_2h',
      'hold_item_left',
      'hold_item_right',
      'push_cart',
      'toggle_door',
      'toggle_window',
    ]);

    mod.resetAllDevSocketPoses();
    mod.setDevSocketPoseActiveId('carry_box_2h');
    assert.equal(mod.getDevSocketPoseState().activePoseId, 'carry_box_2h');

    mod.setDevSocketPosePreviewLocked(true);
    assert.equal(mod.getDevSocketPoseState().previewLocked, true);
    mod.setDevSocketPosePreviewLocked(false);
    assert.equal(mod.getDevSocketPoseState().previewLocked, false);

    mod.setDevSocketPoseArmAxis('carry_box_2h', 'leftShoulderRotDeg', 'x', -32.5);
    mod.setDevSocketPoseArmAxis('carry_box_2h', 'rightElbowRotDeg', 'z', 18.0);
    mod.setDevSocketPoseOffsetAxis('carry_box_2h', 'offsetPos', 'z', 0.085);
    mod.setDevSocketPoseOffsetAxis('carry_box_2h', 'offsetRotDeg', 'y', -12.5);

    const entry = mod.getDevSocketPoseEntry('carry_box_2h');
    assert.equal(entry.leftShoulderRotDeg.x, -32.5);
    assert.equal(entry.rightElbowRotDeg.z, 18);
    assert.equal(entry.offsetPos.z, 0.085);
    assert.equal(entry.offsetRotDeg.y, -12.5);

    const exportedJson = JSON.parse(mod.buildDevSocketPoseExportJson());
    assert.equal(exportedJson.activePoseId, 'carry_box_2h');
    assert.equal(exportedJson.socketPoses.carry_box_2h.armsDeg.leftShoulderRotDeg.x, -32.5);
    assert.equal(exportedJson.socketPoses.carry_box_2h.offsetPos.posZ, 0.085);
    assert.equal(exportedJson.socketPoses.carry_box_2h.offsetRotDeg.rotY, -12.5);

    mod.resetDevSocketPoseEntry('carry_box_2h');
    assert.equal(mod.getDevSocketPoseEntry('carry_box_2h').leftShoulderRotDeg.x, 0);
    assert.equal(mod.getDevSocketPoseEntry('carry_box_2h').offsetPos.z, 0);
  });

  it('enforces 3rd-person console camera as default, -10° to +50° pitch limits, 0.20m raycast wall collision, R3 1st-person, and V panoramic toggle without HUD pill', () => {
    const engineSrc = fs.readFileSync(path.resolve('src/scene/engine.ts'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

    // 1. 3ª pessoa padrão estilo console (~2.85m de distância, olhando para torso/cabeça ~1.30m)
    assert.match(engineSrc, /THIRD_PERSON_DEFAULT_DISTANCE_M\s*=\s*2\.85/);
    assert.match(engineSrc, /THIRD_PERSON_TARGET_HEIGHT_M\s*=\s*1\.30/);
    assert.match(engineSrc, /computeThirdPersonConsoleCameraPose/);
    assert.match(engineSrc, /isPanoramicViewActive\s*=\s*false/);

    // 2. Limites verticais (-10° até +50°) + Raycast anti-colisão com paredes (margem 0.20m)
    assert.match(
      engineSrc,
      /THIRD_PERSON_MIN_POLAR_ANGLE\s*=\s*Math\.PI\s*\/\s*2\s*-\s*THREE\.MathUtils\.degToRad\(50\)/
    );
    assert.match(
      engineSrc,
      /THIRD_PERSON_MAX_POLAR_ANGLE\s*=\s*Math\.PI\s*\/\s*2\s*\+\s*THREE\.MathUtils\.degToRad\(10\)/
    );
    assert.match(engineSrc, /CAMERA_WALL_SAFETY_MARGIN_M\s*=\s*0\.20/);
    assert.match(engineSrc, /computeSafeCameraDistanceFromTarget/);

    // 3. R3 alterna 1ª pessoa e V alterna Visão Panorâmica sem botão no HUD
    assert.match(engineSrc, /PS4_BUTTONS\.R3[\s\S]*toggleDynamicFirstPersonMode\(\)/);
    assert.match(appSrc, /keyLower === 'v'[\s\S]*panoramicView\(\)/);
    assert.doesNotMatch(appSrc, /data-testid="view-panoramic-btn"/);
  });
});



