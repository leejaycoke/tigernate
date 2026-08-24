import "reflect-metadata";
import axios, { type AxiosInstance } from "axios";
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
  HttpResponse,
  HttpResponseType,
} from "./types.js";

export interface AxiosHttpClientOptions {
  baseURL?: string;
  headers?: HttpHeaders;
  timeout?: number;
  axiosInstance?: AxiosInstance;
  querySerialization?: HttpQuerySerializationOptions;
}

export class AxiosHttpClient implements HttpClient {
  private readonly axios: AxiosInstance;

  public constructor(options: AxiosHttpClientOptions = {}) {
    this.querySerialization = options.querySerialization;
    this.axios =
      options.axiosInstance ??
      axios.create({
        baseURL: options.baseURL,
        headers: options.headers,
        timeout: options.timeout,
      });
  }

  private readonly querySerialization?: HttpQuerySerializationOptions;

  public async request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>> {
    try {
      const response = await this.axios.request<TData>({
        url: request.path,
        method: request.method,
        headers: request.headers,
        params: request.params as HttpQuery | undefined,
        paramsSerializer: request.params
          ? {
              serialize: (params) => serializeQuery(params as HttpQuery, this.querySerialization),
            }
          : undefined,
        data: request.body,
        signal: request.signal,
        timeout: request.timeout,
        responseType: mapResponseType(request.responseType),
        validateStatus: (status) => status < 400,
      });

      return {
        status: response.status,
        statusText: response.statusText,
        headers: normalizeHeaders(response.headers),
        data: response.data,
        raw: response,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new HttpError({
          request,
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
