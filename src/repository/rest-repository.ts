import "reflect-metadata";
import {
  instanceToPlain,
  plainToInstance,
  type ClassConstructor,
} from "class-transformer";
import { injectable } from "tsyringe";
import { HttpRepository } from "./http-repository.js";
import type { RepositoryRequest } from "./types.js";
import type { HttpMethod } from "../http/types.js";

export type TransformTarget<TData> = TData extends Array<infer TItem> ? TItem : TData;

@injectable()
export class RestRepository extends HttpRepository {
  public override async request<TData = unknown, TBody = unknown>(
    method: HttpMethod,
    request: RepositoryRequest<TBody>,
    responseClass?: ClassConstructor<TransformTarget<TData>>,
  ): Promise<TData> {
    return this.transform(
      await super.request<unknown, unknown>(method, this.serialize(request)),
      responseClass,
    );
  }

  public override async get<TData = unknown>(
    request: RepositoryRequest<never>,
    responseClass?: ClassConstructor<TransformTarget<TData>>,
  ): Promise<TData> {
    return this.request("GET", request, responseClass);
  }

  public override async post<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
    responseClass?: ClassConstructor<TransformTarget<TData>>,
  ): Promise<TData> {
    return this.request("POST", request, responseClass);
  }

  public override async put<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
    responseClass?: ClassConstructor<TransformTarget<TData>>,
  ): Promise<TData> {
    return this.request("PUT", request, responseClass);
  }

  public override async patch<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
    responseClass?: ClassConstructor<TransformTarget<TData>>,
  ): Promise<TData> {
    return this.request("PATCH", request, responseClass);
  }

  public override async delete<TData = void, TBody = unknown>(
    request: RepositoryRequest<TBody>,
    responseClass?: ClassConstructor<TransformTarget<TData>>,
  ): Promise<TData> {
    return this.request("DELETE", request, responseClass);
  }

  private serialize<TBody>(request: RepositoryRequest<TBody>): RepositoryRequest<unknown> {
    return {
      ...request,
      body: serializeBody(request.body),
    };
  }

  private transform<TData>(
    data: unknown,
    responseClass: ClassConstructor<TransformTarget<TData>> | undefined,
  ): TData {
    if (!responseClass) {
      return data as TData;
    }

    return plainToInstance(responseClass, data) as TData;
  }
}

function serializeBody(body: unknown): unknown {
  if (body === undefined || body === null || isRawBody(body)) {
    return body;
  }

  return instanceToPlain(body);
}

function isRawBody(body: unknown): boolean {
  return (
    typeof body === "string" ||
    body instanceof URLSearchParams ||
    (typeof FormData !== "undefined" && body instanceof FormData) ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    (typeof Blob !== "undefined" && body instanceof Blob)
  );
}
