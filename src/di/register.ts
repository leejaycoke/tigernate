import "reflect-metadata";
import type { DependencyContainer } from "tsyringe";
import { HttpRepository } from "../repository/http-repository.js";
import { RestRepository } from "../repository/rest-repository.js";
import {
  TigernateHttpClient,
  type TigernateHttpClientOptions,
} from "../http/tigernate-http-client.js";
import type { HttpClient } from "../http/types.js";
import {
  TIGERNATE_HTTP_CLIENT,
  TIGERNATE_HTTP_CLIENT_ADAPTER,
  TIGERNATE_HTTP_OPTIONS,
} from "./tokens.js";

export function registerHttpClient(
  container: DependencyContainer,
  httpClient: HttpClient,
): DependencyContainer {
  return registerTigernateHttpClient(container, httpClient);
}

export function registerTigernateHttpClient(
  container: DependencyContainer,
  httpClient: HttpClient,
  options: TigernateHttpClientOptions = {},
): DependencyContainer {
  container.register(TIGERNATE_HTTP_CLIENT_ADAPTER, { useValue: httpClient });
  container.register(TIGERNATE_HTTP_OPTIONS, { useValue: options });
  container.register(TIGERNATE_HTTP_CLIENT, { useClass: TigernateHttpClient });
  registerRepositories(container);

  return container;
}

export function registerRepositories(container: DependencyContainer): void {
  container.register(HttpRepository, { useClass: HttpRepository });
  container.register(RestRepository, { useClass: RestRepository });
}
