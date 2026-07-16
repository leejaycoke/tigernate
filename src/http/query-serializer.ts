import type { HttpQuery, HttpQueryValue } from "./types.js";

export type HttpQueryArrayFormat = "repeat" | "brackets" | "comma";

export interface HttpQuerySerializationOptions {
  arrayFormat?: HttpQueryArrayFormat;
}

export function serializeQuery(
  query: HttpQuery,
  options: HttpQuerySerializationOptions = {},
): string {
  const searchParams = new URLSearchParams();
  const arrayFormat = options.arrayFormat ?? "repeat";

  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      appendArrayQueryValue(searchParams, key, value, arrayFormat);
      continue;
    }

    appendQueryValue(searchParams, key, value);
  }

  return searchParams.toString();
}

function appendArrayQueryValue(
  searchParams: URLSearchParams,
  key: string,
  values: HttpQueryValue[],
  arrayFormat: HttpQueryArrayFormat,
): void {
  const serializedValues = values
    .filter((value): value is Exclude<HttpQueryValue, null | undefined> => (
      value !== null && value !== undefined
    ))
    .map(serializeQueryValue);

  if (serializedValues.length === 0) {
    return;
  }

  if (arrayFormat === "comma") {
    searchParams.append(key, serializedValues.join(","));
    return;
  }

  const queryKey = arrayFormat === "brackets" ? `${key}[]` : key;

  for (const value of serializedValues) {
    searchParams.append(queryKey, value);
  }
}

function appendQueryValue(
  searchParams: URLSearchParams,
  key: string,
  value: HttpQueryValue,
): void {
  if (value === null || value === undefined) {
    return;
  }

  searchParams.append(key, serializeQueryValue(value));
}

function serializeQueryValue(
  value: Exclude<HttpQueryValue, null | undefined>,
): string {
  return value instanceof Date ? value.toISOString() : String(value);
}
