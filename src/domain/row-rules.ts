import type { Movie } from "./movie.ts";
import type { RejectedRow, RejectionReason } from "./rejected-row.ts";
import type { SourceRow } from "./source-row.ts";

/** A row that passed every rule, kept with the Movie it describes. */
export type AcceptedRow = {
  readonly movie: Movie;
  readonly source: SourceRow;
};

export type RowRulesResult = {
  readonly acceptedRows: readonly AcceptedRow[];
  readonly rejectedRows: readonly RejectedRow[];
};

/** Turns each row read from the file into a Movie or into a Rejected row. */
export function applyRowRules(rows: readonly SourceRow[]): RowRulesResult {
  const acceptedRows: AcceptedRow[] = [];
  const rejectedRows: RejectedRow[] = [];

  for (const row of rows) {
    const year = parseYear(row.year);
    if (year === undefined) {
      rejectedRows.push(reject(row, "invalid_year"));
      continue;
    }

    // The title is compared exactly: only its outer spaces are removed.
    const title = row.title.trim();
    if (title === "") {
      rejectedRows.push(reject(row, "empty_title"));
      continue;
    }

    const producers = splitProducers(row.producers);
    if (producers.length === 0) {
      rejectedRows.push(reject(row, "no_producers"));
      continue;
    }

    const studios = splitStudios(row.studios);
    // Only "yes" marks a winner (ADR-0001); any other value does not.
    const winner = row.winner.trim().toLowerCase() === "yes";

    acceptedRows.push({ movie: { year, title, studios, producers, winner }, source: row });
  }

  return { acceptedRows, rejectedRows };
}

/**
 * A year is made of digits only, is greater than zero and is a safe integer:
 * beyond that limit a number no longer holds the exact value written in the
 * file, and the database cannot give it back.
 */
function parseYear(field: string): number | undefined {
  const text = field.trim();
  if (!/^\d+$/.test(text)) return undefined;
  const year = Number(text);
  return year > 0 && Number.isSafeInteger(year) ? year : undefined;
}

/**
 * Producers are separated by comma and by the word "and" (ADR-0003), with no
 * list of exceptions. "and" separates in any letter case and only as a whole
 * word: on each side it needs white space, a comma or the end of the field.
 * A hyphen does not delimit it, so "Rock-and-Roll" stays whole.
 */
function splitProducers(field: string): string[] {
  const names = field
    .split(",")
    .flatMap((piece) => piece.split(/(?<=^|\s)and(?=\s|$)/i))
    .map((name) => name.trim().replace(/\s+/g, " "))
    .filter((name) => name !== "");

  // A name repeated in the same credit counts once, at its first position.
  return [...new Set(names)];
}

/** Studios are separated by comma only. An empty field gives an empty list. */
function splitStudios(field: string): string[] {
  return field
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "");
}

function reject(row: SourceRow, reason: RejectionReason): RejectedRow {
  return { line: row.line, reason, content: row.content };
}
