# Stickers: build plan

A handoff for building stickers (Beatset's badges) end to end. The design is done; this is how to build it in this repo.
Read `AGENTS.md` and the rules it lists first (`03-contract-first`, `02-architecture`, `05-testing`, `06-mobile`, `09-prisma`, `10-typescript`, `12-social`).

## Sources of truth

| What | Where |
|---|---|
| The rules: catalogue, tiers, rarity, the book, the detail page, the announcement | `docs/design/stickers/stickers.md` (copy of the design system's Stickers section) |
| How the announcement moves (open in a browser; Slow motion ×4, Reduce Motion) | `docs/design/stickers/announcement-preview.html` |
| How the book and detail page look (night and day; the book scrolls) | `docs/design/stickers/book-and-detail-preview.html` |
| Brand rules: two modes, deck card, type scale, one primary, celebration vocabulary | `docs/design-direction.md` |
| The goat | `docs/design/mascot/README.md` |

Where the previews and this plan disagree with the code's conventions, the conventions win; where they disagree with each other, `stickers.md` wins. Ask before inventing anything the previews don't show.

## Already prepared (do not redraw)

| File | What |
|---|---|
| `apps/mobile/assets/mascot/handover/goat-handover.webp` | The goat's part of "Hand it over": hop in, show, throw, wink, drop out. 720×810 px (3×), 15 fps, 1608 ms, plays **once**, last frame empty. No sticker in it. |
| `apps/mobile/src/components/stickers/handover-track.ts` | `HANDOVER` (layout and beats) and `HANDOVER_TRACK` (the sticker's flight every 1/30 s: x, y, size, rot, lift, front). Generated; do not edit by hand. |
| `apps/mobile/src/components/stickers/sticker-shapes.ts` | `STICKER_SHAPES` (scallop, blob, shield, round paths in a 100 box), `STICKER_RIMS` (bronze, silver, gold), `STICKER_LOCKED_FILL`, `STICKER_ART_FRAME`. |
| `apps/mobile/assets/mascot/sticker-art/sticker-art-<pose>.webp` | The goat art for stickers, 720 px (3× its size on the detail card), transparent, framed on `STICKER_ART_FRAME`. Poses: `pushups squat plank burpee mc lunge walk jj flex thumb victory sleepy`. |
| `docs/design/stickers/tools/export.py` | Regenerates the clip, the track and the art from the previews. |

Missing art, to add later with the same frame: a sit-up pose (Core memory uses `pushups` until then).

## Order of work

Ship in this order; each phase is its own PR into `dev`, green CI, small enough to review.

### Phase 1 · Catalogue and data (contract + db)

1. **Catalogue in code**, `packages/contract/src/stickers.ts`: the 30 launch stickers as a typed constant, plus Zod schemas. Each entry: `id` (stable slug, e.g. `pushup_power`), `name`, `story`, `group` (`firsts | strength | runs | contests | hidden | limited`), `kind` (`once | ladder | repeatable | limited`), `levels` (ladder thresholds, e.g. `[25, 50, 100]`, with the unit and whether it is reps, seconds or metres), `metric` (reuse `MatchMetric` values where it is an activity), `shape` (`StickerShape`), `tone` (see colours below), `art` (pose key), `hidden: boolean`, and for limited ones `month: 'YYYY-MM'`. The table is in `stickers.md` · The catalogue; the art and shape per sticker are at the end of this file.
2. **Schema**, `packages/db/prisma/schema.prisma` (follow `09-prisma`):
   - `StickerAward`: `userId`, `stickerId` (string, the catalogue id), `level` (0 for non-ladder, 1 bronze, 2 silver, 3 gold), `count` (repeatables), `firstEarnedAt`, `lastEarnedAt`. `@@unique([userId, stickerId])`.
   - `StickerAwardEvent`: one row per award moment, for the announcement queue and history: `userId`, `stickerId`, `level`, `sourceKind` (`practice_set | challenge_set | match_attempt | match_settled | streak | deck_day`), `sourceId`, `proofClipId?`, `createdAt`, `seenAt?`. `@@unique([userId, stickerId, level, sourceId])` makes awarding idempotent.
   - `StickerStat`: `stickerId`, `level`, `holders`, `activeMembers`, `computedAt` (rarity snapshot).
   - `UserProfile.pinnedStickerId String?` (or on `User`, wherever the public name lives).
3. **Contract procedures** (oRPC), consumed through `@product/client` only:
   - `stickers.book()` → every non-hidden sticker plus the viewer's state (level, count, progress `{best, next}`, earnedAt), hidden ones only when earned (others as `{hidden: true}` slots), the "14 of 30" count, the rarest held.
   - `stickers.detail({ id })` → the sticker, the ladder with the date each level was earned, rarity (null under 1,000 active members), the viewer's best and what's left, the proof (set summary + `proofClipId`).
   - `stickers.pending()` → unseen `StickerAwardEvent`s, rarest first.
   - `stickers.markSeen({ eventIds })`, `stickers.pin({ stickerId | null })`.
   - Add the pinned sticker id to the participant shape the group board already returns.
   - Run `pnpm openapi:generate` / `openapi:check`.

**Done when:** migrations apply, contract tests pass, OpenAPI diff is additive only.

### Phase 2 · Awarding (api)

New module `apps/api/src/modules/user/stickers/` shaped like `streak` / `practice` (thin controller, service, pure rule functions, `types/`, `constants/`).

1. **Rules are pure functions** per sticker kind, unit-tested without Prisma: input is the fact that just happened plus what's needed from history, output is the awards to make. One file per group (`rules/strength.ts`, `rules/runs.ts`, …).
2. **Hook points** (call one `StickerAwardService.evaluate(userId, fact)` after the write commits, never inside a transaction that can roll back):
   - a camera set saved: `practice/practice.service.ts` and `challenges/challenges.service.ts` where `DeviceActivityLog` rows with `source = in_app_pose` (and `in_app_gps` walks for Long way round) are created → strength ladders, First rep, Early bird, After dark, Double up, limited monthly;
   - a contest set: `matches.service.ts` at `matchAttempt.create` → Got 'em, Last-minute (checked at settle), First score;
   - a contest settled: `matches.service.ts` `settleIfDue` → the 8 contest honors (reuse `match-honors.ts`; each honor the viewer holds adds 1 to `count`), In the game, Squad up, Giant slayer, Run it back;
   - a day recorded: `streak/streak.service.ts` `recordActiveDay` → On a run (7/30/100), Year one, Perfect week.
3. **Ladders** award every level crossed in one go (a first-ever 100 gives bronze, silver and gold) but create **one** event, at the highest level, so the announcement plays once.
4. **Strength counts only camera-counted sets** (`in_app_pose`); walks only GPS walks. Unbroken = one set's `count` (plank: `durationSeconds`).
5. **Rarity job**: a scheduled job (follow how other dispatchers in the api are scheduled) recomputes `StickerStat` daily: holders per sticker and level ÷ active members (played in the last 30 days). Under 1,000 active members the API returns no rarity.
6. **Backfill**: a one-off script awards from history with `seenAt` set, so nobody gets 12 announcements on update.

**Done when:** rule unit tests cover every sticker (earned, just missed, already held, repeat); an integration test shows the same set saved twice awards once; the job has a test.

### Phase 3 · The sticker (mobile)

`apps/mobile/src/components/stickers/Sticker.tsx` with `react-native-svg` (already installed):

- Layers, in a 100-unit `viewBox` with `overflow: visible`: the shape filled white with a white stroke 9 (round joins) for the die-cut edge; the shape filled in the tone (`STICKER_LOCKED_FILL` when not earned); the foil rim for ladders (`STICKER_RIMS`, stroke 3.6, scaled .965 about 50,52); the stitch (white 70%, stroke 1, dash 2.6 2.2, scaled .86); the art image at `STICKER_ART_FRAME` (`expo-image`, desaturated and 35% opacity when locked); a drop shadow (night `rgba(0,0,0,.28)`, small).
- Hidden: the shape outlined in a dashed track colour with a "?" and no art.
- Props: `sticker`, `level`, `state: 'earned' | 'locked' | 'hidden'`, `size`, `shine` (a white band sweeping every 3.75 s, Reanimated, off under Reduce Motion).
- **Colours:** a sticker about an activity takes that activity's tone from `deckCardPalettes.dark.tones` (the same in both modes: stickers are physical things); everything else, contest honors included, takes the streak amber `#E8A04E`. Contest honors repeat across contests of different activities, so a contest's colour would make the same sticker change colour. Never mint, never navy.

**Done when:** a story-style test screen (or jest snapshot) renders every state; sizes 92 (book) and 178 (card) look like the previews.

### Phase 4 · The announcement (mobile)

A modal route, e.g. `app/sticker/earned.tsx`, opened after a set's finish flow ends (after the done face or result screen, never on top of it) when `stickers.pending()` returns events. One at a time, rarest first; the next one deals in after Done. Call `markSeen` on Done.

- **Card:** the activity's deck card (`DECK_CARD_RADIUS`, activity fill at night, white with `DECK_TONE_RAIL_HEIGHT` rail by day), at `HANDOVER.card`, dealing up on the pop spring. Inside, top to bottom: eyebrow (activity glyph + name, `fontSize.sm`, tone); the ladder (three 26 pt discs, ticks for held levels, the new one ringed gold); the name (system semibold, `fontSize` 30, letter-spacing -1); one line in `subtext`; the numeral (rarity, `DECK_NUMERAL_SIZE` semibold, -4, like `DeckDoneFace`) with "of members have this one" under it, or the level's number when there is no rarity; the proof line (tick glyph + "Counted by the camera · Thu 17 Dec"); the foot: **Show the group** (primary `FormButton`/primary button with the `share` glyph) and a round **Pin** icon button (`pin` glyph, accessibility label "Pin to my name"). **Done** top right as quiet text; swipe down closes.
- **Goat:** `goat-handover.webp` in `expo-image`, played once, in `HANDOVER.goatClip`, hidden from screen readers.
- **Sticker:** `Sticker` positioned from `HANDOVER_TRACK` (interpolate by elapsed ms; scale every coordinate by screen width / 360), `front: false` rows render **under** the goat clip, `front: true` above it; after the track ends it rests at `HANDOVER.rest`. Drive with Reanimated on the UI thread.
- **Slap at `HANDOVER.slapBeat`:** `playMilestoneHaptic()` (`src/lib/haptics.ts`), the existing `Confetti` burst from the sticker's centre in the done colour and the activity tone (full burst, under a second).
- **Text** from `HANDOVER.textBeat`, 117 ms apart on the pop spring (`usePop`); the rarity counts down from 100% with `useCountUp`/`RollingNumber` over `HANDOVER.countDownMs`.
- **Reduce Motion:** no clip, no flight, no confetti: the finished card fades in over 300 ms; the haptic still fires.
- **Show the group** opens the share flow with the sticker card (the Honor share card with the sticker as hero; see design system SharePoster). **Pin** calls `stickers.pin` and confirms with the Tap haptic.

**Done when:** it matches `announcement-preview.html` side by side on a device in both modes, including Slow animations in developer settings; Reduce Motion path tested; no frame of two goats.

### Phase 5 · The book and the detail page (mobile)

- **Entry:** a row on the You tab (`src/components/profile/ProfileScreen.tsx`): "Sticker book" with "14 of 30".
- **Book** (`app/stickers/index.tsx`): back to You; title "Sticker book"; "**14 of 30** · your rarest is …"; sections This month (countdown), Firsts, Strength, Runs, Contests, Hidden, each with "n of m"; a three-column grid of 92 pt stickers with name (13 semibold) and state line (level, "38 of 50" with a 3 pt track, ×count, "Earned", "Gone", "Keep playing"). The newest has a done-colour dot.
- **Detail** (`app/stickers/[id].tsx`): the same card as the announcement, settled (sticker over the top-right corner, eyebrow, name, line, numeral), then "Unbroken, in one set, counted by the camera", the ladder as one row of three (number, date or "Best 162" with a track), the proof row (clip thumbnail, "The set: 100 push-ups", date and duration, opens the proof clip). Foot: **Show the group** + Pin when earned; **Start a set** + Pin when the next level is open (the numeral becomes what's left: "38", "more squats in one set for gold"). Hidden, not earned: silhouette and "Keep playing. This one finds you."
- **Pinned sticker** next to the name on group boards (`src/components/matches/MatchBoardScreen.tsx` rows), 20 pt.

**Done when:** matches `book-and-detail-preview.html` in both modes; empty states (no stickers yet: the on-ramp four as "not yet"); screen-reader labels on every sticker ("Push-up power, gold, earned 17 December").

## Tests and checks

- Asset size: extend `src/components/mascot/goat-activity.test.ts` (or add one) so `assets/mascot/handover` and `assets/mascot/sticker-art` stay under 400 KB a file.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` green in every phase; `contrast.test.ts` green.
- Run the `design-critique` skill (`.cursor/skills/design-critique`) on phases 4 and 5 before calling them done.

## Stickers: shape, tone and art

| Sticker | Shape | Tone | Art |
|---|---|---|---|
| First rep | round | amber | thumb |
| In the game | round | amber | victory |
| Got 'em | blob | amber | flex |
| Squad up | round | amber | victory |
| Push-up power | scallop | strength | pushups |
| Leg day | scallop | strength | squat |
| Iron plank | shield | strength | plank |
| No breaks | scallop | strength | burpee |
| Core memory | scallop | strength | pushups (sit-up art to come) |
| Star jumper | blob | strength | jj |
| Summit | scallop | strength | mc |
| Long stride | scallop | strength | lunge |
| Long way round | scallop | walk | walk |
| On a run | round | amber | victory |
| Year one | scallop | amber | flex |
| Champion | shield | amber | victory |
| Comeback | blob | amber | flex |
| Photo finish | blob | amber | thumb |
| Fastest set | blob | amber | burpee |
| Best set | blob | amber | flex |
| Biggest day | blob | amber | victory |
| First score | round | amber | thumb |
| Iron week | shield | amber | plank |
| Early bird, After dark | blob | amber | sleepy |
| Giant slayer, Double up | blob | amber | flex |
| Last-minute, Run it back, Perfect week | blob | amber | victory |
| Limited (monthly) | round | amber | the month's activity pose |

## Not in this plan

Tracked in the design system's Decisions and follow-ups: feedback (notices) in code, share cards as scenes in code, motion tokens, the workout sheet redesign. Before stickers ship, also re-bake the workout loops so the app's goat has the new eyes, squat, hands and shadows: `python3 docs/design/mascot/tools/bake.py`.
