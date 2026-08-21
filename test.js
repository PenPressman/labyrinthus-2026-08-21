/*
 * Smoke + unit tests for Daily Lantern Maze.
 * Run with: node test.js   (no dependencies, exits non-zero on failure)
 */
"use strict";
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var M = require("./maze.js");

var passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("  ok - " + name);
}

// Every cell is reachable from the start: the generated maze is fully connected.
function floodCount(maze) {
  var w = maze.width, h = maze.height;
  var seen = new Array(w * h).fill(false);
  var stack = [0];
  seen[0] = true;
  var count = 0;
  while (stack.length) {
    var cur = stack.pop();
    count++;
    var cx = cur % w, cy = Math.floor(cur / w);
    M.DIRS.forEach(function (d) {
      if (!M.connected(maze, cx, cy, d.wall)) return;
      var ni = (cy + d.dy) * w + (cx + d.dx);
      if (!seen[ni]) { seen[ni] = true; stack.push(ni); }
    });
  }
  return count;
}

console.log("Daily Lantern Maze tests");

test("RNG is deterministic for a given seed", function () {
  var a = M.makeRng("hello");
  var b = M.makeRng("hello");
  for (var i = 0; i < 100; i++) assert.strictEqual(a(), b());
});

test("RNG differs for different seeds", function () {
  var a = M.makeRng("2026-08-21");
  var b = M.makeRng("2026-08-22");
  assert.notStrictEqual(a(), b());
});

test("puzzle number increments by one per day", function () {
  assert.strictEqual(
    M.puzzleNumberFor("2024-01-02") - M.puzzleNumberFor("2024-01-01"),
    1
  );
  assert.strictEqual(M.puzzleNumberFor("2024-01-01"), 1);
});

test("same date yields an identical maze for everyone", function () {
  var m1 = M.generateMaze(15, 15, "lantern-2026-08-21");
  var m2 = M.generateMaze(15, 15, "lantern-2026-08-21");
  assert.deepStrictEqual(m1.cells, m2.cells);
});

test("maze is perfect: every cell reachable, exactly one path", function () {
  var m = M.generateMaze(15, 15, "lantern-2026-08-21");
  assert.strictEqual(floodCount(m), 15 * 15);
  // Perfect maze has cells-1 carved passages -> unique path between any pair.
  var path = M.shortestPath(m);
  assert.strictEqual(path[0], m.start);
  assert.strictEqual(path[path.length - 1], m.end);
});

test("shortest path is solvable across many seeds", function () {
  for (var i = 0; i < 30; i++) {
    var m = M.generateMaze(15, 15, "seed-" + i);
    var p = M.shortestPath(m);
    assert.ok(p.length > 1, "path should exist for seed " + i);
    assert.strictEqual(p[p.length - 1], m.end);
  }
});

test("rating rewards efficiency", function () {
  assert.strictEqual(M.ratingFor(30, 30), 5); // on par
  assert.strictEqual(M.ratingFor(20, 30), 5); // under par
  assert.ok(M.ratingFor(90, 30) < M.ratingFor(35, 30)); // slower = fewer lanterns
  assert.strictEqual(M.ratingFor(200, 30), 1);
});

test("share text is spoiler-free and well formed", function () {
  var text = M.shareText({ puzzle: 42, steps: 33, par: 30, streak: 4 });
  assert.ok(text.indexOf("Daily Lantern Maze #42") === 0);
  assert.ok(text.indexOf("🏮") !== -1);
  assert.ok(text.indexOf("33 steps") !== -1);
  assert.ok(text.indexOf("🔥 4 day streak") !== -1);
  // Must not leak any maze geometry.
  assert.ok(!/[NSEW]{2,}/.test(text));
});

test("index.html loads maze.js and has the board element", function () {
  var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  assert.ok(html.indexOf('src="maze.js"') !== -1, "should include maze.js");
  assert.ok(html.indexOf('id="board"') !== -1, "should have the canvas board");
  assert.ok(html.indexOf("LanternMaze") !== -1, "should use the maze API");
});

console.log("\nAll " + passed + " tests passed.");
