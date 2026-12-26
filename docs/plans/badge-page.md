# Badge page: build plan

A handoff, like `docs/plans/badges.md`. The design is done; this is how to build it here.
Read `AGENTS.md` and the rules it lists first (`01-agent-discipline`, `05-testing`, `06-mobile`, `10-typescript`).

**Scope:** only the sheet that opens when you tap a badge (`/badges/[id]`). The collection, the You strip, the share page and the announcement do not change. No API or contract changes: everything it shows is already in `badges.book()` and `badges.detail()`.

## Sources of truth

| What                        | Where                                 |
| --------------------------- | ------------------------------------- |
| Earned, with a next level   | `docs/design/badges/page/earned.png`  |
| Not earned yet              | `docs/design/badges/page/not-yet.png` |
| Earned, no levels (contest) | `docs/design/badges/page/one-off.png` |
| Day mode                    | `docs/design/badges/page/day.png`     |

The pictures are 390 x 844 at 1x, so measurements can be read off them. The names and numbers in them are samples. Build with the app's own `Badge` component and theme; the pictures are not assets. Where a picture and this page disagree, this page wins. Ask before inventing anything neither shows.

## What is on the page

Top to bottom, centred. Nothing else.

1. **Close**, top right: 44 round, `surfaceRaised` fill, a down chevron. Keep `badge-sheet-close`.
2. **The badge**, alone on the page, with its neighbours peeking in at both sides.
3. **Name**: 34/38, semibold, tracking -1.1.
4. **Story**: `badge.story`, 16/22, muted, 8 below the name.
5. **Rarity pill**: earned badges only. 14 below the story, 30 tall, 14 side padding, fully round, `surfaceRaised` fill, `text` colour, 14 semibold.
6. **Progress**: only when a next level is open. 22 below the pill (32 below the story if there is no pill). A 200 x 6 bar, `border` track, green fill, then 10 below it the label, 15/20 semibold, on one line.
7. **Buttons**: pinned to the foot, 22 side margins, 54 tall, fully round (27), 10 apart, 34 above the bottom edge or the safe area if that is larger.

**Removed from today's page:** the deck card, the eyebrow, the big numeral, the rule line, the bronze/silver/gold row, the proof row and "1 of 21".

## States

| State                                          | Pill | Progress                     | Buttons                        |
| ---------------------------------------------- | ---- | ---------------------------- | ------------------------------ |
| Earned, next level open                        | yes  | "18 more for gold"           | Pin to my name, Show the group |
| Earned, gold or no levels                      | yes  | none                         | Pin to my name, Show the group |
| Not earned, has levels                         | no   | "20 more seconds for bronze" | Start a set                    |
| Not earned, no levels                          | no   | none                         | Start a set                    |
| Limited badge, month over, not earned (`gone`) | no   | none                         | none                           |

- **Pin** is the primary button and toggles, using today's `onPin`. Pinned: a check glyph and "On your name". Give it an accessibility label that says pressing again unpins.
- **Show the group** is the quiet button: `surfaceRaised` fill, `text` label, share glyph. It opens `/badges/share` with today's params. It now shows for every earned badge, not only when there is no next level.
- **Start a set** is the primary button, using `startSetHref`.
- Hidden badges not found yet stay out of the swipe, as today.
- Keep the loading and load-failed states. They replace only the text and buttons; the badge can already draw from the book query.

## Copy

New strings go in `constants/book-copy.ts`.

**Rarity**, from `detail.rarity`:

- Use `formatRarityPercent`. When the rounded figure is 5% or less: `Only 3% have it`. Above that: `14% have it`.
- `rarity` is null until 1,000 members are active (`BADGE_RARITY_MIN_ACTIVE_MEMBERS`; leave it as it is). Then show **no pill**; never a placeholder.
- Show it only when `earnedAt` is set. The API can return a figure for a badge you have not earned; do not show it.

**Progress**, from `detail.remaining` and the next level's name:

