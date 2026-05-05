import { badRequest } from "./errors.js";

export async function readJsonBody(req) {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw badRequest("E_INVALID_INPUT", "Content-Type must be application/json");
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const body = Buffer.concat(chunks).toString("utf8").trim();
  if (!body) {
    return {};
  }

  try {
    return JSON.parse(body);
  } catch {
    throw badRequest("E_INVALID_INPUT", "Malformed JSON request body");
  }
}
