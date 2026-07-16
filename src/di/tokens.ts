import "reflect-metadata";
import type { InjectionToken } from "tsyringe";
import type { AxiosHttpClientOptions } from "../http/axios-http-client.js";
import type { HttpErrorListener } from "../http/error-listener.js";
import type { HttpClient } from "../http/types.js";

export const TIGERNATE_HTTP_CLIENT = Symbol.for(
  "tigernate.HttpClient",
) as InjectionToken<HttpClient>;

export const TIGERNATE_AXIOS_OPTIONS = Symbol.for(
  "tigernate.AxiosHttpClientOptions",
) as InjectionToken<AxiosHttpClientOptions>;

export const TIGERNATE_HTTP_ERROR_LISTENER = Symbol.for(
  "tigernate.HttpErrorListener",
) as InjectionToken<HttpErrorListener>;
