import assert from "node:assert/strict";
import { test } from "node:test";
import { startApp } from "./support/app.ts";

test("/openapi.json describes the three resources, their filters and their responses", async (t) => {
  const app = await startApp(t);

  const response = await app.inject({ method: "GET", url: "/openapi.json" });

  assert.equal(response.statusCode, 200);
  assert.match(String(response.headers["content-type"]), /^application\/json/);

  const document = response.json();
  assert.match(document.openapi, /^3\./);
  assert.deepEqual(Object.keys(document.paths).sort(), [
    "/movies",
    "/producers/award-intervals",
    "/rejected-rows",
  ]);

  for (const path of Object.values<Record<string, unknown>>(document.paths)) {
    assert.deepEqual(Object.keys(path), ["get"]);
  }

  const listMovies = document.paths["/movies"].get;
  assert.deepEqual(
    listMovies.parameters.map((parameter: { name: string; in: string }) => [
      parameter.name,
      parameter.in,
    ]),
    [
      ["year", "query"],
      ["winner", "query"],
    ],
  );
  assert.deepEqual(Object.keys(listMovies.responses), ["200", "400"]);

  const intervals = document.paths["/producers/award-intervals"].get.responses["200"];
  assert.deepEqual(Object.keys(intervals.content["application/json"].schema.properties), [
    "min",
    "max",
  ]);
});

test("/docs serves a page to browse the documentation", async (t) => {
  const app = await startApp(t);

  const response = await app.inject({ method: "GET", url: "/docs" });

  assert.equal(response.statusCode, 200);
  assert.match(String(response.headers["content-type"]), /^text\/html/);
});
