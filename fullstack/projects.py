"""Private, synthetic full-stack route. Persist content and ownership in one transaction."""
import hashlib
import json
import re
import secrets
import sqlite3
from pathlib import Path


def dump(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def valid(path):
    if not isinstance(path, str) or not re.fullmatch(r'[a-zA-Z0-9_@()\[\]./-]{1,200}', path):
        raise ValueError('path')
    for part in path.split('/'):
        if not part or part.startswith('.') or part.endswith('.') or part.lower() in ('node_modules', 'con', 'nul', 'aux', 'prn'):
            raise ValueError('path')


def validate(files):
    if not files or len(files)>500 or len(dump(files).encode())>8_000_000:
        raise ValueError('size')
    names=set()
    for path,body in files.items():
        valid(path)
        if path.lower() in names or not isinstance(body,str) or '\x00' in body:
            raise ValueError('collision or binary')
        names.add(path.lower())
    if any(str(p).lower() in names for key in files for p in Path(key).parents):
        raise ValueError('file and directory conflict')


def snapshot(root):
    files={}
    for path in root.rglob('*'):
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError('invalid entry')
        if path.is_file():
            files[path.relative_to(root).as_posix()]=path.read_text()
    validate(files)
    return files


class Projects:
    def __init__(self,path):
        self.db=sqlite3.connect(path,isolation_level='IMMEDIATE')
        self.db.execute('CREATE TABLE IF NOT EXISTS history(project TEXT,seq INTEGER,state TEXT,PRIMARY KEY(project,seq))')

    def read(self,project):
        row=self.db.execute('SELECT state FROM history WHERE project=? ORDER BY seq DESC LIMIT 1',(project,)).fetchone()
        return json.loads(row[0]) if row else None

    def change(self,project,version,event,**args):
        self.db.execute('BEGIN IMMEDIATE')
        with self.db:
            s=self.read(project)
            if version!=(s['version'] if s else 0):
                raise ValueError('stale version')
            if event in ('create','import') and not s:
                files=args['files']
                validate(files)
                if event=='import' and digest(dump(files))!=args['approved']:
                    raise ValueError('approval')
                s=dict(files=files,status='ready',lease=None,brief=args['brief'],checks=[])
            elif not s or s['status']=='cancelled':
                raise ValueError('closed')
            elif event=='revise' and s['status']=='delivered':
                s.update(status='ready',brief=args['brief'],checks=[])
            elif event=='assign' and s['status']=='ready':
                task=args['task']
                if task['author']==task['reviewer'] or not task['paths']:
                    raise ValueError('ownership')
                for path in task['paths']:
                    valid(path)
                s.update(status='running',checks=[],task=task,lease=secrets.token_hex(16))
            elif event=='patch' and s['status']=='running':
                if args['lease']!=s['lease'] or args['base']!=s['hash'] or args['step']!=s['task']['step']:
                    raise ValueError('stale lease')
                seen=set()
                for path,action,expected,new in args['edits']:
                    if path not in s['task']['paths'] or path in seen:
                        raise ValueError('scope')
                    seen.add(path)
                    previous=s['files'].get(path)
                    if expected!=(digest(previous) if previous is not None else None):
                        raise ValueError('conflict')
                    if action=='delete' and previous is not None and new is None:
                        del s['files'][path]
                    elif action==('create' if previous is None else 'update') and isinstance(new,str):
                        s['files'][path]=new
                    else:
                        raise ValueError('operation')
                if not seen:
                    raise ValueError('empty')
                validate(s['files'])
                s.update(status='review',lease=None,checks=[])
            elif event=='review' and s['status']=='review':
                if args['reviewer']!=s['task']['reviewer'] or args['artifact']!=s['hash'] or type(args['passed']) is not bool:
                    raise ValueError('review')
                s['checks'].append(args)
                s.update(status='ready' if args['passed'] else 'repair')
            elif event=='repair' and s['status']=='repair':
                s.update(status='ready')
            elif event=='deliver' and s['status']=='ready' and s['checks'] and s['checks'][-1].get('scope')=='isolated lab QA' and s['checks'][-1]['passed'] and args['artifact']==s['hash']:
                s.update(status='delivered')
            elif event=='pause' and s['status'] in ('ready','running'):
                s.update(status='paused',lease=None,reason=args['reason'])
            elif event=='resume' and s['status']=='paused':
                s.update(status='ready')
            elif event=='cancel' and s['status']!='delivered':
                s.update(status='cancelled',lease=None)
            else:
                raise ValueError('transition')
            s.update(project=project,version=version+1,event=event,hash=digest(dump(s['files'])))
            self.db.execute('INSERT INTO history VALUES(?,?,?)',(project,version+1,dump(s)))
            return s
