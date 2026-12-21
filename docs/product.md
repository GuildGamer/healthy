# Product

Beatset is the app a group chat uses to settle "who's stronger".

The product is a short, camera-verified fitness contest between people who
already know each other. One person starts a contest, shares a link that says
"Think you can beat me?", and the reply is a set counted by the camera. Every
screen, push, and string either feeds that loop or gets out of its way.

## Core loop

1. Host does a set (camera counts it).
2. Host shares: "I did 40. Think you can beat me?"
3. WhatsApp / Messages preview shows the name, score, rule, and deadline.
4. Invite opens the app when installed, or the waitlist (later the store) when not.
5. Sign-up asks for a first name only.
6. Recipient is auto-joined and lands on "Beat 40".
7. They do a set. The host gets "Ada just passed you".
8. Ada shares onward.

## What we sell

- **Proof.** The camera counts reps, so scores can be trusted.
- **Groups and crews.** Private contests between real people, plus saved
  rosters for "run it back".
- **Lifecycle.** Contests are time-boxed and end in a result moment.

Fitness and competitive fitness are the primary goal. Condition management
(blood pressure, blood sugar, breathing) is hidden, not deleted — see
`CONDITION_FEATURES_ENABLED`.

## Reminders

A reminder is a nudge back into today's set, not a status report. It should
know whether the run is still alive. If yesterday counted and today has not,
the streak is at risk, and the line may say so: the run ends tonight, and
one set is enough. If the day is already safe, the line counts the days and
asks for the next step. It does not invent a streak the person does not
have, and it does not use the words in **Avoid** below.

The same streak facts drive the in-app day card. Reminder copy and the card
must not disagree about whether the run is safe.

## Voice guide

### Use

beat, reps, set, hold, top spot, settle it, your turn, run it back, contest,
challenge, score, board

### Avoid

health, readings, condition, manage, log (as a verb for fitness work), vital,
diagnosis, cuff, glucose

Em dashes (`—`) and double hyphens (`--`) in user-facing copy. Prefer a period,
comma, or middot (`·`). Empty placeholders may stay as a single en dash (`–`).

Errors follow the same voice. Say what didn’t happen, what is safe, and what
to do next: "Couldn’t save that. Check your connection and try again." Start
failures with "Couldn’t …", and never show an error code or a developer
message. See `docs/design-direction.md` Feedback and errors.

### Examples

| Instead of | Write |
|------------|-------|
| Check your blood pressure | Most push-ups by Sunday |
| Log your water | Longest plank wins |
| Stay healthy | Think you can beat me? |
| Someone invited you to a group challenge | Nurul did 40 push-ups. Think you can beat that? |

## Identity

- **Inside a group:** first name from the account (`User.name`).
- **Global leaderboard:** chosen display name, or a pseudonym if none is set.
- Do not leak one into the other.

## Related docs

- [`docs/design-direction.md`](design-direction.md) — how the app looks, how
  launch and Today arrive, and how a finished set, day, or contest is allowed
  to feel
- [`docs/social.md`](social.md) — group challenges, invite loop, tenets
- [`docs/releases.md`](releases.md) — what can ship over the air, and what
  needs a store build
- [`.cursor/rules/12-social.mdc`](../.cursor/rules/12-social.mdc) — enforced rules
