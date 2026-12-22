// Beatset goat: the workout loops. Loaded after goat.js.
// Each move is keyframes over beats at 128 bpm: [beatOffset, pose, ease]. A pose only lists what changes;
// sample() carries every value forward, so each key is a full pose. See ../README.md for how to add one.
const BEAT = 60000 / 128;
const STAND = Object.assign({}, Goat.POSE);
const FACES = {
  // expression lives in the eyes as much as the mouth: see the eye parameters in goat.js (lidTilt, lowLid, pupil, happy, squeeze)
  Cool:   { mouth: 'smirk', lid: .35, lookX: .6, browTilt: -2 },
  Happy:  { mouth: 'smile', lookX: .25 },
  Joy:    { mouth: 'grin', open: .5, happy: 1, brow: 4 },
  Hype:   { mouth: 'grin', open: .6, brow: 6, pupil: 1.1, lookX: .1 },
  Shout:  { mouth: 'shout', open: 1, brow: 9, lookY: -.3, lookX: 0 },
  Focus:  { mouth: 'grit', lidTilt: .7, lid: .1, lowLid: .25, brow: -1, lookX: .2 },
  Effort: { mouth: 'grit', squeeze: 1, browTilt: 4, brow: -2, lookX: .1, sweat: 1 },
  Wink:   { mouth: 'tongue', wink: 1, lookX: .3, brow: 3 },
  Shook:  { mouth: 'o', brow: 10, pupil: .55, lookX: 0, lookY: -.2 },
  Tired:  { mouth: 'frown', lidTilt: -.6, lid: .25, brow: 3, lookY: .4, lookX: 0, sweat: .8 },
  Proud:  { mouth: 'grin', open: 0, lid: .35, lowLid: .35, lookX: .3, brow: 3 },
};
// keyframes: [beatOffset, pose, ease]. loops last `len` beats.
const arms = (hl, hr, bl, br, gl, gr) => ({ hl, hr, bl, br, gl, gr });
const MOVES = {
  Idle: { len: 4, carry: true, keys: [
    [0, { y: 204, sx: 1, sy: 1 }, 'io'],
    [1, { y: 208, sx: 1.02, sy: .97 }, 'io'],
    [2, { y: 204, sx: 1, sy: 1, blink: 0 }, 'io'],
    [2.9, { blink: 0 }, 'io'], [3, { blink: 1, y: 206, sx: 1.01, sy: .99 }, 'io'], [3.15, { blink: 0 }, 'io'],
    [4, { y: 204, sx: 1, sy: 1 }, 'io'],
  ]},
  Squat: { len: 2, view: 'side', ground: true, keys: [
    // side on, so the squat reads: hips sit back and down until the thighs are level, knees travel over the toes,
    // arms reach straight forward from the shoulders, level with the floor. The near arm is the top layer: it crosses
    // the face and nothing (not the mouth) is drawn over it. The far arm is exactly parallel to it (same direction
    // and length from the far shoulder), so the far hand peeks out just past the near one. Back of the hand to the viewer. Determined at the bottom, beaming at the top.
    [0, { x: 196, y: 204, rot: 0, sx: 1, sy: 1, ...arms([214, 290], [192, 286], .2, -.1, 'relaxed', 'relaxed'), shN: [10, 40], snoutOver: 0, behind: false, toeL: [214, 375], toeR: [232, 373], toeLift: 0, toeLiftL: 0, toeLiftR: 0, knL: [192, 326], knR: [208, 326], mouth: 'smile', open: 0, squint: 0, browTilt: 0, happy: 0, lookX: .6, sweat: 0 }, 'io'],
    [.3, { y: 196, sx: .97, sy: 1.04 }, 'in'],
    [1, { x: 180, y: 236, rot: 9, sx: 1.06, sy: .93, ...arms([332, 279], [342, 275], 0, 0, 'forward', 'forward'), shN: [10, 40], snoutOver: 0, behind: false, knL: [248, 310], knR: [262, 312], mouth: 'grit', squint: .9, browTilt: 3, sweat: .5 }, 'out'],
    [1.2, { y: 240, sx: 1.08, sy: .91 }, 'io'],
    [1.75, { x: 198, y: 192, rot: -2, sx: .95, sy: 1.06, ...arms([214, 290], [192, 286], .2, -.1, 'relaxed', 'relaxed'), shN: [10, 40], snoutOver: 0, behind: false, knL: [192, 326], knR: [208, 326], mouth: 'grin', open: .3, happy: 1, squint: 0, browTilt: 0, happy: 1 }, 'back'],
    [2, { x: 196, y: 204, rot: 0, sx: 1, sy: 1, mouth: 'smile', open: 0, happy: 0, sweat: 0 }, 'io'],
  ]},
  'Jumping jacks': { len: 2, keys: [
    // arms up: the BACKS of the hands face the viewer, so the thumbs point in toward the head ('forward' hand art)
    [0, { y: 214, sx: 1.08, sy: .9, ...arms([118, 300], [300, 300], .6, -.6, 'relaxed', 'relaxed'), fl: [176, 366], fr: [226, 366], lbl: .35, lbr: -.35, mouth: 'smile', open: 0, brow: 0 }, 'out'],
    [.5, { y: 158, sx: .93, sy: 1.1, ...arms([66, 156], [342, 150], -.6, .6, 'forward', 'forward'), fl: [150, 338], fr: [254, 338], lbl: .1, lbr: -.1, mouth: 'grin', open: .5, brow: 7 }, 'in'],
    [1, { y: 216, sx: 1.1, sy: .88, ...arms([80, 96], [334, 88], -.9, .9, 'forward', 'forward'), fl: [128, 366], fr: [276, 366], lbl: .6, lbr: -.6 }, 'out'],
    [1.5, { y: 160, sx: .93, sy: 1.1, ...arms([90, 246], [318, 242], .4, -.4, 'relaxed', 'relaxed'), fl: [164, 338], fr: [240, 338], lbl: .1, lbr: -.1, mouth: 'smile', open: .2, brow: 3 }, 'in'],
    [2, { y: 214, sx: 1.08, sy: .9, ...arms([118, 300], [300, 300], .6, -.6, 'relaxed', 'relaxed'), fl: [176, 366], fr: [226, 366], lbl: .35, lbr: -.35, open: 0, brow: 0 }, 'out'],
  ]},
  'Push-ups': { len: 2, view: 'side', keys: [
    [0, { x: 234, y: 180, rot: 22, sx: 1, sy: 1, ...arms([222, 354], [240, 350], .15, .15, 'floor', 'floor'), toeL: [78, 371], toeR: [92, 369], toeLift: 40, lbl: .05, lbr: .05, press: 0, mouth: 'smile', lookX: .6, squint: 0, browTilt: 0, sweat: 0 }, 'io'],
    [.2, { y: 176, rot: 21, sx: .98, sy: 1.03 }, 'out'],
    [1, { y: 238, rot: 26, sx: 1.06, sy: .93, press: 1, ...arms([222, 354], [240, 350], -.45, -.45, 'floor', 'floor'), mouth: 'grit', squint: .8, browTilt: 4, sweat: .8 }, 'io'],
    [1.15, { y: 240, rot: 26.5, sx: 1.07, sy: .92, press: 1 }, 'out'],
    [1.75, { y: 172, rot: 20, sx: .96, sy: 1.05, press: 0, ...arms([222, 354], [240, 350], .2, .2, 'floor', 'floor'), mouth: 'grin', open: .3, happy: 1, squint: 0, browTilt: 0, sweat: 0 }, 'back'],
    [2, { y: 180, rot: 22, sx: 1, sy: 1, ...arms([222, 354], [240, 350], .15, .15, 'floor', 'floor'), mouth: 'smile', open: 0, happy: 0 }, 'io'],
  ]},
  Plank: { len: 4, view: 'side', keys: [
    [0, { x: 234, y: 186, rot: 22, sx: 1, sy: 1, ...arms([222, 354], [240, 350], .15, .15, 'floor', 'floor'), toeL: [78, 371], toeR: [92, 369], toeLift: 40, lbl: .05, lbr: .05, press: 0, mouth: 'grit', squint: .5, browTilt: 3, lookX: .6, sweat: .5 }, 'io'],
    [.5, { y: 189, sx: 1.02, sy: .98, rot: 22.6 }, 'io'], [1, { y: 186, sx: 1, sy: 1, rot: 21.6 }, 'io'],
    [1.5, { y: 190, sx: 1.025, sy: .975, rot: 22.8, squint: .8 }, 'io'], [2, { y: 186, sx: 1, sy: 1, rot: 21.5 }, 'io'],
    [2.25, { y: 188, rot: 23 }, 'io'], [2.4, { y: 185, rot: 21.4 }, 'io'], [2.55, { y: 188, rot: 23 }, 'io'], [2.7, { y: 185, rot: 21.4, sweat: 1 }, 'io'],
    [3.4, { y: 186, sx: 1, sy: 1, rot: 22, squint: .5, mouth: 'smirk' }, 'io'],
    [4, { y: 186, rot: 22, mouth: 'grit', sweat: .5 }, 'io'],
  ]},
  'Sit-ups': { len: 2, view: 'side', ground: true, render: renderSitUp, keys: [[0, {}, 'io'], [2, {}, 'io']] },
  'Mountain climbers': { len: 2, view: 'side', ground: true, keys: [
    // plank, driving one knee to the chest at a time; the driving toe leaves the floor
    [0, { x: 234, y: 186, rot: 22, sx: 1, sy: 1, ...arms([222, 354], [240, 350], .15, .15, 'floor', 'floor'), toeL: [78, 371], toeR: [92, 369], toeLift: 40, lbl: .05, lbr: .05, press: 0, mouth: 'grit', squint: .4, browTilt: 3, lookX: .6, sweat: .3 }, 'out'],
    [.5, { y: 182, rot: 20, toeL: [176, 344], lbl: -1.5, press: .4 }, 'in'],
    [1, { y: 186, rot: 22, toeL: [78, 371], lbl: .05, press: 0 }, 'out'],
    [1.5, { y: 182, rot: 20, toeR: [190, 342], lbr: -1.5, press: .4, sweat: .7 }, 'in'],
    [2, { y: 186, rot: 22, toeR: [92, 369], lbr: .05, press: 0, sweat: .3 }, 'out'],
  ]},
  Burpees: { len: 4, view: 'side', ground: true, zoom: .84, keys: [
    // stand, crouch, hands down, kick back to plank, hop feet in, jump up, land
    [0, { x: 196, y: 204, rot: 0, sx: 1, sy: 1, ...arms([212, 282], [190, 278], .2, -.1, 'relaxed', 'relaxed'), toeL: [222, 375], toeR: [236, 373], toeLift: 0, lbl: .15, lbr: -.1, press: 0, mouth: 'smile', lookX: .6, lookY: 0, squint: 0, browTilt: 0, open: 0, sweat: 0 }, 'io'],
    [.45, { x: 204, y: 252, rot: 12, sx: 1.07, sy: .91, ...arms([238, 334], [226, 330], .2, .1, 'relaxed', 'relaxed'), toeLift: -12, lbl: -1.3, lbr: -1.3, mouth: 'grit', squint: .5 }, 'io'],
    [.7, { x: 214, y: 236, rot: 18, sx: 1.04, sy: .95, ...arms([222, 354], [240, 350], .1, .1, 'floor', 'floor'), toeLift: -18, lbl: -1.4, lbr: -1.4 }, 'out'],
    [1, { x: 226, y: 190, rot: 22, sx: 1, sy: 1, toeL: [150, 340], toeR: [164, 338], toeLift: 20, lbl: -.4, lbr: -.4 }, 'in'],
    [1.25, { x: 234, y: 184, rot: 22, toeL: [78, 371], toeR: [92, 369], toeLift: 40, lbl: .05, lbr: .05, press: .6, mouth: 'grit', squint: .6, browTilt: 3 }, 'out'],
    [1.8, { y: 186, press: 0 }, 'io'],
    [2.1, { x: 226, y: 190, rot: 22, toeL: [150, 340], toeR: [164, 338], toeLift: 20, lbl: -.4, lbr: -.4 }, 'out'],
    [2.4, { x: 214, y: 236, rot: 18, sx: 1.04, sy: .95, toeL: [222, 375], toeR: [236, 373], toeLift: -18, lbl: -1.4, lbr: -1.4, press: .5 }, 'in'],
    [2.65, { behind: false, x: 204, y: 254, rot: 8, sx: 1.09, sy: .9, ...arms([238, 334], [226, 330], .2, .1, 'relaxed', 'relaxed'), toeLift: -8, lbl: -1.3, lbr: -1.3, press: 0, squint: .8 }, 'io'],
    [2.88, { behind: true, x: 200, y: 172, rot: -2, sx: .94, sy: 1.07, ...arms([306, 236], [294, 240], -.2, -.2, 'open', 'open'), toeL: [224, 375], toeR: [238, 373], toeLift: 22, lbl: 0, lbr: 0, mouth: 'grin', open: .4, squint: 0, browTilt: 0 }, 'out'],
    [2.97, { behind: true, x: 199, y: 132, sx: .94, sy: 1.08, ...arms([306, 104], [294, 110], -.5, -.5, 'open', 'open') }, 'out'],
    [3.05, { behind: true, x: 198, y: 112, rot: -3, sx: .94, sy: 1.08, ...arms([218, 14], [204, 20], -.5, -.4, 'open', 'open'), toeL: [226, 322], toeR: [240, 320], toeLift: 30, lbl: 0, lbr: 0, mouth: 'grin', open: .6, squint: 0, browTilt: 0, sweat: .4 }, 'out'],
    [3.14, { behind: true, x: 198, y: 128, sx: .94, sy: 1.08, ...arms([306, 104], [294, 110], -.5, -.5, 'open', 'open') }, 'in'],
    [3.25, { behind: true, x: 197, y: 176, rot: -1, sx: .96, sy: 1.05, ...arms([306, 240], [294, 244], -.2, -.2, 'open', 'open'), toeL: [223, 375], toeR: [237, 373], toeLift: 18, lbl: 0, lbr: 0 }, 'in'],
    [3.45, { behind: false, x: 196, y: 212, rot: 0, sx: 1.08, sy: .9, ...arms([212, 282], [190, 278], .2, -.1, 'relaxed', 'relaxed'), toeL: [222, 375], toeR: [236, 373], toeLift: 0, lbl: .4, lbr: -.3, mouth: 'smile', open: .2 }, 'back'],
    [4, { x: 196, y: 204, rot: 0, sx: 1, sy: 1, lbl: .15, lbr: -.1, open: 0, sweat: 0 }, 'io'],
  ]},
  Lunges: { len: 4, view: 'side', ground: true, keys: [
    // stand, step forward, drop the back knee toward the floor, push back; then the other leg
    [0, { x: 196, y: 204, rot: 0, sx: 1, sy: 1, ...arms([212, 286], [190, 282], .2, -.1, 'relaxed', 'relaxed'), toeL: [222, 375], toeR: [236, 373], toeLift: 0, toeLiftL: 0, toeLiftR: 0, knL: [184, 322], knR: [200, 322], mouth: 'smile', squint: 0, browTilt: 0, lookX: .6, sweat: 0 }, 'io'],
    [.45, { y: 196, sx: .97, sy: 1.04, toeL: [290, 346], toeLiftL: 18, knL: [254, 296] }, 'io'],
    [.9, { x: 202, y: 226, sx: 1.05, sy: .94, ...arms([214, 302], [194, 298], .2, -.1, 'relaxed', 'relaxed'), toeL: [352, 375], toeLiftL: 0, knL: [312, 316], toeR: [86, 373], toeLiftR: 52, knR: [112, 358], mouth: 'grit', squint: .7, browTilt: 4, sweat: .5 }, 'out'],
    [1.15, { y: 229, sx: 1.06, sy: .93 }, 'io'],
    [1.6, { x: 194, y: 200, sx: .97, sy: 1.04, ...arms([212, 286], [190, 282], .2, -.1, 'relaxed', 'relaxed'), toeL: [290, 346], toeLiftL: 18, knL: [254, 296], toeR: [236, 373], toeLiftR: 0, knR: [200, 322], mouth: 'smile', squint: 0, browTilt: 0 }, 'io'],
    [2, { x: 196, y: 204, sx: 1, sy: 1, toeL: [222, 375], toeLiftL: 0, knL: [184, 322], sweat: .3 }, 'io'],
    [2.45, { y: 196, sx: .97, sy: 1.04, toeR: [302, 344], toeLiftR: 18, knR: [266, 294] }, 'io'],
    [2.9, { x: 202, y: 226, sx: 1.05, sy: .94, ...arms([214, 302], [194, 298], .2, -.1, 'relaxed', 'relaxed'), toeR: [364, 373], toeLiftR: 0, knR: [324, 314], toeL: [72, 375], toeLiftL: 52, knL: [100, 360], mouth: 'grit', squint: .7, browTilt: 4, sweat: .6 }, 'out'],
    [3.15, { y: 229, sx: 1.06, sy: .93 }, 'io'],
    [3.6, { x: 194, y: 200, sx: .97, sy: 1.04, ...arms([212, 286], [190, 282], .2, -.1, 'relaxed', 'relaxed'), toeR: [302, 344], toeLiftR: 18, knR: [266, 294], toeL: [222, 375], toeLiftL: 0, knL: [184, 322], mouth: 'smile', squint: 0, browTilt: 0 }, 'io'],
    [4, { x: 196, y: 204, sx: 1, sy: 1, toeR: [236, 373], toeLiftR: 0, knR: [200, 322], sweat: 0 }, 'io'],
  ]},
  Walking: { len: 2, view: 'side', ground: true, keys: [
    // contact, down, passing, up — then the other leg; arms swing opposite the legs
    [0, { x: 196, y: 206, rot: 2, sx: 1.02, sy: .98, ...arms([168, 300], [238, 296], -.4, .3, 'relaxed', 'relaxed'), toeL: [282, 371], toeLiftL: -18, toeR: [150, 373], toeLiftR: 30, toeLift: 0, knL: [236, 322], knR: [172, 330], mouth: 'smile', lookX: .7, squint: 0, browTilt: 0, sweat: 0 }, 'io'],
    [.25, { y: 212, sx: 1.04, sy: .96, toeL: [262, 375], toeLiftL: 0, toeR: [176, 362], toeLiftR: 40, knL: [222, 324], knR: [196, 318] }, 'io'],
    [.5, { y: 198, sx: .98, sy: 1.03, ...arms([206, 296], [206, 292], .1, -.1, 'relaxed', 'relaxed'), toeL: [234, 375], toeLiftL: 0, toeR: [246, 352], toeLiftR: 10, knL: [204, 326], knR: [236, 312] }, 'io'],
    [.75, { y: 196, sx: .97, sy: 1.04, toeL: [208, 372], toeLiftL: 20, toeR: [272, 356], toeLiftR: -10, knL: [190, 328], knR: [250, 316] }, 'io'],
    [1, { y: 206, sx: 1.02, sy: .98, ...arms([238, 296], [168, 300], .3, -.4, 'relaxed', 'relaxed'), toeR: [282, 371], toeLiftR: -18, toeL: [150, 373], toeLiftL: 30, knR: [236, 322], knL: [172, 330] }, 'io'],
    [1.25, { y: 212, sx: 1.04, sy: .96, toeR: [262, 375], toeLiftR: 0, toeL: [176, 362], toeLiftL: 40, knR: [222, 324], knL: [196, 318] }, 'io'],
    [1.5, { y: 198, sx: .98, sy: 1.03, ...arms([206, 292], [206, 296], -.1, .1, 'relaxed', 'relaxed'), toeR: [234, 375], toeLiftR: 0, toeL: [246, 352], toeLiftL: 10, knR: [204, 326], knL: [236, 312] }, 'io'],
    [1.75, { y: 196, sx: .97, sy: 1.04, toeR: [208, 372], toeLiftR: 20, toeL: [272, 356], toeLiftL: -10, knR: [190, 328], knL: [250, 316] }, 'io'],
    [2, { y: 206, sx: 1.02, sy: .98, ...arms([168, 300], [238, 296], -.4, .3, 'relaxed', 'relaxed'), toeL: [282, 371], toeLiftL: -18, toeR: [150, 373], toeLiftR: 30, knL: [236, 322], knR: [172, 330] }, 'io'],
  ]},
  'Any activity': { len: 2, keys: [
    // hype march in place: knees up, fists pumping, a bounce on every beat
    [0, { x: 196, y: 210, rot: -3, sx: 1.04, sy: .95, ...arms([100, 268], [318, 196], .5, -.9, 'punch', 'punch'), fl: [170, 366], fr: [226, 322], lbl: .35, lbr: -1.2, shoeL: 0, shoeR: -10, mouth: 'grin', open: .3, lookX: .25, brow: 4 }, 'out'],
    [.5, { y: 194, rot: 0, sx: .97, sy: 1.04, ...arms([108, 280], [300, 270], .5, -.5, 'punch', 'punch'), fl: [170, 366], fr: [226, 366], lbl: .4, lbr: -.4, shoeR: 0, open: .1, brow: 2 }, 'in'],
    [1, { y: 210, rot: 3, sx: 1.04, sy: .95, ...arms([82, 196], [296, 272], .9, -.5, 'punch', 'punch'), fl: [170, 322], fr: [226, 366], lbl: 1.2, lbr: -.35, shoeL: 10, open: .3, brow: 4 }, 'out'],
    [1.5, { y: 194, rot: 0, sx: .97, sy: 1.04, ...arms([108, 280], [300, 270], .5, -.5, 'punch', 'punch'), fl: [170, 366], fr: [226, 366], lbl: .4, lbr: -.4, shoeL: 0, open: .1, brow: 2 }, 'in'],
    [2, { y: 210, rot: -3, sx: 1.04, sy: .95, ...arms([100, 268], [318, 196], .5, -.9, 'punch', 'punch'), fl: [170, 366], fr: [226, 322], lbl: .35, lbr: -1.2, shoeR: -10, open: .3, brow: 4 }, 'out'],
  ]},
  Flex: { len: 2, carry: true, keys: [
    [0, { y: 204, ...arms([110, 298], [300, 320], .22, -.22, 'relaxed', 'relaxed'), elR: [292, 282], bicep: 0, mouth: 'smirk', lid: .3, lookX: .7, browTilt: -2, squint: 0 }, 'io'],
    [.85, { y: 207, sx: 1.02, sy: .98, ...arms([110, 298], [350, 164], .22, 1.5, 'relaxed', 'punch'), elR: [354, 232], bicep: 1, mouth: 'grit', lid: 0, squint: .7, browTilt: 4, lookX: .9 }, 'out'],
    [1.05, { y: 205, ...arms([110, 298], [348, 160], .22, 1.7, 'relaxed', 'punch'), elR: [356, 230], bicep: 1.15 }, 'io'],
    [2, { y: 204, sx: 1, sy: 1, ...arms([110, 298], [300, 320], .22, -.22, 'relaxed', 'relaxed'), elR: [292, 282], bicep: 0, mouth: 'smirk', lid: .3, squint: 0, browTilt: -2, lookX: .7 }, 'io'],
  ]},
};
const EASE = { io: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, out: t => 1 - (1 - t) ** 3, in: t => t * t * t,
  back: t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; } };
