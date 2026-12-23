#!/usr/bin/env python3
"""Export the sticker announcement's goat clip, its sticker track, and the sticker art from the previews.

Usage (from the repo root):
    pip install playwright pillow webp && playwright install chromium
    python3 docs/design/stickers/tools/export.py

Writes:
    apps/mobile/assets/mascot/handover/goat-handover.webp      the goat's part of "Hand it over" (15 fps, plays once)
    apps/mobile/src/components/stickers/handover-track.ts      HANDOVER_TRACK rows (regenerate by hand from the printed JSON)
    apps/mobile/assets/mascot/sticker-art/sticker-art-<pose>.webp
The previews carry the rig inline; rebuild them from the rig if the goat changes (see ../README.md).
"""
import json, sys, tempfile
from pathlib import Path
from PIL import Image
import webp
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parents[1]
B = 60000 / 128
X0, Y0, W, H, SC = 60, 470, 240, 270, 3          # the clip's box on the 360-wide reference screen; 3x for phones
ART = 720                                          # the art is drawn about 235 pt on the detail card: 3x
POSES = ['pushups', 'squat', 'plank', 'burpee', 'mc', 'lunge', 'walk', 'jj', 'flex', 'thumb', 'victory', 'sleepy']

def clip(pg):
    pg.goto((HERE / 'announcement-preview.html').as_uri()); pg.wait_for_timeout(600)
    pg.add_style_tag(content='html,body,.phone{background:transparent!important;box-shadow:none!important} header,.notes,.card,.done,.clock,.col>b{visibility:hidden!important}')
    bx = pg.locator('.phone').nth(0).bounding_box()
    track, frames = [], []
    for i in range(int(3.3 * B / 1000 * 30) + 1):
        ms = i * 1000 / 30
        pg.evaluate(f'window.__layer=null; window.__at({ms})'); pg.wait_for_timeout(40)
        t = pg.evaluate('window.__track'); t['ms'] = round(ms, 1); track.append(t)
        if i % 2 == 0:                                # the goat plays at 15 fps, the sticker at 30
            pg.evaluate("window.__layer='goat'"); pg.wait_for_timeout(40)
            p = Path(tempfile.mkstemp(suffix='.png')[1])
            pg.screenshot(path=str(p), clip={'x': bx['x'] + X0, 'y': bx['y'] + Y0, 'width': W, 'height': H}, omit_background=True)
            frames.append(Image.open(p).convert('RGBA'))
    cfg = webp.WebPConfig.new(quality=72, method=6)
    cfg.ptr.alpha_quality = 70
    enc = webp.WebPAnimEncoder.new(frames[0].width, frames[0].height, webp.WebPAnimEncoderOptions.new(minimize_size=True, allow_mixed=True))
    t = 0
    for f in frames: enc.encode_frame(webp.WebPPicture.from_pil(f), t, cfg); t += round(1000 / 15)
    out = ROOT / 'apps/mobile/assets/mascot/handover/goat-handover.webp'
    out.write_bytes(enc.assemble(t).buffer())
    print(json.dumps(track))

def art(pg):
    pg.goto((HERE / 'book-and-detail-preview.html').as_uri()); pg.wait_for_timeout(600)
    pg.evaluate("document.body.innerHTML='';document.body.style.background='transparent';document.documentElement.style.background='transparent'")
    cfg = webp.WebPConfig.new(quality=75, method=6)
    for p in POSES:
        pg.evaluate(f"""document.body.innerHTML='<svg width={ART} height={ART} viewBox="-16 -26 132 132" style="position:absolute;left:0;top:0">'+Goat.DEFS+art('{p}')+'</svg>'""")
        pg.wait_for_timeout(60)
        tmp = Path(tempfile.mkstemp(suffix='.png')[1])
        pg.screenshot(path=str(tmp), clip={'x': 0, 'y': 0, 'width': ART, 'height': ART}, omit_background=True)
        (ROOT / f'apps/mobile/assets/mascot/sticker-art/sticker-art-{p}.webp').write_bytes(webp.WebPPicture.from_pil(Image.open(tmp).convert('RGBA')).encode(cfg).buffer())

with sync_playwright() as pw:
    b = pw.chromium.launch()
    clip(b.new_page(viewport={'width': 1100, 'height': 1000}, device_scale_factor=SC))
    art(b.new_page(viewport={'width': ART + 40, 'height': ART + 40}))
    b.close()
