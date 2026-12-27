import type { FastifyInstance } from "fastify";
import type { MovieFilters, MovieRepository } from "../application/ports.ts";
import { errorSchema, movieSchema } from "./schemas.ts";

const schema = {
  summary: "List the Movies",
  description:
    "Every Movie, ordered by year, then by title, then by their order in the file. " +
    "The two filters can be combined, and unknown parameters are ignored.",
  querystring: {
    type: "object",
    properties: {
      year: { type: "integer", minimum: 1, description: "Only the Movies of this year." },
      winner: {
        type: "boolean",
        description: "`true` for winners only, `false` for Movies that did not win.",
      },
    },
  },
  response: {
    200: { type: "array", items: movieSchema },
    400: { ...errorSchema, description: "A filter has an invalid value." },
  },
};

// The route calls the repository port directly: a use case here would only
// pass the call along (ADR-0005).
export function registerMoviesRoute(app: FastifyInstance, repository: MovieRepository): void {
  app.get<{ Querystring: MovieFilters }>("/movies", { schema }, async (request) =>
    repository.listMovies(request.query),
  );
}
