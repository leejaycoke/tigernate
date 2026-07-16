import { describe, expect, it } from "vitest";
import { serializeQuery } from "../src/http/query-serializer.js";

describe("serializeQuery", () => {
  it("serializes array query values with repeated keys by default", () => {
    expect(serializeQuery({ ids: [1, 2], active: true })).toBe(
      "ids=1&ids=2&active=true",
    );
  });

  it("serializes array query values with bracket keys", () => {
    expect(
      serializeQuery({ ids: [1, 2] }, { arrayFormat: "brackets" }),
    ).toBe("ids%5B%5D=1&ids%5B%5D=2");
  });

  it("serializes array query values as comma separated values", () => {
    expect(serializeQuery({ ids: [1, 2] }, { arrayFormat: "comma" })).toBe(
      "ids=1%2C2",
    );
  });

  it("skips nullish query values and serializes dates as ISO strings", () => {
    expect(
      serializeQuery({
        from: new Date("2026-07-03T00:00:00.000Z"),
        empty: null,
        missing: undefined,
      }),
    ).toBe("from=2026-07-03T00%3A00%3A00.000Z");
  });
});
