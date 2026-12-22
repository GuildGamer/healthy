# Feedback and errors

What the app says when something goes wrong or needs the person's attention: no connection, a wrong password, a save that failed, a code that expired.

## How it looks (22 Dec 2026)

The old look (a pastel box with a dot) read as generic. Researched against apps that handle this well, the feedback family now follows three ideas:

- **The goat reacts, the words stay plain.** Like Basecamp's signup form, whose character looks concerned at a bad field, the goat shows the feeling (Shook, Focus, Sleepy, Worried, Joy). The copy stays specific and joke-free: people who just hit a problem don't want "Oops!".
- **The problem and the fix are one shape.** Like Duolingo's feedback panel, an error about an action holds that action's button.
- **Being offline is a state, not an alarm.** A small pill under the title, like a status chip, instead of a box that pushes the page down.

Colour sits on a small badge on the goat's chin, never as a tinted panel, coloured border or side stripe. See Notice, NoticePlacement, LoadFailedCard and Toast. Built from what the app does today (`components/forms`, `components/feedback`, `DeckToast`, `DeckErrorCard`, the copy files) plus the rules that were missing. Decided on 21 Dec 2026. Items marked *(code to follow)* are built in pull request #5 and reach the app when it merges.

## Put the message where the problem is

Pick the surface by the size of the problem, not by how urgent it feels. Smallest first.

