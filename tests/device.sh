#!/bin/bash
set -eu
adb install Rakit-Studio.apk
adb shell am start -n id.rakit.studio/id.rakit.Main
sleep 6
adb shell uiautomator dump /sdcard/screen.xml
adb shell cat /sdcard/screen.xml | head -c 1000
python tests/cdp.py || { adb logcat -d -t 500 | grep -E "AndroidRuntime|FATAL|apksig|chromium" | tail -35; exit 1; }
adb install output.apk
adb shell am start -n id.rakit.p1234567890abcdef12345678/id.rakit.Player
sleep 4
adb shell pidof id.rakit.p1234567890abcdef12345678
adb shell pidof id.rakit.studio
