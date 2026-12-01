// -----------------------------------------------------------------------------
// Integration configuration.
//
// The configuration is filled in by the user in Gladys, from the `config_schema`
// declared in `gladys-assistant-integration.json`. The SDK fetches it for you
// (`gladys.getConfig()`) and notifies you of every change through
// `gladys.onConfigUpdated()`.
//
// This module only provides defaults and normalizes the received object, so the
// rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Bounds of the refresh interval, in seconds (same as the manifest min/max).
export const MIN_REFRESH_INTERVAL = 60;
export const MAX_REFRESH_INTERVAL = 3600;

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // IP address (or host name) of the refrigerator on the home network. No
  // default: the integration stays idle until the user fills it in.
  ip_address: '',
  // Seconds between two reads of the interior photos. The fridge only takes
  // new photos when its door closes, so there is no point in reading faster.
  refresh_interval: 300,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const interval = Number(raw.refresh_interval ?? DEFAULT_CONFIG.refresh_interval);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    ip_address: String(raw.ip_address ?? DEFAULT_CONFIG.ip_address).trim(),
    // Config may arrive as strings from a form; an invalid value falls back to
    // the default, an out-of-range one is clamped.
    refresh_interval: Number.isFinite(interval)
      ? Math.min(MAX_REFRESH_INTERVAL, Math.max(MIN_REFRESH_INTERVAL, Math.round(interval)))
      : DEFAULT_CONFIG.refresh_interval,
  };
}
