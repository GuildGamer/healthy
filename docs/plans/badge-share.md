# Badge share image: build plan

A handoff, like `docs/plans/badge-page.md`. The design is done; this is how to build it here.
Read `AGENTS.md` and the rules it lists first (`01-agent-discipline`, `05-testing`, `06-mobile`, `10-typescript`).

**Scope:** the image made by `/badges/share`. Mobile only: no API or contract change. The badge page, the announcement's animation, the badge book and every other share card stay as they are.

**The idea:** two images for two moments.

- **Unlock**, shared from the announcement, right after you earn the badge. Big badge, light rays.
- **Card**, shared later from the badge page. A collectible card with your best, the date and your name.

## Sources of truth

Pictures are in `docs/design/badges/share/`: `unlock-*.png` and `card-*.png` at 540 x 960, and `*-chat.png` at 540 x 675. Names, dates and scores in them are samples. They are references, not assets: draw everything with the app's own badge art, fonts and wordmark. Where a picture and this page disagree, this page wins. Ask before inventing anything neither shows.

All measurements below are in picture units (540 wide). **Halve them for the app:** the design size is 270 x 480 (tall) and 270 x 337.5 (chat). Keep one scale factor, `width / 540`, as `BadgeShareCard` does today.

## Which image, which size

- Add an optional `moment` route param to `/badges/share`: `unlock` or `card`. Missing or unknown means `card`, so the badge page needs no change. `BadgeAnnouncementScreen` passes `unlock`.
- **Tall, 9:16:** Instagram and Status. **Chat, 4:5:** everything else, and the on-screen preview.
- Today one image is captured before the destination is picked. Capture both: park a second off-screen twin, and add an optional `storyPosterUri` to the image artifact in `share-destination.ts`. Instagram and Status use it when present, the way `socialClipUri` already works for video. Other screens do not pass it and must behave exactly as now.
- If the tall capture fails, fall back to the chat image. Never block the share.
- Exports stay 1080 wide with square corners. The chat twin is 270 x 337.5, so the chat PNG is still 1080 x 1350.
- The image looks the same in day and night mode.

## The sticker badge

Both images use the badge with a thick white edge, like a die-cut sticker.

- Add an opt-in to `badgeSvg` and `Badge` (for example `sticker`). Every other use must draw exactly as it does now.
- Behind the badge, in white: `hex(41)` and `hex(41, 50, 55)`, stroke 21, round joins.
- Grow the drawing by 9.3 on every side for the white edge: viewBox `-9.3 -11.3 118.6 124.6`. Widths below are for this larger box.
- **No number on the badge.** The threshold (75) beside the real score (82) is confusing. The art then takes its no-number position and size, as it already does.
- Leave out the ground ellipse and the shine.
- It has a soft drop shadow. If a blurred shadow does not survive the capture on Android, draw two or three faint offset copies of the silhouette instead. Check the exported PNG, not only the screen.

## Unlock

|                      | Tall (540 x 960)                        | Chat (540 x 675)  |
| -------------------- | --------------------------------------- | ----------------- |
| Rays, centre         | 270, 364                                | 270, 252          |
| Sticker badge, width | 500                                     | 372               |
| Badge tilt           | -5deg                                   | -5deg             |
| Text block, top      | 626 (two-line name), 648 (one line)     | 462               |
| Name, Archivo Black  | 66 / 62, two lines; 78 / 73 on one line | 50 / 47, one line |
| Line under it        | 25 / 32 semibold, 12 below              | the same          |
| Wordmark             | 28 tall, 14 below                       | the same          |

- 18 rays from the centre out past the edges, each 10deg wide with a 10deg gap. Flat colour, no gradient.
- Four white four-point sparkles (x, y, radius). Tall: `74,172,26`, `478,216,18`, `494,536,28`, `52,536,15`. Chat: `70,110,22`, `470,130,16`, `484,366,24`, `62,372,13`.
- Tall names of 9 characters or fewer stay on one line. Longer ones break at the space that makes the two lines most even ("Long way / round"), never at a hyphen. Shrink to fit 476 wide.
- **Gold** level: the whole image turns gold and all text and the wordmark turn `#0B1220`. Everything else has white text.

