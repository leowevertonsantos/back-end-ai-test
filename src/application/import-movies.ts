import { resolveDuplicateMovies } from "../domain/duplicate-movies.ts";
import type { RejectedRow } from "../domain/rejected-row.ts";
import { applyRowRules } from "../domain/row-rules.ts";
import type { CsvReader, MovieRepository } from "./ports.ts";

export type ImportResult = {
  readonly movieCount: number;
  readonly rejectedRows: readonly RejectedRow[];
  readonly warnings: readonly string[];
};

/**
 * The Import: reads the CSV file, applies the business rules and stores the
 * outcome. It does not log: the caller decides what to do with the result.
 */
export function importMovies(reader: CsvReader, repository: MovieRepository): ImportResult {
  const file = reader.read();
  const { acceptedRows, rejectedRows: rejectedByRowRules } = applyRowRules(file.rows);
  const { movies, rejectedRows: rejectedAsDuplicates } = resolveDuplicateMovies(acceptedRows);

  const rejectedRows = [...file.rejectedRows, ...rejectedByRowRules, ...rejectedAsDuplicates].sort(
    (a, b) => a.line - b.line,
  );

  repository.saveImport({ movies, rejectedRows });

  return { movieCount: movies.length, rejectedRows, warnings: file.warnings };
}
