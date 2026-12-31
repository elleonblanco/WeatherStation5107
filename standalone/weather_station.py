#!/usr/bin/env python3
"""Read every sensor on a 5107 Wi-Fi (Tuya) weather station.

  ./station setup    pick the station and save its details
                     (add --ip ADDRESS if it can't be found by itself)
  ./station show     one reading, over your own network
  ./station watch    live display
  ./station cloud    one reading, through Tuya's cloud
  ./station mqtt     feed every sensor to Home Assistant
  ./station demo     sample data, no station needed

It only reads. It never changes a setting on the station.
"""
import argparse, json, re, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONFIG = HERE / "station.json"

# DP: (key, name, divide by, unit, Home Assistant device class)
# Mapped from two sister Tuya stations. See "What has been checked" in README.md.
SENSORS = {
    101: ("indoor_temperature", "Indoor temperature", 10, "°C", "temperature"),
    102: ("indoor_humidity", "Indoor humidity", 10, "%", "humidity"),
    103: ("outdoor_temperature", "Outdoor temperature", 10, "°C", "temperature"),
    104: ("outdoor_humidity", "Outdoor humidity", 10, "%", "humidity"),
    109: ("pressure", "Pressure", 10, "hPa", "atmospheric_pressure"),
    110: ("wind_speed", "Wind speed", 1, "km/h", "wind_speed"),
    111: ("wind_gust", "Wind gust", 1, "km/h", "wind_speed"),
    112: ("wind_direction", "Wind direction", None, None, None),
    113: ("rain_1h", "Rain, last hour", 100, "mm", "precipitation"),
    114: ("rain_24h", "Rain, today", 100, "mm", "precipitation"),
    115: ("uv_index", "UV index", 10, None, None),
    116: ("light", "Light", 10, "lx", "illuminance"),
    117: ("dew_point", "Dew point", 10, "°C", "temperature"),
    123: ("feels_like", "Feels like", 10, "°C", "temperature"),
    124: ("heat_index", "Heat index", 10, "°C", "temperature"),
    125: ("wind_chill", "Wind chill", 10, "°C", "temperature"),
    126: ("comfort", "Comfort", None, None, None),
    134: ("rain", "Rain", 100, "mm", "precipitation"),
    140: ("indoor_battery", "Display battery", None, None, None),
    141: ("outdoor_battery", "Outdoor battery", None, None, None),
}


def decode(dps, wind_divisor=1):
    """Turn raw data points into rows. Unrecognised ones are kept, raw."""
    rows = []
    for dp, raw in sorted((int(k), v) for k, v in dps.items()):
        if dp == 1 and raw == -200:
            continue  # the fixed -20.0 °C placeholder, not a reading
        if dp in SENSORS:
            key, name, div, unit, cls = SENSORS[dp]
            if dp in (110, 111):
                div = wind_divisor
            numeric = isinstance(raw, (int, float)) and not isinstance(raw, bool)
            value = round(raw / div, 2) if div and numeric else raw
            rows.append(dict(dp=dp, key=key, name=name, value=value,
                             unit=unit, cls=cls, raw=raw, known=True))
        else:
            rows.append(dict(dp=dp, key=f"dp_{dp}", name=f"Unidentified {dp}",
                             value=raw, unit=None, cls=None, raw=raw, known=False))
    return rows


def display(value, unit, metric):
    if not metric and isinstance(value, (int, float)) and not isinstance(value, bool):
        if unit == "°C": return f"{value * 9 / 5 + 32:.1f} °F"
        if unit == "km/h": return f"{value / 1.609344:.1f} mph"
        if unit == "mm": return f"{value / 25.4:.2f} in"
        if unit == "hPa": return f"{value / 33.8639:.2f} inHg"
    return f"{value} {unit or ''}".strip()


def show(rows, metric):
    print(time.strftime("\n%a %b %d, %H:%M:%S"))
    print(f"{'Sensor':<24}{'Reading':<20}{'Raw':<14}DP\n" + "-" * 62)
    for r in sorted(rows, key=lambda r: not r["known"]):
        print(f"{r['name']:<24}{display(r['value'], r['unit'], metric):<20}"
              f"{str(r['raw'])[:12]:<14}{r['dp']}")


def tuya():
    try:
        import tinytuya
        return tinytuya
    except ImportError:
        sys.exit("Missing a library. Run:  bash install.sh")


def load():
    if not CONFIG.exists():
        sys.exit("Not set up yet. Run:  ./station setup")
    return json.loads(CONFIG.read_text(encoding="utf-8"))


