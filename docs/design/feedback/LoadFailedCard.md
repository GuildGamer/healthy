# LoadFailedCard

When a screen has nothing cached and nothing arrived, a card in the deck's place says so and gives the way out, instead of a blank page or a spinner that never ends.

- A card (`radius-deck`, 24 padding) on `surface`, only as tall as its words. No picture, no shadow, no activity colour.
- Title `title-xl` in `text` ("Today didn't load."), body in `muted` that says the work is safe, and **Try again** as the primary at its foot.
- Connection tone: no red. When something is cached, show the cache and the offline pill instead.
- Code: `DeckErrorCard` in `components/home/PlainDeckCards.tsx`.
