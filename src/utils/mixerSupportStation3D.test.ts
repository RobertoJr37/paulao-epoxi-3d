import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  MIXER_CARDBOARD_TOP_LOCAL_Y,
  MIXER_SUPPORT_STATION_LAYOUT,
  createMixerCardboardPad3D,
  createMixerCleaningBucket3D,
} from '../scene/jobsiteLogistics3D';
import {
  WORKSTATION_ITEM_ORIGIN_TRANSFORMS,
  createDrillMixer3D,
} from '../scene/workstation';
import {
  computePalletLocalPlacement,
  computeProtectedTarpBounds,
} from './scalePalletLogistics';

function computeVisibleBox3(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const childBox = new THREE.Box3();
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      obj.visible &&
      !obj.name.endsWith('_hitbox') &&
      obj.geometry
    ) {
      obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox) {
        childBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        box.union(childBox);
      }
    }
  });
  return box;
}

test('kraft cardboard pad sits flush at min.y = 0 with realistic dimensions and masking tape strips', () => {
  const pad = createMixerCardboardPad3D();
  assert.equal(pad.name, 'mixer_cardboard_pad');

  const box = computeVisibleBox3(pad);
  const size = new THREE.Vector3();
  box.getSize(size);

  assert.ok(Math.abs(box.min.y) < 0.002, `Cardboard min.y should be ~0, got ${box.min.y}`);
  assert.ok(
    size.x >= MIXER_SUPPORT_STATION_LAYOUT.cardboard.width - 0.01 &&
      size.x <= MIXER_SUPPORT_STATION_LAYOUT.cardboard.width + 0.08,
    `Cardboard width out of range: ${size.x}`
  );
  assert.ok(
    size.z >= MIXER_SUPPORT_STATION_LAYOUT.cardboard.depth - 0.01 &&
      size.z <= MIXER_SUPPORT_STATION_LAYOUT.cardboard.depth + 0.08,
    `Cardboard depth out of range: ${size.z}`
  );
  assert.ok(
    size.y >= 0.008 && size.y <= 0.02,
    `Cardboard thickness should be realistic (~1cm), got ${size.y}`
  );
  assert.ok(
    MIXER_CARDBOARD_TOP_LOCAL_Y >= 0.016,
    `Cardboard top Y (${MIXER_CARDBOARD_TOP_LOCAL_Y}) must sit strictly above black tarp wrinkle height (0.014 m)`
  );

  let meshCount = 0;
  let tapeCount = 0;
  pad.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount += 1;
      if (obj.name.includes('tape')) tapeCount += 1;
    }
  });
  assert.ok(meshCount >= 5, `Expected layered cardboard + crease + tape + drips, got ${meshCount} meshes`);
  assert.ok(tapeCount >= 2, `Expected at least 2 masking tape corner strips, got ${tapeCount}`);
});

test('solvent cleaning bucket is visually distinct from resin gallons, grounded at y = 0, and holds liquid solvent inside', () => {
  const bucket = createMixerCleaningBucket3D();
  assert.equal(bucket.name, 'mixer_cleaning_bucket');

  const box = computeVisibleBox3(bucket);
  const size = new THREE.Vector3();
  box.getSize(size);

  assert.ok(Math.abs(box.min.y) < 0.004, `Cleaning bucket min.y should be ~0, got ${box.min.y}`);
  assert.ok(size.y >= 0.27 && size.y <= 0.34, `Cleaning bucket height out of range: ${size.y}`);
  assert.ok(size.x >= 0.25 && size.x <= 0.36, `Cleaning bucket diameter out of range: ${size.x}`);

  const solventSurface = bucket.getObjectByName('cleaning_bucket_solvent_surface');
  assert.ok(solventSurface instanceof THREE.Mesh, 'Missing cleaning_bucket_solvent_surface mesh');
  const solventWorldPos = new THREE.Vector3();
  bucket.updateMatrixWorld(true);
  solventSurface.getWorldPosition(solventWorldPos);
  assert.ok(
    solventWorldPos.y > 0.14 && solventWorldPos.y < box.max.y - 0.04,
    `Solvent liquid surface (${solventWorldPos.y}) must sit inside the bucket cavity`
  );

  const hitbox = bucket.getObjectByName('mixer_cleaning_bucket_hitbox');
  assert.ok(hitbox instanceof THREE.Mesh, 'Missing mixer_cleaning_bucket_hitbox');

  let hasDistinctSlateShell = false;
  let hasSafetyOrangeCollar = false;
  bucket.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
      const hex = obj.material.color.getHex();
      if (hex === 0x334155) hasDistinctSlateShell = true;
      if (hex === 0xea580c) hasSafetyOrangeCollar = true;
    }
  });
  assert.ok(hasDistinctSlateShell, 'Cleaning bucket should use distinct slate-charcoal HDPE shell (0x334155)');
  assert.ok(hasSafetyOrangeCollar, 'Cleaning bucket should have safety-orange rim collar (0xea580c)');
});

