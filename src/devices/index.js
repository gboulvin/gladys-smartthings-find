// -----------------------------------------------------------------------------
// Tracker service: reads the SmartThings Find account, keeps the last snapshot
// and turns it into Gladys devices, states and scene events.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFindClient } from '../find.js';
import { buildDevice, buildStates, trackerExternalId } from './tracker.js';

const logger = createLogger({ name: 'trackers' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRACKER_MOVED_TRIGGER = 'tracker_moved';
export const TRACKER_BATTERY_LOW_TRIGGER = 'tracker_battery_low';
export const SCENE_TRIGGER_KEYS = [TRACKER_MOVED_TRIGGER, TRACKER_BATTERY_LOW_TRIGGER];

// Below this distance (m) a new fix is GPS noise, not a movement.
export const MOVE_THRESHOLD_METERS = 50;

// Gladys' poll ticks drift a little: a read due within the next half-minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/** Great-circle distance in meters between two fixes. */
export function distanceMeters(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export class TrackerService {
  constructor(gladys, { fetchImpl } = {}) {
    this.gladys = gladys;
    this.fetchImpl = fetchImpl;
    this.config = null;
    this.trackers = [];
    // What the scene triggers compared against last: id -> { fix, lowBattery }.
    this.baseline = new Map();
    this.lastRefresh = 0;
    this.inflight = null;
  }

  setConfig(config) {
    this.config = config;
  }

  /** Read the account, publish the states, fire the scene events (unless told not to). */
  refresh({ fireEvents = true } = {}) {
    // One read at a time: several polled devices share the same answer.
    this.inflight ??= this.#refresh(fireEvents).finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  async #refresh(fireEvents) {
    const client = createFindClient({
      sessionId: this.config.session_id,
      fetchImpl: this.fetchImpl,
    });
    const trackers = await client.listTrackers();
    this.trackers = trackers;
    logger.debug(`Read ${trackers.length} tracker(s)`);
    this.lastRefresh = Date.now();
    const states = trackers.flatMap((tracker) => buildStates(this.gladys, tracker));
    if (states.length > 0) await this.gladys.publishStates(states);
    // A scene action never fires an event: a scene bound to it would loop.
    if (fireEvents) {
      for (const tracker of trackers) await this.#fireEvents(tracker);
    }
    return trackers;
  }

  async #fireEvents(tracker) {
    const previous = this.baseline.get(tracker.id);
    const device = trackerExternalId(this.gladys, tracker.id);
    const hasFix = tracker.latitude !== null && tracker.longitude !== null;
    const lowBattery = tracker.battery !== null && tracker.battery <= this.config.battery_alert;
    // The first read only sets the baseline: nothing "happened" yet.
    if (previous) {
      if (hasFix && previous.fix) {
        const distance = distanceMeters(previous.fix, tracker);
        if (distance >= MOVE_THRESHOLD_METERS) {
          await this.gladys.publishSceneEvent(TRACKER_MOVED_TRIGGER, {
            device,
            device_name: tracker.label,
            latitude: tracker.latitude,
            longitude: tracker.longitude,
            distance: Math.round(distance),
          });
        }
      }
      // One event per crossing of the threshold, not one per poll.
      if (lowBattery && !previous.lowBattery) {
        await this.gladys.publishSceneEvent(TRACKER_BATTERY_LOW_TRIGGER, {
          device,
          device_name: tracker.label,
          battery: tracker.battery,
        });
      }
    }
    this.baseline.set(tracker.id, {
      fix: hasFix ? { latitude: tracker.latitude, longitude: tracker.longitude } : previous?.fix,
      lowBattery,
    });
  }

  /** Discovery: publish every tracker of the account. */
  async discover() {
    const trackers = await this.refresh();
    await this.gladys.publishDiscoveredDevices(trackers.map((t) => buildDevice(this.gladys, t)));
    return trackers;
  }

  /** `onPoll`: refresh at the user's interval. Resolves true when a read ran. */
  async onPoll() {
    const due =
      Date.now() - this.lastRefresh >= this.config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
    if (!due) return false;
    await this.refresh();
    return true;
  }

  findByExternalId(externalId) {
    return this.trackers.find((t) => trackerExternalId(this.gladys, t.id) === externalId);
  }
}

export { buildDevice };
