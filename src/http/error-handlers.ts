import { STATUS_CODES } from "node:http";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/**
 * Every error has the same body, with exactly these three properties. The
 * handlers of Fastify would add `code` to validation errors and send the
 * internal message of an unexpected error.
 */
function sendError(reply: FastifyReply, statusCode: number, message: string): FastifyReply {
  return reply.code(statusCode).send({
    statusCode,
    error: STATUS_CODES[statusCode],
    message,
  });
}

/**
 * Answers any error raised while handling a request. It is also given to
 * Fastify as `frameworkErrors`, for the errors it raises before routing and
 * does not send to the error handler, such as a malformed URL.
 */
export function handleError(
  error: { statusCode?: number; message: string },
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  const statusCode = error.statusCode ?? 500;

  // The message of a client error, such as an invalid filter, explains the
  // problem. The detail of an unexpected error goes to the log only.
  if (statusCode >= 400 && statusCode < 500) {
    return sendError(reply, statusCode, error.message);
  }
  request.log.error(error);
  return sendError(reply, 500, "An unexpected error occurred.");
}

/** It must be registered before the routes, to see each of them being registered. */
export function registerErrorHandlers(app: FastifyInstance): void {
  app.setErrorHandler(handleError);

  // The paths that answer GET, noted as each route is registered. The path of
  // a request is compared with them as plain text: `hasRoute` would read it as
  // a route pattern, and throw on a path such as "/:x(".
  const pathsWithGet = new Set<string>();
  app.addHook("onRoute", ({ method, url }) => {
    if ([method].flat().includes("GET")) pathsWithGet.add(url);
  });

  // Fastify answers 404 to an unsupported verb on an existing route, so the
  // 405 has to be told apart here. A GET or a HEAD that got here matched no
  // route, whatever its path looks like.
  const answerUnmatchedRequest = (request: FastifyRequest, reply: FastifyReply): FastifyReply => {
    const path = request.url.split("?")[0] ?? request.url;
    const verbIsSupported = request.method === "GET" || request.method === "HEAD";

    if (!verbIsSupported && pathsWithGet.has(path)) {
      reply.header("allow", "GET, HEAD");
      return sendError(reply, 405, `${request.method} is not supported on ${path}.`);
    }
    return sendError(reply, 404, `Route ${request.method} ${path} not found.`);
  };

  // Answered before Fastify reads the body of the request: a body it refuses
  // would turn the 405 and the 404 into a 400.
  app.addHook("onRequest", async (request, reply) => {
    if (request.is404) return answerUnmatchedRequest(request, reply);
  });

  // Still reached when a route gives the request up, as /docs does with a
  // static file that does not exist.
  app.setNotFoundHandler(answerUnmatchedRequest);
}
