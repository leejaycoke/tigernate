export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export type HttpHeaders = Record<string, string>;

export type HttpQueryValue =
  | string
  | number
  | boolean
  | Date
  | null
  | undefined;

export type HttpQuery = Record<string, HttpQueryValue | HttpQueryValue[]>;

export type HttpResponseType = "json" | "text" | "blob" | "arrayBuffer";

export interface HttpRequest<TBody = unknown> {
  method: HttpMethod;
  path: string;
  headers?: HttpHeaders;
  params?: HttpQuery;
  body?: TBody;
  signal?: AbortSignal;
  timeout?: number;
  responseType?: HttpResponseType;
}

export type HttpRequestInterceptor = <TBody = unknown>(
  request: HttpRequest<TBody>,
) => HttpRequest<TBody> | Promise<HttpRequest<TBody>>;

export interface HttpResponse<TData = unknown> {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  data: TData;
  raw?: unknown;
}

export type HttpResponseInterceptor = (
  response: HttpResponse,
  request: HttpRequest,
) => HttpResponse | Promise<HttpResponse>;

export interface HttpClient {
  request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>>;
}
