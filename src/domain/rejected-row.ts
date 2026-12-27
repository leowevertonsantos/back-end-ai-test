/** Why the Import left a row out. A row is rejected for the first reason that applies, in this order. */
export const REJECTION_REASONS = [
  "malformed_row",
  "column_mismatch",
  "invalid_year",
  "empty_title",
  "no_producers",
  "duplicate_movie",
] as const;

export type RejectionReason = (typeof REJECTION_REASONS)[number];

/** A row of the CSV file that the Import did not turn into a Movie. */
export type RejectedRow = {
  /** Physical line of the file where the row starts; the header is line 1. */
  readonly line: number;
  readonly reason: RejectionReason;
  /** The row exactly as written in the file, without its final line break. */
  readonly content: string;
};
