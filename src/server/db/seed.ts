import { database, pool } from "./client.js";
import { users, workspaces } from "./schema.js";
import { hashPassword } from "../services/passwords.js";

const workspaceId = "11111111-1111-4111-8111-111111111111";

async function seed() {
  if (
    process.env.APP_ENV !== "local" ||
    process.argv.slice(2).join(" ") !== "--target=development"
  ) {
    throw new Error("An explicit local development target is required.");
  }

  const connectionString = process.env.DATABASE_URL;
  const expectedHost = process.env.DEVELOPMENT_DATABASE_HOST;

  if (!connectionString || !expectedHost) {
    throw new Error("Development database settings are missing.");
  }

  const url = new URL(connectionString);
  const directHost = url.hostname.replace("-pooler.", ".");

  if (
    directHost !== expectedHost ||
    !directHost.endsWith(".neon.tech") ||
    url.searchParams.get("sslmode") !== "verify-full"
  ) {
    throw new Error("The database does not match the approved development host.");
  }

  const managerEmail = process.env.BOOTSTRAP_MANAGER_EMAIL;
  const managerPassword = process.env.BOOTSTRAP_MANAGER_PASSWORD;
  const agentEmail = process.env.BOOTSTRAP_AGENT_EMAIL;
  const agentPassword = process.env.BOOTSTRAP_AGENT_PASSWORD;

  if (!managerEmail || !managerPassword || !agentEmail || !agentPassword) {
    throw new Error("Bootstrap account settings are missing.");
  }

  const normaliseEmail = (email: string) => email.trim().toLowerCase();

  if (normaliseEmail(managerEmail) === normaliseEmail(agentEmail)) {
    throw new Error("Manager and agent emails must differ.");
  }

  const managerHash = await hashPassword(managerPassword);
  const agentHash = await hashPassword(agentPassword);

  await database.transaction(async (transaction) => {
    await transaction
      .insert(workspaces)
      .values({
        id: workspaceId,
        slug: "parceldesk",
        name: "ParcelDesk",
        kind: "OWNER",
      })
      .onConflictDoNothing();

    await transaction
      .insert(users)
      .values([
        {
          id: "22222222-2222-4222-8222-222222222222",
          workspaceId,
          email: normaliseEmail(managerEmail),
          displayName: "ParcelDesk Manager",
          role: "MANAGER",
          passwordHash: managerHash,
        },
        {
          id: "33333333-3333-4333-8333-333333333333",
          workspaceId,
          email: normaliseEmail(agentEmail),
          displayName: "ParcelDesk Agent",
          role: "AGENT",
          passwordHash: agentHash,
        },
      ])
      .onConflictDoNothing();
  });

  console.log("Development seed completed. Existing accounts were preserved.");
}

try {
  await seed();
} catch {
  console.error(
    "Seed failed. Check development settings, bootstrap inputs and migrations.",
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}