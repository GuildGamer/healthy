# Social

How the app grows through people, and the constraints that keep it from becoming
Strava. Tenets are enforced as a Cursor rule in
[`.cursor/rules/12-social.mdc`](../.cursor/rules/12-social.mdc); this document is
the reasoning and the delivery plan behind them.

## Position

Social has one *place*: **a group challenge** — a private, time-boxed contest
over a shared goal, joined by invite link. There is no follow graph, no feed, no
club, and no public directory.

Alongside it sits one thing that is deliberately *not* a place: **a crew**, a
saved set of people you have already competed with. A crew is an address-book
entry, in the sense that a beneficiary list in a banking app is an address book.
It exists to skip re-inviting the same five friends every week. It has no page,
no feed, no activity, and no notifications of its own. See "Crews" below.

The primitive already exists. `Match` (`packages/contract/src/matches.ts`,
`apps/api/src/modules/user/matches`) is a host, an invite token, a metric, a
scoring mode, a window, capped participants, standings, and lazy settlement on
read. A group challenge is the same row with a different scoring rule. We extend
it rather than build a second system beside it.

## Why not the Strava shape

Strava runs four overlapping social systems: a follow graph with a kudos feed,
clubs with their own feeds and events, segment leaderboards, and sponsored
challenges. Each carries its own membership concept, leaderboard rules, and
notifications, so a user cannot answer "where am I competing, and against whom"
without stopping to think. The privacy settings then have to reconcile all four,
which is why they read as a maze.

One object with one membership concept removes that whole class of confusion
before it can start.

## Tenets

1. **One social place.** If you can see another person's activity, you are in a
   group challenge with them. A crew is a selection shortcut, never a
   destination — the moment it grows a feed or a member count on Home, it has
   become a club.
2. **No fifth tab.** A group challenge is a challenge; it lives under Challenges.
3. **Zero extra logging.** Group score derives from daily challenges the member
   already completes. Never ask for the same rep twice.
4. **One primary action per screen.**
5. **Reactions are one tap and finite.** No comment threads and no free text.
   Proof clips (opt-in camera recordings of a counted set) are the exception
   that needs report and block — App Store rule 1.2 for user-generated content.
6. **Notification budget.** At most one group push per group per day, plus the
   settlement result.
7. **Identity is scoped.** First name inside a group you were invited to,
   pseudonym on the global leaderboard. This replaces a privacy matrix with one
   rule.
8. **A group is about an exercise.** Standings name the activity and the score.
   Nothing about a group may imply a health condition or a diagnosis.
9. **Private by invite.** Nothing discoverable, nothing public. Fail closed.
10. **Every group challenge ends.** Time-boxed, with one-tap "Run it back" on
    the result. Crews persist; contests never do. That split is what lets the
    relationships last without the app filling up with dormant rooms.

Tenet 10 carries more weight than it looks. A group that ends produces a result
moment, a shareable card, and a natural re-engagement prompt, and it keeps the
group list short without anyone having to prune it.

## Notifications

Inbox always, lock-screen push by default. Every scored board move still writes
an in-app notification row (one per attempt per mate).

### Board-move lock screen

Announce every activity. Competitive urgencies (`ahead` / `tied` / `close`)
always push. Routine (“X scored”) pushes at most once per **actor → recipient**
per **45 minutes**; later routine sets in that window stay inbox-only.

Any inbox row carrying `matchId` spends that group's daily rivalry-reminder
slot — including inbox-only rows where the push was coalesced. Settlement and
cheers keep their own rules (cheers still bundle to one push per recipient per
group per day).

## Scoring modes

The host picks how the group is won at creation. Three modes ship together —
they are the three questions people actually argue about, and offering only one
of them forces the other two groups to misuse it.

| Mode | Question it answers | Score |
|------|--------------------|-------|
| `best_single` | Who can do the most at one go? | Highest single attempt in the window |
| `cumulative_total` | Who can do the most overall? | Sum of every attempt in the window |
| `days_completed` | Who shows up most consistently? | Count of distinct days completed |

