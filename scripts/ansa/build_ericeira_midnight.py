"""Reproducible midnight backdrop, for the Ericeira pilot's live countdown/reveal.
Run: blender -b --python scripts/ansa/build_ericeira_midnight.py -- --output-dir live --preview --loop
No poster pixels, external art, text, clock, dependencies or network used.
"""
import argparse
import math
from pathlib import Path
import random
import shutil
import subprocess
import sys
import bpy
from mathutils import Vector

p=argparse.ArgumentParser(description=__doc__)
p.add_argument("--output-dir",default="live")
p.add_argument("--preview",action="store_true")
p.add_argument("--loop",action="store_true",help="Render silent 960×540 / 24 fps playback proxy.")
p.add_argument("--full-loop",action="store_true",help="Render optional 1920×1080 / 24 fps master.")
args=p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
out=Path(args.output_dir).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(27012027)
TAU=math.tau
FRAMES=96

def lin(ch):
    v=ch/255
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4

def material(name,hex_colour):
    rgb=[lin(int(hex_colour[i:i+2],16)) for i in (0,2,4)]
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*rgb,1)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*rgb,1)
    bs.inputs["Roughness"].default_value=.31
    bs.inputs["Metallic"].default_value=.21
    return mat

night=material("Atlantic night","250D2B")
wine=material("Midnight burgundy","692845")
shadow=material("Rosewood","9B3658")
rose=material("Poster blush","F4A8C8")
coral=material("Signal red","F8344F")
mint=material("Atlantic green","35C18A")
ivory=material("Warm ivory","FFF2D8")
champagne=material("New year champagne","EEC892")

def apply(obj,m):
    obj.data.materials.append(m)
    return obj

def curve(name,points,r,m):
    data=bpy.data.curves.new(name,"CURVE")
    data.dimensions="3D";data.bevel_depth=r;data.bevel_resolution=3
    data.resolution_u=16;data.use_fill_caps=True
    s=data.splines.new("POLY")
    s.points.add(len(points)-1)
    for i,(pt,xyz) in enumerate(zip(s.points,points)):
        pt.co=(*xyz,1)
        # Fine, tapered tips instead of blunt tubes.
        t=i/(len(points)-1)
        pt.radius=.35+.65*math.sin(math.pi*t)**.7
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return apply(obj,m)

def gem(name,xyz,r,m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r,location=xyz)
    obj=bpy.context.object;obj.name=name;apply(obj,m)
    for q in obj.data.polygons:q.use_smooth=True
    return obj

def flake(name,size,material,xyz):
    # Beveled, thin solid foil; rotation changes reflected light and silhouette.
    xs,ys=size
    vertices=[(-xs,-ys,0),(xs,-ys,.02),(xs,ys,0),(-xs,ys,-.02)]
    data=bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],[(0,1,2,3)])
    data.update()
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location=xyz;apply(obj,material)
    solid=obj.modifiers.new("Foil thickness","SOLIDIFY");solid.thickness=.025
    bevel=obj.modifiers.new("Rounded foil edges","BEVEL");bevel.width=.018;bevel.segments=2
    return obj

def linear_animation(data):
    if data.animation_data and data.animation_data.action:
        for fc in data.animation_data.action.fcurves:
            for k in fc.keyframe_points:k.interpolation="LINEAR"

# Deep (not black) burgundy canvas for readable cream countdown type.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-1.2))
apply(bpy.context.object,night)
bpy.context.object.name="Midnight canvas — unbranded"

# Sculptural fragments at perimeter: two layered elliptical orbit sections.
# They do not enter the central title safe area.
for side in (-1,1):
    for k,(m,r) in enumerate([(wine,.30),(shadow,.17),(rose,.045),(champagne,.025)]):
        pts=[]
        for j in range(108):
            a=(-1.42+2.84*j/107)
            x=side*(8.25-(1.14+k*.08)*math.cos(a))
            y=(4.8-k*.19)*math.sin(a)
            z=-.18+k*.12+.19*math.cos(a*1.7)
            pts.append((x,y,z))
        ob=curve("Peripheral orbit %s %d"%(side,k),pts,r,m)
        for f in range(1,FRAMES+2,4):
            t=(f-1)*TAU/FRAMES+side*.37+k*.25
            ob.location=(side*.05*math.cos(t),.11*math.sin(t),.03*math.sin(t*2))
            ob.keyframe_insert(data_path="location",frame=f)
        linear_animation(ob)

