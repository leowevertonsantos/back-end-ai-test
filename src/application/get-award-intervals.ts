import { type AwardIntervals, calculateAwardIntervals } from "../domain/award-intervals.ts";
import type { MovieRepository } from "./ports.ts";

/** Computed on every request: the cost is linear in the number of Wins. */
export function getAwardIntervals(repository: MovieRepository): AwardIntervals {
  return calculateAwardIntervals(repository.listWins());
}
