import urllib.request,json,io,time,sys
from PIL import Image,ImageDraw
H={"User-Agent":"ArchCaseStudyResearch/1.0 (student educational reference)"}
d=[r for r in json.load(open(sys.argv[1])) if r['key'] in sys.argv[3].split(',')]
out=[];seen=set()
for i,r in enumerate(d):
    if r['thumb'] in seen: continue
    seen.add(r['thumb'])
    try:
        b=urllib.request.urlopen(urllib.request.Request(r['thumb'],headers=H),timeout=20).read()
        im=Image.open(io.BytesIO(b)).convert("RGB");im.thumbnail((960,960));f=f"c/{r['key']}_{len(out)}.jpg";im.save(f,quality=82);r['path']=f;out.append(r)
    except Exception as e: print('skip',i,str(e)[:40])
    time.sleep(1)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
W=300;s=Image.new('RGB',(1200,((len(out)+3)//4)*250),'white');dr=ImageDraw.Draw(s)
for j,c in enumerate(out):
    im=Image.open(c['path']);im.thumbnail((290,225));x,y=(j%4)*W,(j//4)*250;s.paste(im,(x,y));dr.text((x+4,y+232),c['path'][2:],fill='black')
s.save(sys.argv[2]+'.jpg',quality=80);print(len(out))
