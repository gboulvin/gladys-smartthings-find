// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved;
// the returned object holds the declared `outputs` (scalars only).
//
// A scene action never fires a scene event (a scene bound to it would loop):
// the refreshes below publish the states only.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_trackers(service) {
    logger.info('Scene action refresh_trackers');
    const trackers = await service.refresh({ fireEvents: false });
    return { count: trackers.length };
  },

  async locate_tracker(service, { fields }) {
    logger.info(`Scene action locate_tracker <- ${fields.device}`);
    await service.refresh({ fireEvents: false });
    const tracker = service.findByExternalId(fields.device);
    // Not a failure: a scene action is never a condition, the author gates on `found`.
    if (!tracker) return { found: false };
    return {
      found: tracker.latitude !== null,
      latitude: tracker.latitude ?? 0,
      longitude: tracker.longitude ?? 0,
      battery: tracker.battery ?? -1,
    };
  },
};
