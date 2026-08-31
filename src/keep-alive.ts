import { SQL } from "bun";
import { getDatabaseUrl } from "./config";

const KEEP_ALIVE_ERROR = "Database keep-alive failed";

export interface DatabaseClient {
  ping(): Promise<void>;
  close(): Promise<void>;
}

export interface KeepAliveResult {
  checkedAt: string;
}

export function createDatabaseClient(databaseUrl: string): DatabaseClient {
  const sql = new SQL({
    url: databaseUrl,
    max: 1,
    idleTimeout: 5,
    connectionTimeout: 15,
    tls: true,
  });

  return {
    async ping() {
      await sql`SELECT 1 AS alive`;
    },
    async close() {
      await sql.close({ timeout: 5 });
    },
  };
}

export async function runKeepAlive(
  client: DatabaseClient,
  now: () => Date = () => new Date(),
): Promise<KeepAliveResult> {
  let failed = false;

  try {
    await client.ping();
  } catch {
    failed = true;
  }

  try {
    await client.close();
  } catch {
    failed = true;
  }

  if (failed) {
    throw new Error(KEEP_ALIVE_ERROR);
  }

  return { checkedAt: now().toISOString() };
}

async function main(): Promise<void> {
  const databaseUrl = getDatabaseUrl(Bun.env.SUPABASE_DATABASE_URL);
  const client = createDatabaseClient(databaseUrl);
  const result = await runKeepAlive(client);

  console.log(`Database keep-alive succeeded at ${result.checkedAt}`);
}

if (import.meta.main) {
  main().catch(() => {
    console.error(KEEP_ALIVE_ERROR);
    process.exitCode = 1;
  });
}
