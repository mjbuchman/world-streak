import { describe, expect, it } from "vitest";
import { dbOneOf, dataOrThrow } from "./rows";

describe("dbOneOf", () => {
  const OUTCOMES = ["survived", "broken"] as const;

  it.each(OUTCOMES)("accepts %s", (value) => {
    expect(dbOneOf(value, OUTCOMES, "an outcome")).toBe(value);
  });

  it("accepts null only when it is listed", () => {
    expect(dbOneOf(null, ["passed", "failed", null] as const, "a day outcome")).toBeNull();
    expect(() => dbOneOf(null, OUTCOMES, "an outcome")).toThrow("Expected an outcome, got null");
  });

  it.each([["tied"], [""], [1], [undefined]])("refuses %j, naming what it expected", (value) => {
    expect(() => dbOneOf(value, OUTCOMES, "an outcome")).toThrow(/^Expected an outcome, got /);
  });
});

describe("dataOrThrow", () => {
  it("returns the data of a reply without an error", () => {
    expect(dataOrThrow({ data: [1, 2], error: null }, "Rows lookup")).toEqual([1, 2]);
  });

  it("throws the label and the database's message", () => {
    expect(() => dataOrThrow({ data: null, error: { message: "boom" } }, "Rows lookup")).toThrow("Rows lookup failed: boom");
  });
});
