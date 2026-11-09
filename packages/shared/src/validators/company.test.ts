import { describe, expect, it } from "vitest";
import { updateCompanySchema } from "./company.js";

describe("updateCompanySchema", () => {
  it("accepts safetyGateEnabled as a boolean", () => {
    expect(updateCompanySchema.parse({ safetyGateEnabled: false }).safetyGateEnabled).toBe(false);
  });

  it("rejects a non-boolean safetyGateEnabled", () => {
    expect(() => updateCompanySchema.parse({ safetyGateEnabled: "no" })).toThrow();
  });
});
