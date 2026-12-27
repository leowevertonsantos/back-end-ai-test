import assert from "node:assert/strict";
import { test } from "node:test";
import { rejectedRows, startApp } from "./support/app.ts";

test("between repeated rows of a Movie, the one that marks winner is kept, before or after the other", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;",
      "1980;Movie A;Studio A;Producer A;yes",
      "1981;Movie B;Studio B;Producer B;yes",
      "1981;Movie B;Studio B;Producer B;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 2, reason: "duplicate_movie", content: "1980;Movie A;Studio A;Producer A;" },
    { line: 5, reason: "duplicate_movie", content: "1981;Movie B;Studio B;Producer B;" },
  ]);
});

test("when no repeated row marks winner the first of the file is kept; when several do, the first of those", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;",
      "1980;Movie A;Studio A;Producer A;",
      "1981;Movie B;Studio B;Producer B;yes",
      "1981;Movie B;Studio B;Producer B;yes",
      "1982;Movie C;Studio C;Producer C;",
      "1982;Movie C;Studio C;Producer C;yes",
      "1982;Movie C;Studio C;Producer C;yes",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 3, reason: "duplicate_movie", content: "1980;Movie A;Studio A;Producer A;" },
    { line: 5, reason: "duplicate_movie", content: "1981;Movie B;Studio B;Producer B;yes" },
    { line: 6, reason: "duplicate_movie", content: "1982;Movie C;Studio C;Producer C;" },
    { line: 8, reason: "duplicate_movie", content: "1982;Movie C;Studio C;Producer C;yes" },
  ]);
});

test("identical rows apart from each other are each rejected with their own line", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      "",
      "1981;Movie B;Studio B;Producer B;",
      "1980;Movie A;Studio A;Producer A;yes",
      "   ",
      "",
      "1980;Movie A;Studio A;Producer A;yes",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 5, reason: "duplicate_movie", content: "1980;Movie A;Studio A;Producer A;yes" },
    { line: 8, reason: "duplicate_movie", content: "1980;Movie A;Studio A;Producer A;yes" },
  ]);
});

test("the same year and title with different Studios or Producers are different Movies", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;yes",
      "1980;Movie A;Studio B;Producer A;yes",
      "1980;Movie A;Studio A;Producer B;",
      "1980;Movie A;Studio A;Producer A, Producer B;",
      "1980;Movie A;Studio A;Producer B, Producer A;",
      "1980;movie a;Studio A;Producer A;",
      "1981;Movie A;Studio A;Producer A;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), []);
});

test("rows that differ only by spaces or by how the Producers are separated are the same Movie", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A, Studio B;Producer A and Producer B;yes",
      " 1980 ; Movie A ; Studio A,Studio B ;Producer  A,  Producer B;",
      "1980;Movie A;Studio A, Studio B;Producer A, AND Producer B;",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    {
      line: 3,
      reason: "duplicate_movie",
      content: " 1980 ; Movie A ; Studio A,Studio B ;Producer  A,  Producer B;",
    },
    {
      line: 4,
      reason: "duplicate_movie",
      content: "1980;Movie A;Studio A, Studio B;Producer A, AND Producer B;",
    },
  ]);
});

test("winner is marked by yes in any letter case and with outer spaces, and by nothing else", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers;winner",
      "1980;Movie A;Studio A;Producer A;",
      "1980;Movie A;Studio A;Producer A;Yes",
      "1981;Movie B;Studio B;Producer B;no",
      "1981;Movie B;Studio B;Producer B; YES ",
      "1982;Movie C;Studio C;Producer C;",
      "1982;Movie C;Studio C;Producer C;yess",
      "1983;Movie D;Studio D;Producer D;no",
      "1983;Movie D;Studio D;Producer D;true",
    ].join("\n"),
  );

  assert.deepEqual(await rejectedRows(app), [
    { line: 2, reason: "duplicate_movie", content: "1980;Movie A;Studio A;Producer A;" },
    { line: 4, reason: "duplicate_movie", content: "1981;Movie B;Studio B;Producer B;no" },
    { line: 7, reason: "duplicate_movie", content: "1982;Movie C;Studio C;Producer C;yess" },
    { line: 9, reason: "duplicate_movie", content: "1983;Movie D;Studio D;Producer D;true" },
  ]);
});
