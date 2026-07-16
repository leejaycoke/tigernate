import type { HttpHeaders } from "./types.js";

export function normalizeHeaders(headers: Headers | Record<string, unknown>): HttpHeaders {
  const normalized: HttpHeaders = {};

  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    headers.forEach((value, key) => {
      normalized[key] = value;
    });
    return normalized;
  }

  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined || value === null) {
      continue;
    }

    if (Array.isArray(value)) {
      normalized[key] = value.join(", ");
      continue;
    }

    normalized[key] = String(value);
  }

  return normalized;
}
