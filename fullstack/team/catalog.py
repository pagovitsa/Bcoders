"""Read the office contract and appendix. Never import or execute a candidate."""
from hashlib import sha256
import json
from pathlib import Path

DRAFTS = {"studio-gm-decision", "studio-independent-eval", "studio-evidence-check"}
IDS = set(range(1, 52))


def appendix(plan):
    heading = "| ID | Ρόλος | Παραδοτέο | Έλεγχος από ID | Παράδειγμα αποδοχής |"
    rows = {}
    for line in plan.split(heading, 1)[-1].splitlines():
        if not line.startswith("| "):
            continue
        fields = [part.strip() for part in line.strip("|").split("|")]
        if not fields[0].isdigit():
            continue
        number, name, output, reviewer, example = fields
        if int(number) in rows or not all(fields):
            raise ValueError("invalid appendix entry")
        rows[int(number)] = (name, output, int(reviewer), example)
    if set(rows) != IDS:
        raise ValueError("incomplete appendix")
    return rows


def catalog(root: Path):
    def read(path):
        source = root / path
        if not source.resolve(strict=True).is_relative_to(root.resolve(strict=True)):
            raise ValueError("outside catalog")
        return source.read_text(encoding="utf-8")

    cards = json.loads(read("office/registry.json"))
    roles = json.loads(read("experiments/parallel/r09/roles.json"))
    examples = appendix(read("Bcoders-Integrated-Plan.md"))
    if len(cards) != 51 or len({c["office"] for c in cards}) != 11:
        raise ValueError("office registry size")
    result = {}
    for n, (card, role) in enumerate(zip(cards, roles, strict=True), 1):
        if type(card["id"]) is not int or card["id"] != n or any(card[k] != v for k, v in role.items()):
            raise ValueError(f"role drift {n}")
        if any(type(card[k]) is not int or card[k] not in IDS for k in ("lead", "reviewer")):
            raise ValueError(f"invalid assignment {n}")
        if card["reviewer"] == n or cards[card["lead"]-1]["office"] != card["office"]:
            raise ValueError(f"independence or office mismatch {n}")
        fallback = card["fallback"]
        if fallback is not None and (type(fallback) is not int or fallback not in IDS):
            raise ValueError(f"invalid fallback {n}")
        if not all(card[k] for k in ("activation","input","output","accept","boundary","method","proof","tools")):
            raise ValueError(f"incomplete contract {n}")
        name, output, reviewer, example = examples[n]
        if (name, reviewer) != (card["role"], card["reviewer"]):
            raise ValueError(f"appendix mismatch {n}")
        candidate = card["candidate"].removeprefix("★ ")
        draft = None
        if candidate in DRAFTS:
            path = f"skills/{candidate}/SKILL.md"
            draft = dict(path=path, sha256=sha256(read(path).encode()).hexdigest())
        # D035–D039 do not approve the candidate files for rollout.
        record = dict(card, deliverable=output, example=example, draft=draft,
                      approvedSkill=None, loadedSkill=None, certification=None,
                      suspension="pending independent evidence on two unseen projects")
        record["version"] = sha256(json.dumps(record, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        result[n] = record
    return result
