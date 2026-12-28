# Badge page: build plan

A handoff, like `docs/plans/badges.md`. The design is done; this is how to build it here.
Read `AGENTS.md` and the rules it lists first (`01-agent-discipline`, `03-contract-first`, `05-testing`, `06-mobile`, `10-typescript`).

**Scope:** the sheet that opens when you tap a badge (`/badges/[id]`), plus one new field on `badges.detail`. The collection, the You strip, the share page and the announcement do not change.

**The idea:** the page should make you want the next level, not report how far away it is. So there is no progress bar. The badge's own rim turns to the next metal as you get closer, and stops just short.

## Sources of truth

| What                           | Where                                    |
| ------------------------------ | ---------------------------------------- |
| Earned, next level close       | `docs/design/badges/page/next-close.png` |
| Not earned yet, close          | `docs/design/badges/page/not-yet.png`    |
| Still far away (under halfway) | `docs/design/badges/page/far.png`        |
| Earned, nothing left to climb  | `docs/design/badges/page/done.png`       |
| Contest badge                  | `docs/design/badges/page/contest.png`    |
| Day mode                       | `docs/design/badges/page/day.png`        |

The pictures are 390 x 844 at 1x, so measurements can be read off them. Names and numbers in them are samples. Build with the app's own `Badge` and theme; the pictures are not assets. Where a picture and this page disagree, this page wins. Ask before inventing anything neither shows.

## What is on the page

Top to bottom, centred. Nothing else.

1. **Close**, top right: 44 round, `surfaceRaised` fill, `chevronDown`. Keep `badge-sheet-close`.
2. **The badge**, alone, with its neighbours peeking in at both sides.
3. **Badge name**, small: 15/20 semibold, muted. Only when the headline is a line of motivation. Keep its 20 of height when it is empty, so the headline never moves.
4. **Headline**: 30/34 semibold, tracking -0.9, 6 below. One line; shrink to fit, down to 80%, on narrow phones.
5. **Line under it**: 16/22, muted, 8 below.
6. **Rarity pill**: 16 below, 30 tall, 14 side padding, fully round, `surfaceRaised` fill, `text` colour, 14 semibold.
7. **Buttons**: at the foot, 22 side margins, 54 tall, fully round, 10 apart, 30 above the bottom edge or the safe area if that is larger.

**Removed from today's page:** the deck card, eyebrow, big numeral, rule line, bronze/silver/gold row, proof row and "1 of 21".

## States

`ratio` is `best / next threshold`, 0 to 1. "Close" is a ratio of 0.5 or more; "far" is under 0.5.

| State                                    | Headline                   | Pill                | Buttons                                                     |
| ---------------------------------------- | -------------------------- | ------------------- | ----------------------------------------------------------- |
| Ladder, earned, next level open          | close or far copy          | next level's rarity | **Go for gold** (or silver), then Pin and Show side by side |
| Ladder, not earned                       | close or far copy          | none                | **Start a set**                                             |
| Earned, nothing left to climb            | badge name, story under it | own rarity          | **Pin to my name**, then Show the group below it            |
| Not earned, no ladder                    | badge name, story under it | none                | **Start a set**                                             |
| Limited, month over, not earned (`gone`) | badge name, story under it | none                | none                                                        |

- Bold is the one primary button. The others are quiet: `surfaceRaised` fill, `text` label. Side by side they are equal width, 15 semibold, no glyph. "Show the group" on its own row has the share glyph.
- **Go for ...** and **Start a set** both use `startSetHref`.
- **Pin** toggles with today's `onPin`. Pinned, it reads "On your name", with an accessibility label saying that pressing again unpins.
- **Show the group** opens `/badges/share` with today's params, for every earned badge.
- Hidden badges not found yet stay out of the swipe, as today.
- Keep the loading and load-failed states. They replace only the text and buttons; the badge can already draw from the book query.

## Copy

New strings go in `constants/book-copy.ts`. No em dashes.

**Close**

