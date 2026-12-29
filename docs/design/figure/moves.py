import numpy as np, copy
from rig import *
N_=neutral
AN=h('foot.L')[2]; mir=lambda v:v*arr(-1,1,1)
def both(p,k,v): p[k]={'L':np.asarray(v,float),'R':mir(np.asarray(v,float))}
def mk(**k):
    p=N_()
    for a,b in k.items():
        if a in('hand','hdir','palm','el','ank','fdir','kn'): 
            if isinstance(b,dict): p[a]={s:np.asarray(v,float) for s,v in b.items()}
            else: both(p,a,b)
        elif a=='toe' and not isinstance(b,dict): p[a]={'L':b,'R':b}
        else: p[a]=b
    return p
sm=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
cyc=lambda t:.5-.5*np.cos(2*np.pi*t)           # 0..1..0
# --- floor family: a straight line from ankles to shoulders
SH=(h('upperarm01.L')+h('upperarm01.R'))/2; LEG=np.linalg.norm(h('foot.L')-h('upperleg01.L')); BODY=SH[2]-hip0[2]+LEG*.995
AZ=.192; TOE=-68.
def line(sz,ya=.80,**k):
    th=np.arcsin((sz-AZ)/BODY); c,s=np.cos(th),np.sin(th); d=arr(0,-c,s); pel=arr(0,ya,AZ)+d*LEG*.995
    p=mk(pel=pel,pit=90-np.degrees(th),ank=(.10,ya,AZ),fdir=(0,-.36,-1),toe=TOE,kn=(0,-.3,-1),neck=-14.,**k)
    p['_sh']=pel+d*(SH[2]-hip0[2]); return p
TOPZ=.584; HY=line(TOPZ)['_sh'][1]-.0
def pushup(u):
    p=line(TOPZ-.319*u,clav=0.,curl=0.)
    both(p,'hand',(.255,HY+.05,.050)); both(p,'hdir',(.08,-1,-.13)); both(p,'palm',(0,.0,-1)); both(p,'el',(.75,.9,-.12)); return p
def plank(t):
    b=np.sin(2*np.pi*t); p=line(.385+.004*b,curl=.75); p['sp']=1.2*b; y=p['_sh'][1]
    y=line(.385)['_sh'][1]
    both(p,'hand',(.16,y-.235,.045)); both(p,'hdir',(-.1,-1,0)); both(p,'palm',(-1,0,-.15)); both(p,'el',(.12,.35,-1)); return p
# legs driven by hip and knee angle: 0 points ahead of him, 90 straight down, 180 straight back
L1=np.linalg.norm(h('lowerleg01.L')-h('upperleg01.L')); L2=np.linalg.norm(h('foot.L')-h('lowerleg01.L'))
def legang(p,s):
    M=solve(p); S=ap(M['root'],h('upperleg01.'+s)); K=ap(M['lowerleg01.'+s],h('lowerleg01.'+s)); A=ap(M['foot.'+s],h('foot.'+s)); f=lambda d:(np.degrees(np.arctan2(-d[2],-d[1]))+90)%360-90
    d1,d2=U(K-S),U(A-K); return arr(f(d1),f(d2),d1[0],d2[0])
def legset(p,s,g,foot=None):
    M=solve(p); S=ap(M['root'],h('upperleg01.'+s)); dr=lambda a,x:arr(x,-np.cos(np.radians(a))*np.sqrt(1-x*x),-np.sin(np.radians(a))*np.sqrt(1-x*x))
    K=S+dr(g[0],g[2])*L1; A=K+dr(g[1],g[3])*L2; p['ank'][s]=A; p['kn'][s]=K-(S+A)/2
    if foot is not None: p['fdir'][s]=dr(foot,0.)
def climb(t):
    p=pushup(.055); 
    for s in 'LR': p['ank'][s]=p['ank'][s]+arr(0,-.035,0)
    p['pel']=p['pel']+arr(0,-.004,.050+.012*np.cos(4*np.pi*t)); p['pit']+=6.5; base={s:legang(p,s) for s in 'LR'}; q0=copy.deepcopy(p)
    ab=[(lambda q:sm((q-.03)/.21) if q<.5 else 1-sm((q-.5)/.20))((t+ph)%1) for ph in(0.,.5)]
    hl=.065*max(np.sin(np.pi*a_) for a_ in ab); p['pel']=p['pel']+arr(0,0,hl); p['pit']+=np.degrees(hl/.50)   # hips pivot about the shoulders, so the hands stay put
    for s,ph,sg in(('L',0.,1),('R',.5,-1)):
        q=(t+ph)%1; a=sm((q-.03)/.21) if q<.5 else 1-sm((q-.5)/.20)
        if a<=0: continue
        fr=arr(56,137,sg*.24,sg*.06); g=base[s]*(1-a)+fr*a; g[1]+=22*np.sin(np.pi*a); g[2]+=sg*.10*np.sin(np.pi*a)
        legset(p,s,g,foot=g[1]-90+22*a); p['toe'][s]=TOE*(1-min(1,a*3))
    return ground(p)
