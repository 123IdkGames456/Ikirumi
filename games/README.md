# Adding a game

Each game has its own folder inside `games/`.

1. Create a folder, for example `games/my-game/`.
2. Add a `game.json` file in that folder.
3. Add the cover image to the same folder.
4. Add the folder name to the `games` array in `games/games.json`.

Example `games/my-game/game.json`:

```json
{
  "title": "My Game",
  "createdDate": "2026-12-19",
  "cover": "cover.jpg"
}
```

The homepage automatically sorts games by `createdDate`, shows up to three at a time, and rotates groups every three seconds. The full Games page lists every registered game.

The shared navigation is in `components/navbar.html`. Update that one file to change the navigation across all pages.
