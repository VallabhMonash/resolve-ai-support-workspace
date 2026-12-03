import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  foreignKey,
} from "drizzle-orm/pg-core";

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),

    kind: text("kind", {
      enum: ["OWNER", "DEMO", "TEMPLATE"],
    }).notNull(),

    nextTicketNumber: integer("next_ticket_number").notNull().default(1),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "workspaces_kind_check",
      sql`${table.kind} IN ('OWNER', 'DEMO', 'TEMPLATE')`,
    ),
    check("workspaces_ticket_number_check", sql`${table.nextTicketNumber} > 0`),
    index("workspaces_expires_at_idx").on(table.expiresAt),
  ],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),

    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),

    email: text("email"),
    displayName: text("display_name").notNull(),

    role: text("role", {
      enum: ["MANAGER", "AGENT"],
    }).notNull(),

    passwordHash: text("password_hash"),
    active: boolean("active").notNull().default(true),
  },
  (table) => [
    unique("users_workspace_email_unique").on(table.workspaceId, table.email),
    unique("users_workspace_id_unique").on(table.workspaceId, table.id),
    check("users_role_check", sql`${table.role} IN ('MANAGER', 'AGENT')`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey(),
    tokenHash: text("token_hash").notNull().unique(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    csrfTokenHash: text("csrf_token_hash").notNull(),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").primaryKey(),

    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),

    number: integer("number").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),

    status: text("status", {
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED"],
    })
      .notNull()
      .default("OPEN"),

    category: text("category", {
      enum: ["IMPORT_EXPORT", "ACCESS", "SYNC", "OTHER"],
    }).notNull(),

    priority: text("priority", {
      enum: ["LOW", "NORMAL", "HIGH"],
    })
      .notNull()
      .default("NORMAL"),

    assigneeId: uuid("assignee_id"),
    createdBy: uuid("created_by").notNull(),
    version: integer("version").notNull().default(1),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    unique("tickets_workspace_number_unique").on(
      table.workspaceId,
      table.number,
    ),
    unique("tickets_workspace_id_unique").on(table.workspaceId, table.id),
    foreignKey({
      name: "tickets_creator_workspace_fk",
      columns: [table.workspaceId, table.createdBy],
      foreignColumns: [users.workspaceId, users.id],
    }),
    foreignKey({
      name: "tickets_assignee_workspace_fk",
      columns: [table.workspaceId, table.assigneeId],
      foreignColumns: [users.workspaceId, users.id],
    }),
    check(
      "tickets_status_check",
      sql`${table.status} IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')`,
    ),
    check(
      "tickets_category_check",
      sql`${table.category} IN ('IMPORT_EXPORT', 'ACCESS', 'SYNC', 'OTHER')`,
    ),
    check(
      "tickets_priority_check",
      sql`${table.priority} IN ('LOW', 'NORMAL', 'HIGH')`,
    ),
    index("tickets_workspace_updated_idx").on(
      table.workspaceId,
      table.updatedAt,
      table.id,
    ),
  ],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey(),
    workspaceId: uuid("workspace_id").notNull(),
    ticketId: uuid("ticket_id").notNull(),
    authorId: uuid("author_id").notNull(),

    kind: text("kind", {
      enum: ["INTERNAL_NOTE", "REPLY"],
    }).notNull(),

    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "comments_ticket_workspace_fk",
      columns: [table.workspaceId, table.ticketId],
      foreignColumns: [tickets.workspaceId, tickets.id],
    }).onDelete("cascade"),

    foreignKey({
      name: "comments_author_workspace_fk",
      columns: [table.workspaceId, table.authorId],
      foreignColumns: [users.workspaceId, users.id],
    }),

    check(
      "comments_kind_check",
      sql`${table.kind} IN ('INTERNAL_NOTE', 'REPLY')`,
    ),

    index("comments_ticket_created_idx").on(
      table.workspaceId,
      table.ticketId,
      table.createdAt,
      table.id,
    ),
  ],
);
