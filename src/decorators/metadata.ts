import "reflect-metadata";
import type {
  HttpMethodMetadata,
  HttpRepositoryOptions,
  ParameterBinding,
} from "./types.js";

const REPOSITORY_METADATA = Symbol.for("tigernate.decorator.repository");
const METHOD_METADATA = Symbol.for("tigernate.decorator.method");
const PARAMETER_METADATA = Symbol.for("tigernate.decorator.parameters");

export function setRepositoryMetadata(
  target: Function,
  metadata: HttpRepositoryOptions,
): void {
  Reflect.defineMetadata(REPOSITORY_METADATA, metadata, target);
}

export function getRepositoryMetadata(target: Function): HttpRepositoryOptions {
  return Reflect.getMetadata(REPOSITORY_METADATA, target) ?? {};
}

export function setMethodMetadata(
  target: object,
  propertyKey: string | symbol,
  metadata: HttpMethodMetadata,
): void {
  Reflect.defineMetadata(METHOD_METADATA, metadata, target, propertyKey);
}

export function getMethodMetadata(
  target: object,
  propertyKey: string | symbol,
): HttpMethodMetadata {
  const metadata = Reflect.getMetadata(METHOD_METADATA, target, propertyKey);

  if (!metadata) {
    throw new Error(`No Tigernate HTTP method metadata found for ${String(propertyKey)}`);
  }

  return metadata;
}

export function addParameterBinding(
  target: object,
  propertyKey: string | symbol,
  binding: ParameterBinding,
): void {
  const bindings = getParameterBindings(target, propertyKey);
  Reflect.defineMetadata(
    PARAMETER_METADATA,
    [...bindings.filter((item) => item.index !== binding.index), binding],
    target,
    propertyKey,
  );
}

export function getParameterBindings(
  target: object,
  propertyKey: string | symbol,
): ParameterBinding[] {
  return Reflect.getMetadata(PARAMETER_METADATA, target, propertyKey) ?? [];
}
