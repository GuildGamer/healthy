import cv2, numpy as np, json
from scipy.ndimage import gaussian_filter1d, convolve
from skimage.morphology import skeletonize
import importlib.util
spec=importlib.util.spec_from_file_location('v2','vec2.py')
S=4

def cr(pts, closed=False):
    n=len(pts); f=lambda p: f"{p[0]/S:.2f} {p[1]/S:.2f}"
    d="M"+f(pts[0])
    if n==2: return d+" L"+f(pts[1])
    for i in range(n if closed else n-1):
        p1=pts[i]; p2=pts[(i+1)%n]
        p0=pts[(i-1)%n] if (closed or i>0) else p1
        p3=pts[(i+2)%n] if (closed or i+2<n) else p2
        c1=p1+(p2-p0)/6; c2=p2-(p3-p1)/6
        d+=f" C{f(c1)} {f(c2)} {f(p2)}"
    return d+(" Z" if closed else "")

def resample(pts, step):
    seg=np.linalg.norm(np.diff(pts,axis=0),axis=1); L=np.concatenate([[0],np.cumsum(seg)])
    n=max(2,int(round(L[-1]/step))+1); t=np.linspace(0,L[-1],n)
    return np.stack([np.interp(t,L,pts[:,0]),np.interp(t,L,pts[:,1])],1)

