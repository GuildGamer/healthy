# Notice

A message that stays while its problem holds: an action that was refused, a code that expired, being offline. The goat reacts; the words stay plain. Errors never go away on a timer.

**Anatomy:** a solid panel (`surface-raised` at night, `surface` by day, `radius-xl`-ish 24, padding 16/18, 92 on the left). The goat's head (88 wide) sits on the left and **breaks the panel's top edge** by 30. A 24px tone badge sits on his chin with a 3px ring in the panel colour. Then two lines: **what didn't happen** (16/22, 650, `text`) and **what to do or what's safe** (14/20, `muted`).

| Tone | Goat face | Badge | When |
|---|---|---|---|
| **Error** | Shook | `danger`, solid ! | An action was refused or the input is wrong |
| **Warning** | Focus | `warning`, clock | Something runs out or needs attention soon |
| **Offline** | Sleepy | none | The network didn't answer. Shown as the **offline pill**, not a panel |

- **An error about an action holds that action.** The button moves inside the notice, under the text: the problem and the fix are one shape (Duolingo's feedback panel works the same way). Its label says the next step ("Try again").
- **Offline pill:** height 38, full radius, the sleepy goat (50) poking out of its left end, "**Offline** · scores land when you're back". It sits under the page title and taps to retry. Nothing is pushed out of the way.
- **Colour lives on the badge, not the panel.** No tinted fills, no coloured borders, no left stripes. Text is always `text` / `muted`.
- **Motion:** the panel rises from its action on the `pop spring` (420ms); the goat pops in a quarter beat later; a refused action shakes once (350ms) with the Error haptic. Reduce Motion: it simply appears.
- **Words:** plain and specific, no jokes (people are already annoyed). The personality is the goat's face, never "Oops!".
- A live region (`role="alert"`, the pill `role="status"`). One per screen.
- Code: `components/forms/InlineNotice.tsx` (to be rebuilt to this; see Decisions and follow-ups).
