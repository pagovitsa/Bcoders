# Sourced only in the disposable PID, mount and network namespaces of lab.sh.
[[ $BASHPID == 1 && $suite == eight && $database == product ]]
args=("$phase")
garden_state() {
  sql -d product -c 'SELECT id,name,bed,watered FROM "Plant" ORDER BY id'
}
initial=$'a|Βασιλικός|Α1|f\nb|Δυόσμος|Β2|t\nc|Ρίγανη|Γ3|f'
saved=$'a|Βασιλικός|Α1|t\nb|Δυόσμος|Β2|t\nc|Ρίγανη|Γ3|f'
if [[ $phase == first ]]; then
  [[ $(garden_state) == "$initial" ]]
  # UPDATE RETURNING still reports success while an AFTER trigger loses the write.
  sql -d product <<'SQL'
CREATE FUNCTION lose_watering() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "Plant" SET watered = false WHERE id = NEW.id;
  RETURN NULL;
END;
$$;
CREATE TRIGGER garden_loss AFTER UPDATE ON "Plant"
FOR EACH ROW WHEN (NEW.id = 'a' AND NEW.watered) EXECUTE FUNCTION lose_watering();
SQL
  log=/tmp/manager/loss.log
  if qa >"$log" 2>&1; then echo 'SURVIVED garden_loss'; exit 1; fi
  tail -8 "$log"
  grep -Fxq 'AssertionError: GARDEN_RELOAD_A_LOST' "$log"
  [[ $(garden_state) == "$initial" ]]
  sql -d product -c 'DROP TRIGGER garden_loss ON "Plant"; DROP FUNCTION lose_watering()'
  echo 'PASS garden rejected lost update'
else
  [[ $phase == second && $(garden_state) == "$saved" ]]
fi
qa
[[ $(garden_state) == "$saved" ]]
echo "PASS garden SQL $phase"
