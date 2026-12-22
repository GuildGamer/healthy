# Stickers: design files

- `stickers.md`: the design system's Stickers section (catalogue, rarity, the book, the detail page, the announcement). The design system is the source; this is a copy for building.
- `announcement-preview.html`: "Hand it over", the chosen announcement. Open in a browser. Slow motion ×4 and Reduce Motion are on the page.
- `book-and-detail-preview.html`: the sticker book, a detail page for an earned sticker and one with a level still open. Day mode toggle; the book scrolls.
- `tools/export.py`: regenerates the app assets from the previews: the goat clip (`apps/mobile/assets/mascot/handover/goat-handover.webp`), the sticker track (printed as JSON for `apps/mobile/src/components/stickers/handover-track.ts`) and the sticker art (`apps/mobile/assets/mascot/sticker-art/`).

The previews carry the goat rig inline (`docs/design/mascot/rig/goat.js` and `moves.js` pasted into a script tag). If the rig changes, rebuild them from their sources before exporting, or the app's clip and the rig will drift.

The build plan is `docs/plans/stickers.md`.
