"""Builds the portfolio's 3D scene and exports the web assets.

    blender -b -P blender/build_scene.py -- <repo-root> [--no-render]

Outputs:
    public/models/monolith.glb   scene for three.js (uncompressed; gzip does the rest)
    blender/out/scene.png         Cycles still used as the static fallback

The scene: a thick glass slab holding a dark terminal screen with a few lines of
"code" and a mint cursor, orbited by five glass keycaps engraved > $ {} ~ /.
Object names (Monolith, Screen, Cursor, Line_*, Key_*) are what the R3F scene
looks up, so keep them stable.
"""

import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
ROOT = os.path.abspath(argv[0] if argv else os.getcwd())
RENDER = "--no-render" not in argv

MINT = (0.486, 1.0, 0.769, 1.0)

# --------------------------------------------------------------- helpers --


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def set_input(bsdf, names, value):
    """Socket names moved between Blender versions; take the first that exists."""
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return


def material(name, color, roughness, transmission=0.0, ior=1.45, emission=None, strength=0.0, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = principled(mat)
    set_input(bsdf, ["Base Color"], color)
    set_input(bsdf, ["Roughness"], roughness)
    set_input(bsdf, ["Metallic"], metallic)
    set_input(bsdf, ["Transmission Weight", "Transmission"], transmission)
    set_input(bsdf, ["IOR"], ior)
    if emission:
        set_input(bsdf, ["Emission Color", "Emission"], emission)
        set_input(bsdf, ["Emission Strength"], strength)
    return mat


def box(name, size, location, mat, bevel=0.0, segments=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "NONE"
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def glyph(text, size, depth, mat):
    bpy.ops.object.text_add()
    obj = bpy.context.active_object
    obj.data.body = text
    obj.data.size = size
    obj.data.extrude = depth
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.materials.append(mat)
    bpy.ops.object.convert(target="MESH")
    return obj


# ----------------------------------------------------------------- scene --


def build():
    glass = material("Glass", (0.92, 0.96, 1.0, 1.0), 0.06, transmission=1.0, ior=1.45)
    frosted = material("GlassFrosted", (0.85, 0.9, 0.95, 1.0), 0.28, transmission=1.0, ior=1.4)
    screen = material("Screen", (0.002, 0.003, 0.003, 1.0), 0.18)
    cursor = material("CursorGlow", MINT, 0.4, emission=MINT, strength=14.0)
    line = material("LineGlow", (0.9, 0.9, 0.92, 1.0), 0.5, emission=(0.85, 0.87, 0.9, 1.0), strength=2.5)
    accent = material("LineAccent", MINT, 0.5, emission=MINT, strength=5.0)

    # Glass slab (Blender: x right, y depth, z up — exported as y-up).
    box("Monolith", (2.4, 0.22, 1.5), (0, 0, 0), glass, bevel=0.06, segments=6)
    box("Screen", (2.1, 0.02, 1.22), (0, 0.02, 0), screen, bevel=0.01, segments=2)

    # A few lines of "code" on the screen, left aligned, front face at y = 0.
    rows = [(0.55, 0.28, accent), (0.9, 0.18, line), (0.62, 0.08, line), (1.2, -0.02, line), (0.4, -0.12, accent), (0.8, -0.22, line)]
    left = -0.95
    for i, (w, z, mat) in enumerate(rows):
        box(f"Line_{i}", (w, 0.01, 0.035), (left + w / 2, -0.002, z), mat)
    box("Cursor", (0.07, 0.012, 0.12), (left + 0.05, -0.003, -0.38), cursor)

    # Keycaps around the slab.
    keys = [
        (">", (-1.85, -0.6, 0.75), (18, -12, 24)),
        ("$", (1.9, -0.45, 0.55), (-14, 16, -18)),
        ("{}", (1.55, -0.9, -0.85), (22, 10, 12)),
        ("~", (-1.6, -1.0, -0.7), (-20, -18, -10)),
        ("/", (0.15, -1.25, 1.15), (12, 24, -30)),
    ]
    for i, (text, loc, rot) in enumerate(keys):
        cap = box(f"Key_{i}", (0.46, 0.46, 0.3), (0, 0, 0), frosted, bevel=0.09, segments=5)
        g = glyph(text, 0.26, 0.015, accent)
        g.location = (0, 0, 0.15)
        bpy.ops.object.select_all(action="DESELECT")
        g.select_set(True)
        cap.select_set(True)
        bpy.context.view_layer.objects.active = cap
        bpy.ops.object.join()
        # Glyph faces the camera (-y), cap tilted for life.
        cap.rotation_euler = (math.radians(90 + rot[0]), math.radians(rot[1]), math.radians(rot[2]))
        cap.location = loc


def light_and_camera():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.004, 0.004, 0.005, 1.0)
    scene.world = world

    def area(name, loc, rot, energy, size, color=(1, 1, 1)):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.size = size
        data.color = color
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        obj.rotation_euler = [math.radians(a) for a in rot]
        scene.collection.objects.link(obj)

    area("Key", (-3, -3, 4), (50, 0, -35), 600, 3)
    area("Rim", (3.5, 2.5, 2), (-60, 0, 125), 300, 2, (0.6, 1.0, 0.85))
    area("Fill", (0, -5, -1.5), (100, 0, 0), 25, 6)
    area("Back", (0, 2.5, 0), (-90, 0, 0), 260, 3, (0.45, 1.0, 0.75))
    area("Strip", (0, 1.5, 3), (-30, 0, 0), 250, 0.3)

    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 50
    cam = bpy.data.objects.new("Camera", cam_data)
    cam.location = (2.6, -6.9, 1.1)
    scene.collection.objects.link(cam)
    aim = cam.constraints.new("TRACK_TO")
    target = bpy.data.objects.new("Aim", None)
    target.location = (0.15, 0, 0)
    scene.collection.objects.link(target)
    aim.target = target
    aim.track_axis = "TRACK_NEGATIVE_Z"
    aim.up_axis = "UP_Y"
    scene.camera = cam


def export_glb():
    out = os.path.join(ROOT, "public", "models", "monolith.glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        # No Draco: the mesh is ~150 KB raw (~45 KB gzipped) and the decoder alone is ~300 KB.
        export_draco_mesh_compression_enable=False,
        export_yup=True,
    )
    print(f"GLB: {out} ({os.path.getsize(out) / 1024:.0f} KB)")


def render():
    scene = bpy.context.scene
    try:
        scene.render.engine = "CYCLES"
    except TypeError as err:
        print("engine:", err)
    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    try:
        scene.cycles.device = "GPU"
    except TypeError:
        pass
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy" if "AgX - Punchy" in [
        i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["look"].enum_items
    ] else "None"
    out = os.path.join(ROOT, "blender", "out", "scene.png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print(f"Render: {out}")


reset()
build()
light_and_camera()
export_glb()
if RENDER:
    render()
