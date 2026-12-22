"""One fixed screening campaign. Only packet() crosses the model boundary."""
import json
import re
import secrets
import uuid
from hashlib import sha256
from exam_cases import challenge, score
from axes import plan

PROJECT = 'office-4704d92e-db74-46cc-8a11-e712aea13205'


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()


def digest(value):
    return sha256(encode(value)).hexdigest()


def prepare(cards, roster):
    expected = {str(n): dict(reviewer=c['reviewer'], version=c['version']) for n,c in cards.items()}
    if expected != roster:
        raise ValueError('catalog drift')
    cases = []
    for task in plan(cards):
        if not task['id'].startswith('b-exam-'):
            continue
        role, reviewer = task['role'], task['reviewer']
        prompt, hidden = challenge(cards, role, 10000 + secrets.randbelow(900000))
        case = dict(task=task['id'], role=role, reviewer=reviewer, version=cards[role]['version'],
                    reviewerVersion=cards[reviewer]['version'], input=prompt, criteria=task['criteria'])
        if role == 9:
            case['criteria'] += ' Απαιτείται επαληθευμένο προσωπικό πρόγραμμα Pro, πρόσφατος έλεγχος ταυτότητας και συμφωνημένη κατάσταση της προηγούμενης εργασίας. Δέκα διακριτές διεκδικήσεις εξυπηρετούνται με σειρά άφιξης και μία μόνο δέσμευση στον πρώτο.'
        cases.append(dict(case=case, hidden=hidden))
    if [row['case']['role'] for row in cases] != list(range(1,52)):
        raise ValueError('incomplete')
    return cases


def transport(case):
    if case['role'] != 41:
        return case
    intro, raw = case['input'].split('\n', 1)
    data = json.loads(raw)
    samples = {}
    for option in data['choices'].values():
        for row in option['rows']:
            ref = 'series-' + str(row[1])
            if samples.setdefault(ref, row[0]) != row[0]:
                raise ValueError('conflicting series')
            row[0] = ref
    data['series'] = samples
    return dict(case, input=intro+' Τα series-* παραπέμπουν στις ίδιες ακριβώς μετρήσεις στο series.\n'+encode(data).decode())


def packet(row, prior=None):
    attempt = str(uuid.uuid4())
    goal = dict(transport(row['case']), project=PROJECT, attempt=attempt, mode='author', dossier='')
    if prior is not None:
        if prior['caseHash'] != digest(row) or prior['body']['verdict'] != 'propose':
            raise ValueError('wrong author')
        goal.update(mode='reviewer', dossier=encode(prior['body']).decode())
    data = encode(goal)
    if len(data) > 16384:
        raise ValueError('size')
    return dict(action='exec', kind='project', office='roleExam', expected=8,
                project=PROJECT, attempt=attempt, goal=data.decode())


def record(row, request, result, revision, sessions, prior=None):
    goal = json.loads(request['goal'])
    case = row['case']
    role = case['role' if prior is None else 'reviewer']
    if (request['office']!='roleExam' or request['action']!='exec' or request['kind']!='project'
            or request['expected']!=8 or str(uuid.UUID(request['attempt']))!=request['attempt']
            or not re.fullmatch('[a-f0-9]{64}',result['session'])
            or set(result['body'])!={'answer','reason','verdict'}
            or not 1<=len(result['body']['reason'].strip())<=600
            or not re.fullmatch(r'\s*\{\s*"pick"\s*:\s*"[ABC]"\s*\}\s*',result['body']['answer'])
            or (prior is None and goal['dossier']!='')):
        raise ValueError('invalid receipt')
    if (result['revision'] != revision or result['role'] != role or
            result['session'] in sessions or len(result['session']) != 64 or
            request['attempt'] != goal['attempt'] or request['project'] != PROJECT or
            goal['project'] != PROJECT or goal['mode'] != ('author' if prior is None else 'reviewer') or
            any(goal[key] != value for key,value in transport(case).items()) or
            sha256(case['input'].encode()).hexdigest() != row['hidden']['promptHash'] or
            row['hidden']['role'] != case['role'] or row['hidden']['version'] != case['version'] or
            (prior is not None and (prior['caseHash'] != digest(row) or prior['attempt'] == goal['attempt']
                                    or prior['session'] == result['session'] or
                                    goal['dossier'] != encode(prior['body']).decode()))):
        raise ValueError('provenance')
    body = result['body']
    if body['verdict'] not in (('propose',) if prior is None else ('pass','hold')):
        raise ValueError('verdict')
    matched = score(row['hidden'], body['answer'])
    return dict(result, attempt=goal['attempt'], caseHash=digest(row), packetHash=digest(request),
                reviewed=digest(prior) if prior else None, matched=matched,
                screen=bool(prior and prior['matched'] and matched and body['verdict']=='pass'),
                certified=False)
