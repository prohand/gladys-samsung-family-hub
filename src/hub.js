// -----------------------------------------------------------------------------
// The refrigerator, as Gladys sees it.
//
// One object owns everything the integration knows about the fridge: how many
// interior cameras it has, the last photo of each one, whether it answers.
// It reads the fridge on a timer (the `refresh_interval` of the config),
// publishes the photos that changed on the Gladys camera devices, and fires
// the scene triggers:
//   - `photo_updated`  : a camera took a new photo (the door was closed);
//   - `fridge_offline` : the fridge stopped answering;
//   - `fridge_online`  : it answers again.
//
// Only the timer fires events. Scene actions, widget buttons and live views
// read the fridge too, but never announce what they find: a scene bound to
// `photo_updated` that refreshes the photos must not trigger itself.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';
import { createLogger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './config.js';
import { buildDiscoveredDevices, cameraIds } from './devices/index.js';
import { createFamilyHubClient, FamilyHubError } from './familyHub.js';
import { toCameraImage } from './image.js';

const logger = createLogger({ name: 'family-hub' });

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const TRIGGERS = {
  PHOTO_UPDATED: 'photo_updated',
  FRIDGE_OFFLINE: 'fridge_offline',
  FRIDGE_ONLINE: 'fridge_online',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

// Connection messages shown in the Configuration screen.
const STATUS_NOT_CONFIGURED = {
  en: 'Enter the IP address of the refrigerator.',
  fr: "Saisissez l'adresse IP du réfrigérateur.",
  de: 'Geben Sie die IP-Adresse des Kühlschranks ein.',
  es: 'Introduzca la dirección IP del frigorífico.',
};
const STATUS_UNREACHABLE = {
  en: 'The refrigerator does not answer: check its IP address and that it is on.',
  fr: "Le réfrigérateur ne répond pas : vérifiez son adresse IP et qu'il est allumé.",
  de: 'Der Kühlschrank antwortet nicht: Prüfen Sie seine IP-Adresse und ob er eingeschaltet ist.',
  es: 'El frigorífico no responde: compruebe su dirección IP y que esté encendido.',
};

// Scene event strings are capped at 1000 characters.
const MAX_EVENT_TEXT = 200;

const sha1 = (bytes) => createHash('sha1').update(bytes).digest('hex');

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {object} [options]
 * @param {ReturnType<typeof createFamilyHubClient>} [options.client] fridge client
 * @param {object} [options.config] normalized configuration
 * @param {() => void} [options.onChange] called when what the widget shows changed
 * @param {() => number} [options.now] clock, for the tests
 */
export function createHub(
  gladys,
  {
    client = createFamilyHubClient(),
    config: initialConfig = normalizeConfig(),
    onChange = () => {},
    now = Date.now,
  } = {},
) {
  let config = initialConfig;
  let cameraCount = 0;
  // index → { hash, image, changedAt }: the last photo read from each camera.
  let photos = new Map();
  // index → hash: the last photo the timer saw, to announce the changes.
  let announced = new Map();
  // null until the timer read the fridge once, then true/false.
  let online = null;
  let lastCheckAt = null;
  let timer = null;
  // Reads are serialized: the timer, a scene action and a widget button may
  // ask at the same moment, the fridge answers one at a time.
  let queue = Promise.resolve();

  const serialize = (task) => {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  };

  const isCreated = (externalId) =>
    (gladys.devices ?? []).some((device) => device.external_id === externalId);

  async function publishPhoto(index) {
    const photo = photos.get(index);
    const externalId = cameraIds(gladys, index).device;
    // A camera the user did not add yet has nowhere to show the photo; it is
    // published when the device is created (see publishCachedPhoto).
    if (!photo || !isCreated(externalId)) {
      return false;
    }
    await gladys.publishCameraImage(externalId, photo.image);
    return true;
  }

  // Store a freshly read photo; resolves true when it differs from the last.
  function storePhoto(index, bytes) {
    const hash = sha1(bytes);
    const previous = photos.get(index);
    if (previous?.hash === hash) {
      return false;
    }
    photos.set(index, { hash, image: toCameraImage(bytes), changedAt: now() });
    return true;
  }

  async function setCameraCount(count) {
    if (count === cameraCount) {
      return;
    }
    logger.info(`The refrigerator lists ${count} interior camera(s)`);
    cameraCount = count;
    for (const index of [...photos.keys()]) {
      if (index > count) {
        photos.delete(index);
        announced.delete(index);
      }
    }
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, cameraCount));
  }

  async function goOffline(err, announce) {
    if (!announce || online === false) {
      return;
    }
    online = false;
    logger.warn(`The refrigerator is unreachable: ${err.message}`);
    await gladys.setConnectionStatus(false, STATUS_UNREACHABLE);
    await gladys.publishSceneEvent(TRIGGERS.FRIDGE_OFFLINE, {
      error: String(err.message).slice(0, MAX_EVENT_TEXT),
    });
    onChange();
  }

  async function goOnline(announce) {
    if (!announce || online === true) {
      return;
    }
    const wasOffline = online === false;
    online = true;
    await gladys.setConnectionStatus(true);
    // The first successful read after a start is not a recovery.
    if (wasOffline) {
      logger.info('The refrigerator answers again');
      await gladys.publishSceneEvent(TRIGGERS.FRIDGE_ONLINE, { camera_count: cameraCount });
    }
  }

  async function readAll({ announce, forcePublish }) {
    if (!config.ip_address) {
      if (announce && online !== null) {
        online = null;
        onChange();
      }
      if (announce) {
        await gladys.setConnectionStatus(false, STATUS_NOT_CONFIGURED);
      }
      throw new FamilyHubError('No IP address configured for the refrigerator.');
    }
    let paths;
    try {
      paths = await client.getCameraPaths(config.ip_address);
    } catch (err) {
      await goOffline(err, announce);
      throw err;
    }
    const results = await Promise.allSettled(
      paths.map((path) => client.getImage(config.ip_address, path)),
    );
    if (results.every((result) => result.status === 'rejected')) {
      const err = results[0]?.reason ?? new FamilyHubError('The refrigerator lists no camera.');
      await goOffline(err, announce);
      throw err;
    }
    lastCheckAt = now();
    await setCameraCount(paths.length);
    await goOnline(announce);

    let updated = 0;
    for (const [i, result] of results.entries()) {
      const index = i + 1;
      if (result.status === 'rejected') {
        logger.warn(`Camera ${index}: ${result.reason.message}`);
        continue;
      }
      let changed;
      try {
        changed = storePhoto(index, result.value);
      } catch (err) {
        logger.warn(`Camera ${index}: ${err.message}`);
        continue;
      }
      if (changed) {
        updated += 1;
      }
      if (changed || forcePublish) {
        await publishPhoto(index).catch((err) =>
          logger.error(`Camera ${index}: publishCameraImage failed`, err),
        );
      }
      if (announce) {
        const { hash } = photos.get(index);
        const seen = announced.get(index);
        announced.set(index, hash);
        // The first photo seen after a start is a baseline, not a change.
        if (seen !== undefined && seen !== hash) {
          await gladys.publishSceneEvent(TRIGGERS.PHOTO_UPDATED, {
            device: cameraIds(gladys, index).device,
            camera_index: index,
          });
        }
      }
    }
    onChange();
    return { camera_count: cameraCount, updated_count: updated };
  }

  return {
    get config() {
      return config;
    },

    /**
     * Read every camera now and publish the photos that changed.
     * @param {{ announce?: boolean, forcePublish?: boolean }} [options]
     *   `announce`: fire the scene triggers (the timer only);
     *   `forcePublish`: re-publish unchanged photos too (after a reconnection).
     * @returns {Promise<{ camera_count: number, updated_count: number }>}
     */
    refresh({ announce = false, forcePublish = false } = {}) {
      return serialize(() => readAll({ announce, forcePublish }));
    },

    /**
     * Fresh photo of ONE camera, for Gladys' live view (`onGetImage`). Falls
     * back to the last photo read when the fridge does not answer: an old
     * photo of the shelves beats an error tile.
     * @returns {Promise<string>} `image/jpg;base64,...`
     */
    capture(index) {
      return serialize(async () => {
        try {
          const paths = await client.getCameraPaths(config.ip_address);
          if (index > paths.length) {
            throw new FamilyHubError(`The refrigerator has no camera ${index}.`);
          }
          if (storePhoto(index, await client.getImage(config.ip_address, paths[index - 1]))) {
            onChange();
          }
        } catch (err) {
          if (!photos.has(index)) {
            throw err;
          }
          logger.warn(`Camera ${index}: ${err.message} Serving the last photo.`);
        }
        return photos.get(index).image;
      });
    },

    /** Publish the last photo of a camera the user just added in Gladys. */
    async publishCachedPhoto(index) {
      return publishPhoto(index);
    },

    /** Last photo read from a camera: `{ hash, image, changedAt }` or undefined. */
    photo(index) {
      return photos.get(index);
    },

    /** What the widget shows. */
    snapshot() {
      return {
        configured: Boolean(config.ip_address),
        online,
        cameraCount,
        lastCheckAt,
        lastChangeAt: Math.max(0, ...[...photos.values()].map((p) => p.changedAt)) || null,
      };
    },

    /** Camera count last listed by the fridge (0 before the first read). */
    get cameraCount() {
      return cameraCount;
    },

    /**
     * Apply a new configuration (call `start()` afterwards to apply a new
     * interval). Another address means another fridge: forget everything read
     * from the previous one.
     */
    setConfig(newConfig) {
      const previous = config;
      config = newConfig;
      if (previous.ip_address !== newConfig.ip_address) {
        photos = new Map();
        announced = new Map();
        online = null;
        lastCheckAt = null;
      }
    },

    /** Whether the timer runs. */
    get running() {
      return timer !== null;
    },

    /** Read the fridge now, then every `refresh_interval` seconds. */
    start({ forcePublish = false } = {}) {
      this.stop();
      const tick = (options) =>
        this.refresh({ announce: true, ...options }).catch((err) =>
          logger.debug(`Refresh skipped: ${err.message}`),
        );
      timer = setInterval(tick, config.refresh_interval * 1000);
      return tick({ forcePublish });
    },

    stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
