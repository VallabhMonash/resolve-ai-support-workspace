import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema.js";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required.");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  connectionTimeoutMillis: 15_000,
  idleTimeoutMillis: 10_000,
  application_name: "resolve-api",
});

pool.on("error", () => {
  console.error("An idle database connection encountered an error.");
});

export const database = drizzle(pool, { schema });