from shapely.geometry import Polygon
import pickle,numpy as np,re,trimesh,collections,json
from scipy.spatial import cKDTree
sel=pickle.load(open('sel.pkl','rb')); info,lines,fs=pickle.load(open('lines.pkl','rb'))
exec(open('/tmp/p4/a.py').read())
out,_,_=load('/tmp/p4/in_3D_NHI_v4_tra_luoi_goc.3mf')
old={}
for n,m in out:
    if n.startswith('M') and n not in old:
        v=m.vertices-m.bounds.mean(0); old[n]=trimesh.Trimesh(v,m.faces,process=False)
def dedup(t):
    k=np.round(t,4); k=np.array([sorted(map(tuple,tri)) for tri in k]).reshape(len(t),-1)
    _,i=np.unique(k,axis=0,return_index=True); return t[np.sort(i)]
unit=collections.defaultdict(list); parts=collections.defaultdict(list); cum=collections.defaultdict(list); bx=[]
for p,m,t in sel:
    g=p[1]
    if (g,p[2] if len(p)>2 else '') in info:
        unit[(g,p[2])].append(t); parts[(g,p[2],'/'.join(p[3:]))].append(t)
    elif g=='In3D_tru_lam_day': bx.append(t)
    elif g=='instance_2404': cum['cong'].append(t); parts[('c',g,'/'.join(p[2:]))].append(t)
    elif g.startswith('Cụm'):
        j=[x for x in p if x.startswith('Căn_')]
        k='trong' if j and j[0].startswith('Căn_trong') else 'cong'
        cum[k].append(t)
def box_for(t,body):
    P=t.reshape(-1,3)
    mm=trimesh.Trimesh(P,np.arange(len(P)).reshape(-1,3),process=False)
    L=trimesh.intersections.mesh_plane(mm,[0,0,1],[0,0,6.0])[:,:,:2]
    d=L[:,1]-L[:,0]; l=np.linalg.norm(d,axis=1); u=d[l.argmax()]/l.max(); v=np.array([-u[1],u[0]])
    c=L.reshape(-1,2).mean(0)
    if (body-c)@u<0: u=-u
    if (body-c)@v<0: v=-v
    Q=L.reshape(-1,2); a=Q@u; b=Q@v
    base=[u*x+v*y for x,y in ((a.min(),b.min()-.04),(a.max()+.10,b.min()-.04),(a.max()+.10,max(b.max(),b.min()+.46)),(a.min(),max(b.max(),b.min()+.46)))]
    V=np.array([[*q,z] for z in (P[:,2].min(),P[:,2].max()) for q in base])
    return trimesh.convex.convex_hull(V)
# cac day thang
rows=[]
for ks,f in zip(lines,fs):
    a=np.array([-f[1],f[0]]); ks=sorted(ks,key=lambda k:info[k][0]@a)
    cut=[0]+[i+1 for i,d in enumerate(np.diff([info[k][0]@a for k in ks])) if d>7]+[len(ks)]
    rows+=[ks[i:j] for i,j in zip(cut,cut[1:])]
print('day:',[len(r) for r in rows])
def row_mesh(r):
    T=dedup(np.concatenate([np.concatenate(unit[k]) for k in r])); B=[]
    for k in r:
        U=np.concatenate(unit[k]).reshape(-1,3); body=((U.max(0)+U.min(0))/2)[:2]
        for kk,l in parts.items():
            if kk[:2]==k:
                t=np.concatenate(l)
                if len(t)==28 and 6.4<np.ptp(t[:,:,2])<6.7: B.append(box_for(t,body))
    return T,B
def fit(T,O):
    P=T.reshape(-1,3); sub=P[::7]
    best=None
    tree=cKDTree(O.vertices)
    # huong canh dai
    ang=lambda X: min((np.ptp(X@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]),axis=0).prod(),a) for a in np.radians(np.arange(0,180,.05)))[1]
    a0=ang(sub[:,:2]); a1=ang(O.vertices[::7,:2])
    for k in range(4):
        th=a0-a1+k*np.pi/2
        for dth in (th, -th):
            R=np.array([[np.cos(dth),-np.sin(dth),0],[np.sin(dth),np.cos(dth),0],[0,0,1]])
            Q=P@R.T; c=(Q.max(0)+Q.min(0))/2
            d=tree.query((Q-c)[::7])[0]; e=np.percentile(d,90)
            if best is None or e<best[0]: best=(e,R,c,dth)
    th0=best[3]
    for dth in th0+np.radians(np.arange(-4,4.01,.05)):
        R=np.array([[np.cos(dth),-np.sin(dth),0],[np.sin(dth),np.cos(dth),0],[0,0,1]])
        Q=P@R.T; c=(Q.max(0)+Q.min(0))/2
        e=np.percentile(tree.query((Q-c)[::7])[0],75)
        if dth==th0+np.radians(-4) or e<bst: bst,bR,bc=e,R,c
    return bst,bR,bc
