import type { FastifyInstance } from "fastify";
import type { MovieRepository } from "../application/ports.ts";
import { rejectedRowSchema } from "./schemas.ts";

const schema = {
  summary: "List the Rejected rows",
  description:
    "The rows of the CSV file that the Import left out, ordered by line. " +
    "The Award intervals were calculated without them.",
  response: {
    200: { type: "array", items: rejectedRowSchema },
  },
};

export function registerRejectedRowsRoute(app: FastifyInstance, repository: MovieRepository): void {
  app.get("/rejected-rows", { schema }, async () => repository.listRejectedRows());
}
