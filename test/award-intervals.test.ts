import assert from "node:assert/strict";
import { test } from "node:test";
import { awardIntervals, startApp } from "./support/app.ts";

const HEADER = "year;title;studios;producers;winner";

test("with no Producer having two Wins, min and max are empty", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1981;Movie B;Studio;Producer B;yes",
      "1982;Movie C;Studio;Producer A;",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), { min: [], max: [] });
});

test("the only Award interval appears in both min and max", async (t) => {
  const app = await startApp(
    t,
    [HEADER, "1980;Movie A;Studio;Producer A;yes", "1985;Movie B;Studio;Producer A;yes"].join("\n"),
  );

  const onlyInterval = {
    producer: "Producer A",
    interval: 5,
    previousWin: 1980,
    followingWin: 1985,
  };
  assert.deepEqual(await awardIntervals(app), { min: [onlyInterval], max: [onlyInterval] });
});

test("every Producer tied at the shortest or at the longest Award interval is listed", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1981;Movie B;Studio;Producer A;yes",
      "1990;Movie C;Studio;Producer B;yes",
      "1991;Movie D;Studio;Producer B;yes",
      "1982;Movie E;Studio;Producer C;yes",
      "1992;Movie F;Studio;Producer C;yes",
      "2000;Movie G;Studio;Producer D;yes",
      "2010;Movie H;Studio;Producer D;yes",
      "1983;Movie I;Studio;Producer E;yes",
      "1988;Movie J;Studio;Producer E;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), {
    min: [
      { producer: "Producer A", interval: 1, previousWin: 1980, followingWin: 1981 },
      { producer: "Producer B", interval: 1, previousWin: 1990, followingWin: 1991 },
    ],
    max: [
      { producer: "Producer C", interval: 10, previousWin: 1982, followingWin: 1992 },
      { producer: "Producer D", interval: 10, previousWin: 2000, followingWin: 2010 },
    ],
  });
});

test("a Producer with three Wins has one Award interval per pair of consecutive Wins, not one from first to last", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1982;Movie B;Studio;Producer A;yes",
      "1990;Movie C;Studio;Producer A;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Producer A", interval: 2, previousWin: 1980, followingWin: 1982 }],
    max: [{ producer: "Producer A", interval: 8, previousWin: 1982, followingWin: 1990 }],
  });
});

test("the same Producer appears twice in a list when two of their Award intervals are equal", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1983;Movie B;Studio;Producer A;yes",
      "1986;Movie C;Studio;Producer A;yes",
    ].join("\n"),
  );

  const both = [
    { producer: "Producer A", interval: 3, previousWin: 1980, followingWin: 1983 },
    { producer: "Producer A", interval: 3, previousWin: 1983, followingWin: 1986 },
  ];
  assert.deepEqual(await awardIntervals(app), { min: both, max: both });
});

test("two Wins of a Producer in the same year give an Award interval of 0", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1980;Movie B;Studio;Producer A;yes",
      "1990;Movie C;Studio;Producer A;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Producer A", interval: 0, previousWin: 1980, followingWin: 1980 }],
    max: [{ producer: "Producer A", interval: 10, previousWin: 1980, followingWin: 1990 }],
  });
});

test("three Wins of a Producer in the same year give two equal Award intervals of 0", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1980;Movie B;Studio;Producer A;yes",
      "1980;Movie C;Studio;Producer A;yes",
    ].join("\n"),
  );

  const zero = { producer: "Producer A", interval: 0, previousWin: 1980, followingWin: 1980 };
  assert.deepEqual(await awardIntervals(app), { min: [zero, zero], max: [zero, zero] });
});

test("a Movie that was nominated and did not win is not a Win", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1981;Movie B;Studio;Producer A;",
      "1990;Movie C;Studio;Producer A;yes",
    ].join("\n"),
  );

  const onlyInterval = {
    producer: "Producer A",
    interval: 10,
    previousWin: 1980,
    followingWin: 1990,
  };
  assert.deepEqual(await awardIntervals(app), { min: [onlyInterval], max: [onlyInterval] });
});

test("years without a winner and rows out of year order do not change the result", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1990;Movie C;Studio;Producer A;yes",
      "1983;Movie D;Studio;Producer B;",
      "1980;Movie A;Studio;Producer A;yes",
      "1984;Movie B;Studio;Producer A;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Producer A", interval: 4, previousWin: 1980, followingWin: 1984 }],
    max: [{ producer: "Producer A", interval: 6, previousWin: 1984, followingWin: 1990 }],
  });
});