test('procedural electric mixer rests upside-down on the cardboard pad with motor down and helical paddle pointing up', () => {
  const mixer = createDrillMixer3D();
  mixer.updateMatrixWorld(true);

  const floorDisplay = mixer.userData.floorDisplayGroup as THREE.Object3D | undefined;
  assert.ok(floorDisplay, 'Expected floorDisplayGroup on createDrillMixer3D');

  const displayBox = computeVisibleBox3(floorDisplay);
  const displaySize = new THREE.Vector3();
  displayBox.getSize(displaySize);

  assert.ok(
    Math.abs(displayBox.min.y) < 0.008,
    `Upside-down mixer must rest flush at min.y ≈ 0, got ${displayBox.min.y}`
  );
  assert.ok(
    displaySize.y > 0.72 && displaySize.y > displaySize.x,
    `Upside-down mixer must stand upright (height ${displaySize.y} > width ${displaySize.x})`
  );

  const motorObj = floorDisplay.getObjectByName('v_mixer_motor_body');
  const shaftObj = floorDisplay.getObjectByName('mixerShaft');
  assert.ok(motorObj, 'Expected v_mixer_motor_body inside floorDisplayGroup');
  assert.ok(shaftObj, 'Expected mixerShaft inside floorDisplayGroup');

  const motorBox = new THREE.Box3().setFromObject(motorObj);
  const shaftBox = new THREE.Box3().setFromObject(shaftObj);
  const motorCenterY = (motorBox.min.y + motorBox.max.y) * 0.5;
  const shaftCenterY = (shaftBox.min.y + shaftBox.max.y) * 0.5;

  assert.ok(
    shaftBox.max.y > motorBox.max.y + 0.35,
    `Helical paddle top (${shaftBox.max.y.toFixed(3)}) must extend well above motor housing (${motorBox.max.y.toFixed(3)})`
  );
  assert.ok(
    shaftCenterY > motorCenterY + 0.25,
    `Shaft/paddle center (${shaftCenterY.toFixed(3)}) must sit above motor center (${motorCenterY.toFixed(3)})`
  );

  const origin = WORKSTATION_ITEM_ORIGIN_TRANSFORMS.drill_mixer;
  assert.equal(origin.position.x, MIXER_SUPPORT_STATION_LAYOUT.cardboard.x);
  assert.equal(origin.position.z, MIXER_SUPPORT_STATION_LAYOUT.cardboard.z);
  assert.ok(Math.abs(origin.position.y - MIXER_CARDBOARD_TOP_LOCAL_Y) < 0.001);
});

