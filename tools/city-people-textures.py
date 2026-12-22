"""Shrink the Universal Base Characters textures (CC0) to what the city's people draw.

  python -E -P tools/city-people-textures.py <UBC folder> <out folder>

Writes JPEGs (the eye stays PNG): skin_f.jpg / skin_m.jpg (the 'Light' base colour, 1024), norm_f.jpg / norm_m.jpg
(the OpenGL-convention normal maps from 'Textures/Normals Unity - Godot', 1024), hair1.jpg / hair2.jpg (base colour,
512) and hairn1.jpg / hairn2.jpg (normals, 512), eye.png (128). The skin colour is not kept as such: people.js uses the
base colour's detail (its luminance around the mean) on a skin tone chosen per person.
"""
import os, sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
T = os.path.join(src, 'Base Characters', 'Textures')
N = os.path.join(T, 'Normals Unity - Godot')
H = os.path.join(src, 'Hairstyles', 'Textures')
HN = os.path.join(H, 'Normals Unity - Godot')
jobs = [
    (os.path.join(T, 'T_Superhero_Female_Light_BaseColor.png'), 'skin_f.jpg', 1024, 88),
    (os.path.join(T, 'T_Superhero_Male_Ligh.png'), 'skin_m.jpg', 1024, 88),
    (os.path.join(N, 'T_Superhero_Female_Normal.png'), 'norm_f.jpg', 1024, 92),
    (os.path.join(N, 'T_Superhero_Male_Normal.png'), 'norm_m.jpg', 1024, 92),
    (os.path.join(H, 'T_Hair_1_BaseColor.png'), 'hair1.jpg', 512, 88),
    (os.path.join(H, 'T_Hair_2_BaseColor.png'), 'hair2.jpg', 512, 88),
    (os.path.join(HN, 'T_Hair_1_Normal.png'), 'hairn1.jpg', 512, 92),
    (os.path.join(HN, 'T_Hair_2_Normal.png'), 'hairn2.jpg', 512, 92),
    (os.path.join(T, 'T_Eye_Brown.png'), 'eye.png', 128, None),
]
for path, name, size, q in jobs:
    im = Image.open(path)
    im = im.convert('RGBA' if q is None else 'RGB')
    im = im.resize((size, size), Image.LANCZOS)
    dst = os.path.join(out, name)
    if q is None:
        im.save(dst, optimize=True)
    else:
        im.save(dst, quality=q, optimize=True)
    print(name, os.path.getsize(dst))
