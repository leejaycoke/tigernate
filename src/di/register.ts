import "reflect-metadata";
import type { DependencyContainer } from "tsyringe";
import { HttpRepository } from "../repository/http-repository.js";
import { RestRepository } from "../repository/rest-repository.js";
import type { HttpClient } from "../http/types.js";
import { TIGERNATE_HTTP_CLIENT } from "./tokens.js";

export function registerHttpClient(
  container: DependencyContainer,
  httpClient: HttpClient,
): DependencyContainer {
  container.register(TIGERNATE_HTTP_CLIENT, { useValue: httpClient });
  registerRepositories(container);

  return container;
}

export function registerRepositories(container: DependencyContainer): void {
  container.register(HttpRepository, { useClass: HttpRepository });
  container.register(RestRepository, { useClass: RestRepository });
}
