// -----------------------------------------------------------------------------
// Manifest actions: the buttons of the Configuration screen (manifest
// `actions`). The resolved message is shown under the button; a thrown error
// shows its message instead.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'actions' });

export const ACTIONS = {
  // Read the fridge once, with the address saved in the configuration, and
  // say how many cameras answered — the first thing to try after setup.
  async test_connection(hub) {
    logger.info('Action test_connection');
    const { camera_count: count } = await hub.refresh();
    return {
      en: `Connected: the refrigerator has ${count} interior camera(s). Add them from the Discover tab.`,
      fr: `Connecté : le réfrigérateur a ${count} caméra(s) intérieure(s). Ajoutez-les depuis l'onglet Découverte.`,
      de: `Verbunden: Der Kühlschrank hat ${count} Innenkamera(s). Fügen Sie sie im Tab „Entdecken“ hinzu.`,
      es: `Conectado: el frigorífico tiene ${count} cámara(s) interior(es). Añádalas desde la pestaña Descubrir.`,
    };
  },
};
