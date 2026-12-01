import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFamilyHubClient, FamilyHubError, imageUrl, shareUrl } from '../src/familyHub.js';
import { ADDRESS, SHARE, fakeFridge, solidJpeg } from './helpers.js';

test('shareUrl points at the local photo share of the fridge', () => {
  assert.equal(shareUrl('192.168.1.50'), SHARE);
  assert.equal(shareUrl(' http://192.168.1.50/ '), SHARE, 'a pasted URL keeps only the host');
  assert.equal(shareUrl('fridge.lan'), 'http://fridge.lan:17654/.krate/owner/share/scloud');
  assert.equal(shareUrl('192.168.1.50:8080'), 'http://192.168.1.50:8080/.krate/owner/share/scloud');
  assert.equal(shareUrl('fe80::1'), 'http://[fe80::1]:17654/.krate/owner/share/scloud');
});

test('shareUrl refuses an empty or malformed address', () => {
  assert.throws(() => shareUrl(''), FamilyHubError);
  assert.throws(() => shareUrl('192.168.1.50/other'), FamilyHubError);
  assert.throws(() => shareUrl('user@192.168.1.50'), FamilyHubError);
});

test('imageUrl never leaves the fridge', () => {
  assert.equal(imageUrl(ADDRESS, '/GlazeImage_1.jpg'), `${SHARE}/GlazeImage_1.jpg`);
  assert.equal(imageUrl(ADDRESS, 'GlazeImage_1.jpg'), `${SHARE}/GlazeImage_1.jpg`);
  // The path is appended to the share: another host can never be reached.
  assert.equal(new URL(imageUrl(ADDRESS, '//evil.example/x.jpg')).host, `${ADDRESS}:17654`);
  assert.equal(new URL(imageUrl(ADDRESS, '@evil.example/x.jpg')).host, `${ADDRESS}:17654`);
});

test('getCameraPaths lists one image per interior camera', async () => {
  const { client } = fakeFridge();
  assert.deepEqual(await client.getCameraPaths(ADDRESS), [
    '/GlazeImage_1.jpg',
    '/GlazeImage_2.jpg',
    '/GlazeImage_3.jpg',
  ]);
});

test('getImage downloads the JPEG of one camera', async () => {
  const red = solidJpeg(200, 0, 0);
  const { client } = fakeFridge([red]);
  assert.deepEqual(await client.getImage(ADDRESS, '/GlazeImage_1.jpg'), red);
});

test('an unreachable fridge is a FamilyHubError', async () => {
  const fridge = fakeFridge();
  fridge.state.online = false;
  await assert.rejects(fridge.client.getCameraPaths(ADDRESS), {
    name: 'FamilyHubError',
    message: /does not answer \(EHOSTUNREACH\)/,
  });
});

test('nonsense answers are refused', async () => {
  const answer = (body, init) =>
    createFamilyHubClient({ fetch: async () => new Response(body, init) });
  await assert.rejects(answer('<html>').getCameraPaths(ADDRESS), /not valid JSON/);
  await assert.rejects(answer('{"GlazeURL": 3}').getCameraPaths(ADDRESS), /lists no image/);
  await assert.rejects(answer('gone', { status: 404 }).getCameraPaths(ADDRESS), /HTTP 404/);
  await assert.rejects(answer('not a jpeg').getImage(ADDRESS, '/a.jpg'), /not a JPEG/);
});
