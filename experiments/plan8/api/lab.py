import http.client,json,os,sqlite3,subprocess,tempfile,shutil,time
from pathlib import Path
from contextlib import closing

class Lab:
    def __init__(self,root):
        self.root=Path(root).resolve()
        self.processes=[]
        self.dir=Path(tempfile.mkdtemp())
        self.db=self.dir/'repairs.db'
    def stop(self):
        for p in self.processes:
            if p.poll() is None:p.terminate()
        for p in self.processes:
            try:p.wait(2)
            except subprocess.TimeoutExpired:p.kill();p.wait()
            p.stdout.close()
        self.processes.clear()
    def sql(self,sql):
        with closing(sqlite3.connect(self.db,timeout=6,isolation_level=None)) as c:
            return c.execute(sql).fetchall()
    def up(self,v):
        self.stop()
        self.urls=[]
        for i in range(2):
            p=subprocess.Popen(['node','--no-warnings','serve.mjs',str(self.db)],cwd=self.root/f'v{v}',
                               stdout=subprocess.PIPE,text=True)
            self.processes.append(p)
            url=p.stdout.readline().strip()
            if not url.startswith('http://127.0.0.1:'):raise RuntimeError('server start or migration failed')
            self.urls.append(url)
        assert len(set(self.urls))==2
    def reset(self,v):
        self.stop()
        for f in self.dir.glob('repairs.db*'):f.unlink()
        self.up(v)
    def close(self):
        self.stop()
        shutil.rmtree(self.dir)
    def request(self,method,path,body=None,worker=0):
        with closing(http.client.HTTPConnection('127.0.0.1',int(self.urls[worker].split(':')[-1]),timeout=8)) as c:
            c.request(method,path,json.dumps(body).encode() if method=='POST' else None,{'Content-Type':'application/json'})
            response=c.getresponse()
            return response.status,json.loads(response.read())
    def post(self,path,body,worker=0):return self.request('POST',path,body,worker)
    def get(self,worker=0):
        code,state=self.request('GET','/api/state',worker=worker)
        assert code==200,'GET state'
        return state
