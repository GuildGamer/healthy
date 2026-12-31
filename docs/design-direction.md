# Design direction

How Beatset looks, after the October 2026 overhaul. This replaces the earlier
navy-and-leaf direction; nothing new should use the leaf (`hero-banner`).

The values live in [`packages/brand/src/index.ts`](../packages/brand/src/index.ts)
and the mobile theme ([`apps/mobile/src/theme`](../apps/mobile/src/theme)). This
document is the reasoning behind them, so new screens, share images, launch,
and the website can follow the same rules.

## Thesis

Calm and intentional, like a well-made habit app: one thing in focus at a time,
colour that means something, and nothing decorative. The day is a **deck of
cards** — each challenge is a card you play, and the deck is the app's signature
shape. Home deals that deck by what is at stake: a group that just moved, a
contest ending today, or a rival you are close behind comes before the rest of
the day.

Finished work is the exception to "nothing decorative", and only when it is
**earned**. See [Celebration](#celebration). A still screen that never
acknowledges a finished set, a cleared day, or a friend who showed up does not
feel calm; it feels mute. Celebration is how that work registers. It is not
a second visual language.

## Launch

The first second is the product. A blank flash, then a spinner, then a deck
that rearranges itself, tells the person the app is not ready for them. Launch
should feel like the mark arriving, and Today should already be there when
the splash leaves.

### Splash: Strike, then a window onto the app

The native splash is a still frame. The animated splash continues from that
same icon, at dead centre, so the handoff does not jump.

The motion is one idea: a whole **b** takes the bolt. The tile crouches, the
bolt sweeps through the bowl, the hit lands, the tile wobbles and settles,
and the wordmark rises. Then, once launch is ready, the tile bursts open into
a window onto the app underneath. That is the starting line. It is not a
logo animation for its own sake.

- **One tempo.** Every beat is a fraction of 128 BPM, the same grid
  Celebration uses for a Milestone. Splash and later feedback share a pulse.
- **The hit lands before the native fade is gone.** The strike was pulled
  earlier so the bolt is felt during the handoff, not after the screen is
  already waiting.
- **Fails open.** Four seconds after the native splash hides, the overlay
  leaves whether or not launch has settled. A hung request shows Today's own
  loading or offline state. A splash that never ends is worse than a splash
  that was short.
- **Reduce Motion:** the finished icon fades. No strike, no burst.

The icon in `assets/splash-icon.png` is that whole-b tile, with transparent
corners. Changing the native splash (background, icon, radius) needs a new
binary. The animated strike can move over the air only when the still frame
still matches.

### The first screen: an athlete in empty space

Someone signed out, new or logging back in, sees the wordmark, the sign-in buttons, and one man
drawn in contour lines working through a set: squats, push-ups, a jump. No
title and no sentences; he is the message.

- **Dust is only for arriving and leaving.** He forms out of it as the splash
  opens, and breaks into it when a sign-in starts or another screen opens.
  Nobody waits for it. During the set he is always solid.
- **Green is speed.** Only fast hands and feet leave threads, and only an
  impact lights the floor.
- **Reduce Motion:** one still, near the top of the jump.
- A group invite keeps its own welcome, about the group.

### Today paints once

Today used to assemble itself from several requests: profile, due cards,
details, live groups. Cards arrived in pieces, and a group that answered late
snapped over the card the person was already reading.

The end goal is one deck, in its final order, on first paint.

- **One round trip.** `GET /home/bootstrap` returns profile, today's list,
  card details, the pose gate, and live groups together. The deck is dealt
  once.
- **Yesterday's cache, only if it is still today.** The next cold start may
  paint from the last successful bootstrap, so the splash is not followed by
  a blank page. Queries from a previous local day are dropped: finished
  cards would otherwise look done on a day that has started over.
- **Prefetch only for someone whose Today is already cached.** They have
  finished onboarding, so the route will land there. Fetching Today for a
  signed-out or new account wastes the launch.
- **The cache belongs to one person.** After sign-out, an expired session,
  or another account on the same phone, the cache is cleared. Nobody sees
  someone else's Today.
- **A card that lands late settles in.** If a group answers after the deck
  is on screen, it arrives with a short lift rather than covering the card
  under the thumb. The first paint, and swiping to a card already in the
  deck, stay still. Reduce Motion skips the lift.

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
- **Text passes 4.5:1** on the ground it is set on, in both modes, and so does
  an activity tone set as an eyebrow or numeral on its card.
  `apps/mobile/src/theme/contrast.test.ts` guards this: a new colour that
  fails it is darkened or lightened, not exempted.

## Type

- **Titles:** system sans, semibold, tight (`letterSpacing: -1`): "Thursday",
  "Ten-minute walk", "That's the day." One page title per screen at
  `fontSize.headline`.
- **Body and meta:** system sans; muted for secondary lines.
- **Eyebrows:** small medium-weight label with the activity glyph on the left,
  context ("3 of 4", "3 days left") on the right. On exported images, uppercase
  with `letterSpacing: 0.6`.
- **Display face (Archivo Black)** is rare: the wordmark, and at most one hero
  numeral on an exported image. The one group exception is the place numbers on
  a leaderboard podium. Never on rows or screen titles.
- **Two faces only:** the system sans and Archivo Black. No Inter, Fraunces or
  Georgia.
- **The scale is closed.** Text sizes come from `fontSize` in
  `@product/brand` (11, 12, 13, 14, 15, 16, 17, 20, 24, 26, 30, 32), each with
  its `lineHeight`. A size between steps snaps to the nearest one. Display
  numerals and share-poster design sizes keep their own constants.

## Icons

One set: Beatset's glyphs (`components/icons`), a 24 grid with a 1.75 stroke.
No Feather or Material icons. A missing icon is drawn in that style and added
to `glyph-shapes.ts`. The one exception is the Apple and Google marks on the
sign-in buttons, which must be the providers' own logos.

## Shapes

- **Deck card:** radius 30, padding 24, a soft lift shadow on the top card, and
  the next cards stacked behind it, their edges showing above (two edges when
  three or more are left). The top card tilts as it is dragged off. Every time
  Home opens, until the member deals a card, the top card now and then slides
  aside and leans about 5 degrees to show the one behind (first after 1.8 s,
  then every 8 s, at most three times per visit, never with Reduce Motion). The
  action is
  pinned to the card's foot. A line under the deck names the next card and
  deals it on a tap.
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

**A single finish has its own three cards** (ticket, stickers, front page), with
their own colours. See `docs/design/share/SharePoster.md`; the numeral, brand
row and run line below are not theirs. Day done, group result, metric period
totals, and week/month/year recaps read as the **deck card** you played
(`SharePosterCard`, `DayShareCard`, `PlaceShareCard`, and the Figma comps):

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
- **A finished group** has a card for your place (`PlaceShareCard`: you on your
  block, whoever finished right around you beside it) and one for each accolade
  you earned (`AccoladeShareCard`: the title in words, your block carrying the
  proof, no badge art). Both take the activity's night colours in either mode;
  accolades turn them over, bright page and dark block. Share opens a picker
  (`ResultSharePicker`) with any badge first, then accolades, then your place.
- A walk's path is on its sticker card, with 150 m around both ends left off.
- **A gym selfie is the first page of the picker** when there is one, and the
  ticket, stickers and front page follow it. It has no colours of its own. The
  selfie card (`GymPhotoShareCard`) is the same 4:5, 26-radius card: full-bleed photo, a soft navy fade, and
  only a small bottom block (time 26, unit 14, hairline, lockup, run line 12;
  card padding 34) so faces stay clear. No top row, no name or weekday over
  the photo. Preview corners are soft, the export is square, and type sits
  inside the photo clip so the radius never cuts it. The fade
  (`PhotoFade`) is one real gradient over the bottom 64% of the card, eased at
  both ends and 93% at the foot, never stacked strips. It does the contrast work
  by itself, so type on the photo has no shadow. While the photo decodes, the card
  shows in the gym colour with a spinner so the stage is never blank; the photo then fades in and the overlay appears.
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

`ChallengeShareCard` (leaf / mint billboard) has been deleted, and the old
night + mint-band report slips are legacy. Live shares use the poster family.

## Celebration

The product asks people to do a set, log a glass, finish a day, and come back
tomorrow. That loop only sticks if the finish **lands**. A number that snaps
into place with no feel, no sound, and no motion is easy to miss, especially
when the phone is on the floor and the eyes are not on the screen. Celebration
is the confirmation that the work counted. It should make the next set feel
worth starting. It should not turn Beatset into a game that shouts.

The end goal is recognition, not spectacle. After a few days the body should
learn the language: a tick is a small step, a tap is something sent, Done is a
goal landed, a Milestone is a day or a contest that mattered. If every screen
invents its own buzz, that language never forms, and the rare moments stop
meaning anything.

### Why the channel changes with the body

Pick the channel the person can actually feel.

- **In the hand** (Today, a walk in a pocket, sending a cheer): haptics.
  The phone is held. Per-rep haptics during a camera set are not felt, because
  the phone is propped away and the hands are on the floor.
- **In the ear** (camera sets): sound. A click on each rep, a count before
  the set and in the last seconds of a hold, a chime when a threshold is
  crossed. Sound respects the silent switch, mixes with the person's music,
  and has one Settings switch. Adding or changing sound needs a store build
  (`expo-audio`).
- **On the screen**: motion that shows the work arriving. A total counts up.
  A streak rolls. A bar fills and swells. A card deals in. A face bumps.
  Motion without a cue is decoration; a cue without any motion is a beep.
  Pair them when the moment is the finish, not when the person is mid-rep.

### Magnitude grows with the work

A bar that jumps from empty to full in one snap wastes the climb. As a
progress bar fills, the hit gets stronger: Tick under half, Light to 80%,
Medium near the end, Heavy at full, then Done when the moment is complete.
The same idea holds for a count-up: the number accelerates as it climbs, and
Done lands on the final figure. The last glass of water should feel heavier
than the first. A Milestone (clearing the day, 7 / 30 / 100 days, a contest
win) is two hits a half-beat apart, because one hit is not enough for a day
that closed.

### Rare things stay rare

Do not invent a new buzz or tone per screen. Use the shared vocabulary.

| Cue | Feel | Use |
|---|---|---|
| Tick | Selection | Tab change, light progress steps |
| Tap | Light impact | Cheer sent, share sent, friend joins |
| Done | Success | Goal hit, set lands, glass goal |
| Milestone | Medium, then Success a half-beat later | Clear the day, streak 7/30/100, contest win |

Sound cues: **click** on each camera rep; **count** for 3-2-1 and the last
five seconds of a hold; **go** when counting starts; **chime** when a target,
the score to beat, or a personal best is crossed; **win** when a contest is
won; **day** when the day is cleared.

Each crossing fires **once** per set or per day. A first-ever set with no
personal best does not chime for a best. A cheer that already played does not
play again the next time the board opens. Celebration that repeats becomes
noise.

### A challenge ends one tap at a time

`components/matches/result`. Three steps, one idea on each:

1. **The podium.** Third, second, then the winner after a held beat; the
   headline lands with them ("Ada took it." and by how much).
2. **You.** The same blocks, moved: yours takes the middle and grows, the person
   ahead on your left, the one behind on your right. Lower than third, the board
   scrolls to you first. The headline is what you were chasing ("24 off the
   top."), never a consolation. If the contest earned you a badge (Champion,
   All in), your block fills the page and the badge lands on it instead.
3. **The final board**, then Run it back.

The main button goes on. So does a tap on the right two thirds of the page, as
in Stories; the left third goes back, running the same move the other way. On
the final board only the heading and the empty page below take these taps, so a
row still opens that person's sets.

Everything lands on the beat. Each block shoots up and stops short, and the
person on it is thrown up and lands back down. The winner is held back a beat
and hits last: the stage jolts, the others bounce, the headline slams in. Their
face lands one beat later. For a badge, your face flips up off the block and
comes round as the badge. One clock drives it all (`landing-motion.ts`).

Two people get two steps, because the podium already showed everyone. No score,
no step of your own. Nobody scored is one quiet page. Badge art is
only for real badges. Accolades (Comeback King, Fastest set) are words, never
drawn as a badge: yours sits under your score, and everyone's best one sits under
their bar on the final board. The podium-to-you move is two beats
(three when it scrolls); with Reduce Motion the steps fade.

### Confetti is earned, not ambient

Confetti is the one decorative flourish, and it is allowed only because it
marks a finish the person earned. It is not a loop, and not a default on
every Done. It fills the screen in one place only: winning a challenge.

- **Full burst:** Milestone moments, and camera chime moments (target, score
  to beat, personal best).
- **Six-piece burst:** a cheer sent or received, from that person's face.
  Light enough to send every day.
- **Win burst** (`WinBurst`): winning a challenge. It should look like
  real confetti: about 75 pieces from behind your block, then 20 from each
  side a beat later. They tumble, drift and fall off the bottom in about four
  seconds, in eight colours (mint, gold, pink, blue, coral, violet, teal and
  white). It never blocks a tap. Full rules in [motion](design/motion.md).
  A badge the challenge earned you lands with a smaller one.
- Bursts from the **source** of the moment (the day card, the HUD count, the
  face), never from a corner of the page. The win burst's side shots are the
  one exception.
- The full and six-piece bursts stay under one second, in the brand done
  colour plus the activity colour (streak colour on a streak milestone).
  Only the win burst uses other colours.
- Off when Reduce Motion is on. Built with Reanimated. No confetti library.

### Reduce Motion is still the product

With Reduce Motion: no motion and no confetti. Numbers still change. Haptics
and sound still play. The finish still lands; only the movement is gone.

### Where the code lives

Haptics go through [`apps/mobile/src/lib/haptics.ts`](../apps/mobile/src/lib/haptics.ts).
Sound goes through [`apps/mobile/src/lib/sound`](../apps/mobile/src/lib/sound).
Motion primitives live in
[`apps/mobile/src/components/celebration`](../apps/mobile/src/components/celebration).
A new screen reuses those. It does not call `expo-haptics` or `expo-audio`
directly, and it does not grow a one-off confetti.

## Feedback and errors

Put the message where the problem is, and say it once.

| Where the problem is | Surface |
|---|---|
| One field | The field's ring turns `danger`; one `FieldError` line under it |
| One action was refused or did not go through | `InlineNotice` just above that action (`placement="action"`) |
| The screen cannot do its job (no connection) | `InlineNotice` under the page or sheet title; nothing loaded at all: the Load failed card in the deck's place |
| Work in the background | `SyncStatusLine` ("1 set syncing") |
| Something worked | The bottom deck toast, opposite mode's colours, optional Undo |

- **Errors stay until they are fixed; only good news leaves by itself.** There
  is no top toast band: it was removed because errors vanished before people
  read them.
- **Tones:** `error` when the person's input is wrong or the action was
  refused; `warning` when something runs out soon; `quiet` when nothing the
  person did was wrong, such as no connection. Notice text is always the text
  colour; the tone is only in the glyph and the fill.
- **Where a notice sits:** under the title on a form with a docked button
  (the button then reads "Try again" for a connection failure); just above the
  button when the button is in the content; under the sheet title in a sheet.
  A page that scrolls wraps its content in `NoticeRevealProvider`, so a notice
  at the top scrolls into view when it appears. Notices fade in over
  `duration.fill`; with Reduce Motion they simply appear.
- **Writing it:** what did not happen, what is safe, what to do next.
  Failures start with "Couldn’t …"; something the person entered is "That …".
  No "Error", "Oops", "Invalid" or codes. Store-setup and native messages are
  for development builds only (`__DEV__`); members see plain words.
- **The syncing dot** is the one looping motion; it stays still with Reduce
  Motion.

## Shareable moments (CTA)

Every surface that can produce a shareable moment must offer destinations to
send it. No orphan card preview without a way to send it.

| Role | Control | When |
|---|---|---|
| Primary (poster + colour) | Colour carousel, then solid **Share** → sheet | Day, metric, period, history/set poster pages |
| Primary (set with clip) | Colour on card page; solid **Share** opens the sheet for the page in front | Video ↔ card pager (finish and `/challenge/share`) |
| Primary (gym selfie) | Background swatches (selfie first, then colours); solid **Share** | Single card, no pager (finish and `/challenge/share`) |
| Group result | Share icon beside the main button, opens the sheet | Your step and the final board |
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