`best_single` ships today. `cumulative_total` reads the same `MatchAttempt`
rows with a different accumulator. `days_completed` needs no new writes at all —
it is a query over `UserChallenge` rows within the window, which makes it
naturally idempotent and safe to retry.

A walk contest also reads the member's own tracked walks (`DeviceActivityLog`),
so finishing the daily walk challenge scores the board without walking twice.
Only sensor-measured sources count; a hand-confirmed walk never scores, and the
group's walk screen writes an attempt and no activity log, so nothing is
counted twice.

A set or walk logged in one group also scores in every other open
`best_single` or `cumulative_total` group the member has already accepted for
that activity, as long as that group had started when the work was done.
`days_completed` groups keep scoring from finished daily challenges. Pending
seats stay out. Personal goals, badges and History count the set once. A proof
clip stays with the group it was filmed for.

### One ranking rule across all three

Every mode reduces to the same shape: a score per member, and the moment that
member's score first reached its final value. Ties break on that moment —
**same score, whoever got there first wins**. For `best_single` that is the first
attempt matching their best; for `cumulative_total` the attempt that completed
their total; for `days_completed` the completion that closed their final day.

This is worth holding to. It gives one `computeStandings` function taking an
accumulator rather than three parallel implementations, one tie-break to test,
and one sentence of copy that is true in every group.

### What the host can combine

Not every mode fits every metric, so the create screen derives the available
options rather than offering all of them and rejecting the bad ones.

| Mode | Metrics | Shortest contest |
|------|---------|------------------|
| `best_single` | `pushups` | One day |
| `cumulative_total` | `pushups`, `walk` | One day |
| `days_completed` | Any finished daily occurrence, or `pushups` / `walk` when the host narrows it | Two days |

`MATCH_MODES_BY_METRIC` in the contract is the single source for the metric
column. `walk` deliberately has no `best_single`: a longest-single-walk contest
rewards pushing one session past what most walkers should do.

`MATCH_MIN_DAYS_BY_SCORING_MODE` in the contract is the single source: a
one-day consistency contest is not a contest, so `days_completed` needs two.
`MATCH_WINDOWS_BY_SCORING_MODE` — the shortcut tiles the create screen offers —
is derived from it, so the row cannot drift from the rule custom lengths are
checked against.

### How long a contest runs

The shortcuts are Today, 7 days, and 30 days. Today is calendar-bounded and
ends at the host's next local midnight; the rest are spans of whole days from
the moment the contest starts.

A host who needs something else sends `durationDays` instead of `window` —
1 to `MATCH_LENGTH_MAX_DAYS` (365). The two are alternatives, never both, so
there is no precedence rule: the contract rejects a request carrying each.
A year is the ceiling because settlement stays lazy-on-read, and a contest
nobody finishes is a club with extra steps.

### Cumulative totals

`cumulative_total` adds every counted set or walk minute across the window. A
walk is scored in **minutes**, not distance: distance rewards pace, and minutes
still count on a treadmill where there is no route to measure. One absurd
submission is still bounded by `MATCH_ATTEMPT_MAX_BY_METRIC` at the write
boundary.

### Weekly rounds

A total contest of two weeks or more is also raced one week at a time, because
one person far ahead ends the race for everybody else on day three. **A week is
won on what was done in it, in the contest's own unit. The contest itself still
goes to the highest total.** Nothing in a week is a point.

- The live board has two tabs. **This week** opens first; **Overall** is the
  contest. The Home card shows the week, with your overall place under it. A
  contest shorter than two weeks has one race, so it has no tabs.
- **Your number** is a private goal for the day: a bit under what you usually do
  on an active day (90% of the median over the last 28 days of that activity).
  It is a nudge over the button and after a set. It earns nothing and ranks
  nobody.
- It holds still for a week and eases off by a tenth at most. With fewer than
  three active days behind it, it learns daily; with none, there is no number
  and the board says what it takes to lead instead.
- Each member sees only their own number, and only their own history is read to
  work it out.
- Everyone starts a week level. Leftover days belong to the last week, whose
  ending is the contest's own. Nothing is stored: weeks are worked out on read
  like everything else (`weekly-rounds.ts`), and `computeStandings` ranks them.
