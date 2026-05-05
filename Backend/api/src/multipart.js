import { badRequest } from "./errors.js";

function getBoundary(contentType) {
  const match = /boundary=([^;]+)/i.exec(contentType);
  if (!match) {
    throw badRequest("E_INVALID_INPUT", "Missing multipart boundary");
  }
  return match[1].trim().replace(/^"|"$/g, "");
}

function parseHeaders(headersText) {
  const headers = {};
  for (const line of headersText.split("\r\n")) {
    const separator = line.indexOf(":");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    headers[key] = value;
  }
  return headers;
}

function parseContentDisposition(value) {
  const result = {};
  for (const segment of value.split(";")) {
    const trimmed = segment.trim();
    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    const rawValue = trimmed.slice(separator + 1).trim();
    result[key] = rawValue.replace(/^"|"$/g, "");
  }
  return result;
}

export async function parseMultipartFormData(req) {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    throw badRequest("E_INVALID_INPUT", "Content-Type must be multipart/form-data");
  }

  const boundary = getBoundary(contentType);
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const rawBuffer = Buffer.concat(chunks);
  const rawText = rawBuffer.toString("latin1");
  const boundaryMarker = `--${boundary}`;
  const segments = rawText.split(boundaryMarker).slice(1, -1);
  const parts = [];

  for (const segment of segments) {
    const normalized = segment.replace(/^\r\n/, "").replace(/\r\n$/, "");
    if (!normalized) continue;
    const separatorIndex = normalized.indexOf("\r\n\r\n");
    if (separatorIndex === -1) continue;

    const headersText = normalized.slice(0, separatorIndex);
    const bodyText = normalized.slice(separatorIndex + 4);
    const headers = parseHeaders(headersText);
    const disposition = parseContentDisposition(headers["content-disposition"] || "");
    const content = Buffer.from(bodyText, "latin1");

    parts.push({
      name: disposition.name || "",
      filename: disposition.filename || "",
      contentType: headers["content-type"] || "application/octet-stream",
      content
    });
  }

  return parts;
}
