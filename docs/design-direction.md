# Design direction

How Beatset looks, after the October 2026 overhaul. This replaces the earlier
navy-and-leaf direction; nothing new should use the leaf (`hero-banner`).

The values live in [`packages/brand/src/index.ts`](../packages/brand/src/index.ts)
and the mobile theme ([`apps/mobile/src/theme`](../apps/mobile/src/theme)). This
document is the reasoning behind them, so new screens, share images, and the
website can follow the same rules.

## Thesis

Calm and intentional, like a well-made habit app: one thing in focus at a time,
colour that means something, and nothing decorative. The day is a **deck of
cards** — each challenge is a card you play, and the deck is the app's signature
shape.

## Two modes

| | Beatset night (dark) | Clinic white (light) |
|---|---|---|
| Page | Navy `#0B1220` | Cool grey `#F5F6F8` |
| Card | Filled with the activity's deep colour | White, with a 6pt rail in the activity colour along the top |
| Primary button | Mint `#3DDC97`, navy label | Navy `#0B1220`, white label |
| Finished work | Mint | Navy |

- **Auto is the default** and follows the phone. Settings offers Auto, Light and
  Dark; the choice is stored on the device, not the account.
- **Exports look like the activity deck card** (see [Exported images](#exported-images)):
  finish posters, day done, group results, and period recaps share one language.

## Colour has meaning

- **Each kind of activity owns a colour in both modes** (`deckCardPalettes`):
  walk green, strength purple, gym pink, mobility teal, water blue, blood
  pressure red-orange, streak contests amber. At night the colour is the card;
  on Clinic white it is the rail, the eyebrow, and the numeral.
- **Brand colour means done.** Progress fills and finished ticks are mint at
  night and navy by day. Activity colours only mark what is still open.
- **One primary action per screen**, in the mode's primary colour. Secondary
  actions are quieter: icon buttons, text, or tonal fills.

## Type

- **Titles:** system sans, semibold, tight (`letterSpacing: -1`): "Thursday",
  "Ten-minute walk", "That's the day." One page title per screen at
  `fontSize.headline`.
- **Body and meta:** system sans; muted for secondary lines.
- **Eyebrows:** small medium-weight label with the activity glyph on the left,
  context ("3 of 4", "3 days left") on the right. On exported images, uppercase
  with `letterSpacing: 0.6`.
- **Display face (Archivo Black)** is rare: the wordmark, and at most one hero
  numeral on an exported image. Never on rows or screen titles.

## Shapes

- **Deck card:** radius 30, padding 24, a soft lift shadow on the top card, and
  the next card's edge peeking above it. The action is pinned to the card's
  foot.
- **Lists are divider lists:** rows on the page, separated by hairlines; avatar
  or tinted disc on the left, value on the right.
- **Discs:** a soft circle holding a glyph, tinted in the activity colour.
- **Avatars:** the photo when there is one, otherwise the initials in the accent
  on a tinted disc.
- **No** leaf watermark, glow, gradient wash, stock photography, pill clusters,
  or stacked equal buttons.

## Exported images

Share pictures are not one canvas. They follow the job:

### 1. Activity deck poster (every share)

Finish, day done, group result, history, metric period totals, and
week/month/year recaps all read as the **deck card** you played
(`SharePosterCard`, `DayShareCard`, `GroupRecapCard`, and the Figma comps):

- Filled with the activity's deep colour from `deckCardPalettes` (day done uses
  streak; group results use the contest tone). Plain posters follow the
  sender's mode.
- **One shape, one size.** Every card is 4:5 (design size 300×375) with a 24pt
  side margin (`SHARE_PAGE_MARGIN`) on every share screen: clip finish, history
  set share, day, metric, period and plain poster. On screen the card is the
  largest 4:5 the free space allows (`fitShareCard`), so day, metric and
  period shares match the clip-finish card. Type, padding and route scale with
  the card width.
- **One radius.** Soft radius 26 on the in-app preview, fixed at any card size
  (it does not scale with width). The video in a clip share is the exception:
  it is footage, not a card, and keeps 12. The PNG destinations send is the
  **square-cornered card only** at 1080px wide (no navy Stories letterbox).
- Label and period on top; one big numeral and unit; hairline brand row
  (Beatset lockup tinted to the card ink + a short meta line). No mint band.
- **"N days running" is the activity's run**, ending on that finish — never the
  account-wide streak. Hidden until day two. Absent on group and practice sets
  (no single challenge to count) and on weekly finishes. Day cards stay
  general and may show the account streak. Metric cards keep "N days on" for
  that metric.
- `DayShareCard` is `SharePosterCard` filled with the streak colour, so day
  shares cannot drift from the other posters.
- **Group result cards** (`GroupRecapCard`, `HonorShareCard`,
  `GroupHonorsBoardCard`) are the same 4:5 family: fitted to the carousel
  width with the 24pt margin, radius 26, no transform scale. Exports stay at
  design size, square, 1080 wide.
- Optional walk GPS path on a finish poster.
- **A gym selfie is a background of the card, not a page.** It is the first
  round thumbnail in the swatch row (labelled **Background**, your photo ahead
  of the colours) and is selected by default. Pick a colour to swap it out and
  the photo thumbnail to bring it back. The selfie card (`GymPhotoShareCard`)
  is the same 4:5, 26-radius card: full-bleed photo, a soft bottom fade, and
  only a small bottom block (time 26, unit 14, hairline, lockup, run line 12;
  card padding 34) so faces stay clear. No top row, no name or weekday over
  the photo. Preview corners are soft, the export is square, and type sits
  inside the photo clip so the radius never cuts it.   While the photo decodes, the card shows in the gym colour with a spinner so
  the stage is never blank; the photo then fades in and the overlay appears.
  The capture twin paints immediately (no spinner). The local preview file is
  resized to ~1440px on the long edge at capture so the wait is short. A selfie
  is ignored when the share has a proof clip. Gym shutter is share-grade.
  Stored for 30 days with membership, 1 day without; History falls back to the
  colour card after expiry.

### 2. Invite link preview

Intentional exception: square, full-bleed activity-coloured deck card, white
lockup in the corner, no band — it stands for the card the friend will play. See
[`invite-preview.md`](invite-preview.md).

### Retired

`ChallengeShareCard` (leaf / mint billboard) and the old night + mint-band
report slips are legacy. Live shares use the poster family. Do not extend the
leaf card; delete when nothing imports its art.

## Celebration

Feedback that lands in the hand and ear uses one shared vocabulary. Do not
invent a new buzz or tone per screen.

### Haptics

| Cue | Feel | Use |
|---|---|---|
| Tick | Selection | Tab change, light progress steps |
| Tap | Light impact | Cheer sent, share sent, friend joins |
| Done | Success | Goal hit, set lands, glass goal |
| Milestone | Medium, then Success a half-beat later | Clear the day, streak 7/30/100, contest win |

Progress bars build up: Tick under half, Light to 80%, Medium near the end,
Heavy at full, then Done when the moment is complete.

### Sound

Six short cues, mostly for camera sets when the phone is propped away from
the hand: **click**, **count**, **go**, **chime**, **win**, **day**. Sound
respects the silent switch, mixes with the user’s music, and has one Settings
switch. Adding or changing sound needs a store build (`expo-audio`).

### Confetti

Only on Milestone moments, camera chime moments (target / score to beat /
personal best), and a 6-piece cheer burst. Bursts from the source element,
never rains over the screen. Under one second. Colours: brand done colour
plus the activity colour. Off when Reduce Motion is on. Built with
Reanimated — no confetti library.

With Reduce Motion: no motion and no confetti; numbers still update; haptics
and sound still play.

## Shareable moments (CTA)

Every surface that can produce a shareable moment must offer destinations to
send it. No orphan card preview without a way to send it.

| Role | Control | When |
|---|---|---|
| Primary (poster + colour) | Colour carousel, then solid **Share** → sheet | Day, metric, period, history/set poster pages |
| Primary (set with clip) | Colour on card page; solid **Share** opens the sheet for the page in front | Video ↔ card pager (finish and `/challenge/share`) |
| Primary (gym selfie) | Background swatches (selfie first, then colours); solid **Share** | Single card, no pager (finish and `/challenge/share`) |
| Primary (group result) | Destination row | Match / group result foot |
| Entry to day share | Share the day on Home day-done | Opens `/share/day` |
| Entry to metric / period share | Share on activity stats or period report | Opens `/share/metric` or `/share/report` |
| Sheet | `ShareDestinationSheet` (caption + destination row) | After Share on poster pages; Share glyph / invite handoffs |
| Secondary invite | Challenge disc on the destination row (in the sheet) | Optional; never a second solid twin of Share |
| Group board | Default-on switch, applied on leave | Clip finish inside a group; never a solid "Post to group" button |
| Dismiss (clip finish) | Top-right **X** | Leaves the screen; applies the board switch if on |

Rules:

- Poster share pages with a colour carousel use **Share → sheet**, not an
  inline destination row under the swatches.
- Solid full-width Share on Home day-done / stats / report is the **entry** to
  the share page; on the share page itself it opens the destination sheet.
- When Share is not the screen’s foot job, a Share glyph opens
  **ShareDestinationSheet** with the same destinations.
- Every destination sends the artifact on screen (`video`, `image`, or
  `link`). Colour swatches recolour a poster and belong to the card page. In-
  app previews are **rounded**; exported PNGs are **square** via
  `ShareCapture`.
- Any set share with a clip uses the video ↔ card pager (finish and history
  share). Finish adds optional board switch and X. No audience toggle, Save to
  Photos, Discard, Send clip, duplicate code, or Not now on that foot.
  Audience stays a settings / History concern.
- **The swatch row never pops in.** Its band is always reserved under the card
  (`SHARE_SWATCH_BAND_HEIGHT`), so the card never resizes. On the video page
  the row is hidden and untappable (and hidden from screen readers); swiping
  to the card fades it in from halfway through the swipe, so it is complete
  as the card settles. Share stays fixed. The video fills the whole slot (same
  width as the card, taller); the card leaves the band free.
- Challenge only when friend-challenge is offered. Link-only payloads (invite
  URL + caption) are first-class.
- Report emails use **Open in Beatset** (deep link to `/progress/report`) when
  the period had activity. Quiet periods use **Do a set** → `/open` (day deck).
  Sharing still happens in-app from the report screen’s Share entry.
- Activity stats and period reports live under You: week card opens the week
  report; enrolled metrics open `/progress/metric/[metric]`. Share opens
  `/share/metric` or `/share/report`.
