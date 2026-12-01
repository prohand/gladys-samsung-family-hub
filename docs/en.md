# Samsung Family Hub

See inside your Samsung Family Hub refrigerator from Gladys: the photos of its interior cameras show up as Gladys cameras, on your dashboards and in your scenes. Everything stays on your home network: the integration reads the fridge directly, without the Samsung cloud or a Samsung account.

## Requirements

- A Samsung Family Hub refrigerator with interior cameras, connected to the same network as Gladys.
- A fixed IP address for the fridge: reserve one in your router (DHCP reservation), so the address does not change.

The fridge takes new photos when its door closes; nothing can force a new photo. A photo can therefore be several hours old, which is normal.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Samsung Family Hub** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab of the integration:

- **Refrigerator IP address**: the address of the fridge on your network, for example `192.168.1.50`. You can find it in the device list of your router, or in the Wi-Fi settings of the fridge screen.
- **Refresh interval (s)**: how often Gladys reads the photos, from 60 to 3600 seconds (300 by default).

Save, then click **Test the connection**: the message tells how many interior cameras answered. The connection status is also shown at the top of the screen.

## Usage

Open the **Discover** tab and add the cameras: one Gladys camera per interior camera of the fridge (usually three, one per shelf level). Each camera shows the last photo, which Gladys updates as soon as the fridge takes a new one. Add them to a dashboard with the standard **Camera** widget, or send a photo with the **Send a camera image** scene action.

## Scenes and dashboards

**Scene triggers**

- **New fridge photo**: an interior camera took a new photo (usually after the door was closed). You can restrict it to one camera; the scene receives the camera number.
- **Fridge unreachable**: the fridge stopped answering on the network (with the reason).
- **Fridge reachable again**: the fridge answers again (with the number of cameras).

**Scene action**

- **Refresh the fridge photos**: reads every camera right away and updates the Gladys cameras. Returns the number of cameras and of new photos. Handy before sending a photo, for example when you leave the supermarket.

**Dashboard widget**

- **Inside the fridge**: the last photo of an interior camera (the first one, or the one chosen in the widget settings), the fridge connection, when the last new photo arrived, and a **Refresh** button.

## Troubleshooting

- **The fridge does not answer**: check the IP address, that the fridge is on and connected to Wi-Fi, and that Gladys can reach the fridge network. The integration reads the fridge on port 17654.
- **No photo**: open and close the fridge door, then click **Refresh**.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/prohand/gladys-samsung-family-hub/issues).
