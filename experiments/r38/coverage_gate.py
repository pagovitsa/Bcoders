"""Only admit an exact reviewed rule set from a trusted project manifest."""
from hashlib import sha256
import re

def valid(value):
    return type(value) is str and bool(value.strip())

def inspect_packet(project, version, required, rows):
    if not valid(project) or type(version) is not int or version < 1:
        return False
    if type(required) is not dict or not required or type(rows) is not list or len(rows)!=len(required):
        return False
    if not all(valid(k) and valid(v) and re.fullmatch('[a-f0-9]{64}',v) for k,v in required.items()):
        return False
    actual={}
    for row in rows:
        if type(row) is not dict or set(row)!={'project','version','rule','body','state'}:
            return False
        if row['project']!=project or type(row['version']) is not int or row['version']!=version or row['state']!='current':
            return False
        rule=row['rule']
        if not valid(rule) or rule in actual or not valid(row['body']):
            return False
        try:
            actual[rule]=sha256(row['body'].encode()).hexdigest()
        except UnicodeError:
            return False
    return actual==required

def release(project, version, required, rows):
    if not inspect_packet(project,version,required,rows):
        raise ValueError('incomplete or inconsistent project rules')
    indexed={row['rule']:row['body'] for row in rows}
    return tuple(indexed[k] for k in required)
