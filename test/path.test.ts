import { describe, expect, it } from "vitest";
import { applyPathVariables, joinPaths } from "../src/decorators/path.js";

describe("joinPaths", () => {
  it("joins a base path and a method path with a single slash", () => {
    expect(joinPaths("https://api.example.com/", "/users")).toBe(
      "https://api.example.com/users",
    );
    expect(joinPaths("/api", "users")).toBe("/api/users");
  });

  it("returns the other path when one side is missing", () => {
    expect(joinPaths(undefined, "/users")).toBe("/users");
    expect(joinPaths("/api", undefined)).toBe("/api");
    expect(joinPaths(undefined, undefined)).toBe("");
  });

  it("ignores the base path when the method path is absolute", () => {
    expect(joinPaths("/api", "https://other.example.com/users")).toBe(
      "https://other.example.com/users",
    );
  });
});

describe("applyPathVariables", () => {
  it("replaces path variables with encoded values", () => {
    expect(applyPathVariables("/users/{id}/files/{name}", { id: 10, name: "a b" })).toBe(
      "/users/10/files/a%20b",
    );
  });

  it("throws when a path variable is missing", () => {
    expect(() => applyPathVariables("/users/{id}", {})).toThrowError(
      "Missing path variable: id",
    );
  });

  it("throws when a path variable is null", () => {
    expect(() => applyPathVariables("/users/{id}", { id: null })).toThrowError(
      "Missing path variable: id",
    );
  });
});
