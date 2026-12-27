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

export function registerErrorHandlers(app: FastifyInstance): void {
  app.setErrorHandler(handleError);

  // Fastify answers 404 to an unsupported verb on an existing route, so the
  // 405 has to be told apart here: the path exists when GET is routed for it.
  app.setNotFoundHandler((request, reply) => {
    const path = request.url.split("?")[0] ?? request.url;

    if (app.hasRoute({ method: "GET", url: path })) {
      reply.header("allow", "GET, HEAD");
      return sendError(reply, 405, `${request.method} is not supported on ${path}.`);
    }
    return sendError(reply, 404, `Route ${request.method} ${path} not found.`);
  });
}
