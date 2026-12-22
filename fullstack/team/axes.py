"""Advisory selection over Schedule. No claims, model calls or grants."""
from dataclasses import dataclass

AXES = {
    'A': 'GM orchestration', 'B': 'Role exams', 'C': 'Project repairs',
    'D': 'Memory and skills', 'E': 'Dashboard and demos', 'F': 'Recovery and acceptance',
}


def plan(roles):
    """A single campaign DAG allows Schedule to enforce the final cross-axis gate."""
    if set(roles) != set(range(1, 52)):
        raise ValueError('incomplete catalog')
    tasks = []

    def add(name, role, criteria, *deps, kind='local'):
        tasks.append(dict(id=name, role=role, reviewer=roles[role]['reviewer'],
                          kind=kind, deps=list(deps), limit=2, criteria=criteria,
                          paths=[f'evidence/{name}.json']))

    add('a-gm', 1, 'Select an independent team and justify dependencies.', kind='pro')
    for role, card in sorted(roles.items()):
        add(f'b-exam-{role:02}', role, f"{card['deliverable']} · {card['example']}", kind='pro')
    add('c-hotel-full-privacy', 43, 'Deny foreign reads and writes with unchanged inventory.')
    add('c-hotel-full-repair', 30, 'Verify scoped access on the approved snapshot.',
        'c-hotel-full-privacy', kind='pro')
    add('c-hotel-full-retest', 38, 'Repeat isolation and booking checks.', 'c-hotel-full-repair')
    add('c-cancellation', 33, 'Concurrent cancellations release only one seat.')
    add('d-memory', 10, 'Verify recall, revocation and isolation after restart.')
    add('d-skills', 50, 'Compare matched samples blindly, including rollback.')
    add('e-dashboard', 27, 'Check private owner views and unknown values.')
    add('e-demo', 40, 'Verify keyboard and focus in the synthetic demo.', 'e-dashboard')
    add('f-recovery', 46, 'Restore an isolated copy and compare the prior healthy snapshot.')
    add('f-acceptance', 49, 'Review combined evidence independently. No release authorization.',
        *(task['id'] for task in tasks))
    return tasks


@dataclass(frozen=True)
class Candidate:
    axis: str
    key: tuple
    event: str
    role: int
    kind: str


def ready(schedule, project):
    """Independent local review handoffs never authorize a second Pro execution."""
    states = schedule.current()
    busy = any(s['spec']['kind'] == 'pro' and s['status'] in ('assigned', 'uncertain')
               for s in states.values())
    available = []
    for key, state in sorted(states.items()):
        if key[0] != project:
            continue
        axis = key[1].split('-', 1)[0].upper()
        if axis not in AXES:
            continue
        spec = state['spec']
        if any(schedule.roles.get(spec[field], {}).get('version') != state[version]
               for field, version in [('role', 'authorVersion'), ('reviewer', 'reviewVersion')]):
            continue
        if state['status'] == 'review':
            available.append(Candidate(axis, key, 'review', spec['reviewer'], 'local'))
        elif (state['status'] in ('ready', 'repair') and not schedule.claim_paused(key[1])
              and state['attempt'] < spec['limit']
              and not (busy and spec['kind'] == 'pro')
              and all(states[project, dep]['status'] == 'accepted' for dep in spec['deps'])):
            available.append(Candidate(axis, key, 'claim', spec['role'], spec['kind']))
    return available


def wave(schedule, project, start='A'):
    """Rotate the first axis between waves. Schedule rechecks each claim atomically."""
    axes = list(AXES)
    index = axes.index(start)
    candidates = ready(schedule, project)
    chosen = []
    pro = False
    for axis in axes[index:] + axes[:index]:
        for item in candidates:
            if item.axis == axis and (not pro or item.kind != 'pro'):
                chosen.append(item)
                pro = pro or item.kind == 'pro'
                break
        if len(chosen) == 3:
            break
    return chosen
