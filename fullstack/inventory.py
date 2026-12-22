"""Source and contract map for a synthetic handoff. No command execution."""
import json
import re
from projects import digest,dump,validate

def inventory(files,release):
    validate(files)
    packages=json.loads(files['package.json'])
    schema=files['prisma/schema.prisma']
    result={
        'files':{path:digest(value) for path,value in files.items()},
        'dependencies':{key:packages[key] for key in ('dependencies','devDependencies')},
        'lock':digest(files['package-lock.json']),
        'models':sorted(re.findall(r'^model\s+(\w+)\s*\{',schema,re.M)),
        'migrations':sorted(p for p in files if p.startswith('prisma/migrations/') and p.endswith('/migration.sql')),
        'routes':sorted(p for p in files if p.startswith('app/') and p.endswith(('/route.ts','/page.tsx'))),
        'checks':release['checks'],
        'assignments':release['steps']
    }
    if not all(result.values()) or len(set(result['models']))!=len(result['models']):
        raise ValueError('incomplete contract')
    return result

def verify(files,release,record):
    if dump(inventory(files,release))!=dump(record):
        raise ValueError('map mismatch')
