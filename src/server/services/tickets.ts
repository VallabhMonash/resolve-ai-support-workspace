import { randomUUID } from "node:crypto";
import {
  and, desc, eq, getTableColumns, ilike, isNull, or, sql,
} from "drizzle-orm";

import { database } from "../db/client.js";
import { tickets, users, workspaces, comments } from "../db/schema.js";
import { authError, type AuthContext } from "./auth.js";


type Ticket = typeof tickets.$inferSelect;

type CreateTicketInput = {
  title: string;
  description: string;
  category?: Ticket["category"] | null;
  priority?: Ticket["priority"] | null;
  assigneeId?: string | null;
};

type ListTicketsArgs = {
  first?: number | null;
  after?: string | null;
  filter?: {
    search?: string | null;
    status?: Ticket["status"] | null;
    category?: Ticket["category"] | null;
    priority?: Ticket["priority"] | null;
    assigneeId?: string | null;
    unassignedOnly?: boolean | null;
  } | null;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireSession(context: AuthContext) {
  if (!context.session) {
    throw authError("Sign in to access tickets.", "UNAUTHENTICATED");
  }
  return context.session;
}

export async function createTicket(input: CreateTicketInput, context: AuthContext) {
  const { workspace, user } = requireSession(context);
  const title = input.title.trim();
  const description = input.description.trim();
  const assigneeId = input.assigneeId ?? null;

  if (!title || title.length > 160 || !description || description.length > 6000) {
    throw authError("Enter a title and description within the limits.", "BAD_USER_INPUT");
  }

  if (assigneeId !== null && !uuidPattern.test(assigneeId)) {
    throw authError("Invalid assignee ID.", "BAD_USER_INPUT");
  }

  return database.transaction(async (tx) => {
    if (assigneeId !== null) {
      const [assignee] = await tx.select({ id: users.id }).from(users).where(and(
        eq(users.workspaceId, workspace.id),
        eq(users.id, assigneeId),
        eq(users.active, true),
      ));

      if (!assignee) {
        throw authError("Assignee not found.", "NOT_FOUND");
      }
    }

    const [counter] = await tx.update(workspaces)
      .set({ nextTicketNumber: sql`${workspaces.nextTicketNumber} + 1` })
      .where(eq(workspaces.id, workspace.id))
      .returning({ next: workspaces.nextTicketNumber });

    if (!counter) {
      throw authError("Workspace not found.", "NOT_FOUND");
    }

    const [ticket] = await tx.insert(tickets).values({
      id: randomUUID(),
      workspaceId: workspace.id,
      number: counter.next - 1,
      title,
      description,
      category: input.category ?? "OTHER",
      priority: input.priority ?? "NORMAL",
      assigneeId,
      createdBy: user.id,
    }).returning();

    return ticket;
  });
}

function readCursor(cursor: string) {
  if (cursor.length > 128 || !/^[A-Za-z0-9_-]+$/.test(cursor)) {
    throw authError("Invalid ticket cursor.", "BAD_USER_INPUT");
  }

  const [time, id, extra] = Buffer.from(cursor, "base64url")
    .toString("utf8").split("|");

  if (
    extra !== undefined ||
    !id ||
    !uuidPattern.test(id) ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(time) ||
    !Number.isFinite(Date.parse(time))
  ) {
    throw authError("Invalid ticket cursor.", "BAD_USER_INPUT");
  }

  return { time, id };
}

export async function listTickets(args: ListTicketsArgs, context: AuthContext) {
  const { workspace } = requireSession(context);
  const first = args.first ?? 20;
  const filter = args.filter;
  const search = filter?.search?.trim() ?? "";
  const assigneeId = filter?.assigneeId;

  if (first < 1 || first > 50 || search.length > 160) {
    throw authError("Use a page size of 1–50 and a short search term.", "BAD_USER_INPUT");
  }

  if (assigneeId != null && (!uuidPattern.test(assigneeId) || filter?.unassignedOnly)) {
    throw authError("Invalid assignee filter.", "BAD_USER_INPUT");
  }

  const cursor = args.after != null ? readCursor(args.after) : null;
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;

  const rows = await database.select({
    ...getTableColumns(tickets),
    // Keep PostgreSQL's full timestamp precision in the cursor.
    cursorTime: sql<string>`to_char(
      ${tickets.updatedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    )`,
  }).from(tickets)
    .where(and(
      eq(tickets.workspaceId, workspace.id),
      search ? or(ilike(tickets.title, pattern), ilike(tickets.description, pattern)) : undefined,
      filter?.status ? eq(tickets.status, filter.status) : undefined,
      filter?.category ? eq(tickets.category, filter.category) : undefined,
      filter?.priority ? eq(tickets.priority, filter.priority) : undefined,
      assigneeId ? eq(tickets.assigneeId, assigneeId) : undefined,
      filter?.unassignedOnly ? isNull(tickets.assigneeId) : undefined,
      cursor ? sql`(${tickets.updatedAt}, ${tickets.id}) <
        (${cursor.time}::timestamptz, ${cursor.id}::uuid)` : undefined,
    ))
    .orderBy(desc(tickets.updatedAt), desc(tickets.id))
    .limit(first + 1);

  const edges = rows.slice(0, first).map(({ cursorTime, ...node }) => ({
    node,
    cursor: Buffer.from(`${cursorTime}|${node.id}`).toString("base64url"),
  }));

  return {
    edges,
    pageInfo: {
      hasNextPage: rows.length > first,
      endCursor: edges.at(-1)?.cursor ?? null,
    },
  };
}

export async function ticketUser(workspaceId: string, userId: string | null) {
  if (userId === null) return null;

  const [user] = await database.select({
    id: users.id,
    displayName: users.displayName,
    role: users.role,
  }).from(users).where(and(
    eq(users.workspaceId, workspaceId),
    eq(users.id, userId),
  ));

  return user ?? null;
}

export async function getTicket(id: string, context: AuthContext) {
  const { workspace } = requireSession(context);

  if (!uuidPattern.test(id)) {
    throw authError("Invalid ticket ID.", "BAD_USER_INPUT");
  }

  const [ticket] = await database.select().from(tickets).where(and(
    eq(tickets.id, id),
    eq(tickets.workspaceId, workspace.id),
  ));

  return ticket ?? null;
}

export async function listAssignees(context: AuthContext) {
  const { workspace } = requireSession(context);

  return database.select({
    id: users.id,
    displayName: users.displayName,
    role: users.role,
  }).from(users).where(and(
    eq(users.workspaceId, workspace.id),
    eq(users.active, true),
  )).orderBy(users.displayName, users.id);
}

type UpdateTicketInput = {
  id: string;
  expectedVersion: number;
  title?: string | null;
  description?: string | null;
  status?: Ticket["status"] | null;
  category?: Ticket["category"] | null;
  priority?: Ticket["priority"] | null;
  assigneeId?: string | null;
};

export async function updateTicket(input: UpdateTicketInput, context: AuthContext) {
  const { workspace } = requireSession(context);
  const { id, expectedVersion, status, category, priority, assigneeId } = input;
  const title = input.title?.trim();
  const description = input.description?.trim();

  if (!uuidPattern.test(id) || expectedVersion < 1) {
    throw authError("Invalid ticket ID or version.", "BAD_USER_INPUT");
  }

  if (
    (input.title !== undefined && (!title || title.length > 160)) ||
    (input.description !== undefined && (!description || description.length > 6000)) ||
    status === null || category === null || priority === null
  ) {
    throw authError("Invalid ticket fields.", "BAD_USER_INPUT");
  }

  if (assigneeId != null) {
    if (!uuidPattern.test(assigneeId)) {
      throw authError("Invalid assignee ID.", "BAD_USER_INPUT");
    }

    const [assignee] = await database.select({ id: users.id }).from(users).where(and(
      eq(users.id, assigneeId),
      eq(users.workspaceId, workspace.id),
      eq(users.active, true),
    ));

    if (!assignee) {
      throw authError("Assignee not found.", "NOT_FOUND");
    }
  }

  const now = new Date();
  const [updated] = await database.update(tickets).set({
    title,
    description,
    status,
    category,
    priority,
    assigneeId,
    updatedAt: now,
    resolvedAt: status === undefined
      ? undefined
      : status === "RESOLVED"
        ? sql`coalesce(${tickets.resolvedAt}, ${now.toISOString()}::timestamptz)`
        : null,
    version: sql`${tickets.version} + 1`,
  }).where(and(
    eq(tickets.id, id),
    eq(tickets.workspaceId, workspace.id),
    eq(tickets.version, expectedVersion),
  )).returning();

  if (updated) return updated;

  if (!(await getTicket(id, context))) {
    throw authError("Ticket not found.", "NOT_FOUND");
  }

  throw authError("This ticket changed. Reload it and try again.", "CONFLICT");
}

type Comment = typeof comments.$inferSelect;

type SaveCommentInput = {
  ticketId: string;
  expectedVersion: number;
  body: string;
  aiRunId?: string | null;
};

export async function saveComment(
  input: SaveCommentInput,
  kind: Comment["kind"],
  context: AuthContext,
) {
  const { workspace, user } = requireSession(context);
  const body = input.body.trim();

  if (
    !uuidPattern.test(input.ticketId) ||
    input.expectedVersion < 1 ||
    !body ||
    body.length > 4000
  ) {
    throw authError("Enter a valid ticket and a message of up to 4,000 characters.", "BAD_USER_INPUT");
  }

  if (input.aiRunId != null) {
    throw authError("AI draft references are not available yet.", "BAD_USER_INPUT");
  }

  return database.transaction(async (tx) => {
    const [ticket] = await tx.update(tickets).set({
      updatedAt: new Date(),
      version: sql`${tickets.version} + 1`,
    }).where(and(
      eq(tickets.id, input.ticketId),
      eq(tickets.workspaceId, workspace.id),
      eq(tickets.version, input.expectedVersion),
    )).returning();

    if (!ticket) {
      const [existing] = await tx.select({ id: tickets.id }).from(tickets)
        .where(and(
          eq(tickets.id, input.ticketId),
          eq(tickets.workspaceId, workspace.id),
        ));

      if (!existing) {
        throw authError("Ticket not found.", "NOT_FOUND");
      }

      throw authError("This ticket changed. Reload it and try again.", "CONFLICT");
    }

    const [comment] = await tx.insert(comments).values({
      id: randomUUID(),
      workspaceId: workspace.id,
      ticketId: ticket.id,
      authorId: user.id,
      kind,
      body,
    }).returning();

    return { ticket, comment };
  });
}

export async function listTicketComments(
  ticket: { id: string },
  args: { first?: number | null; after?: string | null },
  context: AuthContext,
) {
  const { workspace } = requireSession(context);
  const first = args.first ?? 20;

  if (first < 1 || first > 50) {
    throw authError("Use a page size of 1–50.", "BAD_USER_INPUT");
  }

  const cursor = args.after != null ? readCursor(args.after) : null;
  const rows = await database.select({
    ...getTableColumns(comments),
    cursorTime: sql<string>`to_char(
      ${comments.createdAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
    )`,
  }).from(comments).where(and(
    eq(comments.workspaceId, workspace.id),
    eq(comments.ticketId, ticket.id),
    cursor ? sql`(${comments.createdAt}, ${comments.id}) <
      (${cursor.time}::timestamptz, ${cursor.id}::uuid)` : undefined,
  )).orderBy(desc(comments.createdAt), desc(comments.id)).limit(first + 1);

  const edges = rows.slice(0, first).map(({ cursorTime, ...node }) => ({
    node,
    cursor: Buffer.from(`${cursorTime}|${node.id}`).toString("base64url"),
  }));

  return {
    edges,
    pageInfo: {
      hasNextPage: rows.length > first,
      endCursor: edges.at(-1)?.cursor ?? null,
    },
  };
}