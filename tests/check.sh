set -euo pipefail
keytool -genkeypair -alias test -keystore test.p12 -storepass test1234 -keyalg RSA -dname CN=Test
jar=$(find ~/.gradle/caches/modules-2/files-2.1/com.android.tools.build/apksig -name 'apksig-8.7.3.jar' | head -1)
javac -cp "$jar" -d /tmp tests/Smoke.java studio/src/main/java/id/rakit/Pack.java
java -cp "/tmp:$jar" id.rakit.Smoke
bt=$ANDROID_HOME/build-tools/35.0.0
"$bt/apksigner" verify --verbose output.apk
"$bt/zipalign" -c 4 output.apk
"$bt/aapt" dump badging output.apk | grep '^package:'
jarsigner -verify output.aab
unzip -t output.aab
curl --retry 3 --retry-all-errors -fsSL https://github.com/google/bundletool/releases/download/1.18.1/bundletool-all-1.18.1.jar -o /tmp/bundletool.jar
java -jar /tmp/bundletool.jar validate --bundle output.aab
