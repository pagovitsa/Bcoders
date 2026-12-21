"""Replay R23 traces without using the scheduler's summary or aggregation."""
import json
import runpy
from collections import Counter
from pathlib import Path
from random import Random
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1] / "r23"
# Record actual RNG inputs, including any collisions between workload families.
with patch("random.Random", side_effect=Random) as rng:
    source = runpy.run_path(str(ROOT / "run.py"))
simulate = source["simulate"]
PRIMARY = (0, 1, 2, 0)
COST = dict(fifo=0, priority=0, borrow=1, expensive=3, capped=1, capped3=3)


def audit(jobs, trace, policy):
    cost = COST[policy]
    busy = [0, 0, 0]
    reserved = set()
    events = []
    timely = urgent = wait = work = spent = 0
    for i, (job, row) in enumerate(zip(jobs, trace, strict=True)):
        assert len(row) == 4, "incomplete"
        assert row[1][2] not in (row[2][2], row[3][2]), "self-review"
        wait += row[0][0] - job["arrival"]
        if row[-1][1] <= job["due"]:
            timely += 1
            urgent += job["urgent"]
        ready = job["arrival"]
        rank = () if policy == "fifo" else (not job["urgent"], job["due"])
        for step, (start, end, worker) in enumerate(row):
            assert start >= ready and end > start, "dependency"
            assert worker in range(3), "worker"
            events.append((start, rank, job["arrival"], i, step, worker, end))
            ready = end

    for start, _, _, i, step, worker, end in sorted(events):
        assert busy[worker] <= start, "overlap"
        primary = PRIMARY[step]
        extra = (end - start) - jobs[i]["times"][step]
        assert extra == (cost if worker != primary else 0), "duration"
        if worker != primary:
            assert cost > 0, "unauthorized transfer"
            blocked = step >= 2 and trace[i][1][2] == primary
            if not blocked:
                delay = cost if policy.startswith("capped") else 0
                assert busy[primary] > start + delay, "unnecessary transfer"
            spent += extra
            if policy.startswith("capped"):
                if step == 1:
                    reserved.add(i)
                elif blocked:
                    reserved.remove(i)
                # Only a transfer can increase committed costs. Arrivals only relax the cap.
                revealed = sum(sum(j["times"]) for j in jobs if j["arrival"] <= start)
                assert 10 * spent <= revealed, "cap"
                assert 10 * (spent + len(reserved) * cost) <= revealed, "reserve"
        busy[worker] = end
        work += end - start
    assert not reserved and work == spent + sum(sum(j["times"]) for j in jobs)
    return dict(delivered=len(trace), timely=timely, urgent=urgent, startWait=wait,
                duration=max(busy), work=work, overhead=spent)


def deadlocked(jobs, policy):
    try:
        simulate(jobs, policy, reserve=False)
    except AssertionError as error:
        state = error.__traceback__.tb_next.tb_frame.f_locals
        assert state["tick"] == 500
        trace = state["work"]
        assert max(j["arrival"] for j in jobs) < 500
        assert max(end for row in trace for _, end, _ in row) < 500
        pending = [row for row in trace if len(row) < 4]
        assert pending and all(len(row) >= 2 and row[1][2] == PRIMARY[len(row)] for row in pending)
        used = sum(end - start for row in trace for start, end, _ in row)
        base = sum(sum(j["times"]) for j in jobs)
        spent = used - sum(sum(j["times"][:len(row)]) for j, row in zip(jobs, trace, strict=True))
        assert 10 * spent <= base < 10 * (spent + COST[policy])
        return True
    return False


def totals(rows):
    sums = {}
    for policy in rows[0]:
        fields = Counter()
        wins = ties = losses = 0
        for record in rows:
            fields.update(record[policy])
            own, other = record[policy]["timely"], record["priority"]["timely"]
            wins += own > other
            ties += own == other
            losses += own < other
        sums[policy] = dict(fields, vsPriority=[wins, ties, losses])
    return sums


