"""Thay luoi 81 biet thu (2 tang) trong 3MF v7 bang biet thu 3 tang, giu nguyen vi tri, setting, ban 1 lien ke.
[Claude, 09.12.2026] Dung:  python3 pack_3tang.py <v7.3mf> <ra.3mf>
Cac biet thu dung CHUNG mot file luoi (object_97.model), tam luoi o goc toa do, day o z = -3,775 mm."""
import sys,re,zipfile,xml.dom.minidom,numpy as np,trimesh
sys.path.insert(0,__file__.rsplit('/',1)[0])
from biet_thu_3tang import build_ok,edges_bad
SRC,OUT=sys.argv[1],sys.argv[2]
src=zipfile.ZipFile(SRC)
s=src.read('3D/3dmodel.model').decode(); ms=src.read('Metadata/model_settings.config').decode()
nm=dict(re.findall(r'<object id="(\d+)">\s*<metadata key="name" value="([^"]*)"',ms))
bt=[o for o,n in nm.items() if n.startswith('BT')]
paths=set()
for oid in bt:
    blk=re.search(r'<object id="%s" [^>]*>.*?</object>'%oid,s,re.S).group(0)
    paths|={p.lstrip('/') for p in re.findall(r'<component p:path="([^"]*)"',blk)}
assert len(paths)==1, paths               # 81 biet thu phai dung chung 1 luoi
path=paths.pop(); t=src.read(path).decode(); assert t.count('<mesh>')==1
v=np.array(re.findall(r'<vertex x="([^"]*)" y="([^"]*)" z="([^"]*)"',t),float)
f=np.array(re.findall(r'<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"',t),int)
local=trimesh.Trimesh(v,f,process=False); zmin=local.bounds[0][2]
new,H=build_ok(local)                        # build dua day ve z=0, giu nguyen x,y
new.apply_translation([0,0,zmin])         # tra day ve dung cao do cu: dat len ban in khong doi
assert abs(new.bounds[0][2]-zmin)<1e-6 and np.allclose(new.bounds[:,:2],local.bounds[:,:2],atol=0.02)
mesh='<mesh>\n<vertices>\n'+''.join(f'<vertex x="{a:.6f}" y="{b:.6f}" z="{c:.6f}"/>\n' for a,b,c in new.vertices)+'</vertices>\n<triangles>\n'+''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>\n' for a,b,c in new.faces)+'</triangles>\n</mesh>'
t2=re.sub(r'<mesh>.*</mesh>',lambda _:mesh,t,flags=re.S)
for oid in bt:
    mb=re.search(r'<object id="%s">.*?</object>'%oid,ms,re.S).group(0)
    ms=ms.replace(mb,re.sub(r'face_count="\d+"',f'face_count="{len(new.faces)}"',mb))
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as o:
    for it in src.infolist():
        b=src.read(it.filename)
        if it.filename==path: b=t2.encode()
        elif it.filename=='Metadata/model_settings.config': b=ms.encode()
        o.writestr(it.filename,b)
z=zipfile.ZipFile(OUT); assert z.testzip() is None
for n in z.namelist():
    if n.endswith(('.model','.rels','model_settings.config')): xml.dom.minidom.parseString(z.read(n))
print('biet thu',len(bt),'| mat luoi',len(local.faces),'->',len(new.faces),'| cao',round(local.extents[2],2),'->',round(new.extents[2],2),'| them',round(H,2),'mm')
print('loi luoi',edges_bad(new),'kin',new.is_watertight,'the tich',round(local.volume,1),'->',round(new.volume,1))
