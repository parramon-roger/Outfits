#!/usr/bin/env bash
# Raspberry Pi touchscreen: serve the app locally and open it fullscreen.
cd "$(dirname "$0")/../web" && python3 -m http.server 8080 &
sleep 2
exec chromium-browser --kiosk --noerrdialogs --disable-infobars http://localhost:8080