test("names written differently are different Producers", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "2008;Movie A;Studio;Michael DeLuca;yes",
      "2010;Movie B;Studio;michael deluca;yes",
      "2015;Movie C;Studio;Michael De Luca;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), { min: [], max: [] });
});

test("outer spaces and repeated spaces in a name do not make a new Producer", async (t) => {
  const app = await startApp(
    t,
    [HEADER, "1980;Movie A;Studio;  Producer   A ;yes", "1984;Movie B;Studio;Producer A;yes"].join(
      "\n",
    ),
  );

  const onlyInterval = {
    producer: "Producer A",
    interval: 4,
    previousWin: 1980,
    followingWin: 1984,
  };
  assert.deepEqual(await awardIntervals(app), { min: [onlyInterval], max: [onlyInterval] });
});

test('Producers are split by comma, by " and " and by ", and ", and each one gets their own Win', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A, Producer B and Producer C;yes",
      "1982;Movie B;Studio;Producer C, and Producer B;yes",
      "1982;Movie C;Studio;Producer A;yes",
    ].join("\n"),
  );

  const everyProducer = [
    { producer: "Producer A", interval: 2, previousWin: 1980, followingWin: 1982 },
    { producer: "Producer B", interval: 2, previousWin: 1980, followingWin: 1982 },
    { producer: "Producer C", interval: 2, previousWin: 1980, followingWin: 1982 },
  ];
  assert.deepEqual(await awardIntervals(app), { min: everyProducer, max: everyProducer });
});

test('"A,and B" and "A AND B" are the Producers A and B', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A,and Producer B;yes",
      "1983;Movie B;Studio;Producer A AND Producer B;yes",
    ].join("\n"),
  );

  const both = [
    { producer: "Producer A", interval: 3, previousWin: 1980, followingWin: 1983 },
    { producer: "Producer B", interval: 3, previousWin: 1980, followingWin: 1983 },
  ];
  assert.deepEqual(await awardIntervals(app), { min: both, max: both });
});

test('"A AND B" in one winner and "A and B" in another give the Award intervals of A and of B', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A AND Producer B;yes",
      "1984;Movie B;Studio;Producer A and Producer B;yes",
    ].join("\n"),
  );

  const both = [
    { producer: "Producer A", interval: 4, previousWin: 1980, followingWin: 1984 },
    { producer: "Producer B", interval: 4, previousWin: 1980, followingWin: 1984 },
  ];
  assert.deepEqual(await awardIntervals(app), { min: both, max: both });
});

test('"Wes Anderson" and "Andy Sand" stay one Producer each, with the whole name', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Wes Anderson;yes",
      "1982;Movie B;Studio;Wes Anderson;yes",
      "1990;Movie C;Studio;Andy Sand;yes",
      "1995;Movie D;Studio;Andy Sand;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Wes Anderson", interval: 2, previousWin: 1980, followingWin: 1982 }],
    max: [{ producer: "Andy Sand", interval: 5, previousWin: 1990, followingWin: 1995 }],
  });
});

test('a hyphen does not delimit the word "and", and a field starting with it gives only the name after it', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Rock-and-Roll Bob;yes",
      "1981;Movie B;Studio;Rock-and-Roll Bob;yes",
      "1990;Movie C;Studio;and Producer B;yes",
      "1995;Movie D;Studio;Producer B;yes",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Rock-and-Roll Bob", interval: 1, previousWin: 1980, followingWin: 1981 }],
    max: [{ producer: "Producer B", interval: 5, previousWin: 1990, followingWin: 1995 }],
  });
});

test("a Producer repeated in the credit of the same Movie has one Win, not an Award interval of 0", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A, Producer A and  Producer  A;yes",
      "1985;Movie B;Studio;Producer A;yes",
    ].join("\n"),
  );

  const onlyInterval = {
    producer: "Producer A",
    interval: 5,
    previousWin: 1980,
    followingWin: 1985,
  };
  assert.deepEqual(await awardIntervals(app), { min: [onlyInterval], max: [onlyInterval] });
});

test("the items of a list are ordered by previousWin and then by producer", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1990;Movie A;Studio;Producer A;yes",
      "1992;Movie B;Studio;Producer A;yes",
      "1980;Movie C;Studio;Producer C;yes",
      "1982;Movie D;Studio;Producer C;yes",
      "1980;Movie E;Studio;Producer B;yes",
      "1982;Movie F;Studio;Producer B;yes",
      "1970;Movie G;Studio;producer d;yes",
      "1972;Movie H;Studio;producer d;yes",
      "1970;Movie I;Studio;Producer Z;yes",
      "1972;Movie J;Studio;Producer Z;yes",
    ].join("\n"),
  );

  const ordered = [
    { producer: "Producer Z", interval: 2, previousWin: 1970, followingWin: 1972 },
    { producer: "producer d", interval: 2, previousWin: 1970, followingWin: 1972 },
    { producer: "Producer B", interval: 2, previousWin: 1980, followingWin: 1982 },
    { producer: "Producer C", interval: 2, previousWin: 1980, followingWin: 1982 },
    { producer: "Producer A", interval: 2, previousWin: 1990, followingWin: 1992 },
  ];
  assert.deepEqual(await awardIntervals(app), { min: ordered, max: ordered });
});

