"""Deterministic example of the GM-01 rule, for a fixed offline study only."""

from dataclasses import dataclass

DELTA = 2
EPSILON = 1
ORDER = "ABCD"


@dataclass(frozen=True)
class Report:
    version: str
    sample: str
    independent: bool
    stable: bool
    passed: dict[str, bool]


def decide(groups, versions, sample, reports, *, permitted=True, retry=True,
           finalist=None, innovation_required=False):
    """Choose one internal pilot. A transfer run only confirms its named finalist."""
    if not permitted:
        return {"action": "block", "reason": "forbidden"}
    if finalist is not None and finalist not in tuple(ORDER[1:]):
        raise ValueError("Invalid finalist")
    expected = "A" + finalist if finalist else ORDER
    if not sample or set(groups.values()) != {"guard", "quality", "innovation"}:
        raise ValueError("Incomplete protocol")
    if set(versions) != set(expected) or not all(versions.values()):
        raise ValueError("The frozen roster is missing or different")
    guards = {k for k, g in groups.items() if g == "guard"}

    def trusted(key):
        item = reports.get(key)
        return bool(item and item.version == versions[key] and item.sample == sample
                    and item.independent is True and item.stable is True
                    and item.passed.keys() == groups.keys()
                    and all(type(v) is bool for v in item.passed.values()))

    missing = [k for k in expected if not trusted(k)]
    base_valid = "A" not in missing and all(reports["A"].passed[g] for g in guards)
    fallback = "keep_base" if base_valid else "block"
    if missing:
        return {"action": "retest" if retry else fallback,
                "reason": "unverified", "missing": missing}

    def count(k, category):
        return sum(reports[k].passed[i] for i in groups if groups[i] == category)

    quality = {k: count(k, "quality") for k in expected}
    innovation = {k: count(k, "innovation") for k in expected}
    summary = {"quality": quality, "innovation": innovation}
    rejected, eligible = {}, []
    for k in expected[1:]:
        passed = reports[k].passed
        faults = sorted(i for i in guards if not passed[i])
        lost = sorted(i for i, good in reports["A"].passed.items() if good and not passed[i])
        if faults:
            rejected[k] = ["guard", faults]
        elif lost:
            rejected[k] = ["regression", lost]
        elif quality[k] - quality["A"] < DELTA:
            rejected[k] = ["below_delta"]
        elif innovation_required and innovation[k] <= innovation["A"]:
            rejected[k] = ["innovation_not_confirmed"]
        else:
            eligible.append(k)
    summary["rejected"] = rejected
    if not eligible:
        return {"action": fallback, "reason": "no_candidate", **summary}
    if finalist:
        return {"action": "internal_pilot", "selected": finalist, **summary}

    best = max(quality[k] for k in eligible)
    band = [k for k in eligible if best - quality[k] <= EPSILON]
    # The frozen order resolves ties. Report arrival order must have no effect.
    selected = max(band, key=innovation.get)
    return {"action": "confirm", "selected": selected, "band": band,
            "innovation_required": innovation[selected] > innovation[band[0]],
            **summary}
