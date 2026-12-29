import bpy,sys,math,numpy as np,os,time,json
from mathutils import Vector
import rig,moves
from rig import Z,P0,arr
args=sys.argv[1:]
TONE={'walk':'#22A565','any_daily':'#D9952B'}; PURPLE='#7D69E3'
MUS={'pushups':dict(chest=1,delts=.8,tri=1),'squats':dict(quads=1,glutes=1,hams=.7),'plank':dict(abs=1,delts=.6),'jumping_jacks':dict(delts=1,calves=1,quads=.6),
 'burpees':dict(quads=1,chest=1,delts=.8,abs=.7),'sit_ups':dict(abs=1),'mountain_climbers':dict(abs=1,quads=.8,delts=.6),'lunges':dict(quads=1,glutes=1,hams=.7),'walk':dict(calves=1,hams=.7,glutes=.7),'any_daily':{}}
# az: degrees round from straight ahead of him toward his right side, el, look-at (y,z), width of view in metres, mat (x,y size, centre y)
VIEW={'pushups':(62,17,(-.12,.36),2.35,(.78,2.0,-.02)),'plank':(62,17,(-.05,.33),2.35,(.78,2.0,.0)),'mountain_climbers':(62,17,(-.1,.38),2.35,(.78,2.0,-.02)),
 'squats':(50,10,(.0,.80),2.45,(.8,1.35,.04)),'jumping_jacks':(20,8,(0,1.06),2.95,(1.5,.85,0)),'burpees':(56,11,(-.02,1.03),3.12,(.78,2.1,-.02)),
 'sit_ups':(66,17,(.18,.40),2.35,(.78,2.0,.18)),'lunges':(56,10,(-.06,.80),2.5,(.8,1.75,-.05)),'walk':(52,8,(0,.88),2.35,None),'any_daily':(40,9,(0,.80),2.45,(.8,1.2,0))}
def lin(hx): 
    c=[int(hx[i:i+2],16)/255 for i in(1,3,5)]; return tuple(x/12.92 if x<.04045 else((x+.055)/1.055)**2.4 for x in c)+(1,)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
f=Z['faces']; me=bpy.data.meshes.new('man'); me.from_pydata(P0.tolist(),[],[tuple(int(a) for a in q if a>=0) for q in f]); me.update()
me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
ob=bpy.data.objects.new('man',me); sc.collection.objects.link(ob)
a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',P0.astype(np.float32).ravel())
a=me.attributes.new('arm','FLOAT','POINT'); a.data.foreach_set('value',Z['arm'].astype(np.float32))
mus=me.attributes.new('mus','FLOAT','POINT'); masks=rig.muscles()
SKIN,SHORT,SHOE='#B4BDCC','#2A3650','#E9EDF4'
m=bpy.data.materials.new('man'); m.use_nodes=True; nt=m.node_tree; nd=nt.nodes; lk=nt.links; bs=nd['Principled BSDF']
def attr(nm): n=nd.new('ShaderNodeAttribute'); n.attribute_name=nm; return n
def mr(v,lo,hi): n=nd.new('ShaderNodeMapRange'); n.interpolation_type='SMOOTHSTEP'; n.inputs[1].default_value=lo; n.inputs[2].default_value=hi; lk.new(v,n.inputs[0]); return n.outputs[0]
def mul(x,y): n=nd.new('ShaderNodeMath'); n.operation='MULTIPLY'; lk.new(x,n.inputs[0]); (lk.new(y,n.inputs[1]) if not isinstance(y,(int,float)) else setattr(n.inputs[1],'default_value',y)); return n.outputs[0]
def mix(fac,c1,c2):
    n=nd.new('ShaderNodeMix'); n.data_type='RGBA'; lk.new(fac,n.inputs[0])
    for s,c in((6,c1),(7,c2)): (lk.new(c,n.inputs[s]) if hasattr(c,'links') else setattr(n.inputs[s],'default_value',c))
    return n.outputs[2]
