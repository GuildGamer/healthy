"""Poses the plain figure: contact points are solved exactly (hands and feet stay put), then the body is skinned."""
import numpy as np, scipy.sparse as sp
from scipy.spatial.transform import Rotation as R, Slerp
Z=np.load('body.npz',allow_pickle=True)
P0=Z['P']; W=Z['W'].astype(np.float32); names=list(Z['names']); ix={n:i for i,n in enumerate(names)}
J=dict(zip(Z['jn'],Z['jv'])); h=lambda b:J[b+'____head']; tl=lambda b:J[b+'____tail']
E=Z['E']; n=len(P0)
A=sp.coo_matrix((np.ones(len(E)*2,np.float32),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); L=(sp.diags(1/np.asarray(A.sum(1)).ravel())@A).tocsr()
arr=lambda *a:np.array(a,float)
def _reskin(W):
    """Shoulder skin: the cap stays with the shoulder blade, the arm takes over further down, the ribs stay with the ribcage."""
    W=W.astype(float).copy(); ss=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
    X=np.stack([np.abs(P0[:,0]),P0[:,1],P0[:,2]],1); S=h('upperarm01.L'); u=h('lowerarm01.L')-S; ln=np.linalg.norm(u); u=u/ln; d=X-S; t=d@u; R0=np.linalg.norm(d,axis=1)
    reg=ss((.27-R0)/.07)*(Z['arm']>=0); lat=ss((X[:,0]-.045)/.10)
    ribs=ss((1.335-X[:,2])/.13)*ss((.212-X[:,0])/.035)             # side of the chest below the armpit
    a=ss((t-T0)/T1)*(1-ribs); blade=ss((t+.10)/.13)*(1-a)*(1-ribs); col=lat*ss((X[:,2]-1.27)/.11)*(1-a-blade)*(1-ribs)
    for s,m in(('.L',P0[:,0]>0),('.R',P0[:,0]<0)):
        N=np.zeros_like(W); far=ss((t/ln-.45)/.35)
        N[:,ix['upperarm01'+s]]=a*(1-far); N[:,ix['upperarm02'+s]]=a*far; N[:,ix['shoulder01'+s]]=blade*.85; N[:,ix['clavicle'+s]]=col+blade*.15
        rest=1-N.sum(1); tr=W.copy(); fam=[ix[b+s] for b in('clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02')]; low=W[:,fam[4]]+W[:,fam[5]]
        tr[:,fam]=0; q=tr.sum(1); 
        sp_=np.zeros_like(W); k=ss((X[:,2]-1.20)/.10); sp_[:,ix['spine02']]=1-k; sp_[:,ix['spine01']]=k
        tr=np.where(q[:,None]>.15,tr/np.maximum(q,1e-9)[:,None],sp_); N+=rest[:,None]*tr
        r=(reg*m*(low<.02))[:,None]; W=W*(1-r)+N*r
    f=np.linalg.norm(d/1.,axis=1)<.33
    for _ in range(26): W=np.where(f[:,None],.5*W+.5*(L@W),W)
    return (W/W.sum(1,keepdims=True)).astype(np.float32)
T0,T1=.0,.14
W=_reskin(W)
U=lambda v:np.asarray(v,float)/max(np.linalg.norm(v),1e-9)
def frame(d,s):  # d main axis, s side axis made square to it
    d=U(d); s=U(np.asarray(s,float)-d*np.dot(d,s)); return np.stack([d,s,np.cross(d,s)],1)
def G(rot,p0,p1): M=np.eye(4); M[:3,:3]=rot; M[:3,3]=p1-rot@p0; return M
ap=lambda M,p:M[:3,:3]@p+M[:3,3]
rx=lambda a:R.from_euler('x',a,degrees=True).as_matrix()
def half(a,b,t): return Slerp([0,1],R.from_matrix([a,b]))(t).as_matrix()
def swing(M,d0,d1):  # shortest turn taking M@d0 onto d1
    a=U(M@U(d0)); b=U(d1); v=np.cross(a,b); c=np.dot(a,b)
    if np.linalg.norm(v)<1e-8: return M
    return R.from_rotvec(U(v)*np.arctan2(np.linalg.norm(v),c)).as_matrix()@M
def ik(S,T,pole,l1,l2):
    a=T-S; d=np.linalg.norm(a); d2=min(d,(l1+l2)*.9985); a=a/max(d,1e-9); T=S+a*d2
    p=U(np.asarray(pole,float)-a*np.dot(a,pole)); x=(l1*l1-l2*l2+d2*d2)/(2*d2); y=np.sqrt(max(l1*l1-x*x,0)); return S+a*x+p*y,T,-np.cross(a,p)
hip0=(h('upperleg01.L')+h('upperleg01.R'))/2
def neutral():
    return dict(pel=arr(0,.0,hip0[2]),pit=0.,yaw=0.,sp=0.,tw=0.,neck=0.,clav=0.,
      hand={'L':arr(.27,-.05,.88),'R':arr(-.27,-.05,.88)},space=0.,hdir={'L':arr(.1,-.15,-1),'R':arr(-.1,-.15,-1)},palm={'L':arr(-1,0,0),'R':arr(1,0,0)},
      el={'L':arr(.5,1,0),'R':arr(-.5,1,0)},ank={'L':arr(.12,0,h('foot.L')[2]),'R':arr(-.12,0,h('foot.L')[2])},
      fdir={'L':arr(.14,-1,0),'R':arr(-.14,-1,0)},toe={'L':0.,'R':0.},kn={'L':arr(.12,-1,0),'R':arr(-.12,-1,0)},curl=.35)
def lerp(a,b,t): return {k:({s:np.asarray(a[k][s],float)*(1-t)+np.asarray(b[k][s],float)*t for s in 'LR'} if isinstance(a[k],dict) else np.asarray(a[k],float)*(1-t)+np.asarray(b[k],float)*t) for k in a}
SP=['spine05','spine04','spine03','spine02','spine01']
def solve(p):
    M={}
    Rz=R.from_euler('z',p['yaw'],degrees=True).as_matrix(); rot=Rz@rx(p['pit']); M['root']=G(rot,hip0,p['pel']); par=M['root']
    for i,b in enumerate(SP):
        o=ap(par,h(b)); rot=rot@R.from_euler('z',p['tw']/5,degrees=True).as_matrix()@rx(p['sp']*[.24,.24,.22,.18,.12][i]); par=M[b]=G(rot,h(b),o)
    chest=par; r=rot
    for b in('neck01','neck02','neck03','head'):
        o=ap(par,h(b)); r=r@rx(p['neck']/4); par=M[b]=G(r,h(b),o)
    for s,sg in(('L',1),('R',-1)):
        M['pelvis.'+s]=M['root']
        # shoulder girdle lifts with the arm
        o=ap(chest,h('clavicle.'+s)); rc=rot@R.from_euler('y',-sg*p['clav'],degrees=True).as_matrix(); k_=np.clip(p['clav']/28,0,1.2); C=M['clavicle.'+s]=G(rc,h('clavicle.'+s),o+chest[:3,:3]@arr(-sg*.034*k_,.010*k_,.004*k_))
        s0,e0,w0=h('upperarm01.'+s),h('lowerarm01.'+s),h('wrist.'+s); S=ap(C,s0)
        T=p['hand'][s]; hd=p['hdir'][s]; pn=p['palm'][s]; el=p['el'][s]; q=p['space']
        if q: # hand held to the head (1) or hips (2)
            K=M['head'] if q==1 else M['root']; T=ap(K,T); hd=K[:3,:3]@hd; pn=K[:3,:3]@pn; el=K[:3,:3]@el
        l1,l2=np.linalg.norm(e0-s0),np.linalg.norm(w0-e0); El,T,hg=ik(S,T,el,l1,l2)
        a0=U(w0-s0); pp=(e0-s0)-a0*np.dot(a0,e0-s0); hg0=-np.cross(a0,U(pp))
        Du=frame(El-S,hg)@frame(e0-s0,hg0).T; Df=frame(T-El,hg)@frame(w0-e0,hg0).T
        Us=swing(rc,e0-s0,El-S); 
        M['shoulder01.'+s]=G(half(rc,Us,.5),s0,S); M['upperarm01.'+s]=G(half(Us,Du,.5),s0,S); M['upperarm02.'+s]=G(Du,s0,S); M['lowerarm01.'+s]=G(Df,e0,El)
        hd0=U(h('finger3-1.'+s)-w0); acr=h('finger2-1.'+s)-h('finger5-1.'+s); pn0=U(np.cross(hd0,acr)*sg)
        if np.dot(pn0,arr(-sg,0,-1))<0: pn0=-pn0
        Dh=frame(hd,pn)@frame(hd0,pn0).T; M['wrist.'+s]=G(Dh,w0,T)
        Hs=swing(Dh,w0-e0,T-El); M['lowerarm02.'+s]=G(half(Df,Hs,.6),e0,El)
        ax=U(np.cross(hd0,pn0))
        for f in '12345':
            pr=M['wrist.'+s]
            if f in '245':  # fingers held together, not splayed
                v0=lambda q:U(h(f'finger{q}-2.{s}')-h(f'finger{q}-1.{s}')); a_,b_=v0(f),v0('3'); r_=half(np.eye(3),swing(np.eye(3),a_,b_),.75); K_=np.eye(4); K_[:3,:3]=pr[:3,:3]@r_; pr=K_ if 0 else pr
            elif f=='1': r_=half(np.eye(3),swing(np.eye(3),U(h('finger1-2.'+s)-h('finger1-1.'+s)),U(h('finger2-2.'+s)-h('finger2-1.'+s))),.42)
            else: r_=np.eye(3)
            for k in '123':
                b=f'finger{f}-{k}.{s}'; o=ap(pr,h(b)); an=p['curl']*(.35 if f=='1' else 1)*(70 if k!='3' else 45)-(12 if f!='1' else 0)*(1-p['curl'])
                pr=M[b]=G(pr[:3,:3]@R.from_rotvec(ax*np.radians(an)).as_matrix()@(r_ if k=='1' else np.eye(3)),h(b),o)
        # leg
        s0,k0,a0_=h('upperleg01.'+s),h('lowerleg01.'+s),h('foot.'+s); S=ap(M['root'],s0); l1,l2=np.linalg.norm(k0-s0),np.linalg.norm(a0_-k0)
        K,T,hg=ik(S,p['ank'][s],p['kn'][s],l1,l2)
        a0=U(a0_-s0); hg0=-np.cross(a0,U(arr(0,-1,0)-a0*np.dot(a0,arr(0,-1,0))))
        Du=frame(K-S,hg)@frame(k0-s0,hg0).T; Df=frame(T-K,hg)@frame(a0_-k0,hg0).T; Us=swing(M['root'][:3,:3],k0-s0,K-S)
        M['upperleg01.'+s]=G(half(Us,Du,.6),s0,S); M['upperleg02.'+s]=G(Du,s0,S); M['lowerleg01.'+s]=M['lowerleg02.'+s]=G(Df,k0,K)
        f0=arr(tl('toe2-3.'+s)[0]-a0_[0],tl('toe2-3.'+s)[1]-a0_[1],0); fd=p['fdir'][s]
        side0=np.cross(U(f0),arr(0,0,1)); side1=np.cross(U(fd),arr(0,0,1)) if abs(U(fd)[2])<.8 else None
        if side1 is None or abs(U(fd)[2])>.3: side1=arr(-1,0,0)
        Dt=frame(fd,side1)@frame(f0,side0).T; M['foot.'+s]=G(Dt,a0_,T)
        tb=h('toe2-1.'+s).copy(); tb[2]=.012; o=ap(M['foot.'+s],tb); M['toes.'+s]=G(Dt@R.from_rotvec(U(side0)*np.radians(p['toe'][s])).as_matrix(),tb,o)
    return M
_c=lambda:None
def _faces():
    f=Z['faces']; return np.where(f<0,f[:,2:3],f)
_Q=_faces()
def vnorm(X):
    nn=np.cross(X[_Q[:,2]]-X[_Q[:,0]],X[_Q[:,3]]-X[_Q[:,1]]); N=np.stack([sum(np.bincount(_Q[:,k],nn[:,c],n) for k in range(4)) for c in range(3)],1); return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
_nb=np.array([L.indices[L.indptr[i]] for i in range(n)])
def frames(X):
    N=vnorm(X); t=X[_nb]-X; t-=N*(t*N).sum(1,keepdims=True); t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-12); return np.stack([N,t,np.cross(N,t)],2)
