#!/bin/bash
set -euo pipefail
if [[ $1 != internal ]];then
 exec sudo -n systemd-run --quiet --pipe --collect --wait -p DynamicUser=yes -p PrivateNetwork=yes -p PrivateTmp=yes -p ProtectSystem=strict -p ProtectHome=yes -p TemporaryFileSystem="/run /var/lib /opt" -p "BindReadOnlyPaths=$PWD:/clients $(realpath ../responses/v2print/receipt.py):/receipt.py $(realpath "$1/../cache/print"):/deps/print $(realpath "$1"):/java /opt/bcoders/node" -p RuntimeMaxSec=60 bash /clients/check.sh internal
fi
cd /clients/windows
for f in *.cjs;do /opt/bcoders/node/bin/node --check "$f";done
/opt/bcoders/node/bin/node --test policy.test.cjs
cd /clients/android
export PATH=/java/usr/lib/jvm/java-17-openjdk-amd64/bin:/usr/bin:/bin
mkdir /tmp/classes
javac -classpath /java/usr/share/java/com.android.android-23.jar -d /tmp/classes src/main/java/gr/bcoders/lab/*.java test/PolicyTest.java
java -cp /tmp/classes gr.bcoders.lab.PolicyTest
python3 -IB /clients/print_check.py
echo PASS
