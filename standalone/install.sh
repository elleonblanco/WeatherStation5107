#!/usr/bin/env bash
# Installs Python and the libraries, kept private to this folder.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
[ "$(id -u)" -ne 0 ] || { echo "Run this without sudo. It asks for your password when needed."; exit 1; }
sudo apt-get update
sudo apt-get install -y python3 python3-venv
python3 -m venv .venv
.venv/bin/python -m pip install --quiet -r requirements.txt
chmod +x station autostart.sh
./station demo
echo
echo "Installed. Next:  ./station wizard"
