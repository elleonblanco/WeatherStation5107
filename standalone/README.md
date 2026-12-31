# Standalone reader (Ubuntu or Debian)

For people who don't use HACS. Open a terminal in this folder.

    bash install.sh        once
    ./station wizard       get the station's key from Tuya
    ./station setup        pick the station (add --ip ADDRESS if it isn't found)

Then:

    ./station show         one reading (takes about 15 seconds)
    ./station watch        live
    ./station cloud        through Tuya's cloud (often bare for this model)
    ./station demo         sample data, no station needed

Add `--metric` for °C, km/h, mm and hPa.

To feed Home Assistant over MQTT, in the background and after every reboot:

    bash autostart.sh

    journalctl -u weather-station -f              see what it's doing
    sudo systemctl disable --now weather-station  stop it for good

The station allows very few connections at once, so stop the background service
before using `show` or `watch`, or before setting up the HACS integration.
