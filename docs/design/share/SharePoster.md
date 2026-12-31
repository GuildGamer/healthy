# SharePoster

Every exported image is one idea said loudly: one or two flat colours, one hero (a number, a title or your place) and one line that dares the group.

**The family**

| Card | Scene | Words |
|---|---|---|
| **A finish: ticket** (`TicketCard`) | The default for every finish. A cream ticket, tilted, on a page of one loud colour, with a bite out of each side where it tears. **A new best prints on gold** and its foot carries the old number. | the number, what it was, "Admits one challenger" or "New best. It was 31." |
| **A finish: stickers** (`StickerCard`) | The number and the unit as die-cut stickers with a thick cream edge, a burst and the wordmark plate. A walk adds a small map; a new best adds the old number struck out. Two matched colours at a time. | the number, the unit, "Beat that" / "New best" |
| **A finish: front page** (`FrontPageCard`) | Newsprint, the wordmark as masthead, one block of colour with the number in it. | the unit, then one dare: "Told you so.", "Floor is fine.", "31 is old news." |
| **One stat** (`metricCardContent`) | The same three cards for one activity over a week, a month or all time. It opens on that activity's colours. The burst says which days; one plate carries the best day. A plank is a time, and minutes past an hour. | "push-ups" · "This week. Best day 80" · "In one week." |
| **Recap** (`recapCardContent`) | The same three cards for a week, month or year. Days active is the number. The stickers add the two things you did most, as tags in their activity colours. Opens on pink, so it never reads as one activity. | "days active" · "December. 1.2k push-ups" · "In December." |
| **Day done** (`dayCardContent`) | The same ticket, stickers and front page as a finish, for the whole day. The streak is the number; before there is one, how many you finished. The day's cards sit on the ticket and the stickers as little cards in their activity colours, four at most, the front one ticked. Never points. | "weeks running" · "2 of 2 done, Thursday" · "Day cleared." |
| **Your place** (`PlaceShareCard`) | The ending's own scene: **you in the middle on your block**, the person ahead taller on your left, the one behind lower on your right. A winner has second and third instead. Dark page, your block in the bright tone. | the ending's headline ("24 off the top.", "Won it by 12.") and your score. It names you and nobody else; others show as a photo or initials. |
| **Accolade** (`AccoladeShareCard`) | The title in Archivo Black, and your block carrying the proof ("40 in 31 seconds"). Comeback King climbs from a small block to a big one. **No badge art.** The colours are turned over: bright page, dark block, so it never reads as the place card. A dark ring keeps your face apart from the page. | "Comeback King", "Set beast" |
| **Your weeks** (`WeekPodiumShareCard`) | At the end of a contest played in weeks: every week in a row, a block where you made the podium (first is tallest), a dashed space where you did not, your face on the best one. The accolade card's colours. One card however many weeks. A long contest draws four weeks: your best, and their neighbours. | "Won week 2.", "3rd in week 4.", "Three podiums." |
| **Invite preview** | Square, full-bleed walk green. The goat gives a cocky thumbs-up from the bottom-right, bleeding off the bottom edge. | "Nurul did 40 push-ups." · **"Think you can beat that?"** in `accent` |
| **Gym photo** (`GymPhotoShareCard`) | Unchanged: the photo is the card (see Photography). It may carry the earned sticker in a corner; no goat over a person. | |
| **Badge unlock** (`BadgeUnlockShare`) | Full-bleed group colour, 18 flat rays, four white sparkles, and the badge as a tilted die-cut sticker. Gold level turns the whole image gold. Tall 9:16 for Instagram and Status; chat 4:5 everywhere else. | badge name in Archivo Black, then the unlock or share line, then the wordmark |
| **Badge card** (`BadgeCardShare`) | Night page, a tilted collectible card with a metal frame, the group's panel and bands, the sticker badge, and three stats at most. Same two sizes as the unlock. | the share line, then `Best` / `Won`, `Earned`, `Owner`, then **"Think you can beat that?"** |

**Picking one after a set, a finished day, a stat or a recap** (`SetSharePager`)

- Heading, one card in front with the next one showing at the side, the three names, six colours, Share, Not now. Nothing else.
- The ticket always leads the cards. A clip or a gym selfie comes before it, because you just made it.
- Each card keeps its own colour. The activity decides which colour it opens on (`activity-cards/card-colors.ts`), so no two activities look the same by default.
- The dare changes with the day and stays put for a finish, so opening an old set shows the same page.
- **A walk never shows where it began or ended:** 150 m around both ends is left off the map, and a walk too short for that has no map (`shareableRoute`).
- A check-in has no number. It says "Done" or "Logged" and what it was, never a reading.
- Outlined lettering is drawn from the font's own shapes (`lettering-glyphs.ts`), so it fits any number and looks the same on both phones.

**Rules**

- 4:5 at 300 x 375 (invite 1:1), 24 side padding, exported 1080 wide with square corners; preview corners 26.
- Fill: the activity's night deep colour, whatever the viewer's mode. Ink `deck-text` / `deck-subtext`.
- Top: label and period (`tag`, 11, uppercase). Foot: hairline, the white **wordmark** (15 tall) and one short meta line.
- **One star:** the goat is the only character and there is one of him per card. One hero numeral at most.
- **Big counts are short on anything you share:** from 1,000 they read as 5.9k, always rounded down (`compactCount`). Screens inside the app keep the exact number.
- **Stickers on a card carry words, not the goat** (New PB, 1st, a streak count), because the goat is already in the scene. The honor card is the exception: there the sticker *is* the scene, so its goat is the only one.
- The goat stays whole inside the image (it is exported). He may bleed off the bottom edge on the invite only. Poses: flex (Proud), victory jump (Joy), thumbs-up (Cool), from Assets › Mascot. Never use a workout frame (jumping jacks) as a celebration: it reads as exercise.
- Words follow the Voice: specific, a wink, no em dashes. "N days running" only from day two.
- Code: `challenges/activity-cards/`, `home/day-share.ts`, `progress/progress-cards.ts`, `PlaceShareCard`, `AccoladeShareCard`, `GymPhotoShareCard` (to be rebuilt to this; see Decisions and follow-ups).

**Building previews:** prefix every class (`sp-…`). The design system page puts theme classes such as `day` on the page, so a bare `.day` rule matches everything.
