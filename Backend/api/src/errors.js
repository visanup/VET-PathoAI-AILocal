export class HttpError extends Error {
  constructor(statusCode, code, message, details = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(code, message, details = {}) {
  return new HttpError(400, code, message, details);
}

export function unauthorized(message = "Unauthorized", details = {}) {
  return new HttpError(401, "E_UNAUTHORIZED", message, details);
}

export function forbidden(message = "Forbidden", details = {}) {
  return new HttpError(403, "E_FORBIDDEN", message, details);
}
