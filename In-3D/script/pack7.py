import pickle,numpy as np,zipfile,re,xml.dom.minidom,trimesh
m=pickle.load(open('/tmp/p10/villa.pkl','rb'))[0]
src=zipfile.ZipFile('/tmp/p9/In3D_NHI_v6_khoi_kin_1-1000.3mf')
s=src.read('3D/3dmodel.model').decode(); ms=src.read('Metadata/model_settings.config').decode()
nm=dict(re.findall(r'<object id="(\d+)">\s*<metadata key="name" value="([^"]*)"',ms))
new={}; cnt=0
mesh='<mesh>\n<vertices>\n'+''.join(f'<vertex x="{a:.6f}" y="{b:.6f}" z="{c:.6f}"/>\n' for a,b,c in m.vertices)+'</vertices>\n<triangles>\n'+''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>\n' for a,b,c in m.faces)+'</triangles>\n</mesh>'
for oid,name in nm.items():
    if name!='BT81': continue
    cnt+=1
    blk=re.search(r'<object id="%s" [^>]*>.*?</object>'%oid,s,re.S).group(0)
    path=re.search(r'<component p:path="([^"]*)"',blk).group(1).lstrip('/')
    if path not in new:
        t=src.read(path).decode(); assert t.count('<mesh>')==1
        new[path]=re.sub(r'<mesh>.*</mesh>',lambda _:mesh,t,flags=re.S)
    mb=re.search(r'<object id="%s">.*?</object>'%oid,ms,re.S).group(0)
    ms=ms.replace(mb,re.sub(r'face_count="\d+"',f'face_count="{len(m.faces)}"',mb))
print('biet thu',cnt,'file luoi',len(new))
OUT='/tmp/p10/In3D_NHI_v7_biet_thu_moi_1-1000.3mf'
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as o:
    for it in src.infolist():
        f=it.filename; b=src.read(f)
        if f in new: b=new[f].encode()
        elif f=='Metadata/model_settings.config': b=ms.encode()
        o.writestr(f,b)
z=zipfile.ZipFile(OUT); print(z.testzip())
for f in z.namelist():
    if f.endswith(('.model','.rels','model_settings.config')): xml.dom.minidom.parseString(z.read(f))
exec(open('/tmp/p4/a.py').read())
L,j,_=load(OUT); L6,_,_=load('/tmp/p9/In3D_NHI_v6_khoi_kin_1-1000.3mf')
same=all(len(a[1].faces)==len(b[1].faces) and np.allclose(a[1].vertices,b[1].vertices) for a,b in zip(L,L6) if a[0]!='BT81')
print('lien ke giu nguyen v6:',same)
bad=0
for n,mm in L:
    c=trimesh.Trimesh(mm.vertices.round(5),mm.faces,process=False); c.merge_vertices(digits_vertex=5)
    _,k=np.unique(c.edges_sorted,axis=0,return_counts=True); bad+=bool((k!=2).any() or not c.is_winding_consistent)
bb=np.array([mm.bounds for _,mm in L])
def gap(a,b): return max(max(b[0][i]-a[1][i],a[0][i]-b[1][i]) for i in (0,1))
G=[gap(bb[i],bb[k]) for i in range(len(bb)) for k in range(i)]
print('mieng',len(L),'loi luoi',bad,'khe nho nhat',round(float(min(G)),2),'zmin',bb[:,0,2].min().round(3),bb[:,0,2].max().round(3),'xy',bb[:,0,:2].min(0).round(1),bb[:,1,:2].max(0).round(1))
print({k:j.get(k) for k in ('wall_generator','enable_support','brim_type','brim_width','layer_height','printable_area')})
