import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the address and coerces the interval from a form', () => {
  const config = normalizeConfig({ ip_address: ' 192.168.1.50 ', refresh_interval: '600' });
  assert.equal(config.ip_address, '192.168.1.50');
  assert.equal(config.refresh_interval, 600);
});

test('normalizeConfig clamps the interval to the manifest bounds', () => {
  assert.equal(normalizeConfig({ refresh_interval: 5 }).refresh_interval, 60);
  assert.equal(normalizeConfig({ refresh_interval: 99999 }).refresh_interval, 3600);
  assert.equal(
    normalizeConfig({ refresh_interval: 'abc' }).refresh_interval,
    DEFAULT_CONFIG.refresh_interval,
  );
});
