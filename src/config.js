// Defaults mirror the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  // Alert threshold (%) of the `tracker_battery_low` scene trigger.
  battery_alert: 20,
  // Seconds between two refreshes of the trackers. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see TrackerService).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const num = (value, fallback) => {
    const n = Number(value ?? fallback);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    session_id: typeof raw.session_id === 'string' ? raw.session_id.trim() : '',
    battery_alert: num(raw.battery_alert, DEFAULT_CONFIG.battery_alert),
    poll_frequency: num(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
