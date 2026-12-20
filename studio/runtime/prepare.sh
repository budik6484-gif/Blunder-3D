#!/bin/bash
set -eu
cd "$(dirname "$0")"
src=$PWD
out="$PWD/../src/main/assets"
work=$(mktemp -d)
cd "$work"
mkdir -p res/drawable classes pack/dex pack/manifest
printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=' | base64 -d > res/drawable/icon.png
aapt2 compile --dir res -o compiled.zip
aapt2 link -I "$PLATFORM" --manifest "$src/AndroidManifest.xml" -o shell.apk compiled.zip
if [ -n "${ECJ:-}" ]; then
  java -jar "$ECJ" -source 1.8 -target 1.8 -classpath "$PLATFORM" -d classes "$src/Main.java"
else
  javac -source 8 -target 8 -cp "$PLATFORM" -d classes "$src/Main.java"
fi
d8 --min-api 30 --lib "$PLATFORM" --output . classes/id/rakit/runtime/*.class
aapt2 convert --output-format proto -o proto.zip shell.apk
unzip -qo proto.zip -d pack
mv pack/AndroidManifest.xml pack/manifest/
cp classes.dex pack/dex/
zip -q shell.apk classes.dex
(cd pack && zip -qr ../base.zip .)
java -jar "$BUNDLETOOL" build-bundle --modules=base.zip --output=shell.aab
cp shell.apk "$out/apk.bin"
cp shell.aab "$out/aab.bin"