sep=nd.new('ShaderNodeSeparateXYZ'); lk.new(attr('rest').outputs['Vector'],sep.inputs[0]); z=sep.outputs[2]; arm=attr('arm').outputs['Fac']; mu=attr('mus').outputs['Fac']
hem,waist,shz=float(Z['hem']),float(Z['waist']),float(Z['shz']); e=.0012
shorts=mul(mul(mr(z,hem-e,hem+e),mr(z,waist+e,waist-e)),mr(arm,.35,.25))
band=mul(mr(z,waist-.028-e,waist-.028+e),mr(z,waist+e,waist-e))
shoe=mr(z,shz+e,shz-e); sole=mr(z,.0235,.0215)
toneN=nd.new('ShaderNodeRGB'); 
c=mix(shorts,lin(SKIN),toneN.outputs[0]); c=mix(mul(mu,.92),c,toneN.outputs[0]); c=mix(shoe,c,lin(SHOE)); c=mix(sole,c,lin('#9AA3B8'))
lk.new(c,bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=.62; bs.inputs['Specular IOR Level'].default_value=.3
me.materials.append(m)
# mat
mm=bpy.data.materials.new('mat'); mm.use_nodes=True; mb=mm.node_tree.nodes['Principled BSDF']; mb.inputs['Roughness'].default_value=.85; mb.inputs['Specular IOR Level'].default_value=.1
def area(loc,size,power,at=(0,0,.7),col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); return o
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.86,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.42
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.lens=85; cd.sensor_width=36
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=3; cy.diffuse_bounces=2; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.05
sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.use_persistent_data=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
extra=[]
def setup(act,plain=True):
    global extra
    for o in extra: bpy.data.objects.remove(o)
    extra=[]; az,el,(ty,tz),wid,mat=VIEW[act]; t=lin(TONE.get(act,PURPLE)); toneN.outputs[0].default_value=t
    v=np.zeros(len(P0),np.float32)
    if not plain:
        for k,s in MUS[act].items(): v=np.maximum(v,masks[k]*s)
    mus.data.foreach_set('value',v.astype(np.float32))
    a,b=math.radians(az),math.radians(el); d=wid*cd.lens/cd.sensor_width
    di=Vector((-math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b))); tg=Vector((0,ty,tz)); cam.location=tg+di*d; cam.rotation_euler=(-di).to_track_quat('-Z','Y').to_euler()
    right=Vector((-math.cos(a),math.sin(a),0)) ; right=(-di).cross(Vector((0,0,1))).normalized(); fw=Vector((di.x,di.y,0)).normalized()
    extra+=[area(tg+fw*2.2-right*2.0+Vector((0,0,2.6)),1.8,92,tg),area(tg-fw*2.4+right*1.6+Vector((0,0,1.9)),1.2,95,tg,(.86,.92,1)),area(tg+fw*2.5+right*2.6+Vector((0,0,.8)),2.4,10,tg)]
    if mat:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,mat[2],-.0125)); o=bpy.context.object; o.scale=(mat[0],mat[1],.025); bpy.ops.object.transform_apply(location=False,scale=True)
        bv=o.modifiers.new('b','BEVEL'); bv.width=.011; bv.segments=3; o.data.materials.append(mm); mb.inputs['Base Color'].default_value=[a*.3+b*.7 for a,b in zip(t if act!='any_daily' else lin('#5E6C8C'),lin('#2A3552'))]; extra.append(o)
    else:
        bpy.ops.mesh.primitive_plane_add(size=6); o=bpy.context.object; o.is_shadow_catcher=True; extra.append(o)
def frame(p):
    v,M=rig.skin(p); v[:,2]=np.maximum(v[:,2],0); me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.update(); return v
if __name__=='__main__':
    mode=args[0]
    if mode=='test':   # act:i,j,...  low-res look
        sc.render.resolution_x,sc.render.resolution_y=600,524; cy.samples=10
        for spec in args[1:]:
            act,fr=spec.split(':'); setup(act); fn,n,_,_=moves.MOVES[act]
            for i in fr.split(','):
                t0=time.time(); v=frame(fn(int(i),n)); sc.render.filepath=os.path.abspath(f'test/{act}-{int(i):02d}.png'); bpy.ops.render.render(write_still=True); print('DONE',act,i,'minz %.3f'%v[:,2].min(),'%.1fs'%(time.time()-t0),flush=True)
    else:
        sc.render.resolution_x,sc.render.resolution_y=900,786; cy.samples=int(os.environ.get('S',24))
        for act in args[1:]:
            setup(act); fn,n,_,_=moves.MOVES[act]; os.makedirs(f'frames/{act}',exist_ok=True); t0=time.time()
            for i in range(n):
                fp=os.path.abspath(f'frames/{act}/{i:02d}.png')
                if os.path.exists(fp): continue
                frame(fn(i,n)); sc.render.filepath=fp; bpy.ops.render.render(write_still=True)
            print('DONE',act,n,'%.0fs'%(time.time()-t0),flush=True)
