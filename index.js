// -----------------------------------------------------------------------------
// Entry point: wires the SDK to the tracker service (src/devices/). Handlers
// are registered BEFORE connect(). The SDK reads GLADYS_HOST_API_URL,
// GLADYS_INTEGRATION_TOKEN and GLADYS_INTEGRATION_SELECTOR by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { TrackerService } from './src/devices/index.js';
import { FindAuthError } from './src/find.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = new TrackerService(gladys);
service.setConfig(normalizeConfig());

const SESSION_EXPIRED = {
  en: 'SmartThings Find session expired: paste a new session cookie in the configuration.',
  fr: 'Session SmartThings Find expirée : collez un nouveau cookie de session dans la configuration.',
  de: 'SmartThings-Find-Sitzung abgelaufen: Fügen Sie in der Konfiguration ein neues Sitzungs-Cookie ein.',
  es: 'La sesión de SmartThings Find ha caducado: pegue una nueva cookie de sesión en la configuración.',
};

// Report the outcome of a read in the Configuration screen.
async function reportStatus(error) {
  if (!error) return gladys.setConnectionStatus(true).catch(() => {});
  const message = error instanceof FindAuthError ? SESSION_EXPIRED : undefined;
  return gladys.setConnectionStatus(false, message).catch(() => {});
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the trackers');
  try {
    await service.discover();
    await reportStatus();
  } catch (err) {
    await reportStatus(err);
    throw err;
  }
});

gladys.onPoll(async () => {
  try {
    await service.onPoll();
    await reportStatus();
  } catch (err) {
    await reportStatus(err);
    throw err;
  }
});

// Trackers are read-only: there is nothing to command.
gladys.onSetValue(async (device, feature) => {
  throw new Error(`${feature.external_id} is read-only`);
});

// Manifest action: the "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  try {
    const trackers = await service.refresh({ fireEvents: false });
    await reportStatus();
    return {
      en: `Connected: ${trackers.length} tracker(s) found.`,
      fr: `Connecté : ${trackers.length} balise(s) trouvée(s).`,
      de: `Verbunden: ${trackers.length} Tracker gefunden.`,
      es: `Conectado: ${trackers.length} rastreador(es) encontrado(s).`,
    };
  } catch (err) {
    await reportStatus(err);
    throw err instanceof FindAuthError ? new Error(SESSION_EXPIRED.en) : err;
  }
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(service, { fields }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(service, request));
  gladys.onWidgetAction(widgetKey, (actionKey, params) =>
    widget.action(service, { actionKey, params }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.setConfig(normalizeConfig(newConfig));
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    service.setConfig(normalizeConfig(await gladys.getConfig()));
    if (service.config.session_id) {
      await service.refresh();
      await reportStatus();
    } else {
      await gladys.setConnectionStatus(false, {
        en: 'Paste your SmartThings Find session cookie in the configuration.',
        fr: 'Collez votre cookie de session SmartThings Find dans la configuration.',
        de: 'Fügen Sie Ihr SmartThings-Find-Sitzungs-Cookie in der Konfiguration ein.',
        es: 'Pegue su cookie de sesión de SmartThings Find en la configuración.',
      });
    }
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await reportStatus(err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the SmartThings Find integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
