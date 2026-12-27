import assert from "node:assert/strict";
import { test } from "node:test";
import { startApp } from "./support/app.ts";

test("the official file has no Rejected rows", async (t) => {
  const app = await startApp(t);

  const response = await app.inject({ method: "GET", url: "/rejected-rows" });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), []);
});
