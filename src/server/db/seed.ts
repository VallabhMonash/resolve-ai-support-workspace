import { database, pool } from "./client.js";
import { users, workspaces, tickets } from "./schema.js";
import { hashPassword } from "../services/passwords.js";
import { eq, inArray } from "drizzle-orm";

const workspaceId = "11111111-1111-4111-8111-111111111111";

const sampleTickets = [
  ["IMPORT_EXPORT", "CSV upload rejects accented names", "The upload fails when customer names contain accents."],
  ["IMPORT_EXPORT", "Order export is missing tracking numbers", "Tracking numbers appear in the order view but not in the export."],
  ["IMPORT_EXPORT", "CSV import reports missing headers", "The file has a header row, but Resolve reports that Order ID is missing."],
  ["IMPORT_EXPORT", "Dates change after spreadsheet import", "Dates entered as day/month appear in the opposite order after import."],
  ["IMPORT_EXPORT", "Export includes archived orders", "The export includes archived rows even though the view hides them."],
  ["ACCESS", "New team member cannot sign in", "Their invitation was accepted, but sign-in returns an access error."],
  ["ACCESS", "Password reset email never arrived", "The customer requested a reset and already checked spam."],
  ["ACCESS", "Agent cannot open the reporting page", "The reports link is visible, but the page denies access."],
  ["ACCESS", "Account locked after password attempts", "The customer remembers the password now but still cannot sign in."],
  ["ACCESS", "Workspace switch shows the wrong account", "The account name belongs to the workspace the user just left."],
  ["SYNC", "Shipment status is stuck at pending", "The carrier shows the parcel as delivered, but the order still says pending."],
  ["SYNC", "Tracking update appeared twice", "Two identical tracking events appeared after a retry."],
  ["SYNC", "Order edits are missing in the connected store", "The order address was corrected locally but has not changed in the store."],
  ["SYNC", "Sync paused after reconnecting the store", "The store is connected, but the last sync time has not moved."],
  ["SYNC", "Cancelled order returned after sync", "An order that was cancelled locally reappeared as active."],
  ["OTHER", "Confirmation email uses the old company name", "The workspace name was updated yesterday, but the confirmation uses the old name."],
  ["OTHER", "Bulk selection clears after sorting", "Selected rows are lost when the customer sorts the order list."],
  ["OTHER", "Order totals are hard to read on mobile", "The total runs off the right edge of the order page on a narrow screen."],
  ["OTHER", "Notification times show the wrong timezone", "Notifications appear several hours ahead of the local time."],
  ["OTHER", "Duplicate order appears in the dashboard", "The dashboard lists the same order twice, but the order page shows one record."],
] as const;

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

          // Lock the workspace row while assigning ticket numbers.
    const [workspace] = await transaction
      .select({ nextTicketNumber: workspaces.nextTicketNumber })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .for("update");

    const samples = sampleTickets.map(([category, title, description], index) => ({
      id: `44444444-4444-4444-8444-${String(index + 1).padStart(12, "0")}`,
      category,
      title,
      description,
    }));

    const existing = await transaction
      .select({ id: tickets.id })
      .from(tickets)
      .where(inArray(tickets.id, samples.map((ticket) => ticket.id)));

    const existingIds = new Set(existing.map((ticket) => ticket.id));
    const missing = samples.filter((ticket) => !existingIds.has(ticket.id));

    if (missing.length > 0) {
      await transaction.insert(tickets).values(
        missing.map((ticket, index) => ({
          ...ticket,
          workspaceId,
          createdBy: "22222222-2222-4222-8222-222222222222",
          number: workspace.nextTicketNumber + index,
        })),
      );

      await transaction.update(workspaces)
        .set({ nextTicketNumber: workspace.nextTicketNumber + missing.length })
        .where(eq(workspaces.id, workspaceId));
    }

    console.log(`Sample tickets added: ${missing.length}`);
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