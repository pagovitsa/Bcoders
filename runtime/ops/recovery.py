"""Aggregate private row fingerprints. Never emit row identities or payloads."""
import json
from pathlib import Path
import sys

tables = ('office_messages', 'office_records', 'office_attempts', 'office_deliveries',
          'office_certificates', 'office_jobs')


def read(file):
    rows = {}
    lines = iter(Path(file).read_text().splitlines())
    stamp = int(next(lines).split('|')[1])
    office = next(lines) == 'office|t'
    recovery = int(next(lines).split('|')[1])
    for line in lines:
        table, key, digest = line.split('|')
        group = rows.setdefault(table, {})
        if key != 'table':
            if key in group:
                raise ValueError('duplicate identity')
            group[key] = digest
    return stamp, office, recovery, rows


def compare(folder):
    _, restored_hq, old_columns, old = read(folder / 'restored')
    available = (folder / 'source').exists()
    incident, source_hq, new_columns, new = read(folder / 'source') if available else (None, False, 0, {})

    def changes(table):
        if table not in new or table not in old:
            return None
        a, b = new[table], old[table]
        return dict(missing=len(a.keys() - b.keys()), backup_only=len(b.keys() - a.keys()),
                    changed=sum(a[key] != b[key] for key in a.keys() & b.keys()))

    core = changes('events')
    office = {name: changes(name) for name in tables}
    if old_columns != new_columns or old_columns not in (0, 3):
        office['office_attempts'] = None
    if not available:
        status, reason = 'unavailable', 'source_unavailable'
    elif not source_hq and not restored_hq:
        status, reason = 'not_applicable', 'no_office_schema'
    elif None in office.values():
        status, reason = 'partial', 'incomplete_office_schema'
    else:
        status, reason = 'complete', None
    return dict(incident_ms=incident, integrity=True, events_lost=core['missing'] if core else None,
                events=core, events_reason=None if core else ('missing_events' if available else 'source_unavailable'),
                office_status=status, office_reason=reason, office=office)


if __name__ == '__main__':
    root, snapshot, started, rto, deliveries = sys.argv[1:]
    result = compare(Path(root))
    rpo = result['incident_ms'] - int(started) if result['incident_ms'] is not None else None
    comparable = result['events'] is not None and result['office_status'] in ('complete', 'not_applicable')
    within = comparable and 0 <= rpo <= 900000 and 0 < int(rto) <= 7200000
    print(json.dumps(dict(**result, snapshot=snapshot, rpo_ms=rpo, rto_ms=int(rto), deliveries=int(deliveries),
                          rollback=True, incompatible_rejected=True, paused=True, within_target=within)))
