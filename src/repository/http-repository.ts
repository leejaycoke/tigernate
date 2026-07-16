import "reflect-metadata";
import { inject, injectable } from "tsyringe";
import { TIGERNATE_HTTP_CLIENT } from "../di/tokens.js";
import type { HttpClient, HttpMethod } from "../http/types.js";
import type { RepositoryRequest } from "./types.js";

@injectable()
export class HttpRepository {
  public constructor(
    @inject(TIGERNATE_HTTP_CLIENT)
    protected readonly httpClient: HttpClient,
  ) {}

  public async request<TData = unknown, TBody = unknown>(
    method: HttpMethod,
    request: RepositoryRequest<TBody>,
  ): Promise<TData> {
    const response = await this.httpClient.request<TData, TBody>({
      ...request,
      method,
    });

    return response.data;
  }

  public get<TData = unknown>(request: RepositoryRequest<never>): Promise<TData> {
    return this.request<TData>("GET", request);
  }

  public post<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
  ): Promise<TData> {
    return this.request<TData, TBody>("POST", request);
  }

  public put<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
  ): Promise<TData> {
    return this.request<TData, TBody>("PUT", request);
  }

  public patch<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
  ): Promise<TData> {
    return this.request<TData, TBody>("PATCH", request);
  }

  public delete<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
  ): Promise<TData> {
    return this.request<TData, TBody>("DELETE", request);
  }
}
