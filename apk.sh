#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [ -d toolchain/jdk/Contents/Home ]; then
  export JAVA_HOME="$PWD/toolchain/jdk/Contents/Home"
fi
export PATH="$JAVA_HOME/bin:$PATH"
if [ -d toolchain/android-16 ]; then
  tools="$PWD/toolchain/android-16"
  platform="$PWD/toolchain/android-36/android.jar"
else
  tools="${ANDROID_HOME}/build-tools/36.0.0"
  platform="${ANDROID_HOME}/platforms/android-36/android.jar"
fi
node build.mjs
mkdir -p build/classes build/dex signing
"$tools/aapt2" compile --dir android/res -o build/resources.zip
"$tools/aapt2" link -o build/unsigned.apk -I "$platform" --manifest android/AndroidManifest.xml -A build/assets build/resources.zip
javac -encoding UTF-8 --release 8 -classpath "$platform" -d build/classes android/src/app/stash/links/*.java
jar cf build/compiled.jar -C build/classes .
"$tools/d8" --min-api 26 --lib "$platform" --output build/dex build/compiled.jar
(cd build/dex && zip -q -0 ../unsigned.apk classes.dex)
"$tools/zipalign" -f 4 build/unsigned.apk build/aligned.apk
umask 077
if [ ! -e signing/Stash.p12 ]; then
  openssl rand -hex 24 > signing/pass
  keytool -genkeypair -keystore signing/Stash.p12 -alias stash -storetype PKCS12 -storepass:file signing/pass -keyalg RSA -keysize 3072 -validity 11000 -dname 'CN=Stash Local App'
fi
"$tools/apksigner" sign --ks signing/Stash.p12 --ks-pass file:signing/pass --out build/Stash.apk build/aligned.apk
"$tools/apksigner" verify --verbose build/Stash.apk
"$tools/aapt" dump badging build/Stash.apk | head -15
