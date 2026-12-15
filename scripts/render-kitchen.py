# Renders the homepage kitchen (public/images/kitchen-render.webp) with Blender's Python module.
# Uses free CC0 models, textures and an HDRI from Poly Haven (polyhaven.com):
#   python scripts/fetch-polyhaven-assets.py        (downloads into $PH_DIR, default /tmp/ph)
# pip install bpy  (Python 3.13), then: python scripts/render-kitchen.py -- 1800 960 192
# Writes /tmp/render/kitchen_<width>.png and /tmp/render/pins.json (tap-spot positions in percent).
# Then `python scripts/finish-render.py` adds a light photo finish and writes the webp; copy pin numbers into src/components/KitchenExplorer.tsx.
import os; os.makedirs('/tmp/render', exist_ok=True)
import bpy, math, sys, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

W, H = int(sys.argv[-3]), int(sys.argv[-2]); SAMPLES = int(sys.argv[-1])
S = 0.0045
def X(x): return (x - 600) * S
def Z(y): return (590 - y) * S

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def hexc(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    c = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return (*c, a)

MATS = {}
def mat(name, color='#ffffff', rough=0.5, metal=0.0, trans=0.0, ior=1.45, emit=None, estr=0.0, coat=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['IOR'].default_value = ior
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = hexc(emit); b.inputs['Emission Strength'].default_value = estr
    MATS[name] = m; return m

PH = os.environ.get('PH_DIR', '/tmp/ph')

def _img(nt, path, data=False):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True)
    n.projection = 'BOX'; n.projection_blend = 0.25
    if data: n.image.colorspace_settings.name = 'Non-Color'
    return n

def pbr(name, tex, size_m, tint=None, tint_fac=1.0, rough_mul=1.0, coat=0.0, nstr=1.0, target=None, mean=None, keep=1.0):
    """Poly Haven texture set, box-projected in world space at its real-world size (metres)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping')
    k = 1.0 / size_m; mp.inputs['Scale'].default_value = (k, k, k)
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    d = '%s/tex/%s' % (PH, tex)
    dif = _img(nt, d + '/diff.jpg'); nt.links.new(mp.outputs['Vector'], dif.inputs['Vector'])
    col = dif.outputs['Color']
    if tint:
        mx = nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs['Fac'].default_value = tint_fac
        nt.links.new(col, mx.inputs[1]); mx.inputs[2].default_value = hexc(tint); col = mx.outputs['Color']
    if target:  # recolour: scale the texture so its average becomes `target`, keeping `keep` of its variation
        t_, m_ = hexc(target), hexc(mean)
        vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY'
        vm.inputs[1].default_value = tuple(t_[i] / max(m_[i], 1e-4) for i in range(3))
        nt.links.new(col, vm.inputs[0])
        mx2 = nt.nodes.new('ShaderNodeMixRGB'); mx2.inputs['Fac'].default_value = keep; mx2.inputs[1].default_value = t_
        nt.links.new(vm.outputs['Vector'], mx2.inputs[2]); col = mx2.outputs['Color']
    nt.links.new(col, b.inputs['Base Color'])
    r = _img(nt, d + '/rough.jpg', True); nt.links.new(mp.outputs['Vector'], r.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMath'); mr.operation = 'MULTIPLY'; mr.inputs[1].default_value = rough_mul
    nt.links.new(r.outputs['Color'], mr.inputs[0]); nt.links.new(mr.outputs[0], b.inputs['Roughness'])
    n = _img(nt, d + '/nor.jpg', True); nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
    nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value = coat
    return m

def asset(name, loc, rot=(0, 0, 0), scale=1.0):
    """Import a Poly Haven glTF model and place it (models are Z-up, origin at their base)."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath='%s/models/%s/%s.gltf' % (PH, name, name))
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(name + '_root', None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    root.location = loc; root.rotation_euler = rot; root.scale = (scale, scale, scale)
    return root

def noise_color(m, c1, c2, scale=8.0, detail=6.0, bump=0.0):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = hexc(c1); r.color_ramp.elements[1].color = hexc(c2)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    if bump:
        bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump
        nt.links.new(n.outputs['Fac'], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    return m

def wood(name, c1, c2):
    m = mat(name, c1, rough=0.55)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 18, 1)
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.inputs['Scale'].default_value = 3; w.inputs['Distortion'].default_value = 6; w.inputs['Detail'].default_value = 4
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = hexc(c1); r.color_ramp.elements[1].color = hexc(c2)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], w.inputs['Vector'])
    nt.links.new(w.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    return m

def tiles(name):
    m = mat(name, '#f4efe8', rough=0.15, coat=0.4)
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value = 1; t.inputs['Mortar Size'].default_value = 0.003; t.inputs['Brick Width'].default_value = 0.15; t.inputs['Row Height'].default_value = 0.075
    t.inputs['Color1'].default_value = hexc('#f6f2ec'); t.inputs['Color2'].default_value = hexc('#efe8df'); t.inputs['Mortar'].default_value = hexc('#cfc4b8')
    t.offset = 0.5; t.squash = 1.0
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.radians(90), 0, 0)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    t.inputs['Bias'].default_value = 0.0
    wav = nt.nodes.new('ShaderNodeTexNoise'); wav.inputs['Scale'].default_value = 30; wav.inputs['Detail'].default_value = 2
    nt.links.new(mp.outputs['Vector'], wav.inputs['Vector'])
    hm = nt.nodes.new('ShaderNodeMath'); hm.operation = 'MULTIPLY_ADD'; hm.inputs[1].default_value = 0.08
    nt.links.new(wav.outputs['Fac'], hm.inputs[0]); nt.links.new(t.outputs['Fac'], hm.inputs[2])
    bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = 0.35; bn.invert = True
    nt.links.new(hm.outputs[0], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    return m

def micro(m, bump=0.02, scale=180.0, rlo=None, rhi=None):
    """Real surfaces are never perfect: add fine bump and patchy roughness to a material."""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; r0 = b.inputs['Roughness'].default_value
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 6; n2.inputs['Detail'].default_value = 3
    if not b.inputs['Roughness'].is_linked:
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rlo if rlo is not None else r0 * 0.7
        mr.inputs['To Max'].default_value = rhi if rhi is not None else min(1.0, r0 * 1.5 + 0.05)
        nt.links.new(n2.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
    if bump and not b.inputs['Normal'].is_linked:
        bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = 0.001
        nt.links.new(n.outputs['Fac'], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    return m

def put(o, m, bevel=0.0, smooth=False):
    o.data.materials.append(m)
    if bevel:
        bm = o.modifiers.new('b', 'BEVEL'); bm.width = bevel; bm.segments = 3
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o

def box(x0, x1, y0, y1, z0, z1, m, bevel=0.004):
    bpy.ops.mesh.primitive_cube_add(location=((x0+x1)/2, (y0+y1)/2, (z0+z1)/2))
    o = bpy.context.object; o.scale = ((x1-x0)/2, (y1-y0)/2, (z1-z0)/2)
    bpy.ops.object.transform_apply(scale=True)
    return put(o, m, bevel)

def cyl(x, y, z, r, h, m, rot=(0, 0, 0), verts=48, bevel=0.003, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(x, y, z + h/2), rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=(x, y, z + h/2), rotation=rot)
    return put(bpy.context.object, m, bevel, smooth=True)

def sphere(x, y, z, r, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=(x, y, z))
    o = bpy.context.object; o.scale = scale
    return put(o, m, smooth=True)

def torus(x, y, z, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=(x, y, z), rotation=rot, major_segments=48, minor_segments=16)
    return put(bpy.context.object, m, smooth=True)

def tube(points, r, m):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('tube', cu); sc.collection.objects.link(o); o.data.materials.append(m); return o

# ---------- materials ----------
TEAL = '#16353a'; ORANGE = '#e8662c'
wall = pbr('wall', 'white_plaster_02', 1.0, target='#efe3d3', mean='#8e877a', keep=0.45, nstr=0.6)
tile = tiles('tile')
teal = micro(mat('teal', TEAL, rough=0.42, coat=0.15), bump=0.015, scale=260)
teal_dark = mat('teal_dark', '#0f2629', rough=0.5)
brass = mat('brass', '#c98a4b', rough=0.25, metal=1.0)
steel = micro(mat('steel', '#d9dde0', rough=0.18, metal=1.0), bump=0.004, scale=400)
brushed = mat('brushed', '#c8cdd1', rough=0.3, metal=1.0)
brushed.node_tree.nodes['Principled BSDF'].inputs['Anisotropic'].default_value = 0.7
chrome = mat('chrome', '#eef1f3', rough=0.05, metal=1.0)
black = mat('black', '#151515', rough=0.4)
blackglass = mat('blackglass', '#0b0b0c', rough=0.05, coat=1.0)
stone = pbr('stone', 'marble_01', 1.5, target='#e9e5df', mean='#b19d7a', keep=1.0, rough_mul=0.35, coat=0.4, nstr=0.3)
oak = pbr('oak', 'oak_veneer_01', 1.83, rough_mul=0.9)
oak2 = pbr('oak2', 'fine_grained_wood', 0.6, target='#a8784c', mean='#423021', keep=1.0)
floor = pbr('floor', 'herringbone_parquet', 3.4, rough_mul=1.0, coat=0.04)
ceramic = micro(mat('ceramic', '#f7f4ee', rough=0.12, coat=0.5), bump=0.005)
ceramic_or = micro(mat('ceramic_or', ORANGE, rough=0.15, coat=0.5), bump=0.005)
ceramic_teal = micro(mat('ceramic_teal', TEAL, rough=0.15, coat=0.5), bump=0.005)
glass = mat('glass', '#ffffff', rough=0.02, trans=1.0, ior=1.45)
leaf = mat('leaf', '#4f7d3f', rough=0.6)
mango = mat('mango', '#f39a3a', rough=0.4)
frame_white = micro(mat('frame', '#f3f0ea', rough=0.4), bump=0.01)
flame = mat('flame', '#3c7dff', emit='#3c7dff', estr=12)
ovenglow = mat('ovenglow', '#1a120c', rough=0.6, emit='#ff9a4a', estr=0.9)
ovenglass = mat('ovenglass', '#9a8f86', rough=0.03, trans=1.0, ior=1.5)
fill_cols = ['#e3b25e', '#7a4a2a', '#f2e6c8', '#c1452c', '#6f8f4a']

# ---------- room ----------
box(-6, 6, -9, 0.3, -0.05, 0, floor, 0)
# back wall with window opening (window X -0.585..0.495, Z 1.53..2.43)
wx0, wx1, wz0, wz1 = X(470), X(710), Z(250), Z(50)
box(-6, wx0, 0, 0.12, 0, 4, wall, 0); box(wx1, 6, 0, 0.12, 0, 4, wall, 0)
box(wx0, wx1, 0, 0.12, 0, wz0, wall, 0); box(wx0, wx1, 0, 0.12, wz1, 4, wall, 0)
box(-6, 6, -0.012, 0, 0.945, Z(290), tile, 0)
box(-6, 6, -9, 0.3, 3.2, 3.3, wall, 0)  # ceiling
# side walls; the open front stands in for a big window behind the camera that lets in low afternoon sun
box(-6.1, -6, -9, 0.3, 0, 3.3, wall, 0); box(6, 6.1, -9, 0.3, 0, 3.3, wall, 0)
# window frame + mullions + sill + outside sky
t = 0.05
box(wx0 - 0.04, wx1 + 0.04, -0.03, 0.1, wz0 - 0.02, wz0 + t, frame_white, 0); box(wx0 - 0.04, wx1 + 0.04, -0.03, 0.1, wz1 - t, wz1 + 0.04, frame_white, 0)
box(wx0 - 0.04, wx0 + t, -0.03, 0.1, wz0 + t, wz1 - t, frame_white, 0); box(wx1 - t, wx1 + 0.04, -0.03, 0.1, wz0 + t, wz1 - t, frame_white, 0)
box((wx0+wx1)/2 - 0.02, (wx0+wx1)/2 + 0.02, -0.01, 0.08, wz0, wz1, frame_white, 0)
mx_ = (wx0+wx1)/2
box(wx0, mx_ - 0.02, -0.01, 0.08, (wz0+wz1)/2 - 0.02, (wz0+wz1)/2 + 0.02, frame_white, 0); box(mx_ + 0.02, wx1, -0.01, 0.08, (wz0+wz1)/2 - 0.02, (wz0+wz1)/2 + 0.02, frame_white, 0)
box(wx0 - 0.06, wx1 + 0.06, -0.14, 0.1, wz0 - 0.04, wz0, stone)
asset('potted_plant_04', (X(505), -0.04, wz0), rot=(0, 0, math.radians(20)), scale=0.95)

# ---------- shelves, plates, jars ----------
for y in (132, 258):
    box(X(40), X(410), -0.27, 0, Z(y) - 0.035, Z(y), oak)
    for bx in (70, 380):
        box(X(bx) - 0.015, X(bx) + 0.015, -0.2, 0, Z(y) - 0.12, Z(y) - 0.035, brass)
pts = {}
plate_z = Z(132)
for i, cx in enumerate((90, 158, 226)):
    cyl(X(cx), -0.12, plate_z + 0.155, 0.15, 0.022, ceramic, rot=(math.radians(-78), 0, 0))
for k in range(4):
    cyl(X(335), -0.13, plate_z + k * 0.035, 0.13 - k * 0.004, 0.03, ceramic, r2=0.09)
asset('carved_wooden_plate', (X(280), -0.1, plate_z + 0.005), rot=(math.radians(-75), 0, 0), scale=0.9)
pts['plates'] = (X(158), -0.13, plate_z + 0.16)

jar_z = Z(258)
for i, (jx, jh) in enumerate([(62, 64), (130, 82), (198, 56), (266, 74), (334, 60)]):
    cx = X(jx + 26); h = jh * S * 1.15
    cyl(cx, -0.12, jar_z, 0.1, h, glass, bevel=0.01)
    cyl(cx, -0.12, jar_z + 0.006, 0.09, h * 0.62, noise_color(mat('fill%d' % i, fill_cols[i], rough=0.8), fill_cols[i], '#%02x%02x%02x' % tuple(int(int(fill_cols[i][k:k+2], 16) * 0.7) for k in (1, 3, 5)), scale=420, detail=2, bump=0.5))
    cyl(cx, -0.12, jar_z + h, 0.104, 0.035, ceramic_teal if i % 2 == 0 else oak2)
pts['storage'] = (X(215), -0.12, jar_z + 0.18)

# ---------- mug rail ----------
rz = Z(118)
box(X(735), X(895), -0.075, -0.05, rz - 0.012, rz + 0.012, brass, 0.008)
for ex in (X(735), X(895)):
    box(ex - 0.01, ex + 0.01, -0.07, 0, rz - 0.01, rz + 0.01, brass)
for c in (X(740) + 0.0, X(890)):
    pass
for i, (mx, m) in enumerate([(762, ceramic_teal), (812, ceramic), (862, ceramic_or)]):
    x = X(mx)
    tube([(x, -0.06, rz), (x, -0.06, rz - 0.05), (x + 0.02, -0.06, rz - 0.08)], 0.004, brass)
    cyl(x + 0.02, -0.08, rz - 0.25, 0.07, 0.15, m, bevel=0.006)
    torus(x + 0.02 - 0.07, -0.08, rz - 0.175, 0.045, 0.011, m, rot=(math.radians(90), 0, 0))
pts['cups-mugs'] = (X(812), -0.07, rz - 0.15)

# ---------- hood ----------
hx0, hx1 = X(914), X(1136)
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.78, radius2=0.25, depth=0.45, location=((hx0+hx1)/2, -0.28, Z(188) + 0.225), rotation=(0, 0, math.radians(45)))
o = bpy.context.object; o.scale = (1, 0.5, 1); put(o, brushed, 0.006)
box((hx0+hx1)/2 - 0.17, (hx0+hx1)/2 + 0.17, -0.38, -0.12, Z(188) + 0.44, 3.2, brushed)

# ---------- counter + cabinets ----------
CT = Z(380)
box(-6, 6, -0.66, 0, CT - 0.045, CT, stone, 0.004)
box(-6, X(895), -0.6, 0, 0.1, CT - 0.045, teal_dark, 0)
box(-6, 6, -0.55, 0, 0, 0.1, black, 0)
for x in range(0, 890, 148):
    x0 = X(x) + 0.006; x1 = X(min(x + 148, 890)) - 0.006
    box(x0, x1, -0.625, -0.6, 0.11, CT - 0.055, teal, 0.006)
    for (a0, a1, b0, b1) in ((x0 + 0.05, x1 - 0.05, 0.16, 0.2), (x0 + 0.05, x1 - 0.05, CT - 0.145, CT - 0.105), (x0 + 0.05, x0 + 0.09, 0.2, CT - 0.145), (x1 - 0.09, x1 - 0.05, 0.2, CT - 0.145)):
        box(a0, a1, -0.635, -0.625, b0, b1, teal, 0.003)
    hx = (x0 + x1) / 2
    box(hx - 0.07, hx + 0.07, -0.645, -0.625, CT - 0.12, CT - 0.105, brass, 0.004)
box(X(1150), 6, -0.6, 0, 0.1, CT - 0.045, teal, 0.006)

# ---------- sink + tap + utensil crock ----------
sx0, sx1 = X(490), X(690)
box(sx0, sx1, -0.56, -0.1, CT - 0.002, CT + 0.003, brushed, 0.006)
box(sx0 + 0.03, sx1 - 0.03, -0.53, -0.13, CT - 0.2, CT + 0.004, mat('sinkin', '#3a3f43', rough=0.3, metal=1.0), 0.01)
tx = X(600)
cyl(tx, -0.06, CT, 0.025, 0.05, chrome)
tube([(tx, -0.06, CT + 0.04), (tx, -0.06, CT + 0.32), (tx, -0.2, CT + 0.4), (tx, -0.3, CT + 0.3)], 0.016, chrome)
pts['kitchen-tools'] = (tx, -0.15, CT + 0.32)
cx = X(734)
cyl(cx, -0.18, CT, 0.075, 0.18, ceramic_teal, bevel=0.006)
for i, (dx, tilt, spin) in enumerate([(-0.025, -12, 0.3), (0.0, 2, 1.4), (0.025, 13, 2.6)]):
    asset('wooden_spoon', (cx + dx, -0.18, CT + 0.03 + 0.194 * 1.25), rot=(math.radians(-90), math.radians(tilt), spin), scale=1.25)
for k in range(4):
    torus(cx + 0.045, -0.2, CT + 0.36, 0.04, 0.003, chrome, rot=(math.radians(90), k * math.radians(45), 0))

# ---------- knife block + board ----------
kx = X(415)
bpy.ops.mesh.primitive_cube_add(location=(kx, -0.28, CT + 0.15), rotation=(0, math.radians(-14), 0))
o = bpy.context.object; o.scale = (0.11, 0.09, 0.17); put(o, oak, 0.01)
for i in range(4):
    a = math.radians(-14 - 4 + i * 3)
    cyl(kx - 0.05 + i * 0.03, -0.28 + (i % 2) * 0.03, CT + 0.24, 0.016, 0.13, black, rot=(0, a, 0), verts=24)
asset('wooden_cutting_board', (X(245), -0.27, CT), rot=(0, 0, math.radians(4)), scale=1.25)
asset('yellow_onion', (X(200), -0.3, CT + 0.05), rot=(0, 0, 0.6))
asset('yellow_onion', (X(222), -0.22, CT + 0.05), rot=(0, 0, 2.1), scale=0.9)
asset('food_lime_01', (X(290), -0.3, CT + 0.05), rot=(math.radians(90), 0, 0.4))
asset('jug_01', (X(95), -0.2, CT), rot=(0, 0, math.radians(200)), scale=0.95)
pts['knives'] = (kx, -0.28, CT + 0.25)

# ---------- blender ----------
bx = X(848)
box(bx - 0.09, bx + 0.09, -0.32, -0.14, CT, CT + 0.15, black, 0.02)
cyl(bx, -0.23, CT + 0.15, 0.075, 0.28, glass, r2=0.095, bevel=0.0)
cyl(bx, -0.23, CT + 0.16, 0.068, 0.17, mango, r2=0.08, bevel=0.0)
cyl(bx, -0.23, CT + 0.43, 0.1, 0.035, black)
pts['electrical-appliances'] = (bx, -0.23, CT + 0.3)

# ---------- range: cooktop, oven, pot, pan ----------
ox0, ox1 = X(900), X(1150)
box(ox0, ox1, -0.64, -0.6, 0.62, CT - 0.045, brushed, 0.006)
box(ox0, ox1, -0.64, -0.6, 0.0, 0.12, brushed, 0.006)
box(ox0, ox0 + 0.06, -0.64, 0, 0.0, CT - 0.045, brushed, 0.004)
box(ox1 - 0.06, ox1, -0.64, 0, 0.0, CT - 0.045, brushed, 0.004)
box(ox0, ox1, -0.6, -0.02, CT - 0.08, CT - 0.045, brushed, 0)
box(ox0, ox1, -0.6, -0.02, 0.0, 0.1, brushed, 0)
box(ox0 + 0.06, ox1 - 0.06, -0.655, -0.64, 0.12, 0.62, ovenglass, 0.01)
box(ox0 + 0.1, ox1 - 0.1, -0.2, -0.18, 0.12, 0.62, ovenglow, 0)
box(ox0 + 0.04, ox0 + 0.06, -0.64, -0.2, 0.12, 0.62, ovenglow, 0); box(ox1 - 0.06, ox1 - 0.04, -0.64, -0.2, 0.12, 0.62, ovenglow, 0)
box(ox0 + 0.08, ox1 - 0.08, -0.69, -0.665, 0.66, 0.68, steel, 0.008)
for i in range(5):
    cyl(ox0 + 0.12 + i * 0.22, -0.65, CT - 0.15, 0.025, 0.03, black, rot=(math.radians(90), 0, 0))
# oven interior light + loaf on tray
bpy.ops.object.light_add(type='POINT', location=((ox0+ox1)/2, -0.45, 0.45)); L = bpy.context.object; L.data.energy = 35; L.data.color = (1, 0.6, 0.3)
box(ox0 + 0.16, ox1 - 0.16, -0.6, -0.3, 0.3, 0.31, steel, 0)
for k_, dx_ in enumerate((-0.22, 0.0, 0.22)):
    asset('croissant', ((ox0+ox1)/2 + dx_, -0.45 + (k_ % 2) * 0.05, 0.31), rot=(0, 0, 0.3 * (k_ - 1)), scale=1.1)
pts['baking'] = ((ox0+ox1)/2, -0.66, 0.42)
box(ox0, ox1, -0.62, -0.02, CT - 0.045, CT, blackglass, 0.004)
for (gx, gy) in ((X(985), -0.42), (X(1095), -0.42)):
    torus(gx, gy, CT + 0.012, 0.09, 0.008, black)
    torus(gx, gy, CT + 0.004, 0.05, 0.006, flame)
px = X(985)
asset('pot_enamel_01', (px, -0.42, CT + 0.02), rot=(0, 0, math.radians(8)), scale=1.35)
qx = X(1095)
asset('brass_pan_01', (qx, -0.42, CT + 0.02), rot=(0, 0, math.radians(-120)), scale=1.5)
pts['pots-pans'] = (px, -0.42, CT + 0.18)

# ---------- prep table (foreground) ----------
TY0, TY1 = -1.55, -1.0; TZ = 0.74
tx0, tx1 = X(140), X(440)
box(tx0, tx1, TY0, TY1, TZ - 0.05, TZ, oak, 0.008)
for lx in (tx0 + 0.04, tx1 - 0.04):
    for ly in (TY0 + 0.04, TY1 - 0.04):
        box(lx - 0.025, lx + 0.025, ly - 0.025, ly + 0.025, 0, TZ - 0.05, brushed, 0.004)
box(tx0 + 0.02, tx1 - 0.02, TY0 + 0.02, TY1 - 0.02, 0.18, 0.21, oak2, 0.006)
for k in range(3):
    box(tx0 + 0.12, tx1 - 0.25, TY0 + 0.1, TY1 - 0.1, 0.21 + k * 0.025, 0.23 + k * 0.025, brushed, 0.004)
spx = tx0 + 0.3
cyl(spx, -1.28, TZ, 0.19, 0.3, steel, bevel=0.005)
cyl(spx, -1.28, TZ + 0.3, 0.195, 0.02, steel, r2=0.05, bevel=0)
for s_ in (-1, 1):
    torus(spx + s_ * 0.205, -1.28, TZ + 0.24, 0.04, 0.01, steel, rot=(math.radians(90), 0, 0))
dx = tx1 - 0.32
box(dx - 0.22, dx + 0.22, -1.42, -1.1, TZ, TZ + 0.07, brushed, 0.006)
sphere(dx, -1.26, TZ + 0.07, 0.21, steel, (1, 0.75, 0.5))
sphere(dx, -1.26, TZ + 0.18, 0.02, black)
pts['restaurant-supplies'] = (dx, -1.26, TZ + 0.12)

# ---------- extra detail ----------
towel = mat('towel', '#f2e8dc', rough=0.95)
stripe = mat('stripe', ORANGE, rough=0.95)
box(X(990), X(1060), -0.72, -0.7, 0.42, 0.66, towel, 0.01)
box(X(990), X(1060), -0.725, -0.7, 0.47, 0.49, stripe, 0); box(X(990), X(1060), -0.725, -0.7, 0.5, 0.51, stripe, 0)
# fruit bowl between blender and stove
fb = X(905) - 0.0
asset('wooden_bowl_01', (X(790), -0.3, CT), scale=0.9)
for name, ox_, oy_, oz_, rz_ in (('food_apple_01', -0.05, 0.0, 0.025, 0.3), ('food_apple_01', 0.05, 0.03, 0.025, 2.0),
                                 ('food_lime_01', 0.0, -0.06, 0.03, 1.0), ('lemon', 0.01, 0.06, 0.08, 0.5), ('food_lime_01', 0.06, -0.04, 0.05, 2.5)):
    asset(name, (X(790) + ox_, -0.3 + oy_, CT + oz_), rot=(0, 0, rz_))
# oil bottles by the stove
oil = mat('oil', '#b58a1e', rough=0.05, trans=1.0, ior=1.47)
for i, bx_ in enumerate((X(892) - 0.12, X(892) - 0.04)):
    cyl(bx_, -0.12, CT, 0.03, 0.22 + i * 0.03, oil, bevel=0.004)
    cyl(bx_, -0.12, CT + 0.22 + i * 0.03, 0.012, 0.05, black)
# pendant lights over the prep table and sink
shade = mat('shade', TEAL, rough=0.35, metal=0.3)
bulb = mat('bulb', '#ffffff', emit='#ffd9a8', estr=25)
for lx_, ly_ in ((X(300), -1.25), (X(600), -0.45)):
    cyl(lx_, ly_, 2.25, 0.004, 1.0, black)
    cyl(lx_, ly_, 2.05, 0.17, 0.2, shade, r2=0.03, bevel=0.003)
    sphere(lx_, ly_, 2.07, 0.045, bulb)
    bpy.ops.object.light_add(type='POINT', location=(lx_, ly_, 2.0)); _pl = bpy.context.object; _pl.data.energy = 45; _pl.data.color = (1, 0.82, 0.6); _pl.data.shadow_soft_size = 0.05

# ---------- lights ----------
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
_wn = world.node_tree; _bg = _wn.nodes['Background']; _out = _wn.nodes['World Output']
_bg.inputs['Color'].default_value = hexc('#f3e6d8'); _bg.inputs['Strength'].default_value = 0.25
_env = _wn.nodes.new('ShaderNodeTexEnvironment'); _env.image = bpy.data.images.load(PH + '/hdri/garden_nook.hdr')
_tc = _wn.nodes.new('ShaderNodeTexCoord'); _mp = _wn.nodes.new('ShaderNodeMapping'); _mp.inputs['Rotation'].default_value = (0, 0, math.radians(float(os.environ.get('HDRI_ROT', '0'))))
_wn.links.new(_tc.outputs['Generated'], _mp.inputs['Vector']); _wn.links.new(_mp.outputs['Vector'], _env.inputs['Vector'])
_bg2 = _wn.nodes.new('ShaderNodeBackground'); _wn.links.new(_env.outputs['Color'], _bg2.inputs['Color']); _bg2.inputs['Strength'].default_value = 1.6
_lp = _wn.nodes.new('ShaderNodeLightPath'); _mxw = _wn.nodes.new('ShaderNodeMixShader')
_or = _wn.nodes.new('ShaderNodeMath'); _or.operation = 'MAXIMUM'
_wn.links.new(_lp.outputs['Is Camera Ray'], _or.inputs[0]); _wn.links.new(_lp.outputs['Is Glossy Ray'], _or.inputs[1])
_wn.links.new(_or.outputs[0], _mxw.inputs['Fac']); _wn.links.new(_bg.outputs[0], _mxw.inputs[1]); _wn.links.new(_bg2.outputs[0], _mxw.inputs[2])
_wn.links.new(_mxw.outputs[0], _out.inputs['Surface'])
bpy.ops.object.light_add(type='SUN', location=(0, 3, 4), )
sun = bpy.context.object; sun.rotation_euler = Vector(tuple(float(v) for v in os.environ.get('SUNDIR', '0.45,0.85,-0.28').split(','))).to_track_quat('-Z', 'Y').to_euler(); sun.data.energy = float(os.environ.get('SUN', '16')); sun.data.color = (1, 0.86, 0.68); sun.data.angle = math.radians(1.2)
bpy.ops.object.light_add(type='AREA', location=(0, -1.8, 3.1)); a = bpy.context.object; a.data.shape = 'RECTANGLE'; a.data.size = 4; a.data.size_y = 1.5; a.data.energy = float(os.environ.get('TOP', '110')); a.data.color = (1, 0.95, 0.88)
bpy.ops.object.light_add(type='AREA', location=(0, -6, 1.6), rotation=(math.radians(90), 0, 0)); f = bpy.context.object; f.data.size = 6; f.data.energy = float(os.environ.get('FILL', '30')); f.data.color = (1, 0.97, 0.94)
# under-shelf strip lights
for y in (132, 258):
    bpy.ops.object.light_add(type='AREA', location=(X(225), -0.15, Z(y) - 0.05)); u = bpy.context.object; u.data.shape = 'RECTANGLE'; u.data.size = 1.6; u.data.size_y = 0.05; u.data.energy = 18; u.data.color = (1, 0.8, 0.6)

# ---------- camera ----------
bpy.ops.object.camera_add(location=(-0.95, -6.0, Z(320) + 0.12), rotation=(math.radians(88), 0, math.radians(-8.5)))
cam = bpy.context.object; sc.camera = cam; cam.data.lens = 37; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 5.9; cam.data.dof.aperture_fstop = 2.8

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
sc.cycles.max_bounces = 8
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.render.image_settings.file_format = 'PNG'
sc.view_settings.exposure = float(os.environ.get('EXPO', '-0.5'))
sc.render.filepath = '/tmp/render/kitchen_%d.png' % W
bpy.context.view_layer.update()
out = {}
for k, p in pts.items():
    v = world_to_camera_view(sc, cam, Vector(p)); out[k] = (round(v.x * 100, 1), round((1 - v.y) * 100, 1))
json.dump(out, open('/tmp/render/pins.json', 'w'), indent=1)
print(out)
bpy.ops.render.render(write_still=True)
