# Original procedural models for the Partwise start page and editable examples
import bpy as b, math as m, mathutils as mu, os, json, gzip, sys
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.render.engine='CYCLES';S.cycles.samples=18;S.cycles.use_denoising=False
S.render.film_transparent=True;S.render.image_settings.file_format='PNG'
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
S.world=b.data.worlds.new('studio');S.world.use_nodes=True
S.world.node_tree.nodes.get('Background').inputs[0].default_value=(.83,.88,1,1)
S.world.node_tree.nodes.get('Background').inputs[1].default_value=.7
path=os.path.abspath('public/art');os.makedirs(path,exist_ok=True)
def rgb(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
def material(c):
 if c in b.data.materials:return b.data.materials[c]
 mat=b.data.materials.new(c);mat.use_nodes=True
 ps=mat.node_tree.nodes.get('Principled BSDF')
 ps.inputs['Base Color'].default_value=rgb(c)
 ps.inputs['Roughness'].default_value=.28 if c!=ink else .19
 ps.inputs['Metallic'].default_value=.54 if c in [dark,metal] else .07
 if c==ice:ps.inputs['Emission Color'].default_value=rgb(c);ps.inputs['Emission Strength'].default_value=2
 return mat
orange='FF710A';dark='343E55';ink='0F1D33';metal='96ABC8';ice='5DF6FF';white='FBFBF8';blue='3371F2';turq='0DA686'
def finish(c,r=0,name=''):
 o=b.context.object;o.data.materials.append(material(c))
 if name:o.name=name
 if r:
  mod=o.modifiers.new('Rounded','BEVEL');mod.width=r;mod.segments=6;mod.harden_normals=True
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def box(p,d,c,r=.06,rot=(0,0,0),name=''):
 b.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot);o=b.context.object
 o.scale=d;b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return finish(c,r,name)
def ball(p,d,c,name=''):
 b.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=1,location=p)
 o=finish(c,0,name);o.scale=d if type(d)==tuple else (d,d,d)
 for f in o.data.polygons:f.use_smooth=True
 return o
def cyl(p,r,h,c,axis='z',bevel=.04):
 b.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h,location=p,rotation={'x':(0,pi/2,0),'y':(pi/2,0,0),'z':(0,0,0)}[axis]);return finish(c,bevel)
def cut(o,t):
 mod=o.modifiers.new('cut','BOOLEAN');mod.operation='DIFFERENCE';mod.object=t
 b.context.view_layer.objects.active=o;b.ops.object.modifier_apply(modifier=mod.name)
 b.data.objects.remove(t,do_unlink=True)
def beam(a,h,r,c):
 v=mu.Vector(h)-mu.Vector(a);o=cyl((mu.Vector(a)+mu.Vector(h))*.5,r,v.length,c,bevel=.035)
 o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def aim(o,loc):o.rotation_euler=(mu.Vector(loc)-o.location).to_track_quat('-Z','Y').to_euler()
def render(key,target,dist,pos=(5,-9,5),width=430,height=330,project=False):
 if project:
  parts=[]
  dg=b.context.evaluated_depsgraph_get()
  for obj in list(S.objects):
   if obj.type!='MESH':continue
   ev=obj.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles()
   parts.append(dict(name=obj.name,color='#'+obj.data.materials[0].name,pts=[[round(t*18,5) for t in (obj.matrix_world@v.co)] for v in mesh.vertices],tris=[list(f.vertices) for f in mesh.loop_triangles]))
   ev.to_mesh_clear()
  with gzip.open(path+'/'+key+'.json.gz','wt') as f:json.dump(parts,f,separators=(',',':'))
 b.ops.object.camera_add(location=mu.Vector(pos)+mu.Vector(target));cam=b.context.object
 aim(cam,target);S.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=dist
 for loc,energy,size in [((-4,-5,9),760,5),((5,2,7),940,4),((5,-5,4),230,5)]:
  b.ops.object.light_add(type='AREA',location=loc);o=b.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,target)
 S.render.resolution_x=width;S.render.resolution_y=height;S.render.resolution_percentage=100;S.render.filepath=path+'/'+key+'.png'
 b.ops.render.render(write_still=True)
 b.ops.object.select_all(action='SELECT');b.ops.object.delete()
# Pip
for i in [-1,1]:
 x=.55*i
 cyl((x,0,.68),.31,.85,dark)
 cyl((x,0,.76),.32,.14,metal)
 box((x,-.14,.32),(.95,1.31,.55),orange,.19,name='Boot')
 box((x,-.14,.11),(.91,1.27,.21),dark,.09)
box((0,0,1.04),(1.59,1.02,.42),dark,.17)
box((0,0,1.66),(1.87,1.26,1.36),orange,.29,name='Torso')
box((0,-.61,1.67),(1.22,.15,.7),white,.065)
box((-.16,-.699,1.68),(.7,.07,.38),ink,.03)
for i in range(3):box((-.37+i*.21,-.744,1.68),(.115,.026,.2),ice,.012)
cyl((.39,-.716,1.67),.112,.09,orange,'y')
cyl((0,0,2.38),.48,.42,dark)
box((0,0,3.37),(2.92,1.88,1.8),orange,.43,name='Head')
box((0,-.761,3.36),(2.64,.57,1.53),dark,.276,name='Trim')
box((0,-.84,3.36),(2.53,.55,1.42),ink,.27,name='Visor')
for i in [-1,1]:
 box((.59*i,-1.114,3.47),(.25,.16,.51),ice,.079,name='Eye')
 cyl((i*1.48,0,3.35),.454,.21,dark,'x')
 cyl((i*1.63,0,3.35),.353,.19,white,'x')
 cyl((i*1.74,0,3.35),.18,.085,orange,'x')
