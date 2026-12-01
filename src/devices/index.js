// -----------------------------------------------------------------------------
// Device registry.
//
// The integration publishes one camera device per interior camera of the
// fridge (see fridgeCamera.js); how many depends on the model, and is read from
// the fridge itself. This module builds the discovery list and routes a Gladys
// device back to its camera.
// -----------------------------------------------------------------------------

import { buildCameraDevice, cameraIndexOf, MAX_CAMERAS } from './fridgeCamera.js';

export { cameraIds, cameraIndexOf } from './fridgeCamera.js';

/**
 * Build the discovery payload for Gladys: one camera per interior camera.
 * @param {number} cameraCount cameras listed by the fridge (0 when unknown)
 */
export function buildDiscoveredDevices(gladys, cameraCount) {
  const count = Math.min(MAX_CAMERAS, Math.max(0, cameraCount | 0));
  return Array.from({ length: count }, (_, i) => buildCameraDevice(gladys, i + 1));
}

/**
 * Camera index of a Gladys device (as received by onGetImage), or `null`
 * when the device is not one of ours.
 */
export function findCameraIndex(gladys, device) {
  return cameraIndexOf(gladys, device?.external_id);
}
