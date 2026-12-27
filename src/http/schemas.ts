import { REJECTION_REASONS } from "../domain/rejected-row.ts";

// JSON Schemas of the API contract. Fastify validates and serializes with
// them, and the OpenAPI document is generated from them.

export const movieSchema = {
  type: "object",
  description: "A nominee of the Worst Picture category in a given year.",
  required: ["year", "title", "studios", "producers", "winner"],
  properties: {
    year: { type: "integer", example: 1980 },
    title: { type: "string", example: "Can't Stop the Music" },
    studios: {
      type: "array",
      items: { type: "string" },
      example: ["Associated Film Distribution"],
    },
    producers: {
      type: "array",
      description: "In the order of the credit in the file.",
      items: { type: "string" },
      example: ["Allan Carr"],
    },
    winner: { type: "boolean", description: "Whether the Movie won the category in its year." },
  },
};

export const awardIntervalSchema = {
  type: "object",
  description: "The difference in years between two consecutive Wins of a Producer.",
  required: ["producer", "interval", "previousWin", "followingWin"],
  properties: {
    producer: { type: "string", example: "Joel Silver" },
    interval: { type: "integer", example: 1 },
    previousWin: { type: "integer", example: 1990 },
    followingWin: { type: "integer", example: 1991 },
  },
};

export const rejectedRowSchema = {
  type: "object",
  description: "A row of the CSV file that the Import did not turn into a Movie.",
  required: ["line", "reason", "content"],
  properties: {
    line: {
      type: "integer",
      description: "Physical line of the file where the row starts; the header is line 1.",
      example: 12,
    },
    reason: { type: "string", enum: [...REJECTION_REASONS], example: "invalid_year" },
    content: {
      type: "string",
      description: "The row exactly as written in the file.",
      example: "19x0;Some Title;Some Studio;Some Producer;yes",
    },
  },
};

export const errorSchema = {
  type: "object",
  description: "Every error has this body, with exactly these three properties.",
  required: ["statusCode", "error", "message"],
  properties: {
    statusCode: { type: "integer", description: "The HTTP status.", example: 400 },
    error: {
      type: "string",
      description: "The standard name of the status.",
      example: "Bad Request",
    },
    message: {
      type: "string",
      description: "What the problem is.",
      example: "querystring/year must be integer",
    },
  },
};
