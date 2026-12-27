import { buildApp } from "./app.ts";

// Entry point: kept minimal because it is not covered by automated tests.
const port = Number(process.env.PORT ?? 3000);

try {
  const app = await buildApp({ csvPath: process.env.MOVIES_CSV_PATH, logger: true });
  await app.listen({ port });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