- When the whole contest ends, the final board says who made the top three of
  each week ("Won week 3 · 2nd in week 2"), above any side title, and anyone who
  did gets a share card for it. Level scores share a place. Last place is never
  a podium, so between two people only a won week counts (`weekPodiumsFor`).
- The first open after a week closes plays the ending's own three steps for that
  week, without the win confetti, which belongs to the contest.

`team_total`, where members pool toward one shared target rather than compete,
remains deferred. It is a different relationship to the score (co-operative, not
ranked) and can wait until groups are shown to stick.

## Activity-only standings

`days_completed` counts **any** finished daily occurrence by default rather than
binding a group to one chosen challenge. A host who wants a one-habit race can
narrow a streak to the contest's activity (`dailyScope: chosen_activity`), which
filters completions by `Challenge.deviceMetric`. The scope is an **activity**,
never a category or a named challenge. `any_challenge` stays the default, and
the Activity tile the host picks is what the board and the rule sentence then
name.

Standings expose a first name and a score. They never expose a category, a
vital, or a challenge a member did outside the group.

## Crews

Re-inviting the same people for every new contest is the friction that stops
groups from becoming a habit. A crew fixes it the way a beneficiary list does:
you pick people once, then select them forever.

### Crews are a by-product, not a thing you create

There is no "create a crew" flow, no member-picker, and no empty state to fill.
A crew is offered **retroactively**, from a contest that already happened: the
result screen shows "Run it back" and "Save this crew", and saving takes one
tap because the roster is already known.

This is the whole trick. Crews accumulate as a side effect of playing, exactly
as beneficiaries accumulate as a side effect of paying. Nobody is ever asked to
assemble a list of friends from nothing.

Default crew labels are derived from member names, reusing the
`matchContestTitle` approach ("Tunde, Ada +2"). Renaming is optional. A derived
default means saving costs one tap rather than one tap and a keyboard, and it
keeps host-authored free text out of the product for anyone who does not want
it.

If a crew with an identical member set already exists for that owner, offer it
instead of saving a duplicate. Beneficiary lists rot precisely because nothing
dedupes them.

### Selecting one

