// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), registered by index.js with
// `gladys.onSceneAction(key, ...)`.
//
// The handler receives the RESOLVED fields and returns the declared outputs
// (scalars only). Throwing fails this action only; the scene continues.
//
// The scene TRIGGERS are fired by the refresh timer of src/hub.js, never as a
// consequence of an action: a scene bound to `photo_updated` that refreshes
// the photos must not trigger itself.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read every interior camera now and publish the photos that changed, e.g.
  // before a "send camera image" action of the same scene.
  async refresh_photos(hub) {
    logger.info('Scene action refresh_photos');
    const { camera_count, updated_count } = await hub.refresh();
    return { camera_count, updated_count };
  },
};
