# Source only in the isolated lab. The coordinator has a separate PostgreSQL cluster.
[[ $BASHPID == 1 && ! -e /run/bc-db && ! -e /opt/bcoders/current ]]
export HOME=/tmp LANG=C.UTF-8
install -d -o bc-pg -m755 /run/bc-db
install -d -o bc-core -m700 /var/lib/bc-core
mkdir /opt/bcoders/current
rt=/opt/bcoders/current/runtime
cp -R /source/runtime "$rt"
cp -R /source/experiments/offices/base "$rt/template"
cp /source/experiments/offices/lab/portable.mjs /source/experiments/parallel/r09/roles.json "$rt/"
bash /source/office/stage.sh "$rt" /opt/bcoders/office
cp /source/office/pro/isolated.mjs /opt/bcoders/office/pro/
cp /source/office/{full-lab,full-intake.test,patch-lab}.mjs /opt/bcoders/office/
unshare --uts bash /study/check-gateway.sh
pg initdb -D /tmp/pg/manager --locale=C.UTF-8 --auth-local=peer --auth-host=reject >/dev/null
pg pg_ctl -D /tmp/pg/manager -l /tmp/pg/mgr.log -w -o "-h '' -p 55427 -k /run/bc-db" start
sql -h /run/bc-db -p 55427 -d postgres -c 'CREATE ROLE "bc-core" LOGIN' -c 'CREATE DATABASE lab_hq0000000099 OWNER "bc-core"'
gm(){ (cd /opt/bcoders/office && runuser -u bc-core -- env PATH="$PATH" node full-lab.mjs "$1" "$suite" --lab=lab_hq0000000099); }
runuser -u bc-core -- env PATH="$PATH" node --test /opt/bcoders/office/full-intake.test.mjs
runuser -u bc-core -- python3 -IB /study/qa/restart.py
gm start
