// -----------------------------------------------------------------------------
// Device type: TRACKER (Samsung SmartTag, Galaxy tracker...).
// Two read-only features: the battery level and the last known location.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const TRACKER_TYPE = 'tracker';

const FEATURE = { BATTERY: 'battery', LOCATION: 'location' };

/** "lat,lon" with 6 decimals (about 10 cm): what the location feature holds. */
export function formatLocation(tracker) {
  if (tracker.latitude === null || tracker.longitude === null) return null;
  return `${tracker.latitude.toFixed(6)},${tracker.longitude.toFixed(6)}`;
}

export function trackerExternalId(gladys, trackerId) {
  return gladys.externalIds(TRACKER_TYPE, trackerId).device;
}

export function buildDevice(gladys, tracker) {
  const ids = gladys.externalIds(TRACKER_TYPE, tracker.id);
  return {
    name: tracker.label,
    external_id: ids.device,
    // One poll per device and minute: the service answers for all trackers at
    // once and applies the user's own interval (see TrackerService.onPoll).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Location',
        external_id: ids.feature(FEATURE.LOCATION),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
    ],
  };
}

/** The states to publish for a tracker; a value the service did not give is skipped. */
export function buildStates(gladys, tracker) {
  const ids = gladys.externalIds(TRACKER_TYPE, tracker.id);
  const states = [];
  if (tracker.battery !== null) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.BATTERY),
      state: tracker.battery,
    });
  }
  const location = formatLocation(tracker);
  if (location !== null) {
    states.push({ device_feature_external_id: ids.feature(FEATURE.LOCATION), text: location });
  }
  return states;
}
