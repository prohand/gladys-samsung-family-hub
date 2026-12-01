import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent, validateWidgetImage } from '@gladysassistant/integration-sdk';
import { cameraIds } from '../src/devices/index.js';
import {
  FRIDGE_INTERIOR_WIDGET,
  WIDGETS,
  getWidgetImage,
  refreshWidgets,
  relativeTime,
} from '../src/widgets.js';
import { setup } from './helpers.js';

const widget = WIDGETS[FRIDGE_INTERIOR_WIDGET];
const getContent = (gladys, hub, settings = {}, language = 'en') =>
  widget.get(gladys, hub, { settings, language, units: 'metric' });

test('before any read, the content is valid and says there is no photo yet', async () => {
  const { gladys, hub } = await setup();
  const content = await getContent(gladys, hub);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((component) => component.type === 'text'));
  assert.ok(!content.components.some((component) => component.type === 'image'));
});

test('after a read, the widget shows the photo of the chosen camera', async () => {
  const { gladys, hub } = await setup();
  await hub.refresh({ announce: true });
  const settings = { camera: cameraIds(gladys, 2).device };
  const content = await getContent(gladys, hub, settings, 'fr');
  assert.deepEqual(validateWidgetContent(content), []);
  const image = content.components.find((component) => component.type === 'image');
  assert.match(image.key, /^camera-2-[0-9a-f]{16}$/);
  const status = content.components.find((component) => component.type === 'status');
  assert.equal(status.items[0].value.en, 'Connected');
  assert.equal(status.items[1].value, 3);

  // The image key resolves to the photo itself, servable by the core.
  const raw = await getWidgetImage(hub, image.key);
  assert.equal(raw, hub.photo(2).image.split(',')[1]);
  assert.deepEqual(validateWidgetImage(raw), []);
  await assert.rejects(getWidgetImage(hub, 'camera-9-0000000000000000'), /Unknown image/);
});

test('the image key changes with the photo (the core caches it one hour)', async () => {
  const { gladys, hub, fridge } = await setup();
  await hub.refresh({ announce: true });
  const keyOf = async () =>
    (await getContent(gladys, hub)).components.find((c) => c.type === 'image').key;
  const before = await keyOf();
  fridge.state.images[0] = fridge.state.images[2];
  await hub.refresh();
  assert.notEqual(await keyOf(), before);
});

test('an unreachable fridge shows in the status list', async () => {
  const { gladys, hub, fridge } = await setup();
  fridge.state.online = false;
  await hub.refresh({ announce: true }).catch(() => {});
  const content = await getContent(gladys, hub);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((component) => component.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the refresh button reads the fridge through onWidgetAction', async () => {
  const { gladys, hub } = await setup();
  gladys.onWidgetAction(FRIDGE_INTERIOR_WIDGET, (actionKey, params, { settings }) =>
    widget.action(gladys, hub, { actionKey, params, settings }),
  );
  const ack = await gladys.fake.widgetAction(FRIDGE_INTERIOR_WIDGET, 'refresh', {}, {});
  assert.equal(ack.success, true);
  assert.match(ack.data.message.en, /3 new photo/);
  assert.equal(gladys.fake.cameraImages.length, 3);
  const unknown = await gladys.fake.widgetAction(FRIDGE_INTERIOR_WIDGET, 'nope', {}, {});
  assert.equal(unknown.success, false);
});

test('the widget content goes through onWidgetGet', async () => {
  const { gladys, hub } = await setup();
  gladys.onWidgetGet(FRIDGE_INTERIOR_WIDGET, (request) => widget.get(gladys, hub, request));
  const ack = await gladys.fake.widgetGet(FRIDGE_INTERIOR_WIDGET, { settings: {} });
  assert.equal(ack.success, true);
  assert.deepEqual(validateWidgetContent(ack.data.content), []);
});

test('relativeTime speaks the viewer language', () => {
  const now = Date.UTC(2026, 11, 1, 12);
  assert.equal(relativeTime(now - 5 * 60_000, now, 'en'), '5 minutes ago');
  assert.equal(relativeTime(now - 2 * 3_600_000, now, 'fr'), 'il y a 2 heures');
  assert.equal(relativeTime(now - 10_000, now, 'de'), 'in dieser Minute');
  assert.equal(relativeTime(null, now, 'es').es, 'Todavía no');
  assert.equal(relativeTime(now, now, 'not a language!'), 'this minute');
});

test('refreshWidgets nudges every widget', async () => {
  const { gladys } = await setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, [FRIDGE_INTERIOR_WIDGET]);
});
