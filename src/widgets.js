// -----------------------------------------------------------------------------
// Dashboard widget: the trackers at a glance (battery and location), with a
// refresh button. Declarative content, rendered by Gladys (no HTML).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { formatLocation } from './devices/tracker.js';

const logger = createLogger({ name: 'widgets' });

export const TRACKERS_OVERVIEW_WIDGET = 'trackers_overview';
const ACTIONS = { REFRESH: 'refresh' };
// A `status` component holds 10 rows at most.
const MAX_ROWS = 10;

function batteryColor(battery, alert) {
  if (battery === null) return WIDGET_COLORS.NEUTRAL;
  if (battery <= alert) return WIDGET_COLORS.DANGER;
  return battery <= alert * 2 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS;
}

export const WIDGETS = {
  [TRACKERS_OVERVIEW_WIDGET]: {
    async get(service) {
      logger.debug(`onWidgetGet <- ${TRACKERS_OVERVIEW_WIDGET}`);
      const { trackers, config } = service;
      const components = [];
      if (trackers.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No tracker yet. Add your trackers from the integration page.',
            fr: "Aucune balise pour l'instant. Ajoutez-les depuis la page de l'intégration.",
            de: 'Noch kein Tracker. Fügen Sie Ihre Tracker auf der Integrationsseite hinzu.',
            es: 'Aún no hay rastreadores. Añádalos desde la página de la integración.',
          },
        });
      } else {
        components.push({
          type: 'status',
          items: trackers.slice(0, MAX_ROWS).map((tracker) => ({
            label: tracker.label.slice(0, 24),
            icon: 'map-pin',
            value: tracker.battery === null ? '?' : `${tracker.battery} %`,
            color: batteryColor(tracker.battery, config.battery_alert),
          })),
        });
        // The first tracker's last fix, as a caption.
        const location = formatLocation(trackers[0]);
        if (location) {
          components.push({ type: 'text', text: location, variant: 'caption' });
        }
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(service, { actionKey }) {
      logger.info(`onWidgetAction <- ${TRACKERS_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) throw new Error(`Unknown widget action: ${actionKey}`);
      const trackers = await service.refresh({ fireEvents: false });
      return {
        en: `${trackers.length} tracker(s) refreshed.`,
        fr: `${trackers.length} balise(s) actualisée(s).`,
        de: `${trackers.length} Tracker aktualisiert.`,
        es: `${trackers.length} rastreador(es) actualizado(s).`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now, instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