test('mixer cardboard pad and solvent cleaning bucket stay inside black tarp and clear of workbench, toolbox, vacuum, and Paulão lanes across all 6 rooms', () => {
  const envs: Array<{ id: string; pos: { x: number; z: number } }> = [
    { id: 'school', pos: { x: 0.25, z: 5.95 } },
    { id: 'living_room', pos: { x: 4.20, z: 10.45 } },
    { id: 'kitchen', pos: { x: 1.60, z: 8.05 } },
    { id: 'bathroom', pos: { x: 1.60, z: 8.05 } },
    { id: 'garage', pos: { x: 2.80, z: 9.35 } },
    { id: 'backyard', pos: { x: 0.30, z: 9.05 } },
  ];

  const pad = MIXER_SUPPORT_STATION_LAYOUT.cardboard;
  const bucket = MIXER_SUPPORT_STATION_LAYOUT.cleaningBucket;

  const padMinX = pad.x - pad.width * 0.5;
  const padMaxX = pad.x + pad.width * 0.5;
  const padMinZ = pad.z - pad.depth * 0.5;
  const padMaxZ = pad.z + pad.depth * 0.5;

  const bktMinX = bucket.x - bucket.radius;
  const bktMaxX = bucket.x + bucket.radius;
  const bktMinZ = bucket.z - bucket.radius;
  const bktMaxZ = bucket.z + bucket.radius;

  // Non-overlapping between cardboard pad and cleaning bucket behind it (with real clearance)
  const padToBucketGapZ = bktMinZ - padMaxZ;
  assert.ok(
    padToBucketGapZ >= 0.08,
    `Cardboard pad and cleaning bucket should have >= 8cm clearance, got ${(padToBucketGapZ * 100).toFixed(1)}cm`
  );

  // Clear of workbench (X in [-2.80, -0.60], Z in [-0.97, -0.19])
  assert.ok(padMinX > -0.60 + 1.0, 'Cardboard pad must stay clear of workbench');
  assert.ok(bktMinX > -0.60 + 1.0, 'Cleaning bucket must stay clear of workbench');

  // Clear of toolbox + lateral sockets (X in [-0.26, +0.76])
  assert.ok(padMinX >= 0.76 + 0.08, `Cardboard pad (${padMinX}) must stay clear of toolbox (+0.76)`);
  assert.ok(bktMinX >= 0.76 + 0.15, `Cleaning bucket (${bktMinX}) must stay clear of toolbox (+0.76)`);

  // Clear of vacuum at X ≈ +1.92
  assert.ok(padMaxX <= 1.92 - 0.30, `Cardboard pad (${padMaxX}) must stay clear of vacuum (+1.92)`);
  assert.ok(bktMaxX <= 1.92 - 0.30, `Cleaning bucket (${bktMaxX}) must stay clear of vacuum (+1.92)`);

  // Clear of Paulão's front workbench circulation lane (X in [-2.80, -0.60], Z in [-1.95, -1.00])
  assert.ok(bktMinX > -0.60, 'Cleaning bucket must stay outside Paulão workbench front walking lane');

  for (const env of envs) {
    const pallet = computePalletLocalPlacement(env.id, env.pos);
    const tarp = computeProtectedTarpBounds(env.id, env.pos, pallet);

    assert.ok(padMinX >= tarp.minX + 0.05, `${env.id}: cardboard pad clipped tarp left edge`);
    assert.ok(padMaxX <= tarp.maxX - 0.05, `${env.id}: cardboard pad clipped tarp right edge`);
    assert.ok(padMinZ >= tarp.minZ + 0.05, `${env.id}: cardboard pad clipped tarp front edge`);
    assert.ok(padMaxZ <= tarp.maxZ - 0.05, `${env.id}: cardboard pad clipped tarp back edge`);

    assert.ok(bktMinX >= tarp.minX + 0.05, `${env.id}: cleaning bucket clipped tarp left edge`);
    assert.ok(bktMaxX <= tarp.maxX - 0.05, `${env.id}: cleaning bucket clipped tarp right edge`);
    assert.ok(bktMinZ >= tarp.minZ + 0.05, `${env.id}: cleaning bucket clipped tarp front edge`);
    assert.ok(bktMaxZ <= tarp.maxZ - 0.05, `${env.id}: cleaning bucket clipped tarp back edge`);
  }
});

test('workstation integrates upside-down mixer cardboard pad, cleaning bucket, zero sink offset, and solid collision boxes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const wsSource = fs.readFileSync(path.resolve('src/scene/workstation.ts'), 'utf8');

  assert.match(wsSource, /const PLACED_MIXER_CALIBRATED_Y_OFFSET = 0;/);
  assert.match(wsSource, /createMixerCardboardPad3D\(/);
  assert.match(wsSource, /createMixerCleaningBucket3D\(/);
  assert.match(wsSource, /getMixerCardboardTopWorldY\(/);
  assert.match(wsSource, /state = 'on_cardboard_pad'/);
  assert.match(wsSource, /this\.mixerCleaningBucketGroup\.getWorldPosition/);
});