def recommend(counts, alternative):
    candidate = counts[alternative]
    bases = [counts["priority"], counts["fifo"]]
    return (candidate["timely"] > max(x["timely"] for x in bases)
            and candidate["urgent"] >= max(x["urgent"] for x in bases)
            and candidate["overhead"] <= counts["fifo"]["work"] // 10)


def urgent_losses(rows):
    losses = [r for r in rows if r["capped"]["urgent"] < r["priority"]["urgent"]]
    return dict(urgentLosses=len(losses), urgentLossesWithTimelyGain=sum(
                    r["capped"]["timely"] > r["priority"]["timely"] for r in losses))


def reject_mutants():
    job = dict(arrival=0, due=4, times=(1, 1, 1, 1), urgent=True)
    valid = [(0, 1, 0), (1, 2, 1), (2, 3, 2), (3, 4, 0)]
    assert audit([job], [valid], "fifo")["urgent"] == 1
    longer = dict(job, times=(2, 1, 1, 1))
    mutants = [
        ("self-review", [job], [valid[:3] + [(3, 5, 1)]]),
        ("overlap", [job, job], [valid, valid]),
        ("dependency", [job], [valid[:3] + [(2, 3, 0)]]),
        ("cap", [longer, job, dict(job, arrival=10)],
         [[(0, 2, 0), (2, 3, 1), (3, 4, 2), (4, 5, 0)],
          [(0, 2, 2), (3, 4, 1), (4, 5, 2), (5, 6, 0)],
          [(s + 10, e + 10, w) for s, e, w in valid]]),
        ("reserve", [dict(job, times=(1, 4, 1, 1)), job],
         [[(0, 1, 0), (1, 5, 1), (5, 6, 2), (6, 7, 0)],
          [(1, 2, 0), (2, 4, 2), (4, 6, 0), (7, 8, 0)]]),
    ]
    for reason, jobs, trace in mutants:
        try:
            audit(jobs, trace, "capped")
        except AssertionError as error:
            assert str(error) == reason, (reason, error)
        else:
            raise AssertionError(f"Missed mutant: {reason}")
    return len(mutants)


def main():
    if not __debug__:
        raise SystemExit("Run without -O to enable audit assertions")
    seen = set()
    distinct = set()
    report = dict(mutantsRejected=reject_mutants())
    traps = Counter()
    for offset, name in [(0, "results"), (40, "followup"), (80, "new"), (1000, "fresh")]:
        groups = {}
        clean = []
        all_rows = []
        policies = ("fifo", "priority", "borrow") + (("capped", "capped3") if offset else ("expensive",))
        for family in ("steady", "burst", "specialist"):
            group = []
            for seed in range(offset, offset + 40):
                jobs = source["batch"](family, seed)
                actual_seed, = rng.call_args.args
                assert len(jobs) == 12 and sum(j["urgent"] for j in jobs) == 3
                distinct.add(json.dumps(jobs, sort_keys=True))
                row = {p: audit(jobs, simulate(jobs, p), p) for p in policies}
                if offset == 40:
                    for p in ("capped", "capped3"):
                        traps[p] += deadlocked(jobs, p)
                if offset == 80 and family == "specialist" and seed == 82:
                    report["specialist82"] = {p: row[p] for p in ("priority", "capped")}
                if actual_seed not in seen:
                    clean.append(row)
                seen.add(actual_seed)
                group.append(row)
            groups[family] = group
            all_rows.extend(group)
        summed = totals(all_rows)
        recomputed = dict(workloads=120, jobs_per_run=12, urgent_per_run=3,
                          groups={k: totals(v) for k, v in groups.items()}, total=summed,
                          recommend=recommend(summed, "capped" if offset else "borrow"))
        if name == "fresh":
            assert len(clean) == 120
            assert recomputed == source["report"](True, offset)
            report["freshGroups"] = {k: dict(**recomputed["groups"][k], **urgent_losses(v))
                                     for k, v in groups.items()}
            report["freshTotals"] = summed
        else:
            assert recomputed == json.loads((ROOT / f"{name}.json").read_text()), name
        report[name] = dict(traces=len(all_rows) * len(policies), firstUseSeeds=len(clean),
                            recommend=recomputed["recommend"])
        if offset:
            report[name].update(urgent_losses(all_rows))
        if name == "new":
            subset = totals(clean)
            report["newDistinctSeeds"] = dict(batches=len(clean), priority=subset["priority"],
                                              capped=subset["capped"], **urgent_losses(clean),
                                              recommend=recommend(subset, "capped"))
    assert len(distinct) == 480
    assert traps == {"capped": 69, "capped3": 40}
    print(json.dumps(dict(**report, deadlocksWithoutReserve=traps, distinctWorkloads=len(distinct),
                          distinctSeeds=len(seen)), indent=2))


if __name__ == "__main__":
    main()
