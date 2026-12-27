import assert from "node:assert/strict";
import { test } from "node:test";
import { movies, startApp } from "./support/app.ts";

const HEADER = "year;title;studios;producers;winner";

test("a Movie has its Studios as a list and its Producers in the order of the credit", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio B, Studio A;Producer C, Producer A and Producer B;yes",
      "1981;Movie B;Studio C;Producer B and Producer A;",
      "1982;Movie C;;Producer A;",
    ].join("\n"),
  );

  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio B", "Studio A"],
      producers: ["Producer C", "Producer A", "Producer B"],
      winner: true,
    },
    {
      year: 1981,
      title: "Movie B",
      studios: ["Studio C"],
      producers: ["Producer B", "Producer A"],
      winner: false,
    },
    { year: 1982, title: "Movie C", studios: [], producers: ["Producer A"], winner: false },
  ]);
});

test("Movies are ordered by year, then by title, then by their order in the file", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1981;Movie B;Studio;Producer A;",
      "1980;Movie Z;Studio;Producer A;",
      "1981;Movie A;Studio;Zed Of Line Four;",
      "1980;Movie C;Studio;Producer A;",
      "1981;Movie A;Studio;Mid Of Line Six;",
      "1981;Movie A;Studio;Abe Of Line Seven;yes",
    ].join("\n"),
  );

  const listed = await movies(app);

  assert.deepEqual(
    listed.map((movie: { year: number; title: string; producers: string[] }) => [
      movie.year,
      movie.title,
      movie.producers[0],
    ]),
    [
      [1980, "Movie C", "Producer A"],
      [1980, "Movie Z", "Producer A"],
      [1981, "Movie A", "Zed Of Line Four"],
      [1981, "Movie A", "Mid Of Line Six"],
      [1981, "Movie A", "Abe Of Line Seven"],
      [1981, "Movie B", "Producer A"],
    ],
  );
});

const FILTER_SCENARIO = [
  HEADER,
  "1980;Movie A;Studio;Producer A;yes",
  "1980;Movie B;Studio;Producer B;",
  "1981;Movie C;Studio;Producer C;",
  "1982;Movie D;Studio;Producer D;yes",
].join("\n");

async function titles(app: Awaited<ReturnType<typeof startApp>>, query: string) {
  const listed = await movies(app, query);
  return listed.map((movie: { title: string }) => movie.title);
}

test("Movies can be filtered by year, by winner, and by both", async (t) => {
  const app = await startApp(t, FILTER_SCENARIO);

  assert.deepEqual(await titles(app, "?year=1980"), ["Movie A", "Movie B"]);
  assert.deepEqual(await titles(app, "?winner=true"), ["Movie A", "Movie D"]);
  assert.deepEqual(await titles(app, "?winner=false"), ["Movie B", "Movie C"]);
  assert.deepEqual(await titles(app, "?year=1980&winner=true"), ["Movie A"]);
  assert.deepEqual(await titles(app, "?year=1980&winner=false"), ["Movie B"]);
});

test("a filter that no Movie matches gives an empty list, and unknown parameters are ignored", async (t) => {
  const app = await startApp(t, FILTER_SCENARIO);

  assert.deepEqual(await movies(app, "?year=1999"), []);
  assert.deepEqual(await movies(app, "?year=1981&winner=true"), []);
  assert.deepEqual(await titles(app, "?year=1981&producer=Nobody&page=2"), ["Movie C"]);
});
