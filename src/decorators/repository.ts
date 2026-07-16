import "reflect-metadata";
import { injectable } from "tsyringe";
import { setRepositoryMetadata } from "./metadata.js";
import type { RepositoryOptions } from "./types.js";

export function Repository(options: RepositoryOptions = {}): ClassDecorator {
  return (target) => {
    setRepositoryMetadata(target, options);
    injectable()(target as never);
  };
}