test("a winner repeated in the file does not make an Award interval of 0", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;yes",
      "1980;Movie A;Studio;Producer A;yes",
      "1985;Movie B;Studio;Producer A;yes",
    ].join("\n"),
  );

  const onlyInterval = {
    producer: "Producer A",
    interval: 5,
    previousWin: 1980,
    followingWin: 1985,
  };
  assert.deepEqual(await awardIntervals(app), { min: [onlyInterval], max: [onlyInterval] });
});

test("two winners with the same year and title and different credits are two Wins of a shared Producer", async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio A;Producer A, Producer B;yes",
      "1980;Movie A;Studio B;Producer A, Producer C;yes",
    ].join("\n"),
  );

  const zero = { producer: "Producer A", interval: 0, previousWin: 1980, followingWin: 1980 };
  assert.deepEqual(await awardIntervals(app), { min: [zero], max: [zero] });
});

test('"Yes" and " YES " are Wins, while "no" and "yess" are not', async (t) => {
  const app = await startApp(
    t,
    [
      HEADER,
      "1980;Movie A;Studio;Producer A;Yes",
      "1983;Movie B;Studio;Producer A; YES ",
      "1984;Movie C;Studio;Producer A;no",
      "1985;Movie D;Studio;Producer A;yess",
    ].join("\n"),
  );

  const onlyInterval = {
    producer: "Producer A",
    interval: 3,
    previousWin: 1980,
    followingWin: 1983,
  };
  assert.deepEqual(await awardIntervals(app), { min: [onlyInterval], max: [onlyInterval] });
});

test("without the winner column no Movie is a winner and the lists are empty", async (t) => {
  const app = await startApp(
    t,
    [
      "year;title;studios;producers",
      "1980;Movie A;Studio;Producer A",
      "1985;Movie B;Studio;Producer A",
    ].join("\n"),
  );

  assert.deepEqual(await awardIntervals(app), { min: [], max: [] });
});

test("a semicolon left over at the end of every row gives the same Award intervals as the file without it", async (t) => {
  const rows = [
    "1980;Movie A;Studio;Producer A;yes",
    "1981;Movie B;Studio;Producer A;yes",
    "1990;Movie C;Studio;Producer B;yes",
    "1999;Movie D;Studio;Producer B;yes",
    "1995;Movie E;Studio;Producer C;",
  ];
  const leftOver = (row: string) => `${row};`;

  const plain = await startApp(t, [HEADER, ...rows].join("\n"));
  const inRows = await startApp(t, [HEADER, ...rows.map(leftOver)].join("\n"));
  const inHeaderToo = await startApp(t, [HEADER, ...rows].map(leftOver).join("\n"));

  const expected = {
    min: [{ producer: "Producer A", interval: 1, previousWin: 1980, followingWin: 1981 }],
    max: [{ producer: "Producer B", interval: 9, previousWin: 1990, followingWin: 1999 }],
  };
  assert.deepEqual(await awardIntervals(plain), expected);
  assert.deepEqual(await awardIntervals(inRows), expected);
  assert.deepEqual(await awardIntervals(inHeaderToo), expected);
});

test("a file with 150,000 Award intervals is answered like any other", async (t) => {
  // One Producer wins 150,001 times: the first interval is 1, the last is 3
  // and every one of the 149,998 between them is 2.
  const rows = [HEADER, "1;Movie 0;Studio;Producer A;yes", "2;Movie 1;Studio;Producer A;yes"];
  let year = 2;
  for (let index = 2; index < 150_000; index++) {
    year += 2;
    rows.push(`${year};Movie ${index};Studio;Producer A;yes`);
  }
  const lastYear = year + 3;
  rows.push(`${lastYear};Movie 150000;Studio;Producer A;yes`);

  const app = await startApp(t, rows.join("\n"));

  assert.deepEqual(await awardIntervals(app), {
    min: [{ producer: "Producer A", interval: 1, previousWin: 1, followingWin: 2 }],
    max: [{ producer: "Producer A", interval: 3, previousWin: year, followingWin: lastYear }],
  });
});