const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : (typeof a === 'number' ? a + (b - a) * t : (t < .5 ? a : b));


// ---- hidden-hip rig: the hip sits behind the body and slides out only while he bends (sit-ups) ----
const HE = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
function htween(keys, u) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= u) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1], k = HE(Math.min(1, Math.max(0, (u - t0) / (t1 - t0 || 1)))), o = {};
  for (const n in b) o[n] = lerp(a[n] ?? b[n], b[n], k); return o;
}
const SIT_KEYS = [[0, { tr: -86, hrot: 26, earL: 40, mouth: 'smile', squint: 0, show: 0 }], [.15, { tr: -85, hrot: 26, earL: 40, show: 0 }],
  [.5, { tr: -24, hrot: 6, earL: 0, mouth: 'grit', squint: .7, show: 1 }], [.62, { tr: -22, hrot: 5, earL: 0, show: 1 }],
  [1, { tr: -86, hrot: 26, earL: 40, mouth: 'smile', squint: 0, show: 0 }]];
function renderSitUp(u, o, exag) {
  // the original sit-up motion (head and body exactly as before) ...
  const t = htween(SIT_KEYS, u);
  t.tr = -86 + (t.tr + 86) * Math.min(1.25, Math.max(.6, exag));
  const pel0 = [236, 338], L0 = Math.max(8, 34 * t.show), a0 = t.tr * Math.PI / 180;
  const neck = [pel0[0] + (L0 - 6) * Math.sin(a0), pel0[1] - (L0 - 6) * Math.cos(a0)], headAng = t.tr + t.hrot;
  // ... with the butt resting on the floor: the hip now runs from the floor up to the same neck point,
  // so the head and body move exactly as they did, and only the hip reaches down to the floor
  const pel = [242, 362], dx = neck[0] - pel[0], dy = neck[1] - pel[1];
  const L = Math.hypot(dx, dy) + 6, tr = Math.atan2(dx, -dy) * 180 / Math.PI;
  const p = Object.assign({}, Goat.POSE, t, { pel, tr, hrot: headAng - tr, tl: L, show: 1, hs: 1, tw: 62, belly: false, shorts: false,
    knL: [300, 286], knR: [312, 282], toeL: [340, 375], toeR: [354, 373], toeLift: 0, lookX: .5, sweat: .6 * Math.sin(Math.PI * u) });
  // fingertips behind the ears, elbows flared out: from the side the near elbow points at us
  Object.assign(p, { cupHead: { elbow: [-26, 78], wrist: [-74, 4] }, hr: Goat.headPoint(p, -30, 76), gr: 'none', behind: true });
  return Goat.drawTorso(p, Object.assign({}, o, { view: 'side', mat: null }));
}

function sample(move, beat) {
  // fill each key with values carried forward so every key is a full pose
  const filled = []; let acc = Object.assign({}, STAND, FACES.Happy);
  for (const [b, k, e] of move.keys) { acc = Object.assign({}, acc, k); filled.push([b, acc, e]); }
  const t = ((beat % move.len) + move.len) % move.len;
  let i = 0; while (i < filled.length - 2 && filled[i + 1][0] <= t) i++;
  const [b0, p0] = filled[i], [b1, p1, e] = filled[i + 1];
  const u = EASE[e || 'io'](Math.min(1, Math.max(0, (t - b0) / (b1 - b0 || 1))));
  const out = {};
  for (const k in p1) out[k] = lerp(p0[k], p1[k], u);
  return out;
}
function exaggerate(p, x) {
  const q = Object.assign({}, p);
  const sc = (k, base) => { q[k] = base + (p[k] - base) * x; };
  sc('y', STAND.y); q.sx = 1 + (p.sx - 1) * x; q.sy = 1 + (p.sy - 1) * x;
  return q;
}
