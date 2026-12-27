import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";

/** Writes a scenario CSV to a temporary file, removed when the test ends. */
export async function writeCsv(t: TestContext, content: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "movies-csv-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, "movies.csv");
  await writeFile(path, content);
  return path;
}

/**
 * Builds the application through its factory, the only seam under test, from
 * the given CSV content. Without content, the application uses the official file.
 */
export async function startApp(t: TestContext, csv?: string) {
  const csvPath = csv === undefined ? undefined : await writeCsv(t, csv);
  const app = await buildApp({ csvPath, logger: false });
  t.after(() => app.close());
  return app;
}

/** The Rejected rows as a client sees them in `GET /rejected-rows`. */
export async function rejectedRows(app: FastifyInstance) {
  const response = await app.inject({ method: "GET", url: "/rejected-rows" });
  assert.equal(response.statusCode, 200);
  return response.json();
}

/** The Award intervals as a client sees them in `GET /producers/award-intervals`. */
export async function awardIntervals(app: FastifyInstance) {
  const response = await app.inject({ method: "GET", url: "/producers/award-intervals" });
  assert.equal(response.statusCode, 200);
  return response.json();
}

/** The Movies as a client sees them in `GET /movies`, with an optional query string. */
export async function movies(app: FastifyInstance, query = "") {
  const response = await app.inject({ method: "GET", url: `/movies${query}` });
  assert.equal(response.statusCode, 200);
  return response.json();
}
