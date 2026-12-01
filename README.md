# Samsung Family Hub

See inside a Samsung Family Hub refrigerator from Gladys: the photos of its interior cameras become Gladys cameras, read locally from the fridge (no Samsung cloud), with scene triggers, a scene action and a dashboard widget.

_Voyez l'intérieur de votre réfrigérateur Samsung Family Hub depuis Gladys : photos des caméras intérieures, lues en local._

The fridge protocol is the one of the Home Assistant [`familyhub`](https://www.home-assistant.io/integrations/familyhub/) integration: `glazeCameraInfo.txt` then one JPEG per camera, over HTTP on port 17654 of the fridge.

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: first version. Follow the progress in the [issues](https://github.com/prohand/gladys-samsung-family-hub/issues).

## Install

From Gladys: **Integrations** → external integrations store → **Samsung Family Hub** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/prohand/gladys-samsung-family-hub · Open in a codespace: https://codespaces.new/prohand/gladys-samsung-family-hub

The Docker image is published by the **Release** workflow as `ghcr.io/prohand/gladys-samsung-family-hub:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
