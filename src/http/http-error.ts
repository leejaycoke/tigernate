import type { HttpRequest, HttpResponse } from "./types.js";

export interface HttpErrorOptions<TData = unknown, TBody = unknown> {
  message?: string;
  request: HttpRequest<TBody>;
  response?: HttpResponse<TData>;
  cause?: unknown;
}

export class HttpError<TData = unknown, TBody = unknown> extends Error {
  public readonly request: HttpRequest<TBody>;
  public readonly response?: HttpResponse<TData>;
  public readonly status?: number;
  public readonly cause?: unknown;

  public constructor(options: HttpErrorOptions<TData, TBody>) {
    super(options.message ?? createMessage(options.response));
    this.name = "HttpError";
    this.request = options.request;
    this.response = options.response;
    this.status = options.response?.status;

    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

function createMessage(response: HttpResponse | undefined): string {
  if (!response) {
    return "HTTP request failed";
  }

  return `HTTP request failed with status ${response.status}`;
}
