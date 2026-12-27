import assert from "node:assert/strict";
import { DatabaseSync, StatementSync } from "node:sqlite";
import { test } from "node:test";
import { startApp } from "./support/app.ts";

type Response = Awaited<ReturnType<Awaited<ReturnType<typeof startApp>>["inject"]>>;

/** Every error has the same JSON body, with exactly three properties. */
function assertErrorBody(response: Response, statusCode: number, error: string) {
  assert.equal(response.statusCode, statusCode);
  assert.match(String(response.headers["content-type"]), /^application\/json/);

  const body = response.json();
  assert.deepEqual(Object.keys(body).sort(), ["error", "message", "statusCode"]);
  assert.equal(body.statusCode, statusCode);
  assert.equal(body.error, error);
  assert.equal(typeof body.message, "string");
  assert.notEqual(body.message, "");
}

test("an invalid filter in /movies responds 400", async (t) => {
  const app = await startApp(t);

  const invalidQueries = [
    "?year=abc",
    "?winner=talvez",
    "?year=0",
    "?year=-1986",
    "?year=1986.5",
    "?year=",
    "?winner=",
    "?winner=yes",
    "?year=1986&winner=talvez",
  ];

  for (const query of invalidQueries) {
    const response = await app.inject({ method: "GET", url: `/movies${query}` });
    assertErrorBody(response, 400, "Bad Request");
  }
});

test("an unknown route responds 404", async (t) => {
  const app = await startApp(t);

  for (const url of ["/unknown-route", "/movies/1", "/producers"]) {
    const response = await app.inject({ method: "GET", url });
    assertErrorBody(response, 404, "Not Found");
  }
});

const RESOURCES = ["/producers/award-intervals", "/movies", "/rejected-rows"];

test("an unsupported verb on an existing resource responds 405 with the Allow header", async (t) => {
  const app = await startApp(t);

  for (const url of RESOURCES) {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"] as const) {
      const response = await app.inject({ method, url });
      assertErrorBody(response, 405, "Method Not Allowed");
      assert.equal(response.headers.allow, "GET, HEAD");
    }
  }

  const withQuery = await app.inject({ method: "POST", url: "/movies?year=1986" });
  assertErrorBody(withQuery, 405, "Method Not Allowed");
});

test("the three resources respond to GET and to HEAD with a JSON Content-Type", async (t) => {
  const app = await startApp(t);

  for (const url of RESOURCES) {
    for (const method of ["GET", "HEAD"] as const) {
      const response = await app.inject({ method, url });
      assert.equal(response.statusCode, 200);
      assert.match(String(response.headers["content-type"]), /^application\/json/);
    }
  }
});

test("a malformed URL responds 400", async (t) => {
  const app = await startApp(t);

  const requests = [
    { method: "GET", url: "/%" },
    { method: "GET", url: "/movies%" },
    { method: "GET", url: "/movies/%E0%A4%A" },
    { method: "POST", url: "/movies%zz" },
  ] as const;

  for (const request of requests) {
    const response = await app.inject(request);
    assertErrorBody(response, 400, "Bad Request");
  }
});

test("an unexpected error responds 500 with a generic message, without the internal one", async (t) => {
  const app = await startApp(t);

  // The database starts to fail with the application already up.
  const fail = () => {
    throw new Error("internal detail: disk I/O error in table movies");
  };
  t.mock.method(DatabaseSync.prototype, "prepare", fail);
  t.mock.method(StatementSync.prototype, "all", fail);

  for (const url of RESOURCES) {
    const response = await app.inject({ method: "GET", url });

    assertErrorBody(response, 500, "Internal Server Error");
    assert.equal(response.json().message, "An unexpected error occurred.");
    assert.doesNotMatch(response.body, /internal detail|disk|movies/);
  }
});
