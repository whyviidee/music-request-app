"""Generate ANSA / Ericeira's original coastal motion backdrop.
Run: blender -b --python scripts/ansa/build_ericeira_motion.py -- --output-dir live
The artwork is original, generated procedurally; the original event poster is not used or changed.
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

P = argparse.ArgumentParser()
P.add_argument("--output-dir", default="live")
P.add_argument("--preview", action="store_true", help="Render one lightweight 16:9 PNG.")
P.add_argument("--loop", action="store_true", help="Render lightweight H.264 silent loop.")
P.add_argument("--full-loop", action="store_true", help="Render optional full HD/24 fps playback master.")
args = P.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
out = Path(args.output_dir).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(20261231)
TAU = math.tau
FRAMES = 96

def linear(channel):
    channel /= 255.0
    return channel / 12.92 if channel <= .04045 else ((channel + .055) / 1.055) ** 2.4

def mat(name, hex_colour):
    r, g, b = [linear(int(hex_colour[i:i+2],16)) for i in (0,2,4)]
    m = bpy.data.materials.new(name)
    m.diffuse_color = (r,g,b,1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (r,g,b,1)
    p.inputs["Roughness"].default_value = .38
    p.inputs["Metallic"].default_value = .14
    return m

pink=mat("Poster pink • #F4A8C8","F4A8C8")
blush=mat("Soft rose • #E87EAE","E87EAE")
red=mat("Signal red • #D71D31","D71D31")
green=mat("Atlantic green • #279B66","279B66")
cream=mat("Warm ivory • #FFF7E9","FFF7E9")

def set_mat(obj,m):
    obj.data.materials.append(m)
    return obj

def parent(name):
    obj=bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    return obj

def tube(name,coords,radius,material,group=None):
    data=bpy.data.curves.new(name,"CURVE")
    data.dimensions="3D"
    data.resolution_u=16
    data.bevel_depth=radius
    data.bevel_resolution=4
    data.use_fill_caps=True
    spl=data.splines.new("POLY")
    spl.points.add(len(coords)-1)
    for p,c in zip(spl.points,coords):
        p.co=(*c,1)
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    set_mat(obj,material)
    if group:
        obj.parent=group
    return obj

def bead(name,pos,r,material,group=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r,location=pos)
    obj=bpy.context.object
    obj.name=name
    for face in obj.data.polygons:
        face.use_smooth=True
    set_mat(obj,material)
    if group:
        obj.parent=group
    return obj

def sparkle(name,pos,r,material,group=None):
    # 4-point beveled three-dimensional star rather than a copied poster symbol.
    coords=[]
    for i in range(8):
        a=i*TAU/8
        k=r if i%2==0 else .30*r
        coords.append((math.cos(a)*k,math.sin(a)*k,0))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(coords,[],[list(range(8))])
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj.location=pos
    set_mat(obj,material)
    solid=obj.modifiers.new("Depth","SOLIDIFY");solid.thickness=.06
    bevel=obj.modifiers.new("Soft edges","BEVEL");bevel.width=.025;bevel.segments=3
    if group:
        obj.parent=group
    return obj

def animation(group,phase,amplitude=.13,tilt=.04,scale=.022):
    # Sampled periodic curves including an exact matching frame at 97.
    for f in range(1,FRAMES+2,4):
        t=(f-1)*TAU/FRAMES+phase
        group.location=(amplitude*math.sin(t),amplitude*.65*math.cos(t),0)
        group.rotation_euler.z=tilt*math.sin(t)
        v=1+scale*math.sin(t)
        group.scale=(v,v,v)
        for prop in ("location","rotation_euler","scale"):
            group.keyframe_insert(data_path=prop,frame=f)
    if group.animation_data and group.animation_data.action:
        for curve in group.animation_data.action.fcurves:
            for k in curve.keyframe_points:
                k.interpolation="LINEAR"

# Broad warm blush canvas, with centre reserved for real web-rendered text/QR.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.8))
set_mat(bpy.context.object,pink)
bpy.context.object.name="Unbranded blush base"

# Ocean contours are sculpted at the edges, leaving all key labels unobscured.
for side in (-1,1):
    g=parent("Tidal sculpture upper" if side==1 else "Tidal sculpture lower")
    for band,(m,r) in enumerate([(blush,.29),(cream,.10),(red,.17),(green,.12)]):
        pts=[]
        for i in range(121):
            x=-9+i*18/120
            y=side*(4.55+band*.36+.44*math.sin(x*.72+band*.65+side*.6)+.14*math.cos(x*1.35+side))
            # Some waves climb near the edges without crossing the safe central area.
            y-=side*.64*(abs(x)/9)**5
            z=.10+band*.11+.08*math.cos(x*.7+band)
            pts.append((x,y,z))
        tube("Tidal strand %s %d"%(side,band),pts,r,m,g)
    animation(g,phase=.7 if side==1 else 3.4,amplitude=.25,tilt=.02)

# Confetti arcs: restrained, non-flashing silhouettes with glossy depth.
for n,(cx,cy,phase) in enumerate([(-7.3,2.5,.4),(7.2,-2.5,2.3)]):
    g=parent("Harbour fireworks %d"%n)
    for i in range(9):
        angle=i*TAU/9 + .18*n
        direction=Vector((math.cos(angle),math.sin(angle),0))
        tangent=Vector((-math.sin(angle),math.cos(angle),0))
        pts=[]
        for j in range(24):
            p=j/23
            rr=.42+p*1.08
            v=Vector((cx,cy,.35))+direction*rr+tangent*(.28*p*p)
            pts.append((v.x,v.y,v.z+.26*math.sin(p*math.pi)))
        material=[cream,red,green][i%3]
        tube(f"Firework ribbon {n}/{i}",pts,.062+(.015 if i%3==0 else 0),material,g)
        end=pts[-1]
        bead(f"Firework pearl {n}/{i}",(end[0],end[1],end[2]),.11 if i%2 else .075,material,g)
    sparkle(f"Firework centre {n}", (cx,cy,.52), .23, cream,g)
    animation(g,phase=phase,amplitude=.15,tilt=.035,scale=.035)

# Curated confetti in the side corridors. Avoid animation through center.
for i in range(18):
    side=(-1)**i
    g=parent("Confetti drift %02d"%i)
    x=side*random.uniform(6.6,8.0)
    y=random.uniform(-3.9,3.9)
    z=random.uniform(.25,.55)
    m=[red,green,cream][i%3]
    if i%3==0:
        obj=sparkle("Confetti star %02d"%i,(x,y,z),random.uniform(.13,.25),m,g)
        obj.rotation_euler.z=random.uniform(0,TAU)
    else:
        obj=bead("Confetti pearl %02d"%i,(x,y,z),random.uniform(.07,.15),m,g)
    animation(g,phase=i*1.2,amplitude=.07,tilt=.014,scale=.028)

# Slightly raised double orbital discs add a physical, event-specific detail.
for n,(x,y) in enumerate([(6.5,3.05),(-6.5,-3.05)]):
    g=parent("Floating buoy %d"%n)
    for i,(r,m,t) in enumerate([(.53,cream,.075),(.32,red,.06)]):
        coords=[(x+r*math.cos(j*TAU/80),y+r*math.sin(j*TAU/80),.18+i*.06) for j in range(81)]
        tube("Buoy ring %d/%d"%(n,i),coords,t,m,g)
    bead("Buoy core %d"%n,(x,y,.3),.12,green,g)
    animation(g,phase=n*2.7,amplitude=.10,tilt=.018,scale=.027)

camera_data=bpy.data.cameras.new("16:9 event camera")
camera_data.type="ORTHO"
camera_data.ortho_scale=16
camera=bpy.data.objects.new("Locked camera",camera_data)
scene.collection.objects.link(camera)
camera.location=(0,0,20)
camera.rotation_euler=(0,0,0)
scene.camera=camera

scene.render.engine="BLENDER_WORKBENCH"
shade=scene.display.shading
shade.light="STUDIO";shade.studio_light="paint.sl"
shade.color_type="MATERIAL";shade.show_shadows=True
shade.show_cavity=True;shade.cavity_type="BOTH"
shade.curvature_ridge_factor=1.15;shade.curvature_valley_factor=.75
shade.cavity_ridge_factor=1.05;shade.cavity_valley_factor=.8
shade.show_specular_highlight=True;shade.show_object_outline=False
scene.display.render_aa="16"
scene.view_settings.view_transform="Standard"
scene.render.film_transparent=False
scene.render.resolution_x=1920;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
scene.render.fps=24
scene.frame_start=1;scene.frame_end=FRAMES
scene.frame_set(1)
scene.render.image_settings.file_format="PNG"
scene.render.filepath="//ericeira-motion-frame.png"
bpy.ops.wm.save_as_mainfile(filepath=str(out/"ericeira-motion.blend"),compress=True)

if args.preview:
    scene.render.resolution_percentage=50
    scene.render.image_settings.file_format="PNG"
    scene.render.filepath=str(out/"ericeira-motion-preview.png")
    bpy.ops.render.render(write_still=True)
    if shutil.which("ffmpeg"):
        # Smaller still for review, leaving Blender's PNG output only if conversion fails.
        png=out/"ericeira-motion-preview.png"
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(png),"-c:v","libwebp","-quality","83",str(out/"ericeira-motion-preview.webp")],check=True)
        png.unlink()

if args.loop or args.full_loop:
    if not args.full_loop:
        # Each alternate frame at 12 fps keeps the four-second rhythm.
        scene.render.resolution_x=640;scene.render.resolution_y=360
        scene.render.fps=12;scene.frame_step=2
        scene.display.render_aa="8"
    else:
        scene.render.resolution_x=1920;scene.render.resolution_y=1080
        scene.render.fps=24;scene.frame_step=1
        scene.display.render_aa="16"
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="FFMPEG"
    ff=scene.render.ffmpeg
    ff.format="MPEG4";ff.codec="H264";ff.constant_rate_factor="MEDIUM";ff.ffmpeg_preset="GOOD"
    ff.audio_codec="NONE"
    prefix="ericeira-render-tmp"
    scene.render.filepath=str(out/prefix)
    bpy.ops.render.render(animation=True)
    # Blender appends frame range to the output filename.
    made=list(out.glob(prefix+"*.mp4"))
    if len(made)!=1:
        raise RuntimeError(f"Expected one rendered clip, found {made}")
    final=out/("ericeira-motion-full.mp4" if args.full_loop else "ericeira-motion.mp4")
    if shutil.which("ffmpeg"):
        # Move the metadata to the beginning for immediate browser playback.
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(made[0]),"-c","copy","-movflags","+faststart",str(final)],check=True)
        made[0].unlink()
    else:
        made[0].replace(final)
