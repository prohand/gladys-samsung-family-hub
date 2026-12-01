// -----------------------------------------------------------------------------
// Device type: FAMILY HUB INTERIOR CAMERA
//
// The Family Hub has several cameras inside (usually three, one per shelf
// level). Each one becomes a Gladys camera device: a device carrying a single
// `camera`/`image` feature, whose photos travel through the dedicated camera
// channel (`publishCameraImage` / `onGetImage`), never through publishState.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'camera';
const FEATURE_IMAGE = 'image';

// The camera list of the fridge is short; this bound only stops the reverse
// lookup below from looping on a foreign external_id.
export const MAX_CAMERAS = 16;

/**
 * Platform id of one interior camera. The local API exposes no serial number,
 * and the integration serves ONE fridge (its IP address is in the config): the
 * camera position in the fridge's own list is the stable identity. Never the
 * IP address — a DHCP lease change would orphan every device.
 */
const platformId = (index) => `family-hub-${index}`;

/** External ids of the camera at `index` (1-based, in the fridge's order). */
export function cameraIds(gladys, index) {
  return gladys.externalIds(DEVICE_TYPE, platformId(index));
}

/** 1-based camera index of a device external_id, or `null` if not ours. */
export function cameraIndexOf(gladys, externalId) {
  for (let index = 1; index <= MAX_CAMERAS; index += 1) {
    if (cameraIds(gladys, index).device === externalId) {
      return index;
    }
  }
  return null;
}

/** Discovery payload of the camera at `index`. */
export function buildCameraDevice(gladys, index) {
  const ids = cameraIds(gladys, index);
  return {
    name: `Family Hub camera ${index}`,
    external_id: ids.device,
    features: [
      {
        name: 'Interior photo',
        external_id: ids.feature(FEATURE_IMAGE),
        category: DEVICE_FEATURE_CATEGORIES.CAMERA,
        type: DEVICE_FEATURE_TYPES.CAMERA.IMAGE,
        // No range for an image, but Gladys stores min and max NOT NULL.
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        // Images never go through the states history.
        keep_history: false,
      },
    ],
  };
}
