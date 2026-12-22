import sys
from pathlib import Path
from unittest.mock import patch
import json
sys.path.insert(0, str(Path(__file__).resolve().parent))
from catalog import catalog


def check(root):
    cards = catalog(root)
    assert len(cards) == 51 and len({c["office"] for c in cards.values()}) == 11
    assert {n for n, c in cards.items() if c["draft"]} == {1, 4, 5, 11, 13, 50}
    assert cards == catalog(root)
    for n, card in cards.items():
        assert card["reviewer"] in cards and card["reviewer"] != n
        assert card["approvedSkill"] is card["loadedSkill"] is card["certification"] is None
        assert card["boundary"] and card["example"] and len(card["version"]) == 64
    read = Path.read_text
    def changed(path, **kwargs):
        data = read(path, **kwargs)
        if path.name == "registry.json":
            rows = json.loads(data)
            rows[0]["reviewer"] = 1
            return json.dumps(rows)
        return data
    with patch.object(Path, "read_text", changed):
        try:
            catalog(root)
        except ValueError as exc:
            assert "role drift" in str(exc)
        else:
            raise AssertionError("self-review accepted")
    print("PASS 51 versioned roles, 11 offices, six draft mappings, no promoted skills")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("assertions required")
    check(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2])
