import type { ClassConstructor } from "class-transformer";
import type { DependencyContainer } from "tsyringe";
import type { HttpHeaders, HttpMethod, HttpQuery, HttpResponseType } from "../http/types.js";
import type { TransformTarget } from "../repository/rest-repository.js";

export interface RepositoryOptions {
  path?: string;
  headers?: HttpHeaders;
  params?: HttpQuery;
  container?: DependencyContainer;
}

export type HttpRepositoryOptions = RepositoryOptions;

export interface HttpMethodOptions<TBody = unknown> {
  path?: string;
  headers?: HttpHeaders;
  params?: HttpQuery;
  body?: TBody;
  timeout?: number;
  responseType?: HttpResponseType;
  responseClass?: ClassConstructor<TransformTarget<unknown>>;
}

export interface HttpMethodMetadata<TBody = unknown> extends HttpMethodOptions<TBody> {
  method: HttpMethod;
}

export type LegacyHttpMethodDecorator = <TMethod extends (...args: any[]) => unknown>(
  target: object,
  propertyKey: string | symbol,
  descriptor: TypedPropertyDescriptor<TMethod>,
) => void;

export type ParameterBinding =
  | {
      type: "path";
      index: number;
      name: string;
    }
  | {
      type: "query";
      index: number;
      name?: string;
    }
  | {
      type: "header";
      index: number;
      name: string;
    }
  | {
      type: "body";
      index: number;
    }
  | {
      type: "signal";
      index: number;
    };
