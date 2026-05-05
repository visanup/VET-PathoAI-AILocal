import { randomUUID } from "node:crypto";

export function getCorrelationId(req) {
  return req.headers["x-correlation-id"] || randomUUID();
}

export function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload)
  });
  res.end(payload);
}

export function successEnvelope(data, correlationId) {
  return {
    success: true,
    data,
    meta: {
      correlation_id: correlationId,
      timestamp: new Date().toISOString()
    }
  };
}

export function errorEnvelope(error, correlationId) {
  return {
    success: false,
    error: {
      code: error.code || "E_INTERNAL_ERROR",
      message: error.message || "Internal error",
      details: error.details || {}
    },
    meta: {
      correlation_id: correlationId,
      timestamp: new Date().toISOString()
    }
  };
}
