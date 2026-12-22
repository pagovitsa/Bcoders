"""Production VM only. Codex owns OAuth. Never log the sign-in URL."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import parse_qs, urlsplit


def trusted(url):
    if not isinstance(url, str) or not url.isascii() or len(url)>8192 or any(ord(c)<=32 or ord(c)==127 or c in '"\\' for c in url):
        return False
    p=urlsplit(url)
    q=parse_qs(p.query,keep_blank_values=True)
    return (p.scheme=='https' and p.netloc in ('auth.openai.com','chatgpt.com') and not p.fragment
            and q.get('redirect_uri') in (['http://localhost:1455/auth/callback'],['http://127.0.0.1:1455/auth/callback'])
            and q.get('code_challenge_method')==['S256']
            and all(len(q.get(k,[]))==1 and q[k][0] for k in ('code_challenge','state')))


def login(ssh,dest):
    cmd=[*ssh,'-tt','-o','ExitOnForwardFailure=yes','-L','127.0.0.1:1455:/run/bcoders-l2/login.sock',
         '-L','[::1]:1455:/run/bcoders-l2/login.sock',dest,'/opt/bcoders/tools/l2-device --browser']
    with subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as child:
        opened=False
        try:
            for line in child.stdout:
                if line.strip() in (b'SERVER_READY',b'CONFIG_CHECK',b'LOGIN_START',b'LINK_CHECK'):
                    continue
                if line.strip()==b'CHATGPT_SESSION_PRESENT':
                    return child.wait(timeout=12)==0
                if opened or len(line)>16384:
                    return False
                url=json.loads(line)['open']
                if not trusted(url):
                    return False
                os.startfile(url)
                opened=True
            return False
        finally:
            if child.poll() is None:
                child.terminate()


def main():
    folder=Path(r'D:\Bcoders\Production\Access')
    leases=(Path(os.environ['ProgramData'])/'VMware/vmnetdhcp.leases').read_text(errors='replace')
    ips=re.findall(r'lease ([0-9.]+) \{[^}]*hardware ethernet 00:50:56:29:73:b4;',leases)
    dest='ubuntu@'+ips[-1]
    ssh=[str(Path(os.environ['SystemRoot'])/'System32/OpenSSH/ssh.exe'),'-F','none','-i',str(folder/'production'),
         '-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','ForwardAgent=no','-o','StrictHostKeyChecking=yes',
         '-o','HostKeyAlias=bcoders-patch','-o','UserKnownHostsFile='+str(folder/'known_hosts'),'-o','ConnectTimeout=8']
    def doctor():
        return json.loads(subprocess.check_output([*ssh,'-T',dest,'/usr/local/bin/bcoders doctor'],timeout=20))
    d=doctor()
    if (d['revision']!=(folder/'revision').read_text().strip() or d['level']!='L1' or not d['healthy']
            or d['paused'] or d['ai']['paused'] or d['metrics']['aiActive'] or not d['ai']['proOnly']):
        return False
    if d['installer']:
        if not login(ssh,dest):
            return False
        subprocess.run([*ssh,'-tt',dest,'/usr/local/bin/bcoders handoff --installation-complete'],check=True,timeout=60)
    else:
        subprocess.run([*ssh,'-T',dest,'/usr/local/bin/bcoders pro check'],check=True,timeout=60,stdout=subprocess.DEVNULL)
    result=doctor()
    return (result['revision']==d['revision'] and not result['installer'] and result['healthy']
            and result['level']=='L1' and not result['ai']['reasons']
            and result['ai']['auth']=='chatgpt' and result['ai']['plan']=='pro')


if __name__=='__main__':
    try:
        if sys.platform=='win32' and main():
            print('ChatGPT Pro verified.')
            sys.exit(0)
    except (OSError,ValueError,TypeError,KeyError,IndexError,subprocess.SubprocessError):
        pass
    sys.exit('Sign-in was not verified. No automatic retry.')
