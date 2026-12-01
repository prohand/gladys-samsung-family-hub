// -----------------------------------------------------------------------------
// Local client of a Samsung Family Hub refrigerator.
//
// The Family Hub serves the photos of its interior cameras on the home network,
// without the Samsung cloud — the same undocumented API the Home Assistant
// `familyhub` integration reads through the `pyfamilyhublocal` library:
//
//   GET http://<fridge>:17654/.krate/owner/share/scloud/glazeCameraInfo.txt
//     → JSON whose `GlazeURL` lists one image path per interior camera
//   GET http://<fridge>:17654/.krate/owner/share/scloud<path>
//     → the JPEG photo of that camera
//
// The fridge takes new photos when its door closes; nothing can force a new
// capture, so a photo can be hours old.
// -----------------------------------------------------------------------------

export const FAMILY_HUB_PORT = 17654;
const SERVER_PATH = '/.krate/owner/share/scloud';
const CAMERA_INFO_FILE = '/glazeCameraInfo.txt';

// The fridge answers within a second on a healthy network; the image budget
// stays well under the 15 s Gladys gives `onGetImage`.
const INFO_TIMEOUT_MS = 5_000;
const IMAGE_TIMEOUT_MS = 8_000;

// A photo is a few hundred KB at most: anything far bigger is not a photo.
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Error raised when the fridge cannot be reached or answers nonsense. */
export class FamilyHubError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'FamilyHubError';
  }
}

/**
 * Base URL of the local photo share of a fridge.
 * @param {string} address IP address or host name, optionally with a port
 */
export function shareUrl(address) {
  // Users paste URLs too: keep only the host part.
  const host = String(address ?? '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  if (!host) {
    throw new FamilyHubError('No IP address configured for the refrigerator.');
  }
  // The fridge port applies unless the user typed one. A bare IPv6 address has
  // several colons and needs brackets; with a single colon, the user typed
  // `host:port`.
  const colons = host.split(':').length - 1;
  let authority = `${host}:${FAMILY_HUB_PORT}`;
  if (host.startsWith('[')) {
    authority = /\]:\d+$/.test(host) ? host : `${host}:${FAMILY_HUB_PORT}`;
  } else if (colons > 1) {
    authority = `[${host}]:${FAMILY_HUB_PORT}`;
  } else if (colons === 1) {
    authority = host;
  }
  let url;
  try {
    url = new URL(`http://${authority}${SERVER_PATH}`);
  } catch {
    throw new FamilyHubError(`Invalid refrigerator address: "${host}".`);
  }
  if (url.pathname !== SERVER_PATH || url.username || url.password) {
    throw new FamilyHubError(`Invalid refrigerator address: "${host}".`);
  }
  return url.href;
}

/**
 * Resolve an image path announced by the fridge against its share, refusing
 * anything that would leave the fridge (another host, another port).
 */
export function imageUrl(address, imagePath) {
  const base = shareUrl(address);
  const path = String(imagePath);
  const url = new URL(path.startsWith('/') ? `${base}${path}` : `${base}/${path}`);
  if (url.origin !== new URL(base).origin) {
    throw new FamilyHubError(`The refrigerator announced a foreign image URL: "${path}".`);
  }
  return url.href;
}

/**
 * Create a client bound to a `fetch` implementation (the global one in
 * production, a fake in the tests — they never touch the network).
 * @param {{ fetch?: typeof fetch }} [options]
 */
export function createFamilyHubClient({ fetch: fetchImpl = globalThis.fetch } = {}) {
  async function get(url, timeoutMs) {
    let response;
    try {
      response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    } catch (err) {
      const reason = err?.name === 'TimeoutError' ? 'timeout' : (err?.cause?.code ?? err?.message);
      throw new FamilyHubError(`The refrigerator does not answer (${reason}).`, { cause: err });
    }
    if (!response.ok) {
      throw new FamilyHubError(`The refrigerator answered HTTP ${response.status}.`);
    }
    return response;
  }

  return {
    /**
     * Read the list of interior cameras.
     * @returns {Promise<string[]>} one image path per camera, in camera order
     */
    async getCameraPaths(address) {
      const response = await get(`${shareUrl(address)}${CAMERA_INFO_FILE}`, INFO_TIMEOUT_MS);
      let info;
      try {
        info = JSON.parse(await response.text());
      } catch (err) {
        throw new FamilyHubError('The refrigerator camera information is not valid JSON.', {
          cause: err,
        });
      }
      const paths = info?.GlazeURL;
      if (!Array.isArray(paths) || paths.some((path) => typeof path !== 'string' || !path)) {
        throw new FamilyHubError('The refrigerator camera information lists no image.');
      }
      return paths;
    },

    /**
     * Download the photo of one camera.
     * @returns {Promise<Buffer>} the JPEG bytes
     */
    async getImage(address, imagePath) {
      const response = await get(imageUrl(address, imagePath), IMAGE_TIMEOUT_MS);
      const declared = Number(response.headers?.get?.('content-length'));
      if (declared > MAX_IMAGE_BYTES) {
        throw new FamilyHubError(`The refrigerator photo is too large (${declared} bytes).`);
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > MAX_IMAGE_BYTES) {
        throw new FamilyHubError(`The refrigerator photo is too large (${bytes.length} bytes).`);
      }
      // JPEG magic number: FF D8 FF.
      if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
        throw new FamilyHubError('The refrigerator photo is not a JPEG image.');
      }
      return bytes;
    },
  };
}
