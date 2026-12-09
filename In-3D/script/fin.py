import pickle,numpy as np,trimesh,shapely,manifold3d as mf
from shapely.geometry import Polygon
from shapely.ops import unary_union
from solid import groups,section
S=pickle.load(open('solid.pkl','rb'))
for name,m in S.items():
    M=mf.Manifold(mf.Mesh(vert_properties=np.array(m.vertices,np.float32),tri_verts=np.array(m.faces,np.uint32)))
    z0=m.bounds[0][2]; zs=[z0+0.1]+[z0+0.28+0.16*i for i in range(100)]
    G=np.concatenate(groups(name)); prev=None; fl=[]; tot=lost=0
    for z in zs:
        if z>m.bounds[1][2]: break
        U=Polygon()
        for ring in M.slice(float(z)).to_polygons():
            U=U.symmetric_difference(Polygon(ring).buffer(0))
        B=section(G,z+1.3e-4)
        if len(B):
            P=(B[:,0]+B[:,1])/2; w=np.linalg.norm(B[:,1]-B[:,0],axis=1); shapely.prepare(U)
            d=shapely.distance(U,shapely.points(P)); tot+=w.sum(); lost+=w[d>0.1].sum()
        if prev is not None:
            B2=prev.buffer(0.25)
            for g in getattr(U,'geoms',[U]):
                if g.area>0.05 and not g.intersects(B2): fl.append((round(float(z-z0),2),round(float(g.area),2),np.round(g.centroid.coords[0],1).tolist()))
        prev=U
    print(name,'net mo hinh bi mat %.3f%%'%(100*lost/tot),'| manh lo lung',len(fl),fl[:8],flush=True)