res={}
M={}
cand=[row_mesh(r) for r in rows]
for name in ('M03_9can','M04_9can','M03_9can_B'):
    n=9 if name!='M03_9can_B' else 8
    sc=[(fit(cand[i][0],old[name]),i) for i,r in enumerate(rows) if len(r)==n]
    (e,R,c),i=min(sc,key=lambda x:x[0][0])
    M[name]=(cand[i][0],cand[i][1],R,c,e)
for name,k in (('M05_7can','cong'),('M06_3can','trong')):
    T=dedup(np.concatenate(cum[k])); e,R,c=fit(T,old[name]); M[name]=(T,[],R,c,e)
# tru cum: 20 khoi Phuc da dung trong SketchUp
BX=np.concatenate(bx); BX=dedup(BX)
mb=trimesh.Trimesh(BX.reshape(-1,3),np.arange(len(BX)*3).reshape(-1,3),process=False); mb.merge_vertices(digits_vertex=3)
comps=mb.split(only_watertight=False); print('khoi tru cum',len(comps))
Tc={k:cKDTree(M[k][0].reshape(-1,3)) for k in ('M05_7can','M06_3can')}
for b in comps:
    k=min(Tc,key=lambda k:Tc[k].query(b.vertices)[0].mean())
    M[k][1].append(trimesh.convex.convex_hull(b.vertices))
FINAL={}; RC={}
for name,(T,B,R,c,e) in M.items():
    P=T.reshape(-1,3)@R.T-c
    m=trimesh.Trimesh(P,np.arange(len(P)).reshape(-1,3),process=False); m.merge_vertices(digits_vertex=4); m.update_faces(m.nondegenerate_faces()); m.remove_unreferenced_vertices()
    b=trimesh.util.concatenate(B); bm=trimesh.Trimesh(b.vertices@R.T-c,b.faces,process=False)
    zlo=m.bounds[0][2]
    # keo dai dau phia nha them 0,3 mm de chac chan an vao tuong
    ext=[]
    for bx in bm.split(only_watertight=False):
        V=bx.vertices.copy(); H=trimesh.convex.convex_hull(V[:,:] ).vertices
        xy=np.unique(V[:,:2].round(4),axis=0)
        h=Polygon(xy).convex_hull.exterior.coords
        E=np.diff(np.array(h),axis=0); l=np.linalg.norm(E,axis=1); u=E[l.argmax()]/l.max()
        c=V[:,:2].mean(0)
        if (m.vertices[:,:2].mean(0)-c)@u<0: u=-u
        far=(V[:,:2]-c)@u>0.2
        V[far,:2]+=u*0.3
        ext.append(trimesh.convex.convex_hull(V))
    bm=trimesh.util.concatenate(ext)
    FINAL[name]=(m,bm); RC[name]=(R,c)
    o=old[name]
    print(f'{name}: lech 90% {e:.3f} mm | cu {o.extents.round(2)} moi {m.extents.round(2)} | tru {len(B)} | zmin {zlo:.2f} cu {o.bounds[0][2]:.2f}')
    z=P[:,2]; print('    dinh o day:', {round(float(h),2):int((np.abs(z-h)<.005).sum()) for h in np.unique(z.round(2))[:5]})
pickle.dump(FINAL,open('final.pkl','wb'))
SRC={}
for nm_ in ('M03_9can','M04_9can','M03_9can_B'):
    n=9 if nm_!='M03_9can_B' else 8
    sc=[(np.abs(cand[i][0]-M[nm_][0]).sum() if cand[i][0].shape==M[nm_][0].shape else 1e18,i) for i in range(len(rows))]
    SRC[nm_]=rows[min(sc)[1]]
pickle.dump((RC,SRC),open('rc.pkl','wb'))
from trimesh.proximity import closest_point
for name,(m,bm) in FINAL.items():
    o=old[name]
    a=cKDTree(m.vertices).query(o.vertices)[0]; b=cKDTree(o.vertices).query(m.vertices)[0]
    print(name,'cu->moi >0.05: %.2f%% max %.2f | moi->cu >0.05: %.2f%% max %.2f'%(100*(a>.05).mean(),a.max(),100*(b>.05).mean(),b.max()))
