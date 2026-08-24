import "reflect-metadata";
import type { InjectionToken } from "tsyringe";
import type { HttpErrorListener } from "../http/error-listener.js";
import type { TigernateHttpClientOptions } from "../http/tigernate-http-client.js";
import type { HttpClient } from "../http/types.js";

export const TIGERNATE_HTTP_CLIENT = Symbol.for(
  "tigernate.HttpClient",
) as InjectionToken<HttpClient>;

export const TIGERNATE_HTTP_CLIENT_ADAPTER = Symbol.for(
  "tigernate.HttpClientAdapter",
) as InjectionToken<HttpClient>;

export const TIGERNATE_HTTP_OPTIONS = Symbol.for(
  "tigernate.HttpClientOptions",
) as InjectionToken<TigernateHttpClientOptions>;

export const TIGERNATE_HTTP_ERROR_LISTENER = Symbol.for(
  "tigernate.HttpErrorListener",
) as InjectionToken<HttpErrorListener>;