| Unit    | Next level up                | First level, not earned      | Line under it                    |
| ------- | ---------------------------- | ---------------------------- | -------------------------------- |
| reps    | `18 more turns it gold.`     | `8 more and it’s yours.`     | `You’ve already done 82.`        |
| seconds | `45 seconds turn it silver.` | `20 seconds and it’s yours.` | `You’ve already held 1:40.`      |
| metres  | `2.6 km turns it silver.`    | `2.6 km and it’s yours.`     | `You’ve already walked 12.4 km.` |
| days    | `19 days turn it silver.`    | `12 days and it’s yours.`    | `You’re already 41 days in.`     |

Singulars: `1 more turns it gold.`, `1 second turns it gold.`, `1 day turns it gold.`

**Far:** aim at their own best, never at a big gap.

| Case            | Headline                               | Line under it                             |
| --------------- | -------------------------------------- | ----------------------------------------- |
| reps            | `Beat your 64.`                        | `One more is a new best.`                 |
| seconds, metres | `Beat your 0:45.`, `Beat your 3.2 km.` | `Any more is a new best.`                 |
| days            | `Day 12. Keep it going.`               | `Bronze is at 30 days.`                   |
| no best yet     | `Set your first mark.`                 | `Bronze is at 150.` (in the badge's unit) |

`best` for On a run is the current run, so it can be lower than a level already held. That is fine: it lands in far.

**Rarity pill**

- Next level: `Only 1% have gold`. Own: `Only 2% have it`. Drop "Only" when the rounded figure is above 5%: `6% have silver`.
- When 0% hold the next level: `Nobody has gold yet`.
- Use `formatRarityPercent`. When the rarity is null, show **no pill**; never a placeholder. It is null until 1,000 members are active (`BADGE_RARITY_MIN_ACTIVE_MEMBERS`; leave it as it is), so expect no pill in the beta.
- Never show a pill when `earnedAt` is null, even if the API returns a figure.

## API: rarity of the next level

`badges.detail` returns only the rarity of the level you hold. Add `nextRarity: badgeRaritySchema.nullable().optional()` to `badgesDetailOutputSchema`.

- `BadgesService.detail` already reads one `badgeStat` row. For a ladder below level 3, also read the row for `level + 1` and pass it through `rarityFromStat`. Otherwise null. No migration; the rows already exist.
- It is optional so an app talking to an older API still works. Treat missing as null.
- Contract first, then API, then `pnpm openapi:generate` and `pnpm openapi:check`.

## The rim

For a ladder with a next level, the rim is the metal you have now (grey when not earned) with the next metal on top, from the top corner clockwise, covering `ratio` of the way round.

It is drawn in the badge's own 100 x 106 box (`badge-svg.ts`), so the face, the art and the number stay above it. Frames: `docs/design/badges/page/catch-the-light.png`.

- The new metal is a slice of the whole rim, cut from the centre like a pie: the rim, the **deep bottom edge**, the lit top edge and the lip around the face all turn together. The cut is square to the rim at any angle, and it starts straight down from the top corner.
- Colours: the next metal's four `METAL` stops. The gradient is fixed to the badge, so the metal does not shift as it grows.
- Never draw it complete before the level is earned: cap the drawn share at 0.97.
- Order: ground shadow and current rim; new metal and the light on it; face and art; flash; number. The light always passes behind the number.

**Motion: catch the light.** When a badge settles in the middle:

| When                     | What                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 to 1100 ms             | The new metal runs from the top corner to its place, `bezier(.5, 0, .2, 1)`, with a bright leading edge about 26 degrees long                            |
| As it lands              | The whole badge takes a small knock (scale 1.03, 470 ms) and a thin four-point flash goes off at the tip, with a glow in the new metal's warmth (700 ms) |
| 260 ms after landing     | Two bands of light sweep across the new metal only (950 ms)                                                                                              |
| Every 3750 ms after that | The same sweep, ending in a smaller flash (0.6)                                                                                                          |

Between sweeps nothing is left on the rim: no resting star. Neighbours show no new metal. With Reduce Motion the metal is simply there, with no knock, sweep or flash.

The numbers live in `rim-light.ts` and the shapes in `badge-rim.ts`; both are pure and tested. Only paths, opacity and transforms animate, with Reanimated; never rebuild the SVG string every frame.

Badges without a ladder keep today's rim. That includes Year one and the limited ones: their progress has no unit in the contract, so it stays out of this change.

## Colour

Theme colours only, except where noted.

- **Night:** the sheet is `background`.
- **Day:** the sheet is `#E9EDF2`, not white, because the silver rim disappears on white. Close, pill and quiet buttons are `#FFFFFF`; muted text is `#566070`. Put these in the theme or `components/badges/constants.ts`, not inline.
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
- **One swipe moves one badge, always.** The row takes the drag after 5 and follows the finger (110 of travel is one badge), then holds at the next badge however far the finger goes, so it lands where it looks. Let go past 16, or with a flick, and it goes to the next one. It springs back only after a nudge shorter than that, or a clear flick back. Past either end the row gives a little, then springs back.
- You can drag anywhere above the buttons, not only on the badge.
- Settle in 380 ms with a hint of overshoot (`SHEET_SPRING`). `popSpring` bounced too much for a row this wide.
- The words and buttons change on release, not when the row stops. The rim waits 420 ms, so the metal runs once the badge has settled.
- Tapping a neighbour brings it to the middle. The tap is a gesture beside the swipe, never a `Pressable` on the badge: in a form sheet Gesture Handler cannot cancel React Native's touches, so a dragged badge also counted as pressed and pulled itself back.
- `playTapHaptic()` once, when you let go on a new badge.
- The row has one continuous position that is never reset when the middle badge changes. Resetting it shows the previous badge in the middle for a frame. The next metal fades out as its badge leaves the middle.
- Follow the finger on the UI thread (Reanimated and Gesture Handler, both installed). Do not set React state on every move.
- Draw only the badges within 2 of the middle. The art is SVG and the collection is long.
- The sideways drag must not fight the sheet's pull-down to close: only take over after clear sideways movement.
- **Reduce Motion:** no travel, tilt or spring. The badge changes in place.
- **Screen readers:** the row is one adjustable element ("Push-up power, silver, 18 more for gold, 2 of 21") with increment and decrement.
- `Badge`'s shine runs only on a centred, earned badge with nothing left to climb. The rim does the work on the others.

Neighbours draw from the book query. Fetch `badges.detail` for the centred badge and prefetch one either side, so the text does not flash a loader on each swipe. Hold the text area at a fixed height so the buttons never jump.

## Files

- `BadgeDetailScreen.tsx`: rebuild. Keep the testIDs that still apply.
- `detail-content.ts` and its test: replace the numeral, eyebrow, ladder, rule and proof fields with the headline, line, pill, ratio and buttons.
- `badge-svg.ts`: split into layers for the rim. `Badge` everywhere else must look exactly as it does now.
- `BadgeDetailCard.tsx`, `BadgeDetailRows.tsx`: delete once nothing imports them, with any copy or constants left unused.
- The snap and position maths goes in a small pure module with its own test.
- `app/_layout.tsx`: the route stays a form sheet with the native grabber. Do not draw a second one.

## Done when

- [ ] Every state in the table matches the pictures, night and day.
- [ ] Small phone (iPhone SE size): nothing overlaps or is cut off. If height is short, shrink the badge first, never the text.
- [ ] Large text sizes: the headline may wrap; the buttons stay reachable.
- [ ] Swiping through the whole collection stays smooth on a mid-range Android.
- [ ] Unit tests: close and far copy for all four units with singulars; exactly 0.5; no best yet; a run shorter than a level already held; rarity copy (null, missing, 0%, 1%, 5%, 6%, not earned); snapping at both ends.
- [ ] API test: `nextRarity` for not earned, bronze, silver, gold and a badge with no ladder.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm openapi:check` pass.
- [ ] The PR has screenshots of every state, night and day, beside the pictures here, plus a short recording of the swipe and the rim.

Open one PR into `dev` from a branch named `badge-page`. Do not merge it: Steven reviews it against the design first.
