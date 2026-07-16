import "reflect-metadata";
import { addParameterBinding } from "./metadata.js";

export function PathVariable(name: string): ParameterDecorator {
  return (target, propertyKey, parameterIndex) => {
    assertMethodParameter(propertyKey, "@PathVariable");
    addParameterBinding(target, propertyKey, {
      type: "path",
      index: parameterIndex,
      name,
    });
  };
}

export function QueryParam(name?: string): ParameterDecorator {
  return (target, propertyKey, parameterIndex) => {
    assertMethodParameter(propertyKey, "@QueryParam");
    addParameterBinding(target, propertyKey, {
      type: "query",
      index: parameterIndex,
      name,
    });
  };
}

export function Header(name: string): ParameterDecorator {
  return (target, propertyKey, parameterIndex) => {
    assertMethodParameter(propertyKey, "@Header");
    addParameterBinding(target, propertyKey, {
      type: "header",
      index: parameterIndex,
      name,
    });
  };
}

export function Signal(): ParameterDecorator {
  return (target, propertyKey, parameterIndex) => {
    assertMethodParameter(propertyKey, "@Signal");
    addParameterBinding(target, propertyKey, {
      type: "signal",
      index: parameterIndex,
    });
  };
}

export function Body(): ParameterDecorator;
export function Body(
  target: object,
  propertyKey: string | symbol | undefined,
  parameterIndex: number,
): void;
export function Body(
  target?: object,
  propertyKey?: string | symbol,
  parameterIndex?: number,
): ParameterDecorator | void {
  if (target === undefined) {
    return applyBodyDecorator;
  }

  applyBodyDecorator(target, propertyKey, parameterIndex as number);
}

function applyBodyDecorator(
  target: object,
  propertyKey: string | symbol | undefined,
  parameterIndex: number,
): void {
  assertMethodParameter(propertyKey, "@Body");
  addParameterBinding(target, propertyKey, {
    type: "body",
    index: parameterIndex,
  });
}

function assertMethodParameter(
  propertyKey: string | symbol | undefined,
  decoratorName: string,
): asserts propertyKey is string | symbol {
  if (propertyKey === undefined) {
    throw new Error(`${decoratorName} can only be used on method parameters`);
  }
}
