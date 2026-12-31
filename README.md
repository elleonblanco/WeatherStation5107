<p align="center">
  <img src="docs/banner.svg" alt="5107 weather station. The uncrackable, finally cracked." width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT">
  <img src="https://img.shields.io/badge/python-3-3776ab" alt="Python 3">
  <img src="https://img.shields.io/badge/Tuya_protocol-3.5-ff6a00" alt="Tuya protocol 3.5">
  <img src="https://img.shields.io/badge/HACS-custom-41bdf5" alt="HACS custom repository">
</p>

# 5107 Wi-Fi weather station, read locally

Reads the sensors on a "5107" Tuya weather station over your own network and
brings them into Home Assistant.

**Is this your station?** It's made by Xiamen King Height and sold under many
names: 5107WIFI, YJ-5107, Teplom 5107-2WIFI, easyover and others.

**The problem.** In Home Assistant's official Tuya integration it can show a
single temperature stuck at -20 °C (-4 °F), because Tuya's cloud doesn't pass on
the rest ([issue 158185](https://github.com/home-assistant/core/issues/158185)).

**The way in.** The station does answer on the local network. It speaks
**Tuya protocol 3.5**, and it may be sitting on a different subnet from your
other computers.

```mermaid
flowchart LR
    A[Outdoor sensors] -->|radio| B[5107 display]
    B -->|Wi-Fi, Tuya 3.5| C[Home Assistant]
```

It only reads. It never changes a setting on the station.

## Install in Home Assistant

You need [HACS](https://www.hacs.xyz/) and Home Assistant 2026.3 or later.

1. In HACS, open the three-dot menu and choose **Custom repositories**. Add
   `https://github.com/elleonblanco/WeatherStation5107` with the type **Integration**.
2. Find **5107 Weather Station** in HACS, download it, and restart Home Assistant.
3. Go to **Settings > Devices & services > Add integration** and search for
   **5107 Weather Station**.
4. Enter the station's IP address, device ID and local key. It works out the
   protocol by itself.

Give the station a fixed IP address in your router, so it doesn't move. If it
does, use **Reconfigure** on the integration.

## Getting the IP address, device ID and local key

- **IP address:** find the station's MAC address in the Tuya app (Device
  Information), then look for it in your router's client list.
- **Device ID:** also in the app, under Device Information.
- **Local key:** the station's private key, which only Tuya can give you.
  1. Sign in at https://platform.tuya.com and create a Cloud project.
  2. Link your app account to it: Devices > Link App Account, then scan the QR code.
  3. On any computer with Python, run `python -m pip install tinytuya` and then
     `python -m tinytuya wizard`. It asks for the project's Access ID and Secret,
     any device ID, and your region.
  4. The wizard writes `devices.json`. The station's `key` in there is the local key.

## Troubleshooting

- **It doesn't answer:** the station may be on a separate 2.4 GHz, guest or IoT
  network that Home Assistant can't reach. It also allows very few connections at
  once, so stop anything else that reads it locally.
- **"Data center is suspended":** the wizard's region doesn't match the project.
  Edit the project on Tuya's site to see its data center. Western America is
  `us`, Eastern America is `us-e`.
- **"IoT Core Service subscription has expired":** extend the free trial from the
  IoT Core service page, wait a few minutes, and run the wizard again.
- **It stopped after pairing the station again:** that changes its key. Run the
  wizard again and use **Reconfigure**.

## Without HACS

The [`standalone`](standalone) folder has a small Linux program that shows the
readings in a terminal, and can feed them to Home Assistant over MQTT instead.
Don't run both at once.

## What has been checked

On one real station, with the standalone program: indoor temperature and humidity, and outdoor temperature,
match its screen and app. Outdoor humidity and wind direction also read sensibly.

The Home Assistant integration has passed automated tests in Home Assistant, but
hasn't been tried on a real station yet.

**Not confirmed yet:** wind speed scale, rain, pressure, UV and the rest. Their
numbering comes from two sister models listed in
[tuya-local](https://github.com/make-all/tuya-local). If wind reads ten times too
high, choose "Divide by ten" in the integration's options.

Reports are welcome. The integration's **Download diagnostics** button gives the
raw data points without your key, device ID or address.

## Privacy

`devices.json`, `tinytuya.json`, `tuya-raw.json`, `snapshot.json`,
`station.json` and `mqtt_password` hold private keys, passwords or details of
your other devices. They are in `.gitignore`. Don't paste them into bug reports.

## Credits

Created by elleonblanco. Built with help from Claude, better known in this house as Moneypenny.

## License

MIT. Uses [TinyTuya](https://github.com/jasonacox/tinytuya) and
[Paho MQTT](https://github.com/eclipse-paho/paho.mqtt.python). Not affiliated
with Tuya or the manufacturer.
