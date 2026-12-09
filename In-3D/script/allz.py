import pickle,numpy as np,trimesh,subprocess,re,sys,shapely
from solid import section,groups
from shapely.geometry import LineString
S=pickle.load(open('solid.pkl','rb'))
def paths(g):
    x=y=e=0.0; cz=0; rel=False; R={}
    for l in open(g):
        if l.startswith('M83'): rel=True
        if l.startswith('G92') and 'E' in l: e=0
        if not l.startswith(('G0 ','G1 ')): continue
        d={k:float(v) for k,v in re.findall(r'([XYZE])(-?[\d.]+)',l.split(';')[0])}
        nx,ny=d.get('X',x),d.get('Y',y); cz=d.get('Z',cz)
        if 'E' in d:
            de=d['E'] if rel else d['E']-e; e=0 if rel else d['E']
            if de>0 and (nx!=x or ny!=y): R.setdefault(round(cz,2),[]).append(((x,y),(nx,ny)))
        x,y=nx,ny
    return R
for name,m in S.items():
    H=-m.bounds[0][2]; mm=m.copy(); mm.apply_translation([0,0,H]); mm.export(name+'6.stl')
    subprocess.run(['prusa-slicer','--export-gcode','--nozzle-diameter','0.4','--layer-height','0.16','--first-layer-height','0.2','--perimeters','2','--fill-density','3%','--skirts','0','--center','128,128','--perimeter-generator','arachne','--min-bead-width','75%','--min-feature-size','25%','-o',name+'6.gcode',name+'6.stl'],check=True,capture_output=True)
    off=np.array([128,128])-m.bounds.mean(0)[:2]
    R=paths(name+'6.gcode'); T=mm.triangles; G=np.concatenate(groups(name))+[0,0,H]
    Z=sorted(z for z in R if z<=mm.bounds[1][2]+0.2); worst=[]; tot=miss=0; allm=[]
    prev=0
    for z in Z:
        mid=(prev+z)/2; prev=z
        B=section(T,mid)
        if not len(B): continue
        tree=shapely.STRtree([LineString(np.array(s)-off) for s in R[z]])
        n=np.maximum((np.linalg.norm(B[:,1]-B[:,0],axis=1)/0.2).astype(int),1)
        P=np.concatenate([B[i,0]+(B[i,1]-B[i,0])*((np.arange(k)+.5)/k)[:,None] for i,k in enumerate(n)])
        w=np.repeat(np.linalg.norm(B[:,1]-B[:,0],axis=1)/n,n)
        idx,d=tree.query_nearest(shapely.points(P),return_distance=True,all_matches=False)
        bad=d>0.4; tot+=w.sum(); miss+=w[bad].sum(); worst.append((float(w[bad].sum()),z)); 
    worst.sort(reverse=True)
    print(name,'lop',len(Z),'/ 101 | vien khong co duong in: %.3f%%'%(100*miss/tot),'| te nhat (mm, cao):',[(round(a,1),b) for a,b in worst[:4]],flush=True)
