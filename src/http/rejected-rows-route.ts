import type { FastifyInstance } from "fastify";
import type { MovieRepository } from "../application/ports.ts";

export function registerRejectedRowsRoute(app: FastifyInstance, repository: MovieRepository): void {
  app.get("/rejected-rows", async () => repository.listRejectedRows());
}
