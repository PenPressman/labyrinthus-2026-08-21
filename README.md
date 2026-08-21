# 🏮 Daily Lantern Maze

A cozy once-a-day maze puzzle. Everyone who plays on the same calendar day
gets the **exact same labyrinth**, generated deterministically from the date —
no backend, no accounts. You solve it by feel: your lantern only lights the
cells right around you, so the maze reveals itself one step at a time. Reach
the ✦ exit, keep your streak alive, and copy a spoiler-free result to share.

## What it is

- A 15×15 "perfect" maze (exactly one path between any two cells), carved by a
  seeded recursive-backtracker so it's identical for all players on a given day.
- Fog-of-war movement: only the tiles within your lantern's glow are lit;
  places you've been stay dimly remembered.
- A local streak counter and a shareable, layout-hiding result card:

  ```
  Daily Lantern Maze #123
  🏮🏮🏮🏮▪️
  Found the exit in 41 steps (par 34)
  🔥 3 day streak
  ```

Everything runs client-side. No dependencies, no build step, no keys.

## How to run

**Play it:** open the game in any modern browser.

```sh
# from the project directory
open index.html          # macOS
# or: xdg-open index.html # Linux
# or just double-click index.html
```

Move with the **arrow keys** or **WASD**, or **swipe** on the board (mobile).
Find the ✦ in the far corner.

**Run the tests:** requires Node.js (no packages to install).

```sh
node test.js
```

## What "working correctly" looks like

- `node test.js` prints `All 9 tests passed.` and exits with status `0`.
  The tests confirm the RNG is deterministic, the same date always produces the
  same maze, every maze is fully solvable, and the share card never leaks the
  layout.
- Opening `index.html` shows today's puzzle number and date, a dark board with
  a lantern glow around your marker, and a live **Steps / Par / Streak** readout.
- Walking into the ✦ tile pops up a "You found the exit!" card with a row of
  lanterns and a **Copy result** button that puts the spoiler-free summary on
  your clipboard.
- Reload the page on the same day after solving and it remembers you finished
  (the board stays revealed and the result card is shown) — proof the puzzle is
  stable for the day.
