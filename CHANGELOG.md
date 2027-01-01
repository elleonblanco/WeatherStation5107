# Change notes

Newest first. To get the latest, update **5107 Weather Station** in HACS, restart
Home Assistant, and refresh your dashboard.

## 0.7.0 (January 1, 2027)

- A wide five-day forecast tile, from your Home Assistant weather service, with the
  UV index when the service gives one.
- Fixed: without a weather service, low pressure turned the sky gray. The station
  reports raw pressure, which is lower at altitude, so fine days could look gray.

## 0.6.1 (January 1, 2027)

- Took the direction sign off the windsock's pole. The direction is still on the
  **Wind** tile.

## 0.6.0 (January 1, 2027)

- A striped windsock takes the place of the compass in the card's meadow. It hangs
  limp when it's calm and fills as the wind picks up. The sign still gives the
  direction the wind is coming from.

## 0.5.0 (January 1, 2027)

- A compass in the card's meadow points to where the wind is coming from, with
  the direction on a sign below it.
- These change notes.

## 0.4.0 (January 1, 2027)

- The card's sky follows the real cloud cover, from your Home Assistant weather
  service: clear, a few clouds, or overcast. If you have several services, choose
  one in the card's settings.
- New messages for overcast days and nights.

## 0.3.0 (January 1, 2027)

- A **Barometer** tile shows whether the pressure is rising, falling or steady,
  compared with three hours ago.

Instructions added just before this version:

- How to turn off the temperature stuck at -4 °F (-20 °C) that the official Tuya
  integration shows.
- The station firmware this was checked on.

## 0.2.0 (December 31, 2026)

- The dashboard card: an animated scene that follows the station, with tiles for
  its readings. It installs with the integration.
- One-click buttons to install from the README.

## 0.1.0 (December 31, 2026)

The uncrackable, finally cracked.

- Reads the 5107 over your own network, with Tuya protocol 3.5, 3.4 or 3.3. It
  works out which one by itself.
- Setup, options and address changes from Home Assistant's own screens.
- A diagnostics download that leaves out your key, device ID and address.
- A standalone Linux program that shows the readings in a terminal, or sends them
  to Home Assistant over MQTT.
- Full setup instructions, a troubleshooting table and a problem report form.
