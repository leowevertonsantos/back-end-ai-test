import type { Win } from "../domain/award-intervals.ts";
import type { Movie } from "../domain/movie.ts";
import type { RejectedRow } from "../domain/rejected-row.ts";
import type { SourceRow } from "../domain/source-row.ts";

/** What the reader found in the CSV file. */
export type CsvFile = {
  readonly rows: readonly SourceRow[];
  /** Rows rejected while reading, for problems of file format. */
  readonly rejectedRows: readonly RejectedRow[];
  /** Messages about the file as a whole that do not prevent the Import. */
  readonly warnings: readonly string[];
};

/** Reads the CSV file. Throws when the file as a whole cannot be used. */
export type CsvReader = {
  read(): CsvFile;
};

/** What the Import stores. */
export type ImportedData = {
  readonly movies: readonly Movie[];
  readonly rejectedRows: readonly RejectedRow[];
};

/** Each filter narrows the list; without filters, every Movie is listed. */
export type MovieFilters = {
  readonly year?: number;
  readonly winner?: boolean;
};

export type MovieRepository = {
  saveImport(data: ImportedData): void;
  /** Movies ordered by year, then by title, then by their order in the file. */
  listMovies(filters: MovieFilters): Movie[];
  /** One Win per Producer credited in each winner, ordered by Producer and year. */
  listWins(): Win[];
  /** Rejected rows ordered by line. */
  listRejectedRows(): RejectedRow[];
};
