# Motion and celebration

From `docs/design-direction.md` and the constants in `apps/mobile/src/components/celebration/constants.ts`, `lib/feedback-tempo.ts`, `components/auth/constants/splash-intro.ts`, `components/deck/constants.ts` and `components/home/useDeckSwipe.ts`. The timings and curves are also tokens (`duration`, `easing`), so other surfaces can read them.

## One tempo

Every beat is a fraction of **128 BPM**: one beat = 60000 / 128 = **468.75ms**, half a beat = **234.4ms**. Launch and later feedback share the pulse. New motion either sits on this grid or deliberately replaces it.

## Two registers, one grid

| | In the app | Brand and social |
|---|---|---|
| Where | Every screen, launch, celebration | Logo builds, outros, launch films, ads |
| Feel | Lively but quick: a small overshoot and settle, staggered entrances, views growing from their source. Shows the work arriving. | Bouncy, playful, athletic: squash and stretch, overshoot, a ball that hops and lands. |
| Tempo | 128 BPM, fractions of a beat | 128 BPM, whole and half beats; hits and sound land on the beat |
| Loops | Only the goat's idle and moves, and the shine on the sticker in focus. Never chrome. | Allowed |
| Colour | The active mode | Navy and mint first; activity colours as accents |

Both registers use the same mark, the same colours and the same pulse, so a film can hand off to the app's splash without a jump. Since 22 Dec 2026 the app's register is lively, not calm (Creative direction, and Decisions #8). Full squash and stretch stays with the goat and the Strike; interface elements only overshoot a little.

## Playful rules for the app

- **From the source.** A view grows out of what was tapped and shrinks back into it: tile to sheet, badge to sticker, card to detail. The shared element (the goat, the sticker, the numeral) travels; the rest fades in around it. No source on screen: rise like a sheet.
- **Overshoot, then settle.** Things arriving use the `pop spring` below: about 6% past, back, done within a beat.
- **Stagger.** Several things arriving (pillars, sticker grid, list rows) come one after another, a quarter beat (117ms) apart, at most six staggered; the rest arrive with the sixth.
- **Weight.** Draggable things (deck cards, stickers) carry the finger's velocity and land on the `deal spring`. Released stickers drift a few points and settle, as if weightless.
- **Idle life.** The goat breathes and blinks when nothing else moves; the sticker in focus gets a shine sweep every few seconds. At most one idle thing per view, and none on a camera-set screen.
- **One star at a time.** Only one thing performs at once. When the goat moves, the steps beside him may highlight; nothing else animates.

## Curves

| Token | Curve | Use |
|---|---|---|
| `ease-out` | out cubic, `cubic-bezier(0.33, 1, 0.68, 1)` | The default: anything arriving |
| `ease-in` | in quad, `cubic-bezier(0.11, 0, 0.5, 0)` | Something leaving, a crouch before a burst |
| `ease-in-out` | in-out cubic, `cubic-bezier(0.65, 0, 0.35, 1)` | A move between two resting places |
| deal spring | 350ms, damping ratio 0.95 | A card dealt off or springing back under the thumb, carrying the finger's velocity |
| pop spring | about 420ms, damping ratio 0.6 | Something arriving with personality: a sheet's goat, a sticker coming forward, a pillar rising. Overshoots about 6%. |

## Timings

Each moment keeps its own timing: a pop is not a fill, and a fill is not a count-up. The grid is shared, the values are not uniform.

| Name | ms | Use |
|---|---|---|
| `POP_MS` | 280 | A face bumps, a tick pops |
| `BUMP_MS` | 180 | Small bump |
| `ROLL_MS` | 320 | A streak number rolls |
| `BUILD_UP_FILL_MS` | 420 | A progress bar fills |
| `BUILD_UP_SWELL_MS` | 220 | The bar swells at full |
| `COUNT_UP_MS` | 900 | A total counts up, accelerating, landing on Done |
| `DECK_FLIP_MS` | 420 | A card flips to its done face |
| `DECK_DONE_FACE_MS` | 1400 | How long the done face stays when there is nothing to share |
| `CONFETTI_MS` | 950 | The small bursts fall, then are gone. The win burst takes about 4s (see Confetti is earned) |
| `HALF_BEAT_MS` | 234 | Gap between the two hits of a Milestone |
| `SHEET_ENTRY_MS` | 260 | A sheet rises |
| `DEAL_SPRING` | 350 | A card deals or springs back |

Short, on the grid. Loops only for the goat and the sticker in focus (see Playful rules).

## Launch: the Strike

The native splash is a still of the whole-b tile. The animated splash continues from that same icon at dead centre (104px, radius 23), so the handoff does not jump.

1. The tile crouches (scale 0.96).
2. The bolt sweeps through the bowl of the b (at beat 0.05), the hit lands at beat 0.28, before the native fade is gone.
3. The tile wobbles and settles (0.9 beats; stretch x 0.08, squash y 0.04).
4. The wordmark rises 14px (from beat 0.9, over 0.5 beats). Intro ends at beat 1.55.
5. When launch is ready, the tile crouches (0.9) and bursts open (scale 16) into a window onto Today, snapped to a half-beat.

It **fails open**: 4s after the native splash hides, the overlay leaves whatever happens. **Reduce Motion:** the finished icon fades (220ms). No strike, no burst.

Today paints once, in its final order. A card that lands late settles in with a short lift (skipped with Reduce Motion); the first paint stays still.

## Deck motion

- The top card tilts as it is dragged off.
- Until the member deals a card, the top card now and then slides aside and leans about 5° to show the one behind: first after 1.8s, then every 8s, at most three times per visit, never with Reduce Motion.

## Pick the channel the body can feel

- **In the hand** (Today, a walk in a pocket, sending a cheer): haptics.
- **In the ear** (camera sets, phone propped away): sound. Respects the silent switch, mixes with music, one Settings switch.
- **On the screen**: motion that shows the work arriving. A total counts up, a streak rolls, a bar fills and swells, a card deals in, a face bumps. Pair motion with a cue at the finish, not mid-rep.

## Magnitude grows with the work

As a bar fills, the hit gets stronger: Tick under half, Light to 80%, Medium near the end, Heavy at full, then Done. A count-up accelerates and Done lands on the final figure. A Milestone is two hits half a beat apart.

| Cue | Feel | Use |
|---|---|---|
| Tick | Selection | Tab change, light progress steps |
| Tap | Light impact | Cheer sent, share sent, friend joins |
| Done | Success | Goal hit, set lands, glass goal |
| Milestone | Medium, then Success a half-beat later | Clear the day, streak 7/30/100, contest win |

**Sounds:** click (each camera rep), count (3-2-1 and the last five seconds of a hold), go (counting starts), chime (target, score to beat or personal best crossed), win (contest won), day (day cleared). Each crossing fires **once** per set or day.

## Confetti is earned

- **Full burst** (18 pieces): Milestones, and camera chime moments.
- **Six-piece burst:** a cheer sent or received, from that person's face.
- **The win burst: winning a challenge, and nothing else.** This one is meant to look like real confetti (decided 31 Dec 2026).
  - About 75 pieces fire up from behind your block as it lands. One beat later, as your face lands, 20 more fire in from each side. A badge the challenge earned you (Champion, All in) lands with its own smaller burst of 36.
  - Pieces are strips, squares, dots and streamers in mixed sizes. They launch fast, slow in the air, tumble, sway and fall off the bottom. Most fall behind the blocks and faces, about one in five in front. They never freeze or fade out in mid-air.
  - It clears in about four seconds. It never blocks a tap, and moving to the next step ends it.
  - Colours, picked at random per piece: mint `#3DDC97`, gold `#F5BC42`, pink `#E47DB3`, blue `#4E8FE0`, coral `#E0765C`, violet `#998CEA`, teal `#4EC3D0`, white `#F4F7FB`. They are the same whatever the activity. Keep them as the burst's own list, so they stay if an activity colour is retired.
  - Code: `WinBurst` and `win-burst.ts` in `components/celebration`; drawn by `ResultStage`.
- Every burst comes from the **source** of the moment, never a corner; the win burst's two side shots are the one exception. The full and six-piece bursts stay under one second, in `accent` plus the activity tone (`tone-streak` on a streak milestone), with no other colours. Built with Reanimated, no confetti library.

## Reduce Motion is still the product

No motion and no confetti. Numbers still change; haptics and sound still play. The finish still lands; only the movement is gone. Views still open from their source, as a short fade instead of a grow; the goat holds his still; stickers sit still with no shine.

## Where it lives in code

Haptics through `apps/mobile/src/lib/haptics.ts`, sound through `src/lib/sound`, motion primitives in `src/components/celebration`. A screen never calls `expo-haptics` or `expo-audio` directly and never grows a one-off confetti.