The create screen gains a "Who's in" row above the mode tiles: **New group**
(share a link, today's behaviour) or a saved crew. Picking a crew seats those
members immediately, so the host never touches a link.

### Consent

Being seated is not the same as agreeing to play. Members added from a crew are
**seated pending**: they get one push, and they show greyed in standings until
they open the contest. They are never scored or nudged before accepting.

Crew membership is mutual and revocable — any member can leave a crew they are
in, not just the owner, and leaving prevents re-adding. Without that, a saved
crew becomes a channel for repeatedly pulling someone into contests they have
stopped wanting. Fail closed: the person being added holds the veto.

Leaving sets `CrewMember.leftAt` rather than deleting the row, so the unique
key on `[crewId, userId]` is what prevents re-adding. The veto is enforced by
the schema, not by a check a future caller could forget. An owner leaving has
nothing left to own, so the crew goes with them.

Consent is enforced in `computeStandings` itself: a pending member gets no
progress entry, so they cannot be scored even if a caller passes their events
in. For `days_completed` the service also never queries a pending member's
challenge rows, so no health data is read before they accept. Opening the
contest, or logging a set, is the accept — there is no extra tap. The person
who shared the invite gets one push that names who accepted. A retried open
does not send it again, and a failed push does not undo the accept.

## Usernames

Two capabilities are bundled in the request, and only one of them needs
usernames:

| Capability | Needs usernames? |
|-----------|------------------|
| Reuse a group I already played with | **No** — the roster is already stored as `MatchParticipant` rows |
| Add a specific person who is not in a crew, without sending them a link | Yes |

Crew reuse is the stated need, and it requires no identity change at all. That
is worth doing first and shipping on its own.

### The cost of adding handles

A person already carries `User.name` from Better Auth (first name inside a
group), an optional `UserProfile.displayName` (2–24 chars, **not unique**, used
on the global leaderboard), and a derived pseudonym from `publicNameFor`. A
username is a fourth identity string, and the first one that must be globally
unique — which brings normalisation, case folding, confusable characters, a
reserved-word list, squatting, and a rename policy.

The sharper problem is discovery. A searchable handle directory is the opposite
of tenet 9 (private by invite).

### If handles ship, the shape

Two constraints keep them from undoing the privacy model:

- **A username is an address, not a name.** It is a lookup key and is displayed
  nowhere. Standings keep showing the first name; the global leaderboard keeps
  showing the display name or pseudonym. This sidesteps "which name appears
  where" entirely.
- **Exact match only.** No search, no autocomplete, no browsing, no "did you
  mean". You add someone by knowing their handle already, the way you add a
  contact by knowing their phone number. Lookups are rate-limited against
  enumeration, and discoverability is opt-in with a default of false.

Deferred to phase 4 and conditional on evidence that link sharing is actually
insufficient. If link sharing plus crews covers the need, handles never need to
exist.

## Home

Today's deck puts the day's summary on top once it is done, then live groups in
the order the API sends them, then personal cards in the order they are played.

The group card names the nearest rival and the gap, and the button answers that
sentence: "Pass Ada", "Close the gap", "Break the tie". The roster on the card
is the person above you, you, and the person below, not the top of the board.
A move by someone else shows on that card as a name and a time, never as a
feed.

When you have gone today and lead, and someone accepted has not gone, the
button becomes a nudge. It uses the same once-a-day rule as the board. With no
live group, the end of the deck offers "Start a group".

## Surface

The Challenges tab gains a segmented control: **Mine** and **Groups**. That is
the entire navigation change. Matches, today reachable only from a Home card or a
deep link, move under Groups and become discoverable for the first time.

### Creating a group

The create screen stays a single screen with no wizard: **Who's in**, **What
counts**, **How long**, one button. Each row reuses `MatchCreateScreen`'s
existing tile pattern — `colors.accentSurface` fill and `colors.accent` border
when selected.

"Who's in" defaults to New group and is the only row that can be skipped
without a thought, since a first-time host has no crews and sees a single
tile.

Mode tiles are labelled in plain language, never by enum name:

| Mode | Tile label | Tile hint |
|------|-----------|-----------|
| `best_single` | Best set | Most in one go |
| `cumulative_total` | Total | Most added up |
| `days_completed` | Streak | Most days done |

Underneath, the existing `MATCH_RULE` line becomes a live sentence that rewrites
itself as the host picks — "Highest single set wins", "Every set adds up;
highest total when time runs out wins", "One point for each day you show up;
most days wins". That sentence is what keeps three options from feeling like
configuration. The host never has to decode a mode name, because the screen has
already told them what will happen.

Selecting a mode filters the window tiles to the legal set rather than showing
options that will be rejected.

### Reading the board

Group rows are divider list rows on `colors.background`, the same shape as a
leaderboard row: live/ended pip in `colors.accent` against
`colors.disabledText`, `fontSize.sm` title, `fontSize.xs` muted meta carrying
the mode and time remaining, and the score on the right. See "Visual
consistency" below for why this replaces the current per-row card.

The score is mode-dependent and so is the small label beneath it — `best`,
`total`, or `days`. That pairing is the whole mechanism by which the board
reflects the mode; there is no separate leaderboard layout per mode. The
podium block heights already measure against the leader, which holds for all three.

The board opens on the **podium** (`components/podium`): the top three on blocks
in the group's colour, as tall as their scores, with place numbers in the
display face. Only people with a score stand on it; before anyone scores, the
colour card keeps the board. Everyone else is a divider list below. Two people
have no list, so the page says who is ahead. Above the primary button, one line
says what takes the lead, or in a weekly round what today still asks of you
("8 more push-ups for today's point"). Standings rows use the body face. Under
`days_completed` the group takes the streak colour, so celebration never rides
on `warning`, and a window of 7 days or fewer draws your days as squares,
shown as "Your days" under the podium. Windows longer than 7 days have no dots.

Who has moved **today** is shown on the faces themselves, on the podium and in
the list: a tick for done, a bell for nudged, and "Done today" or "Not yet
today" under a name in the list. That is the whole accountability mechanic and
it is what we ship instead of a feed. Holding a face opens the photo.

- Tapping a filled member sends a **cheer**: one tap, accent flash, a light
  bounce, and a six-piece burst from that face. Light enough to send every
  day. A cheer you receive pulses their face, the same small burst, and a
  line such as "Ada cheered you", once. Why this is small, and when confetti
  is allowed at all: [`design-direction.md`](design-direction.md) Celebration.
- Tapping an empty member offers a **nudge**, capped at one per pair per day and
  idempotent on `(groupId, fromUserId, toUserId, day)`.

The primary button stays singular, and the mode decides what it says: **Do a
set** for `best_single` and `cumulative_total`, **Open today's challenge** for
`days_completed`. Before that it is **Share link** while the group is under cap,
and after settlement it is **Run it back**.

## Visual consistency

The matches screens drifted from the rest of the app. They read as a separate
product, and group work must not inherit that. Three concrete divergences, all
fixable without new design:

**Display-face inflation.** `apps/mobile/src/lib/fonts.ts` documents
`displayFontFamily` (Archivo Black) as reserved for hero moments — splash
wordmark, auth titles, streak and points numerals, celebration headlines. The
rest of the app honours that: `HomeScreen` uses it on `streakValue` and nothing
else, `PointsScreen` on `balanceValue` and nothing else. Matches applies it to
every screen title (`MatchCreateScreen`, `MatchJoinScreen`, `MatchBoardScreen`)
*and* to repeating row values — the count on every list row and every standings
row. A face used on every row stops being emphasis and starts being a typeface
choice, which is why the section feels foreign.

**Card-per-row instead of a divider list.** The two screens most analogous to a
group board already share one idiom: `LeaderboardScreen` and `ChallengesScreen`
both render rows directly on `colors.background`, separated by a
`StyleSheet.hairlineWidth` rule in `colors.border`, with the last divider
omitted. Matches instead wraps each item in its own `colors.surface` card at
`radii.md`. That is the soulless-card pattern the app otherwise avoids.

**Louder row type.** Challenge rows title at `fontSize.sm` regular with
`fontSize.xs` muted meta. Match rows title at `fontSize.md` semibold and add a
display-face numeral. Same information, two different volumes.

### Why it drifted

Matches built a private chrome kit — `MatchCard`, `MatchKicker`, `MatchChip`,
`MatchRankMark`, `MATCH_CARD_RADIUS` — instead of shared primitives, so nothing
pulled it back toward the app. `MATCH_CARD_RADIUS` is a local alias for
`radii.md`, a second name for an existing brand token. And `MatchRankMark`
already imports `podiumMedalColor` from the leaderboard, which is the proof that
these are the same surface wearing two different skins.

### Remedy

- Groups list and standings become divider lists on `colors.background`,
  matching leaderboard and challenges. Delete the per-row card.
- Reserve the display face for **one** numeral per screen — the member's own
  score on the board hero, the same role `streakValue` plays on Home. Screen
  titles take the standard title treatment; standings numbers become
  `fontSize.md` semibold in the body face.
- Row type scale matches `ChallengesScreen`: `fontSize.sm` title,
  `fontSize.xs` muted meta.
- Keep `MatchKicker`. The uppercase `fontSize.xs` / `letterSpacing: 0.6` label
  in accent or muted is already the shared idiom (`doNextTitle`, `upNextTitle`),
  so promote it to a shared `SectionKicker` rather than reinventing it.
- Promote the rank mark and `podium` helpers out of the leaderboard folder into
  shared chrome, and have leaderboard, challenges, and groups consume one row
  component instead of three near-copies.
- Drop `MATCH_CARD_RADIUS` and use `radii.md`.

Cards are not banned — they are for a single emphasised block per screen, like
the board's own-score hero or the create screen's rule card. They are not the
default container for a list item.

This cleanup lands in Phase 1, alongside the Challenges-tab segment, because
moving groups next to challenges is exactly when the mismatch becomes visible.

## Growth loop

Production invites are `https://beatset.tech/match/<token>`. Staging invites
are `https://stage.beatset.tech/match/<token>`. Each host must answer with
HTTP 200 and no redirect, because a redirected URL cannot be a universal or
app link. The path deliberately matches the app's `app/match/[token]` route,
so the universal link resolves with no extra linking config, and the same URL
is a real web page for anyone without the app.

The URL is built server-side from `WEBSITE_URL` and handed to clients as
`MatchBoard.inviteUrl`. No client composes an invite link, so a staging API
cannot mint a production one. The production binary claims only production
hosts; the staging binary claims only `stage.beatset.tech`
(`LINK_HOST` at prebuild).

The web page points at the store once those URLs are set, or at the waitlist
while the app is unlisted. A small script reads the token from the path and
offers "Open in the app" by custom scheme, which is the recovery path when a
link is opened inside a webview that swallows universal links. Prefer the
https link: `healthy://` cannot tell the two installs apart.

Association files are generated from environment values (`IOS_APP_ID`,
`ANDROID_PACKAGE_NAME`, `ANDROID_SHA256_CERT_FINGERPRINTS`). Unset means the
files claim nothing, so an unverifiable association degrades to the web page
rather than breaking the link. Never put both the store and friend app IDs on
the same host.

Group creation and joining stay free. The invite link is the acquisition loop;
gating it behind an entitlement would trade growth for a small amount of revenue.
Camera-counted sets inside a group share the same lifetime free quota as solo
and practice (two starts for non-members); walks in a group stay free.

Extend the existing challenge share card to group results — the end-of-season
recap is the most shareable artifact the app produces.

## Contract and data

Additive only. Store clients linger and `oasdiff` has to stay green.

- Contract: `cumulative_total` and `days_completed` on `matchScoringModeSchema`,
  `month` on `matchWindowSchema`, `scoringMode` on the create input (defaulting
  to `best_single` so older clients keep working), and a `refine` rejecting an
  illegal mode/window pair at the boundary.
- Prisma: two new `MatchScoringMode` values and an index on
  `user_challenges(userId, frequency, status, completedAt)` for consistency
  scoring. Cheers and nudges get their own table with a unique key when phase 3
  lands.
- Crews: `Crew` (owner, name, timestamps) and `CrewMember`
  (`@@unique([crewId, userId])`), plus a nullable `crewId` on `matches` so a
  contest records where its roster came from. `MatchParticipant` gains a
  nullable `acceptedAt` for the seated-pending state; existing rows backfill to
  their `joinedAt`, so nothing already played changes meaning.
- Create input gains an optional `crewId`. Crew endpoints stay to four: list,
  save from a finished contest, rename, leave.
- Settlement stays lazy-on-read (`settleIfDue`). No background job is introduced.

### Renaming the score field

`MatchStanding.bestCount`, `MatchBoard.yourBestCount`, and
`MatchListItem.yourBestCount` are all named for the one mode that existed when
they were written. Under three modes the name is wrong two thirds of the time.

Add `score` alongside each of them and keep the old field populated with the
same value, so clients already in the store keep working and read a sensible
number for `best_single` groups. Mark the old fields deprecated in the contract,
and drop them once store telemetry shows the old builds are gone. Do not rename
in place — `oasdiff` must stay green.

The unit a score is counted in is derived from `scoringMode` on the client. It
is not a separate field; two sources of truth for the same fact is how the board
starts disagreeing with itself.

User-facing copy moves from "Match" to "Group" in this work. The `matches` module
and tables keep their names until a separate mechanical rename, so the feature
diff stays reviewable.

## Phases

| Phase | Scope |
|-------|-------|
| 0 | ✅ `https` invite links, app links config, website invite page, copy rename |
| 1 | ✅ All three scoring modes, Challenges-tab segment, chrome cleanup onto shared divider lists |
| 2 | ✅ Crews — save from a result, select at create, seated-pending, leave |
| 3 | Cheers, nudges, notification budget, recap share card |
| 4 | More metrics (steps, walk distance), possibly `team_total`; handles only if link sharing proves insufficient |

## Finish and share

The finish screen has one job: **send the set**. Motivation peaks the moment
the count lands; every control that is not sending gets out of the way. The
same destination language applies to every shareable moment — a set, a day, a
card, or an invite — not only proof finish.

- **Artifact on screen.** Every destination sends the thing in front:
  `video` (full clip; Status / Instagram / WhatsApp / Messages prefer the ≤15s social cut),
  `image` (the visible deck poster), or `link` (caption + invite URL). A
  caption may ride with a file; it never replaces the file. Text deep links
  (`whatsapp://`, `sms:`, `twitter://`) are only for `link`. Never wait on an
  upload before the sheet or file handoff.
- **In-place row vs sheet.** When the foot job is sharing, use the destination
  row on the screen. When Share is an icon or a post-create handoff, open
  `ShareDestinationSheet` with the same destinations.
- **Set share with a clip.** Any set share that has a clip (clip finish and
  `/challenge/share`) uses the same video ↔ poster pager. Destinations →
  optional board switch on finish → top X. Colour swatches only on the poster
  page. No audience toggle, Save to Photos, Discard, Send clip, or Not now on
  finish. The verification code stays burned into the video.
- **On the group board.** Inside a group contest this is a switch, default on.
  Leaving via X with it on posts the clip (`postedToGroupAt`). Each set may
  post its own clip. It is not a primary button and not a verb the person has
  to learn.
- **Who can check the code** is chosen when proof recording is first turned
  on, and changeable later in History / Settings — not on the finish foot.
- **A mate's clip** is reached from their standing: open their sets in this
  contest, and play only those posted to the group. The board itself does not
  grow a clip list or a feed.
- **Social video.** Hard ceiling 1080×1920, H.264, 30 fps, 3 Mbps (server env
  may only tighten — never 4K). Stories, Status, WhatsApp, and Messages prefer
  a cut of at most 15 seconds when one exists. The full clip stays what the
  group watches and what X / More send. The ceiling exists so a short set
  stays small enough to send in a chat. A fatter encode looks sharper on the
  phone and then fails, or crawls, in the place the share is meant to go.

## Proof clips

An opt-in recording of a camera-counted set (solo or group). The clip burns in
the Beatset mark, a server-issued verification code with the date, and a large
live rep count. No activity label or verify URL in-frame. The footage shows
the move. The code is the proof, and it is enough to check the set, so the
chip on the camera and the burn-in stay to the code. Extra chrome on the
video competes with the body and with the count.

A contest camera needs the score to beat, and a daily camera needs the
person's previous best, or the set cannot celebrate passing either. Those
facts are loaded for the set. They are not guessed from the HUD. The board
loads cheers the viewer received today, so a cheer can land once; without
that field the board only knows cheers the viewer sent.

**Who can watch** is a consent setting with two values: *Anyone with the code*
and *Only me*. Asked once when proof recording is first turned on, overridable
per set on the finish screen, and changeable later from History or Settings.
**Send** hands the video file to another app; it is not the same as who can
watch. **On the group board** (default-on switch on a group finish) is the only
action that sets `postedToGroupAt`.

*Anyone with the code* uploads as soon as the set is saved on the phone, so the
code becomes checkable without sending. *Only me* never uploads unless the
person posts to the group or switches the audience to Anyone. **Send** still
hands the file to another app; it is not what makes the code work. Cloud copies
live in Cloudflare R2 and expire (30 days after last share/view for solo, 30
days after the contest ends for groups, hard cap 90 days). After expiry the
hash, count and timestamps remain so the code can still verify that the set
happened.

Verify-by-code returns one of: checks out, kept private, not uploaded yet, or
removed — never a name or groups. Report and block ship with the feature.
**Remove from Beatset** (History) marks the clip removed; the hourly sweep
deletes the stored file.

## Not building

A follow graph, an activity feed, comments, public or discoverable groups, or a
photo gallery / media feed inside groups. Proof clips attach to sets and are
reached from a member's standing, not a feed. No crew page, crew feed, or crew
chat — the three additions that would quietly turn an address-book entry into a
club. No searchable user directory. Recorded here so they do not creep back in
as "small additions".
