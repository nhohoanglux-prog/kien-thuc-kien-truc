from solid import *
import pickle,time,sys
name=sys.argv[1]
t0=time.time(); m,sl=solid(name)
print(name,len(m.faces),m.is_watertight,m.is_winding_consistent,len(m.split(only_watertight=False)),m.extents.round(2),FINAL[name][0].extents.round(2),len(sl),int(time.time()-t0),'s')
pickle.dump((m,sl),open('s_%s.pkl'%name,'wb'))
