import type { ErrorRequestHandler } from "express";

/** Thrown by route handlers; rendered as `{ error: { code, message } }`. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (message: string) => new HttpError(404, "not_found", message);

export const invalidRequest = (message: string) => new HttpError(400, "invalid_request", message);

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
  } else if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "invalid_request", message: "Malformed JSON body" } });
  } else {
    console.error(err);
    res.status(500).json({ error: { code: "internal", message: "Internal server error" } });
  }
};
