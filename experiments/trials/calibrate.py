"""Pre-submission browser regression and numeric validation on the full R26 input domain."""
import runpy,itertools
from pathlib import Path
here=Path(__file__).parent
c=runpy.run_path(str(here/'r22/score.py'))
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 br=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
 p=br.new_page(offline=True)
 p.set_default_timeout(2500)
 assert c['ui'](p,['add','save','B'],0)=='B|1+|0-'
 assert c['ui'](p,['add','save','B'],1)=='B|1-|0-'
 assert c['ui'](p,['add','save','B'],0)=='B|1+|0-'
 br.close()
for kind in ['debug','gate']:
 f=c[kind]; actions=c['actions'][kind].split()
 left=set(range(1,10))
 for length in range(1,7):
  for seq in itertools.product(actions,repeat=length):
   v=f(seq,0)
   left={k for k in left if f(seq,k)==v}
   if not left:break
  if not left:break
 print(kind,'not detected by all possible sequences:',left)
 assert not left
v=runpy.run_path(str(here/'r26/score.py'))
for k,(lo,hi,a,b) in v['zones'].items():
 diff=[0]*12;cnt=0
 masks=[bytearray() for _ in range(12)]
 for x,y,z in itertools.product(range(lo,hi+1),range(a,b+1),[False,True]):
  (res,t),m,q=v[k](x,y,z)
  if k=='pages':
   n=(x-1)//(y-2*z)+1
   target=next((j for j in range(y+1,49) if (j-2*z)*(n-1)>=x),None)
  else:
   n=10*x//(y+3*z)
   target=x-max(5,(n*(y+3*z)+9)//10)
  assert (res,t)==(n,target)
  cnt+=1
  for i,val in enumerate(m+q):
   miss=int(val!=(n if i<4 else t))
   diff[i]+=miss
   masks[i].append(miss)
 print(k,cnt,diff)
 assert all(diff) and len(set(map(bytes,masks)))==12