# region round each shoulder, in the rest pose: chest edge, shoulder cap, armpit, upper back
_s=h('upperarm01.L'); _d=np.stack([np.abs(P0[:,0]),P0[:,1],P0[:,2]],1)-(_s+arr(-.02,0,-.03)); _rr=np.linalg.norm(_d/arr(1,1.15,1.15),axis=1)
REG=np.clip((.235-_rr)/.09,0,1); REG=(REG*REG*(3-2*REG))[:,None]
ITER=90
def sm_(X,it):
    X=X.copy()
    for _ in range(it): X+=REG*.6*(L@X-X)
    return X
_S0=sm_(P0,ITER); _DL=np.einsum('nji,nj->ni',frames(_S0),P0-_S0)
RG2=np.clip((.33-_rr)/.10,0,1)[:,None]
def K_(M):
    v=0.
    for s in 'LR':
        u=U(ap(M['lowerarm01.'+s],h('lowerarm01.'+s))-ap(M['upperarm02.'+s],h('upperarm01.'+s))); v=np.where((P0[:,0]>0)==(s=='L'),np.clip((u@M['spine01'][:3,2]+.55)/.9,0,1),v)
    return v[:,None]
# the hips get the same treatment when a thigh comes right up, so the shorts fold instead of cutting into the belly
_hh=h('upperleg01.L'); _hd=np.linalg.norm((np.stack([np.abs(P0[:,0]),P0[:,1],P0[:,2]],1)-_hh)/arr(1.15,1,1),axis=1)
HREG=np.clip((.25-_hd)/.09,0,1); HREG=(HREG*HREG*(3-2*HREG))[:,None]
def sm2(X,it):
    X=X.copy()
    for _ in range(it): X+=HREG*.6*(L@X-X)
    return X
