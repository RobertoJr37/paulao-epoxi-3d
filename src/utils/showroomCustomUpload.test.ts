import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOWROOM_ROOM_PRESETS,
  computeCustomTextureUvTransform,
  computeResinGlossPhysicalParams,
  createDefaultCustomTextureSettings,
  createDefaultShowroomState,
  normalizeCustomTextureSettings,
} from './showroomCustomUpload.ts';

test('SHOWROOM_ROOM_PRESETS contains all 4 showcase rooms with realistic areas', () => {
  const ids = SHOWROOM_ROOM_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, ['living_room', 'kitchen', 'bathroom', 'garage']);
  for (const room of SHOWROOM_ROOM_PRESETS) {
    assert.ok(room.defaultAreaM2 >= 10 && room.defaultAreaM2 <= 100);
    assert.ok(room.label.length > 0);
  }
});

test('computeResinGlossPhysicalParams maps mirror high-gloss (1.0) vs satin (0.0)', () => {
  const mirror = computeResinGlossPhysicalParams(1.0);
  const satin = computeResinGlossPhysicalParams(0.0);

  assert.equal(mirror.clearcoat, 1.0);
  assert.ok(mirror.roughness < 0.03);
  assert.ok(mirror.clearcoatRoughness < 0.02);
  assert.ok(mirror.reflectorOpacity > 0.35);

  assert.ok(satin.roughness > 0.25);
  assert.ok(satin.clearcoat < 0.5);
  assert.ok(satin.reflectorOpacity < 0.1);
});

test('computeCustomTextureUvTransform computes repeat, rotationRad, and offset correctly', () => {
  const defaults = createDefaultCustomTextureSettings();
  const uvDefault = computeCustomTextureUvTransform(defaults);
  assert.equal(uvDefault.repeatX, 1);
  assert.equal(uvDefault.repeatY, 1);
  assert.equal(uvDefault.rotationRad, 0);
  assert.equal(uvDefault.offsetX, 0);
  assert.equal(uvDefault.offsetY, 0);

  const zoomedAndRotated = computeCustomTextureUvTransform({
    ...defaults,
    zoom: 2.0,
    rotationDeg: 90,
    offsetX: 0.25,
    offsetY: -0.25,
  });
  assert.equal(zoomedAndRotated.repeatX, 0.5);
  assert.equal(zoomedAndRotated.repeatY, 0.5);
  assert.ok(Math.abs(zoomedAndRotated.rotationRad - Math.PI / 2) < 1e-6);
  assert.equal(zoomedAndRotated.offsetX, 0.25);
  assert.equal(zoomedAndRotated.offsetY, -0.25);
});

test('normalizeCustomTextureSettings clamps out-of-range zoom, offsets, and rotations', () => {
  const normalized = normalizeCustomTextureSettings({
    enabled: true,
    dataUrl: 'data:image/png;base64,AAA',
    fileName: 'art.png',
    zoom: 12,
    rotationDeg: 45 as unknown as 90,
    offsetX: -4,
    offsetY: 4,
  });
  assert.equal(normalized.zoom, 3.0);
  assert.equal(normalized.rotationDeg, 0);
  assert.equal(normalized.offsetX, -0.5);
  assert.equal(normalized.offsetY, 0.5);
  assert.equal(normalized.enabled, true);

  const defaultState = createDefaultShowroomState();
  assert.equal(defaultState.roomPreset, 'living_room');
  assert.equal(defaultState.lightingPreset, 'daylight');
  assert.equal(defaultState.glossLevel, 1.0);
});