for i in range(11):
 a=pi*(1.2+.6*i/10);ball((.294*cos(a),-1.125,3.31+.21*sin(a)),.038,ice,'Smile')
cyl((0,0,4.29),.23,.17,dark);cyl((0,0,4.59),.074,.63,metal);ball((0,0,4.92),.214,orange,'Antenna')
for j in [-1,1]:
 shoulder=(j*.98,0,1.94);elbow=(1.69,-.03,1.64) if j==1 else (-1.58,0,1.35);end=(2.19,-.16,2.46) if j==1 else (-1.72,-.29,.92)
 for p in [shoulder,elbow,end]:ball(p,.29,dark)
 beam(shoulder,elbow,.26,white);beam(elbow,end,.25,orange)
 cyl(elbow,.21,.65,dark,'y')
 cyl((elbow[0],-.34,elbow[2]),.13,.075,metal,'y')
 x,y,z=end
 box((x,y,z+j*.21),(.81,.55,.41),dark,.13)
 for i in [-1,1]:
  box((x+.33*i,y,z+j*.51),(.21,.46,.55),dark,.085)
  box((x+.255*i,y,z+j*.8),(.35,.43,.205),white,.06)
render('pip',(.28,0,2.52),7.2,(5,-12,3.1),900,720,True)
# modeling bracket
base=box((0,0,.23),(3.8,3.5,.46),blue,.14)
for i in [-1,1]:cut(base,cyl((i*1.17,-.85,.2),.29,1,white))
wall=box((0,.93,1.48),(3.8,.79,2.86),blue,.33)
cut(wall,cyl((0,.93,1.69),.8,1.9,white,'y'))
for i in [-1,1]:box((i*1.46,.065,1.03),(.42,2.4,.48),blue,.12,(.91,0,0))
render('bracket',(0,0,1.32),6.5,(7,-10,7),project=True)
# gears
for x,y,r,teeth,col,h in [(-.63,.34,1.49,18,turq,.89),(1.52,-.85,.92,12,'5bd2b3',.75)]:
 body=cyl((x,y,h*.5),r,h,col)
 cut(body,cyl((x,y,0),r*.32,3,white))
 for i in range(teeth):
  a=i*2*pi/teeth;box((x+r*cos(a),y+r*sin(a),h/2),(.45,.29,h),col,.045,(0,0,a))
 for i in range(6):
  a=i*pi/3;cut(body,cyl((x+r*.65*cos(a),y+r*.65*sin(a),0),r*.135,3,white))
render('gear',(0,0,.49),6.3,(3,-8,8))
# sculpted bunny
lav='A77CE9';plum='4D3159'
ball((0,0,1),(.92,.78,.96),lav);ball((0,-.2,2.14),(1.16,.99,.97),lav)
for i in [-1,1]:
 o=ball((i*.53,0,3.27),(.38,.36,1.01),lav);o.rotation_euler.y=.19*i
 o=ball((i*.53,-.287,3.34),(.22,.081,.69),'F8C0E0');o.rotation_euler.y=.19*i
 ball((i*.52,-1.068,2.19),(.112,.096,.148),plum)
 ball((i*.69,-.96,1.98),(.147,.071,.086),'FFB9DB')
 ball((i*.8,-.46,1.03),(.31,.27,.46),lav)
 ball((i*.58,-.53,.35),(.44,.49,.33),lav)
ball((0,-1.21,2.035),(.116,.09,.09),plum);ball((0,-.77,.88),(.48,.11,.47),'EDCBFB')
render('bunny',(0,0,2.1),6.35,(4,-10,3.5),project=True)
# little house
box((0,0,.126),(4.6,3.75,.25),'A4C7A3',.1)
box((0,.15,1.12),(3.35,2.49,2),white)
for i in [-1,1]:
 box((i*.92,.11,2.69),(2.44,3.05,.25),'F36643',.055,(0,i*.63,0))
 box((i*1.025,-1.11,1.35),(.8,.14,.83),'485B80')
 for j in [-1,1]:box((i*1.025+j*.173,-1.19,1.35),(.28,.08,.7),'B3E4FB',.025)
box((0,-1.115,.882),(.65,.17,1.29),'CD8453')
box((0,-1.365,.25),(.91,.66,.13),white)
for i in [-1,1]:box((1.68,.55*i,1.35),(.1,.76,.83),'485B80')
box((.81,.78,3),(.54,.52,1.05),'FAD6AD')
o=box((0,.15,2.07),(2.28,2.4,2.28),white,.01,(0,.785,0));o.scale.z=1
render('house',(0,0,1.71),6.9,(7,-10,6),project=True)
# channel lettering
for i,c in enumerate(['Aa','Aa']):
 b.ops.object.text_add(location=(0,-i*.2,0),rotation=(pi/2,0,0));o=b.context.object
 o.data.font=b.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');o.data.body=c;o.data.size=4.6;o.data.align_x='CENTER';o.data.extrude=.37-i*.16;o.data.bevel_depth=.12 if not i else .035;o.data.bevel_resolution=5
 finish('FFA30B' if not i else 'FFE78F')
render('letters',(0,0,1.14),6.35,(-5,-10,4))
