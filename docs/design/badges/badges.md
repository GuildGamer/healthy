# Badges

> **Update 24 Dec 2026: badges, harder rules, new look.** This page is the older sticker spec, renamed. Where it disagrees with this note, this note wins.
>
> - **Name:** badges, everywhere (app copy, API `/badges`, database tables `badge_*`).
> - **Look:** one chunky hexagon for the whole set, no goat. A thick rim with a lit top edge and a deep bottom edge, a glowing face in the group colour (Strength `#8C6BFF`, Runs `#FF9F1C`, Contests `#2F7CF6`, Hidden `#E5489B`, Limited `#14B8A6`; Long way round `#22C55E`), an illustrated object, and the number in Archivo Black when there is one. Ladders change the rim metal: bronze, silver, gold. Locked is grey with the bronze target; hidden is a dark hexagon with "?". Art source: `art/illustrations.js`; regenerate the app module with `node docs/design/badges/tools/generate-art.mjs`.
> - **Rules:** Firsts are cut (First rep, In the game, Got 'em) and so is First score. Squad up is a contest badge: host a contest that 5 or more people finish. Ladders: push-ups 40/75/100, squats 50/100/200, plank 2/3/5 min, burpees 25/40/60, sit-ups 30/60/100, jumping jacks 150/250/400, mountain climbers 100/150/200, lunges 30/60/100, walk 10/15/21 km, On a run 30/60/100 days. Early bird and After dark need 10 sets at that hour. Champion and Biggest day only count in contests of 4 or more. 26 badges plus one limited a month. Held badges are never taken away.
> - **Where they live:** a Badges card on You under your week (newest five and your count) opens the collection; a badge opens a sheet you swipe through. The moment you earn one is still Hand it over.


Every badge in Beatset is a die-cut badge (see the Badge component). They are **hard to earn and worth bragging about**, with a small on-ramp so a new member's book is never empty for long. Decided 22 Dec 2026: monthly limited editions **yes**, rarity percentages **yes**.

## Principles

- **Scarce on purpose.** If everyone has one, nobody values it. No badges for signing up, opening the app or setting a profile picture.
- **Proof or it didn't happen.** Strength badges count camera-counted sets only. Walks count GPS walks.
- **One badge per idea.** A number ladder is one badge whose rim upgrades: **bronze, silver, gold**. The book stays small; the badge grows.
- **Repeatable honors show a count.** "Champion ×4" is a brag in itself.
- **Some find you.** Hidden badges are not listed until earned; the book shows them as "?" silhouettes.
- **Rarity is shown.** Every badge shows the share of active members who hold it (see Rarity).

## Tiers

| Tier | Feels like | Target | Ring colour on the detail page |
|---|---|---|---|
| **On-ramp** | Your first real wins | Most members in their first week | none |
| **Earned** | Steady work | 2 or 3 in a good month | bronze, then silver |
| **Rare** | Serious effort | under 5% of active members | gold |
| **Hidden** | The app noticed | surprise | violet |
| **Limited** | You were there | only that month | the month's colour |

## The catalogue (30 at launch)

### On-ramp · 4

| Badge | Story line | How to earn | Goat |
|---|---|---|---|
| **First rep** | The camera saw it. It counts. | Finish your first camera-counted set | Thumbs-up, Cool |
| **In the game** | You showed up and stayed. | Finish your first contest (be on the board when it ends) | Victory jump |
| **Got 'em** | Somebody just got passed. | Pass someone on a contest board for the first time | Flex, Proud |
| **Squad up** | You brought the group. | Start a contest that 3 or more people join | Victory jump |

### Strength ladders · 9 (bronze / silver / gold, all unbroken, in one set)

| Badge | Story line | Bronze | Silver | Gold | Goat |
|---|---|---|---|---|---|
| **Push-up power** | Chest to the floor, every one. | 25 | 50 | 100 push-ups | Push-up, top, beaming |
| **Leg day** | Hips back, all the way down. | 50 | 100 | 200 squats | Squat, bottom, determined |
| **Iron plank** | Didn't let the hips sag. | 1 min | 2 min | 5 min plank | Plank, gritted |
| **No breaks** | The hardest move, on repeat. | 15 | 30 | 60 burpees | Burpee jump |
| **Core memory** | Curl up, lower slow. | 30 | 60 | 100 sit-ups | Sit-up, top |
| **Star jumper** | Out, in, keep the rhythm. | 50 | 100 | 250 jumping jacks | Jumping jack, arms up |
| **Summit** | Knees driving, no pause. | 50 | 100 | 200 mountain climbers | Mountain climber |
| **Long stride** | Left, right, all the way down. | 30 | 60 | 100 lunges | Lunge, low |
| **Long way round** | One walk, no shortcuts. | 5 km | 10 km | 21 km in one walk | Walking |

Gold on any ladder is Rare. The rims are drawn on the same badge; the bronze badge is never thrown away.

### Runs · 2

| Badge | Story line | How to earn | Tier | Goat |
|---|---|---|---|---|
| **On a run** | Day after day after day. | 7 / 30 / 100 days running (bronze / silver / gold) | Earned → Rare | Victory jump |
| **Year one** | 365 days. Not one missed. | 365 days running | Rare (the rarest permanent badge) | Flex, Proud, gold badge |

### Contest honors · 8 (repeatable, shows a count)

These already exist in the app as group honors; they become badges.

| Badge | How to earn | Goat |
|---|---|---|
| **Champion** | Top spot when a contest ends | Victory jump with crown badge |
| **Comeback** | Win after being last at the halfway point | Flex |
| **Photo finish** | Win by the smallest margin on the board | Shook, then grin |
| **Fastest set** | Fastest completed set in a contest | Mid-move blur |
| **Best set** | Highest single set in a contest | Flex |
| **Biggest day** | Most in one day of a contest | Victory jump |
| **First score** | First on the board after a contest starts | Thumbs-up |
| **Iron week** | Played every day of a 7-day contest | Plank |

### Hidden · 7 (not listed until earned)

| Badge | Story line | How to earn | Goat |
|---|---|---|---|
| **Early bird** | Before the city woke up. | A set before 6:00 | Sleepy eyes, still going |
| **After dark** | Set off after the streetlights came on. | A set after 22:00 | Sleepy eyes |
| **Giant slayer** | They had double your best. You won anyway. | Beat someone whose best was at least twice yours, in a contest | Flex, Proud |
| **Last-minute** | Top spot in the final hour. | Take first place in a contest's last 60 minutes and keep it | Shout |
| **Run it back** | Same rival, different result. | Win a rematch you lost | Victory jump |
| **Perfect week** | Every card, every day. | Clear the whole deck 7 days in a row | Victory jump |
| **Double up** | Two personal bests, one day. | New personal best in two activities on the same day | Flex |

### Limited editions · one a month

Earnable only in their month, then gone for good. The book shows them in a "Limited" row with the month; an unearned one becomes "Gone · Jan 2027". Examples for the first year:

| Month | Badge | How to earn |
|---|---|---|
| Jan | **Fresh start** | 20 sets in January |
| Feb | **Heart work** | Play 14 days in February |
| Mar | **March on** | Walk 50 km in March |
| Apr | **Core April** | 1,000 sit-ups in April |
| May | **Squad May** | Finish 3 contests in May |
| Jun | **Halfway** | 30-day run ending in June |
| Jul | **Heat check** | A set every day for 10 days in July |
| Aug | **Plank August** | 30 minutes of plank in August |
| Sep | **Back at it** | 25 sets in September |
| Oct | **Burpee October** | 500 burpees in October |
| Nov | **No-skip November** | A set every day of November |
| Dec | **December 100** | 100 push-ups in one day in December |

Seasonal and cultural moments (Ramadan, Eid, Easter) can replace a month's badge when they fall in it; the rule must work for someone fasting (one set a day, any time).

## Rarity

- Each badge shows the share of **active members** (played in the last 30 days) who hold it, once there are at least 1,000 active members. Before that it shows only the tier.
- Bands, with the label people see: **Common** over 25%, **Uncommon** 5 to 25%, **Rare** 1 to 5%, **Legendary** under 1%.
- Targets are checked every month. If a Rare badge drifts above 5%, the next season's version gets harder; an already-earned badge never changes.

## Where badges live

1. **The moment you earn one:** the announcement, "Hand it over" (below). Never a quiet toast.
2. **The badge book** on the You tab: every badge that exists, earned or not.
3. **Next to your name in groups:** you pin one badge; it is the first thing friends see.
4. **Share cards:** as a word badge ("New PB", "100 days", "1st").
5. **The group honors board:** who holds which honor this contest.

## The announcement: Hand it over

Chosen 22 Dec 2026 from three previews (jump and turn, hand it over, mat delivery). Preview: [Badge earned · Hand it over](https://claude.ai/artifact/C1zrDc35a4uKSsq3rSuxXR).

**The idea:** the goat hands you the badge and it slaps onto the deck card of the set that earned it. The card is the place: your work, with the reward stuck on it.

**Beats** (128 BPM, one beat 469 ms):

| Beat | What happens | Feel |
|---|---|---|
| 0–0.6 | The activity's deck card deals up from below, empty | `pop spring` |
| 0.3–1.05 | The goat hops in from the bottom edge (Joy), the badge held over his head, gloves on its bottom edge with the backs of the hands showing | |
| 1.05–1.6 | Lands with a squash, shows it off with a small wiggle | |
| 1.6–2.05 | Dips (Focus), then throws (Shout), arms snapping up | |
| 2.05–2.6 | The badge spins once toward you, growing; its shadow is big and soft while it flies | |
| 2.6 | **Slap** onto the card's top-right corner, tilted 8°: overshoot and settle, the shadow snaps small and tight. Full confetti burst from the badge, mint and the activity tone, under a second | **Milestone** haptic: Medium, then Success half a beat later |
| 2.05–3.25 | A wink and a thumbs-up as he drops out below the screen. He does not come back: the badge carries the goat now | |
| 2.95 + | The card fills in, 117 ms apart; the rarity numeral counts down from 100% to its figure, slowing as it lands; the shine sweeps the badge every 3.75 s | |

**The card** (a dealt deck card, 328 × 456, radius 30; activity fill at night, white with the 6 px tone rail by day):

- Eyebrow: activity glyph and name in the tone ("Push-ups").
- The ladder: three 26 px discs, bronze, silver, gold with ticks for levels held; the level just earned has a gold ring, its number in text colour.
- Title: the badge's name, system sans semibold 30, tracking -1.
- One line in voice ("A hundred, unbroken. Gold.").
- **The numeral:** the rarity as a whole percentage, **rounded up** ("3%" for 2.4%, never a decimal; anything above zero shows at least 1%), system sans semibold 92, tracking -4 (the deck numeral), with "of members have this one" under it. Below 1,000 active members there is no rarity: the numeral is the level's number instead ("100", "push-ups in one set").
- Proof: tick glyph, "Counted by the camera · Thu 17 Dec".
- Foot: **Show the group** (primary, share glyph) and a round **Pin to my name** icon button. **Done** sits top right as quiet text; swipe down also closes.

**The badge on it:** fill in the **activity's tone** (strength purple here), white die-cut edge, stitch line; the **level is the foil rim** (bronze, silver or gold) and the ladder on the card. Badges that are not on a ladder have no rim. Badges that are not about one activity (runs, firsts, hidden, limited) take the streak amber, and so do contest honors: they repeat across contests of different activities, so one fixed colour keeps the badge recognisable.

**Rules:** no glow, no pills, no display type on screen, no second goat on the final screen, the goat has no shadow (nothing is under him). One announcement at a time: if a set earns two, the rarer comes first and the second deals in after Done.

**Reduce Motion:** no flight, no goat, no confetti: the finished card fades in over 300 ms with the badge already on it. The haptic still fires.

## The badge book

The You tab opens a **Badge book**: a grid of every badge, grouped **Firsts, Strength, Runs, Contests, Hidden, Limited**.

- **Earned:** full colour, the rim of the highest level, a small count for repeatable ones (×4). The newest one has the shine.
- **Not yet:** the grey embossed version with a thin progress track ("38 of 50").
- **Hidden:** a "?" silhouette in the badge's shape, no name.
- **Limited:** this month's at the start of its row with a countdown ("9 days left"); past ones earned in colour, missed ones as "Gone · Mar 2027".
- Top of the book: "14 of 30" and your rarest badge. Tapping a badge floats it forward (the physics from Creative direction) and opens its detail page.

## The detail page

Opened from the book, a group, a share card or a notification. Grows out of the badge that was tapped.

- **The badge, big,** with the shine and the goat in its pose; the rim shows the level.
- **Name** and **story line**.
- **How to earn:** the exact rule, with every level for a ladder ("Bronze 25 · Silver 50 · Gold 100, unbroken, camera-counted").
- **Rarity:** "Rare · 3% of active members" and the tier ring.
- **Your progress:** best so far against the next level ("Your best: 38. 12 more for silver"), or "Earned 14 Dec" and the count for repeatable ones.
- **The proof:** the set or contest that earned it, opening the proof clip.
- **Actions:** **Pin to my name** and **Show the group** (shares the badge on a card). Not-yet badges show **Start a set** instead.
- **Hidden, not earned:** the silhouette, "Keep playing. This one finds you." and no rule.
- **Limited:** the month, the countdown or "Gone", and for earned ones "One of 214 people".
