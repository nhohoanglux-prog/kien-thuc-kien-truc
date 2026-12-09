import pickle,numpy as np,trimesh,sys
import manifold3d as mf
from shapely.geometry import Polygon
from shapely.ops import unary_union
def nm(m):
    c=trimesh.Trimesh(m.vertices.round(5),m.faces,process=False); c.merge_vertices(digits_vertex=5)
    _,n=np.unique(c.edges_sorted,axis=0,return_counts=True); return int((n==1).sum()),int((n>2).sum())
def POST(g):
    return g.buffer(0.18,join_style=2,mitre_limit=2) if (g.area<1.0 and g.buffer(-0.36).is_empty) else g
def build(sl,j,ov,simp):
    parts=[]
    for i,(z0,z1,U) in enumerate(sl):
        # dong khe toc giua 2 can; cot dung rieng qua nho thi no ra >=0,8 mm de may in duoc
        U=U.buffer(0.04,join_style=2,mitre_limit=2).buffer(-0.04,join_style=2,mitre_limit=2)
        gs=[g for g in getattr(U,'geoms',[U]) if not g.is_empty]
        gs=[POST(g) for g in gs]
        U=unary_union(gs)
        U=U.buffer(0.003+j*(i%3),join_style=2,mitre_limit=2).buffer(-0.001,join_style=2,mitre_limit=2).simplify(0.002)
        for g in getattr(U,'geoms',[U]):
            if g.is_empty or g.area<0.02: continue
            # bo vong trong: lap hoc kin ngay tren tung lop khong lam, giu nguyen
            rings=[np.array(g.exterior.coords[:-1])]+[np.array(r.coords[:-1]) for r in g.interiors if Polygon(r).area>0.02]
            parts.append(mf.CrossSection([r.tolist() for r in rings],mf.FillRule.EvenOdd).extrude(z1-z0+ov).translate((0,0,z0)))
    U=mf.Manifold.batch_boolean(parts,mf.OpType.Add)
    if simp: U=U.simplify(simp)
    # lap cac hoc kin
    pos=[c for c in U.decompose() if c.volume()>0.5]
    out=[]
    for c in pos:
        mm=c.to_mesh(); m=trimesh.Trimesh(np.array(mm.vert_properties)[:,:3],np.array(mm.tri_verts),process=False)
        sh=m.split(only_watertight=False); out+=[k for k in sh if k.volume>0]
    return trimesh.util.concatenate(out) if len(out)>1 else out[0], len(out)
if __name__=='__main__':
    m,sl=pickle.load(open('s_M06_3can.pkl','rb'))
    for j,ov,simp in ((0,0.0005,0),(0,0,0),(0,0,0.004),(0.002,0,0.004),(0.002,0.01,0.006),(0.003,0.002,0.01)):
        o,n=build(sl,j,ov,simp); print(j,ov,simp,'->',nm(o),'kin',o.is_watertight,n)
