import type { DatabaseSync } from "node:sqlite";
import type { MovieRepository } from "../application/ports.ts";
import type { RejectedRow, RejectionReason } from "../domain/rejected-row.ts";

const SCHEMA = `
  CREATE TABLE rejected_rows (
    line    INTEGER NOT NULL,
    content TEXT    NOT NULL,
    reason  TEXT    NOT NULL
  );
`;

/** The only place with SQL (ADR-0004). Creates the schema in the given database. */
export function createSqliteMovieRepository(database: DatabaseSync): MovieRepository {
  database.exec(SCHEMA);

  return {
    saveImport({ rejectedRows }) {
      const insertRejectedRow = database.prepare(
        "INSERT INTO rejected_rows (line, content, reason) VALUES (?, ?, ?)",
      );

      database.exec("BEGIN");
      try {
        for (const row of rejectedRows) {
          insertRejectedRow.run(row.line, row.content, row.reason);
        }
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },

    listRejectedRows() {
      return database
        .prepare("SELECT line, reason, content FROM rejected_rows ORDER BY line")
        .all()
        .map(
          (row): RejectedRow => ({
            line: Number(row.line),
            reason: row.reason as RejectionReason,
            content: String(row.content),
          }),
        );
    },
  };
}
