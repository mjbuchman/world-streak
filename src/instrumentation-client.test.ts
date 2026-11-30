import { describe, expect, it } from "vitest";
import { z } from "zod";

describe("instrumentation-client (T271)", () => {
  it("turns off zod's eval probe, which the CSP would report", async () => {
    await import("./instrumentation-client");
    expect(z.config().jitless).toBe(true);
  });
});
