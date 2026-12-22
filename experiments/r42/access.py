"""Exercise the gateway in memory with a synthetic remote identity."""
from pathlib import Path
import asyncio,hashlib,sys
from aiohttp.test_utils import TestClient,TestServer
sys.path.insert(0,'office/gateway')
import gateway
async def run():
    gateway.ROOT=Path(sys.argv[1]).resolve()/'gateway'
    gateway.viewer=lambda: ('hq.test',hashlib.sha256(b'owner').hexdigest())
    async with TestClient(TestServer(await gateway.application(True))) as client:
        for path,host,user,expected in [
            ('/r42/','hq.test','owner',200),('/r42/','hq.test','',403),
            ('/r42/','hq.test','other',403),('/r42/','wrong.test','owner',403),
            ('/r42/A1a/','hq.test','owner',200),('/r42/A1a/index.txt','hq.test','owner',404),
            ('/r42/unknown/','hq.test','owner',404),('/r42/prepare.py','hq.test','owner',404)]:
            headers={'Host':host,'Tailscale-User-Login':user}
            async with client.get(path,headers=headers) as res:
                assert res.status==expected,(path,res.status)
                assert "frame-ancestors 'none'" in res.headers['Content-Security-Policy']
                await res.read()
        async with client.post('/r42/',headers={'Host':'hq.test','Tailscale-User-Login':'owner','Origin':'https://hq.test'}) as res:
            assert res.status==404
    print('9 synthetic remote access checks passed')
asyncio.run(run())
