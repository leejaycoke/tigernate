import "reflect-metadata";
import { container as globalContainer } from "tsyringe";
import { RestRepository } from "../repository/rest-repository.js";
import type { RepositoryRequest } from "../repository/types.js";
import {
  getMethodMetadata,
  getParameterBindings,
  getRepositoryMetadata,
  setMethodMetadata,
} from "./metadata.js";
import { applyPathVariables, joinPaths } from "./path.js";
import type {
  HttpMethodMetadata,
  HttpMethodOptions,
  LegacyHttpMethodDecorator,
  ParameterBinding,
} from "./types.js";
import type { HttpMethod, HttpQuery } from "../http/types.js";

export function Get(options: HttpMethodOptions<never> = {}): LegacyHttpMethodDecorator {
  return createHttpMethodDecorator("GET", options);
}

export function Post<TBody = unknown>(
  options: HttpMethodOptions<TBody> = {},
): LegacyHttpMethodDecorator {
  return createHttpMethodDecorator("POST", options);
}

export function Put<TBody = unknown>(
  options: HttpMethodOptions<TBody> = {},
): LegacyHttpMethodDecorator {
  return createHttpMethodDecorator("PUT", options);
}

export function Patch<TBody = unknown>(
  options: HttpMethodOptions<TBody> = {},
): LegacyHttpMethodDecorator {
  return createHttpMethodDecorator("PATCH", options);
}

export function Delete<TBody = unknown>(
  options: HttpMethodOptions<TBody> = {},
): LegacyHttpMethodDecorator {
  return createHttpMethodDecorator("DELETE", options);
}

function createHttpMethodDecorator(
  method: HttpMethod,
  options: HttpMethodOptions,
): LegacyHttpMethodDecorator {
  return (target, propertyKey, descriptor) => {
    if (!descriptor || typeof descriptor.value !== "function") {
      throw new Error(`@${method} can only be used on methods`);
    }

    setMethodMetadata(target, propertyKey, {
      ...options,
      method,
    });

    descriptor.value = function tigernateHttpMethod(this: unknown, ...args: unknown[]) {
      return executeHttpMethod(this, target, propertyKey, args);
    } as typeof descriptor.value;
  };
}

async function executeHttpMethod(
  instance: unknown,
  target: object,
  propertyKey: string | symbol,
  args: unknown[],
): Promise<unknown> {
  const repositoryMetadata = getRepositoryMetadata((instance as object).constructor);
  const methodMetadata = getMethodMetadata(target, propertyKey);
  const parameterBindings = getParameterBindings(target, propertyKey);
  const request = buildRequest(repositoryMetadata, methodMetadata, parameterBindings, args);
  const repository = resolveRestRepository(instance, repositoryMetadata);

  return repository.request(
    methodMetadata.method,
    request,
    methodMetadata.responseClass,
  );
}

function buildRequest(
  repositoryMetadata: ReturnType<typeof getRepositoryMetadata>,
  methodMetadata: HttpMethodMetadata,
  parameterBindings: ParameterBinding[],
  args: unknown[],
): RepositoryRequest<unknown> {
  const pathVariables: Record<string, unknown> = {};
  const dynamicParams: HttpQuery = {};
  const dynamicHeaders: Record<string, string> = {};
  let dynamicBody: unknown;
  let signal: AbortSignal | undefined;

  for (const binding of parameterBindings) {
    const value = args[binding.index];

    if (binding.type === "path") {
      pathVariables[binding.name] = value;
      continue;
    }

    if (binding.type === "query") {
      if (binding.name) {
        dynamicParams[binding.name] = value as HttpQuery[string];
      } else if (isRecord(value)) {
        Object.assign(dynamicParams, value);
      }
      continue;
    }

    if (binding.type === "header") {
      if (value !== undefined && value !== null) {
        dynamicHeaders[binding.name] = String(value);
      }
      continue;
    }

    if (binding.type === "signal") {
      signal = value as AbortSignal | undefined;
      continue;
    }

    dynamicBody = value;
  }

  return {
    path: applyPathVariables(
      joinPaths(repositoryMetadata.path, methodMetadata.path),
      pathVariables,
    ),
    headers: {
      ...repositoryMetadata.headers,
      ...methodMetadata.headers,
      ...dynamicHeaders,
    },
    params: {
      ...repositoryMetadata.params,
      ...methodMetadata.params,
      ...dynamicParams,
    },
    body: dynamicBody ?? methodMetadata.body,
    signal,
    timeout: methodMetadata.timeout,
    responseType: methodMetadata.responseType,
  };
}

function resolveRestRepository(
  instance: unknown,
  repositoryMetadata: ReturnType<typeof getRepositoryMetadata>,
): RestRepository {
  const candidate = readRepositoryFromInstance(instance);

  if (candidate) {
    return candidate;
  }

  return (repositoryMetadata.container ?? globalContainer).resolve(RestRepository);
}

function readRepositoryFromInstance(instance: unknown): RestRepository | undefined {
  if (!isRecord(instance)) {
    return undefined;
  }

  const value = instance.restRepository;

  return value instanceof RestRepository ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
