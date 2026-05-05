import { randomUUID } from "node:crypto";

export function makeId(prefix) {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
