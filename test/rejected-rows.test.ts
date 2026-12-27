import assert from "node:assert/strict";
import { test } from "node:test";
import { movies, rejectedRows, startApp } from "./support/app.ts";

test("a row whose year is not a positive integer becomes a Rejected row", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Good Movie;Studio A;Producer A;yes",
      "19x0;Some Title;Some Studio;Some Producer;yes",
      "1981;Another Movie;Studio B;Producer B;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 3,
      reason: "invalid_year",
      content: "19x0;Some Title;Some Studio;Some Producer;yes",
    },
  ]);
});

test("a row with an empty title becomes a Rejected row", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Good Movie;Studio A;Producer A;yes",
      "1981;   ;Studio B;Producer B;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "empty_title", content: "1981;   ;Studio B;Producer B;" },
  ]);
});

test("a row left with no Producer after the split becomes a Rejected row", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;No Credit;Studio A;;yes",
      "1981;Only Separators;Studio B; , and ,;",
      "1982;Only The Word;Studio C;AND;",
      "1983;Good Movie;Studio D;Producer D;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 2, reason: "no_producers", content: "1980;No Credit;Studio A;;yes" },
    { line: 3, reason: "no_producers", content: "1981;Only Separators;Studio B; , and ,;" },
    { line: 4, reason: "no_producers", content: "1982;Only The Word;Studio C;AND;" },
  ]);
});

test("a row with more than one problem is rejected for the first reason that applies", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "year?;;Studio A;;yes",
      "1981;;Studio B;;yes",
      "1982;Has Year And Title;Studio C;;yes",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 2, reason: "invalid_year", content: "year?;;Studio A;;yes" },
    { line: 3, reason: "empty_title", content: "1981;;Studio B;;yes" },
    { line: 4, reason: "no_producers", content: "1982;Has Year And Title;Studio C;;yes" },
  ]);
});

test("a row without enough fields to reach every required column becomes a Rejected row", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Short Row;Studio A",
      "1981;Good Movie;Studio B;Producer B;yes",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 2, reason: "column_mismatch", content: "1980;Short Row;Studio A" },
  ]);
});

test("a row with an extra field that has content becomes a Rejected row", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Good Movie;Studio A;Producer A;yes",
      "1981;Shifted Row;Studio B;Other Studio;Producer B;yes",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 3,
      reason: "column_mismatch",
      content: "1981;Shifted Row;Studio B;Other Studio;Producer B;yes",
    },
  ]);
});

test("a semicolon left over at the end of every row rejects none of them", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes;",
      "1981;Movie B;Studio B;Producer B;;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), []);
});

test("a semicolon left over at the end of the header too rejects no row", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner;",
      "1980;Movie A;Studio A;Producer A;yes;",
      "1981;Movie B;Studio B;Producer B;;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), []);
});

test("a field under a header column with no name is an extra field", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;;producers;winner",
      "1980;Movie A;Studio A;;Producer A;yes",
      "1981;Movie B;Studio B;Other Studio;Producer B;yes",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 3,
      reason: "column_mismatch",
      content: "1981;Movie B;Studio B;Other Studio;Producer B;yes",
    },
  ]);
});

test("blank lines are ignored, but a row with only separators is rejected", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "",
      "1980;Movie A;Studio A;Producer A;yes",
      "   ",
      ";;;;",
      "1981;Movie B;Studio B;Producer B;",
      "",
      "  ",
      "",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [{ line: 5, reason: "invalid_year", content: ";;;;" }]);
});

test("the line is the physical one and the content has no line break, with CRLF and blank lines", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      "",
      "",
      "19x1;Movie B;Studio B;Producer B;",
      "1982;Movie C;Studio C;Producer C;",
      "",
    ].join("\r\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 5, reason: "invalid_year", content: "19x1;Movie B;Studio B;Producer B;" },
  ]);
});

test("a Rejected row spanning two lines has the line where it starts and keeps its inner line break", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      '19x1;"Movie B',
      'second line";Studio B;Producer B;',
      "19x2;Movie C;Studio C;Producer C;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 3,
      reason: "invalid_year",
      content: '19x1;"Movie B\nsecond line";Studio B;Producer B;',
    },
    { line: 5, reason: "invalid_year", content: "19x2;Movie C;Studio C;Producer C;" },
  ]);
});

test("with CRLF inside quotes, each later Rejected row has the number of its own physical line", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      '1981;"Movie B',
      "second line",
      'third line";Studio B;Producer B;',
      "19x2;Movie C;Studio C;Producer C;",
      "1983;;Studio D;Producer D;",
    ].join("\r\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 6, reason: "invalid_year", content: "19x2;Movie C;Studio C;Producer C;" },
    { line: 7, reason: "empty_title", content: "1983;;Studio D;Producer D;" },
  ]);
});

