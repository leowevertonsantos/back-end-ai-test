import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApp } from "../src/app.ts";
import { rejectedRows, startApp, writeCsv } from "./support/app.ts";

test("the factory rejects when the file does not exist", async () => {
  await assert.rejects(
    buildApp({ csvPath: "/no/such/directory/movies.csv", logger: false }),
    /Cannot read the CSV file "\/no\/such\/directory\/movies\.csv"/,
  );
});

test("the factory rejects when the header lacks a required column", async (t) => {
  const csvPath = await writeCsv(
    t,
    ["year;title;studios;winner", "1980;Movie A;Studio A;yes"].join("\n"),
  );

  await assert.rejects(
    buildApp({ csvPath, logger: false }),
    /header lacks required columns: producers/,
  );
});

test("the factory rejects when the file is empty", async (t) => {
  const csvPath = await writeCsv(t, "");

  await assert.rejects(buildApp({ csvPath, logger: false }), /is empty/);
});

test("the application starts with a file that has only the header", async (t) => {
  const app = await startApp(t, "year;title;studios;producers;winner\n");

  assert.deepEqual(await rejectedRows(app), []);
});

test("columns are found by name, in any order and letter case", async (t) => {
  const app = await startApp(
    t,
    [
      " Winner ;PRODUCERS;Title;Year;Studios",
      "yes;Producer A;Movie A;1980;Studio A",
      ";Producer B;;1981;Studio B",
      ";;Movie C;1982;Studio C",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "empty_title", content: ";Producer B;;1981;Studio B" },
    { line: 4, reason: "no_producers", content: ";;Movie C;1982;Studio C" },
  ]);
});

test("optional columns and fields may be missing: no winner column, no winner field, no Studio", async (t) => {
  const withoutWinnerColumn = await startApp(
    t,
    ["year;title;studios;producers", "1980;Movie A;Studio A;Producer A"].join("\n"),
  );
  const withoutOptionalFields = await startApp(
    t,
    [
      "year;title;producers;studios;winner",
      "1980;Movie A;Producer A",
      "1981;Movie B;Producer B;;yes",
      "1982;Movie C;Producer C;Studio C",
    ].join("\n"),
  );

  for (const app of [withoutWinnerColumn, withoutOptionalFields]) {
    assert.deepEqual(await rejectedRows(app), []);
  }
});

test("LF and CRLF mixed in the same file, after a BOM, are read the same way", async (t) => {
  const app = await startApp(
    t,
    "\uFEFFyear;title;studios;producers;winner\n" +
      "1980;Movie A;Studio A;Producer A;yes\r\n" +
      "19x1;Movie B;Studio B;Producer B;\n" +
      "1982;Movie C;Studio C;Producer C;\r\n" +
      "19x3;Movie D;Studio D;Producer D;yes\r\n" +
      "1984;Movie E;Studio E;Producer E;\n",
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "invalid_year", content: "19x1;Movie B;Studio B;Producer B;" },
    { line: 5, reason: "invalid_year", content: "19x3;Movie D;Studio D;Producer D;yes" },
  ]);
});

test("a file that starts with CRLF and then uses LF does not join rows", async (t) => {
  const app = await startApp(
    t,
    "year;title;studios;producers;winner\r\n" +
      "1980;Movie A;Studio A;Producer A;yes\n" +
      "19x1;Movie B;Studio B;Producer B;\n" +
      "1982;Movie C;Studio C;Producer C;\r\n" +
      "19x3;Movie D;Studio D;Producer D;yes\n",
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "invalid_year", content: "19x1;Movie B;Studio B;Producer B;" },
    { line: 5, reason: "invalid_year", content: "19x3;Movie D;Studio D;Producer D;yes" },
  ]);
});
