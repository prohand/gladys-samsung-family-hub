// -----------------------------------------------------------------------------
// Camera image format.
//
// Gladys takes a camera image as an `image/jpg;base64,...` string of at most
// 150 KB — the whole string, base64 included, so roughly 110 KB of JPEG. A
// Family Hub photo that fits is passed through untouched; a bigger one is
// decoded, downscaled and re-encoded until it fits (jpeg-js: pure JavaScript,
// nothing native to build in the multi-arch image).
// -----------------------------------------------------------------------------

import jpeg from 'jpeg-js';

export const CAMERA_IMAGE_PREFIX = 'image/jpg;base64,';
export const MAX_CAMERA_IMAGE_LENGTH = 150 * 1024;

// Successive attempts, from the sharpest to the lightest. A Family Hub photo
// is a few hundred pixels wide: the first steps usually suffice.
const ATTEMPTS = [
  { maxWidth: 1280, quality: 80 },
  { maxWidth: 1024, quality: 75 },
  { maxWidth: 800, quality: 70 },
  { maxWidth: 640, quality: 65 },
  { maxWidth: 480, quality: 60 },
  { maxWidth: 320, quality: 50 },
];

// Decoding limits: a photo is far below them, a malicious answer is refused.
const DECODE_OPTIONS = { maxResolutionInMP: 40, maxMemoryUsageInMB: 256 };

const toCameraString = (bytes) => `${CAMERA_IMAGE_PREFIX}${Buffer.from(bytes).toString('base64')}`;

/**
 * Box-filter downscale of an RGBA bitmap (each target pixel averages the
 * source pixels it covers: no aliasing on the shelves' fine details).
 */
export function downscale({ width, height, data }, targetWidth) {
  if (targetWidth >= width) {
    return { width, height, data };
  }
  const targetHeight = Math.max(1, Math.round((height * targetWidth) / width));
  const out = Buffer.alloc(targetWidth * targetHeight * 4);
  const xRatio = width / targetWidth;
  const yRatio = height / targetHeight;
  for (let ty = 0; ty < targetHeight; ty += 1) {
    const y0 = Math.floor(ty * yRatio);
    const y1 = Math.max(y0 + 1, Math.floor((ty + 1) * yRatio));
    for (let tx = 0; tx < targetWidth; tx += 1) {
      const x0 = Math.floor(tx * xRatio);
      const x1 = Math.max(x0 + 1, Math.floor((tx + 1) * xRatio));
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let y = y0; y < y1; y += 1) {
        let offset = (y * width + x0) * 4;
        for (let x = x0; x < x1; x += 1) {
          r += data[offset];
          g += data[offset + 1];
          b += data[offset + 2];
          count += 1;
          offset += 4;
        }
      }
      const target = (ty * targetWidth + tx) * 4;
      out[target] = Math.round(r / count);
      out[target + 1] = Math.round(g / count);
      out[target + 2] = Math.round(b / count);
      out[target + 3] = 255;
    }
  }
  return { width: targetWidth, height: targetHeight, data: out };
}

/**
 * Turn the JPEG bytes of a fridge photo into the Gladys camera image format.
 * @param {Buffer} jpegBytes
 * @returns {string} `image/jpg;base64,...`, at most 150 KB
 */
export function toCameraImage(jpegBytes) {
  const original = toCameraString(jpegBytes);
  if (original.length <= MAX_CAMERA_IMAGE_LENGTH) {
    return original;
  }
  const bitmap = jpeg.decode(jpegBytes, { ...DECODE_OPTIONS, useTArray: true });
  for (const { maxWidth, quality } of ATTEMPTS) {
    const resized = downscale(bitmap, Math.min(bitmap.width, maxWidth));
    const encoded = toCameraString(jpeg.encode(resized, quality).data);
    if (encoded.length <= MAX_CAMERA_IMAGE_LENGTH) {
      return encoded;
    }
  }
  throw new Error('The refrigerator photo cannot be reduced under 150 KB.');
}

/** Raw base64 of a camera image (no prefix), as dashboard widgets expect it. */
export function rawBase64(cameraImage) {
  return cameraImage.slice(CAMERA_IMAGE_PREFIX.length);
}