_H0=sm2(P0,60); _HL=np.einsum('nji,nj->ni',frames(_H0),P0-_H0)
def hipfix(o,M):
    k=np.zeros(len(P0))
    for s in 'LR':
        th=U(ap(M['lowerleg01.'+s],h('lowerleg01.'+s))-ap(M['upperleg02.'+s],h('upperleg01.'+s))); fl=np.degrees(np.arccos(np.clip(-th@M['spine03'][:3,2],-1,1)))
        v=np.clip((fl-55)/45,0,1); k=np.where((P0[:,0]>0)==(s=='L'),v*v*(3-2*v),k)
    if k.max()<=0: return o
    t=sm2(o,60); f=t+np.einsum('nij,nj->ni',frames(t),_HL); w_=k[:,None]*np.clip(HREG*2,0,1); o=o+(f-o)*w_
    for _ in range(8): o=o+.5*w_*(L@o-o)   # takes the beading out of the fold
    return o
ARMW=sum(W[:,ix[b+s_]] for b in('upperarm02','lowerarm01','lowerarm02','wrist') for s_ in('.L','.R'))
def caps(o,M):
    """Muscle volumes round a lifted shoulder; skin that has sunk inside one is pushed back out to its surface."""
    up=M['spine01'][:3,2]; Rc=M['spine01'][:3,:3]; ch=lambda *a:ap(M['spine01'],arr(*a))
    for s,sg in(('L',1),('R',-1)):
        S=ap(M['upperarm02.'+s],h('upperarm01.'+s)); El=ap(M['lowerarm01.'+s],h('lowerarm01.'+s)); u=U(El-S); ln=np.linalg.norm(El-S)
        k=np.clip((u@up+.55)/.9,0,1); k=k*k*(3-2*k)
        if k<=0: continue
        side=Rc[:,0]*sg; top=U(np.cross(np.cross(u,up*.35+side*1.0 if u@up>.3 else up),u)); fr=-Rc[:,1]
        # (from, to, radius from, radius to)
        C=[(S-u*.010+top*.002,S+u*ln*.52+top*.003,.068,.049),           # shoulder cap
           (S+u*ln*.35,S+u*ln*.90,.050,.043),                            # upper arm
           (ch(sg*.120,-.060,1.300),S+u*ln*.34+fr*.010,.052,.036),       # chest fold, front of the armpit
           (ch(sg*.128,.018,1.265),S+u*ln*.30-fr*.012,.034,.036)]        # back fold, behind the armpit
        idx=np.where(((o-S)**2).sum(1)<.33**2)[0]; X=o[idx]; best=np.full(len(X),9.); acc=np.zeros(len(X)); gr=np.zeros_like(X)
        for a,b,ra,rb in C:
            d=b-a; t=np.clip(((X-a)@d)/(d@d),0,1); q=X-(a+t[:,None]*d); r=np.linalg.norm(q,axis=1); e=r-(ra+(rb-ra)*t); w=np.exp(-e/.016); acc+=w; gr+=(q/np.maximum(r,1e-6)[:,None])*w[:,None]
        sd=-.016*np.log(np.maximum(acc,1e-30)); gr/=np.maximum(np.linalg.norm(gr,axis=1,keepdims=True),1e-9)
        push=np.logaddexp(0,-(sd+.004)/.005)*.005; N=vnorm(o)[idx]; ok=np.clip(((N*gr).sum(1)+.35)/.6,0,1)
        o=o.copy(); o[idx]+=(np.minimum(push,.05)*k*ok)[:,None]*gr
    # arms up: the side of the chest runs in one line from the armpit to the waist instead of flaring out
    Cm=M['spine01']; up_=M['upperarm02.L'][:3,:3]
    lift=max(np.clip((U(ap(M['lowerarm01.'+s],h('lowerarm01.'+s))-ap(M['upperarm02.'+s],h('upperarm01.'+s)))@up-.05)/.7,0,1) for s in 'LR'); lift=lift*lift*(3-2*lift)
    if lift>0:
        X=(o-Cm[:3,3])@Cm[:3,:3]; z_=X[:,2]; lim=np.interp(z_,[1.08,1.17,1.25,1.33,1.40],[.146,.148,.160,.176,.190])
        ex=np.abs(X[:,0])-lim; soft=np.logaddexp(0,ex/.008)*.008
        wz=np.clip((z_-1.06)/.06,0,1)*np.clip((1.43-z_)/.08,0,1); free=1-np.clip((ARMW-.25)/.5,0,1)
        X=X.copy(); X[:,0]-=np.sign(X[:,0])*soft*.75*lift*wz*free*(np.abs(X[:,0])<.29); o=X@Cm[:3,:3].T+Cm[:3,3]
    for _ in range(int(26)): o=o+.5*RG2*K_(M)*(L@o-o)
    return o
