// -----------------------------------------------------------------------------
// Test helpers: JPEG fixtures and a fake Family Hub on a fake `fetch`. The
// tests never touch the network.
// -----------------------------------------------------------------------------

import jpeg from 'jpeg-js';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createFamilyHubClient } from '../src/familyHub.js';
import { normalizeConfig } from '../src/config.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { createHub } from '../src/hub.js';

export const ADDRESS = '192.168.1.50';
export const SHARE = `http://${ADDRESS}:17654/.krate/owner/share/scloud`;

/** A small solid-color JPEG: a distinct color gives distinct bytes. */
export function solidJpeg(r, g, b, width = 64, height = 48) {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
  return Buffer.from(jpeg.encode({ width, height, data }, 90).data);
}

/** A noisy JPEG, which compresses badly: big enough to need a downscale. */
export function noisyJpeg(width = 1280, height = 960) {
  const data = Buffer.alloc(width * height * 4);
  let seed = 42;
  for (let i = 0; i < data.length; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    data[i] = (i & 3) === 3 ? 255 : seed >> 16;
  }
  return Buffer.from(jpeg.encode({ width, height, data }, 95).data);
}

/**
 * A fake fridge: serves `glazeCameraInfo.txt` and one photo per camera.
 * Flip `state.online` to simulate an unreachable fridge, replace
 * `state.images` to simulate new photos.
 */
export function fakeFridge(
  images = [solidJpeg(200, 0, 0), solidJpeg(0, 200, 0), solidJpeg(0, 0, 200)],
) {
  const state = { online: true, images: [...images], requests: [] };
  const fetch = async (url) => {
    state.requests.push(url);
    if (!state.online) {
      throw new TypeError('fetch failed', { cause: { code: 'EHOSTUNREACH' } });
    }
    if (url === `${SHARE}/glazeCameraInfo.txt`) {
      const GlazeURL = state.images.map((_, i) => `/GlazeImage_${i + 1}.jpg`);
      return new Response(JSON.stringify({ GlazeURL }));
    }
    const match = /^(.*)\/GlazeImage_(\d+)\.jpg$/.exec(url);
    if (match && match[1] === SHARE && state.images[match[2] - 1]) {
      return new Response(state.images[match[2] - 1]);
    }
    return new Response('not found', { status: 404 });
  };
  return { state, fetch, client: createFamilyHubClient({ fetch }) };
}

/**
 * A fake Gladys whose user already created the given cameras (all of them by
 * default), and a hub reading a fake fridge.
 */
export async function setup({ images, created = 3, config = {} } = {}) {
  const fridge = fakeFridge(images);
  const probe = createFakeGladys();
  const devices = buildDiscoveredDevices(probe, created);
  const gladys = createFakeGladys({ devices });
  await gladys.getDevices();
  let changes = 0;
  const hub = createHub(gladys, {
    client: fridge.client,
    config: normalizeConfig({ ip_address: ADDRESS, ...config }),
    onChange: () => {
      changes += 1;
    },
  });
  return { gladys, hub, fridge, changes: () => changes };
}
