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
  readonly rejectedRows: readonly RejectedRow[];
};

export type MovieRepository = {
  saveImport(data: ImportedData): void;
  /** Rejected rows ordered by line. */
  listRejectedRows(): RejectedRow[];
};
