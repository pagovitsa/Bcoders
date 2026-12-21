"""Read the committed plan. Never start work on missing or inconsistent evidence."""
import json, re, subprocess

def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()

def next_step(plan, check):
    if plan['paused'] is not False:
        return 'PAUSED'
    phase, titles = plan['phase'], plan['steps']
    done = plan['completed']
    if type(phase) is not int or phase < 38 or not titles or not all(isinstance(t,str) and t.strip() for t in titles):
        raise ValueError('invalid phase')
    if phase == 38 and len(titles) != 9:
        raise ValueError('incomplete R38 plan')
    steps = [f'R{phase}.{i+1}' for i in range(len(titles))]
    if not isinstance(done,list) or len(done)>len(steps):
        raise ValueError('invalid history')
    for expected,record in zip(steps,done):
        if record['step'] != expected or record['verified'] is not True or not check(record):
            raise ValueError('unverified '+expected)
    i = len(done)
    if plan['active'] is not None:
        if i >= len(steps) or plan['active'] != steps[i]:
            raise ValueError('active mismatch')
        return 'CHECK_EXISTING '+steps[i]
    if i == len(steps):
        return f'PLAN R{phase+1}'
    return 'NEXT '+steps[i]+' '+titles[i]

def evidence(r):
    ref, path = r['commit'],r['evidence']
    if not re.fullmatch('[a-f0-9]{40}',ref) or not path.startswith(('experiments/','memory/')):
        return False
    git('merge-base','--is-ancestor',ref,'HEAD')
    return r['step'] in git('show',ref+':'+path)

def main():
    path='memory/continuation.json'
    if git('status','--porcelain','--',path,'memory/next_step.py'):
        raise ValueError('uncommitted plan')
    print(next_step(json.loads(git('show','HEAD:'+path)),evidence))

if __name__=='__main__':
    main()
