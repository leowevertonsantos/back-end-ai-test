import assert from "node:assert/strict";
import { test } from "node:test";
import { startApp } from "./support/app.ts";

test("an unknown route responds 404", async (t) => {
  const app = await startApp(t);

  const response = await app.inject({ method: "GET", url: "/unknown-route" });

  assert.equal(response.statusCode, 404);
});