def find_version(t, dev_id, key, ip):
    """Ask in each Tuya protocol version until the station answers properly."""
    for version in (3.5, 3.4, 3.3, 3.1):
        print(f"  trying protocol {version}...")
        d = t.Device(dev_id, ip, key, version=version,
                     connection_timeout=5, connection_retry_limit=1)
        try:
            result = d.status()
        finally:
            d.close()
        if isinstance(result, dict) and result.get("dps"):
            return version
    return None


def setup(ip=None):
    t = tuya()
    path = HERE / "devices.json"
    if not path.exists():
        sys.exit("First run  ./station wizard  in this folder (see README.md).")
    devices = json.loads(path.read_text(encoding="utf-8"))
    if not devices:
        sys.exit("devices.json is empty. Check that your app account is linked, then rerun the wizard.")
    for i, d in enumerate(devices, 1):
        print(f"{i:>3}. {d.get('name')}  [{d.get('product_name', '')}]")
    try:
        number = int(input("Which number is the weather station? "))
        if number < 1:
            raise IndexError
        dev = devices[number - 1]
    except (ValueError, IndexError):
        sys.exit("That number isn't on the list.")
    found = {}
    if not ip:
        print("Looking for it on your network (up to about 20 seconds)...")
        found = t.find_device(dev["id"]) or {}
        ip = found.get("ip")
    if not ip:
        print("Not found. It may be on a separate 2.4 GHz, guest or IoT network.\n"
              "Your router's client list shows its IP address"
              + (f" (MAC address {dev['mac']})." if dev.get("mac") else "."))
        ip = input("IP address (or just Enter to skip): ").strip() or None
    version = None
    if ip:
        print(f"Checking {ip}...")
        version = find_version(t, dev["id"], dev.get("key", ""), ip)
    cfg = dict(id=dev["id"], key=dev.get("key", ""), name=dev.get("name"), ip=ip,
               version=version or float(found.get("version") or 3.5),
               product_id=dev.get("product_id") or found.get("product_id"),
               wind_divisor=1)
    CONFIG.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    if version:
        print(f"It answered (protocol {version}). Saved. Now run:  ./station show")
    elif ip:
        print("Saved, but it didn't answer properly. See Troubleshooting in README.md.")
    else:
        print("Saved without an address. Run setup again when you have it.")


def connect(cfg):
    if not cfg.get("ip"):
        sys.exit("No IP address saved. Run setup again, or use 'cloud'.")
    d = tuya().Device(cfg["id"], cfg["ip"], cfg["key"], version=cfg["version"], persist=True)
    d.set_socketTimeout(5)
    return d


def readings(cfg, interval):
    """Yield all known data points after each poll or push."""
    dev, dps = connect(cfg), {}
    while True:
        result = dev.status() or {}
        dps.update(result.get("dps") or {})
        end = time.time() + interval
        yield dict(dps), result.get("Error")
        while time.time() < end:  # the station pushes changes between polls
            push = dev.receive()
            if push and push.get("dps"):
                dps.update(push["dps"])
                yield dict(dps), None
            elif push and push.get("Error"):
                time.sleep(max(0, min(10, end - time.time())))
            else:
                dev.heartbeat()


def local(cfg, args, once):
    start = time.time()
    for dps, err in readings(cfg, 5 if once else args.interval):
        if err:
            print(f"The station didn't answer: {err}", file=sys.stderr)
            if once and not dps:
                sys.exit("Try 'cloud', and see Troubleshooting in README.md.")
        # stations often send values in batches, so 'show' listens for a while
        if once and time.time() - start < 15:
            continue
        if dps:
            show(decode(dps, cfg.get("wind_divisor", 1)), args.metric)
        elif once:
            print("Connected, but it sent no readings. Try 'cloud'.")
        if once:
            return


def cloud(cfg, args):
    path = HERE / "tinytuya.json"
    if not path.exists():
        sys.exit("tinytuya.json is missing. Run  ./station wizard  in this folder.")
    c = tuya().Cloud(configFile=str(path))
    res = c.getproperties(cfg["id"]) or {}
    props = (res.get("result") or {}).get("properties")
    if not props:
        sys.exit(f"Tuya's cloud returned no readings: {res.get('msg') or res}")
    show(decode({p["dp_id"]: p["value"] for p in props},
                cfg.get("wind_divisor", 1)), args.metric)
    print("\nTuya's own names:", ", ".join(f"{p['dp_id']}={p['code']}" for p in props))


