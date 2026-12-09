import pickle,numpy as np,collections
sel=pickle.load(open('sel.pkl','rb'))
site=['group_%d'%i for i in range(75,85)]
U=collections.defaultdict(list); PI=collections.defaultdict(list)
for p,m,t in sel:
    if p[1] in site: U[(p[1],p[2])].append(t); PI[(p[1],p[2],'/'.join(p[3:]))].append(t)
U={k:np.concatenate(v) for k,v in U.items()}
info={}
for k,v in U.items():
    c=v.reshape(-1,3); c=(c.max(0)+c.min(0))/2
    pc=[]
    for kk,l in PI.items():
        if kk[:2]!=k: continue
        t=np.concatenate(l)
        if len(t)==28 and 6.4<np.ptp(t[:,:,2])<6.7: pc.append(t.reshape(-1,3).mean(0))
    f=np.mean(pc,0)[:2]-c[:2]; f/=np.linalg.norm(f)
    info[k]=(c[:2],f,len(pc))
print(len(U),'can; so tru',collections.Counter(v[2] for v in info.values()))
# nhom theo huong mat tien + duong thang
lines=[]
for k,(c,f,_) in sorted(info.items()):
    a=np.array([-f[1],f[0]])
    for L in lines:
        if np.dot(L['f'],f)>0.99 and abs((c-L['c'])@L['f'])<3: L['k'].append(k); break
    else: lines.append(dict(f=f,c=c,k=[k]))
for i,L in enumerate(lines):
    a=np.array([-L['f'][1],L['f'][0]])
    ks=sorted(L['k'],key=lambda k:info[k][0]@a); s=np.array([info[k][0]@a for k in ks])
    print(i,len(ks),'f',L['f'].round(2),'c',L['c'].round(0),'buoc',np.diff(s).round(2).tolist())
pickle.dump((info,[L['k'] for L in lines],[L['f'] for L in lines]),open('lines.pkl','wb'))
