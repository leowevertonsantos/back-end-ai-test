import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import type { CsvFile, CsvReader } from "../application/ports.ts";
import type { RejectedRow } from "../domain/rejected-row.ts";
import type { SourceRow } from "../domain/source-row.ts";

const REQUIRED_COLUMNS = ["year", "title", "producers"];

/** A record delivered by csv-parse, placed back in the original text of the file. */
type LocatedRecord = {
  readonly line: number;
  readonly content: string;
  /** Absent when csv-parse could not interpret the record. */
  readonly fields?: readonly string[];
};

export function createCsvFileReader(path: string): CsvReader {
  return { read: () => readCsvFile(path) };
}

/**
 * Failures of the file as a whole throw, and the application does not start
 * (ADR-0001): there is no row to skip.
 */
function readCsvFile(path: string): CsvFile {
  const [header, ...records] = parseRecords(readText(path));
  if (header === undefined) {
    throw new Error(`The CSV file "${path}" is empty.`);
  }

  // The comparison of column names ignores case and outer spaces.
  const columnNames = (header.fields ?? []).map((name) => name.trim().toLowerCase());
  const missingColumns = REQUIRED_COLUMNS.filter((column) => !columnNames.includes(column));
  if (missingColumns.length > 0) {
    throw new Error(
      `The CSV file "${path}" header lacks required columns: ${missingColumns.join(", ")}.`,
    );
  }
  // Without this warning, a misspelled column name would look like a file with no winners.
  const warnings = columnNames.includes("winner")
    ? []
    : [`The CSV file "${path}" header has no "winner" column: no Movie will be a winner.`];

  const rows: SourceRow[] = [];
  const rejectedRows: RejectedRow[] = [];

  for (const { line, content, fields } of records) {
    if (fields === undefined) {
      rejectedRows.push({ line, reason: "malformed_row", content });
      continue;
    }

    const field = (column: string) => fields[columnNames.indexOf(column)];

    const missesRequiredColumn = REQUIRED_COLUMNS.some((column) => field(column) === undefined);
    // An extra field is one with no named column in the header: past its end
    // or under a column with an empty name. With content, it means the fields
    // may be shifted, and a Studio would be read as a Producer (ADR-0001).
    // Empty extras are ignored.
    const hasExtraContent = fields.some(
      (value, index) => !columnNames[index] && value.trim() !== "",
    );

    if (missesRequiredColumn || hasExtraContent) {
      rejectedRows.push({ line, reason: "column_mismatch", content });
      continue;
    }

    rows.push({
      line,
      content,
      year: field("year") ?? "",
      title: field("title") ?? "",
      studios: field("studios") ?? "",
      producers: field("producers") ?? "",
      winner: field("winner") ?? "",
    });
  }

  return { rows, rejectedRows, warnings };
}

function readText(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`Cannot read the CSV file "${path}": ${detail}`, { cause });
  }
}

function parseRecords(text: string): LocatedRecord[] {
  const locate = createRecordLocator(text);
  const records: LocatedRecord[] = [];

  parse(text, {
    delimiter: ";",
    bom: true,
    // Both line breaks are declared: auto-detection adopts the first one it
    // finds and misreads the other in a file that mixes them.
    record_delimiter: ["\r\n", "\n"],
    // Quotes in the middle of a field are plain text instead of an error.
    relax_quotes: true,
    relax_column_count: true,
    skip_empty_lines: true,
    raw: true,
    on_record: (entry: unknown) => {
      // With `raw` on, csv-parse delivers the fields wrapped together with the
      // raw text, which its type declarations do not describe.
      const { record, raw } = entry as { record: string[]; raw: string };
      const located = locate(raw);
      // csv-parse skips empty lines, but not a line with only spaces: it is
      // located like any record, to keep the sequence, and then left out.
      if (located.content.trim() !== "") records.push({ ...located, fields: record });
      return null;
    },
    // A quote opened at the start of a field and never closed makes csv-parse
    // consume the rest of the file as one record. Instead of failing the whole
    // read, it hands over that stretch here, in file order with the records.
    skip_records_with_error: true,
    on_skip: (_error, raw) => {
      records.push(locate(raw ?? ""));
      return undefined;
    },
  });

  return records;
}

/**
 * Finds the line number and the original content of each record. csv-parse
 * delivers neither: its line counter points at the end of the record and
 * miscounts CRLF inside quotes. Records must be located in file order, each
 * search starting where the previous record ended, so identical rows get
 * their own line numbers.
 */
function createRecordLocator(text: string): (raw: string) => { line: number; content: string } {
  let cursor = 0;
  let line = 1;

  return (raw) => {
    // `raw` may start with leftovers of the preceding blank lines and end with
    // the record's own line break, whole or only its CR.
    const content = raw.replace(/^[\r\n]+|[\r\n]+$/g, "");
    const start = text.indexOf(content, cursor);
    const end = start + content.length;

    line += countLineFeeds(text.slice(cursor, start));
    const located = { line, content };
    line += countLineFeeds(text.slice(start, end));
    cursor = end;

    return located;
  };
}

function countLineFeeds(text: string): number {
  return text.split("\n").length - 1;
}