def mush(o,M):
    """Even the shoulder out, then put the muscle shape back in the skin's own directions."""
    s=sm_(o,ITER); return s+np.einsum('nij,nj->ni',frames(s),_DL)
def skin(p):
    M=solve(p); T=np.stack([M[b][:3] for b in names]).astype(np.float32)
    # dual-quaternion rotation keeps limbs full at the joints
    q=R.from_matrix(T[:,:,:3]).as_quat().astype(np.float32); ref=q[ix['spine03']]
    # keep signs consistent along each chain
    par={'neck01':'spine01'}
    order=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head']
    def fix(a,b):
        if np.dot(q[ix[a]],q[ix[b]])<0: q[ix[a]]*=-1
    for a,b in zip(order[1:],order): fix(a,b)
    for s in '.L','.R':
        ch=['spine01','clavicle'+s,'shoulder01'+s,'upperarm01'+s,'upperarm02'+s,'lowerarm01'+s,'lowerarm02'+s,'wrist'+s]
        for a,b in zip(ch[1:],ch): fix(a,b)
        for f in '12345':
            c=['wrist'+s]+[f'finger{f}-{k}{s}' for k in '123']
            for a,b in zip(c[1:],c): fix(a,b)
        ch=['root','pelvis'+s,'upperleg01'+s,'upperleg02'+s,'lowerleg01'+s,'lowerleg02'+s,'foot'+s,'toes'+s]
        for a,b in zip(ch[1:],ch): fix(a,b)
    t=T[:,:,3]; x,y,z,w=q.T
    tq=np.stack([t[:,0],t[:,1],t[:,2],0*w],1)
    def mul(a,b):
        ax,ay,az,aw=a.T; bx,by,bz,bw=b.T
        return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],1)
    d=.5*mul(tq,q); r=W@q; dd=W@d; nn=np.linalg.norm(r,axis=1,keepdims=True); r/=nn; dd/=nn
    v,w=r[:,:3],r[:,3:]; X=P0.astype(np.float32)
    dq=X+2*np.cross(v,np.cross(v,X)+w*X)+2*(w*dd[:,:3]-dd[:,3:]*v+np.cross(v,dd[:,:3]))
    lb=np.einsum('ij,jkl->ikl',W,T); lb=np.einsum('ikl,il->ik',lb[:,:,:3],X)+lb[:,:,3]
    k_=.65*(1-REG*.8); o=k_*dq+(1-k_)*lb
    # ease creases where bones share a vertex
    m=np.clip((1-W.max(1))*2.2,0,1)[:,None]*.5*(1-np.clip(W[:,[ix[b] for b in names if 'finger' in b or 'wrist' in b]].sum(1),0,1)[:,None])
    for _ in range(14): o=o+m*(L@o-o)
    o=hipfix(caps(mush(o,M),M),M)
    return o,M
