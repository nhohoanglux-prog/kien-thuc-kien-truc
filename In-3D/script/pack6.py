import pickle,numpy as np,zipfile,re,xml.dom.minidom,trimesh
S=pickle.load(open('solid.pkl','rb'))
src=zipfile.ZipFile('/tmp/p4/in_3D_NHI_v4_tra_luoi_goc.3mf')
s=src.read('3D/3dmodel.model').decode(); ms=src.read('Metadata/model_settings.config').decode()
nm=dict(re.findall(r'<object id="(\d+)">\s*<metadata key="name" value="([^"]*)"',ms))
new={}
for oid,name in nm.items():
    if name not in S: continue
    blk=re.search(r'<object id="%s" [^>]*>.*?</object>'%oid,s,re.S).group(0)
    path=re.search(r'<component p:path="([^"]*)"',blk).group(1).lstrip('/')
    m=S[name]
    if path not in new:
        t=src.read(path).decode(); assert t.count('<mesh>')==1
        mesh='<mesh>\n<vertices>\n'+''.join(f'<vertex x="{a:.6f}" y="{b:.6f}" z="{c:.6f}"/>\n' for a,b,c in m.vertices)+'</vertices>\n<triangles>\n'+''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>\n' for a,b,c in m.faces)+'</triangles>\n</mesh>'
        new[path]=re.sub(r'<mesh>.*</mesh>',lambda _:mesh,t,flags=re.S)
    mb=re.search(r'<object id="%s">.*?</object>'%oid,ms,re.S).group(0)
    mb2=re.sub(r'face_count="\d+"',f'face_count="{len(m.faces)}"',mb)
    mb2=re.sub(r'(edges_fixed|degenerate_facets|facets_removed|facets_reversed|backwards_edges)="\d+"',r'\1="0"',mb2)
    ms=ms.replace(mb,mb2)
OUT='In3D_NHI_v6_khoi_kin_1-1000.3mf'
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
L,j,_=load(OUT)
print(len(L),{k:j.get(k) for k in ('wall_generator','enable_support','brim_type','layer_height','sparse_infill_density','printer_model')})
bad=[]; 
for n,m in L:
    c=m.copy(); c.merge_vertices(digits_vertex=5)
    e=np.sort(c.edges_sorted,axis=0); _,cnt=np.unique(c.edges_sorted,axis=0,return_counts=True)
    if (cnt!=2).any() or not c.is_winding_consistent: bad.append((n,int((cnt==1).sum()),int((cnt>2).sum()),c.is_winding_consistent))
print('mieng loi luoi (ten, canh ho, canh non-manifold):',len(bad),sorted(set(bad)))
bb=np.array([m.bounds for _,m in L])
def gap(a,b): return max(max(b[0][i]-a[1][i],a[0][i]-b[1][i]) for i in (0,1))
G=[gap(bb[i],bb[k]) for i in range(len(bb)) for k in range(i)]
print('khe nho nhat giua 2 mieng',round(float(min(G)),2),'zmin',bb[:,0,2].min().round(3),bb[:,0,2].max().round(3),'xy',bb[:,0,:2].min(0).round(1),bb[:,1,:2].max(0).round(1))
pickle.dump(L,open('L6.pkl','wb'))
