#!/usr/bin/env python3
"""Bake the goat's workout loops into the animated WebP files the app plays.

Usage (from the repo root):
    pip install playwright pillow webp && playwright install chromium
    python3 docs/design/mascot/tools/bake.py                 # every activity
    python3 docs/design/mascot/tools/bake.py squats lunges   # just these

Writes apps/mobile/assets/mascot/{tile,sheet}/<activity>.webp and <activity>-still.webp.
Renders frames from ../rig/bake.html (the same rig as the preview), so the app
always shows exactly what was approved in the preview.
"""
import io, os, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import webp

HERE = Path(__file__).resolve().parent
RIG = HERE.parent / 'rig' / 'bake.html'
OUT = HERE.parents[3] / 'apps' / 'mobile' / 'assets' / 'mascot'

# app activity key -> move name in rig/moves.js
MOVES = {'any_daily': 'Any activity', 'pushups': 'Push-ups', 'squats': 'Squat', 'plank': 'Plank',
         'jumping_jacks': 'Jumping jacks', 'burpees': 'Burpees', 'sit_ups': 'Sit-ups',
         'mountain_climbers': 'Mountain climbers', 'lunges': 'Lunges', 'walk': 'Walking'}
# the beat that best explains each move: the still shown when Reduce Motion is on
HERO = {'Any activity': 1, 'Push-ups': .9, 'Squat': 1, 'Plank': 0, 'Jumping jacks': 1, 'Burpees': 1.25,
        'Sit-ups': .5, 'Mountain climbers': .5, 'Lunges': .9, 'Walking': 0}
# headroom: < 1 zooms out. Jumping jacks needs more for the hands at the top of the jump.
ZOOM = {'jumping_jacks': .82}
DEFAULT_ZOOM = .93
SPEED = .8                      # loop speed in the app (1 = 128 bpm)
SIZES = {                       # (width, height), frames per second, WebP quality
    'sheet': ((900, 786), 15, 72),  # 300 pt wide in the app: 3x for sharp lines and halftone
    'tile': ((330, 288), 12, 70),   # about 110 pt in a tile; 12 fps: cartoon "on twos"
}
# The workout sheet plays its loop at half speed so each lit step can be read
# (GOAT_FRAME_MS in the app). Same frames, each shown twice as long.
PLAYBACK = {'sheet': 2, 'tile': 1}


def encode(frames, fps, quality, path, playback=1):
    cfg = webp.WebPConfig.new(quality=quality, method=6)
    cfg.ptr.alpha_quality = 70
    enc = webp.WebPAnimEncoder.new(frames[0].width, frames[0].height,
                                   webp.WebPAnimEncoderOptions.new(minimize_size=True, allow_mixed=True))
    t, step = 0, round(1000 / fps) * playback
    for f in frames:
        enc.encode_frame(webp.WebPPicture.from_pil(f), t, cfg)
        t += step
    path.write_bytes(enc.assemble(t).buffer())


def still(img, path):
    cfg = webp.WebPConfig.new(quality=70, method=6)
    cfg.ptr.alpha_quality = 80
    path.write_bytes(webp.WebPPicture.from_pil(img).encode(cfg).buffer())


def main(only):
    for d in SIZES:
        (OUT / d).mkdir(parents=True, exist_ok=True)
    W, H = SIZES['sheet'][0]
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        pg = browser.new_page(viewport={'width': W, 'height': H})
        pg.goto(RIG.as_uri())
        pg.wait_for_timeout(300)

        def shot(name, vb, beat):
            svg = pg.evaluate("([n,b]) => Goat.DEFS + goatAt(n, b)", [name, beat])
            pg.set_content(f'<body style="margin:0;background:transparent"><svg viewBox="{vb}" width="{W}" height="{H}">{svg}</svg></body>')
            return Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA')

        for key, name in MOVES.items():
            if only and key not in only:
                continue
            length = pg.evaluate("(n) => MOVES[n].len", name)
            vb = pg.evaluate("([n, z]) => VB(n, z)", [name, ZOOM.get(key, DEFAULT_ZOOM)])
            seconds = length * (60 / 128) / SPEED
            hero = shot(name, vb, HERO[name])
            for size_name, (size, fps, quality) in SIZES.items():
                n = max(8, round(seconds * fps))
                frames = [shot(name, vb, length * i / n) for i in range(n)]
                if size != (W, H):
                    frames = [f.resize(size, Image.LANCZOS) for f in frames]
                encode(frames, fps, quality, OUT / size_name / f'{key}.webp', PLAYBACK[size_name])
                still(hero if size == (W, H) else hero.resize(size, Image.LANCZOS), OUT / size_name / f'{key}-still.webp')
            print(f'{key}: done')
        browser.close()


if __name__ == '__main__':
    main(set(sys.argv[1:]))
