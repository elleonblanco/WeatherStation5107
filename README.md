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
single temperature stuck at -20 °C (-4 °F) and nothing else
([issue 158185](https://github.com/home-assistant/core/issues/158185)). One owner
[reports](https://github.com/orgs/home-assistant/discussions/2446) getting its
readings through Tuya's cloud with Xtend Tuya. This project doesn't use the cloud
once it's set up.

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

**1. Install it.** Click the button, open the link in your Home Assistant, choose
**Download**, then restart Home Assistant.

[![Open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=elleonblanco&repository=WeatherStation5107&category=integration)

**2. Add your station.** After the restart, click this one. Enter the station's
[IP address, device ID and local key](#getting-the-ip-address-device-id-and-local-key).
It works out the protocol by itself.

[![Add the integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=weather_station_5107)

<details>
<summary>The buttons don't work?</summary>

The first time, the button page asks for your Home Assistant's address. You can
also do it by hand:

1. In HACS, open the three-dot menu and choose **Custom repositories**. Add
   `https://github.com/elleonblanco/WeatherStation5107` with the type **Integration**.
2. Find **5107 Weather Station** in HACS, download it, and restart Home Assistant.
3. Go to **Settings > Devices & services > Add integration** and search for
   **5107 Weather Station**.

</details>

Give the station a fixed IP address in your router, so it doesn't move. If it
does, use **Reconfigure** on the integration.

## The card

<p align="center"><img src="docs/card.png" alt="The card on a summer day, in the rain with a duck under an umbrella, and at night with fireflies." width="100%"></p>

The integration comes with a dashboard card, so there's nothing else to install.
Edit a dashboard, choose **Add card**, and pick **5107 Weather Station**. If it
isn't in the list after installing or updating, refresh the browser.

The scene follows the station: day and night, the moon's phase, wind and rain.
The windsock blows the way the wind is going and fills as it picks up.
Snow is worked out from the station's rain and temperature. Tap a reading to see its history. The pictures above
use sample readings.

**Clouds.** The station can't see clouds, so the sky follows your Home Assistant
weather service: clear, a few clouds, or overcast. It uses the one called
`weather.forecast_home` or `weather.home`, or your only one. If you have several,
edit the card and choose one. If the station feels rain, the card shows rain
whatever the service says. Without a service, the sky only turns gray in the rain.

**Forecast.** The wide tile at the bottom shows the next five days from the same
weather service: the sky, the high and low, and the UV index if the service gives
one. It's a forecast, not a reading from the station.

The **Barometer** tile shows whether the pressure is rising, falling or steady. It
compares the pressure now with three hours ago, and counts less than 1 hPa (0.03
inHg) as steady. It appears once Home Assistant has an hour of pressure history.

## Getting the IP address, device ID and local key

### IP address

**Look on your router's 2.4 GHz (2G) network. You may not find the station in the
regular device list.** It only uses 2.4 GHz Wi-Fi, and many routers put that, or
a guest or IoT network, on a separate range of addresses. A normal network scan
won't see it there.

1. In the Tuya app, open the station, tap the pencil or three dots, and choose
   **Device Information**. Note the **MAC address**.
2. Open your router's web page and look through the 2.4 GHz, guest and IoT client
   lists for that MAC address. On an Asus router, open the client list, choose
   **View List**, and search the page for the last few characters.
3. The address next to it is the one you want. It may start differently from your
   computer's, such as 192.168.**101**.x instead of 192.168.**50**.x. That's fine.
4. Test it from a computer on your main network: `ping` the address. If it
   answers, you're set.
5. Reserve that address for the station in the router, so it doesn't change.

### Device ID

In the Tuya app, on the same **Device Information** page. It may be called
**Virtual ID**.

### Local key

This is the station's private key. The app doesn't show it, so you get it from
Tuya's developer site. It's free.

1. Sign in at https://platform.tuya.com, choose **Cloud**, and create a project.
   Note its **data center**.
2. In the project, choose **Devices > Link App Account** and scan the QR code with
   the phone app the station is paired to.
3. On any computer with Python, run:

   ```
   python -m pip install tinytuya
   python -m tinytuya wizard
   ```

4. Give it the project's **Access ID** and **Access Secret** (on the project's
   overview page), any device ID from the project's **Devices** tab, and the
   region that matches the data center. Western America is `us`, Eastern America
   is `us-e`.
5. The wizard writes a file called `devices.json`. Find the station in it. Its
   `key` is the local key.

Keep the key to yourself, and never post it in a bug report.

## Why doesn't it work?

| What you see | What to do |
| --- | --- |
| Can't find the station's IP address | Look on the 2.4 GHz, guest or IoT network, not the regular list. See [IP address](#ip-address). |
| "The station didn't answer at that address" | Check the address, and `ping` it. If it doesn't answer, Home Assistant can't reach that network. If it does, close anything else reading the station locally, such as LocalTuya, Tuya Local or the standalone program. It allows very few connections at once. |
| "The station answered, but couldn't be read" | The device ID or local key is wrong. Copy both again, with no spaces. |
| It worked, then stopped after pairing the station again | Pairing changes the key. Run the wizard again, then use **Reconfigure** on the integration. |
| It worked, then stopped after a router restart | The address probably changed. Look it up again, use **Reconfigure**, and reserve it in the router. |
| A temperature stuck at -4 °F or -20 °C | That's the same station showing up through the official Tuya integration, not this one. See [Turning off the stuck reading](#turning-off-the-stuck-reading). |
| A sensor is missing | Each one appears when the station first sends it, so give it a few minutes. Not every version of the station has them all. |
| Wind is ten times too high | Open the integration's options and choose **Divide by ten**. |
| Tuya: "Data center is suspended" | The wizard's region doesn't match the project's data center. |
| Tuya: "IoT Core Service subscription has expired" | Extend the free trial from the IoT Core service page, wait a few minutes, and run the wizard again. |

### Turning off the stuck reading

If you also use the official Tuya integration, you can hide its stuck temperature.
This doesn't affect the readings from this project.

1. Go to **Settings > Devices & services** and open the **Entities** tab.
2. Search for the temperature that's stuck at -4 °F or -20 °C. It may be named
   after your home in the Tuya app or your station, not "5107".
3. Check that its integration is **Tuya**, not **5107 Weather Station**.
4. Tap it, then tap the gear icon.
5. Switch off **Enabled** and tap **Update**.

Still stuck? [Open an issue](https://github.com/elleonblanco/WeatherStation5107/issues/new/choose)
and attach the integration's **Download diagnostics** file.

## Without HACS

The [`standalone`](standalone) folder has a small Linux program that shows the
readings in a terminal, and can feed them to Home Assistant over MQTT instead.
Don't run both at once.

## What has been checked

The integration and card run on a real 5107 in Home Assistant. Indoor and outdoor
temperature, humidity and light winds agree with the station's own screen.

**Station firmware:** working on main module 3.0.22 and MCU module 1.0.0, checked
January 1, 2027. To see yours, open the station in the Tuya app, tap the pencil,
and choose **Device Update**.

**No UV or light readings:** the station this was checked on doesn't send them, so
some versions probably don't have that sensor. The card then leaves out the UV tile.
The UV in the Tuya app's daily list is an internet forecast.

**Not confirmed yet:** rain, pressure and UV, and wind on a properly windy day.
Their numbering comes from two sister models listed in
[tuya-local](https://github.com/make-all/tuya-local). If wind reads ten times too
high, choose "Divide by ten" in the integration's options.

Reports are welcome. The integration's **Download diagnostics** button gives the
raw data points without your key, device ID or address.

## Privacy

`devices.json`, `tinytuya.json`, `tuya-raw.json`, `snapshot.json`,
`station.json` and `mqtt_password` hold private keys, passwords or details of
your other devices. They are in `.gitignore`. Don't paste them into bug reports.

## Change notes

What's new in each version is in the [change notes](CHANGELOG.md).

## Credits

Created by elleonblanco. Built with help from Claude, better known in this house as Moneypenny.

## License

MIT. Uses [TinyTuya](https://github.com/jasonacox/tinytuya) and
[Paho MQTT](https://github.com/eclipse-paho/paho.mqtt.python). Not affiliated
with Tuya or the manufacturer.
