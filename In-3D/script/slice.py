import pickle,numpy as np,trimesh,subprocess,re
from PIL import Image,ImageDraw,ImageFont
FINAL=pickle.load(open('final.pkl','rb')); L=pickle.load(open('L.pkl','rb'))
exec("def layer"+open('/tmp/p3/code/t.py').read().split("def layer")[1].split("F=ImageFont")[0])
exec(open('/tmp/p4/a.py').read())
old,_,_=load('/tmp/p4/in_3D_NHI_v4_tra_luoi_goc.3mf'); O={}
for n,m in old:
    if n.startswith('M') and n not in O: O[n]=trimesh.Trimesh(m.vertices-m.bounds.mean(0),m.faces,process=False)
def sl(m,tag,H):
    mm=m.copy(); mm.apply_translation([0,0,H]); mm.export(tag+'.stl')
    subprocess.run(['prusa-slicer','--export-gcode','--nozzle-diameter','0.4','--layer-height','0.16','--first-layer-height','0.2','--perimeters','2','--fill-density','3%','--skirts','0','--center','128,128','--perimeter-generator','arachne','--min-bead-width','75%','--min-feature-size','25%','-o',tag+'.gcode',tag+'.stl'],check=True,capture_output=True)
    off=np.array([128,128])-m.bounds.mean(0)[:2]
    Z=sorted({float(v) for v in re.findall(r'^G1 Z([\d.]+)',open(tag+'.gcode').read(),re.M)}); z=min(Z,key=lambda v:abs(v-6))
    return [((s[0]-off[0],s[1]-off[1]),(s[2]-off[0],s[3]-off[1])) for s in layer(tag+'.gcode',z)]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
panels=[]
for name in ('M03_9can','M05_7can','M06_3can'):
    m=O[name]; b=FINAL[name][1]; H=-m.bounds[0][2]
    base=sl(m,name,H)
    # khoi tru: them de moc o day de cat dung cao do
    bm=b.copy(); pin=trimesh.creation.box((0.8,0.8,0.4)); pin.apply_translation([m.bounds[0][0]+.4,m.bounds[0][1]+.4,m.bounds[0][2]+.2])
    pin2=pin.copy(); pin2.apply_translation([m.extents[0]-.8,m.extents[1]-.8,0])
    extra=sl(trimesh.util.concatenate([bm,pin,pin2]),name+'_t',H) if True else []
    e=m.extents; k=20
    for after in (False,True):
        im=Image.new('RGB',(int(e[0]*k)+40,int(e[1]*k)+70),'white'); d=ImageDraw.Draw(im)
        Q=lambda p:(20+(p[0]-m.bounds[0][0])*k,50+(m.bounds[1][1]-p[1])*k)
        for a,c in base: d.line([Q(a),Q(c)],fill=(90,90,90),width=int(.4*k))
        if after:
            for a,c in extra: d.line([Q(a),Q(c)],fill=(200,30,30),width=int(.4*k))
        d.text((20,10),f'{name}: '+('sau (đỏ = phần trụ thêm)' if after else 'trước'),font=F,fill='black')
        panels.append(im)
w=max(p.width for p in panels[::2])+max(p.width for p in panels[1::2])
cv=Image.new('RGB',(w,sum(p.height for p in panels[::2])),'white'); y=0
for a,b in zip(panels[::2],panels[1::2]):
    cv.paste(a,(0,y)); cv.paste(b,(a.width,y)); y+=a.height
cv.save('Cat_thu_v5.png'); print(cv.size)
