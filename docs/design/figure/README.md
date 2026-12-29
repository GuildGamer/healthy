# Workout figure

The plain, faceless 3D figure that shows each move on the workout sheet and the
activity tiles. It replaces the goat there for push-ups, squats, plank, jumping
jacks, burpees, sit-ups and mountain climbers. Lunges, walk and "any daily" are
still the goat until their figure versions have been reviewed.

## Where things come from

- Body: the MakeHuman base mesh and morph targets, which are CC0
  (<https://github.com/makehumancommunity/makehuman>, `LICENSE.ASSETS.md`).
- `build.py` shapes that mesh into `body.npz` (not committed, about 60 MB).
- `rig.py` poses and skins it. `moves.py` holds each move's poses and timing.
- `render.py` renders frames with Blender's `bpy` (Cycles, CPU).
- `bake.py` turns frames into the animated WebP loops and stills.

## Baking the app assets

Work in an empty directory outside the repo, with these scripts copied in and
MakeHuman cloned to `mh/`.

```
pip install bpy numpy scipy pillow webp
python3 build.py
S=18 python3 render.py full pushups squats plank jumping_jacks burpees sit_ups mountain_climbers
python3 bake.py pushups squats plank jumping_jacks burpees sit_ups mountain_climbers
```

Copy `out/m/*.webp` to `apps/mobile/assets/mascot/sheet/` and `out/mt/*.webp` to
`tile/`.

Rendering skips frames that already exist, so delete a move's `frames/` folder
after changing it.

## Rules

- The mat is part of the clip, in one purple for every move. The app draws no
  mat of its own under these (`ground: 'baked'` in `goat-activity.ts`).
- Frames are 900 x 786, the same as the goat's, so both fit the same views.
- Review a move moving, in a preview, before it goes into the app.
