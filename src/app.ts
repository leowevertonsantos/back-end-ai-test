import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import { getAwardIntervals } from "./application/get-award-intervals.ts";
import { importMovies } from "./application/import-movies.ts";
import { registerAwardIntervalsRoute } from "./http/award-intervals-route.ts";
import { handleError, registerErrorHandlers } from "./http/error-handlers.ts";
import { registerMoviesRoute } from "./http/movies-route.ts";
import { registerOpenApi } from "./http/openapi.ts";
import { registerRejectedRowsRoute } from "./http/rejected-rows-route.ts";
import { createCsvFileReader } from "./infrastructure/csv-file-reader.ts";
import { createSqliteMovieRepository } from "./infrastructure/sqlite-movie-repository.ts";

/** The official file, found from the project root and not from the current directory. */
const OFFICIAL_CSV_PATH = fileURLToPath(new URL("../Movielist.csv", import.meta.url));

export type AppOptions = {
  /** Path of the CSV file to import. Defaults to the official file of the repository. */
  csvPath?: string | undefined;
  logger: FastifyServerOptions["logger"];
};

/**
 * Application factory: the composition root. Runs the Import into an in-memory
 * database and returns the application ready to answer requests, without
 * opening a port. It is the only seam used by tests.
 */
export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const repository = createSqliteMovieRepository(new DatabaseSync(":memory:"));
  const reader = createCsvFileReader(options.csvPath ?? OFFICIAL_CSV_PATH);

  const imported = importMovies(reader, repository);

  const app = fastify({ logger: options.logger, frameworkErrors: handleError });

  for (const warning of imported.warnings) {
    app.log.warn(warning);
  }
  for (const { line, reason } of imported.rejectedRows) {
    app.log.warn({ line, reason }, "Import rejected a row");
  }
  app.log.info(
    { movies: imported.movieCount, rejectedRows: imported.rejectedRows.length },
    "Import finished",
  );

  registerErrorHandlers(app);
  await registerOpenApi(app);
  registerAwardIntervalsRoute(app, () => getAwardIntervals(repository));
  registerMoviesRoute(app, repository);
  registerRejectedRowsRoute(app, repository);

  await app.ready();
  return app;
}
