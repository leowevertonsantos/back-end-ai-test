import type { FastifyInstance } from "fastify";
import type { AwardIntervals } from "../domain/award-intervals.ts";
import { awardIntervalSchema } from "./schemas.ts";

const schema = {
  summary: "Get the shortest and the longest Award intervals",
  description:
    "The Producer with the longest interval between two consecutive Wins and the one who " +
    "got two Wins fastest. Every tie is listed, and both lists are empty when no Producer " +
    "has two Wins. Items are ordered by previousWin, then by producer.",
  response: {
    200: {
      type: "object",
      required: ["min", "max"],
      properties: {
        min: {
          type: "array",
          description: "Every Award interval with the smallest value.",
          items: awardIntervalSchema,
        },
        max: {
          type: "array",
          description: "Every Award interval with the largest value.",
          items: awardIntervalSchema,
        },
      },
    },
  },
};

export function registerAwardIntervalsRoute(
  app: FastifyInstance,
  getAwardIntervals: () => AwardIntervals,
): void {
  app.get("/producers/award-intervals", { schema }, async () => getAwardIntervals());
}
