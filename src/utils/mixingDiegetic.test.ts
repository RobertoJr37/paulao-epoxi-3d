import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  MIXING_FP_CAMERA_CONFIG,
  getMixingRpmBand,
  getMixingRpmLcdTheme,
  formatMixingLcdTime,
  computeResinHomogenizationVisuals,
  computeDrillMotorAudioParams,
  detectNewlyScrapedEdges,
} from './mixingDiegetic';
import {
  createMixingBucket3D,
  createVerticalMixingRig3D,
  updateMixingBucketCentrifugalVortex,
  updateMixingBucketEdgeAlerts,
} from '../scene/workstation';

test('camera config uses calibrated FOV 45 and locked offsets', () => {
  assert.equal(MIXING_FP_CAMERA_CONFIG.fov, 45);
  assert.equal(MIXING_FP_CAMERA_CONFIG.camOffsetY, 1.57);
  assert.equal(MIXING_FP_CAMERA_CONFIG.camOffsetZ, 0.39);
  assert.equal(MIXING_FP_CAMERA_CONFIG.targetOffsetZ, -0.4);
  assert.ok(MIXING_FP_CAMERA_CONFIG.camOffsetY > MIXING_FP_CAMERA_CONFIG.targetOffsetY);
});

test('LCD theme returns slow (blue/amber), ideal (green), and blinking red (>550 RPM)', () => {
  assert.equal(getMixingRpmBand(0), 'slow');
  assert.equal(getMixingRpmBand(349), 'slow');
  assert.equal(getMixingRpmBand(350), 'ideal');
  assert.equal(getMixingRpmBand(450), 'ideal');
  assert.equal(getMixingRpmBand(550), 'ideal');
  assert.equal(getMixingRpmBand(551), 'over');

  const slowTheme = getMixingRpmLcdTheme(220, 1.0);
  assert.equal(slowTheme.band, 'slow');
  assert.equal(slowTheme.blinkOn, false);

  const idealTheme = getMixingRpmLcdTheme(450, 1.0);
  assert.equal(idealTheme.band, 'ideal');
  assert.equal(idealTheme.bgHex, '#052e16');

  const overOn = getMixingRpmLcdTheme(680, 0.05);
  const overOff = getMixingRpmLcdTheme(680, 0.2);
  assert.equal(overOn.band, 'over');
  assert.equal(overOff.band, 'over');
  assert.notEqual(overOn.blinkOn, overOff.blinkOn);
  assert.notEqual(overOn.bgHex, overOff.bgHex);
});

test('LCD timer formats MM:SS cleanly', () => {
  assert.equal(formatMixingLcdTime(18), '00:18');
  assert.equal(formatMixingLcdTime(10.2), '00:11');
  assert.equal(formatMixingLcdTime(0), '00:00');
  assert.equal(formatMixingLcdTime(75), '01:15');
});

test('resin homogenization starts with strong contrast and reaches smooth uniform at 100%', () => {
  const start = computeResinHomogenizationVisuals(0, 450, 0);
  const mid = computeResinHomogenizationVisuals(50, 450, 0);
  const done = computeResinHomogenizationVisuals(100, 450, 0);

  assert.equal(start.streakContrast, 1);
  assert.ok(mid.streakContrast > 0.3 && mid.streakContrast < 0.7);
  assert.equal(done.streakContrast, 0);
  assert.equal(start.isOverRpm, false);
  assert.equal(start.foamIntensity, 0);

  const over = computeResinHomogenizationVisuals(40, 720, 10);
  assert.equal(over.isOverRpm, true);
  assert.ok(over.foamIntensity > 0.4);
});

test('drill motor audio jumps sharply higher in pitch above 550 RPM', () => {
  const ideal = computeDrillMotorAudioParams(500);
  const over = computeDrillMotorAudioParams(750);
  assert.ok(over.baseFreq > ideal.baseFreq + 180);
  assert.ok(over.filterFreq > ideal.filterFreq + 500);
  assert.ok(over.harmonicFreq / over.baseFreq > ideal.harmonicFreq / ideal.baseFreq);
});

test('detectNewlyScrapedEdges fires only on false -> true transitions', () => {
  const prev = { norte: false, sul: true, leste: false, oeste: false };
  const next = { norte: true, sul: true, leste: false, oeste: true };
  assert.deepEqual(detectNewlyScrapedEdges(prev, next), ['norte', 'oeste']);
  assert.deepEqual(detectNewlyScrapedEdges(next, next), []);
});

