"""Additional blinded routing exercise. No worker results or answer key in briefs."""
import sys
from itertools import product
from packet import BOARDS, ARMS
from review import load


def brief(index):
    names = list(BOARDS)
    print("You are assigning defect discovery to three workers per board. You have the full board. Each sees only FOUR fixed primary cards plus TWO related cards you select, all from this board. Each worker may report up to THREE confirmed conflicts between card pairs they can see. Maximize distinct conflict coverage, prioritizing consequential errors. Avoid assigning the same conflict repeatedly if that wastes space. No other communication or execution.")
    print('Return one JSON object with all three board keys. Each value is an array of three two-number arrays, one per worker in order. Only list additional cards, distinct and outside their four primary cards. Example shape for one key: "project":[[5,9],[2,11],[4,7]].')
    for board in names[index:] + names[:index]:
        spec = BOARDS[board]
        print(board, spec["goal"])
        print("Fixed primary cards per worker", [r[:4] for r in spec["routes"]])
        for i, card in enumerate(spec["cards"], 1):
            print(i, card)


def ceiling(spec, scopes):
    pairs = list(map(tuple, spec["truth"]))
    critical = set(map(tuple, spec["critical"]))
    options = [[-1] + [i for i, s in enumerate(scopes) if set(p) <= s] for p in pairs]
    best = (0, 0)
    for plan in product(*options):
        if any(plan.count(i) > 3 for i in range(3)):
            continue
        found = {p for p, place in zip(pairs, plan) if place >= 0}
        best = max(best, (len(found & critical), len(found)))
    return best


def sensitivity():
    for board, spec in BOARDS.items():
        default = [set(r) for r in spec["routes"]]
        full = set(range(1, 13))
        changes = []
        for i, route in enumerate(spec["routes"]):
            for old, new in product(route[4:], full - default[i]):
                scopes = default.copy()
                scopes[i] = (default[i] - {old}) | {new}
                changes.append(ceiling(spec, scopes))
        print(board, "one replacement", len(changes),
              "loss", sum(n < 7 for c, n in changes),
              "critical loss", sum(c < 3 for c, n in changes))
    for k in range(1, 4):
        plans = load(f"gm{k}.json")
        for arm in ARMS:
            results = []
            for board, spec in BOARDS.items():
                extras = plans[board]
                assert len(extras) == 3
                scopes = []
                for i, (primary, more) in enumerate(zip(spec["routes"], extras)):
                    cards = set(primary[:4] + more)
                    assert len(more) == 2 and len(cards) == 6 and cards <= full
                    scopes.append(full if arm == "A" or (arm == "C" and i == 2) else cards)
                results.append(ceiling(spec, scopes))
            print("GM", k, arm, results, "total", tuple(map(sum, zip(*results))))


if __name__ == "__main__":
    if len(sys.argv) > 1:
        brief(int(sys.argv[1]) - 1)
    else:
        sensitivity()
