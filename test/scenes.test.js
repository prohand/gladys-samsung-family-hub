import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { SCENE_TRIGGER_KEYS, TRIGGERS } from '../src/hub.js';
import { setup, solidJpeg } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('the refresh_photos scene action runs through onSceneAction', async () => {
  const { gladys, hub, fridge } = await setup();
  gladys.onSceneAction('refresh_photos', (fields) => SCENE_ACTIONS.refresh_photos(hub, fields));
  const first = await gladys.fake.sceneAction('refresh_photos', {});
  assert.deepEqual(first, {
    success: true,
    data: { outputs: { camera_count: 3, updated_count: 3 } },
  });

  fridge.state.images[2] = solidJpeg(9, 9, 9);
  const second = await gladys.fake.sceneAction('refresh_photos', {});
  assert.deepEqual(second.data.outputs, { camera_count: 3, updated_count: 1 });
  assert.deepEqual(gladys.fake.sceneEvents, [], 'an action never fires a trigger');
});

test('refresh_photos fails the action when the fridge is away', async () => {
  const { gladys, hub, fridge } = await setup();
  gladys.onSceneAction('refresh_photos', (fields) => SCENE_ACTIONS.refresh_photos(hub, fields));
  fridge.state.online = false;
  const ack = await gladys.fake.sceneAction('refresh_photos', {});
  assert.equal(ack.success, false);
  assert.match(ack.error, /does not answer/);
});

test('refresh_photos only returns declared outputs', async () => {
  const { hub } = await setup();
  const outputs = await SCENE_ACTIONS.refresh_photos(hub, {});
  const declared = keysOf(declarationOf('scene_actions', 'refresh_photos').outputs);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
});

test('every scene event only carries keys its trigger declares', async () => {
  const { gladys, hub, fridge } = await setup();
  await hub.refresh({ announce: true });
  fridge.state.images[0] = solidJpeg(1, 2, 3);
  await hub.refresh({ announce: true });
  fridge.state.online = false;
  await hub.refresh({ announce: true }).catch(() => {});
  fridge.state.online = true;
  await hub.refresh({ announce: true });

  const fired = new Set(gladys.fake.sceneEvents.map((event) => event.key));
  assert.deepEqual([...fired].sort(), [...SCENE_TRIGGER_KEYS].sort(), 'every trigger is fired');
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declarationOf('scene_triggers', key);
    // The core keeps the `fields` keys (filters) and the `variables` keys
    // (exposed to the scene): any other key would be silently dropped.
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(value === null || typeof value !== 'object', `${key}: data.${name} is a primitive`);
    }
  }
  assert.equal(TRIGGERS.PHOTO_UPDATED, 'photo_updated');
});

test('the test_connection action reports the camera count in four languages', async () => {
  const { gladys, hub } = await setup();
  gladys.onAction('test_connection', (fields) => ACTIONS.test_connection(hub, fields));
  const ack = await gladys.fake.action('test_connection', {});
  assert.equal(ack.success, true);
  assert.deepEqual(Object.keys(ack.data.message).sort(), ['de', 'en', 'es', 'fr']);
  assert.match(ack.data.message.en, /3 interior camera/);
});

test('the test_connection action shows why it failed', async () => {
  const { gladys, hub } = await setup({ config: { ip_address: '' } });
  gladys.onAction('test_connection', (fields) => ACTIONS.test_connection(hub, fields));
  const ack = await gladys.fake.action('test_connection', {});
  assert.equal(ack.success, false);
  assert.match(ack.error, /No IP address/);
});
