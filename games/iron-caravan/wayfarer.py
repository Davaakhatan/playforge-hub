import bpy, math
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
materials={}
def finish(c):
    obj=bpy.context.object
    if c not in materials:
        m=bpy.data.materials.new(c)
        m.diffuse_color=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        m.metallic=.55
        m.roughness=.46
        materials[c]=m
    obj.data.materials.append(materials[c])
    return obj
steel='3c4047'
black='22222a'
brass='d59750'
red='a6422c'
light='ffdc86'
wood='805138'
def box(x,y,z,w,h,d,c):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    o=finish(c)
    o.dimensions=w,d,h
    return o
def wheel(x,y,z,r,l,c,axis='x',n=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=l,location=(x,-z,y), rotation={'x':(0,pi/2,0),'z':(pi/2,0,0),'y':(0,0,0)}[axis])
    o=finish(c)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return o
# Eight metre locomotive. Front faces east.
box(0,1.28,0,8,.32,3.2,steel)
box(-2.85,2.8,0,2.25,2.9,2.75,red)
box(-2.85,4.32,0,2.55,.18,3.25,black)
wheel(1,2.75,0,1.13,5.6,red)
for i in [-1.7,-1.48,.4,2.3,3.48,3.77]:
    wheel(i,2.75,0,1.17,.105,brass if i in [-1.48,2.3] else steel)
for i,r,c in [(3.88,1.09,steel),(4.03,.91,black),(4.17,.68,steel),(4.3,.47,brass),(4.4,.39,light)]:
    wheel(i,2.75,0,r,.18,c)
for i in range(16):
    a=i*pi/8
    wheel(4.13,2.75+.81*cos(a),.81*sin(a),.046,.09,brass,n=8)
for y,r,h,c in [(4,.32,.75,steel),(4.38,.4,.1,brass),(4.5,.42,.16,black),(3.9,.42,.13,brass)]:
    wheel(2.45,y,0,r,h,c,'y')
for i in [-.8,.5]:
    wheel(i,3.94,0,.4,.45,steel,'y')
    wheel(i,4.16,0,.43,.07,brass,'y')
for s in [-1,1]:
    box(-2.85,3.45,s*1.39,1.65,1,.05,brass)
    for x in [-3.25,-2.45]:
        box(x,3.45,s*1.43,.69,.85,.04,light)
    for y in [1.62,1.85,2.12]:
        wheel(.9,y,s*1.14,.065,5.6,brass)
    for x in [-3,-1.4,.2,1.8,3.1]:
        r=.75 if x<2 else .53
        for offset,k,c in [(1,1,black),(1.18,.91,steel),(1.23,.76,black),(1.27,.23,brass)]:
            wheel(x,r,s*offset,r*k,.13,c,'z')
        for i in range(6):
            box(x,r,s*1.31,.065,r*1.6,.055,steel).rotation_euler.y=i*pi/6
    box(-.6,.55,s*1.395,5.1,.12,.09,brass)
    wheel(3.97,1.64,s*1.18,.19,.24,light)
for i in range(-7,8):
    box(4.36,.78,i*.21,.13,1.44,.12,steel).rotation_euler.y=-.62
box(4.8,.2,0,.18,.15,3.25,red)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mod=bpy.context.object.modifiers.new('Rolled edges','BEVEL')
mod.width=.018
mod.segments=2
mod.limit_method='ANGLE'
import sys
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_apply=True,export_format='GLB')