def smooth_open(P, sig):
    if len(P)<5: return P
    Q=np.stack([gaussian_filter1d(P[:,0],sig,mode='nearest'),gaussian_filter1d(P[:,1],sig,mode='nearest')],1)
    # keep both ends exactly where they are (junctions must meet), blend back in
    n=len(P); k=min(int(sig*2),n//2)
    d0=P[0]-Q[0]; d1=P[-1]-Q[-1]; m=max(k*2,1)
    for q in range(min(m+1,n)):
        w=1-q/m; w=w*w*(3-2*w)
        Q[q]=Q[q]+d0*w; Q[-1-q]=Q[-1-q]+d1*w
    return Q

def graph(sk):
    sk=sk.astype(np.uint8); H,W=sk.shape
    K=np.ones((3,3),np.uint8); K[1,1]=0
    deg=convolve(sk,K,mode='constant')*sk
    node=(sk==1)&(deg!=2)
    # cluster node pixels
    nl,lab=cv2.connectedComponents(node.astype(np.uint8),8)
    cent={k:np.argwhere(lab==k).mean(0)[::-1] for k in range(1,nl)}
    seen=np.zeros_like(sk,bool); edges=[]
    nb=lambda y,x:[(y+dy,x+dx) for dy in (-1,0,1) for dx in (-1,0,1) if (dy or dx) and 0<=y+dy<H and 0<=x+dx<W and sk[y+dy,x+dx]]
    for k in range(1,nl):
        for (y,x) in np.argwhere(lab==k):
            for q in nb(y,x):
                if node[q] or seen[q]: continue
                path=[(y,x),q]; seen[q]=True; prev=(y,x); cur=q
                while True:
                    nxt=[r for r in nb(*cur) if r!=prev and not (seen[r] and not node[r]) and r not in path[-3:]]
                    ends=[r for r in nxt if node[r]]
                    if ends: path.append(ends[0]); break
                    nxt=[r for r in nxt if not seen[r]]
                    if not nxt: break
                    prev,cur=cur,nxt[0]; seen[cur]=True; path.append(cur)
                a=lab[path[0]]; b=lab[path[-1]] if node[path[-1]] else 0
                pts=np.array([[p[1],p[0]] for p in path],float)
                pts[0]=cent[a]
                if b: pts[-1]=cent[b]
                edges.append((a,b,pts))
    # loops with no nodes
    rest=(sk==1)&~seen&~node
    n2,l2=cv2.connectedComponents(rest.astype(np.uint8),8)
    loops=[]
    for k in range(1,n2):
        m=(l2==k).astype(np.uint8)
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        if cs and len(cs[0])>20: loops.append(cs[0].reshape(-1,2).astype(float))
    return edges,loops,deg

import sys, os
SM=float(os.environ.get('SM','1'))
out=[]
for i,fn in enumerate(sys.argv[1:-1]):
    im=cv2.imread(fn)
    if im.shape[1]!=180*S: im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    m=(g<200).astype(np.uint8)
    cs,_=cv2.findContours(m*255,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)
    fill=np.zeros_like(m); cv2.drawContours(fill,[c],-1,1,-1)
    ink=((g<150)&(fill>0)).astype(np.uint8)
    ink=cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    if SM>1: ink=(cv2.GaussianBlur(ink.astype(np.float32),(0,0),2.5*SM)>0.5).astype(np.uint8)
    sk=skeletonize(ink>0)
    edges,loops,deg=graph(sk)
    dti=cv2.distanceTransform(ink,cv2.DIST_L2,5); hw=float(np.median(dti[sk>0]))  # half the ink line width
    dist=cv2.distanceTransform(fill,cv2.DIST_L2,5)
    # count node degrees to find spurs
    from collections import Counter
    cnt=Counter(); 
    for a,b,p in edges: cnt[a]+=1; cnt[b]+=1 if b else 0
    outl=[]; inn=[]
    for a,b,p in edges:
        L=np.linalg.norm(np.diff(p,axis=0),axis=1).sum()
        if (b==0 or cnt[a]==1 or cnt[b]==1) and L<34: continue   # spur
        if L<6: 
            outl.append(p); continue
        sm=resample(smooth_open(p,5*SM),12)
        xs=np.clip(p[:,0].astype(int),0,dist.shape[1]-1); ys=np.clip(p[:,1].astype(int),0,dist.shape[0]-1)
        on_edge=np.median(dist[ys,xs])<max(12,hw*1.6+4)
        (outl if on_edge else inn).append(sm)
    for lp in loops:
        sm=np.stack([gaussian_filter1d(lp[:,0],5*SM,mode='wrap'),gaussian_filter1d(lp[:,1],5*SM,mode='wrap')],1)
        outl.append(np.vstack([resample(np.vstack([sm,sm[:1]]),12)]))
    # fill shape: smoothed outer contour, pulled in slightly so it sits under the stroke
    inside=(fill>0)&(ink==0)
    inside=cv2.morphologyEx(inside.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    kk=max(3,int(hw)*2+1); er=cv2.dilate(inside,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(kk,kk)))
    er=cv2.morphologyEx(er,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(kk*2+1,kk*2+1)))
    ke=max(3,int(hw*1.5)|1)
    er=(er&cv2.erode(fill,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(ke,ke)))).astype(np.uint8)
    cs2,_=cv2.findContours(er*255,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cc=max(cs2,key=cv2.contourArea).reshape(-1,2).astype(float)
    sm=np.stack([gaussian_filter1d(cc[:,0],3*SM,mode='wrap'),gaussian_filter1d(cc[:,1],3*SM,mode='wrap')],1)
    fillp=cr(resample(np.vstack([sm,sm[:1]]),8*max(1,SM*1.6))[:-1],True)
    # see-through gaps inside the hand (between a pinched thumb and finger): cut them out of the fill
    holes=((g>225)&(fill>0)).astype(np.uint8); holep=[]
    nh,lh,st,_=cv2.connectedComponentsWithStats(holes,8)
    for k in range(1,nh):
        if st[k,cv2.CC_STAT_AREA]<150: continue
        hm=cv2.dilate((lh==k).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
        hc,_=cv2.findContours(hm*255,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        hp=max(hc,key=cv2.contourArea).reshape(-1,2).astype(float)
        hs_=np.stack([gaussian_filter1d(hp[:,0],2,mode='wrap'),gaussian_filter1d(hp[:,1],2,mode='wrap')],1)
        fillp+=' '+cr(resample(np.vstack([hs_,hs_[:1]]),6)[:-1],True)
        rc,_=cv2.findContours(cv2.dilate((lh==k).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))*255,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        rp=max(rc,key=cv2.contourArea).reshape(-1,2).astype(float)
        rs=np.stack([gaussian_filter1d(rp[:,0],2,mode='wrap'),gaussian_filter1d(rp[:,1],2,mode='wrap')],1)
        holep.append(cr(resample(np.vstack([rs,rs[:1]]),6)[:-1],True))
    out.append({'holes':holep,'fill':fillp,'outline':[cr(p) for p in outl],'lines':[cr(p) for p in inn]})
json.dump(out,open(sys.argv[-1],'w')); print([ (len(o['outline']),len(o['lines'])) for o in out])
