"""Builds the plain figure's rest body (body.npz) from the CC0 MakeHuman base mesh."""
import bpy,bmesh,json,numpy as np
from scipy.spatial import cKDTree
import scipy.sparse as sp
D='mh/makehuman/data/'
V=[];F=[];g=''
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(a) for a in l.split()[1:4]])
    elif l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f ') and g=='body': F.append([int(a.split('/')[0])-1 for a in l.split()[1:]])
V=np.array(V)
def tgt(n,k):
    for l in open(D+'targets/macrodetails/'+n+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); V[int(a[0])]+=k*np.array([float(x) for x in a[1:4]])
for r in('african','asian','caucasian'): tgt(r+'-male-young',1/3)
tgt('universal-male-young-maxmuscle-averageweight',.62); tgt('universal-male-young-averagemuscle-averageweight',.38)
tgt('proportions/male-young-maxmuscle-averageweight-idealproportions',.62); tgt('proportions/male-young-averagemuscle-averageweight-idealproportions',.38)
V=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1
nb=max(max(f) for f in F)+1
V[:,2]-=V[:nb,2].min()
sk=json.load(open(D+'rigs/default.mhskel')); J={k:V[i].mean(0) for k,i in sk['joints'].items()}
W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
bones=sk['bones']
def canon(b):
    s=b[-2:] if b[-2:] in('.L','.R') else ''
    if b.startswith('toe'): return 'toes'+s
    if b.startswith('metacarpal'): return 'wrist'+s
    if b.startswith('breast'): return 'spine02'
    if b.startswith('finger'): return b
    keep=('root','spine','neck','clavicle','shoulder01','upperarm','lowerarm','wrist','pelvis','upperleg','lowerleg','foot')
    return b if b.startswith(keep) else 'head'
names=sorted({canon(b) for b in bones}); ix={n:i for i,n in enumerate(names)}
WM=np.zeros((nb,len(names)))
for b,l in W.items():
    for vi,w in l:
        if vi<nb: WM[vi,ix[canon(b)]]+=w
WM/=np.maximum(WM.sum(1,keepdims=True),1e-9)
B=V[:nb]
print('height',B[:,2].max()); hv=B[WM[:,ix['head']]>.6]
print('head bounds',hv.min(0),hv.max(0))
# --- smooth, faceless head: hull of the skull and jaw without ears or nose
c=(hv.min(0)+hv.max(0))/2; w=.074
# profile without nose: drop points whose front is far ahead of forehead/chin line
hh=hv[np.abs(hv[:,0])<w]
top=hh[:,2].max(); fore=hh[(hh[:,2]>top-.08)&(hh[:,2]<top-.05)][:,1].min()
print('neck03',J['neck03____head'],'front profile',[(round(z,2),round(hh[(abs(hh[:,2]-z)<.008)][:,1].min(),3)) for z in np.arange(1.5,1.72,.02) if (abs(hh[:,2]-z)<.008).any()])
lowlim=1.512+.055*np.clip((hh[:,1]+.10)/.07,0,1)
hh=hh[(hh[:,1]>fore-.004)&(hh[:,2]>lowlim)]
bm=bmesh.new(); [bm.verts.new(p) for p in hh]; r=bmesh.ops.convex_hull(bm,input=bm.verts)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
hm=bpy.data.meshes.new('h'); bm.to_mesh(hm)
# --- body cut at the neck
bm=bmesh.new(); vs=[bm.verts.new(p) for p in B]
for f in F: bm.faces.new([vs[i] for i in f])
bmesh.ops.triangulate(bm,faces=bm.faces)
zc=1.575
bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,zc),plane_no=(0,0,1),clear_outer=True)
bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0)
bmesh.ops.triangulate(bm,faces=bm.faces)
me=bpy.data.meshes.new('b'); bm.to_mesh(me)
def rem(m,vox,sm):
    o=bpy.data.objects.new('t',m); bpy.context.scene.collection.objects.link(o)
    d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=vox; d.adaptivity=0
    if sm: s=o.modifiers.new('s','SMOOTH'); s.iterations=sm; s.factor=.5
    dg=bpy.context.evaluated_depsgraph_get(); r=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); return r
