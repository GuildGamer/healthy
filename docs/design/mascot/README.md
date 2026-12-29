# The Beatset goat

Everything needed to draw, animate, extend and ship Beatset's mascot: who he is, how he is built, the rules we agreed while making him, and the tools that turn him into app assets.

Read this before adding an activity, a new pose, or using the goat anywhere new (splash screen, empty states, celebrations, an icon).

> Seven of the activity clips are now the plain 3D figure, not the goat: see
> [`../figure/README.md`](../figure/README.md). Running `tools/bake.py` for those
> moves would put the goat back over them.

## What is here

| Path                            | What it is                                                                                                                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rig/goat.js`                   | The character rig. Draws the goat as SVG from a pose (front, side, and the hidden-hip body used for sit-ups). Holds the traced hand library.                                                                   |
| `rig/moves.js`                  | Every workout loop as keyframes, the expressions (`FACES`), and the sit-up renderer.                                                                                                                           |
| `rig/preview.html`              | The mascot preview: every move playing, sliders (speed, exaggeration, eye size, line weight, hand size), turnaround, hand close-ups, expression sheet, silhouette and small-size checks. Open it in a browser. |
| `rig/bake.html`                 | The page the bake tool renders from, with the framing shared by every app clip.                                                                                                                                |
| `tools/bake.py`                 | Bakes the loops into the animated WebP files in `apps/mobile/assets/mascot/`.                                                                                                                                  |
| `previews/activity-picker.html` | The approved picker and workout-sheet mock, with its layout controls.                                                                                                                                          |
| `hands/`                        | The hand library: the traced vectors, the reference sheets they came from, the tracer, and the hands study page.                                                                                               |
| `sheets/`                       | Rendered reference images: expressions, turnaround, hands, silhouette, small sizes, and a strip of key frames for every move.                                                                                  |

The app side lives in `apps/mobile/src/components/mascot/` (`GoatLoop`, `ActivityGrid`, `WorkoutGuide`, the activity list and the how-to copy) and `apps/mobile/assets/mascot/`.

## Who he is

- **A goat.** Greatest of all time, and a goat. Mint green, with a violet sweatband.
- **Personality: hype coach and cool pro.** Confident, warm, a bit cheeky. He cheers you on and he makes it look easy. Never mean, never scary.
- **Style: rubber-hose sticker.** Bold vector shapes, one heavy ink outline, bendy hose limbs, white cartoon gloves, chunky trainers, and a cream sticker border around the whole figure. It is a 1930s cartoon idea drawn with modern flat shapes. References were vintage rubber-hose stickers and "green bean" character stickers, plus the eye, mouth and expression sheets those styles use.
- **He is a head-body.** His head is his whole body, with arms and legs coming straight out of it. This is the look; keep it. Moves that need a waist use the hidden hip (below) instead of adding a torso.

![Turnaround](sheets/turnaround.webp)

## Colours

| Role                                          | Hex                                                                                                |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Ink (every outline)                           | `#0B1220`                                                                                          |
| Body (mint)                                   | `#3DDC97`                                                                                          |
| Far limbs and shade                           | `#2BBF80`                                                                                          |
| Cream (muzzle, gloves, shoes, sticker border) | `#F6EFE0`                                                                                          |
| Cream shade (far shoe, far glove)             | `#E6DCC6`                                                                                          |
| Horn                                          | `#EFE4CC` (far horn `#E2D5B8`), ridges `#C9B48E`                                                   |
| Inner ear and blush                           | `#F08DB8`                                                                                          |
| Tongue                                        | `#E9679B`                                                                                          |
| Sweatband                                     | violet `#998CEA` (alternatives in `BANDS`: pink `#E47DB3`, amber `#E8A04E`, teal `#4EC3D0`, cream) |

Mint and ink match the app's `accent` and `background`, so he sits in the brand without extra colours.

## Construction

The canvas is 400 × 400 with the ground at y = 372. The body centre defaults to (196, 204).

