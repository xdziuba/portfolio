"""Builds the portfolio's 3D scene and exports the web assets.

    blender -b -P blender/build_scene.py -- <repo-root> [--no-render] [--preview]

Outputs:
    public/models/monolith.glb   scene for three.js (uncompressed; gzip does the rest)
    blender/out/scene.png         Cycles still used as the static fallback
    blender/out/preview.png       quick low-sample still (--preview), for iterating on shapes

The scene: a glass terminal (aluminium frame, front glass, recessed screen)
orbited by sculpted keycaps: tapered sides, a cylindrical dish, a hollow
underside with a cross stem, and a raised backlit legend.

The R3F scene looks objects up by name, so keep these stable:
    Monolith (group root), Screen (gets a live canvas texture), Key_<n> (drifting caps).
"""

import math
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
ROOT = os.path.abspath(argv[0] if argv else os.getcwd())
RENDER = "--no-render" not in argv
PREVIEW = "--preview" in argv

MINT = (0.486, 1.0, 0.769, 1.0)
FONT_BOLD = "/usr/share/fonts/TTF/JetBrainsMonoNerdFontMono-Bold.ttf"
FONT_REGULAR = "/usr/share/fonts/TTF/JetBrainsMonoNerdFontMono-Regular.ttf"

# Lines on the screen; the web scene draws the same lines live onto a canvas.
SCREEN_LINES = [
    ("prompt", "~/dziuba $ ./portfolio --launch"),
    ("out", "fetching github.com/xdziuba".ljust(33, ".") + " ok"),
    ("out", "loading scene ".ljust(33, ".") + " ok"),
    ("out", "mounting ~/projects ".ljust(33, ".") + " ok"),
    ("prompt", "~/dziuba $ "),
]

# --------------------------------------------------------------- helpers --


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_input(bsdf, names, value):
    """Socket names moved between Blender versions; take the first that exists."""
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return


def material(name, color, roughness, *, metallic=0.0, transmission=0.0, ior=1.5, coat=0.0, emission=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True  # exported as single-sided: half the fragments
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    set_input(bsdf, ["Base Color"], color)
    set_input(bsdf, ["Roughness"], roughness)
    set_input(bsdf, ["Metallic"], metallic)
    set_input(bsdf, ["Transmission Weight", "Transmission"], transmission)
    set_input(bsdf, ["IOR"], ior)
    if coat:
        set_input(bsdf, ["Coat Weight", "Clearcoat"], coat)
        set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.06)
    if emission:
        set_input(bsdf, ["Emission Color", "Emission"], emission)
        set_input(bsdf, ["Emission Strength"], strength)
    return mat


def active():
    return bpy.context.active_object


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def bevel(obj, width, segments, angle=30):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle)
    mod.harden_normals = True
    mod.miter_outer = "MITER_ARC"
    return mod


def boolean(obj, cutter, op="DIFFERENCE"):
    mod = obj.modifiers.new("Bool", "BOOLEAN")
    mod.operation = op
    mod.object = cutter
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    # The exact solver adds an empty slot for the cutter's faces; one body, one slot.
    obj.data.materials.clear()
    for poly in obj.data.polygons:
        poly.material_index = 0


def finish(obj, mat_list):
    """Smooth shading with weighted normals keeps the bevels crisp in three.js."""
    for mat in mat_list:
        obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.shade_smooth()
    mod = obj.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    mod.keep_sharp = True
    apply_modifiers(obj)


def text_mesh(body, size, depth, font_path, name):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = body
    curve.size = size
    curve.extrude = depth
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    if os.path.exists(font_path):
        curve.font = bpy.data.fonts.load(font_path, check_existing=True)
    curve.resolution_u = 6
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    return active()


def join(target, others):
    bpy.ops.object.select_all(action="DESELECT")
    for o in others:
        o.select_set(True)
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.join()
    return target


# ------------------------------------------------------------- keycaps --

U = 0.5  # one keyboard unit, in scene metres
CAP_H = 0.3


def rounded_rect(w, d, r, z, y=0.0, seg=10):
    """Points of a rounded rectangle, counter-clockwise, at height z."""
    pts = []
    for cx, cy, start in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(start + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cy + y + r * math.sin(a), z))
    return pts


