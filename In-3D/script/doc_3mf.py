import re,json,numpy as np,trimesh,zipfile,html
def load(p):
    z=zipfile.ZipFile(p); ms=z.read('Metadata/model_settings.config').decode(); s=z.read('3D/3dmodel.model').decode()
    j=json.loads(z.read('Metadata/project_settings.config'))
    nm=dict(re.findall(r'<object id="(\d+)">\s*<metadata key="name" value="([^"]*)"',ms))
    objs=dict(re.findall(r'<object id="(\d+)"[^>]*>(.*?)</object>',s,re.S))
    items=re.findall(r'<item objectid="(\d+)"[^>]*?transform="([^"]*)"',s)
    cache={}
    def mesh(path,cid):
        if path not in cache:
            t=z.read(path.lstrip('/')).decode(); cache[path]={}
            for i,b in re.findall(r'<object id="(\d+)"[^>]*>(.*?)</object>',t,re.S):
                v=np.array(re.findall(r'<vertex x="([^"]*)" y="([^"]*)" z="([^"]*)"',b),float)
                f=np.array(re.findall(r'<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"',b),int)
                cache[path][i]=(v,f)
        return cache[path][cid]
    def tf(p,M):
        a=np.array(M.split(),float).reshape(4,3); return p@a[:3]+a[3]
    out=[]
    for oid,M in items:
        ms_=[]
        for path,cid,t in re.findall(r'<component p:path="([^"]*)" objectid="(\d+)"[^>]*transform="([^"]*)"',objs[oid]):
            v,f=mesh(path,cid); ms_.append(trimesh.Trimesh(tf(tf(v,t),M),f,process=False))
        out.append((nm.get(oid,oid),trimesh.util.concatenate(ms_)))
    return out,j,ms
