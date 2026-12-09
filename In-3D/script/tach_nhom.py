import pickle,numpy as np,collections
D=pickle.load(open('d.pkl','rb'))
rows=('group_75','group_76','group_77','group_78','group_79','group_80','group_81','group_82','group_83','group_84','group_7','group_21','group_22','group_23','group_34','group_39','Cụm_quạt_liên_kế_10_căn','In3D_tru_lam_day','instance_2404')
sel=[(p,m,t) for p,m,t in D['tris'] if len(p)>1 and p[1] in rows]
pickle.dump(sel,open('sel.pkl','wb'))
G=collections.defaultdict(list)
for p,m,t in sel: G[tuple(p[1:])].append(t)
G={k:np.concatenate(v) for k,v in G.items()}
for name in ('group_80','group_7','group_75'):
    ks=[k for k in G if k[0]==name]
    print(name,len(ks),'depth',collections.Counter(len(k) for k in ks))
    print('  vd',sorted(ks)[:3])
    c=collections.Counter(k[:2] for k in ks); print('  con',len(c),list(c)[:12])
# tru
P=[k for k,v in G.items() if 6.4<np.ptp(v[:,:,2])<6.7 and max(np.ptp(v[:,:,0]),np.ptp(v[:,:,1]))<2]
print('so tru',collections.Counter(k[0] for k in P))
print('tam giac moi tru',collections.Counter(len(G[k]) for k in P))
