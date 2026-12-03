import { readFileSync } from "node:fs";
import { GraphQLScalarType, Kind } from "graphql";
import { createSchema, createYoga } from "graphql-yoga";

import {
  createTicket,
  getTicket,
  listTickets,
  ticketUser,
  listTicketComments,
  saveComment,
  listAssignees,
  updateTicket,
} from "../services/tickets.js";

import {
  authError,
  checkCsrf,
  login,
  logout,
  readSession,
  type AuthContext,
} from "../services/auth.js";

if (
  process.env.APP_ENV !== "local" ||
  process.env.APP_ORIGIN !== "http://127.0.0.1:5173"
) {
  throw new Error(
    "This authentication checkpoint requires the local development environment.",
  );
}

const typeDefs = readFileSync(
  new URL("../../../contracts/schema.graphql", import.meta.url),
  "utf8",
);

function dateTimeString(value: unknown): string {
  const date =
    value instanceof Date
      ? value
      : typeof value === "string"
        ? new Date(value)
        : null;

  if (!date || Number.isNaN(date.getTime())) {
    throw new Error("Invalid DateTime value.");
  }

  return date.toISOString();
}

const schema = createSchema({
  typeDefs,
  resolvers: {
    DateTime: new GraphQLScalarType({
      name: "DateTime",
      serialize: dateTimeString,
      parseValue: dateTimeString,
      parseLiteral(node) {
        if (node.kind !== Kind.STRING) {
          throw new Error("DateTime must be a string.");
        }

        return dateTimeString(node.value);
      },
    }),
    Query: {
      me: (_parent: unknown, _args: unknown, context: AuthContext) =>
        context.session,
      tickets: (
        _parent: unknown,
        args: Parameters<typeof listTickets>[0],
        context: AuthContext,
      ) => listTickets(args, context),
      ticket: (
        _parent: unknown,
        args: { id: string },
        context: AuthContext,
      ) => getTicket(args.id, context),
      assignees: (_parent: unknown, _args: unknown, context: AuthContext) =>
        listAssignees(context),
    },
    Mutation: {
      login: (
        _parent: unknown,
        args: { input: Parameters<typeof login>[0] },
        context: AuthContext,
      ) => login(args.input, context),

      logout: (
        _parent: unknown,
        _args: unknown,
        context: AuthContext,
      ) => logout(context),

      createTicket: (
        _parent: unknown,
        args: { input: Parameters<typeof createTicket>[0] },
        context: AuthContext,
      ) => createTicket(args.input, context),

      updateTicket: (
        _parent: unknown,
        args: { input: Parameters<typeof updateTicket>[0] },
        context: AuthContext,
      ) => updateTicket(args.input, context),

      addNote: (
        _parent: unknown,
        args: { input: Parameters<typeof saveComment>[0] },
        context: AuthContext,
      ) => saveComment(args.input, "INTERNAL_NOTE", context),

      saveReply: (
        _parent: unknown,
        args: { input: Parameters<typeof saveComment>[0] },
        context: AuthContext,
      ) => saveComment(args.input, "REPLY", context),
    },
    Ticket: {
      createdBy: (ticket: { workspaceId: string; createdBy: string }) =>
        ticketUser(ticket.workspaceId, ticket.createdBy),

      assignee: (ticket: { workspaceId: string; assigneeId: string | null }) =>
        ticketUser(ticket.workspaceId, ticket.assigneeId),

      comments: listTicketComments,
    },

    Comment: {
      author: (comment: { workspaceId: string; authorId: string }) =>
        ticketUser(comment.workspaceId, comment.authorId),
    },
  },
});

const responseHeaders = new WeakMap<Request, Headers>();

export const yoga = createYoga({
  schema,
  graphqlEndpoint: "/api/graphql",
  graphiql: false,
  cors: false,
  batching: false,

  context: async ({ request }): Promise<AuthContext> => {
    const headers = new Headers();
    responseHeaders.set(request, headers);

    if (
      request.method !== "POST" ||
      request.headers.get("origin") !== process.env.APP_ORIGIN ||
      request.headers.get("x-resolve-request") !== "1" ||
      request.headers.get("content-type")
        ?.split(";")[0].trim().toLowerCase() !== "application/json"
    ) {
      throw authError("Request not allowed.", "FORBIDDEN");
    }

    const session = await readSession(request);

    if (session) {
      checkCsrf(request, session);
    }

    return {
      request,
      session,
      responseHeaders: headers,
    };
  },

  plugins: [
    {
      onResponse({ request, response }) {
        const headers = responseHeaders.get(request);

        if (headers) {
          for (const cookie of headers.getSetCookie()) {
            response.headers.append("Set-Cookie", cookie);
          }
        }

        response.headers.set("Cache-Control", "no-store");
      },
    },
  ],
});