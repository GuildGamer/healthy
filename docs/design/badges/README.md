# Badges: design files

- `badges.md`: the design system's Badges section (catalogue, rarity, the book, the detail page, the announcement). The design system is the source; this is a copy for building.
- `announcement-preview.html`: "Hand it over", the chosen announcement. Open in a browser. Slow motion ×4 and Reduce Motion are on the page.
- `book-and-detail-preview.html`: the badge book, a detail page for an earned badge and one with a level still open. Day mode toggle; the book scrolls.
- `page/`: the approved badge page (the sheet a badge opens), December 2026. Replaces the detail page in `book-and-detail-preview.html`. Build plan: `docs/plans/badge-page.md`. `page/catch-the-light.png` shows the rim's animation frame by frame; it replaces the small resting star in the other pictures.
- `share/`: the approved badge share images, December 2026: the unlock and the collectible card. Build plan: `docs/plans/badge-share.md`.
- `tools/export.py`: regenerates the app assets from the previews: the goat clip (`apps/mobile/assets/mascot/handover/goat-handover.webp`), the badge track (printed as JSON for `apps/mobile/src/components/badges/handover-track.ts`) and the badge art (`apps/mobile/assets/mascot/badge-art/`).

The previews carry the goat rig inline (`docs/design/mascot/rig/goat.js` and `moves.js` pasted into a script tag). If the rig changes, rebuild them from their sources before exporting, or the app's clip and the rig will drift.

The build plan is `docs/plans/badges.md`.