hm=rem(hm,.006,24)
bm=bmesh.new(); bm.from_mesh(me); bm.from_mesh(hm); j=bpy.data.meshes.new('j'); bm.to_mesh(j)
m=rem(j,.0052,2)
P=np.zeros(len(m.vertices)*3); m.vertices.foreach_get('co',P); P=P.reshape(-1,3)
faces=[tuple(p.vertices) for p in m.polygons]
E=np.array([e.vertices[:] for e in m.edges]); n=len(P)
A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr()
L=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
# --- weights by nearest original points, then evened out
d,i=cKDTree(B).query(P,k=5); w=1/(d+1e-4)**2; w/=w.sum(1,keepdims=True)
Wn=np.einsum('ij,ijk->ik',w,WM[i])
hd=(P[:,2]>zc+.02); 
nz=np.clip((P[:,2]-zc+.02)/.05,0,1)
for _ in range(10): Wn=.5*Wn+.5*(L@Wn)
def sm01(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def smooth(P,mask,it,f=.5):
    for _ in range(it): P=P+mask[:,None]*f*(L@P-P)
    return P
# neck/head seam
s=np.exp(-((P[:,2]-1.55)/.035)**2)*(np.abs(P[:,0])<.12); P=smooth(P,s,16)
def normals(P):
    q=np.array([f if len(f)==4 else f+(f[-1],) for f in faces]); nn=np.cross(P[q[:,2]]-P[q[:,0]],P[q[:,3]]-P[q[:,1]])
    N=np.zeros_like(P); [np.add.at(N,q[:,k],nn) for k in range(4)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
foot=Wn[:,[ix['foot.L'],ix['foot.R'],ix['toes.L'],ix['toes.R']]].sum(1)
hipz=J['upperleg01.L____head'][2]; kneez=J['lowerleg01.L____head'][2]; ank=J['foot.L____head'][2]
print('hip',hipz,'knee',kneez,'ankle',ank)
arm=sum(Wn[:,ix[b]] for b in names if b[:-2] in('shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') or b.startswith('finger'))
hem=kneez+.30*(hipz-kneez)-.0; waist=hipz+.115
notarm=(arm<.3)
sh=((P[:,2]>hem)&(P[:,2]<waist)&notarm).astype(float)
P=smooth(P,sm01((P[:,2]-hem)/.05)*sm01((waist-P[:,2])/.04)*notarm,14)
N=normals(P); loose=.006+.007*sm01((hipz-P[:,2])/(hipz-hem))
P=P+N*(sh*loose)[:,None]
# shoes
shz=ank+.018; fm=((P[:,2]<shz)).astype(float); rest_z=P[:,2].copy()
P=smooth(P,fm*sm01((shz-P[:,2])/.02),40); N=normals(P)
P=P+N*(fm*.0095)[:,None]
P[:,2]-=P[:,2].min(); low=(P[:,2]<.03); P[low,2]=np.maximum(0,(P[low,2]-.012)*30/18)
P=smooth(P,fm*(P[:,2]>.004),4)
# --- torso less wedge-shaped (fuller waist, narrower upper ribs) and arms less spindly: overhead, the old shape read as wings
free=1-sm01((arm-.05)/.5)
k=np.interp(P[:,2],[hipz+.01,1.06,1.14,1.22,1.29,1.35,1.44],[1.,1.025,1.03,.99,.955,.96,1.])
P[:,0]*=1+(k-1)*free
for s_ in('.L','.R'):
    for a_,b_,bn,g in((J['upperarm01'+s_+'____head'],J['lowerarm01'+s_+'____head'],('upperarm02',),.07),(J['lowerarm01'+s_+'____head'],J['wrist'+s_+'____head'],('lowerarm01','lowerarm02'),.14)):
        d_=b_-a_; t_=np.clip(((P-a_)@d_)/(d_@d_),0,1); q_=P-(a_+t_[:,None]*d_); ww=sum(Wn[:,ix[x+s_]] for x in bn)
        taper=1-.7*sm01((t_-.65)/.35) if len(bn)==2 else 1
        P=P+q_*(ww*g*taper)[:,None]
np.savez('body.npz',P=P,W=Wn,names=names,faces=np.array([f if len(f)==4 else f+(-1,) for f in faces]),E=E,
  hem=hem,waist=waist,shz=shz,arm=arm,jn=list(J),jv=np.array(list(J.values())))
print('verts',n)
for k in('upperarm01.L____head','lowerarm01.L____head','wrist.L____head','finger3-1.L____head','finger2-1.L____head','finger5-1.L____head','finger1-1.L____head','upperleg01.L____head','lowerleg01.L____head','foot.L____head','toe2-1.L____head','toe2-3.L____tail','spine05____head','spine01____head','neck01____head','head____head','head____tail','clavicle.L____head','root____head'): print(k,J[k].round(3))
