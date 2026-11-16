import { fileURLToPath } from "node:url";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const { Client } = pg;

async function runMigrations() {
  if (
    process.env.APP_ENV !== "local" ||
    process.argv.slice(2).join(" ") !== "--target=development"
  ) {
    throw new Error(
      "Migrations require APP_ENV=local and --target=development.",
    );
  }

  const connectionString = process.env.DATABASE_DIRECT_URL;
  const expectedHost = process.env.DEVELOPMENT_DATABASE_HOST;

  if (!connectionString || !expectedHost) {
    throw new Error(
      "DATABASE_DIRECT_URL and DEVELOPMENT_DATABASE_HOST are required.",
    );
  }

  let databaseUrl: URL;

  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_DIRECT_URL is not a valid URL.");
  }

  if (
    !["postgres:", "postgresql:"].includes(databaseUrl.protocol) ||
    !databaseUrl.hostname.endsWith(".neon.tech") ||
    databaseUrl.hostname.includes("-pooler.") ||
    databaseUrl.hostname !== expectedHost ||
    databaseUrl.searchParams.get("sslmode") !== "verify-full"
  ) {
    throw new Error(
      "The connection must use the approved direct Neon development host and sslmode=verify-full.",
    );
  }

  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 15_000,
    statement_timeout: 60_000,
    application_name: "resolve-development-migrations",
  });

  let locked = false;

  try {
    await client.connect();

    const lockResult = await client.query<{ acquired: boolean }>(
      "SELECT pg_try_advisory_lock(742019, 1) AS acquired",
    );

    locked = lockResult.rows[0]?.acquired === true;

    if (!locked) {
      throw new Error("Another migration command is already running.");
    }

    const database = drizzle(client);

    await migrate(database, {
      migrationsFolder: fileURLToPath(
        new URL("./migrations/", import.meta.url),
      ),
    });

    const tables = await client.query<{ table_name: string }>(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('workspaces', 'users', 'sessions')
      ORDER BY table_name
    `);

    if (tables.rows.length !== 3) {
      throw new Error("The expected authentication tables are missing.");
    }

    console.log(
      JSON.stringify(
        {
          target: "development",
          tables: tables.rows.map((row) => row.table_name),
          migrationCheckPassed: true,
        },
        null,
        2,
      ),
    );
  } finally {
    try {
      if (locked) {
        await client.query("SELECT pg_advisory_unlock(742019, 1)");
      }
    } finally {
      await client.end();
    }
  }
}

runMigrations().catch(() => {
  console.error(
    "Migration failed. Check the development target settings, database access and generated SQL. Connection credentials have not been printed.",
  );
  process.exitCode = 1;
});