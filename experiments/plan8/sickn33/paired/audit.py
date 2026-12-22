"""Count paired hits only after the browser round is complete."""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
result = json.loads((HERE / "results.json").read_text())
if sys.argv[1:]:
    assert json.loads(Path(sys.argv[1]).read_text()) == result
scores = result["scores"]
obs = result["observations"]
pairs = ("JC", "VL", "MS", "NF")
for sample in ("given", "hidden"):
    print(sample, len(obs[sample]), "unique flows including controls")
    assert not any({"clean","session"} & row.keys() for row in obs[sample].values())
    for arm in (0, 1):
        outcomes = [scores[pair[arm]][sample] for pair in pairs]
        print(arm, [len(row) for row in outcomes], sum(map(len, outcomes)),
              sum("twice" in row for row in outcomes))
    for base, hint in pairs:
        a, b = set(scores[base][sample]), set(scores[hint][sample])
        print(base, hint, "gained", sorted(b-a), "lost", sorted(a-b))
