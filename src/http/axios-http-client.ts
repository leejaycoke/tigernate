import "reflect-metadata";
import axios, { AxiosError, type AxiosInstance } from "axios";
import { injectable, inject, injectAll } from "tsyringe";
import { TIGERNATE_AXIOS_OPTIONS, TIGERNATE_HTTP_ERROR_LISTENER } from "../di/tokens.js";
import { notifyHttpErrorListeners, type HttpErrorListener } from "./error-listener.js";
import { normalizeHeaders } from "./headers.js";
import { HttpError } from "./http-error.js";
import {
  serializeQuery,
  type HttpQuerySerializationOptions,
} from "./query-serializer.js";
import type {
  HttpClient,
  HttpHeaders,
  HttpQuery,
  HttpRequest,
  HttpRequestInterceptor,
  HttpResponse,
  HttpResponseInterceptor,
  HttpResponseType,
} from "./types.js";

export interface AxiosHttpClientOptions {
  baseURL?: string;
  headers?: HttpHeaders;
  timeout?: number;
  axiosInstance?: AxiosInstance;
  requestInterceptor?: HttpRequestInterceptor;
  responseInterceptor?: HttpResponseInterceptor;
  querySerialization?: HttpQuerySerializationOptions;
}

@injectable()
export class AxiosHttpClient implements HttpClient {
  private readonly axios: AxiosInstance;

  public constructor(
    @inject(TIGERNATE_AXIOS_OPTIONS, { isOptional: true })
    options: AxiosHttpClientOptions = {},
    @injectAll(TIGERNATE_HTTP_ERROR_LISTENER, { isOptional: true })
    private readonly errorListeners: HttpErrorListener[] = [],
  ) {
    this.requestInterceptor = options.requestInterceptor;
    this.responseInterceptor = options.responseInterceptor;
    this.querySerialization = options.querySerialization;
    this.axios =
      options.axiosInstance ??
      axios.create({
        baseURL: options.baseURL,
        headers: options.headers,
        timeout: options.timeout,
      });
  }

  private readonly requestInterceptor?: HttpRequestInterceptor;
  private readonly responseInterceptor?: HttpResponseInterceptor;
  private readonly querySerialization?: HttpQuerySerializationOptions;

  public async request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>> {
    const interceptedRequest =
      (await this.requestInterceptor?.(request)) ?? request;

    try {
      const response = await this.axios.request<TData>({
        url: interceptedRequest.path,
        method: interceptedRequest.method,
        headers: interceptedRequest.headers,
        params: interceptedRequest.params as HttpQuery | undefined,
        paramsSerializer: interceptedRequest.params
          ? {
              serialize: (params) => serializeQuery(params as HttpQuery, this.querySerialization),
            }
          : undefined,
        data: interceptedRequest.body,
        signal: interceptedRequest.signal,
        timeout: interceptedRequest.timeout,
        responseType: mapResponseType(interceptedRequest.responseType),
      });

      const httpResponse: HttpResponse<TData> = {
        status: response.status,
        statusText: response.statusText,
        headers: normalizeHeaders(response.headers),
        data: response.data,
        raw: response,
      };

      const interceptedResponse = await this.responseInterceptor?.(
        httpResponse,
        interceptedRequest,
      );

      return (interceptedResponse ?? httpResponse) as HttpResponse<TData>;
    } catch (error) {
      if (error instanceof AxiosError) {
        const httpError = new HttpError({
          request: interceptedRequest,
          response: error.response
            ? {
                status: error.response.status,
                statusText: error.response.statusText,
                headers: normalizeHeaders(error.response.headers),
                data: error.response.data,
                raw: error.response,
              }
            : undefined,
          cause: error,
        });
        await notifyHttpErrorListeners(httpError, this.errorListeners);
        throw httpError;
      }

      throw error;
    }
  }
}

function mapResponseType(responseType: HttpResponseType | undefined) {
  if (responseType === "arrayBuffer") {
    return "arraybuffer";
  }

  return responseType;
}