def discovery(cfg, row):
    """Home Assistant MQTT discovery message for one sensor."""
    uid = "ws5107_" + re.sub(r"\W", "", cfg["id"])[-8:]
    msg = {"name": row["name"], "unique_id": f"{uid}_{row['key']}",
           "state_topic": f"{uid}/state", "availability_topic": f"{uid}/online",
           "value_template": "{{ value_json.%s }}" % row["key"],
           "device": {"identifiers": [uid], "name": "Weather Station",
                      "model": "5107 Wi-Fi"}}
    if row["unit"]: msg["unit_of_measurement"] = row["unit"]
    if row["cls"]: msg["device_class"] = row["cls"]
    if SENSORS[row["dp"]][2] and row["cls"] != "precipitation":
        msg["state_class"] = "measurement"
    return uid, f"homeassistant/sensor/{uid}/{row['key']}/config", msg


def mqtt(cfg, args):
    if not args.host:
        sys.exit("Add your broker's address, e.g.  mqtt --host 192.168.1.10 --user NAME")
    try:
        import paho.mqtt.client as paho
    except ImportError:
        sys.exit("Missing a library. Run:  bash install.sh")
    client = paho.Client(paho.CallbackAPIVersion.VERSION2)
    if args.user:
        import getpass
        saved = HERE / "mqtt_password"
        client.username_pw_set(args.user, saved.read_text(encoding="utf-8").strip()
                               if saved.exists() else getpass.getpass("MQTT password: "))
    uid = discovery(cfg, dict(dp=101, key="x", name="x", unit=None, cls=None))[0]
    refused = []

    def on_connect(c, _u, _f, reason, _p):
        if reason.is_failure:
            refused.append(str(reason))
        else:
            announced.clear()  # re-announce after any broker restart

    announced = set()
    client.on_connect = on_connect
    client.will_set(f"{uid}/online", "offline", retain=True)
    client.connect(args.host, args.port)
    client.loop_start()
    print("Sending to Home Assistant. Ctrl+C stops it.")
    failures = 0
    try:
        for dps, err in readings(cfg, args.interval):
            if refused:
                sys.exit(f"The MQTT broker refused the connection: {refused[0]}")
            failures = failures + 1 if err else 0
            if err:
                print(f"The station didn't answer: {err}", file=sys.stderr)
                if failures >= 3:  # don't leave stale weather looking live
                    client.publish(f"{uid}/online", "offline", retain=True)
                continue
            rows = [r for r in decode(dps, cfg.get("wind_divisor", 1)) if r["known"]]
            for r in rows:
                if r["key"] not in announced:
                    _, topic, msg = discovery(cfg, r)
                    client.publish(topic, json.dumps(msg), retain=True)
                    announced.add(r["key"])
            if rows:
                client.publish(f"{uid}/state",
                               json.dumps({r["key"]: r["value"] for r in rows}), retain=True)
                client.publish(f"{uid}/online", "online", retain=True)
    finally:
        if client.is_connected():
            client.publish(f"{uid}/online", "offline", retain=True).wait_for_publish(3)
        client.loop_stop()


DEMO = {"1": -200, "101": 184, "102": 410, "103": 10, "104": 590, "109": 9960,
        "110": 7, "111": 11, "112": "NW", "113": 0, "114": 254, "115": 0,
        "117": -61, "126": "dry", "130": "AP8B/w=="}


def main():
    p = argparse.ArgumentParser(description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("command", choices=["setup", "show", "watch", "cloud", "mqtt", "demo"])
    p.add_argument("--metric", action="store_true", help="show °C, km/h, mm, hPa")
    p.add_argument("--interval", type=int, default=30, help="seconds between polls")
    p.add_argument("--ip", help="the station's IP address (setup only)")
    p.add_argument("--host", help="MQTT broker address")
    p.add_argument("--port", type=int, default=1883)
    p.add_argument("--user", help="MQTT user name")
    a = p.parse_args()
    if a.command == "demo":
        print("SAMPLE DATA, not your station")
        return show(decode(DEMO), a.metric)
    if a.command == "setup":
        return setup(a.ip)
    cfg = load()
    if a.command == "cloud": cloud(cfg, a)
    elif a.command == "mqtt": mqtt(cfg, a)
    else: local(cfg, a, once=a.command == "show")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        main()
    except KeyboardInterrupt:
        print("\nStopped.")
