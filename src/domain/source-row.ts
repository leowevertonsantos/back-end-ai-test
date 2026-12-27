/** A row as read from the CSV file, before any business rule: every field is still text. */
export type SourceRow = {
  readonly line: number;
  readonly content: string;
  readonly year: string;
  readonly title: string;
  readonly studios: string;
  readonly producers: string;
  readonly winner: string;
};
