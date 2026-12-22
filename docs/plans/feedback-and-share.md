# Notices, share cards and motion tokens: build plan

A handoff, like `docs/plans/stickers.md`. The design is done in the Beatset design system; this is how to build it here.
Read `AGENTS.md` and the rules it lists first (`02-architecture`, `05-testing`, `06-mobile`, `10-typescript`; `07-website` for phase 4).

## Sources of truth

| What | Where |
|---|---|
| Feedback rules: which surface for which problem, where notices sit, tones, copy | `docs/design/feedback/feedback.md` |
| Each feedback component | `docs/design/feedback/Notice.md`, `NoticePlacement.md`, `LoadFailedCard.md`, `Toast.md` |
| How they look, night and day (from the design system's own viewer) | `docs/design/feedback/*-night.png`, `*-day.png` |
| Share cards as scenes: the family, one goat per card, word stickers | `docs/design/share/SharePoster.md` |
| How the share cards look | `docs/design/share/share-cards.webp` (set, day done, group result, honor, invite) |
| Motion: tempo, the pop spring, stagger, Reduce Motion | `docs/design/motion.md` |
| Brand rules | `docs/design-direction.md`; the goat: `docs/design/mascot/README.md` (read Shadows) |

The pictures show the target. Build with the app's own components and tokens; do not copy the HTML. Where a picture and the markdown disagree, the markdown wins. Ask before inventing anything neither shows.

## Already prepared

| File | What |
|---|---|
| `apps/mobile/assets/mascot/heads/goat-head-{shook,focus,sleepy,worried,joy,happy}.webp` | Head-and-shoulders goats, 330×300, transparent. Error = shook, Warning = focus, Offline = sleepy, Toast = joy (happy is spare). |
| `apps/mobile/assets/mascot/heads/goat-worried-body.webp` | The worried goat standing, for the Load failed card. **No shadow in the image**: the card draws its shadow on the floor (see phase 2). |
| `apps/mobile/assets/mascot/share/goat-flex.webp` | Flexing, with contact shadows under his shoes: he stands **on** the set card's numeral. |
| `apps/mobile/assets/mascot/share/goat-celebrate.webp` | The victory jump, no shadow: he is in the air. |
| `apps/mobile/assets/mascot/share/goat-thumb.webp` | Thumbs-up, for the invite. |
| `apps/mobile/src/components/stickers/` | The `Sticker` component (for the honor card and word stickers' shape). |

## Order of work

One PR into `dev` per phase. Green CI, then merge.

### Phase 1 · Motion tokens (packages/brand)

In `packages/brand/src/motion.ts`, next to `duration` and `easing`:

- `popSpring`: the springy arrival, about 420 ms, damping ratio ~0.6 (some overshoot). Export it as Reanimated-ready spring config (`{ damping, stiffness, mass }`) and as `duration.pop` if a timing fallback is needed. Check `apps/mobile/src/components/celebration/usePop.ts`: if it already encodes this, move its numbers here and have it read them.
- `stagger: 117` (a quarter beat at 128 BPM): the gap between items arriving one after another.
- `duration.shake: 350`: a refused action shakes once.
- Then replace the sticker code's own copies (`HANDOVER.textStaggerMs`, the spring in `StickerAnnouncementScreen`) with these tokens, without changing how it moves.

**Done when:** brand tests pass; stickers look and time exactly as before.

### Phase 2 · Notices, offline pill, Load failed, toast (mobile)

Read `feedback.md` fully first. What exists today and what it becomes:

| Today | Becomes | Look |
|---|---|---|
| `components/forms/InlineNotice.tsx` (`tone: error \| warning \| quiet`, `placement: top \| action`) | **Notice**: a panel (`surface-raised` at night; `surface` with a hairline and the page-card shadow by day) with an **88 pt goat head breaking out of its top-left edge** and a **24 pt tone badge on his chin** (error: `danger` with "!"; warning: `warning` with a clock glyph). Title in `text`, body in `muted`. When `placement: 'action'`, the notice **holds the action's button inside it**. No tinted background, no coloured border, no side stripe, no close button. | `notice-*.png` |
| `quiet` tone (connection) | **Offline pill**: 38 pt tall, the sleepy goat head on its left, "**Offline** · scores land when you're back". Sits under the page title; never a box that pushes content. | `notice-*.png` (bottom) |
| `DeckErrorCard` in `components/home/PlainDeckCards.tsx` | **Load failed card**: the deck card (`surface`, no activity colour) whose top 200 is a stage: the worried goat (190 wide) stands on a soft floor ellipse (`surface-raised`, both modes) and his horns rise over the card's top edge. He sways slowly (4 beats, ±2°, still with Reduce Motion). **His shadow is drawn on the floor, not in his image**, so it does not rock with him: a soft body shadow that leans ±3 pt with the sway and a contact patch under each shoe (night ~85%/50% opacity, day ~42%/20%). Title "Today didn't load.", body, primary "Try again". | `load-failed-*.png`; `LoadFailedCard.md` |
| `components/deck/DeckToast.tsx` | **Toast**: opposite mode's colours, the joy goat head popping out of its left edge, optional Undo. Leaves after `duration.toastHold`. | `toast-*.png` |

Placement rules (where each sits on forms, sheets, pages, cards) are in `feedback.md` · Where notices sit and `NoticePlacement.md`; check every current use of `InlineNotice` against them.

Motion: a notice rises on `popSpring`; the goat pops in a quarter beat (`stagger`) later; a refused action shakes once (`duration.shake`) with the Error haptic (`src/lib/haptics.ts`; add `playErrorHaptic` if missing, using the platform's error notification). With Reduce Motion they simply appear. Notices are live regions (`accessibilityRole="alert"`); goat images are hidden from screen readers.

**Done when:** every current notice, offline state, deck error and toast uses the new components; tests updated; compared side by side with the pictures in both modes.

### Phase 3 · Share cards as scenes (mobile)

Read `SharePoster.md` first. The cards keep their sizes, export path and footer wordmark; what changes is the scene on them. **One goat per card.** Stickers on a card carry words, not the goat (the honor card is the exception: its sticker is the hero).

| Card | Component | The scene |
|---|---|---|
| A set | `components/challenges/SharePosterCard.tsx` | `goat-flex` **stands on the numeral**: both shoes on the top of one glyph (in the design, the "0" of "40"), never hanging over a gap. Position him from the numeral's measured glyph box, not a fixed offset. A word sticker ("New PB") slapped over the numeral's right edge, tilted ~10°. Lines: the unit, then "Think you can beat that?". |
| Day done | `components/home/DayShareCard.tsx` | The day's cards fanned out in their tone colours with white edges and done ticks; `goat-celebrate` jumping in front of them. No shadow under him. "Cleared the deck." |
| Group result | `components/matches/GroupRecapCard.tsx` | The board as solid pillars (height = score), initials or photo on top, rank and score inside; a "1st" word sticker on the lower part of the winner's pillar (never over the face or rank); `goat-celebrate` beside the pillars, clear of their baseline, with a small faint shadow on that baseline. |
| Honor | `components/matches/HonorShareCard.tsx` | The honor's **sticker** (the `Sticker` component, its contest-honor art) as the hero, ~180 wide, tilted like it was just stuck on; the honor name; who and the proof. |
| Gym photo | `components/challenges/GymPhotoShareCard.tsx` | Unchanged. |

Word stickers ("New PB", "1st", "100 days"): a small die-cut sticker (the scallop from `sticker-shapes.ts`, amber fill, white edge) with the word in Archivo Black, uppercase. Make one `WordSticker` component.

**Done when:** each card renders to the same exported image size as today; compared with `share-cards.webp`; share tests updated.

### Phase 4 · Invite link preview (website)

The invite's Open Graph image is drawn by `apps/website/src/pages/match/[token]/og.png.ts` (the website is a separate repo pulled in as a submodule: follow `07-website` and `docs/invite-preview.md`). The scene: walk-green square, the wordmark, "Nurul did 40 push-ups." (or the dare without a score when the host has none yet), "Think you can beat that?" in mint, and `goat-thumb` bleeding off the bottom-right corner. Copy the goat image into the website's assets. **Done when:** previews render in WhatsApp and iMessage link previews.

## Tests and checks

- `pnpm typecheck && pnpm lint && pnpm test` green every phase; `contrast.test.ts` green.
- New images under 400 KB each (they are 20 to 62 KB).
- Run the `design-critique` skill (`.cursor/skills/design-critique`) on phases 2 and 3 before calling them done.
