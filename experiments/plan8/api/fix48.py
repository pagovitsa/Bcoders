"""Separate post-comparison correction. Original D048 packages remain unchanged."""
from pathlib import Path
import tempfile,subprocess,sys,json,shutil,hashlib,zipfile
from replay import extract,require,BUILT,SOURCE,HERE,sha
from accept49 import verify_candidate

def patch(path):
    code=path.read_text()
    start='      const result = db.prepare('
    end='      return [201, { id: Number(result.lastInsertRowid) }];'
    require(code.count(start)==1 and code.count(end)==1,'unexpected creation path')
    a=code.index(start)
    b=code.index(end,a)
    require('INSERT INTO jobs' in code[a:b],'unexpected statement')
    insert=''.join('  '+line for line in code[a:b].splitlines(keepends=True))
    block=('      return transaction<Response>(db, () => {\n'+insert+
           "        if (result.changes !== 1) throw new Error('Job creation failed');\n  "+
           end+'\n      });')
    path.write_text(code[:a]+block+code[b+len(end):])

def run(folder,output):
    output.mkdir()
    records={r['name']:r for r in json.loads((HERE/'ledger.json').read_bytes())['records']}
    results=[]
    with tempfile.TemporaryDirectory() as work:
        tmp=Path(work)
        shutil.copy(HERE/'build.mjs',tmp)
        for v in (1,2,3):
            current=extract(folder,'team',v,records,tmp)
            original_ui=(current/'index.html').read_bytes()
            patch(current/'lib/domain.ts')
            subprocess.run([sys.executable,'-B',str(HERE/'qa48.py'),str(v)],cwd=tmp,check=True,timeout=140)
            result=tmp/'result'
            q=json.loads((result/'qa.json').read_bytes())
            require(q['ok'] and q['mutationRejected'] and q['recheck'] and q['restoreV1'],'regression')
            require((result/'index.html').read_bytes()==original_ui,'ui drift')
            shutil.copy(result/'domain.mjs',current/'domain.mjs')
            checks=verify_candidate(tmp,v)
            require(checks and all(c['passed'] for c in checks),f'write integrity V{v}: {checks}')
            name=f'fixed-v{v}'
            archive=output/(name+'.zip')
            with zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED) as z:
                for f in (*SOURCE,*BUILT):
                    entry=zipfile.ZipInfo(f)
                    z.writestr(entry,(current/f).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
                z.writestr(zipfile.ZipInfo('README.txt'),'D048 · Χωριστή διόρθωση μετά τη μέτρηση. Node.js 24. Εκκίνηση με node serve.mjs σε δοκιμαστικό αντίγραφο. Μόνο συνθετικά στοιχεία. Ctrl+C για έξοδο.')
            results.append(dict(name=name,tests=len(q['cases']),sha256=sha(archive.read_bytes())))
            shutil.copy(result/'qa.json',output/(name+'-qa.json'))
            shutil.rmtree(result)
        def execute(script):
            return json.loads(subprocess.check_output([sys.executable,'-B',str(HERE/script)],cwd=tmp,timeout=80))
        fault=execute('fault48.py')
        for row in fault:
            for mode in ['FAIL','ABORT']:
                require(row[mode]==dict(status=500,persisted=0,after_retry=1),'incomplete rollback')
        stress=execute('stress.py')
        (output/'fixed.json').write_text(json.dumps(dict(results=results,fault=fault,stress=stress),indent=2,ensure_ascii=False))
        print('Post-trial fix:',results,stress,file=sys.stderr)

if __name__=='__main__':
    if not __debug__:raise SystemExit('assertions required')
    run(Path(sys.argv[1]),Path(sys.argv[2]))