## Card

|                              | Tall                               | Chat                                    |
| ---------------------------- | ---------------------------------- | --------------------------------------- |
| Background                   | `#0B1220`                          | `#0B1220`                               |
| Card (436 x 626), left / top | 52 / 98                            | 52 / 26, scaled 0.8 from its top centre |
| Tilt                         | -3.5deg                            | -3.5deg                                 |
| "Think you can beat that?"   | top 756, 26 / 32 semibold, centred | top 552, 25 / 32                        |
| Wordmark, 28 tall, centred   | top 800                            | top 594                                 |

Inside the card, at full size:

- Frame: 12 thick, corners 36, a metal gradient at 150deg. Panel: 412 x 602, corners 26, with two lighter diagonal bands (paths `M-40 420L300 -40H380L-40 540Z` and `M60 640L470 80V180L130 640Z`).
- Name: left 24, top 20, 30 / 36 bold, one line, shrink to fit beside the chip.
- Chip: right 20, top 24, 30 tall, 13 side padding, 16 bold, `#0B1220` text. Says Bronze, Silver, Gold, Streak, Contest, Hidden or Limited. Fill `#F0B98A` for bronze, `#FFD45C` for gold, `#E9EDF2` for the rest.
- Sticker badge: 340 wide, left 36, top 74, no tilt of its own.
- Line: left and right 24, top 452, 24 / 30 semibold. One line, shrink to fit (down to 75%).
- Rule at top 498: 2 thick, white at 22%. Stats 16 below it, spread across the width: label 17 / 22 medium, white at 84%; value 26 / 30 bold.

**Frame gradient** (0%, 38%, 62%, 100%)

| Frame   | Colours                                 |
| ------- | --------------------------------------- |
| Bronze  | `#F6CFA8` `#D48A4E` `#96542A` `#E8AE7C` |
| Silver  | `#FFFFFF` `#C9D1DC` `#8E99A8` `#E6EBF2` |
| Gold    | `#FFF0B8` `#FFC93C` `#D98A0E` `#FFDD78` |
| Contest | `#BBD6FF` `#4C90FF` `#1D55B4` `#8DB9FF` |
| Hidden  | `#FFD0E6` `#EE5CA6` `#A32C6B` `#FFA3CE` |
| Limited | `#B4F3EA` `#1FC2AF` `#0C7468` `#7FE3D6` |

Year one has no level: use the gold frame, with a "Streak" chip filled `#E9EDF2`, and keep its unlock amber.

## Colour

By the badge's group. Long way round is green although its group is strength, the same exception the badge face already makes.

| Group          | Unlock background | Unlock rays | Card panel  | Card bands  |
| -------------- | ----------------- | ----------- | ----------- | ----------- |
| Strength       | `#3A2A86`         | `#4A37A6`   | `#5B40C8`   | `#6B52D6`   |
| Long way round | `#14602F`         | `#1A7039`   | `#17703A`   | `#24803F`   |
| Runs           | `#8A3F0A`         | `#A04D10`   | `#A9500F`   | `#BA6120`   |
| Contests       | `#143C86`         | `#1C4C9F`   | `#1B56BC`   | `#2C68CF`   |
| Hidden         | `#7A1B4E`         | `#91265F`   | `#A02C6B`   | `#B13D7C`   |
| Limited        | `#0B5C54`         | `#0F6E65`   | `#0E7067`   | `#188077`   |
| Any gold level | `#F2A51C`         | `#FFBE36`   | its group's | its group's |

Keep these in one constants file in `components/badges`.

## Words

New strings go in `components/badges/constants`. No em dashes. Keep the caption that travels with the image as it is.

**Ladder badges, unlock line**

