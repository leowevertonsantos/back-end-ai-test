import assert from "node:assert/strict";
import { test } from "node:test";
import { awardIntervals, startApp } from "./support/app.ts";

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
