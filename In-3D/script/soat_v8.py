"""Soat file v8 (biet thu 3 tang) theo bang kiem trong LOI-KHONG-DUOC-LAP-LAI.md.
Dung: python3 soat_v8.py <v7.3mf> <v8.3mf>"""
import sys,zipfile,re,xml.dom.minidom,numpy as np,trimesh,manifold3d as mf
from shapely.geometry import Polygon
from shapely.ops import unary_union
sys.path.insert(0,__file__.rsplit('/',1)[0])
from doc_3mf import load
from biet_thu_3tang import layers,K0,K1,edges_bad,to_M
V7,V8=sys.argv[1],sys.argv[2]
L7,j7,_=load(V7); L8,j8,_=load(V8)
ok=True
def chk(msg,cond,extra=''):
    global ok; ok&=bool(cond); print(('[DAT] ' if cond else '[LOI] ')+msg,extra)
chk('so miếng bằng nhau',len(L7)==len(L8),f'{len(L7)} / {len(L8)}')
same=0; bt=[]
for (n7,m7),(n8,m8) in zip(L7,L8):
    if n7!=n8: chk('tên miếng khớp',False,f'{n7}/{n8}'); continue
    if n7.startswith('BT'): bt.append((m7,m8))
    else: same+=int(len(m7.faces)==len(m8.faces) and np.array_equal(m7.faces,m8.faces) and np.allclose(m7.vertices,m8.vertices,atol=1e-9))
chk('16 miếng liên kế giữ nguyên từng đỉnh so với v7',same==len(L7)-len(bt),f'{same}/{len(L7)-len(bt)}')
chk('81 biệt thự thay',len(bt)==81,str(len(bt)))
h=np.array([m8.extents[2] for _,m8 in bt]); zb=np.array([m8.bounds[0][2] for _,m8 in bt]); zb7=np.array([m7.bounds[0][2] for m7,_ in bt])
chk('chiều cao 10,75 mm cả 81 căn',np.allclose(h,10.75,atol=1e-3),f'{h.min():.3f}..{h.max():.3f}')
chk('đáy vẫn nằm đúng trên bàn (z đáy như v7)',np.allclose(zb,zb7,atol=1e-3),f'{zb.min():.4f}..{zb.max():.4f}')
xy7=np.array([m7.bounds[:,:2] for m7,_ in bt]); xy8=np.array([m8.bounds[:,:2] for _,m8 in bt])
chk('chân đế (x,y) không đổi, vị trí trên bàn giữ nguyên',np.abs(xy7-xy8).max()<0.02,f'lệch tối đa {np.abs(xy7-xy8).max():.4f} mm')
m=bt[0][1]; e=edges_bad(m)
chk('lưới: 0 cạnh hở, 0 non-manifold, kín, hướng mặt nhất quán',e==(0,0) and m.is_watertight and m.is_winding_consistent,str(e))
chk('1 khối liền, không mảnh rời',len(m.split(only_watertight=False))==1)
chk('thể tích dương',m.volume>0,f'{bt[0][0].volume:.1f} -> {m.volume:.1f} mm3')
# soat MOI LOP: lop moi so voi lop nguon cua no
m7=bt[0][0].copy(); m7.apply_translation([0,0,-m7.bounds[0][2]]); m8=m.copy(); m8.apply_translation([0,0,-m8.bounds[0][2]])
M7,M8=to_M(m7),to_M(m8)
z7=layers(float(m7.bounds[1][2])); n7=len(z7)-1
order=list(range(0,K1+1))+list(range(K0,K1+1))+list(range(K1+1,n7)); z8=layers(float(m8.bounds[1][2]))
chk('số lớp mới = số lớp nguồn + 20',len(z8)-1==len(order)==n7+(K1-K0+1),f'{len(order)} lớp')
def poly(Mx,z):
    U=Polygon()
    for r in Mx.slice(float(z)).to_polygons(): U=U.symmetric_difference(Polygon(r).buffer(0))
    return U
worst=0; wl=None; fl=[]; prev=None; empty=0
for j,i in enumerate(order):
    a=poly(M8,(z8[j]+z8[j+1])/2); b=poly(M7,(z7[i]+z7[i+1])/2)
    d=a.symmetric_difference(b).area;
    if d>worst: worst,wl=d,(j,i)
    if a.is_empty: empty+=1
    if prev is not None:
        B=prev.buffer(0.05)
        for g in getattr(a,'geoms',[a]):
            if g.area>0.02 and not g.intersects(B): fl.append((j,round(g.area,2)))
    prev=a
chk('mọi lớp (%d lớp) khớp lớp nguồn'%len(order),worst<0.05,f'sai khác diện tích lớn nhất {worst:.4f} mm2 ở lớp mới {wl}')
chk('không lớp rỗng giữa chừng',empty==0,str(empty))
chk('không mảnh lơ lửng (mọi mảnh chạm lớp dưới)',len(fl)==0,str(fl[:5]))
# file / setting
a=zipfile.ZipFile(V7); b=zipfile.ZipFile(V8)
chk('3MF mở được, XML hợp lệ',b.testzip() is None and all(xml.dom.minidom.parseString(b.read(n)) is not None for n in b.namelist() if n.endswith(('.model','.rels','model_settings.config'))))
for f in ('Metadata/project_settings.config','3D/3dmodel.model','Metadata/plate_1.json'):
    if f in a.namelist(): chk(f'{f} giữ nguyên',a.read(f)==b.read(f))
print({k:j8.get(k) for k in ('wall_generator','enable_support','brim_type','brim_width','layer_height','sparse_infill_density')})
bb=np.array([m_.bounds for _,m_ in L8]); print('cao nhất toàn bàn %.2f mm (A1 cao 256)'%bb[:,1,2].max())
print('KET LUAN:','ĐẠT' if ok else 'CÓ LỖI')
