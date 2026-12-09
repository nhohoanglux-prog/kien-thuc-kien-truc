"""Dung biet thu 3 tang tu biet thu 2 tang trong 3MF v7 (1/1000).
[Claude, 09.12.2026] Cach lam: lay tung lop in (0,2 roi 0,16 mm) cua biet thu v7, NHAN DOI cac lop
cua tang 2 (san + than, lop 16..35, z 2,6..5,8 mm = 3,2 mm = 20 lop), roi dat mai (lop 36..47) len tren.
Chieu cao them dung 3,2 mm = boi cua 0,16 nen khong lech lop in.
Dung:  python3 biet_thu_3tang.py <v7.3mf> <ra.pkl>
Can: trimesh, manifold3d, numpy (khong can SketchUp)."""
import sys,pickle,numpy as np,trimesh,manifold3d as mf
sys.path.insert(0,__file__.rsplit('/',1)[0])
from doc_3mf import load

def CS(c):   # manifold3d moi khong co FillRule; slice() tra vong ngoai nguoc chieu vong trong nen Positive van dung
    return mf.CrossSection(c,mf.FillRule.EvenOdd) if hasattr(mf,'FillRule') else mf.CrossSection(c)
K0,K1=16,35                     # lop dau/cuoi cua module tang 2 (san + than)
def layers(top):
    zs=[0.0,0.2]
    while zs[-1]<top-1e-6: zs.append(round(zs[-1]+0.16,6))
    zs[-1]=top
    return zs                    # bien lop: lop i = [zs[i], zs[i+1]]
def to_M(m):
    return mf.Manifold(mf.Mesh(vert_properties=np.array(m.vertices,np.float32),tri_verts=np.array(m.faces,np.uint32)))
# Cot them de do san tren (khong in support). Toa do tinh tu TAM biet thu (mm in): x0,y0,x1,y1, lop dau, lop cuoi cua chuoi lop MOI.
# Goc ngoai lan can chu L tren san thuong: lop 20..35 la san thuong tang 2 (z 3,24..5,80), lop 40..55 la san thuong tang 3 (z 6,44..9,00).
COT_GOC=[(-4.13,-4.18,-3.33,-3.38,20,35)]
def build(m,ov=0.0005,extra=(K0,K1),simp=0.0,snap=0.001,cols=None):
    m=m.copy(); m.apply_translation([0,0,-m.bounds[0][2]]); M=to_M(m)
    zs=layers(float(m.bounds[1][2])); n=len(zs)-1
    # lam tron toa do moi lop ve luoi `snap` mm: cac lop giong nhau khop tuyet doi, khong sinh canh 1 micromet
    polys=[[np.round(np.asarray(p)/snap)*snap for p in M.slice((zs[i]+zs[i+1])/2).to_polygons()] for i in range(n)]
    order=list(range(n))
    if extra:
        a,b=extra; order=list(range(0,b+1))+list(range(a,b+1))+list(range(b+1,n))
    H=(extra[1]-extra[0]+1)*0.16 if extra else 0
    parts=[]; z=0.0; zb=[0.0]
    for pos,i in enumerate(order):
        h=zs[i+1]-zs[i]
        if polys[i]:
            cs=CS([p.tolist() for p in polys[i]])
            parts.append(cs.extrude(h+ov).translate((0,0,z)))
        z+=h; zb.append(z)
    if cols and extra:
        cx,cy=(m.bounds[0][0]+m.bounds[1][0])/2,(m.bounds[0][1]+m.bounds[1][1])/2
        for x0,y0,x1,y1,j0,j1 in cols:   # cot ngam vao san duoi/tren 0,16 mm de lien khoi
            z0,z1=zb[j0]-0.16,zb[j1+1]+0.16
            parts.append(mf.CrossSection([[(cx+x0,cy+y0),(cx+x1,cy+y0),(cx+x1,cy+y1),(cx+x0,cy+y1)]]).extrude(z1-z0).translate((0,0,z0)))
    U=mf.Manifold.batch_boolean(parts,mf.OpType.Add)
    if simp: U=U.simplify(simp)      # gop dinh gan nhau (< simp mm) de khong con canh non-manifold
    mm=U.to_mesh(); out=trimesh.Trimesh(np.array(mm.vert_properties)[:,:3],np.array(mm.tri_verts),process=False)
    return out,H
def edges_bad(m):
    c=trimesh.Trimesh(m.vertices.round(5),m.faces,process=False); c.merge_vertices(digits_vertex=5)
    _,n=np.unique(c.edges_sorted,axis=0,return_counts=True); return int((n==1).sum()),int((n>2).sum())
def build_ok(m,extra=(K0,K1),cols=COT_GOC):
    """Thu lan luot cac thong so cho toi khi luoi sach: 0 canh ho, 0 canh non-manifold, kin."""
    for ov,simp,snap in ((0.0005,0.0,0.001),(0.0,0.0,0.001),(0.0005,0.002,0.001),(0.0005,0.0,0.002),(0.001,0.004,0.002),(0.002,0.006,0.005),(0.002,0.01,0.01)):
        o,H=build(m,ov=ov,extra=extra,simp=simp,snap=snap,cols=cols if extra else None)
        if edges_bad(o)==(0,0) and o.is_watertight and o.is_winding_consistent: return o,H
    raise SystemExit('Khong dung duoc luoi sach: DUNG, bao Phuc, khong giao file')
if __name__=='__main__':
    L,_,_=load(sys.argv[1]); bt=[m for n,m in L if n.startswith('BT')]
    base=bt[0]
    r2,_=build_ok(base,extra=None)           # doi chung: dung lai 2 tang tu cac lop, so voi v7
    r3,H=build_ok(base)
    for nm,m in (('v7 goc',base),('dung lai 2 tang',r2),('3 tang',r3)):
        print(nm,'cao %.2f'%m.extents[2],'the tich %.1f'%m.volume,'kin',m.is_watertight,'loi luoi',edges_bad(m),'mat',len(m.faces))
    pickle.dump((r3,r2,base),open(sys.argv[2],'wb'))