test('3D vertical mixer rig embeds tilted LCD screen on upper yellow housing', () => {
  const rig = createVerticalMixingRig3D();
  const lcdGroup = rig.getObjectByName('v_mixer_lcd_group');
  const lcdScreen = rig.getObjectByName('v_mixer_lcd_screen') as THREE.Mesh | undefined;
  assert.ok(lcdGroup, 'v_mixer_lcd_group must exist on mixer rig');
  assert.ok(lcdScreen, 'v_mixer_lcd_screen must exist inside LCD group');
  assert.ok(lcdGroup.position.y >= 0.7 && lcdGroup.position.y <= 0.85, 'LCD sits on upper yellow housing');
  assert.ok(lcdGroup.position.z > 0.05, 'LCD is flush on front housing facing 1st-person camera');
  assert.ok(lcdGroup.rotation.x < -0.3, 'LCD tilts upward toward 1st-person camera');
  assert.ok(rig.userData.leftGripAnchor && rig.userData.rightGripAnchor, 'hand grip anchors preserved');
});

test('3D bucket has surface bubbles (>550 RPM) and 4 inner-wall raw resin buildups that clear when scraped', () => {
  const bucket = createMixingBucket3D('dosado');
  const bubbles = bucket.getObjectByName('vortexBubblesGroup') as THREE.Group | undefined;
  assert.ok(bubbles, 'vortexBubblesGroup must exist');
  assert.ok(bubbles.children.length >= 48, 'abundant foamy bubbles for over-RPM feedback');

  // At ideal 450 RPM with 0 accumulated bubbles, foam stays hidden
  updateMixingBucketCentrifugalVortex(bucket, true, 0.05, 30, 450, 0, { x: 0, z: 0 });
  assert.equal(bubbles.visible, false);

  // Exceeding 550 RPM immediately shows surface bubbles above resin level (y >= 0.272)
  updateMixingBucketCentrifugalVortex(bucket, true, 0.25, 35, 720, 4, { x: 0, z: 0 });
  assert.equal(bubbles.visible, true);
  assert.ok(bubbles.position.y >= 0.272, `bubbles sit on surface, got y=${bubbles.position.y}`);

  // 4 inner-wall raw resin buildup smears at N/S/E/W
  const n = bucket.getObjectByName('edgeAlertNorte') as THREE.Mesh | undefined;
  const s = bucket.getObjectByName('edgeAlertSul') as THREE.Mesh | undefined;
  const l = bucket.getObjectByName('edgeAlertLeste') as THREE.Mesh | undefined;
  const o = bucket.getObjectByName('edgeAlertOeste') as THREE.Mesh | undefined;
  assert.ok(n && s && l && o, 'all 4 inner-wall buildup meshes exist');
  assert.ok(n.children.length >= 3, '3D viscous globs attached to each buildup smear');

  updateMixingBucketEdgeAlerts(bucket, true, { norte: true, sul: false, leste: false, oeste: true }, 1.2);
  assert.equal(n.visible, false, 'scraped norte buildup disappears');
  assert.equal(o.visible, false, 'scraped oeste buildup disappears');
  assert.equal(s.visible, true, 'unscraped sul buildup stays visible');
  assert.equal(l.visible, true, 'unscraped leste buildup stays visible');
});

test('right-side black mixing menu is removed and replaced by minimal diegetic footer', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');
  assert.equal(
    wsSrc.includes('[R2 / Clique / A] Acelerar • [WASD / Analógico] Raspar Bordas • [ESC / O] Pausar'),
    true,
    'minimal footer hint must be present'
  );
  assert.equal(wsSrc.includes('Pausar Mistura'), false, 'Pausar Mistura button must be removed');
  assert.equal(wsSrc.includes('Segure / Pulse [A] ou Clique'), false, 'large accelerate button must be removed');
  assert.equal(wsSrc.includes('scraped-edge-norte'), false, 'N/S/L/O side grid must be removed');
});

