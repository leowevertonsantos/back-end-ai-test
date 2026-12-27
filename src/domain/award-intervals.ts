/** The credit of a Producer in a winner, placed in the year of that Movie. */
export type Win = {
  readonly producer: string;
  readonly year: number;
};

/** The difference in years between two consecutive Wins of a Producer. */
export type AwardInterval = {
  readonly producer: string;
  readonly interval: number;
  readonly previousWin: number;
  readonly followingWin: number;
};

export type AwardIntervals = {
  /** Every Award interval with the smallest value. */
  readonly min: readonly AwardInterval[];
  /** Every Award interval with the largest value. */
  readonly max: readonly AwardInterval[];
};

/**
 * Forms one Award interval for each pair of consecutive Wins of the same
 * Producer and keeps the shortest and the longest ones, with every tie.
 *
 * The Wins must come ordered by Producer and year, so that consecutive Wins
 * of a Producer are neighbours in the list.
 */
export function calculateAwardIntervals(wins: readonly Win[]): AwardIntervals {
  const intervals: AwardInterval[] = [];
  // Found in the same pass, and not with Math.min(...values): spreading one
  // argument per interval overflows the call stack with a large file.
  let shortest = Number.POSITIVE_INFINITY;
  let longest = Number.NEGATIVE_INFINITY;

  wins.forEach((following, index) => {
    const previous = wins[index - 1];
    if (previous?.producer !== following.producer) return;

    const interval = following.year - previous.year;
    if (interval < shortest) shortest = interval;
    if (interval > longest) longest = interval;

    intervals.push({
      producer: following.producer,
      interval,
      previousWin: previous.year,
      followingWin: following.year,
    });
  });

  intervals.sort(byPreviousWinThenProducer);

  return {
    min: intervals.filter(({ interval }) => interval === shortest),
    max: intervals.filter(({ interval }) => interval === longest),
  };
}

/**
 * Names are compared by the binary order of the string, with no language
 * rule, so the result does not depend on the machine.
 */
function byPreviousWinThenProducer(a: AwardInterval, b: AwardInterval): number {
  if (a.previousWin !== b.previousWin) return a.previousWin - b.previousWin;
  if (a.producer !== b.producer) return a.producer < b.producer ? -1 : 1;
  return a.followingWin - b.followingWin;
}