_FT={s:P0[(W[:,ix['foot.'+s]]+W[:,ix['toes.'+s]]>.6)] for s in 'LR'}
_TW={s:(W[:,ix['toes.'+s]]/np.maximum(W[:,ix['foot.'+s]]+W[:,ix['toes.'+s]],1e-9))[(W[:,ix['foot.'+s]]+W[:,ix['toes.'+s]]>.6)][:,None] for s in 'LR'}
def footmin(p,s):
    M=solve(p); a=_FT[s]; f=a@M['foot.'+s][:3,:3].T+M['foot.'+s][:3,3]; t=a@M['toes.'+s][:3,:3].T+M['toes.'+s][:3,3]
    return (f*(1-_TW[s])+t*_TW[s])[:,2].min()
def ground(p,floor=.002):
    for s in 'LR':
        if footmin(p,s)>=floor: continue
        d=U(p['fdir'][s]); hz=U(arr(d[0],d[1],0) if np.hypot(d[0],d[1])>.2 else arr(0,-1,0)); el=np.arcsin(np.clip(d[2],-1,1))
        at=lambda e:hz*np.cos(e)+arr(0,0,np.sin(e))
        lo,hi=el,max(el,-.35)
        for _ in range(12):
            m=(lo+hi)/2; p['fdir'][s]=at(m)
            if footmin(p,s)<floor: lo=m
            else: hi=m
        p['fdir'][s]=at(hi)
        for _ in range(3):
            z=footmin(p,s)
            if z<floor: p['ank'][s]=p['ank'][s]+arr(0,0,floor-z)
    return p
def stand(**k): return mk(**k)
def squat(u):
    # posture, depth and hands measured from the logged-out first screen's squat (keys UP and SQ there)
    p=mk(pel=(0,.02+.24*u,hip0[2]-.012-.444*u),pit=35.5*u,sp=-9.5*u,neck=-23*u,ank=(.165,0,AN),fdir=(.15,-1,0),kn=(.34,-1,.05),curl=.08,clav=6.)
    M=solve(p); Rc=M['spine01'][:3,:3]; a_=arr(0,SH[1],1.15); base=ap(M['spine02'],a_)
    for k,sg in(('L',1),('R',-1)):
        p['hand'][k]=base+Rc@arr(sg*.040,-.29,SH[2]-.025-1.15)
        p['hdir'][k]=Rc@U(arr(-sg*.02,-.10,1)); p['palm'][k]=Rc@arr(-sg,0,0); p['el'][k]=Rc@arr(sg*.60,-.15,-.75)
    return p
def squat_at(t):
    """One rep on the first screen's clock: .72 s down, .08 held, .52 s up, .12 held."""
    return squat(sm(t/.72) if t<.72 else 1. if t<.80 else 1-sm((t-.80)/.52) if t<1.32 else 0.)
def arms_arc(p,al,fwd=.10,r=.555):
    M=solve(p); 
    for s,sg in(('L',1),('R',-1)):
        S=ap(M['clavicle.'+s],h('upperarm01.'+s)); a=np.radians(al); d=arr(sg*np.sin(a),-fwd,-np.cos(a)); p['hand'][s]=S+U(d)*r
        p['hdir'][s]=U(d); k=sm((al-40)/60); p['palm'][s]=arr(-sg*(1-k),-k,0)+arr(-sg*sm((al-120)/50)*.25,0,0); p['el'][s]=arr(sg*.4*(1-k),1,-.3*k)
def jack(u):
    a=sm(u); hop=.075*np.sin(np.pi*np.clip(u,0,1)); bend=.02+.018*(1-np.sin(np.pi*u))
    x=.085+.30*a; dz=np.sqrt(max(LEG**2-(x-.11)**2,0)); p=mk(pel=(0,0,AN+dz-bend+hop),ank=(x,0,AN+hop+.02*np.sin(np.pi*u)),fdir=(.16+.18*a,-1,-.32*np.sin(np.pi*u)),kn=(.25+.3*a,-1,0),clav=28*sm((u-.2)/.8),curl=.16)
    arms_arc(p,14+142*a); return p
HB=P0[(np.abs(P0[:,0])<.02)&(np.abs(P0[:,2]-1.60)<.012),1].max()   # back of the skull
def situp(u):
    p=mk(pel=(0,.30,.090+.012*u),pit=-91+51*u,sp=46*u,neck=4+12*u,ank=(.13,-.27,AN),fdir=(.06,-1,0),kn=(.12,-.4,1),curl=.12,space=1.,clav=6.)
    both(p,'hand',(.098,HB+.028,1.585)); both(p,'hdir',(-1,.06,.10)); both(p,'palm',(0,-1,0)); both(p,'el',(1,-.05-.25*u,-.10-.20*u)); p['curl']=.3; return p
