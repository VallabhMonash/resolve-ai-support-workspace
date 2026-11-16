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
    }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "workspaces_kind_check",
      sql`${table.kind} IN ('OWNER', 'DEMO', 'TEMPLATE')`,
    ),
    check(
      "workspaces_ticket_number_check",
      sql`${table.nextTicketNumber} > 0`,
    ),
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
    unique("users_workspace_email_unique").on(
      table.workspaceId,
      table.email,
    ),
    unique("users_workspace_id_unique").on(
      table.workspaceId,
      table.id,
    ),
    check(
      "users_role_check",
      sql`${table.role} IN ('MANAGER', 'AGENT')`,
    ),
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
    }).notNull().defaultNow(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);