def normals0():
    f=Z['faces']; q=np.where(f<0,f[:,2:3],f); nn=np.cross(P0[q[:,2]]-P0[q[:,0]],P0[q[:,3]]-P0[q[:,1]]); N=np.zeros_like(P0)
    for k in range(4): np.add.at(N,q[:,k],nn)
    return N/np.linalg.norm(N,axis=1,keepdims=True)
def muscles():
    N=normals0(); X=P0; ax=np.abs(X[:,0]); s=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1)); m={}
    ell=lambda c,r:np.sqrt((((np.stack([ax,X[:,1],X[:,2]],1)-c)/r)**2).sum(1)); soft=lambda e:s((1.2-e)/.42)
    front=s((-N[:,1]+.1)/.4); back=s((N[:,1]+.05)/.4); arm=Z['arm']
    m['chest']=soft(ell(arr(.095,-.10,1.30),arr(.105,.13,.078)))*front*(1-s((arm-.55)/.3))*s((ax-.006)/.012)
    S=h('upperarm01.L'); K=h('lowerarm01.L'); d=np.stack([ax,X[:,1],X[:,2]],1)-S; u=U(K-S); t=d@u/np.linalg.norm(K-S); on=s((arm-.4)/.3)
    r=np.linalg.norm(d-(d@u)[:,None]*u,axis=1)
    m['delts']=soft(ell(S+arr(.012,0,.0),arr(.075,.085,.082)))*s((N[:,2]+np.sign(X[:,0])*N[:,0]+.2)/.5)
    m['tri']=s((t-.28)/.2)*s((.95-t)/.2)*(r<.09)*on*back
    m['abs']=s((.088-ax)/.02)*s((X[:,2]-1.045)/.02)*s((1.222-X[:,2])/.03)*front*s((ax-.002)/.008)
    H=h('upperleg01.L')[2]; kz=h('lowerleg01.L')[2]; leg=s((.25-arm)/.2)
    m['quads']=s((X[:,2]-kz-.035)/.07)*s((H-.0-X[:,2])/.10)*s((-N[:,1]+.35)/.8)*leg
    m['hams']=s((X[:,2]-kz-.03)/.07)*s((H-.06-X[:,2])/.08)*s((N[:,1]+.25)/.8)*leg
    m['glutes']=soft(ell(arr(.085,.09,.93),arr(.095,.12,.095)))*back*leg
    m['calves']=s((X[:,2]-.22)/.09)*s((kz-.03-X[:,2])/.07)*s((N[:,1]+.25)/.8)*leg
    return m