def lunge(t):
    # left leg in the first half, right in the second; down and up mirror each other
    h2=(t%.5)*2; u=np.clip((1-abs(2*h2-1))*1.18,0,1); step=sm(u/.55); low=sm((u-.38)/.62); lead='L' if t<.5 else 'R'; o='R' if lead=='L' else 'L'; sg=1 if lead=='L' else -1
    p=mk(ank=(.11,.12,AN),curl=.25,space=2.)
    f=p['ank'][lead]; f=arr(sg*.12,.12-.70*step,AN+.085*np.sin(np.pi*step)*(low<.02)); p['ank'][lead]=f
    lift=sm(step*.35+low*.65); p['ank'][o]=arr(-sg*.12,.12+.055*0-.02*lift,AN+.075*lift+.03*lift); p['fdir'][o]=arr(-sg*.05,-1+.42*lift,-.86*lift); p['toe'][o]=-58*lift
    p['pel']=arr(0,.12-.315*step,hip0[2]-.012-.075*step*(1-low)-.40*low); p['pit']=4*low+3*step; p['kn'][o]=arr(-sg*.05,-1,-.9*low); p['kn'][lead]=arr(sg*.08,-1,0)
    both(p,'hand',(.215,-.05,1.075)); both(p,'hdir',(-.25,-.72,-.62)); both(p,'palm',(-1,.1,-.1)); both(p,'el',(1,.75,.05)); return p
def gait(t,knee=0.):
    p=mk(curl=.55); bob=-.022-.016*np.cos(4*np.pi*t+.4)
    p['pel']=arr(0,0,hip0[2]+bob-.004); p['pit']=3.; p['tw']=9*np.cos(2*np.pi*t); p['yaw']=-5*np.cos(2*np.pi*t)
    for s,ph,sg in(('L',0.,1),('R',.5,-1)):
        q=(t+ph)%1; st=.60; amp=.30
        if q<st:
            k=q/st; y=-amp+2*amp*k; heel=sm((.16-k)/.16); push=sm((k-.62)/.38); z=AN+.10*push**1.3+.012*heel; fd=arr(sg*.08,-1,.30*heel-1.05*push); to=-42*push
        else:
            k=(q-st)/(1-st); e=sm(k); y=amp-2*amp*e; z=AN+.10*(1-k)**1.3+.085*np.sin(np.pi*k)+.012*k; fd=arr(sg*.08,-1,-1.05*(1-sm(k*1.7))+.30*sm((k-.45)/.55)); to=-42*(1-sm(k*2.5))
        p['ank'][s]=arr(sg*.085,y,z); p['fdir'][s]=fd; p['toe'][s]=to; p['kn'][s]=arr(sg*.05,-1,0)
        w=np.cos(2*np.pi*(q)); a=np.radians(-4+26*w) # arm opposes its leg
        M=None; S=arr(sg*.215,-.0,1.375+bob); bend=.30+.22*(1-w)/2
        d=arr(sg*.10,np.sin(a),-np.cos(a)); El=S+U(d)*.27; fa=a-np.radians(28+22*(1-w)/2); d2=arr(-sg*.06,np.sin(fa),-np.cos(fa)); p['hand'][s]=El+U(d2)*.25
        p['hdir'][s]=d2; p['palm'][s]=arr(-sg,0,0); p['el'][s]=arr(sg*.25,1,-.1)
    return p
def march(t):
    p=mk(curl=.8); p['pel']=arr(0,0,hip0[2]-.014+.012*abs(np.cos(2*np.pi*t)))
    for s,ph,sg in(('L',0.,1),('R',.5,-1)):
        up=max(0,np.sin(2*np.pi*(t+ph)))**.85; p['ank'][s]=arr(sg*.10,-.20*up,AN+.40*up); p['fdir'][s]=arr(sg*.08,-1,-.45*up); p['kn'][s]=arr(sg*.08,-1,.1)
        w=np.sin(2*np.pi*(t+ph)); a=np.radians(4+30*w); S=arr(sg*.215,0,1.375); El=S+U(arr(sg*.14,np.sin(a),-np.cos(a)))*.262; fa=a-np.radians(92); d2=arr(-sg*.12,np.sin(fa),-np.cos(fa)); p['hand'][s]=El+U(d2)*.245
        p['hdir'][s]=d2; p['palm'][s]=arr(-sg,0,0); p['el'][s]=arr(sg*.2,1,-.4)
    return p
