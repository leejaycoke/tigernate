import "reflect-metadata";
import type { DependencyContainer } from "tsyringe";
import { AxiosHttpClient } from "../http/axios-http-client.js";
import type { HttpErrorDataDecoder } from "../http/http-error.js";
import type { HttpQuerySerializationOptions } from "../http/query-serializer.js";
import type {
  HttpHeaders,
  HttpRequestInterceptor,
  HttpResponseInterceptor,
} from "../http/types.js";
import { registerTigernateHttpClient } from "./register.js";

export interface RegisterTigernateOptions {
  baseURL?: string;
  headers?: HttpHeaders;
  timeout?: number;
  querySerialization?: HttpQuerySerializationOptions;
  requestInterceptor?: HttpRequestInterceptor;
  responseInterceptor?: HttpResponseInterceptor;
  errorDataDecoder?: HttpErrorDataDecoder;
}

export function registerTigernate(
  container: DependencyContainer,
  options: RegisterTigernateOptions = {},
): DependencyContainer {
  const httpClient = new AxiosHttpClient({
    baseURL: options.baseURL,
    headers: options.headers,
    timeout: options.timeout,
    querySerialization: options.querySerialization,
  });

  return registerTigernateHttpClient(container, httpClient, {
    requestInterceptor: options.requestInterceptor,
    responseInterceptor: options.responseInterceptor,
    errorDataDecoder: options.errorDataDecoder,
  });
}