| Unit    | Line                                    |
| ------- | --------------------------------------- |
| reps    | `82 in one set. Silver unlocked.`       |
| seconds | `2:12 in one hold. Bronze unlocked.`    |
| metres  | `12.4 km in one walk. Bronze unlocked.` |
| days    | `60 days straight. Silver unlocked.`    |

**Ladder badges, card:** the badge's own `story`, then three stats: `Best set` / `Best hold` / `Best walk` / `Best run` (a number, `2:12`, `12.4 km`, `60 days`), `Earned`, `Owner`.

**Everything else:** the same line on both images. The badge's `story` is written to the owner, or reads as an instruction, so these get a line written for sharing. Do not change `story` in the contract.

| Badge                                          | Line                               |
| ---------------------------------------------- | ---------------------------------- |
| Champion                                       | `Top of the board.`                |
| Comeback                                       | `Last at halfway. Won anyway.`     |
| Photo finish                                   | `Won by a hair.`                   |
| Fastest set                                    | `Fastest set in the contest.`      |
| Best set                                       | `Biggest set in the contest.`      |
| Biggest day                                    | `Biggest day of the contest.`      |
| Iron week                                      | `Seven days. Played every one.`    |
| Squad up                                       | `I hosted. Five or more finished.` |
| Early bird                                     | `Ten sets before the city woke.`   |
| After dark                                     | `Ten sets after dark.`             |
| Giant slayer                                   | `They had double my best. I won.`  |
| Last-minute                                    | `Took first in the final hour.`    |
| Limited                                        | its `howToEarn`, with a full stop  |
| Year one, Run it back, Perfect week, Double up | their own `story`                  |

Card stats for these: `Earned` and `Owner`. A repeatable badge also gets `Won` first: `Once`, or `3 times`.

**Where the values come from** (`badges.detail`, already loaded by the share screen)

- **Best:** `best` when the shared level is the level held now and `best` is at least that level's threshold. Otherwise that level's threshold. This stops "82 in one set. Bronze unlocked." when two levels were earned at once.
- **Earned:** the shared level's `earnedAt` in `ladder`, else the badge's `earnedAt`. Use `formatShortDay`; add the year when it is not this year.
- **Owner:** the first name, with `firstNameFrom`. Never the surname. If it comes back empty, leave the stat out.
- Hold the preview and the Share button until the detail has loaded, so a half-filled image can never be sent. If it fails, share with the threshold and no `Earned` stat.
- No rarity on either image: it is hidden until 1,000 members are active.

## Files

- `BadgeShareCard.tsx`: replace with the two images, one component each, plus the shared sticker badge.
- `BadgeShareScreen.tsx`, `app/badges/share.tsx`: the `moment` param, the second twin, the loaded state. Keep the testIDs.
- `BadgeAnnouncementScreen.tsx`: pass `moment: 'unlock'`. Nothing else.
- `badge-svg.ts`, `Badge.tsx`: the sticker opt-in.
- `share-destination.ts`: `storyPosterUri`.
- A pure module for the words, stats and colours, with its own test.
- Delete what nothing imports any more.
- `docs/design/share/SharePoster.md`: add the badge's two images to the family table.

If the new badge page (`docs/plans/badge-page.md`) has already landed, both touch `badge-svg.ts` and `Badge.tsx`. Keep both changes.

## Done when

- [ ] Every picture is matched, side by side, at both sizes.
- [ ] The real exported PNGs were opened and checked on iOS and Android: 1080 x 1920 to Instagram and Status, 1080 x 1350 elsewhere. Fonts, shadow, tilt and rays all survive.
- [ ] Every badge in the catalogue was rendered in both images; no text is cut off or overlaps, including `No-skip November`, `Last-minute` and a 12-letter name.
- [ ] Other share cards export exactly as before.
- [ ] Unit tests: lines for all four units and every badge without a ladder; best against threshold, including two levels at once; `Once` and `3 times`; an empty first name; which image each destination gets, and the fallback.
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
- [ ] The PR has screenshots beside these pictures.

Open one PR into `dev` from a branch named `badge-share`. Do not merge it: Steven reviews it against the design first.
