// -----------------------------------------------------------------------------
// Dashboard widgets (manifest `widgets`).
//
// `fridge_interior` shows the last photo of one interior camera (chosen in
// the widget settings, the first one by default), whether the fridge answers,
// when a new photo last arrived, and a button to read the fridge now.
//
// The content is DECLARATIVE (the core renders it); the photo itself is served
// by `getImage` (registered with `gladys.onWidgetGetImage`) under a key that
// changes with the photo, since the core caches an image one hour by key.
// -----------------------------------------------------------------------------

import {
  createLogger,
  WIDGET_BUTTON_STYLES,
  WIDGET_COLORS,
  WIDGET_IMAGE_FITS,
  WIDGET_TEXT_VARIANTS,
} from '@gladysassistant/integration-sdk';
import { cameraIndexOf } from './devices/index.js';
import { rawBase64 } from './image.js';

const logger = createLogger({ name: 'widgets' });

// Widget key, as declared in the manifest `widgets` field.
export const FRIDGE_INTERIOR_WIDGET = 'fridge_interior';

// Keys of the `button` actions the content declares.
const ACTION_REFRESH = 'refresh';

const IMAGE_KEY = /^camera-(\d{1,2})-([0-9a-f]{16})$/;
const imageKey = (index, photo) => `camera-${index}-${photo.hash.slice(0, 16)}`;

const CONNECTION = {
  online: {
    value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  offline: {
    value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
    color: WIDGET_COLORS.DANGER,
  },
  checking: {
    value: { en: 'Checking…', fr: 'Vérification…', de: 'Wird geprüft…', es: 'Comprobando…' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  unconfigured: {
    value: {
      en: 'Not configured',
      fr: 'Non configuré',
      de: 'Nicht konfiguriert',
      es: 'Sin configurar',
    },
    color: WIDGET_COLORS.WARNING,
  },
};

const NEVER = { en: 'Not yet', fr: 'Pas encore', de: 'Noch nicht', es: 'Todavía no' };

/** "5 minutes ago" in the viewer's language (`Intl`, no translation table). */
export function relativeTime(timestamp, now, language) {
  if (!timestamp) {
    return NEVER;
  }
  const seconds = Math.round((timestamp - now) / 1000);
  const units = [
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  let format;
  try {
    format = new Intl.RelativeTimeFormat(language || 'en', { numeric: 'auto' });
  } catch {
    format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  }
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return format.format(Math.round(seconds / size), unit);
    }
  }
  return format.format(0, 'minute');
}

function connectionOf({ configured, online }) {
  if (!configured) return CONNECTION.unconfigured;
  if (online === true) return CONNECTION.online;
  if (online === false) return CONNECTION.offline;
  return CONNECTION.checking;
}

/** Camera shown by a widget instance: the chosen one, else the first. */
function cameraOf(gladys, settings) {
  return cameraIndexOf(gladys, settings?.camera) ?? 1;
}

export const WIDGETS = {
  [FRIDGE_INTERIOR_WIDGET]: {
    async get(gladys, hub, { settings, language, now = Date.now() }) {
      logger.debug(`onWidgetGet <- ${FRIDGE_INTERIOR_WIDGET}`);
      const state = hub.snapshot();
      const index = cameraOf(gladys, settings);
      const photo = hub.photo(index);
      const components = [];
      if (photo) {
        components.push({
          type: 'image',
          key: imageKey(index, photo),
          alt: {
            en: `Inside the refrigerator, camera ${index}`,
            fr: `Intérieur du réfrigérateur, caméra ${index}`,
            de: `Im Kühlschrank, Kamera ${index}`,
            es: `Interior del frigorífico, cámara ${index}`,
          },
          fit: WIDGET_IMAGE_FITS.CONTAIN,
        });
      } else {
        components.push({
          type: 'text',
          variant: WIDGET_TEXT_VARIANTS.CAPTION,
          text: {
            en: `No photo from camera ${index} yet.`,
            fr: `Pas encore de photo de la caméra ${index}.`,
            de: `Noch kein Foto von Kamera ${index}.`,
            es: `Aún no hay foto de la cámara ${index}.`,
          },
        });
      }
      components.push(
        {
          type: 'status',
          items: [
            {
              label: {
                en: 'Refrigerator',
                fr: 'Réfrigérateur',
                de: 'Kühlschrank',
                es: 'Frigorífico',
              },
              icon: 'wifi',
              ...connectionOf(state),
            },
            {
              label: {
                en: 'Interior cameras',
                fr: 'Caméras intérieures',
                de: 'Innenkameras',
                es: 'Cámaras interiores',
              },
              icon: 'camera',
              value: state.cameraCount,
              color: WIDGET_COLORS.NEUTRAL,
            },
            {
              label: {
                en: 'Last new photo',
                fr: 'Dernière nouvelle photo',
                de: 'Letztes neues Foto',
                es: 'Última foto nueva',
              },
              icon: 'image',
              value: relativeTime(photo?.changedAt, now, language),
              color: WIDGET_COLORS.INFO,
            },
            {
              label: {
                en: 'Last check',
                fr: 'Dernière vérification',
                de: 'Letzte Prüfung',
                es: 'Última comprobación',
              },
              icon: 'clock',
              value: relativeTime(state.lastCheckAt, now, language),
              color: WIDGET_COLORS.NEUTRAL,
            },
          ],
        },
        // `params` are declared here and sent back as-is: the handler never
        // receives user input (a dashboard can hang on a public wall).
        {
          type: 'button',
          label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
          icon: 'refresh-cw',
          style: WIDGET_BUTTON_STYLES.PRIMARY,
          action: { key: ACTION_REFRESH },
        },
      );
      // The relative times age: re-pull every minute. A new photo nudges
      // the widget right away (see refreshWidgets).
      return { ttl_seconds: 60, components };
    },

    // Resolve a toast (≤ 200 characters). After a successful action the core
    // drops the cached content and every open dashboard refetches it.
    async action(_gladys, hub, { actionKey }) {
      logger.info(`onWidgetAction <- ${FRIDGE_INTERIOR_WIDGET}.${actionKey}`);
      if (actionKey !== ACTION_REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const { updated_count: count } = await hub.refresh();
      return {
        en: `Refrigerator read: ${count} new photo(s).`,
        fr: `Réfrigérateur lu : ${count} nouvelle(s) photo(s).`,
        de: `Kühlschrank gelesen: ${count} neue(s) Foto(s).`,
        es: `Frigorífico leído: ${count} foto(s) nueva(s).`,
      };
    },
  },
};

/**
 * `onWidgetGetImage`: raw base64 (no `data:` prefix) of the photo behind an
 * image key. A key whose photo was replaced meanwhile gets the current one.
 */
export async function getWidgetImage(hub, key) {
  const match = IMAGE_KEY.exec(String(key));
  const photo = match ? hub.photo(Number(match[1])) : undefined;
  if (!photo) {
    throw new Error(`Unknown image: ${key}`);
  }
  return rawBase64(photo.image);
}

/**
 * Freshness nudge: ask the core to re-pull every widget NOW (rate-limited
 * core-side to 1 per 10 s per widget, dropped silently while disconnected).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
