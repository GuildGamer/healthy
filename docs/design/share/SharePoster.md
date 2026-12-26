# SharePoster

Every exported image is a little scene, built from the creative direction: one activity colour, the goat as the star in a pose that fits the moment, a sticker slapped on when one was earned, one line that dares the group.

**The family**

| Card | Scene | Words |
|---|---|---|
| **A set** (`SharePosterCard`) | The big numeral (`deck-numeral`, 132) is a thing: the goat **stands on top of it**, flexing, with a contact shadow under each shoe and none hanging off the numeral's edge. What this set earned is slapped on over the numeral's right edge as a **word sticker** ("New PB"), tilted about 10°. | unit line, then **"Think you can beat that?"** |
| **Day done** (`DayShareCard`) | The four cards you played, fanned out in their tone colours with white edges, each with a done tick, and the goat in his **victory jump** in front of them: fists punched up, knees tucked. No shadow: nothing is below him but the air in front of the cards. | **"Cleared the deck."** · "4 of 4 played · 12 days running" |
| **Group result** (`GroupRecapCard`) | The board as **pillars** in the contest tone: height is the score, the person's initials or photo on top, rank in the pillar. People are never drawn as characters. Pillars are solid so the rank and score stay readable. A **1st** sticker is slapped on the lower part of the winner's pillar, never over the face or rank. The goat does his victory jump beside them, well clear of the pillars' baseline, with a small faint shadow on that baseline. | **"Ada took the top spot."** |
| **Honor** (`HonorShareCard`) | The honor **is a sticker**: the hero of the card, about 180 wide, tilted like it was just stuck on. | the honor's name in Archivo Black, then name and proof |
| **Invite preview** | Square, full-bleed walk green. The goat gives a cocky thumbs-up from the bottom-right, bleeding off the bottom edge. | "Nurul did 40 push-ups." · **"Think you can beat that?"** in `accent` |
| **Gym photo** (`GymPhotoShareCard`) | Unchanged: the photo is the card (see Photography). It may carry the earned sticker in a corner; no goat over a person. | |
| **Badge unlock** (`BadgeUnlockShare`) | Full-bleed group colour, 18 flat rays, four white sparkles, and the badge as a tilted die-cut sticker. Gold level turns the whole image gold. Tall 9:16 for Instagram and Status; chat 4:5 everywhere else. | badge name in Archivo Black, then the unlock or share line, then the wordmark |
| **Badge card** (`BadgeCardShare`) | Night page, a tilted collectible card with a metal frame, the group's panel and bands, the sticker badge, and three stats at most. Same two sizes as the unlock. | the share line, then `Best` / `Won`, `Earned`, `Owner`, then **"Think you can beat that?"** |

**Rules**

- 4:5 at 300 x 375 (invite 1:1), 24 side padding, exported 1080 wide with square corners; preview corners 26.
- Fill: the activity's night deep colour, whatever the viewer's mode. Ink `deck-text` / `deck-subtext`.
- Top: label and period (`tag`, 11, uppercase). Foot: hairline, the white **wordmark** (15 tall) and one short meta line.
- **One star:** the goat is the only character and there is one of him per card. One hero numeral at most.
- **Stickers on a card carry words, not the goat** (New PB, 1st, a streak count), because the goat is already in the scene. The honor card is the exception: there the sticker *is* the scene, so its goat is the only one.
- The goat stays whole inside the image (it is exported). He may bleed off the bottom edge on the invite only. Poses: flex (Proud), victory jump (Joy), thumbs-up (Cool), from Assets › Mascot. Never use a workout frame (jumping jacks) as a celebration: it reads as exercise.
- Words follow the Voice: specific, a wink, no em dashes. "N days running" only from day two.
- Code: `SharePosterCard`, `DayShareCard`, `GroupRecapCard`, `HonorShareCard`, `GymPhotoShareCard` (to be rebuilt to this; see Decisions and follow-ups).

**Building previews:** prefix every class (`sp-…`). The design system page puts theme classes such as `day` on the page, so a bare `.day` rule matches everything.