- **Body/head:** a soft egg, slightly wider at the cheeks (`BODY`). A halftone dot pattern shades the back-left. The sweatband is clipped to the body.
- **Muzzle:** a cream ellipse clipped inside the body, low and to the right (he faces three-quarter, toward the viewer's right). The nose, mouth and beard sit on it.
- **Eyes:** two tall "pie-cut" eyes (a wedge cut out of each pupil), joined, resting on top of the muzzle. The near eye is a touch bigger. Floating brows above. In profile, one eye.
- **Horns:** two, curving back, with ridge lines. **Ears:** droop outward and swing on springs. **Beard:** a cream tuft under the muzzle that also swings.
- **Limbs:** rubber hoses, a mint fill inside an ink stroke, quadratic curves. Arms and legs can also have a real elbow or knee (`elbowArm`) when a pose needs a clear joint: a flex, push-ups, lunges, sit-up knees.
- **Sticker border:** an SVG filter (`goat-sticker` in `DEFS`): blur the alpha by 5, threshold it with slope 40 and intercept −3.6, fill it cream, and put the figure on top. This gives a clean, even border with no choppy edges.
- **Line weight:** 4.2 by default (4.6 in app clips). The sticker border makes the outer silhouette read heavier.
- **Side view (`view: 'side'`):** its own head (`SIDE`, `sideHead`), one eye, the ear swept back, and the far limbs in the shade colour.

### The hidden hip (for bending)

The goat has no torso, so a sit-up would just be his head rocking. We tried a full torso (rejected: it loses the look) and a rubber waist made by bending the drawing (rejected: it crumpled the face). The agreed answer is the **hidden hip** (`Goat.drawTorso` with `show`):

- A small mint hip sits behind and under the head. At `show: 0` it is completely hidden and he is the normal head-body goat, front and side.
- A move slides it out only while he bends (`show` up to 1, or a little more to reach the floor), and tucks it away again.
- Only use it for moves that genuinely bend at the waist. Standing, jumping and front views never show it.

## Expressions

Set by `FACES` in `rig/moves.js`. Each is a few face parameters: `mouth` (smile, smirk, grin, shout, grit, tongue, o, frown), `open`, `lid`, `squint`, `brow`, `browTilt`, `lookX`, `lookY`, `wink`, `blink`, `sweat`.

![Expressions](sheets/expressions.webp)

Cool, Happy, Hype, Shout, Effort, Wink, Shook, Tired, Proud. Moves change the face through the rep: a smile at rest, a grit with a squint and tensed brows at the hardest point, a grin on the way back, and sweat on the long ones.

## Hands: the rules we learned the hard way

The hands are **traced** from licensed reference glove sheets (`hands/references/`), not drawn freehand. Hand-written coordinates for small, detailed shapes did not work. Tracing did. Licence: both reference sheets (an orange glove sheet, and an Adobe Stock white glove sheet) are confirmed licensed for Beatset's app and branding.

Every hand has a cuff the arm goes into. The arm never pokes into the side or back of a hand without one.

| Hand                            | Where                                       | Rule                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Thumbs-up** (`thumb`)         | Default pose, celebrations                  | The **palm side** faces you: fingers curled toward the viewer, thumb up. The forearm runs into a cuff on the side. Traced from the "fingers front" thumbs-up. The fist stays upright and leans at most 25°.                                                                                                                                                                |
| **Closed fist** (`punch`)       | Squat bottom, flex                          | The thumbs-up hand with the thumb tucked: round, fingers curling toward you, arm into the cuff. Do **not** use the old "curled fist" drawing: at small sizes its knuckles look like claws.                                                                                                                                                                                 |
| **Hanging** (`relaxed`)         | Idle, walking, standing side view           | Gravity wins: it hangs almost straight down, fingers loose, thumb toward the body. It matches the hand drawn on its own.                                                                                                                                                                                                                                                   |
| **Open palm** (`open`)          | Jumping jacks, burpee jump                  | The wrist cocks back so the fingers lean toward upright.                                                                                                                                                                                                                                                                                                                   |
| **Flat on the floor** (`floor`) | Push-ups, plank, mountain climbers, burpees | Seen from the side, you see the **back of the hand**: fingers forward, little-finger edge toward you, and **no thumb** (it is on the far side). The back arches up from the wrist over the knuckles, and the glove's mouth rises in one line with it. The forearm stands straight up into a cuff on top. Flat on the ground, it spreads slightly when it takes the weight. |
| **Behind the head** (`cupHead`) | Sit-ups                                     | Proper form: fingertips behind the ears, elbows flared out. From the side, the near elbow points at you, so the arm is a short bend beside the ear and the hand sits on the back of the skull, showing the back of the glove. It never crosses the face.                                                                                                                   |
| **Hand on hip**                 | Nowhere                                     | Rejected. He has no waist for it to rest on, so it floats or covers his mouth.                                                                                                                                                                                                                                                                                             |

![Hands](sheets/hands-close-up.webp)

## Feet and shoes: the rules

- Shoes are **chunky high-top trainers** with a mint sole.
- **The leg goes into the shoe's opening**, always, from whatever angle it arrives. The shoe is the end of the leg, not a sticker placed under it.
- **The shoe top flexes with the leg.** The ankle and laces lean the way, and as far as, the leg coming in (`footFit` computes the lean, and `shoe(…, k)` shears the upper). The sole never moves.
- **Planted shoes stay flat on the floor.** They do not tip, or the toe lifts off the ground.
- **Shoes in the air tilt with their leg** (jumping jacks, the march, a stepping foot, a burpee jump).
- In floor moves (push-ups, plank, burpees), he is **up on his toes** with the heel raised, and the foot pivots on the toes as the body tilts (`toeL`, `toeR`, `toeLift`).
- No coloured "opening" on top of the shoe.

## Shadows

Shadows go only where something is under him, and they are drawn from the pose, never one stock oval. Light comes from the upper left, so they fall a little to the right.

- **On a floor** (every workout loop, a stage): a small dark patch under each shoe or hand that touches the floor, plus a soft wide shadow for his mass. A foot or hand that lifts loses its patch within about 14 units; when he jumps the body shadow shrinks and fades with height. Grounded, the body shadow spans his whole stance.
- **On something small** (a share card's numeral): contact patches only, `o.shadow = 'contact'`, and only where his feet are really over it; place him so both shoes land on it.
- **Nothing below him** (jumping in front of other things, heads, cut-offs, sticker art that breaks out past the badge): none, `o.shadow = false`.
- If he moves but his floor does not (a sway in place), put the shadow on the floor in the layout, not in his image, so it does not rock with him.

`goat.js` draws these in `shadows()`. `tools/shade.py in.png out.png floor|contact|none` gives an already-baked still the same treatment (it strips the old flat oval first).

## Animation principles

- **Timing: 128 bpm.** One beat is 468.75 ms. Loops are 2 or 4 beats long. The app plays them at speed 0.8.
- **Squash and stretch, with volume kept.** He squashes on landings and at the bottom of a rep, and stretches on the way up.
- **Anticipation.** A small dip before a jump or a rep.
- **Overlap and follow-through.** Nothing moves alone on one axis. The head leads and the body follows. Ears and beard run on springs and lag behind. Shoes and hands settle a beat later.
- **Fluid, not mechanical.** If a move looks like one part sliding on a hinge, add overlap, a dip, an overshoot and a hold. The burpee and the sit-up are the reference for feel.
- **Real anatomy for jumps.** The legs straighten fully before the feet leave the floor and stay long in the air, so he is taller in the air than standing. They land toes first and then bend.
- **Planted means planted.** Hands and toes on the floor stay put while the body moves between them, but they react (the hands spread under load, and the feet pivot on the toes).
- **Exaggeration is a slider.** Poses are authored at 1. Grounded moves (`ground: true`) keep their height when exaggerated.
- **Stay in frame.** Leave headroom for horns and raised hands. If a move needs more space, frame it wider (`zoom` on the move) rather than squashing the action.

## The moves

| Move              | View  | Beats | Notes                                                                                                                                                 |
| ----------------- | ----- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Idle              | front | 4     | Breathing bob and a blink. Hands ride with the body (`carry`).                                                                                        |
| Squat             | front | 2     | Arms hang at the top and swing out with closed fists for balance at the bottom. Feet planted, shoe tops flex.                                         |
| Jumping jacks     | front | 2     | Real jumps: crouch, take off, feet well off the floor with a shrinking shadow, land wide with arms overhead, jump back in.                            |
| Push-ups          | side  | 2     | Flat hands, toes planted. Elbows bend **back** toward the feet at the bottom.                                                                         |
| Plank             | side  | 4     | Held, with small shakes and building sweat.                                                                                                           |
| Sit-ups           | side  | 2     | Hidden hip. Butt and feet on the floor, knees up, hands behind the head. He curls up to about 60° and lowers. Custom renderer: `renderSitUp`. No mat. |
| Mountain climbers | side  | 2     | From the plank, one knee drives to the chest at a time, and the driving toe leaves the floor.                                                         |
| Burpees           | side  | 4     | Stand, crouch, hands down, kick back, hop in, jump with arms overhead, land. Framed wider (`zoom: .84`) for the jump.                                 |
| Lunges            | side  | 4     | A long step forward, both knees bend, the back knee drops, push back, switch legs.                                                                    |
| Walking           | side  | 2     | Contact, down, passing, up, then the other leg. Arms swing opposite.                                                                                  |
| Any activity      | front | 2     | Hype march in place: knees up, fists pumping. Used for "Any daily challenge" and anything without its own loop.                                       |
| Flex              | front | 2     | Real elbow, and the bicep pops up on the upper arm at the peak.                                                                                       |

Key frames of each are in `sheets/move-*.webp`.

## Adding an activity

1. **Look it up first.** Check real form (search for it, and look at how fitness apps illustrate it). Most of our mistakes came from guessing.
2. **Write the move** in `rig/moves.js`: keys of `[beat, pose, ease]`. Use `view: 'side'` for floor or forward moves and `ground: true` if he stays on the floor. Use `toeL`/`toeR` for planted toes, `knL`/`knR` and `elL`/`elR` for clear joints, and the hand kinds above. For a waist bend, write a renderer like `renderSitUp` with the hidden hip.
3. **Check it** in `rig/preview.html` frame by frame, at full size and at tile size. Check the hands and feet against the rules above, and check the jump height, headroom and silhouette.
4. **Add it to the app:** add the key to `MOVES` and `HERO` in `tools/bake.py`, run the bake, add the key to `GOAT_ACTIVITIES`, `GOAT_CLIPS` and `WORKOUT_GUIDE` (one or two sentences each for how to do it and why it helps), and the test in `goat-activity.test.ts` covers the rest.

## Baking for the app

`tools/bake.py` renders frames from `rig/bake.html` with a headless browser and encodes them with libwebp.

| Asset                  | Size       | fps                    | Quality | Typical size |
| ---------------------- | ---------- | ---------------------- | ------- | ------------ |
| Tile loop              | 330 × 288  | 12 (cartoon "on twos") | 70      | 110–270 KB   |
| Sheet loop             | 900 × 786  | 15                     | 72      | 400–900 KB   |
| Stills (Reduce Motion) | both sizes | n/a                    | 70      | small        |

Every image is baked at **3× the size it is drawn** (the sheet goat is 300 pt, a tile about 110 pt), so outlines, halftone and the sweatband stitching stay sharp on a phone. All ten activities with both sizes and stills come to about 7.8 MB. The test fails if a sheet loop passes 1 MB or a tile loop 400 KB. Every clip shares the same 390:340 frame, so tiles line up. Side views are framed wider, and `ZOOM` adds headroom per activity.

In the app, `GoatLoop` plays a clip with `expo-image`, shows the still when Reduce Motion is on or when paused, and is hidden from screen readers (the activity name is read instead).

## Using him elsewhere

- **Splash screen and empty states:** use `Goat.draw` with an expression from `FACES` and a pose, export a still or a short loop with the bake approach. Idle, Proud and Hype suit a splash. Keep the sticker border and dark background.
- **Celebrations:** Flex, Hype or Shout, and the thumbs-up default pose.
- **New loops for screens:** same rules, same 128 bpm grid, so they can sync with the app's motion (`BEAT_MS` in `@product/brand`).
- **An app icon (future):** use the head only, front view, Cool or Happy face, on mint or ink. Drop the halftone and use a heavier line weight at small sizes. Check against `sheets/small-sizes.webp` and `sheets/silhouette.webp`: he must read at 40 px as a goat with horns.
- **Keep him consistent:** one character, one rig. Do not redraw him freehand in another tool. Pose him with the rig, or extend the rig.

## Decisions log

- Animal chosen over abstract shapes; goat chosen from goat, kangaroo, bull and honey badger; mint body.
- Rubber-hose sticker style, based on the references above.
- Hands traced from licensed glove sheets; thumbs-up shows the palm side; floor hands show the back of the hand with no thumb, arched, with the cuff rising with the hand.
- No hand on hip; no fists by the ears in the squat; the old curled fist was retired.
- Shoes: legs go into the opening, shoe tops flex, planted shoes stay flat, no coloured opening.
- Head-body kept; the hidden hip only for bending moves; no mat under sit-ups.
- Picker: three columns, all goats moving, no hints; an i button opens the workout sheet; tapping the tile selects.
- App playback: baked animated WebP with expo-image, not live drawing or Lottie.

### The worried goat (Load failed card)

`apps/mobile/assets/mascot/heads/goat-worried-body.webp`, 600 × 669 (3× its 190 pt), no shadow. Drawn from the rig's standing pose in the front view with arms, hands hanging relaxed:

```js
Object.assign({}, STAND, {
  mouth: 'frown',
  brow: 3,
  browTilt: 3,
  lookX: -0.35,
  lookY: 0.35,
  lid: 0.15,
  lidTilt: -0.6,
  hl: [100, 310],
  hr: [292, 310],
  gl: 'relaxed',
  gr: 'relaxed',
  bl: 0.25,
  br: -0.25,
});
// options: { view: 'front', arms: true, shadow: false, sticker: true, halftone: true }
```
