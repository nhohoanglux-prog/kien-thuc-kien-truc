import pickle,numpy as np,trimesh,collections,sys,time
from shapely.geometry import LineString,Polygon,MultiPolygon,Point
from shapely.ops import unary_union,polygonize
import manifold3d as mf
import shapely
from scipy.spatial import cKDTree
sel=pickle.load(open('sel.pkl','rb')); RC,SRC=pickle.load(open('rc.pkl','rb')); FINAL=pickle.load(open('final.pkl','rb'))
def groups(name):
    G=collections.defaultdict(list)
    for p,m,t in sel:
        g=p[1]
        if name in SRC:
            if len(p)>2 and (g,p[2]) in SRC[name]: G[tuple(p[1:])].append(t)
        else:
            want='Căn_trong' if name=='M06_3can' else None
            if g=='instance_2404' and name=='M05_7can': G[tuple(p[1:])].append(t)
            elif g.startswith('Cụm'):
                inner=any(x.startswith('Căn_trong') for x in p)
                if inner==(name=='M06_3can'): G[tuple(p[1:])].append(t)
    R=RC[name][0]
    Q=np.concatenate([t for l in G.values() for t in l]).reshape(-1,3)@R.T
    c=(Q.max(0)+Q.min(0))/2
    out=[]
    for k,l in G.items():
        t=np.concatenate(l)@R.T-c
        if np.ptp(t.reshape(-1,3),axis=0).max()<0.4: continue   # phu kien 0,1 mm
        out.append(t)
    return out
def section(t,z):
    d=t[:,:,2]-z; S=d>0; idx=np.where(S.any(1)&(~S).any(1))[0]
    segs=[]
    for i in idx:
        pts=[]
        for a,b in ((0,1),(1,2),(2,0)):
            if S[i,a]!=S[i,b]:
                f=d[i,a]/(d[i,a]-d[i,b]); pts.append(t[i,a,:2]+f*(t[i,b,:2]-t[i,a,:2]))
        segs.append(pts)
    return np.array(segs).reshape(-1,2,2)
def fill(segs):
    if len(segs)==0: return []
    P=np.round(segs/0.01).astype(np.int64)
    uniq={}
    for a,b in P:
        a,b=tuple(a),tuple(b)
        if a!=b: uniq[tuple(sorted((a,b)))]=1
    E=list(uniq)
    deg=collections.Counter(p for e in E for p in e)
    dang=[p for p,v in deg.items() if v==1]
    # noi cac dau ho gan nhau nhat
    if len(dang)>1:
        D=np.array(dang,float); T=cKDTree(D)
        pr=T.query_pairs(400,output_type='ndarray')   # toi da 4 mm
        used=set()
        if len(pr):
            for i,j in pr[np.argsort(np.linalg.norm(D[pr[:,0]]-D[pr[:,1]],axis=1))]:
                if i in used or j in used: continue
                used|={i,j}; E.append(tuple(sorted((dang[i],dang[j]))))
    if not E: return []
    L=[LineString([(a[0]*.01,a[1]*.01),(b[0]*.01,b[1]*.01)]) for a,b in E]
    faces=list(polygonize(unary_union(L)))
    A=np.array([[a,b] for a,b in E],float)*.01
    res=[]
    for f in faces:
        if f.area<0.002: continue
        q=np.array(f.representative_point().coords[0])
        vote=0
        for ang in (0.113,1.27,2.51,3.77,5.03):
            u=np.array([np.cos(ang),np.sin(ang)]); n=np.array([-u[1],u[0]])
            s0=(A[:,0]-q)@n; s1=(A[:,1]-q)@n
            cr=(s0>0)!=(s1>0)
            x=A[cr,0]+(A[cr,1]-A[cr,0])*(s0[cr]/(s0[cr]-s1[cr]))[:,None]
            vote+=int(((x-q)@u>0).sum())%2
        if vote>=3: res.append(f)
    return res
def solid(name,verbose=False):
    G=groups(name); boxes=[b for b in FINAL[name][1].split(only_watertight=False)]
    zlo=min(t[:,:,2].min() for t in G); zhi=max(t[:,:,2].max() for t in G)
    zs=[zlo,zlo+0.2]
    while zs[-1]<zhi-1e-3: zs.append(min(zs[-1]+0.16,zhi))
    boxP=[(Polygon(b.vertices[:,:2]).convex_hull,b.bounds[0][2],b.bounds[1][2]) for b in boxes]
    slabs=[]; TALL=np.concatenate(G)
    for z0,z1 in zip(zs,zs[1:]):
        z=(z0+z1)/2+1.3e-4; polys=[]
        for t in G:
            if t[:,:,2].min()<z<t[:,:,2].max(): polys+=fill(section(t,z))
        polys+=[p for p,a,b in boxP if a<z<b]
        U=unary_union([p.buffer(0.012,join_style=2,mitre_limit=2) for p in polys]).simplify(0.006)
        # tuong ho / mat don khong tao duoc vung kin: lam day thanh net 0,44 mm
        S=section(TALL,z)
        if len(S):
            n=np.maximum((np.linalg.norm(S[:,1]-S[:,0],axis=1)/0.1).astype(int),1)
            A=np.repeat(S[:,0],n,0); D=np.repeat((S[:,1]-S[:,0])/n[:,None],n,0)
            k=np.concatenate([np.arange(i) for i in n])[:,None]
            a=A+D*k; b=a+D
            mid=shapely.points((a+b)/2)
            shapely.prepare(U)
            miss=(shapely.distance(U,mid)>0.05) if not U.is_empty else np.ones(len(a),bool)
            if miss.any():
                L=unary_union([LineString([p,q]) for p,q in zip(a[miss].round(3),b[miss].round(3))])
                U=unary_union([U,L.buffer(0.22,join_style=2,cap_style=3,mitre_limit=2)]).simplify(0.006)
        # lam day moi cho mong hon 0,42 mm de dau phun 0,4 in duoc
        if not U.is_empty:
            thin=U.difference(U.buffer(-0.21,join_style=2).buffer(0.215,join_style=2))
            tp=[g for g in getattr(thin,'geoms',[thin]) if g.geom_type=='Polygon' and g.area>0.015]
            if tp: U=unary_union([U]+[g.buffer(0.17,join_style=2,mitre_limit=2) for g in tp]).simplify(0.006)
        slabs.append((z0,z1,U))
    parts=[]
    for z0,z1,U in slabs:
        for g in (U.geoms if hasattr(U,'geoms') else [U]):
            if g.is_empty or g.area<0.02: continue
            rings=[np.array(g.exterior.coords[:-1])]+[np.array(r.coords[:-1]) for r in g.interiors if Polygon(r).area>0.02]
            cs=mf.CrossSection([r.tolist() for r in rings],mf.FillRule.EvenOdd)
            parts.append(cs.extrude(z1-z0+0.0005).translate((0,0,z0)))
    U=mf.Manifold.batch_boolean(parts,mf.OpType.Add)
    mm=U.to_mesh()
    m=trimesh.Trimesh(np.array(mm.vert_properties)[:,:3],np.array(mm.tri_verts),process=False)
    return m,slabs
if __name__=='__main__':
    OUT={}
    for name in FINAL:
        t0=time.time(); m,sl=solid(name)
        n=len(m.split(only_watertight=False))
        OUT[name]=m
        print(name,'tam giac',len(m.faces),'kin',m.is_watertight,m.is_winding_consistent,'khoi roi',n,'ext',m.extents.round(2),'cu',FINAL[name][0].extents.round(2),int(time.time()-t0),'s',flush=True)
        pickle.dump(OUT,open('solid.pkl','wb'))