def tapered_block(name, bottom, top, h, z0=0.0):
    """A solid lofted between two rounded rectangles: (w, d, r[, y shift]) at the bottom and top."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    lo = [bm.verts.new(p) for p in rounded_rect(*bottom[:3], z0 - h / 2, *bottom[3:])]
    hi = [bm.verts.new(p) for p in rounded_rect(*top[:3], z0 + h / 2, *top[3:])]
    n = len(lo)
    for i in range(n):
        bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
    bm.faces.new(list(reversed(lo)))
    bm.faces.new(hi)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    return obj


def keycap(name, legend, units, body_mat, legend_mat, legend_size):
    """A sculpted keycap: tapered sides, cylindrical dish, hollow underside, cross stem."""
    w = U * units
    taper = U * 0.13
    lean = U * 0.03  # the top leans back slightly, like a real profile
    cap = tapered_block(name, (w, U, U * 0.14), (w - 2 * taper, U - 2 * taper, U * 0.11, lean), CAP_H)

    # Hollow underside: the same shape, thinner, cut in from below.
    wall = U * 0.06
    inner_h = CAP_H * 0.72
    hollow = tapered_block(
        name + "_hollow",
        (w - 2 * wall, U - 2 * wall, U * 0.09),
        (w - 2 * taper - 2 * wall, U - 2 * taper - 2 * wall, U * 0.06, lean),
        inner_h + 0.02,
        z0=-CAP_H / 2 + inner_h / 2 - 0.01,
    )
    boolean(cap, hollow)

    # Cylindrical dish across the top.
    radius = 1.6
    depth = 0.022
    bpy.ops.mesh.primitive_cylinder_add(vertices=192, radius=radius, depth=w * 2, rotation=(0, math.radians(90), 0))
    dish = active()
    dish.location = (0, U * 0.03, CAP_H / 2 + radius - depth)
    boolean(cap, dish)

    # Cross stem inside the hollow.
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=U * 0.11, depth=CAP_H * 0.7, location=(0, 0, -CAP_H * 0.1))
    stem = active()
    for sx, sy in ((U * 0.08, U * 0.025), (U * 0.025, U * 0.08)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -CAP_H * 0.3))
        cut = active()
        cut.scale = (sx * 2, sy * 2, CAP_H * 0.5)
        bpy.ops.object.transform_apply(scale=True)
        boolean(stem, cut)
    join(cap, [stem])

    bevel(cap, 0.012, 3, angle=35)
    apply_modifiers(cap)
    cap.data.materials.append(body_mat)

    # Raised legend sitting in the dish (lowest point at the centre).
    glyph = text_mesh(legend, legend_size, 0.008, FONT_BOLD, name + "_legend")
    glyph.location = (0, U * 0.03, CAP_H / 2 - depth + 0.004)
    bpy.ops.object.transform_apply(location=True)
    glyph.data.materials.append(legend_mat)
    join(cap, [glyph])
    finish(cap, [])
    return cap


# ------------------------------------------------------------ terminal --


def terminal(glass, frame_mat, screen_mat, led_mat, text_mats):
    """Aluminium frame, recessed screen, front glass. Blender: x right, -y toward camera, z up."""
    W, H, D = 2.7, 1.68, 0.16
    parts = []

    # Frame: a rounded slab with the screen opening cut into the front.
    bpy.ops.mesh.primitive_cube_add(size=1)
    frame = active()
    frame.name = "Frame"
    frame.scale = (W, D, H)
    bpy.ops.object.transform_apply(scale=True)
    corners = frame.modifiers.new("Corners", "BEVEL")
    corners.width = 0.16
    corners.segments = 12
    corners.limit_method = "ANGLE"
    corners.angle_limit = math.radians(60)
    apply_modifiers(frame)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -D * 0.5, 0))
    opening = active()
    opening.scale = (W - 0.16, D * 0.7, H - 0.16)
    bpy.ops.object.transform_apply(scale=True)
    corners = opening.modifiers.new("Corners", "BEVEL")
    corners.width = 0.08
    corners.segments = 10
    corners.limit_method = "ANGLE"
    corners.angle_limit = math.radians(60)
    apply_modifiers(opening)
    boolean(frame, opening)
    bevel(frame, 0.014, 4, angle=35)
    apply_modifiers(frame)
    finish(frame, [frame_mat])
    parts.append(frame)

    # Screen: a plane with clean 0..1 UVs for the live canvas texture.
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -D * 0.19, 0), rotation=(math.radians(90), 0, 0))
    screen = active()
    screen.name = "Screen"
    screen.scale = (W - 0.24, H - 0.24, 1)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    screen.data.materials.append(screen_mat)
    parts.append(screen)

    # Front glass, set into the opening just behind the frame's front face.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -D * 0.36, 0))
    pane = active()
    pane.name = "Glass"
    pane.scale = (W - 0.17, 0.022, H - 0.17)
    bpy.ops.object.transform_apply(scale=True)
    corners = pane.modifiers.new("Corners", "BEVEL")
    corners.width = 0.075
    corners.segments = 10
    corners.limit_method = "ANGLE"
    corners.angle_limit = math.radians(60)
    apply_modifiers(pane)
    bevel(pane, 0.006, 3, angle=35)
    apply_modifiers(pane)
    finish(pane, [glass])
    parts.append(pane)

    # Status LED on the bottom bezel: a small thing that catches the eye.
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.014, depth=0.01, location=(W / 2 - 0.22, -D / 2 - 0.002, -H / 2 + 0.04), rotation=(math.radians(90), 0, 0))
    led = active()
    led.name = "Led"
    led.data.materials.append(led_mat)
    parts.append(led)

    # Render-only text (the web scene draws it onto a canvas instead).
    if RENDER or PREVIEW:
        size = 0.11
        left = -(W - 0.24) / 2 + 0.14
        top = (H - 0.24) / 2 - 0.2
        lines = []
        for i, (kind, line) in enumerate(SCREEN_LINES):
            t = text_mesh(line.rstrip(), size, 0.0, FONT_REGULAR, f"RenderOnly_line{i}")
            t.data.materials.append(text_mats[kind])
            t.rotation_euler = (math.radians(90), 0, 0)
            # text_mesh centres the text; shift by half its width to left-align.
            t.location = (left + t.dimensions.x / 2, -D * 0.19 - 0.002, top - i * size * 1.7)
            lines.append(t)
        advance = lines[0].dimensions.x / len(SCREEN_LINES[0][1])
        bpy.ops.mesh.primitive_plane_add(size=1)
        cur = active()
        cur.name = "RenderOnly_cursor"
        cur.rotation_euler = (math.radians(90), 0, 0)
        cur.scale = (advance * 0.9, size * 1.05, 1)
        cur.location = (left + lines[-1].dimensions.x + advance * 1.5, -D * 0.19 - 0.003, top - (len(lines) - 1) * size * 1.7 + size * 0.1)
        cur.data.materials.append(text_mats["prompt"])

    # One empty moves everything together.
    root = bpy.data.objects.new("Monolith", None)
    bpy.context.scene.collection.objects.link(root)
    for p in parts:
        p.parent = root
    return root


# ----------------------------------------------------------------- scene --


def build():
    glass = material("Glass", (0.95, 0.98, 1.0, 1.0), 0.02, transmission=1.0, ior=1.5)
    frame = material("Aluminium", (0.13, 0.135, 0.145, 1.0), 0.32, metallic=1.0)
    screen = material("Screen", (0.002, 0.003, 0.003, 1.0), 0.55)
    led = material("Led", MINT, 0.3, emission=MINT, strength=12.0)
    text_mats = {
        "prompt": material("TextMint", MINT, 0.5, emission=MINT, strength=0.9),
        "out": material("TextDim", (0.6, 0.62, 0.65, 1.0), 0.5, emission=(0.62, 0.64, 0.67, 1.0), strength=0.7),
    }
    terminal(glass, frame, screen, led, text_mats)

    key_glass = material("KeyGlass", (0.88, 1.0, 0.95, 1.0), 0.1, transmission=1.0, ior=1.49)
    key_dark = material("KeyDark", (0.035, 0.037, 0.042, 1.0), 0.42, coat=0.6)
    key_light = material("KeyLight", (0.78, 0.79, 0.8, 1.0), 0.38, coat=0.4)
    legend_glow = material("Legend", MINT, 0.4, emission=MINT, strength=5.0)
    legend_ink = material("LegendInk", (0.03, 0.03, 0.035, 1.0), 0.5)

    # (legend, units, body, legend material, legend size, location, rotation in degrees)
    keys = [
        (">", 1, key_glass, legend_glow, 0.2, (-1.95, -0.55, 0.85), (80, -10, 18)),
        ("$", 1, key_dark, legend_glow, 0.19, (2.0, -0.5, 0.62), (84, 14, -16)),
        ("{}", 1, key_dark, legend_glow, 0.16, (1.65, -0.95, -0.9), (98, 8, 12)),
        ("~", 1, key_glass, legend_glow, 0.22, (-1.75, -1.05, -0.75), (96, -16, -10)),
        ("/", 1, key_light, legend_ink, 0.2, (0.25, -1.2, 1.2), (76, 18, -22)),
        ("enter", 2, key_dark, legend_glow, 0.11, (-0.3, -1.2, -1.12), (96, -6, 4)),
        ("esc", 1, key_light, legend_ink, 0.14, (2.45, -1.3, -0.05), (88, -22, 26)),
    ]
    for i, (legend, units, body, ink, size, loc, rot) in enumerate(keys):
        cap = keycap(f"Key_{i}", legend, units, body, ink, size)
        cap.rotation_euler = [math.radians(a) for a in rot]
        cap.location = loc


def light_and_camera():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.004, 0.004, 0.005, 1.0)
    scene.world = world

    def area(name, loc, rot, energy, size, color=(1, 1, 1), shape="SQUARE", size_y=None):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.shape = shape
        data.size = size
        if size_y:
            data.size_y = size_y
        data.color = color
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        obj.rotation_euler = [math.radians(a) for a in rot]
        scene.collection.objects.link(obj)

    area("Key", (-3.5, -4, 3.5), (55, 0, -40), 900, 3.5)
    area("StripTop", (0, -2, 3.2), (30, 0, 0), 320, 5, shape="RECTANGLE", size_y=0.18)
    area("StripLeft", (-4, -1, 0), (90, 0, -70), 260, 0.18, shape="RECTANGLE", size_y=4)
    area("Rim", (3.8, 2.4, 1.6), (-60, 0, 125), 420, 2.2, (0.55, 1.0, 0.82))
    area("Fill", (0, -5, -2.4), (115, 0, 0), 30, 4)
    area("Back", (0, 2.6, 0.2), (-90, 0, 0), 220, 3, (0.45, 1.0, 0.75))

    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 50
    cam = bpy.data.objects.new("Camera", cam_data)
    cam.location = (2.6, -7.4, 1.1)
    scene.collection.objects.link(cam)
    aim = cam.constraints.new("TRACK_TO")
    target = bpy.data.objects.new("Aim", None)
    target.location = (0.15, 0, -0.05)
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
        if obj.type in {"MESH", "EMPTY"} and not obj.name.startswith("RenderOnly_") and obj.name != "Aim":
            obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        # No Draco: the decoder (~300 KB) outweighs what it would save on this mesh.
        export_draco_mesh_compression_enable=False,
        export_yup=True,
        # The only textured mesh is the screen, and the web scene maps its UVs itself.
        export_texcoords=False,
    )
    print(f"GLB: {out} ({os.path.getsize(out) / 1024:.0f} KB)")


def look_names():
    return [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["look"].enum_items]


def render(preview=False):
    scene = bpy.context.scene
    try:
        scene.render.engine = "CYCLES"
    except TypeError as err:
        print("engine:", err)
    scene.cycles.samples = 32 if preview else 192
    scene.cycles.use_denoising = True
    try:
        scene.cycles.device = "GPU"
    except TypeError:
        pass
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 50 if preview else 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy" if "AgX - Punchy" in look_names() else "None"
    out = os.path.join(ROOT, "blender", "out", "preview.png" if preview else "scene.png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print(f"Render: {out}")


reset()
build()
light_and_camera()
export_glb()
if PREVIEW:
    render(preview=True)
elif RENDER:
    render()