| Where the problem is | Surface | Stays until | Example |
|---|---|---|---|
| One field | **Field error**: the field's ring turns `danger`, a line in `danger` under it | the person edits the field | "That email doesn't look right. Check it and try again." |
| One action on the screen (it was refused or didn't go through) | **Notice** that holds the action's button, plus the field ring if a field caused it | the next try | "Couldn't start your membership." / "Nothing was charged. Try again." |
| The screen can't do its job (no connection, nothing loaded) | **Offline pill** under the title; if there is nothing at all to show, the **Load failed card** (worried goat) in the deck's place | the connection is back or the retry works | "**Offline** · scores land when you're back" |
| Work in the background (sets syncing, a set that needs attention) | **Status line**: a dot and a muted line, in the header or beside the score | the state changes | "2 sets syncing" |
| Something just happened and worked | **Toast** at the bottom, opposite mode's colours, the goat popping out of its edge, optional Undo | `toast-hold` 4s | "Cheer sent to Ada" |

Rules:

- **Errors stay put; only good news goes away by itself.** A message about something the person has to fix never disappears on a timer. That is why errors are notices and field lines, never toasts.
- **One message per problem.** A wrong password gets the ring on the field and one line, not also a notice and a toast.
- **Next to the thing.** A field's message sits under that field. Where a notice goes is set out in Where notices sit.
- **The button says the next step.** When a connection failure is the problem, the primary button reads "Try again", as Log in already does.
- **Keep the work.** A failed save never clears what the person typed or counted. Say so when it matters: "Your numbers are still here."
- **No modal alerts** for errors. A sheet is only for a choice the person has to make (for example, deleting an account).
- **Announce it.** Notices and field errors are live regions (`accessibilityRole="alert"`), so screen readers read them without a tap.

## Where notices sit

A notice is part of the page, in the content flow. It pushes what is below it down; it never floats over the screen, never covers the status bar, and never sits in the dock with the button.

| Screen | Where the notice goes | Why |
|---|---|---|
| **A form with the button docked at the bottom** (log in, sign up, reset password, settings forms) | Directly **under the page title**, above the first field (the offline pill, or a notice) | The keyboard covers the bottom of the screen, so the top is the one place that stays visible. The docked button relabels to "Try again" when the connection was the problem. |
| **A page whose button sits in the content** (checkout, delete account) | The notice **takes that button inside it** | The person's eyes and thumb are already there, and the fix is right under the problem. |
| **A sheet** | **Under the sheet title**, above its content | The sheet is the whole world while it is open. |
| **A page with no form** (Today, Challenges, You, a group) | The **offline pill** under the page title; a notice at the top of the content for anything else | It covers the whole screen's state, so it leads. If nothing at all loaded, the Load failed card replaces the deck instead. |
| **A deck card** | Not inside the card. Problems with a card's action go above the deck, or the card flips to its own state | A card is the thing in play, not a message board. |

- **One notice per screen.** If two things are wrong, show the one the person can act on first.
- **It must be seen.** If the screen is scrolled when the notice appears, scroll it into view; screen readers announce it either way. *(code to follow)*
- **It goes when the problem goes:** the next try succeeds, the connection returns, or the person edits what caused it. No close button.
- Rises from its action on the `pop spring` (420ms); the goat pops in a quarter beat later; a refused action shakes once (350ms) with the Error haptic. With Reduce Motion it simply appears. *(code to follow)*

## Tones

| Tone | When | Goat | Badge | Panel | Text |
|---|---|---|---|---|---|
| **Error** | The person's input is wrong, or the action was refused | Shook | `danger`, solid ! | `surface-raised` night, `surface` day | `text`, then `muted` |
| **Warning** | Something will run out or needs attention soon (a code about to expire, a set that needs attention) | Focus | `warning`, clock | same | same |
| **Connection** (`quiet` in code) | Nothing is wrong with what the person did: the network or the server didn't answer | Sleepy | none | the offline pill | **Offline** in `text`, the rest `muted` |
| **Nothing loaded** | No cache and nothing arrived | Worried, full body | none | Load failed card | `text`, then `muted` |
| **It worked** | A short confirmation | Joy | none | Toast, opposite mode | `text` |

**Connection problems are not errors.** The person did nothing wrong, so they get the calm neutral tone, the same as Today's Load failed card. Red is kept for things they can fix. *(code to follow)*

Notice text is always `text` or `muted`, never the tone colour. The colour lives on the goat's badge. The `danger-surface` and `warning-surface` tints are no longer used for notices. *(code to follow)*

## Writing the message

Every message answers up to three things, in this order, in one or two short sentences. In a notice the first sentence is the bold line and the rest is the muted line:

1. **What didn't happen,** plainly: "Couldn't save that." "That code has expired."
2. **What is safe,** when the person might worry: "Your progress is safe." "Your numbers are still here."
3. **What to do next:** "Check your connection and try again." "Retake it with the gym behind you."

- Start with **"Couldn't …"** for anything that failed. Not "We could not", "Could not" or "We couldn't": the app uses all four today. *(code to follow)*
- Use **"That …"** for something the person entered: "That code is not valid." "That email doesn't look right."
- Never blame the person ("You entered…"), never say "Error", "Oops", "Invalid" or "Failed", never show a code or a technical cause.
- Never show developer messages. Store-setup and native errors ("Add the product in Play Console", "Pose tracking hit a native error") are logged, and the person sees "Couldn't start that. Try again in a moment." *(code to follow)*
- Sign-in never says which part was wrong: "That email and password don't match."
- Rate limits say how long: "Too many tries. Wait a minute and try again."
- The voice rules still hold: no em dashes, no health words.

## Standard messages

Use these words for these cases, everywhere.

| Case | Message | Surface |
|---|---|---|
| No connection, action failed | Couldn't reach Beatset. Check your connection and try again. | Notice (connection) |
| No connection, screen didn't load | Today didn't load. Your progress is safe. Check your connection and try again. | Load failed card |
| Offline, content waits | **Offline** · [things] land when you're back | Offline pill |
| Save failed | Couldn't save that. Check your connection and try again. | Notice above the action |
| Save failed, work kept | That didn't save. Your numbers are still here, so try again. | Notice |
| Send or share failed | That didn't send. Try again. | Notice |
| Wrong sign-in | That email and password don't match. Try again or reset your password. | Field error under password, ring on password |
| Wrong current password | That isn't your current password. | Field error |
| Bad format | That email doesn't look right. Check it and try again. | Field error |
| Wrong code | That code is not valid. Try again. | Field error under the code |
| Expired code | This code has expired. Codes last 5 minutes. | Notice (warning) |
| Too many tries | Too many tries. Wait a minute and try again. | Notice (warning) |
| Permission refused | Couldn't open the camera. Check permissions and try again. | Notice |
| Third-party sign-in | Couldn't continue with Apple. Try again, or use email. | Notice |
| Anything unknown | Something went wrong. Try again. | Notice |

## What the app has today, and what changes

- **Field errors** (`FieldError` under an `InsetField` with `hasError`): kept as is.
- **InlineNotice:** rebuilt to the goat notice above: solid panel, goat head with badge, two lines, holding its button when it is about one action. The connection tone becomes the offline pill. *(code to follow)*
- **DeckErrorCard:** it is the Load failed card; gains the worried goat on its stage. *(code to follow)*
- **SyncStatusLine:** kept; its pulsing dot is the one looping motion allowed, because it shows ongoing work, and it stops with Reduce Motion. *(code to follow)*
- **DeckToast** (bottom, opposite mode): the one toast; gains the Joy goat at its left edge. *(code to follow)*
- **ToastBanner / FormErrorBanner** (a thin band at the top that vanishes after 4s, used for some form errors): **retired** in favour of a notice or field error. *(code to follow)*
- **TextField** (Feather icons, mint focus ring): retired in favour of `InsetField`. *(code to follow)*
