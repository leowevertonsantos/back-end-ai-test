import assert from "node:assert/strict";
import { test } from "node:test";
import { awardIntervals, movies, startApp } from "./support/app.ts";

test("the official file has no Rejected rows", async (t) => {
  const app = await startApp(t);

  const response = await app.inject({ method: "GET", url: "/rejected-rows" });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), []);
});

test("the official file gives Joel Silver the shortest Award interval and Matthew Vaughn the longest", async (t) => {
  const app = await startApp(t);

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Joel Silver", interval: 1, previousWin: 1990, followingWin: 1991 }],
    max: [{ producer: "Matthew Vaughn", interval: 13, previousWin: 2002, followingWin: 2015 }],
  });
});

test("the official file has 206 Movies, starting with the first winner of 1980", async (t) => {
  const app = await startApp(t);

  const all = await movies(app);

  assert.equal(all.length, 206);
  assert.deepEqual(all[0], {
    year: 1980,
    title: "Can't Stop the Music",
    studios: ["Associated Film Distribution"],
    producers: ["Allan Carr"],
    winner: true,
  });
});

test("the official file has 42 winners, two of them in 1986 and none in 2007", async (t) => {
  const app = await startApp(t);

  const winners = await movies(app, "?winner=true");
  const winnersOf1986 = await movies(app, "?year=1986&winner=true");

  assert.equal(winners.length, 42);
  assert.deepEqual(
    winnersOf1986.map((movie: { title: string }) => movie.title),
    ["Howard the Duck", "Under the Cherry Moon"],
  );
  assert.deepEqual(await movies(app, "?year=2007&winner=true"), []);
});
