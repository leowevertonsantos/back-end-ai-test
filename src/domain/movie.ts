/** A nominee of the Worst Picture category in a given year. */
export type Movie = {
  readonly year: number;
  readonly title: string;
  readonly studios: readonly string[];
  /** In the order of the credit. */
  readonly producers: readonly string[];
  readonly winner: boolean;
};
