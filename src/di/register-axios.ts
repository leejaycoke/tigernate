import "reflect-metadata";
import type { DependencyContainer } from "tsyringe";
import { AxiosHttpClient, type AxiosHttpClientOptions } from "../http/axios-http-client.js";
import { TIGERNATE_AXIOS_OPTIONS, TIGERNATE_HTTP_CLIENT } from "./tokens.js";
import { registerRepositories } from "./register.js";

export type RegisterTigernateOptions = AxiosHttpClientOptions;

export function registerTigernate(
  container: DependencyContainer,
  options: RegisterTigernateOptions = {},
): DependencyContainer {
  return registerAxiosHttpClient(container, options);
}

export function registerAxiosHttpClient(
  container: DependencyContainer,
  options: AxiosHttpClientOptions = {},
): DependencyContainer {
  container.register(TIGERNATE_AXIOS_OPTIONS, { useValue: options });
  container.register(TIGERNATE_HTTP_CLIENT, { useClass: AxiosHttpClient });
  registerRepositories(container);

  return container;
}
