import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";

/**
 * Serves the OpenAPI document, generated from the schemas of the routes, at
 * `/openapi.json`, and a page to browse it at `/docs`. It must be registered
 * before the routes it describes.
 */
export async function registerOpenApi(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      info: {
        title: "Golden Raspberry Awards API",
        description:
          "Nominees and winners of the Worst Picture category of the Golden Raspberry Awards, " +
          "read from a CSV file, and the intervals between the wins of each producer.",
        version: "1.0.0",
      },
    },
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });

  app.get("/openapi.json", { schema: { hide: true } }, async () => app.swagger());
}
