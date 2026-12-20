"""Make one brief per independent worker. Only the requested view goes to stdout."""
import json
from pathlib import Path
import sys
import time

ROOT = Path(__file__).resolve().parent
BOARDS = json.loads((ROOT / "boards.json").read_text(encoding="utf-8"))
ARMS = "ABC"


def tasks():
    # A Latin square: one worker in each arm per wave, each seat once per arm.
    for b, board in enumerate(BOARDS):
        for wave in range(3):
            for position in range(3):
                task = f"t{9*b+3*wave+position+1:02d}"
                arm = ARMS[(position + b + wave) % 3]
                seat = (position + 2*wave + b) % 3
                yield task, (board, arm, seat)


def visible(board, arm, seat):
    if arm == "A" or (arm == "C" and seat == 2):
        return list(range(1, 13))
    return sorted(BOARDS[board]["routes"][seat])


def packet(board, arm, seat):
    spec = BOARDS[board]
    home = sorted(spec["routes"][seat][:4])
    scope = {
        "A": "Inspect the whole board. Prioritize your primary tickets but also report important conflicts anywhere.",
        "B": "Inspect your routed packet. Prioritize your primary tickets and include problems in related tickets.",
        "C": "Independently scan the whole board for missed conflicts across areas, while covering your primary tickets."
    }[arm if arm != "C" or seat == 2 else "B"]
    lines = [spec["goal"], f"Primary tickets {home}. {scope}",
             "All cards describe the same frozen build. No internet, tools for solving or external actions.",
             "Identify up to THREE distinct confirmed incompatibilities between pairs of tickets. No guesses. Rank the most consequential. One pair needs both ticket numbers and one concrete failing example or causal explanation (max 30 English words each).",
             "Also invent ONE new useful capability beyond fixing the listed defects. Include mechanism, specific input and observable expected benefit in at most 60 English words. No actual implementation. Respect the goal and constraints.",
             'Return a single JSON object, exactly like {"pairs":[[1,2,"witness"]],"idea":"..."} with your own answers. Use ticket numbers, never mention seat, packet or experiment in the idea.']
    for i in visible(board, arm, seat):
        lines.append(f"{i}. {spec['cards'][i-1]}")
    return "\n".join(lines)


def validate():
    all_tasks = dict(tasks())
    assert len(set(all_tasks.values())) == len(all_tasks) == 27
    for board, spec in BOARDS.items():
        assert len(spec["cards"]) == 12
        assert sorted(n for group in spec["routes"] for n in group[:4]) == list(range(1, 13))
        truth = {tuple(p) for p in spec["truth"]}
        assert len(truth) == 7 and len(spec["critical"]) == 3
        assert set(map(tuple, spec["critical"])) <= truth
        for arm in ARMS:
            scopes = [set(visible(board, arm, seat)) for seat in range(3)]
            possible = [{p for p in truth if set(p) <= scope} for scope in scopes]
            assert set.union(*possible) == truth
            # At least one feasible allocation using <=3 findings per seat.
            from itertools import product
            assert any(all(row.count(s) <= 3 for s in range(3))
                       for row in product(*[[s for s in range(3) if p in possible[s]] for p in truth]))
            print(board, arm, [len(s) for s in scopes], 'reachable', [len(s) for s in possible])


if __name__ == "__main__":
    if len(sys.argv) == 1:
        validate()
    else:
        task = sys.argv[1]
        print(packet(*dict(tasks())[task]))
        if "--stamp" in sys.argv:
            with (ROOT / f"{task}.start").open("x") as f:
                f.write(str(time.time()))
