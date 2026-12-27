import type { DatabaseSync } from "node:sqlite";
import type { MovieRepository } from "../application/ports.ts";
import type { Win } from "../domain/award-intervals.ts";
import type { Movie } from "../domain/movie.ts";
import type { RejectedRow, RejectionReason } from "../domain/rejected-row.ts";

const SCHEMA = `
  CREATE TABLE movies (
    id      INTEGER PRIMARY KEY,
    year    INTEGER NOT NULL,
    title   TEXT    NOT NULL,
    studios TEXT    NOT NULL, -- the list of Studios, as JSON
    winner  INTEGER NOT NULL CHECK (winner IN (0, 1))
  );

  -- Serves the search for winners made by the query of Wins.
  CREATE INDEX movies_by_winner ON movies (winner, year);

  CREATE TABLE producers (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  );

  -- One row per credit of a Producer in a Movie.
  CREATE TABLE movie_producers (
    movie_id    INTEGER NOT NULL REFERENCES movies (id),
    producer_id INTEGER NOT NULL REFERENCES producers (id),
    position    INTEGER NOT NULL, -- place of the Producer in the credit
    PRIMARY KEY (movie_id, position)
  );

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
    saveImport({ movies, rejectedRows }) {
      const insertMovie = database.prepare(
        "INSERT INTO movies (year, title, studios, winner) VALUES (?, ?, ?, ?)",
      );
      // The no-op update makes RETURNING give the id of an existing Producer too.
      const upsertProducer = database.prepare(
        `INSERT INTO producers (name) VALUES (?)
         ON CONFLICT (name) DO UPDATE SET name = excluded.name
         RETURNING id`,
      );
      const insertCredit = database.prepare(
        "INSERT INTO movie_producers (movie_id, producer_id, position) VALUES (?, ?, ?)",
      );
      const insertRejectedRow = database.prepare(
        "INSERT INTO rejected_rows (line, content, reason) VALUES (?, ?, ?)",
      );

      database.exec("BEGIN");
      try {
        for (const movie of movies) {
          const { lastInsertRowid: movieId } = insertMovie.run(
            movie.year,
            movie.title,
            JSON.stringify(movie.studios),
            movie.winner ? 1 : 0,
          );
          movie.producers.forEach((name, position) => {
            const producer = upsertProducer.get(name);
            insertCredit.run(movieId, Number(producer?.id), position);
          });
        }
        for (const row of rejectedRows) {
          insertRejectedRow.run(row.line, row.content, row.reason);
        }
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },

    listMovies(filters) {
      return database
        .prepare(
          `SELECT movies.year, movies.title, movies.studios, movies.winner,
                  json_group_array(producers.name ORDER BY movie_producers.position) AS producers
             FROM movies
             JOIN movie_producers ON movie_producers.movie_id = movies.id
             JOIN producers ON producers.id = movie_producers.producer_id
            WHERE (:year IS NULL OR movies.year = :year)
              AND (:winner IS NULL OR movies.winner = :winner)
            GROUP BY movies.id
            ORDER BY movies.year, movies.title, movies.id`,
        )
        .all({
          year: filters.year ?? null,
          winner: filters.winner === undefined ? null : Number(filters.winner),
        })
        .map(
          (row): Movie => ({
            year: Number(row.year),
            title: String(row.title),
            studios: JSON.parse(String(row.studios)),
            producers: JSON.parse(String(row.producers)),
            winner: row.winner === 1,
          }),
        );
    },

    listWins() {
      return database
        .prepare(
          `SELECT producers.name AS producer, movies.year AS year
             FROM movies
             JOIN movie_producers ON movie_producers.movie_id = movies.id
             JOIN producers ON producers.id = movie_producers.producer_id
            WHERE movies.winner = 1
            ORDER BY producers.name, movies.year`,
        )
        .all()
        .map((row): Win => ({ producer: String(row.producer), year: Number(row.year) }));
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