- counts: `18 more for gold`
- days: `19 more days for silver` (`1 more day for silver`)
- seconds: `20 more seconds for bronze` (`1 more second for bronze`)
- metres: `2.6 km more for silver`
- fill = `best / next threshold`, clamped to 0..1.

No em dashes.

## Colour

Theme colours only, except where noted.

- **Night:** sheet in `background`; bar fill in `primary`.
- **Day:** the sheet is `#E9EDF2`, not white, because the silver rim disappears on white. Close, pill and quiet button are `#FFFFFF`, the bar's track is `#D3D9E1`, muted text is `#566070`, and the bar's fill is the lighter brand green `#0FA36B` (not `#0C7E52`). Put these in the theme or `components/badges/constants.ts`, not inline.
- `DeckButton` has 16 corners and its tonal fill is meant for a deck card. Do not change it for every screen: add an opt-in for the round shape and this fill, or a small button local to `components/badges`.

## The swipe

The badges move; the page does not. Today a whole page scrolls sideways. Replace that with one page whose badge row you drag, while the text and buttons update to the badge in the middle.

For a badge at distance `d` from the middle (0 is centred, 1 is the next one), with `a = min(|d|, 1)`:

| Property   | Value                    |
| ---------- | ------------------------ |
| translateX | `d * 172`                |
| translateY | `a * 14`                 |
| rotate     | `clamp(d, -1, 1) * 8deg` |
| scale      | `1 - a * 0.62`           |
| opacity    | `1 - a * 0.45`           |

- The centred badge is drawn at `size` 272 (the badge itself, about 220 across the hexagon).
- 150 of finger travel moves one badge. Let go past a quarter of a step, or with a flick, and it goes to the next one; otherwise it springs back. It stops at both ends.
- Settle with a small overshoot, about 470 ms (one beat). Use `popSpring` from `packages/brand`.
- Tapping a neighbour brings it to the middle.
- `playTapHaptic()` once, when a new badge settles.
- Follow the finger on the UI thread (Reanimated and Gesture Handler, both installed). Do not set React state on every move.
- Draw only the badges within 2 of the middle. The art is SVG and the collection is long.
- The sideways drag must not fight the sheet's pull-down to close: only take over after clear sideways movement.
- **Reduce Motion:** no travel, tilt or spring. The badge changes in place.
- **Screen readers:** the row is one adjustable element ("Push-up power, silver, 2 of 21") with increment and decrement.
- `Badge`'s shine runs only on the centred, earned badge.

Neighbours draw from the book query. Fetch `badges.detail` for the centred badge and prefetch one either side, so the text does not flash a loader on each swipe. Hold the text area at a fixed height so the buttons never jump.

## Files

- `BadgeDetailScreen.tsx`: rebuild. Keep the testIDs that still apply.
- `detail-content.ts` and its test: replace the numeral, eyebrow, ladder, rule and proof fields with the pill and progress text.
- `BadgeDetailCard.tsx`, `BadgeDetailRows.tsx`: delete once nothing imports them, with any copy or constants left unused.
- The snap and position maths goes in a small pure module with its own test.
- `app/_layout.tsx`: the route stays a form sheet with the native grabber. Do not draw a second one.

## Done when

- [ ] All five states match the pictures and the table, night and day.
- [ ] Small phone (iPhone SE size): nothing overlaps or is cut off. If height is short, shrink the badge first, never the text.
- [ ] Large text sizes: the progress label may wrap; the buttons stay reachable.
- [ ] Swiping through the whole collection stays smooth on a mid-range Android.
- [ ] Unit tests: rarity wording (null, 1%, 5%, 6%, not earned), progress wording for all four units with singulars, the five states, snapping at both ends.
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
- [ ] The PR has screenshots of every state, night and day, beside the pictures here, plus a short recording of the swipe.

Open one PR into `dev` from a branch named `badge-page`. Do not merge it: Steven reviews it against the design first.
