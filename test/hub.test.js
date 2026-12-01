import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIGGERS } from '../src/hub.js';
import { cameraIds } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { setup, solidJpeg } from './helpers.js';

const keys = (gladys) => gladys.fake.sceneEvents.map((event) => event.key);

test('the first timer read publishes the cameras and their photos, without any event', async () => {
  const { gladys, hub } = await setup();
  assert.deepEqual(await hub.refresh({ announce: true }), { camera_count: 3, updated_count: 3 });
  assert.equal(gladys.fake.discoveredDevices.length, 3, 'one camera device per interior camera');
  assert.equal(gladys.fake.cameraImages.length, 3);
  assert.equal(gladys.fake.cameraImages[0].device_external_id, cameraIds(gladys, 1).device);
  assert.match(gladys.fake.cameraImages[0].image, /^image\/jpg;base64,/);
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.deepEqual(keys(gladys), [], 'the first photos are a baseline, not a change');
});

test('only the cameras the user created receive photos', async () => {
  const { gladys, hub } = await setup({ created: 1 });
  await hub.refresh({ announce: true });
  assert.deepEqual(
    gladys.fake.cameraImages.map((image) => image.device_external_id),
    [cameraIds(gladys, 1).device],
  );
  // Created later from the Discover tab: its last photo is published at once.
  await gladys.fake.deviceCreated(gladys.fake.discoveredDevices[1]);
  assert.equal(await hub.publishCachedPhoto(2), true);
  assert.equal(gladys.fake.cameraImages.at(-1).device_external_id, cameraIds(gladys, 2).device);
});

test('a new photo fires photo_updated for that camera only', async () => {
  const { gladys, hub, fridge } = await setup();
  await hub.refresh({ announce: true });
  fridge.state.images[1] = solidJpeg(255, 255, 0);
  assert.deepEqual(await hub.refresh({ announce: true }), { camera_count: 3, updated_count: 1 });
  assert.deepEqual(gladys.fake.sceneEvents, [
    {
      key: TRIGGERS.PHOTO_UPDATED,
      data: { device: cameraIds(gladys, 2).device, camera_index: 2 },
    },
  ]);
  assert.equal(gladys.fake.cameraImages.length, 4, 'only the new photo is re-published');
  // Nothing changed since: no event, nothing published.
  await hub.refresh({ announce: true });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.cameraImages.length, 4);
});

test('a refresh asked by a scene or a button never fires an event', async () => {
  const { gladys, hub, fridge } = await setup();
  await hub.refresh({ announce: true });
  fridge.state.images[0] = solidJpeg(255, 255, 255);
  assert.deepEqual(await hub.refresh(), { camera_count: 3, updated_count: 1 });
  assert.deepEqual(keys(gladys), [], 'no loop through a scene bound to photo_updated');
  assert.equal(gladys.fake.cameraImages.length, 4, 'the new photo is published');
  // The timer still announces the change the action already published.
  await hub.refresh({ announce: true });
  assert.deepEqual(keys(gladys), [TRIGGERS.PHOTO_UPDATED]);
});

test('fridge_offline fires once per outage, fridge_online on recovery', async () => {
  const { gladys, hub, fridge } = await setup();
  await hub.refresh({ announce: true });
  fridge.state.online = false;
  await assert.rejects(hub.refresh({ announce: true }), { name: 'FamilyHubError' });
  await assert.rejects(hub.refresh({ announce: true }), { name: 'FamilyHubError' });
  assert.deepEqual(keys(gladys), [TRIGGERS.FRIDGE_OFFLINE], 'one event per transition');
  assert.match(gladys.fake.sceneEvents[0].data.error, /does not answer/);
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.equal(hub.snapshot().online, false);

  fridge.state.online = true;
  await hub.refresh({ announce: true });
  assert.deepEqual(keys(gladys), [TRIGGERS.FRIDGE_OFFLINE, TRIGGERS.FRIDGE_ONLINE]);
  assert.deepEqual(gladys.fake.sceneEvents[1].data, { camera_count: 3 });
  assert.equal(gladys.fake.connectionStatus.connected, true);
});

test('a fridge unreachable at startup fires fridge_offline', async () => {
  const { gladys, hub, fridge } = await setup();
  fridge.state.online = false;
  await assert.rejects(hub.refresh({ announce: true }));
  assert.deepEqual(keys(gladys), [TRIGGERS.FRIDGE_OFFLINE]);
});

test('without an address, the hub says what to do and reads nothing', async () => {
  const { gladys, hub, fridge } = await setup({ config: { ip_address: '' } });
  await assert.rejects(hub.refresh({ announce: true }), /No IP address/);
  assert.equal(fridge.state.requests.length, 0);
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.match(gladys.fake.connectionStatus.message.en, /IP address/);
  assert.deepEqual(keys(gladys), []);
});

test('a camera that disappears from the fridge list is re-published away', async () => {
  const { gladys, hub, fridge } = await setup();
  await hub.refresh({ announce: true });
  fridge.state.images.pop();
  assert.equal((await hub.refresh({ announce: true })).camera_count, 2);
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  assert.equal(hub.photo(3), undefined);
});

test('capture returns a fresh photo, or the last one when the fridge is away', async () => {
  const { hub, fridge } = await setup();
  const green = solidJpeg(0, 200, 0);
  assert.equal(await hub.capture(2), `image/jpg;base64,${green.toString('base64')}`);
  fridge.state.online = false;
  assert.equal(await hub.capture(2), `image/jpg;base64,${green.toString('base64')}`);
  await assert.rejects(hub.capture(3), { name: 'FamilyHubError' }, 'nothing to fall back on');
});

test('a new address forgets the photos of the previous fridge', async () => {
  const { hub } = await setup();
  await hub.refresh({ announce: true });
  hub.setConfig(normalizeConfig({ ip_address: '192.168.1.51' }));
  assert.equal(hub.photo(1), undefined);
  assert.equal(hub.snapshot().online, null);
});

test('the timer reads the fridge at the configured interval', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { hub, fridge } = await setup({ config: { refresh_interval: 120 } });
  await hub.start();
  try {
    const afterStart = fridge.state.requests.length;
    assert.equal(afterStart, 4, 'camera list + 3 photos, read at once');
    t.mock.timers.tick(119_000);
    await hub.refresh(); // flushes the queue
    const beforeTick = fridge.state.requests.length;
    t.mock.timers.tick(1_000);
    await hub.refresh();
    assert.equal(fridge.state.requests.length, beforeTick + 8, 'one timer read + one manual');
  } finally {
    hub.stop();
  }
  assert.equal(hub.running, false);
});
