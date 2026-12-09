"""Tach file 3MF chi con 81 biet thu, xep san tren 1 ban in (ban 2 cu thanh ban 1), giu nguyen vi tri tuong doi va setting.
[Claude, 09.12.2026] Dung: python3 chi_biet_thu.py <v8.3mf> <ra.3mf>
Ban in thu k (tu 0) nam o x = k*256*1,2 trong 3MF cua Bambu: ban 2 lech 307,2 mm so voi ban 1."""
import sys,re,zipfile,xml.dom.minidom
SRC,OUT=sys.argv[1],sys.argv[2]; PLATE=307.2
z=zipfile.ZipFile(SRC)
s=z.read('3D/3dmodel.model').decode(); ms=z.read('Metadata/model_settings.config').decode(); rels=z.read('3D/_rels/3dmodel.model.rels').decode()
cut=z.read('Metadata/cut_information.xml').decode()
plates=re.findall(r'<plate>.*?</plate>',ms,re.S); assert len(plates)==2
ids=[re.findall(r'key="object_id" value="(\d+)"',p) for p in plates]; drop,keep=ids[0],ids[1]
assert len(drop)==16 and len(keep)==81
# 1) model_settings: bo ban 1 + object lien ke + assemble cua chung; ban 2 thanh ban 1
ms=ms.replace(plates[0],'')
p2=plates[1].replace('value="2"/>','value="1"/>',1).replace('_2.png','_1.png')
assert 'plater_id" value="1"' in p2; ms=ms.replace(plates[1],p2)
for i in drop:
    ms=re.sub(r'\s*<object id="%s">.*?</object>'%i,'',ms,count=1,flags=re.S)
    ms=re.sub(r'\s*<assemble_item object_id="%s" [^>]*/>'%i,'',ms)
# 2) 3dmodel.model: bo item + object lien ke; doi toa do ban 2 ve ban 1
used=set()
for i in drop:
    blk=re.search(r'\s*<object id="%s" [^>]*>.*?</object>'%i,s,re.S).group(0); used|=set(re.findall(r'p:path="([^"]*)"',blk))
    s=s.replace(blk,'',1); s=re.sub(r'\s*<item objectid="%s" [^>]*/>'%i,'',s)
def shift(m):
    t=m.group(2).split(); t[9]='%.7g'%(float(t[9])-PLATE); return m.group(1)+' '.join(t)+m.group(3)
s=re.sub(r'(<item objectid="\d+" [^>]*?transform=")([^"]*)(")',shift,s)
still=set(re.findall(r'p:path="([^"]*)"',s)); gone={p for p in used if p not in still}
for p in gone: rels=re.sub(r'\s*<Relationship Target="%s"[^>]*/>'%re.escape(p),'',rels)
for i in drop: cut=re.sub(r'\s*<object id="%s">.*?</object>'%i,'',cut,count=1,flags=re.S)
# 3) ghi file; Metadata ban: bo ban 1 cu (lien ke), doi ten ban 2 -> ban 1, bo plate_1.json cu (thong so cat cua lien ke)
skip={'Metadata/plate_1.json'}|{f'Metadata/{k}_1.png' for k in ('plate','plate_no_light','top','pick')}|{'Metadata/plate_1_small.png'}
ren={f'Metadata/{k}_2.png':f'Metadata/{k}_1.png' for k in ('plate','plate_no_light','top','pick')}; ren['Metadata/plate_2_small.png']='Metadata/plate_1_small.png'
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as o:
    for it in z.infolist():
        f=it.filename
        if f in skip or f in gone or f.lstrip('/') in {g.lstrip('/') for g in gone}: continue
        b=z.read(f)
        if f=='3D/3dmodel.model': b=s.encode()
        elif f=='Metadata/model_settings.config': b=ms.encode()
        elif f=='3D/_rels/3dmodel.model.rels': b=rels.encode()
        elif f=='Metadata/cut_information.xml': b=cut.encode()
        o.writestr(ren.get(f,f),b)
zz=zipfile.ZipFile(OUT); assert zz.testzip() is None
for n in zz.namelist():
    if n.endswith(('.model','.rels','model_settings.config','cut_information.xml','slice_info.config')): xml.dom.minidom.parseString(zz.read(n))
print('xong:',OUT,'| bo',len(drop),'mieng lien ke,',len(gone),'file luoi |',len(zz.namelist()),'muc')
