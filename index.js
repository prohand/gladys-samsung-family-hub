// -----------------------------------------------------------------------------
// Entry point of the Samsung Family Hub integration.
//
// Role of this file: wire the SDK to the fridge (src/hub.js). It holds no
// protocol logic; it only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects, then reads the fridge on a timer.
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment the supervisor provides.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, findCameraIndex } from './src/devices/index.js';
import { createHub } from './src/hub.js';
import { ACTIONS } from './src/actions.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, getWidgetImage, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

const hub = createHub(gladys, { onChange: () => refreshWidgets(gladys) });

// --- Discovery: Gladys asks for the list of devices --------------------------
// One camera device per interior camera: read the fridge to know how many.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the refrigerator');
  try {
    await hub.refresh();
  } catch (err) {
    logger.warn(`Scan: ${err.message}`);
  }
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, hub.cameraCount));
});

// --- Camera: Gladys needs a FRESH image of a camera device -------------------
// Dashboard live view or chat intent; the ack is awaited under 15 s.
gladys.onGetImage(async (device) => {
  const index = findCameraIndex(gladys, device);
  if (index === null) {
    throw new Error(`Unknown camera: ${device.external_id}`);
  }
  return hub.capture(index);
});

// A camera just added from the Discover tab: show its last photo right away
// instead of waiting for the fridge to take a new one.
gladys.onDeviceCreated(async (device) => {
  const index = findCameraIndex(gladys, device);
  if (index !== null) {
    await hub.publishCachedPhoto(index);
  }
});

// --- Manifest actions: buttons in the Configuration screen -------------------
for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, (fields) => handler(hub, fields));
}

// --- Scene actions -------------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(hub, fields));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, hub, request));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, hub, { actionKey, params, settings }),
  );
}
gladys.onWidgetGetImage((key) => getWidgetImage(hub, key));

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  hub.setConfig(normalizeConfig(newConfig));
  // Read the fridge at the new address / interval right away.
  await hub.start();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    hub.setConfig(normalizeConfig(await gladys.getConfig()));
    // Photos published while the socket was down were lost: re-publish them.
    await hub.start({ forcePublish: true });
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, hub.cameraCount));
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Die Initialisierung ist fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización ha fallado, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => {
  hub.stop();
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  hub.stop();
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Samsung Family Hub integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
