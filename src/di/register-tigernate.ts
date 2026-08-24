import "reflect-metadata";
import type { DependencyContainer } from "tsyringe";
import { AxiosHttpClient } from "../http/axios-http-client.js";
import type { HttpErrorDataDecoder } from "../http/http-error.js";
import type { HttpQuerySerializationOptions } from "../http/query-serializer.js";
import type {
  HttpClient,
  HttpHeaders,
  HttpRequestInterceptor,
  HttpResponseInterceptor,
} from "../http/types.js";
import { registerTigernateHttpClient } from "./register.js";

interface CommonTigernateOptions {
  requestInterceptor?: HttpRequestInterceptor;
  responseInterceptor?: HttpResponseInterceptor;
  errorDataDecoder?: HttpErrorDataDecoder;
}

interface DefaultHttpClientOptions {
  httpClient?: never;
  baseURL?: string;
  headers?: HttpHeaders;
  timeout?: number;
  querySerialization?: HttpQuerySerializationOptions;
}

interface CustomHttpClientOptions {
  httpClient: HttpClient;
}

export type RegisterTigernateOptions = CommonTigernateOptions &
  (DefaultHttpClientOptions | CustomHttpClientOptions);

export function registerTigernate(
  container: DependencyContainer,
  options: RegisterTigernateOptions = {},
): DependencyContainer {
  const httpClient =
    options.httpClient ??
    new AxiosHttpClient({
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
