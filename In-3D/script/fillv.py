import pickle
from fix import build,nm
OUT={}
for name in ['M03_9can','M04_9can','M03_9can_B','M05_7can','M06_3can']:
    m,sl=pickle.load(open('s_%s.pkl'%name,'rb'))
    for j,ov,simp in ((0.002,0,0.004),(0.002,0.002,0.006),(0.003,0.002,0.01),(0.004,0.004,0.015)):
        o,n=build(sl,j,ov,simp); e=nm(o)
        if e==(0,0) and o.is_watertight: break
    OUT[name]=o; print(name,e,o.is_watertight,o.is_winding_consistent,'so khoi',n,len(o.faces),(j,ov,simp),o.bounds.round(2).tolist(),flush=True)
pickle.dump(OUT,open('solid.pkl','wb'))