# Bottom edge understated wave relief, depth behind the fireworks.
for k,(m,r) in enumerate([(wine,.24),(shadow,.15),(rose,.035)]):
    pts=[]
    for j in range(151):
        x=-9+18*j/150
        y=-4.53+k*.20 +.24*math.sin(x*.66+k*.30)+.16*math.cos(x*1.1-k*.7)
        y-=.38*math.exp(-(abs(x)/4.4)**8)
        pts.append((x,y,-.28+k*.18+.11*math.cos(x*.5)))
    o=curve("Atlantic bottom relief %d"%k,pts,r,m)
    for f in range(1,FRAMES+2,4):
        t=(f-1)*TAU/FRAMES+k*.28
        o.location=(.20*math.sin(t),.08*math.cos(t),0)
        o.keyframe_insert(data_path="location",frame=f)
    linear_animation(o)

# A firework ray is a ballistic trajectory under uniform gravity. Animate
# the curve segment behind the particle, and taper it at both endpoints.
# Its radius gently grows and subsides, rather than flashing the canvas.
def path(origin,v,t,gravity):
    x,y,z=origin
    return (x+v[0]*t,y+v[1]*t-.5*gravity*t*t,z+v[2]*t)

def firework(name,origin,scale,phase,colours):
    ox,oy,oz=origin
    for i in range(13):
        ang=i*TAU/13 + .15 + random.uniform(-.08,.08)
        # Rays on the inside edge are deliberately shorter; title safe area.
        towards_center=math.cos(ang)*(-1 if ox>0 else 1)>0
        distance=scale*random.uniform(.91,1.12)*(0.78 if towards_center else 1)
        vx=math.cos(ang)*distance
        vy=math.sin(ang)*distance + .16
        vz=random.uniform(-.23,.52)
        vel=(vx,vy,vz)
        gravity=.48*scale
        pts=[path(origin,vel,j/45,gravity) for j in range(46)]
        m=colours[(i+random.randrange(len(colours)))%len(colours)]
        radius=.030+random.random()*.018
        trail=curve(f"{name} • tail {i+1}",pts,radius,m)
        tip=gem(f"{name} • ember {i+1}",origin,.046,m)
        for f in range(1,FRAMES+2,3):
            u=((f-1)/FRAMES+phase+i*.004)%1
            # 18% recovery window: ends and starts effectively invisible.
            active=max(0,min(1,u/.82))
            life=math.sin(math.pi*active)**.65 if 0<active<1 else 0
            end=max(.002,active)
            tail=max(0,end-(.15+.16*math.sin(math.pi*active)))
            trail.data.bevel_factor_start=tail
            trail.data.bevel_factor_end=end
            trail.data.bevel_depth=max(.0001,radius*life)
            for prop in ("bevel_factor_start","bevel_factor_end","bevel_depth"):
                trail.data.keyframe_insert(prop,frame=f)
            tip.location=path(origin,vel,active,gravity)
            sc=max(.002,.35+1.1*life) if life>0 else .002
            tip.scale=(sc,sc,sc)
            tip.keyframe_insert("location",frame=f)
            tip.keyframe_insert("scale",frame=f)
        linear_animation(trail.data);linear_animation(tip)

firework("Port sky",(-6.07,2.4,.48),1.46,.36,[rose,ivory,coral,champagne])
firework("Starboard sky",(6.08,2.32,.68),1.48,.61,[mint,ivory,rose,champagne])
firework("Port reflection",(-6.58,-1.86,.13),.92,.17,[mint,ivory,champagne])
firework("Starboard reflection",(6.52,-2.14,.23),.96,.79,[coral,rose,champagne])

