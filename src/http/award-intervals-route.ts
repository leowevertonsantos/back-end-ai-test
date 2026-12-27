import type { FastifyInstance } from "fastify";
import type { AwardIntervals } from "../domain/award-intervals.ts";

export function registerAwardIntervalsRoute(
  app: FastifyInstance,
  getAwardIntervals: () => AwardIntervals,
): void {
  app.get("/producers/award-intervals", async () => getAwardIntervals());
}
