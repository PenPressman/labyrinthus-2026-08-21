/*
 * Daily Lantern Maze — core logic.
 *
 * Pure, deterministic maze generation and solving. Kept free of any DOM or
 * Canvas code so it can run identically in the browser and under Node for the
 * test suite. Everything here is a pure function of its inputs, which is what
 * lets every player worldwide share the exact same maze for a given date.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.LanternMaze = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // --- Seeded RNG -----------------------------------------------------------
  // xmur3 turns a string into a well-mixed 32-bit seed; mulberry32 turns that
  // seed into a stream of floats in [0, 1). Same string in, same stream out.
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return h >>> 0;
    };
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(seedString) {
    var seed = xmur3(String(seedString))();
    return mulberry32(seed);
  }

  // --- Date -> puzzle -------------------------------------------------------
  // Puzzle #1 is the launch day; the number just counts days from there so the
  // shared header ("Daily Lantern Maze #123") lines up for everyone on a date.
  var LAUNCH = Date.UTC(2024, 0, 1); // 2024-01-01

  function puzzleNumberFor(dateStr) {
    var parts = String(dateStr).split("-");
    var utc = Date.UTC(
      parseInt(parts[0], 10),
      parseInt(parts[1], 10) - 1,
      parseInt(parts[2], 10)
    );
    return Math.floor((utc - LAUNCH) / 86400000) + 1;
  }

  // --- Maze generation ------------------------------------------------------
  // Recursive backtracker (iterative, to avoid stack limits). Each cell tracks
  // which of its four walls are still standing. Carving removes walls between a
  // cell and a randomly chosen unvisited neighbour until every cell is reached,
  // producing a "perfect" maze: exactly one path between any two cells.
  var DIRS = [
    { dx: 0, dy: -1, wall: "n", opp: "s" },
    { dx: 1, dy: 0, wall: "e", opp: "w" },
    { dx: 0, dy: 1, wall: "s", opp: "n" },
    { dx: -1, dy: 0, wall: "w", opp: "e" },
  ];

  function generateMaze(width, height, seed) {
    var rng = makeRng(seed);
    var cells = new Array(width * height);
    for (var i = 0; i < cells.length; i++) {
      cells[i] = { n: true, e: true, s: true, w: true };
    }

    var idx = function (x, y) {
      return y * width + x;
    };

    var visited = new Array(width * height).fill(false);
    var stack = [{ x: 0, y: 0 }];
    visited[0] = true;

    while (stack.length) {
      var cur = stack[stack.length - 1];
      var options = [];
      for (var d = 0; d < DIRS.length; d++) {
        var nx = cur.x + DIRS[d].dx;
        var ny = cur.y + DIRS[d].dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height && !visited[idx(nx, ny)]) {
          options.push(DIRS[d]);
        }
      }
      if (!options.length) {
        stack.pop();
        continue;
      }
      var dir = options[Math.floor(rng() * options.length)];
      var tx = cur.x + dir.dx;
      var ty = cur.y + dir.dy;
      cells[idx(cur.x, cur.y)][dir.wall] = false;
      cells[idx(tx, ty)][dir.opp] = false;
      visited[idx(tx, ty)] = true;
      stack.push({ x: tx, y: ty });
    }

    return {
      width: width,
      height: height,
      cells: cells,
      start: 0,
      end: width * height - 1,
    };
  }

  // Are two orthogonally-adjacent cells connected (no wall between them)?
  function connected(maze, x, y, dir) {
    return maze.cells[y * maze.width + x][dir] === false;
  }

  // --- Solver ---------------------------------------------------------------
  // Breadth-first search from start to end. Because the maze is perfect there
  // is exactly one route, so this length doubles as the "par" used to score a
  // player's run.
  function shortestPath(maze) {
    var w = maze.width;
    var h = maze.height;
    var start = maze.start;
    var end = maze.end;
    var prev = new Array(w * h).fill(-1);
    var seen = new Array(w * h).fill(false);
    var queue = [start];
    seen[start] = true;

    while (queue.length) {
      var cur = queue.shift();
      if (cur === end) break;
      var cx = cur % w;
      var cy = Math.floor(cur / w);
      for (var d = 0; d < DIRS.length; d++) {
        if (!connected(maze, cx, cy, DIRS[d].wall)) continue;
        var nx = cx + DIRS[d].dx;
        var ny = cy + DIRS[d].dy;
        var ni = ny * w + nx;
        if (!seen[ni]) {
          seen[ni] = true;
          prev[ni] = cur;
          queue.push(ni);
        }
      }
    }

    var path = [];
    var node = end;
    while (node !== -1) {
      path.unshift(node);
      if (node === start) break;
      node = prev[node];
    }
    return path;
  }

  // --- Share card -----------------------------------------------------------
  // Spoiler-free: reveals nothing about the maze layout, only how the run went.
  // Lanterns light up based on how close the player got to par.
  function ratingFor(steps, par) {
    if (steps <= par) return 5;
    var over = steps / par;
    if (over <= 1.1) return 5;
    if (over <= 1.35) return 4;
    if (over <= 1.75) return 3;
    if (over <= 2.5) return 2;
    return 1;
  }

  function shareText(opts) {
    var rating = ratingFor(opts.steps, opts.par);
    var lit = "";
    for (var i = 0; i < 5; i++) lit += i < rating ? "🏮" : "▪️";
    return (
      "Daily Lantern Maze #" +
      opts.puzzle +
      "\n" +
      lit +
      "\n" +
      "Found the exit in " +
      opts.steps +
      " steps (par " +
      opts.par +
      ")" +
      (opts.streak ? "\n🔥 " + opts.streak + " day streak" : "")
    );
  }

  return {
    xmur3: xmur3,
    mulberry32: mulberry32,
    makeRng: makeRng,
    puzzleNumberFor: puzzleNumberFor,
    generateMaze: generateMaze,
    connected: connected,
    shortestPath: shortestPath,
    ratingFor: ratingFor,
    shareText: shareText,
    DIRS: DIRS,
  };
});