# Slow gravity-like foil fall in the side corridors only.
# Wrapped positions at the end of the fall are hidden by gentle size envelopes.
for i in range(34):
    side=1 if i%2 else -1
    x=side*random.uniform(5.15,7.88)
    z=random.uniform(.4,1.65)
    y0=random.uniform(2.5,4.2)
    span=random.uniform(5.6,7.4)
    ph=random.random()
    size=(random.uniform(.045,.100),random.uniform(.045,.116))
    m=[champagne,rose,coral,mint,ivory][i%5]
    obj=flake(f"Foil confetti {i+1:02d}",size,m,(x,y0,z))
    for f in range(1,FRAMES+2,3):
        q=((f-1)/FRAMES+ph)%1
        theta=q*TAU
        y=y0-span*(.67*q+.33*q*q)
        # Position wrap occurs at zero scale, avoiding a popping/flash.
        s=math.sin(math.pi*q)**.8
        obj.location=(x+.13*math.sin(theta+ph*TAU),y,z+.16*math.sin(theta+ph))
        obj.rotation_euler=(theta+ph,theta*.7,theta*1.6+ph)
        obj.scale=(max(.002,s),)*3
        for prop in ("location","rotation_euler","scale"):
            obj.keyframe_insert(prop,frame=f)
    linear_animation(obj)

# Extra depth: tiny, distant star pearls across outer rails.
for i in range(28):
    side=(-1)**i
    x=side*random.uniform(5.00,7.8)
    y=random.uniform(-3.8,3.8)
    obj=gem(f"Distant pearl {i+1}",(x,y,-.38),random.uniform(.016,.043),[rose,champagne,shadow][i%3])
    for f in range(1,FRAMES+2,6):
        t=(f-1)*TAU/FRAMES+i*.27
        # Never brighten or appear/disappear; slight parallax only.
        obj.location.x=x+.09*math.sin(t)
        obj.location.y=y+.06*math.cos(t)
        obj.keyframe_insert("location",frame=f)
    linear_animation(obj)

camdata=bpy.data.cameras.new("Locked 16:9 midnight camera")
camdata.type="ORTHO";camdata.ortho_scale=16
cam=bpy.data.objects.new("Midnight camera",camdata)
scene.collection.objects.link(cam)
cam.location=(0,0,20);cam.rotation_euler=(0,0,0);scene.camera=cam

scene.render.engine="BLENDER_WORKBENCH"
shade=scene.display.shading
shade.light="STUDIO";shade.studio_light="paint.sl"
shade.color_type="MATERIAL";shade.show_shadows=False
shade.show_cavity=True;shade.cavity_type="BOTH"
shade.curvature_ridge_factor=1.0;shade.curvature_valley_factor=.75
shade.cavity_ridge_factor=.85;shade.cavity_valley_factor=.6
shade.show_specular_highlight=True;shade.show_object_outline=False
scene.display.render_aa="16"
scene.view_settings.view_transform="Standard"
scene.render.film_transparent=False
scene.render.resolution_x=1920;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
scene.render.fps=24;scene.frame_start=1;scene.frame_end=FRAMES
scene.render.image_settings.file_format="PNG";scene.render.filepath="//ericeira-midnight-frame.png"
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"ericeira-midnight.blend"),compress=True)

if args.preview:
    scene.render.resolution_percentage=50
    scene.render.filepath=str(out/"ericeira-midnight-preview.png")
    bpy.ops.render.render(write_still=True)
    if shutil.which("ffmpeg"):
        png=out/"ericeira-midnight-preview.png"
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(png),"-c:v","libwebp","-quality","87",str(out/"ericeira-midnight-preview.webp")],check=True)
        png.unlink()

if args.loop or args.full_loop:
    if not args.full_loop:
        scene.render.resolution_x=960;scene.render.resolution_y=540
        scene.display.render_aa="8"
    else:
        scene.render.resolution_x=1920;scene.render.resolution_y=1080
        scene.display.render_aa="16"
    scene.render.resolution_percentage=100
    scene.render.fps=24;scene.frame_step=1
    scene.render.image_settings.file_format="FFMPEG"
    ff=scene.render.ffmpeg
    ff.format="MPEG4";ff.codec="H264";ff.constant_rate_factor="MEDIUM";ff.ffmpeg_preset="GOOD"
    ff.audio_codec="NONE"
    prefix="ericeira-midnight-tmp"
    scene.render.filepath=str(out/prefix)
    bpy.ops.render.render(animation=True)
    made=list(out.glob(prefix+"*.mp4"))
    if len(made)!=1:raise RuntimeError(f"Expected rendered clip, found {made}")
    final=out/("ericeira-midnight-full.mp4" if args.full_loop else "ericeira-midnight.mp4")
    if shutil.which("ffmpeg"):
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(made[0]),"-c","copy","-movflags","+faststart",str(final)],check=True)
        made[0].unlink()
    else:made[0].replace(final)
