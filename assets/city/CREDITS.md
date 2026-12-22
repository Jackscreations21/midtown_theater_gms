# The city — third-party assets

Each helper adds its own headed section. Everything here is **CC0 1.0 Universal** (public domain dedication,
https://creativecommons.org/publicdomain/zero/1.0/) unless a row says otherwise; credit is given anyway.

## People

Used by `assets/city/people.js` (the preview page `city-people.html`; not in the game yet). Design and costs:
`docs/city-people.md`. Downloaded 2026-12-22 from Quaternius's own itch.io pages (quaternius.com links there), the free
**Standard** tier, through "No thanks, just take me to the downloads" — no account, no payment, no email. Each zip went to
its own empty folder outside the repository; only what the game draws was kept, shrunk, as listed below.

| File | What | Source | Author | Licence | Size |
|---|---|---|---|---|---|
| `people/people.glb` | The two base bodies (Superhero_Female / _Male, the free tier's two), their eyes and brows, the six hair pieces (Long, Buns, BuzzedFemale, Buzzed, SimpleParted, Beard), each at three levels (as authored; ~2.2k; ~0.46k tris for the bodies), on the 65-joint UE5-style skeleton. No materials, no images. Made by `tools/city-people-build.py` (Blender 5.2, Decimate collapse) | https://quaternius.itch.io/universal-base-characters — `Universal Base Characters[Standard].zip` (122 MB) | Quaternius | CC0 1.0 | 2.1 MB |
| `people/skin_f.jpg`, `skin_m.jpg`, `norm_f.jpg`, `norm_m.jpg`, `hair1.jpg`, `hair2.jpg`, `hairn1.jpg`, `hairn2.jpg`, `eye.png` | The bodies' 'Light' base colours and OpenGL normal maps (1024), the two hair base colours and normals (512), the eye (128). Made by `tools/city-people-textures.py` | the same zip | Quaternius | CC0 1.0 | 0.6 MB |
| `people/people-clips.glb` | 23 clips (skeleton only, rotations as normalised int16, the pelvis's travel): Idle, Idle_Talking, Walk, Walk_Formal, Jog_Fwd, Sprint, Sitting_Enter / _Idle / _Talking / _Exit, Driving, Push, Interact, PickUp_Table, Crouch_Idle, Dance (UAL 1); Idle_TalkingPhone, Idle_FoldArms, Walk_Carry, Consume, Yes, Idle_No, Idle_Rail (UAL 2). Made by `tools/city-people-clips.py` | https://quaternius.itch.io/universal-animation-library and https://quaternius.itch.io/universal-animation-library-2 — `Universal Animation Library[Standard].zip` (15.9 MB), `Universal Animation Library 2[Standard].zip` (18.7 MB) | Quaternius (with Gonzalo Furnier, animator, credited on the UAL 1 page) | CC0 1.0 | 1.1 MB |
| `people/QUATERNIUS-UBC-License.txt`, `people/QUATERNIUS-UAL-License.txt` | The packs' own licence files, verbatim | the zips | — | — | 1 KB |

Licence checked 2026-12-22: the Universal Base Characters page reads "Free to use in personal, educational and commercial
projects. (CC0 License)" and the zip's `License_Standard.txt` "CC0 1.0 Universal (CC0 1.0) Public Domain Dedication"; the two
animation libraries as recorded in `assets/understudy/CREDITS.md` (the same packs; the Understudy keeps its own subset).

Downloaded in all: 163.6 MB (the three zips), under the 200 MB allowed. Not kept: the FBX and Unity copies, the DirectX
normal maps, the roughness maps, the root-motion GLBs, the 'Origin at 0' hair, the preview image.

Made in code by `people.js` (the project's own, no third-party data): the clothes (painted by the shader on the body's
bind-pose coordinates), skirts, shoes and boots, glasses, hats (cap, sun hat, fedora, police cap), the headset, bags, the
phone and the box, the bob / curly / balding / ponytail / bun hair (cut and shaped from the pieces above), moustache and
goatee (cut from the beard), the clapping and stair clips (from the library's idle and walk by IK), relaxed hands.
