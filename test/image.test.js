import { test } from 'node:test';
import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import { validateWidgetImage } from '@gladysassistant/integration-sdk';
import {
  CAMERA_IMAGE_PREFIX,
  MAX_CAMERA_IMAGE_LENGTH,
  downscale,
  rawBase64,
  toCameraImage,
} from '../src/image.js';
import { noisyJpeg, solidJpeg } from './helpers.js';

test('a photo that fits is passed through untouched', () => {
  const photo = solidJpeg(10, 20, 30);
  assert.equal(toCameraImage(photo), `${CAMERA_IMAGE_PREFIX}${photo.toString('base64')}`);
});

test('a photo over 150 KB is downscaled until it fits', () => {
  const photo = noisyJpeg();
  assert.ok(photo.length * (4 / 3) > MAX_CAMERA_IMAGE_LENGTH, 'the fixture must be too big');
  const image = toCameraImage(photo);
  assert.ok(image.startsWith(CAMERA_IMAGE_PREFIX));
  assert.ok(image.length <= MAX_CAMERA_IMAGE_LENGTH, `${image.length} characters`);
  const decoded = jpeg.decode(Buffer.from(rawBase64(image), 'base64'));
  assert.ok(decoded.width < 1280, 'smaller than the original');
  assert.equal(Math.round((decoded.width * 960) / 1280), decoded.height, 'aspect ratio kept');
  assert.deepEqual(validateWidgetImage(rawBase64(image)), [], 'servable on a dashboard too');
});

test('downscale averages the pixels it merges', () => {
  // 2×1 → 1×1: black and white average to mid grey.
  const data = Buffer.from([0, 0, 0, 255, 255, 255, 255, 255]);
  const out = downscale({ width: 2, height: 1, data }, 1);
  assert.equal(out.width, 1);
  assert.equal(out.height, 1);
  assert.deepEqual([...out.data], [128, 128, 128, 255]);
});
