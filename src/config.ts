const INVALID_CONFIGURATION_MESSAGE = "Invalid database configuration";

function isSupabaseHostname(hostname: string): boolean {
  return (
    /^db\.[a-z0-9]+\.supabase\.co$/.test(hostname) ||
    /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(hostname)
  );
}

export function getDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error(INVALID_CONFIGURATION_MESSAGE);
  }

  const databaseUrl = value.trim();

  try {
    const parsed = new URL(databaseUrl);
    const usesPostgres =
      parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
    const hasCredentials = Boolean(parsed.username && parsed.password);
    const hasDatabase =
      parsed.pathname.length > 1 && !parsed.pathname.slice(1).includes("/");
    const usesSupportedPort =
      parsed.port === "" || parsed.port === "5432" || parsed.port === "6543";

    if (
      !usesPostgres ||
      !hasCredentials ||
      !hasDatabase ||
      !usesSupportedPort ||
      !isSupabaseHostname(parsed.hostname) ||
      parsed.search ||
      parsed.hash
    ) {
      throw new Error(INVALID_CONFIGURATION_MESSAGE);
    }

    return databaseUrl;
  } catch {
    throw new Error(INVALID_CONFIGURATION_MESSAGE);
  }
}
