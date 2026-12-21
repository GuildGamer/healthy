# Hand library

The goat's gloves are traced, not drawn by hand. See the hands rules in `../README.md`.

- `references/`: crops of the two licensed reference sheets. `ref00`–`ref15` are the 16 orange-sheet hands; `tuA`–`tuC` are the white-sheet thumbs-ups (small, wide, fingers front).
- `orange-sheet-hands.json`, `thumbs-hands.json`: the traced vectors, each `{ fill, outline[], lines[], holes[] }` in a 180 × 180 box. The rig's `HANDS` in `../rig/goat.js` is built from these, with a wrist point and direction added per hand (and the floor hand flipped, thumb removed and arched).
- `tracer/trace.py`: the raster-to-vector tracer (upscale, skeletonise the ink, trace the outline, smooth, fit cubic curves; enclosed gaps become holes). Run `SM=3.2 python3 tracer/trace.py <crops...> <out.json>`; `SM` sets smoothing.
- `tracer/transform.py`: helpers to rotate, mirror and squash traced hands.
- `hands-study.html`: every traced hand side by side, in orange or cream.

To add a hand: crop it from a licensed sheet, trace it, check it in the study page against the reference, then add it to `HANDS` with its wrist point and the direction the hand extends from the wrist.
