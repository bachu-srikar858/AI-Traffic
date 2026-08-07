// web/src/lib/__tests__/utils.test.ts
import { formatNumber, formatSpeed } from "../utils";

describe("Frontend Utilities Tests", () => {
  test("formatNumber correctly parses large quantities with commas", () => {
    expect(formatNumber(12500)).toBe("12,500");
    expect(formatNumber(0)).toBe("0");
  });

  test("formatSpeed formats floating-point speed limits into km/h strings", () => {
    expect(formatSpeed(84.45)).toBe("84.5 km/h");
    expect(formatSpeed(0)).toBe("0.0 km/h");
  });
});
