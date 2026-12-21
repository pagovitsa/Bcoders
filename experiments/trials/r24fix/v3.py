"""Final R24 pilot. Validate the roster input before any database setup."""
import re
import runpy
import sqlite3
from contextlib import closing
from pathlib import Path

v2=runpy.run_path(str(Path(__file__).with_name('v2.py')))


def deliver(folder,row,author,clock,*,gate=None,**kwargs):
    """The pilot assumes the provisioned roster is fixed for this job generation."""
    if gate:
        gate.wait()
    with closing(sqlite3.connect(folder/'queue.db')) as queue:
        granted=queue.execute("""SELECT 1 FROM roster WHERE project=? AND task=?
            AND generation=? AND actor=? AND role='writer'""",(*row[:3],author)).fetchone()
    if not granted:
        return 'roster_hold'
    return v2['deliver'](folder,row,author,clock,**kwargs)


def install(folder, grants):
    grants=list(grants)
    for project,task,generation,actor,role in grants:
        if (type(actor) is not str or not re.fullmatch(r'[a-z0-9_-]+',actor)
                or type(project) is not str or type(task) is not str
                or type(generation) is not int or role not in ('writer','judge')):
            raise ValueError('invalid roster input')
    v2['install'](folder, grants)