test("a Rejected row spanning three CRLF lines has the line where it starts", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      '19x1;"Movie B',
      "second line",
      'third line";Studio B;Producer B;',
      "1982;Movie C;Studio C;Producer C;",
    ].join("\r\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 3,
      reason: "invalid_year",
      content: '19x1;"Movie B\r\nsecond line\r\nthird line";Studio B;Producer B;',
    },
  ]);
});

test("a quote opened and never closed becomes a single Rejected row with the rest of the file", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      "19x1;Movie B;Studio B;Producer B;",
      '1982;"Movie C;Studio C;Producer C;',
      "1983;Movie D;Studio D;Producer D;yes",
      "19x4;Movie E;Studio E;Producer E;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "invalid_year", content: "19x1;Movie B;Studio B;Producer B;" },
    {
      line: 4,
      reason: "malformed_row",
      content: [
        '1982;"Movie C;Studio C;Producer C;',
        "1983;Movie D;Studio D;Producer D;yes",
        "19x4;Movie E;Studio E;Producer E;",
      ].join("\n"),
    },
  ]);
});

test("blank lines after a never closed quote do not change its line nor end up in its content", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      "",
      '1981;"Movie B;Studio B;Producer B;',
      "1982;Movie C;Studio C;Producer C;",
      "",
      "",
      "",
    ].join("\r\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 4,
      reason: "malformed_row",
      content: '1981;"Movie B;Studio B;Producer B;\r\n1982;Movie C;Studio C;Producer C;',
    },
  ]);
});

test("a quoted field may contain the separator, and quotes inside a field are plain text", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      '1980;"Movie A; The Sequel";Studio A;Producer A;yes',
      '1981;The "Best" Movie;Studio B;Producer B;',
      "19x2;Movie C;Studio C;Producer C;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 4, reason: "invalid_year", content: "19x2;Movie C;Studio C;Producer C;" },
  ]);
});

test("a year too large to be an exact integer becomes a Rejected row and does not break GET /movies", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      "19801980198019801;Movie B;Studio B;Producer B;",
      "9007199254740992;Movie C;Studio C;Producer C;",
      "9007199254740991;Movie D;Studio D;Producer D;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "invalid_year", content: "19801980198019801;Movie B;Studio B;Producer B;" },
    { line: 4, reason: "invalid_year", content: "9007199254740992;Movie C;Studio C;Producer C;" },
  ]);
  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio A"],
      producers: ["Producer A"],
      winner: true,
    },
    {
      year: 9007199254740991,
      title: "Movie D",
      studios: ["Studio D"],
      producers: ["Producer D"],
      winner: false,
    },
  ]);
});

test("a year that is zero, negative, fractional or not made of digits only becomes a Rejected row and does not break GET /movies", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "0;Movie A;Studio A;Producer A;yes",
      "-1980;Movie B;Studio B;Producer B;yes",
      "1980.5;Movie C;Studio C;Producer C;",
      "0000;Movie D;Studio D;Producer D;",
      "1980;Movie E;Studio E;Producer E;yes",
      "1e3;Movie F;Studio F;Producer F;",
      "0x7BC;Movie G;Studio G;Producer G;",
      "+1980;Movie H;Studio H;Producer H;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 2, reason: "invalid_year", content: "0;Movie A;Studio A;Producer A;yes" },
    { line: 3, reason: "invalid_year", content: "-1980;Movie B;Studio B;Producer B;yes" },
    { line: 4, reason: "invalid_year", content: "1980.5;Movie C;Studio C;Producer C;" },
    { line: 5, reason: "invalid_year", content: "0000;Movie D;Studio D;Producer D;" },
    { line: 7, reason: "invalid_year", content: "1e3;Movie F;Studio F;Producer F;" },
    { line: 8, reason: "invalid_year", content: "0x7BC;Movie G;Studio G;Producer G;" },
    { line: 9, reason: "invalid_year", content: "+1980;Movie H;Studio H;Producer H;" },
  ]);
  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie E",
      studios: ["Studio E"],
      producers: ["Producer E"],
      winner: true,
    },
  ]);
});

test("an extra field with only spaces is ignored and the row is imported", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes;   ",
      "1981;Movie B;Studio B;Producer B;; ;\t;  ",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), []);
  assert.deepEqual(await movies(app), [
    {
      year: 1980,
      title: "Movie A",
      studios: ["Studio A"],
      producers: ["Producer A"],
      winner: true,
    },
    {
      year: 1981,
      title: "Movie B",
      studios: ["Studio B"],
      producers: ["Producer B"],
      winner: false,
    },
  ]);
});
