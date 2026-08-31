import { describe, expect, test } from "bun:test";
import { getDatabaseUrl } from "../src/config";

const validDirectUrl =
  "postgresql://postgres:rotated-password@db.exampleproject.supabase.co:5432/postgres";
const validPoolerUrl =
  "postgresql://postgres.exampleproject:rotated-password@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres";

describe("getDatabaseUrl", () => {
  test("accepts a Supabase direct connection URL", () => {
    expect(getDatabaseUrl(validDirectUrl)).toBe(validDirectUrl);
  });

  test("accepts a Supavisor connection URL", () => {
    expect(getDatabaseUrl(validPoolerUrl)).toBe(validPoolerUrl);
  });

  test.each([
    ["a missing value", undefined],
    ["an empty value", ""],
    ["a non-PostgreSQL protocol", "https://db.exampleproject.supabase.co"],
    ["a URL without credentials", "postgresql://db.exampleproject.supabase.co/postgres"],
    ["a non-Supabase hostname", "postgresql://user:password@example.com/postgres"],
    ["a URL without a database", "postgresql://user:password@db.exampleproject.supabase.co"],
    [
      "a URL that attempts to override TLS",
      "postgresql://user:password@db.exampleproject.supabase.co/postgres?sslmode=disable",
    ],
  ])("rejects %s", (_caseName, value) => {
    expect(() => getDatabaseUrl(value)).toThrow("Invalid database configuration");
  });

  test("does not expose a rejected connection URL", () => {
    const unsafeUrl = "postgresql://admin:super-secret@example.com/postgres";

    try {
      getDatabaseUrl(unsafeUrl);
      throw new Error("Expected validation to fail");
    } catch (error) {
      expect(String(error)).not.toContain("admin");
      expect(String(error)).not.toContain("super-secret");
      expect(String(error)).not.toContain("example.com");
    }
  });
});
