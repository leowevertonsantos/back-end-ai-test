import type { Movie } from "./movie.ts";
import type { RejectedRow } from "./rejected-row.ts";
import type { AcceptedRow } from "./row-rules.ts";

export type DuplicateResolution = {
  /** One per Movie, in file order. */
  readonly movies: readonly Movie[];
  readonly rejectedRows: readonly RejectedRow[];
};

/**
 * Only one row per Movie is imported (ADR-0002). Among the rows of the same
 * Movie, the first that marks winner is kept; if none does, the first of the
 * file. The others become Rejected rows.
 */
export function resolveDuplicateMovies(acceptedRows: readonly AcceptedRow[]): DuplicateResolution {
  const rowsByMovie = new Map<string, AcceptedRow[]>();
  for (const row of acceptedRows) {
    const identity = movieIdentity(row.movie);
    rowsByMovie.set(identity, [...(rowsByMovie.get(identity) ?? []), row]);
  }

  const keptRows = new Set<AcceptedRow>();
  for (const rows of rowsByMovie.values()) {
    const kept = rows.find((row) => row.movie.winner) ?? rows[0];
    if (kept !== undefined) keptRows.add(kept);
  }

  return {
    movies: acceptedRows.filter((row) => keptRows.has(row)).map((row) => row.movie),
    rejectedRows: acceptedRows
      .filter((row) => !keptRows.has(row))
      .map((row) => ({
        line: row.source.line,
        reason: "duplicate_movie",
        content: row.source.content,
      })),
  };
}

/** Two rows are the same Movie only when they are equal in everything except the winner mark. */
function movieIdentity(movie: Movie): string {
  return JSON.stringify([movie.year, movie.title, movie.studios, movie.producers]);
}
