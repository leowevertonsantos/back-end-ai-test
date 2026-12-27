import assert from "node:assert/strict";
import { test } from "node:test";
import { awardIntervals, movies, rejectedRows, startApp } from "./support/app.ts";

const HEADER = "year;title;studios;producers;winner";

async function titles(app: Awaited<ReturnType<typeof startApp>>, query = "") {
  const listed = await movies(app, query);
  return listed.map((movie: { title: string }) => movie.title);
}

test("the same Movies written with a BOM, with CRLF, with mixed line breaks and with blank lines give the same answers", async (t) => {
  const rows = [
    HEADER,
    "1980;Movie A;Studio A, Studio B;Producer A and Producer B;yes",
    "1981;Movie B;Studio C;Producer C;",
    "1984;Movie C;Studio A;Producer A;yes",
    "1990;Movie D;;Producer B;yes",
  ];
  const [header, first, second, third, fourth] = rows;

  const plain = await startApp(t, rows.join("\n"));
  const variants = {
    "with a BOM": `\uFEFF${rows.join("\n")}`,
    "with CRLF": `${rows.join("\r\n")}\r\n`,
    "with LF and CRLF mixed": `${header}\n${first}\r\n${second}\n${third}\r\n${fourth}`,
    "with CRLF and LF mixed": `${header}\r\n${first}\n${second}\r\n${third}\n${fourth}\r\n`,
    "with blank lines": `${header}\n\n${first}\n   \n${second}\r\n\r\n${third}\n${fourth}\n\n  \n\n`,
  };

  const expectedMovies = await movies(plain);
  const expectedIntervals = await awardIntervals(plain);
  assert.equal(expectedMovies.length, 4);
  assert.deepEqual(expectedIntervals, {
    min: [{ producer: "Producer A", interval: 4, previousWin: 1980, followingWin: 1984 }],
    max: [{ producer: "Producer B", interval: 10, previousWin: 1980, followingWin: 1990 }],
  });

  for (const [form, csv] of Object.entries(variants)) {
    const variant = await startApp(t, csv);
    const listed = await movies(variant);

    assert.deepEqual(listed, expectedMovies, form);
    assert.deepEqual(await awardIntervals(variant), expectedIntervals, form);
    assert.deepEqual(await rejectedRows(variant), [], form);
    // No value carries a leftover CR or LF, such as the last field of a row.
    assert.doesNotMatch(JSON.stringify(listed), /\\r|\\n|\uFEFF/, form);
  }
});

test("the rows around a Rejected row are imported", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "19x1;Movie B;Studio;Producer B;",
      "1982;Movie C;Studio;Producer C;extra;yes",
      "1983;Movie D;Studio;Producer D;",
    ].join("\n"),
  );

  assert.deepEqual(await titles(app), ["Movie A", "Movie D"]);
});

test("after a never closed quote, the Movies before it are kept and the rows after it are not imported", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1981;Movie B;Studio;Producer B;",
      '1982;"Movie C;Studio;Producer C;',
      "1983;Movie D;Studio;Producer D;yes",
    ].join("\n"),
  );

  assert.deepEqual(await titles(app), ["Movie A", "Movie B"]);
  assert.deepEqual(await rejectedRows(app), [
    {
      line: 4,
      reason: "malformed_row",
      content: '1982;"Movie C;Studio;Producer C;\n1983;Movie D;Studio;Producer D;yes',
    },
  ]);
});

test("a quoted field keeps the separator and the line break it contains", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      '1980;"Movie A; The Sequel";"Studio A, Studio B";Producer A;yes',
      '1981;The "Best" Movie;Studio C;Producer B;',
      '1982;"Movie C',
      'Part Two";Studio D;Producer C;',
    ].join("\n"),
  );

  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie A; The Sequel",
      studios: ["Studio A", "Studio B"],
      producers: ["Producer A"],
      winner: true,
    },
    {
      year: 1981,
      title: 'The "Best" Movie',
      studios: ["Studio C"],
      producers: ["Producer B"],
      winner: false,
    },
    {
      year: 1982,
      title: "Movie C\nPart Two",
      studios: ["Studio D"],
      producers: ["Producer C"],
      winner: false,
    },
  ]);
});

