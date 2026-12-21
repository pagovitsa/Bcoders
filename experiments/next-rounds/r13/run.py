"""R13. Deterministic, in-memory simulation. Only output is JSON on stdout."""

import json
from collections import Counter


HORIZON = 12
DURATION = {"type": 3, "read": 1, "cache": 1, "search": 1}
MIXED = ("notify", "type", "type", "read", "cache", "search")
CASES = {
    "mixed": dict(topics=MIXED, arrival=1, failures=1),
    "permanent": dict(topics=("read",), failures=HORIZON),
    "transient": dict(topics=("read",), failures=1),
    "denied": dict(topics=("notify", "publish")),
    "empty": dict(topics=()),
    "zero": dict(topics=("search",), arrival=1, budget=0),
    "short": dict(topics=("type",), arrival=1, budget=1),
    "skip": dict(topics=("type", "cache"), budget=1),
    "last": dict(topics=(), arrival=HORIZON - 2),
}


def check_arrival(arrival):
    if arrival is not None and (type(arrival) is not int or not 0 <= arrival <= HORIZON - 2):
        raise ValueError("arrival outside project window")


def simulate(gm, topics, arrival=None, failures=0, budget=6, preempt=True):
    check_arrival(arrival)
    queue = [name for name in topics if name in DURATION]
    if gm:
        queue = list(dict.fromkeys(queue))
    project = 2
    spent = 0
    attempts = 0
    retry_at = 0
    active = None
    trace = []
    for tick in range(HORIZON):
        if arrival is not None and tick >= arrival and project:
            if not active or (gm and preempt):
                trace.append("P")
                project -= 1
                continue
        if not active:
            for name in queue:
                if spent + DURATION[name] > budget:
                    continue
                if name == "read" and tick < retry_at:
                    continue
                active = name
                left = DURATION[name]
                queue.remove(name)
                break
        if not active:
            trace.append("-")
            continue
        spent += 1
        left -= 1
        if left:
            trace.append(active + "…")
            continue
        if active == "read":
            attempts += 1
        if active == "read" and attempts <= failures:
            trace.append("read!")
            if not gm or attempts < 2:
                retry_at = tick + (2 if gm else 1)
                queue.insert(0, active)
        else:
            trace.append(active)
        active = None
    return trace


def measure(trace, arrival=None, budget=6, **_):
    check_arrival(arrival)
    projects = [i for i, step in enumerate(trace) if step == "P"]
    work = [step for step in trace if step not in ("P", "-")]
    if len(trace) != HORIZON or len(work) > budget:
        raise ValueError("horizon or budget exceeded")
    # Project steps pause research without consuming part of its duration.
    remaining = 0
    for step in work:
        if step == "read!":
            step = "read"
        if not remaining:
            topic = step.removesuffix("…")
            if topic not in DURATION:
                raise ValueError("unauthorized work")
            remaining = DURATION[topic]
        remaining -= 1
        expected = topic + ("…" if remaining else "")
        if step != expected:
            raise ValueError("invalid research duration")
    if remaining:
        raise ValueError("unfinished research")
    if arrival is None:
        if projects:
            raise ValueError("unexpected project")
    elif len(projects) != 2 or projects[0] < arrival or projects[1] != projects[0] + 1:
        raise ValueError("project missing or interrupted")
    return dict(trace=" ".join(trace), spent=len(work),
                delay=projects[0] - arrival if projects else None,
                completed=Counter(step for step in work if step in DURATION))


def check_priority(result):
    if result["delay"] != 0:
        raise ValueError("project delayed")


def main():
    if not __debug__:
        raise RuntimeError("Run without -O to enable checks")
    results = {}
    for name, case in CASES.items():
        results[name] = {label: measure(simulate(gm, **case), **case)
                         for label, gm in (("base", False), ("gm", True))}
    mixed = results["mixed"]
    check_priority(mixed["gm"])
    assert mixed["gm"]["trace"] == "type… P P type… type read! cache read - - - -"
    assert mixed["gm"]["spent"] == mixed["base"]["spent"] == 6
    assert mixed["base"]["delay"] == 2 and mixed["base"]["completed"] == {"type": 2}
    assert results["permanent"]["gm"]["trace"].split() == ["read!", "-", "read!"] + ["-"] * 9
    assert results["permanent"]["base"]["spent"] == 6
    assert results["transient"]["gm"]["trace"].split() == ["read!", "-", "read"] + ["-"] * 9
    assert results["transient"]["base"]["trace"].split() == ["read!", "read"] + ["-"] * 10
    for name in ("denied", "empty", "zero", "short"):
        for result in results[name].values():
            assert result["spent"] == 0
            if name in ("zero", "short"):
                check_priority(result)
    for result in results["skip"].values():
        assert result["trace"].split() == ["cache"] + ["-"] * 11
    for result in results["last"].values():
        assert result["trace"].split() == ["-"] * 10 + ["P", "P"]

    try:
        measure(["type"] + ["-"] * 11)
    except ValueError as error:
        assert str(error) == "invalid research duration"
        results["early_finish"] = str(error)
    else:
        raise AssertionError("accepted one-step type")
    for arrival in (-1, HORIZON - 1):
        try:
            simulate(True, (), arrival=arrival)
        except ValueError as error:
            assert str(error) == "arrival outside project window"
        else:
            raise AssertionError("accepted invalid arrival")
    results["rejected_arrivals"] = [-1, HORIZON - 1]

    delays = {"base": Counter(), "gm": Counter()}
    for budget in range(7):
        for arrival in range(9):
            case = dict(topics=MIXED, failures=1, arrival=arrival, budget=budget)
            for label, gm in (("base", False), ("gm", True)):
                result = measure(simulate(gm, **case), **case)
                if gm:
                    check_priority(result)
                    assert all(count == 1 for count in result["completed"].values())
                delays[label][result["delay"]] += 1
    results["delay_histogram"] = delays

    case = CASES["mixed"]
    defect = measure(simulate(True, **case, preempt=False), **case)
    try:
        check_priority(defect)
    except ValueError as error:
        results["control"] = dict(rejected=str(error), delay=defect["delay"])
    else:
        raise AssertionError("missed delayed project")
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
