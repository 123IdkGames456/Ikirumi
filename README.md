# Ikirumi

A personal game portfolio with a dark plum-and-gold visual identity.

## Pages

- `index.html` — homepage and featured games
- `games.html` — searchable, sortable game collection with quick filters
- `game.html?game=<slug>` — animated game detail page

## Adding a game

1. Create a folder inside `games/`.
2. Add a `game.json` file with a title, date, cover image filename, and optional description.
3. Add the game folder name to `games/games.json`.

Example:

```json
{
  "title": "Example Game",
  "createdDate": "2026-12-21",
  "cover": "cover.png",
  "description": "A short description of the game."
}
```

## Design and behaviour

- Responsive layout and shared navigation
- Dark plum, near-black, and gold palette
- Animated page entry, game cards, and game-detail cover
- Game artwork uses `object-fit: contain` so the full image stays inside its frame
- Search, sort, and recently-added filter on the games page
- Reduced-motion preference support
- Game metadata is loaded from each game's JSON file

## Custom homepage images

Edit `assets/js/settings.js` to set optional hero and API Games banner image paths.
