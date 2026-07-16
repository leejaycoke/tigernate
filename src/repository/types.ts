import type { HttpHeaders, HttpQuery, HttpResponseType } from "../http/types.js";

export interface RepositoryRequest<TBody = unknown> {
  path: string;
  headers?: HttpHeaders;
  params?: HttpQuery;
  body?: TBody;
  signal?: AbortSignal;
  timeout?: number;
  responseType?: HttpResponseType;
}
