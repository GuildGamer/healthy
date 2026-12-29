"""frames/<activity>/*.png -> sheet and tile animated WebP, plus a still for Reduce Motion."""
import sys,glob,os,numpy as np,webp
from PIL import Image
import moves
HERO={'pushups':0,'squats':18,'sit_ups':12,'plank':0,'jumping_jacks':11,'mountain_climbers':0,'burpees':21,'lunges':14,'walk':0,'any_daily':6}
def clean(im,act):
    if act!='walk': return im
    a=np.asarray(im).astype(float).copy(); H,W=a.shape[:2]   # keep only the shadow pooled under his feet
    y,x=np.mgrid[:H,:W]; body=a[...,3]>200; ys,xs=np.where(body&(a[...,:3].max(2)>60)); by=ys.max()-14; cx=W*.5
    r=np.sqrt(((x-cx)/(W*.27))**2+((y-by+18)/(H*.075))**2); m=np.clip(1.15-r,0,1); m=m*m*(3-2*m)
    sh=a[...,:3].max(2)<40; sh&=a[...,3]<235; a[...,3]=np.where(sh,np.clip(a[...,3]-18,0,120)*m,a[...,3]); return Image.fromarray(a.astype('uint8'))
def enc(fr,ms,q,path):
    cfg=webp.WebPConfig.new(quality=q,method=4); cfg.ptr.alpha_quality=80
    e=webp.WebPAnimEncoder.new(fr[0].width,fr[0].height,webp.WebPAnimEncoderOptions.new(minimize_size=True,allow_mixed=True)); t=0
    for f in fr: e.encode_frame(webp.WebPPicture.from_pil(f),round(t),cfg); t+=ms
    open(path,'wb').write(e.assemble(round(t)).buffer())
for d in('out/m','out/mt'): os.makedirs(d,exist_ok=True)
for act in sys.argv[1:] or moves.MOVES:
    _,n,order,sec=moves.MOVES[act]; fr=[clean(Image.open(f).convert('RGBA'),act) for f in sorted(glob.glob(f'frames/{act}/*.png'))]; assert len(fr)==n,(act,len(fr))
    seq=fr+fr[-2:0:-1] if order=='pp' else fr; ms=sec*1000/len(seq)
    enc(seq,ms,74,f'out/m/{act}.webp'); fr[HERO[act]].save(f'out/m/{act}-still.webp',quality=82); fr[HERO[act]].resize((330,288),Image.LANCZOS).save(f'out/mt/{act}-still.webp',quality=82)
    k=2 if len(seq)>30 else 1; enc([f.resize((330,288),Image.LANCZOS) for f in seq[::k]],ms*k,72,f'out/mt/{act}.webp')
    print(act,len(seq),'%.0f ms'%ms,os.path.getsize(f'out/m/{act}.webp')//1024,'KB',os.path.getsize(f'out/mt/{act}.webp')//1024,'KB')
