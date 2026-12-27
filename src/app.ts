import fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";

export type AppOptions = {
  logger: FastifyServerOptions["logger"];
};

/**
 * Application factory: the composition root. Builds the application ready to
 * answer requests, without opening a port. It is the only seam used by tests.
 */
export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const app = fastify({ logger: options.logger });

  await app.ready();
  return app;
}
