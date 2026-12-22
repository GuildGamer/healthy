"""Give a baked goat image the rig's shadows, without redrawing the goat.

    python3 shade.py in.png out.png floor|contact|none [--lift PX]

  floor    he stands on a floor: a contact patch under each shoe or hand that touches, plus a soft body shadow
  contact  he stands on something small (a numeral, a sticker's face): only the contact patches
  none     nothing is below him (jumping in front of a card, a head, a cut-out): no shadow at all

Old images carry one flat grey oval under the feet; it is always removed first.
The look matches goat.js `shadows()`: light from the upper left, so shadows fall a little to the right,
dark and tight where he touches, soft and wide for his mass. The canvas grows downward to fit the shadow.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SHADE = (5, 7, 13)


def strip_old(im):
    a = np.array(im)
    rgb, al = a[..., :3].astype(int), a[..., 3]
    dark = (rgb.max(axis=2) < 70) & (al > 0) & (al < 150)
    a[dark] = 0
    return Image.fromarray(a)


def contacts(im, tol_frac=.012):
    al = np.array(im)[..., 3]
    solid = al > 200
    rows = np.where(solid.any(axis=1))[0]
    floor = rows.max()
    tol = max(3, int(im.height * tol_frac))
    low = np.full(im.width, -1)
    for x in range(im.width):
        ys = np.where(solid[:, x])[0]
        if len(ys):
            low[x] = ys.max()
    touch = low >= floor - tol
    runs, x = [], 0
    while x < im.width:
        if touch[x]:
            s = x
            while x < im.width and touch[x]:
                x += 1
            if x - s > 4:
                runs.append((s, x))
        x += 1
    return floor, runs


def soft_ellipse(layer, cx, cy, rx, ry, alpha):
    """A radial falloff like the rig's goat-shade gradient: solid core, soft edge."""
    w, h = layer.size
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    v = np.clip(np.where(d < .55, 1 - d / .55 * .25, .75 * (1 - (d - .55) / .45)), 0, 1)
    a = np.array(layer)
    a[..., 3] = np.maximum(a[..., 3], (v * alpha * 255).astype(np.uint8))
    return Image.fromarray(a)


def shade(src, dst, mode, lift=0):
    im = strip_old(Image.open(src).convert('RGBA'))
    if mode == 'none':
        bbox = im.getbbox()
        im.crop((0, 0, im.width, bbox[3] + 4)).save(dst)
        return
    floor, runs = contacts(im)
    unit = im.width / 420                       # the rig draws in a ~420-wide box
    pad = int(16 * unit)
    out = Image.new('RGBA', (im.width, floor + pad), (0, 0, 0, 0))
    sh = Image.new('RGBA', out.size, SHADE + (0,))
    fy = floor + 2 * unit
    if mode == 'floor' and runs:
        x0, x1 = runs[0][0], runs[-1][1]
        t = min(1, lift / 170)
        rx = max((x1 - x0) / 2 + 30 * unit, 62 * unit) * (1 - t * .45)
        sh = soft_ellipse(sh, (x0 + x1) / 2 + 13 * unit, fy + 4 * unit, rx, max(5 * unit, rx * .13), .26 * (1 - t * .55))
    for s, e in runs:
        w = (e - s) / 2
        sh = soft_ellipse(sh, (s + e) / 2 + 10 * unit, fy + 2 * unit, w * 1.1 + 6 * unit, 6 * unit, .55)
    out.alpha_composite(sh)
    out.alpha_composite(im.crop((0, 0, im.width, min(im.height, out.height))))
    out.save(dst)


if __name__ == '__main__':
    args = sys.argv[1:]
    lift = float(args[args.index('--lift') + 1]) if '--lift' in args else 0
    shade(args[0], args[1], args[2], lift)
