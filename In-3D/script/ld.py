import numpy as np, xml.etree.ElementTree as ET, pickle, collections
q=lambda t:'{http://www.collada.org/2005/11/COLLADASchema}'+t
r=ET.parse('/tmp/p9/x.dae').getroot()
eff={}
for e in r.iter(q('effect')):
    d=None
    for dif in e.iter(q('diffuse')):
        c=dif.find(q('color'))
        d=[float(x) for x in c.text.split()] if c is not None else 'tex'
    tr=1.0
    for t in e.iter(q('transparency')):
        f=t.find(q('float'))
        if f is not None: tr=float(f.text)
    eff['#'+e.get('id')]=(d,tr)
mats={'#'+m.get('id'):(m.get('name'),eff[m.find(q('instance_effect')).get('url')]) for m in r.iter(q('material'))}
geos={}
for g in r.iter(q('geometry')):
    m=g.find(q('mesh')); srcs={}
    for s in m.findall(q('source')):
        fa=s.find(q('float_array'))
        if fa is not None and fa.text: srcs['#'+s.get('id')]=np.array(fa.text.split(),float)
    vmap={'#'+v.get('id'):v.find(q('input')).get('source') for v in m.findall(q('vertices'))}
    out={'tri':[],'lin':[]}
    for kind,tag,k in (('tri','triangles',3),('lin','lines',2)):
        for t in m.findall(q(tag)):
            ins=t.findall(q('input')); st=max(int(i.get('offset')) for i in ins)+1
            vi=[i for i in ins if i.get('semantic')=='VERTEX'][0]
            p=np.array((t.find(q('p')).text or '').split(),int)
            if len(p): out[kind].append((t.get('material'),srcs[vmap[vi.get('source')]].reshape(-1,3)[p.reshape(-1,st)[:,int(vi.get('offset'))]].reshape(-1,k,3)))
    geos['#'+g.get('id')]=out
lib={'#'+n.get('id'):n for ln in r.findall(q('library_nodes')) for n in ln.findall(q('node'))}
tris=[];lines=[];nodes=[]
def walk(n,M,path,url=None):
    for c in n:
        if c.tag==q('matrix'): M=M@np.array(c.text.split(),float).reshape(4,4)
    path=path+[(n.get('name') or n.get('id') or '')]
    nodes.append((path,M.copy(),url))
    for c in n:
        if c.tag==q('instance_geometry'):
            bind={i.get('symbol'):i.get('target') for i in c.iter(q('instance_material'))}
            for mat,T in geos[c.get('url')]['tri']:
                W=(T@M[:3,:3].T+M[:3,3])*.0254
                if np.linalg.det(M[:3,:3])<0: W=W[:,::-1]
                tris.append((path,bind.get(mat),W))
            for mat,L in geos[c.get('url')]['lin']:
                lines.append((path,(L@M[:3,:3].T+M[:3,3])*.0254))
        elif c.tag==q('node'): walk(c,M,path)
        elif c.tag==q('instance_node'): walk(lib[c.get('url')],M,path,c.get('url'))
for vs in r.iter(q('visual_scene')):
    for n in vs.findall(q('node')): walk(n,np.eye(4),[])
pickle.dump(dict(tris=tris,lines=lines,nodes=nodes,mats=mats),open('d.pkl','wb'))
print('unit',r.find(q('asset')+'/'+q('unit')).get('meter'),'tri',sum(len(t) for _,_,t in tris),'lines',sum(len(l) for _,l in lines))
g=collections.defaultdict(list)
for p,m,t in tris: g[tuple(p[:2])].append(t)
for k,v in g.items():
    v=np.concatenate(v).reshape(-1,3); print(k,len(v)//3,v.min(0).round(2),v.max(0).round(2))
print('--- cay')
g3=collections.defaultdict(list)
for p,m,t in tris: g3[tuple(p[:3])].append(t)
for k,v in sorted(g3.items(),key=lambda kv:-sum(len(a) for a in kv[1]))[:50]:
    v=np.concatenate(v).reshape(-1,3); e=v.max(0)-v.min(0); print(k,len(v)//3,'at',v.min(0).round(1),'size',e.round(2))
print(len(g3),'nhom')
