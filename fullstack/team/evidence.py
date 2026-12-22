"""Rebuild offline evidence from trusted scheduler, domain and runner records.

Never use candidate-supplied session claims or domain labels. This view does not
grant rights, approve skills or measure live model performance.
"""
import json
import re
from hashlib import sha256
from pathlib import Path

import probes_01
import probes_18
import probes_35
from catalog import IDS
from schedule import digest, dump


def _probe(role):
    if type(role) is not int or role not in IDS:
        raise ValueError("role")
    return (probes_01, probes_18, probes_35)[(role - 1) // 17]


def check_id(role, artifact):
    version = sha256(Path(_probe(role).__file__).read_bytes()).hexdigest()
    return digest(dump([role, version, artifact]))


def _unique(entries):
    result = dict(entries)
    if len(result) != len(entries):
        raise ValueError("duplicate key")
    return result


def _record(key, state, roles, domains, origins):
    project, task = key
    spec = state["spec"]
    role, reviewer = spec["role"], spec["reviewer"]
    probe = _probe(role)
    domain = domains[project]
    if not re.fullmatch("[a-z0-9-]+", domain):
        raise ValueError("domain")
    if (spec["id"] != task or type(reviewer) is not int or reviewer in (1, role)
            or reviewer != roles[role]["reviewer"]
            or state["authorVersion"] != roles[role]["version"]
            or state["reviewVersion"] != roles[reviewer]["version"]):
        raise ValueError("contract")

    def runner(session, identity, assigned):
        entry = origins[session]
        if (type(entry["role"]) is not int or entry["role"] != assigned
                or entry["identity"] != identity or not all(
                    isinstance(v, str) and v and v == v.strip()
                    for v in (session, identity, entry["origin"], entry["model"]))):
            raise ValueError("provenance")
        return entry

    if (type(state["attempt"]) is not int or not 1 <= state["attempt"] <= spec["limit"]
            or len(state["authors"]) != state["attempt"]
            or state["authors"][-1] != state["author"] or state["sessions"][-1] != state["session"]):
        raise ValueError("attempt")
    judge = runner(state["reviewSession"], state["judge"], reviewer)
    for session, identity in zip(state["sessions"], state["authors"], strict=True):
        author = runner(session, identity, role)
        if (session == state["reviewSession"] or identity == state["judge"]
                or author["origin"] == judge["origin"]):
            raise ValueError("self review")
    files = state["files"]
    artifact = digest(dump([key, state["base"], state["attempt"], state["authorVersion"],
                            state["inputs"], files]))
    if (artifact != state["artifact"] or state["test"] != check_id(role, artifact)
            or len(files) != 1 or list(files) != spec["paths"]):
        raise ValueError("link")
    body = next(iter(files.values()))
    if not isinstance(body, str) or len(body) > 200_000:
        raise ValueError("size")
    sample = json.loads(body, object_pairs_hook=_unique)
    canonical = json.dumps(sample, sort_keys=True, allow_nan=False)
    if not isinstance(sample, dict) or probe.validate(role, sample) is not True:
        raise ValueError("failed probe")
    return dict(project=project, task=task, domain=domain, artifact=artifact,
                check=state["test"], sample=digest(canonical), attempt=state["attempt"],
                authorSession=state["session"], reviewSession=state["reviewSession"],
                reviewer=reviewer, sameModel=author["model"] == judge["model"])


def ledger(schedule, domains, origins):
    roles = schedule.roles
    if set(roles) != IDS:
        raise ValueError("incomplete catalog")
    results = {n: dict(status="pending", checks=[], reasons=[], certification=None)
               for n in sorted(IDS)}
    for key, state in sorted(schedule.current().items()):
        role = state["spec"]["role"]
        row = results[role]
        if state["status"] != "accepted":
            row["reasons"].append("pending review")
            continue
        try:
            row["checks"].append(_record(key, state, roles, domains, origins))
        except (ValueError, KeyError, TypeError, IndexError, AttributeError, ArithmeticError, RecursionError):
            row["reasons"].append("invalid evidence")
    for row in results.values():
        checks = row["checks"]
        if not any(a["domain"] != b["domain"] and a["sample"] != b["sample"]
                   and a["authorSession"] != b["authorSession"]
                   and a["reviewSession"] != b["reviewSession"]
                   for a in checks for b in checks):
            row["reasons"].append("need two independent domains")
        if not row["reasons"]:
            row["status"] = "offline-only"
    return results
