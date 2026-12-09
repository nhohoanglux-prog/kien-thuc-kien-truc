import pickle,numpy as np,zipfile,re,uuid,trimesh,xml.dom.minidom
FINAL=pickle.load(open('final.pkl','rb'))
src=zipfile.ZipFile('/tmp/p4/in_3D_NHI_v4_tra_luoi_goc.3mf')
s=src.read('3D/3dmodel.model').decode(); ms=src.read('Metadata/model_settings.config').decode()
nm=dict(re.findall(r'<object id="(\d+)">\s*<metadata key="name" value="([^"]*)"',ms))
newfiles={}; done={}; nid=2001; count={}
for oid,name in nm.items():
    if name not in FINAL: continue
    count[name]=count.get(name,0)+1
    blk=re.search(r'<object id="%s" [^>]*>.*?</object>'%oid,s,re.S).group(0)
    path=re.search(r'<component p:path="([^"]*)"',blk).group(1)
    if path not in done:
        b=FINAL[name][1]
        mx=f'<object id="{nid}" p:UUID="{uuid.uuid4()}" type="model">\n<mesh>\n<vertices>\n'+''.join(f'<vertex x="{a:.6f}" y="{c:.6f}" z="{d:.6f}"/>\n' for a,c,d in b.vertices)+'</vertices>\n<triangles>\n'+''.join(f'<triangle v1="{a}" v2="{c}" v3="{d}"/>\n' for a,c,d in b.faces)+'</triangles>\n</mesh>\n</object>\n'
        t=src.read(path.lstrip('/')).decode(); assert t.count('</resources>')==1
        newfiles[path.lstrip('/')]=t.replace('</resources>',mx+'</resources>')
        done[path]=(nid,len(b.faces)); nid+=1
    pid,nf=done[path]
    comp=f'<component p:path="{path}" objectid="{pid}" p:UUID="{uuid.uuid4()}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>\n   </components>'
    s=s.replace(blk,blk.replace('</components>',comp))
    part=f'''  <part id="{pid}" subtype="normal_part">
      <metadata key="name" value="Tru_lam_day"/>
      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
      <mesh_stat face_count="{nf}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/>
    </part>
  </object>'''
    mb=re.search(r'<object id="%s">.*?</object>'%oid,ms,re.S).group(0)
    ms=ms.replace(mb,mb[:-len('</object>')]+part)
OUT='In3D_NHI_v5_tru_day_1-1000.3mf'
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as o:
    for it in src.infolist():
        f=it.filename; b=src.read(f)
        if f in newfiles: b=newfiles[f].encode()
        elif f=='3D/3dmodel.model': b=s.encode()
        elif f=='Metadata/model_settings.config': b=ms.encode()
        o.writestr(f,b)
z=zipfile.ZipFile(OUT); print(z.testzip())
for f in z.namelist():
    if f.endswith(('.model','.rels','model_settings.config')): xml.dom.minidom.parseString(z.read(f))
exec(open('/tmp/p4/a.py').read())
L,j,_=load(OUT)
print(count,len(L),{k:j.get(k) for k in ('wall_generator','enable_support','brim_type','min_feature_size','min_bead_width','layer_height','sparse_infill_density','printer_model')})
bb=np.array([m.bounds for _,m in L]); print('zmin',bb[:,0,2].min().round(3),bb[:,0,2].max().round(3))
# chong nhau / ra ngoai ban
def ov(a,b): return all(a[0][i]<b[1][i]-.01 and b[0][i]<a[1][i]-.01 for i in (0,1))
print('cap chong nhau',sum(ov(bb[i],bb[k]) for i in range(len(bb)) for k in range(i)))
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22); F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
pickle.dump([(n,m) for n,m in L],open('L.pkl','wb'))
W=1700; cv=Image.new('RGB',(W,820),'white'); d=ImageDraw.Draw(cv)
plates=[[i for i,(n,m) in enumerate(L) if n.startswith('M')],[i for i,(n,m) in enumerate(L) if n.startswith('BT')]]
label={'M03_9can':'9 căn','M04_9can':'9 căn','M03_9can_B':'8 căn','M05_7can':'cong 7','M06_3can':'3 căn'}
for p,ids in enumerate(plates):
    lo=bb[ids,0,:2].min(0); hi=bb[ids,1,:2].max(0); k=min(800/(hi-lo)[0],720/(hi-lo)[1]); x0=20+p*860
    Q=lambda q:(x0+(q[0]-lo[0])*k, 70+(hi[1]-q[1])*k)
    d.text((x0,15),['Bàn 1: 16 miếng = 126 căn liên kế','Bàn 2: 81 biệt thự (80 + 1 dự phòng)'][p],font=F2,fill='black')
    for n_,i in enumerate(ids):
        n,m=L[i]; t=m.triangles; z=t[:,:,2].mean(1)
        for tri,zz in zip(t[np.argsort(z)][::(1 if p==0 else 12)],np.sort(z)[::(1 if p==0 else 12)]):
            g=int(90+150*(zz/16.2)); d.polygon([Q(v) for v in tri],fill=(g,g,g))
        c=(bb[i,0,:2]+bb[i,1,:2])/2; x,y=Q(c)
        txt=f'{n_+1}' + (f' · {label[n]}' if p==0 else '')
        w=d.textlength(txt,font=F if p==0 else ImageFont.truetype(F.path,14))
        f_=F if p==0 else ImageFont.truetype(F.path,14)
        d.rectangle((x-w/2-4,y-12,x+w/2+4,y+14),fill='white'); d.text((x-w/2,y-11),txt,font=f_,fill=(200,0,0))
cv.save('Ban_xep_v5.png')
