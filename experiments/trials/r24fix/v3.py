"""Final R24 pilot. Validate the roster input before any database setup."""
import re
import runpy
from pathlib import Path

v2=runpy.run_path(str(Path(__file__).with_name('v2.py')))
deliver=v2['deliver']


def install(folder, grants):
    grants=list(grants)
    for project,task,generation,actor,role in grants:
        if (type(actor) is not str or not re.fullmatch(r'[a-z0-9_-]+',actor)
                or type(project) is not str or type(task) is not str
                or type(generation) is not int or role not in ('writer','judge')):
            raise ValueError('invalid roster input')
    v2['install'](folder, grants)
