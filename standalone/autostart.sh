#!/usr/bin/env bash
# Keeps Home Assistant fed: starts at boot, restarts if it fails.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
[ "$(id -u)" -ne 0 ] || { echo "Run this without sudo. It asks for your password when needed."; exit 1; }
[ -f station.json ] || { echo "Run  ./station setup  first."; exit 1; }
read -rp "MQTT broker address (usually Home Assistant's IP): " host
read -rp "MQTT user name: " user
read -rsp "MQTT password: " pass; echo
[[ "$host" =~ ^[A-Za-z0-9._:-]+$ && "$user" =~ ^[A-Za-z0-9._@-]+$ ]] || { echo "The address or user name has characters this script can't handle."; exit 1; }
(umask 077; printf '%s' "$pass" > mqtt_password)
sudo tee /etc/systemd/system/weather-station.service >/dev/null <<UNIT
[Unit]
Description=5107 weather station to Home Assistant
Wants=network-online.target
After=network-online.target
StartLimitIntervalSec=0

[Service]
User=$(id -un)
Environment=PYTHONUNBUFFERED=1
ExecStart="$PWD/station" mqtt --host $host --user $user
KillSignal=SIGINT
Restart=always
RestartSec=20

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable weather-station
sudo systemctl restart weather-station
sleep 8
systemctl --no-pager status weather-station || true
