# Toast

A one-line confirmation that something worked (cheer sent, card skipped), with at most one action. It is the only toast: errors never use it, because they must not vanish on a timer.

- Drawn in the **opposite mode**: the day background and text at night, the night ones by day; the action and the tick in that mode's `accent-text`, which passes 4.5:1.
- A 24px green tick (`NoticeIcon`) on the left is its only decoration.
- `toast-height` 50, `radius-lg` 16, 13 left and 18 right padding, `toast-inset` 20 from the screen sides, `space-lg` above the bottom.
- Text and action `row-title` (15); one line, truncated. Action semibold.
- Leaves by itself after `toast-hold` 4s; tapping it dismisses it. Pair with the Tap haptic when it confirms something sent. Reduce Motion: no rise.
- Code: `apps/mobile/src/components/deck/DeckToast.tsx`.
