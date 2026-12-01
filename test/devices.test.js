import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  buildDiscoveredDevices,
  cameraIds,
  cameraIndexOf,
  findCameraIndex,
} from '../src/devices/index.js';

const gladys = createFakeGladys();

test('one camera device per interior camera', () => {
  const devices = buildDiscoveredDevices(gladys, 3);
  assert.deepEqual(
    devices.map((device) => device.name),
    ['Family Hub camera 1', 'Family Hub camera 2', 'Family Hub camera 3'],
  );
  assert.deepEqual(buildDiscoveredDevices(gladys, 0), [], 'nothing before the first read');
});

test('external ids are stable and never carry the IP address', () => {
  // External ids are forever: devices, history, scenes and dashboards hang
  // on them. A DHCP lease change must not orphan the cameras.
  assert.equal(cameraIds(gladys, 1).device, 'ext:test-integration:camera:family-hub-1');
  for (const device of buildDiscoveredDevices(gladys, 3)) {
    assert.doesNotMatch(device.external_id, /\d+\.\d+\.\d+\.\d+/);
  }
});

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does: external_id
  // prefix, known category/type, and the NOT NULL feature columns.
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, 3));
  assert.equal(fresh.fake.discoveredDevices.length, 3);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, 3)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name ?? feature.external_id}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min must be a finite number`);
      assert.ok(Number.isFinite(feature.max), `${where}: max must be a finite number`);
      assert.ok(feature.min <= feature.max, `${where}: min must not exceed max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
      assert.equal(feature.category, DEVICE_FEATURE_CATEGORIES.CAMERA);
      assert.equal(feature.type, DEVICE_FEATURE_TYPES.CAMERA.IMAGE);
    }
    assert.equal(device.poll_frequency, undefined, 'photos come from the hub timer, not onPoll');
  }
});

test('a Gladys device is routed back to its camera', () => {
  const [, second] = buildDiscoveredDevices(gladys, 3);
  assert.equal(findCameraIndex(gladys, second), 2);
  assert.equal(cameraIndexOf(gladys, 'ext:test-integration:camera:other'), null);
  assert.equal(findCameraIndex(gladys, undefined), null);
});