test("columns in another order in the header are read by their names", async (t) => {
  const app = await startApp(
    t,
    [" Winner ;PRODUCERS;Title;Year;Studios", "yes;Producer A;Movie A;1980;Studio A"].join("\n"),
  );

  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio A"],
      producers: ["Producer A"],
      winner: true,
    },
  ]);
});

test('"Yes" and " YES " mark a winner, while "no", "yess", an empty field and a missing field do not', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;Yes",
      "1981;Movie B;Studio;Producer B; YES ",
      "1982;Movie C;Studio;Producer C;no",
      "1983;Movie D;Studio;Producer D;yess",
      "1984;Movie E;Studio;Producer E;",
      "1985;Movie F;Studio;Producer F",
    ].join("\n"),
  );

  assert.deepEqual(await titles(app, "?winner=true"), ["Movie A", "Movie B"]);
  assert.deepEqual(await titles(app, "?winner=false"), [
    "Movie C",
    "Movie D",
    "Movie E",
    "Movie F",
  ]);
});

test("without the winner column or the studios column, Movies are imported as not winners and with no Studio", async (t) => {
  const app = await startApp(
    t,
    ["year;title;producers", "1980;Movie A;Producer A", "1981;Movie B;Producer B"].join("\n"),
  );

  assert.deepEqual(await movies(app), [
    { year: 1980, title: "Movie A", studios: [], producers: ["Producer A"], winner: false },
    { year: 1981, title: "Movie B", studios: [], producers: ["Producer B"], winner: false },
  ]);
});

test("of the repeated rows of a Movie only the kept one is listed, as a winner when one of them marks it", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;",
      "1980;Movie A;Studio;Producer A;yes",
      "1981;Movie B;Studio;Producer B;",
      "1981;Movie B;Studio;Producer B;",
    ].join("\n"),
  );

  assert.deepEqual(await movies(app), [
    { year: 1980, title: "Movie A", studios: ["Studio"], producers: ["Producer A"], winner: true },
    { year: 1981, title: "Movie B", studios: ["Studio"], producers: ["Producer B"], winner: false },
  ]);
});

test("Movies with the same year and title and different credits are all listed", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio A;Producer A;yes",
      "1980;Movie A;Studio B;Producer A;",
      "1980;Movie A;Studio A;Producer B;",
    ].join("\n"),
  );

  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio A"],
      producers: ["Producer A"],
      winner: true,
    },
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio B"],
      producers: ["Producer A"],
      winner: false,
    },
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio A"],
      producers: ["Producer B"],
      winner: false,
    },
  ]);
});

test("a semicolon left over at the end of every row, and of the header, imports every Movie", async (t) => {
  const rows = [HEADER, "1980;Movie A;Studio;Producer A;yes", "1981;Movie B;Studio;Producer B;"];
  const [header, ...data] = rows;

  const plain = await startApp(t, rows.join("\n"));
  const inRows = await startApp(t, [header, ...data.map((row) => `${row};`)].join("\n"));
  const inHeaderToo = await startApp(t, rows.map((row) => `${row};`).join("\n"));

  const expected = await movies(plain);
  assert.equal(expected.length, 2);
  assert.deepEqual(await movies(inRows), expected);
  assert.deepEqual(await movies(inHeaderToo), expected);
});

test("with a file that has only the header, the three resources give empty lists", async (t) => {
  const app = await startApp(t, `${HEADER}\n`);

  assert.deepEqual(await movies(app), []);
  assert.deepEqual(await awardIntervals(app), { min: [], max: [] });
  assert.deepEqual(await rejectedRows(app), []);
});
