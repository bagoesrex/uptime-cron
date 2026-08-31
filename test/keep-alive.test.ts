import { describe, expect, test } from "bun:test";
import { runKeepAlive, type DatabaseClient } from "../src/keep-alive";

function createFakeClient(options?: {
  pingError?: Error;
  closeError?: Error;
}): DatabaseClient & { calls: string[] } {
  const calls: string[] = [];

  return {
    calls,
    async ping() {
      calls.push("ping");
      if (options?.pingError) {
        throw options.pingError;
      }
    },
    async close() {
      calls.push("close");
      if (options?.closeError) {
        throw options.closeError;
      }
    },
  };
}

describe("runKeepAlive", () => {
  test("pings the database once and closes the client", async () => {
    const client = createFakeClient();
    const checkedAt = new Date("2026-08-31T12:00:00.000Z");

    await expect(runKeepAlive(client, () => checkedAt)).resolves.toEqual({
      checkedAt: "2026-08-31T12:00:00.000Z",
    });
    expect(client.calls).toEqual(["ping", "close"]);
  });

  test("closes the client when the ping fails", async () => {
    const client = createFakeClient({
      pingError: new Error(
        "connection failed for postgresql://admin:secret@example.com/postgres",
      ),
    });

    await expect(runKeepAlive(client)).rejects.toThrow(
      "Database keep-alive failed",
    );
    expect(client.calls).toEqual(["ping", "close"]);
  });

  test("sanitizes errors raised while closing the client", async () => {
    const client = createFakeClient({
      closeError: new Error("close failed with password=secret"),
    });

    try {
      await runKeepAlive(client);
      throw new Error("Expected keep-alive to fail");
    } catch (error) {
      expect(String(error)).toBe("Error: Database keep-alive failed");
      expect(String(error)).not.toContain("secret");
    }
  });
});
