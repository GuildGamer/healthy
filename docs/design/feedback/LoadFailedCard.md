# LoadFailedCard

When a screen has nothing cached and nothing arrived, the worried goat stands in the deck's place with the way out, instead of a blank page or a spinner that never ends.

- A deck card (`radius-deck`, 300 x 430) on `surface`, no shadow, no activity colour.
- **Stage:** the top 200 of the card. The worried goat (full body, 190 wide) stands on a soft floor ellipse, a contact shadow under each shoe and a soft body shadow that leans with his sway while the floor stays still, and his horns rise **over the card's top edge**. He sways slowly (a 4-beat idle); still with Reduce Motion.
- Title `title-xl` in `text` ("Today didn't load."), body `body-sm` in `muted` that says the work is safe, and **Try again** as the card's primary at its foot.
- Connection tone: no red. When something is cached, show the cache and the offline pill instead.
- Code: `DeckErrorCard` in `components/home/PlainDeckCards.tsx`.