# burpee keys
PY=HY+.05
def crouch():
    p=mk(pel=(0,.035,.405),pit=56,sp=30,neck=-30,ank=(.17,-.24,AN),fdir=(.25,-1,0),kn=(.42,-1,.35),curl=0.)
    both(p,'hand',(.215,PY,.050)); both(p,'hdir',(.08,-1,-.13)); both(p,'palm',(0,0,-1)); both(p,'el',(.7,.6,0)); return p
def upright():
    p=mk(pel=(0,-.24,hip0[2]-.016),ank=(.17,-.24,AN),curl=.3); arms_arc(p,14); return p
def reach(z,pt):
    p=mk(pel=(0,-.24,hip0[2]-.008+z),ank=(.15,-.24,AN+z+pt*.05),fdir=(.12,-1,-1.1*pt),clav=28.,curl=.3,neck=-6.); arms_arc(p,166); return p
def arms_front(p,al,r=.553,w=1.):
    """Arms swing forward and up in front of him, elbows and palms turning with them."""
    M=solve(p); a=np.radians(al)
    for s,sg in(('L',1),('R',-1)):
        S=ap(M['clavicle.'+s],h('upperarm01.'+s)); d=U(arr(sg*.12,-np.sin(a),-np.cos(a))); mx=lambda o,n:np.asarray(o)*(1-w)+np.asarray(n)*w
        p['hand'][s]=mx(p['hand'][s],S+d*r); p['hdir'][s]=mx(p['hdir'][s],d); p['palm'][s]=mx(p['palm'][s],arr(-sg,-.15,0)); p['el'][s]=mx(p['el'][s],arr(sg*.45,np.cos(a),-np.sin(a)))
def landing():
    p=mk(pel=(0,-.17,hip0[2]-.13),pit=20.,sp=6.,neck=-12.,ank=(.17,-.24,AN),kn=(.3,-1,0),fdir=(.2,-1,0),curl=.16,clav=14.); return p
def burpee(t):
    pk=pushup(0.); st=upright(); cr=crouch(); arms_front(st,8); pk['kn']['L']=arr(.05,-.3,-1); pk['kn']['R']=arr(-.05,-.3,-1)
    K=[(0,st),(.15,cr),(.19,cr),(.30,pk),(.40,pk),(.51,cr),(.55,cr),(.68,reach(.0,.75)),(.75,reach(.17,1.)),(.82,reach(.0,.55)),(.88,landing()),(1,st)]
    for (a,p),(b,q) in zip(K,K[1:]):
        if t<=b:
            x=(t-a)/(b-a); r=lerp({i:v for i,v in p.items() if i!='_sh'},{i:v for i,v in q.items() if i!='_sh'},sm(x))
            if (a,b) in((.19,.30),(.40,.51)):   # hips lift, both feet hop together, legs unfold behind him
                k=sm(x); up=np.sin(np.pi*x); r['pel']=r['pel']+arr(0,.0,.215*up); r['pit']=r['pit']+24*up
                for s,sg in(('L',1),('R',-1)):
                    g=legang(p,s)*(1-k)+legang(q,s)*k; g[1]+=20*up; legset(r,s,g,foot=g[1]-90+18*up); w=min(1,min(x,1-x)*6)
                    r['fdir'][s]=r['fdir'][s]*w+(p if x<.5 else q)['fdir'][s]*(1-w); tq=(p if x<.5 else q); r['toe'][s]=tq['toe'][s]*(1-w)
            break
    if t>.55:
        al=30+130*sm((t-.55)/.15) if t<.80 else 160-152*sm((t-.80)/.18); r['curl']=.16; r['clav']=30*sm((al-60)/90); arms_front(r,al,w=sm((t-.55)/.05))
    elif t<.15: arms_front(r,8+34*sm(t/.15),w=1-sm((t-.05)/.10))
    return ground(r)
MOVES={ # fn, unique frames, loop order ('pp' plays there and back), seconds, hero phase
 'pushups':(lambda i,n:pushup(sm(i/(n-1))),17,'pp',1.6),
 'squats':(lambda i,n:squat_at(1.44*i/n),36,'loop',1.44),
 'plank':(lambda i,n:plank(i/(n-1)/2-.25),8,'pp',2.8),
 'jumping_jacks':(lambda i,n:jack(i/(n-1)),12,'pp',1.1),
 'burpees':(lambda i,n:burpee(i/n),56,'loop',2.9),
 'sit_ups':(lambda i,n:situp(sm(i/(n-1))),19,'pp',2.0),
 'mountain_climbers':(lambda i,n:climb(i/n),20,'loop',1.0),
 'lunges':(lambda i,n:lunge(i/n),56,'loop',3.2),
 'walk':(lambda i,n:gait(i/n),24,'loop',1.1),
 'any_daily':(lambda i,n:march(i/n),24,'loop',1.1)}
