# Notice

A message that stays while its problem holds: an action that was refused, a code that expired, no connection. Errors never go away on a timer.

**Anatomy:** a slim bar, the same shape as the Toast (`radius-lg` 16, at least 50 tall, 9/18/9/13 padding), in the page's own colours: `surface-raised` at night; `surface` with a hairline and a soft shadow by day. A 24px icon on the left, then **what didn't happen** (15/21, semibold, `text`) and **what to do or what's safe** (13/18, `muted`). A message of one sentence is one regular line.

| Tone | Disc | Default icon |
|---|---|---|
| **Error** | `danger` | exclamation mark |
| **Warning** | orange, dark drawing, both modes | clock |
| **No connection** (`quiet`) | `muted` | crossed-out cloud |

- **Icons** are `NoticeIcon`: a solid disc with a bold shape cut out of it. The tick and the exclamation mark lean like the Beatset lettering. Pass another when it says more than the tone: a lock for a password, an envelope for an email.
- **Offline pill:** a short quiet message ("Offline") is a 36px pill instead of a bar.
- **Colour lives in the icon.** No tinted fills, no coloured borders, no side stripes.
- **Beside a button, not around it.** The button keeps its own label and place under the notice.
- **Page colours, not flipped ones.** Only the Toast flips, because it is gone in four seconds. A near-white bar that stays on a night screen glares.
- **No goat.** Messages carry an icon and plain words.
- **Motion:** rises on the `pop spring` (420ms); the icon pops a quarter beat later; a refused action shakes once (350ms) with the Error haptic. Reduce Motion: it simply appears.
- A live region (`role="alert"`), read as one message. One per screen.
- Code: `components/forms/InlineNotice.tsx`, `components/icons/NoticeIcon.tsx`.