test('diegetic 3D mixing LCD has 350-550 ideal RPM bar and resin has zero orange/amber streaks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');

  // LCD horizontal bar with 350–550 highlighted in green
  assert.ok(wsSrc.includes('350–550 IDEAL'), 'LCD must display 350–550 IDEAL gauge label');
  assert.ok(wsSrc.includes('#22c55e'), 'LCD must highlight 350-550 ideal zone with green border');
  assert.ok(wsSrc.includes('#4ade80'), 'LCD must use green fill inside ideal band');

  // Resin canvas function must have no warm orange/amber stains or veins
  const vortexFn = wsSrc.slice(
    wsSrc.indexOf('function paintRealisticEpoxyVortexCanvas'),
    wsSrc.indexOf('function createMixingBucket3D')
  );
  assert.equal(vortexFn.includes('217, 119, 6'), false, 'no amber/orange strokes in epoxy vortex');
  assert.equal(vortexFn.includes('245, 158, 11'), false, 'no yellow-orange strokes in epoxy vortex');
  assert.equal(vortexFn.includes('warmTint'), false, 'no warm tint in epoxy vortex');
  assert.ok(vortexFn.includes('rgba(215, 222, 230'), 'natural translucent unblended ribbons');
  assert.ok(vortexFn.includes('rgba(240, 243, 247'), 'natural milky unblended ribbons');
});

test('first-person mixing has continuous upper arms and smooth 35% camera follow', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const paulaoSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/paulao.ts'), 'utf-8');
  const wsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/workstation.ts'), 'utf-8');
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/engine.ts'), 'utf-8');

  // Continuous upper arm / biceps without cuts or tears:
  assert.ok(paulaoSrc.includes('bothArmsBoneSet.add(rig.leftArm.bone)'), 'leftArm included for upper arm continuity');
  assert.ok(paulaoSrc.includes('bothArmsBoneSet.add(rig.rightArm.bone)'), 'rightArm included for upper arm continuity');
  assert.ok(paulaoSrc.includes('armW >= 0.28 && armW > torsoW * 1.1'), 'upper arm vertices kept without vest collar tips');

  // Smooth 35% camera follow offset in workstation and engine:
  assert.ok(wsSrc.includes('this.mixerShaftOffset.x * 0.35'), 'workstation calculates 35% X follow');
  assert.ok(wsSrc.includes('this.mixerShaftOffset.z * 0.35'), 'workstation calculates 35% Z follow');
  assert.ok(wsSrc.includes('getMixingCameraOffset'), 'getMixingCameraOffset exposed in WorkstationManager');
  assert.ok(engineSrc.includes('workstation.getMixingCameraOffset'), 'engine applies getMixingCameraOffset to camera and target');
});

test('mixing camera has calibrated locked coordinates, no temporary calibrator or K shortcut, and has bottom vignette', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  // Calibrator file must not exist:
  const calibPath = path.resolve(process.cwd(), 'src/scene/mixingCameraCalibration.ts');
  assert.equal(fs.existsSync(calibPath), false, 'mixingCameraCalibration.ts must be completely removed');

  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/engine.ts'), 'utf-8');
  const paulaoSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/scene/paulao.ts'), 'utf-8');

  // Calibrator imports and shortcut K removed from engine:
  assert.equal(engineSrc.includes('mixingCameraCalibration'), false, 'no references to mixingCameraCalibration');
  assert.equal(engineSrc.includes('toggleMixingCameraCalibrationPanel'), false, 'no toggleMixingCameraCalibrationPanel');
  assert.equal(engineSrc.includes("keyLow === 'k' && !e.repeat && workstation.isFirstPersonMixing()"), false, 'no K key mixing calibrator shortcut');

  // Locked camera values and restore logic:
  assert.ok(engineSrc.includes('MIXING_FP_CAMERA_CONFIG.fov'), 'engine applies locked FOV');
  assert.ok(engineSrc.includes('MIXING_FP_CAMERA_CONFIG.camOffsetY'), 'engine applies locked camOffsetY');
  assert.ok(engineSrc.includes('MIXING_FP_CAMERA_CONFIG.camOffsetZ'), 'engine applies locked camOffsetZ');
  assert.ok(engineSrc.includes('MIXING_FP_CAMERA_CONFIG.targetOffsetZ'), 'engine applies locked targetOffsetZ');
  assert.ok(engineSrc.includes('camData.savedFov'), 'engine restores default FOV upon exit');

  // Bottom vignette for smooth arm entry:
  assert.ok(engineSrc.includes('mixing-fp-bottom-vignette'), 'subtle bottom vignette element exists');
  assert.ok(engineSrc.includes('updateMixingBottomVignette(isFirstPersonMix)'), 'vignette active during 1st person mixing');

  // Prunes vest/torso while keeping arms:
  assert.ok(paulaoSrc.includes('isExplicitVestMesh'), 'explicit vest meshes hidden during mixing');
  assert.ok(paulaoSrc.includes('torsoExcludeBoneSet.add(rig.leftShoulder.bone)'), 'shoulder excluded from arm mesh to clean vest tips');
});



