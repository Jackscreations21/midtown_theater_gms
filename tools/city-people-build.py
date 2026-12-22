"""Build assets/city/people/people.glb from Quaternius's Universal Base Characters (Standard, CC0).

Run inside Blender (5.x), headless:
  blender -b --factory-startup --python tools/city-people-build.py -- <UBC folder> <out.glb>

<UBC folder> is the unzipped 'Universal Base Characters[Standard]' folder (the free tier). What it does:
  * imports the two base bodies (Superhero_Female / _Male, 'Godot - UE' glTF) and the eight hair / brow / beard
    pieces ('Hairstyles/Rigged to Head Bone/glTF'), each with its own 65-joint UE5-style armature;
  * keeps ONE armature per sex (arm_f, arm_m); every hair piece is re-parented to the armature it was made on;
  * makes the levels of detail with Blender's Decimate (collapse), which carries the UVs and the bone weights:
      body  LOD0 as authored (~12.7k tris), LOD1 ~2.2k, LOD2 ~0.46k
      hair  LOD0 as authored, LOD1 ~30 %, LOD2 ~7 % (min 36 tris)
      brows LOD0, LOD1 ~12 %;  eyes LOD0 only
  * exports one GLB: meshes named '<part>_<sex>_<lod>' (body_f_0, hair_Long_f_1, eyes_m_0 ...), no materials, no images,
    no animation (the game's people.js supplies its own shader; the clips come from people-clips.glb).
The textures are shrunk separately by tools/city-people-textures.py.
"""
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
BODY = os.path.join(SRC, 'Base Characters', 'Godot - UE')
HAIR = os.path.join(SRC, 'Hairstyles', 'Rigged to Head Bone', 'glTF (Godot -Unreal)')

bpy.ops.wm.read_factory_settings(use_empty=True)


def imp(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def tris(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)


def triangulate(o):
    m = o.modifiers.new('tri', 'TRIANGULATE')
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)


def lod(o, name, target, keep_min=40):
    c = o.copy(); c.data = o.data.copy(); c.name = name; c.data.name = name
    bpy.context.collection.objects.link(c)
    n = tris(c)
    ratio = max(min(1.0, target / max(n, 1)), keep_min / max(n, 1))
    if ratio < 0.999:
        m = c.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = ratio
        m.use_collapse_triangulate = True
        # the modifier sits after the Armature one in the stack: move it first so it works on the rest mesh
        bpy.context.view_layer.objects.active = c
        while c.modifiers[0].name != 'dec':
            bpy.ops.object.modifier_move_up(modifier='dec')
        bpy.ops.object.modifier_apply(modifier='dec')
    print('LOD', name, n, '->', tris(c))
    return c


keep = []
arms = {}
for sex, fn in (('f', 'Superhero_Female_FullBody.gltf'), ('m', 'Superhero_Male_FullBody.gltf')):
    objs = imp(os.path.join(BODY, fn))
    arm = [o for o in objs if o.type == 'ARMATURE'][0]
    arm.name = 'arm_' + sex; arm.data.name = 'arm_' + sex
    arms[sex] = arm
    meshes = sorted([o for o in objs if o.type == 'MESH'], key=lambda o: -tris(o))
    body, a, b = meshes[0], meshes[1], meshes[2]
    # the brows have more triangles than the eyes in both files (1480/984 vs 768)
    brows, eyes = (a, b) if tris(a) > tris(b) else (b, a)
    for o in (body, brows, eyes):
        triangulate(o)
    body.name = 'body_%s_0' % sex; brows.name = 'brows_%s_0' % sex; eyes.name = 'eyes_%s_0' % sex
    keep += [body, brows, eyes]
    keep.append(lod(body, 'body_%s_1' % sex, 2200))
    keep.append(lod(body, 'body_%s_2' % sex, 460))
    keep.append(lod(brows, 'brows_%s_1' % sex, 120))

# hair pieces: which sex's armature each was made on (its Head joint: female 1.55 m, male 1.60 m)
HAIRS = {'Hair_Buns': 'f', 'Hair_BuzzedFemale': 'f', 'Hair_Long': 'f',
         'Hair_Buzzed': 'm', 'Hair_SimpleParted': 'm', 'Hair_Beard': 'm'}
for hn, sex in HAIRS.items():
    objs = imp(os.path.join(HAIR, hn + '.gltf'))
    marm = [o for o in objs if o.type == 'ARMATURE'][0]
    mesh = [o for o in objs if o.type == 'MESH'][0]
    triangulate(mesh)
    mw = mesh.matrix_world.copy()
    mesh.parent = arms[sex]; mesh.matrix_world = mw
    for md in mesh.modifiers:
        if md.type == 'ARMATURE':
            md.object = arms[sex]
    bpy.data.objects.remove(marm, do_unlink=True)
    short = hn.replace('Hair_', '')
    mesh.name = 'hair_%s_%s_0' % (short, sex)
    keep.append(mesh)
    n = tris(mesh)
    keep.append(lod(mesh, 'hair_%s_%s_1' % (short, sex), max(80, int(n * 0.30))))
    keep.append(lod(mesh, 'hair_%s_%s_2' % (short, sex), max(36, int(n * 0.07))))

# drop anything else the imports brought (extra armatures, empties), and every material slot
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o not in keep:
        bpy.data.objects.remove(o, do_unlink=True)
for o in keep:
    o.data.materials.clear()
    # keep only the first UV map (the others are engine masks, constant in these files) and no colour layers
    while len(o.data.uv_layers) > 1:
        o.data.uv_layers.remove(o.data.uv_layers[-1])
    while len(o.data.color_attributes):
        o.data.color_attributes.remove(o.data.color_attributes[0])

for o in bpy.data.objects:
    o.select_set(o in keep or o.type == 'ARMATURE')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False,
                          export_morph=False, export_materials='NONE', export_image_format='NONE',
                          export_skins=True, export_yup=True, export_apply=False, export_vertex_color='NONE')
print('WROTE', OUT)
for o in keep:
    print('  ', o.name, tris(o))
