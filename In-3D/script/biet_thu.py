import sys,os,pickle,numpy as np,trimesh,collections
os.chdir('/tmp/p9'); sys.path.insert(0,'/tmp/p9')
import solid as S, fix
from scipy.spatial import cKDTree
exec(open('/tmp/p4/a.py').read())
L,_,_=load('/tmp/p9/In3D_NHI_v6_khoi_kin_1-1000.3mf')
old=[m for n,m in L if n=='BT81'][0]; old=trimesh.Trimesh(old.vertices-old.bounds.mean(0),old.faces,process=False)
D=pickle.load(open('/tmp/p10/d.pkl','rb'))
G=collections.defaultdict(list)
for p,m,t in D['tris']:
    if len(p)>2 and p[1]=='BT_-_nha_mau' and p[2]=='instance_107': G[tuple(p[1:])].append(t)
G=[np.concatenate(v) for v in G.values()]
A=np.concatenate(G).reshape(-1,3)
tree=cKDTree(old.sample(60000))
best=None
for k in range(4):
  for mir in (1,-1):
    a=k*np.pi/2; R=np.round([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])@np.diag([mir,1,1])
    Q=A@R.T; c=(Q.max(0)+Q.min(0))/2
    if abs(np.ptp(Q[:,0])-old.extents[0])>0.1: continue
    ob=old.sample(60000); d=cKDTree(Q-c).query(ob)[0]; d2=tree.query(Q-c)[0]
    sc=(d<0.15).mean()+(d2<0.15).mean()
    print('xoay',k*90,'lat' if mir<0 else '','diem %.3f'%sc,'cu-gan-moi %.2f'%(d<0.15).mean())
    if best is None or sc>best[0]: best=(sc,R,c,mir)
R,c,mir=best[1],best[2],best[3]
print('chon lat',mir)
G=[(t@R.T-c)[:,::mir] for t in G]
print('nhom',len(G),'kich thuoc',np.ptp(np.concatenate(G).reshape(-1,3),axis=0).round(3),'cu',old.extents.round(3))
G=[t for t in G if np.ptp(t.reshape(-1,3),axis=0).max()>=0.4]
class N:
    def split(self,**k): return []
S.groups=lambda n:G; S.FINAL={'BT81':(None,N())}
m,sl=S.solid('BT81')
def post(g):   # cot dung rieng hoac chi cham goc: dua ve khoang 0,7 mm
    from shapely.ops import unary_union
    inner=g.buffer(-0.04,join_style=2)
    add=[]
    for q in getattr(inner,'geoms',[inner]):
        if q.is_empty or q.area>0.6 or not q.buffer(-0.27).is_empty: continue
        x0,y0,x1,y1=q.bounds; w=min(x1-x0,y1-y0)+0.08
        if max(x1-x0,y1-y0)<0.25: continue
        add.append(q.buffer(0.04+max((0.7-w)/2,0),join_style=2,mitre_limit=2))
    return unary_union([g]+add) if add else g
fix.POST=post
for j,ov,simp in ((0.002,0,0.004),(0.002,0.002,0.006),(0.003,0.002,0.01),(0.004,0.004,0.015)):
    o,n=fix.build(sl,j,ov,simp); e=fix.nm(o)
    if e==(0,0) and o.is_watertight: break
print('BT81 loi luoi',e,'kin',o.is_watertight,o.is_winding_consistent,'so khoi',n,len(o.faces),o.bounds.round(2).tolist())
pickle.dump((o,sl,G),open('/tmp/p10/villa.pkl','wb'))
