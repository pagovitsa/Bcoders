"""Offline scheduler for synthetic rehearsals. No process, tool or model access."""
import json
import re
import secrets
import sqlite3
import time
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from projects import valid,dump,digest

def validate_plan(tasks,roles):
    by_id={t['id']:t for t in tasks}
    if not tasks or len(by_id)!=len(tasks):
        raise ValueError('duplicate or empty')
    pending=set(by_id)
    ancestors={}
    while pending:
        ready=sorted(k for k in pending if set(by_id[k]['deps'])<=ancestors.keys())
        if not ready:
            raise ValueError('cycle or missing dependency')
        for k in ready:
            task=by_id[k]
            if not re.fullmatch('[a-z0-9-]+',k) or task['kind'] not in ('local','pro'):
                raise ValueError('task')
            if task['role'] not in roles or task['reviewer'] not in roles or task['reviewer'] in (1,task['role']):
                raise ValueError('reviewer')
            if not task['criteria'].strip() or not task['paths'] or not 1<=task['limit']<=3:
                raise ValueError('missing criteria, paths or limit')
            ancestors[k]=set(task['deps'])
            for dep in task['deps']:
                ancestors[k].update(ancestors[dep])
            for path in task['paths']:
                valid(path)
            pending.remove(k)
    for k,t in by_id.items():
        for other,u in by_id.items():
            if k==other or k in ancestors[other] or other in ancestors[k]:
                continue
            for a in map(str.casefold,t['paths']):
                for b in map(str.casefold,u['paths']):
                    if a==b or a.startswith(b+'/') or b.startswith(a+'/'):
                        raise ValueError('unordered writes')

class Schedule:
    @staticmethod
    def claim_paused(task_id):
        # D045 preserves evidence and open reviews, but never starts another exam attempt.
        return task_id.startswith('b-exam-')

    def __init__(self,path,roles,clock=time.time):
        self.roles=roles
        self.clock=clock
        self.db=sqlite3.connect(path)
        self.db.execute('CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,project TEXT,task TEXT,state TEXT)')
        self.db.execute('CREATE INDEX IF NOT EXISTS event_lookup ON events(project,task,seq)')

    def current(self):
        rows=self.db.execute('SELECT project,task,state FROM events WHERE seq IN (SELECT max(seq) FROM events GROUP BY project,task)')
        return {(p,k):json.loads(data) for p,k,data in rows}

    def save(self,key,state,**patch):
        state.update(patch)
        self.db.execute('INSERT INTO events(project,task,state) VALUES(?,?,?)',(*key,dump(state)))
        return state

    def add(self,project,base,tasks):
        validate_plan(tasks,self.roles)
        if not project or not re.fullmatch('[a-f0-9]{64}',base):
            raise ValueError('project/base')
        with self.db:
            self.db.execute('BEGIN IMMEDIATE')
            if any(p==project for p,k in self.current()):
                raise ValueError('project exists')
            for t in tasks:
                self.save((project,t['id']),dict(spec=t,base=base,status='ready',attempt=0,authors=[],sessions=[],
                    authorVersion=self.roles[t['role']]['version'],reviewVersion=self.roles[t['reviewer']]['version']))

    def change(self,key,event,**data):
        with self.db:
            self.db.execute('BEGIN IMMEDIATE')
            states=self.current()
            s=states[key]
            task=s['spec']
            status=s['status']
            now=self.clock()
            if event=='claim' and status in ('ready','repair'):
                if self.claim_paused(key[1]):
                    raise ValueError('mass exams paused')
                parents=[states[key[0],k] for k in task['deps']]
                if not all(p['status']=='accepted' for p in parents):
                    raise ValueError('dependency')
                if task['kind']=='pro' and any(v['spec']['kind']=='pro' and v['status'] in ('assigned','uncertain') for v in states.values()):
                    raise ValueError('slot')
                if s['attempt']>=task['limit'] or self.roles[task['role']]['version']!=s['authorVersion']:
                    raise ValueError('limit or changed role')
                if (data['role']!=task['role'] or not all(isinstance(data[k],str) and data[k].strip()
                    for k in ('identity','session'))):
                    raise ValueError('identity')
                return self.save(key,s,status='assigned',lease=secrets.token_hex(16),until=now+120,
                    attempt=s['attempt']+1,author=data['identity'],session=data['session'],
                    authors=s['authors']+[data['identity']],sessions=s['sessions']+[data['session']],
                    inputs=[p['artifact'] for p in parents])
            if event=='expire' and status=='assigned' and now>=s['until']:
                return self.save(key,s,status='uncertain' if task['kind']=='pro' else 'ready',lease=None)
            if event=='pause' and status in ('assigned','ready','repair','review'):
                if status=='assigned' and task['kind']=='pro':
                    return self.save(key,s,status='uncertain',lease=None)
                return self.save(key,s,status='paused',pausedFrom=status,lease=None)
            if event=='resume' and status=='paused':
                if s['pausedFrom']=='review':
                    return self.save(key,s,status='review',lease=secrets.token_hex(16))
                return self.save(key,s,status='ready')
            if status not in ('assigned','review') or data.get('lease')!=s['lease']:
                raise ValueError('stale')
            if event=='submit' and status=='assigned':
                if data['role']!=task['role'] or self.roles[task['role']]['version']!=s['authorVersion']:
                    raise ValueError('role')
                if now>=s['until'] or data['base']!=s['base'] or data['session']!=s['session'] or data['identity']!=s['author']:
                    raise ValueError('source')
                files=data['files']
                if not files or set(files)!=set(task['paths']) or not all(isinstance(v,str) and v.strip() for v in files.values()):
                    raise ValueError('scope')
                artifact=digest(dump([key,s['base'],s['attempt'],s['authorVersion'],s['inputs'],files]))
                return self.save(key,s,status='review',artifact=artifact,files=files,lease=secrets.token_hex(16))
            if event=='review' and status=='review':
                if (data['role']!=task['reviewer'] or self.roles[data['role']]['version']!=s['reviewVersion']
                    or not all(isinstance(data[k],str) and data[k].strip() for k in ('identity','session','test'))
                    or data['identity'] in s['authors'] or data['session'] in s['sessions']
                    or data['artifact']!=s['artifact'] or type(data['passed']) is not bool):
                    raise ValueError('review')
                return self.save(key,s,status='accepted' if data['passed'] else 'repair',lease=None,
                    judge=data['identity'],reviewSession=data['session'],test=data['test'])
            raise ValueError('transition')
