import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { GraphQLError } from "graphql";

import { database } from "../db/client.js";
import { sessions, users, workspaces } from "../db/schema.js";
import { verifyPassword } from "./passwords.js";

export const SESSION_COOKIE = "resolve_session";
export const CSRF_COOKIE = "resolve_csrf";

const sessionDurationSeconds = 24 * 60 * 60;

function digest(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function readCookie(
  request: Request,
  name: string,
): string | undefined {
  const matches = (request.headers.get("cookie") ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(`${name}=`));

  // Reject ambiguous duplicate cookies.
  return matches.length === 1
    ? matches[0].slice(name.length + 1)
    : undefined;
}

export function authError(message: string, code: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code } });
}

export async function readSession(request: Request) {
  const token = readCookie(request, SESSION_COOKIE);

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  const now = new Date();

  const [session] = await database
    .select({
      sessionId: sessions.id,
      csrfTokenHash: sessions.csrfTokenHash,
      expiresAt: sessions.expiresAt,
      user: {
        id: users.id,
        displayName: users.displayName,
        role: users.role,
      },
      workspace: {
        id: workspaces.id,
        slug: workspaces.slug,
        name: workspaces.name,
        kind: workspaces.kind,
        expiresAt: workspaces.expiresAt,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(workspaces, eq(users.workspaceId, workspaces.id))
    .where(
      and(
        eq(sessions.tokenHash, digest(token)),
        gt(sessions.expiresAt, now),
        eq(users.active, true),
        or(
          isNull(workspaces.expiresAt),
          gt(workspaces.expiresAt, now),
        ),
      ),
    )
    .limit(1);

  return session ?? null;
}

export type AuthSession = Awaited<ReturnType<typeof readSession>>;

export type AuthContext = {
  request: Request;
  session: AuthSession;
  responseHeaders: Headers;
};

export function checkCsrf(request: Request, session: NonNullable<AuthSession>) {
  const header = request.headers.get("x-csrf-token");
  const cookie = readCookie(request, CSRF_COOKIE);

  if (
    !header ||
    !/^[a-f0-9]{64}$/.test(header) ||
    header !== cookie ||
    !timingSafeEqual(
      Buffer.from(digest(header), "hex"),
      Buffer.from(session.csrfTokenHash, "hex"),
    )
  ) {
    throw authError("Request verification failed.", "FORBIDDEN");
  }
}

function setCookies(headers: Headers, token: string, csrf: string) {
  const attributes =
    `Path=/; SameSite=Lax; Max-Age=${sessionDurationSeconds}`;

  headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; ${attributes}; HttpOnly`,
  );
  headers.append(
    "Set-Cookie",
    `${CSRF_COOKIE}=${csrf}; ${attributes}`,
  );
}

function clearCookies(headers: Headers) {
  headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0; HttpOnly`,
  );
  headers.append(
    "Set-Cookie",
    `${CSRF_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0`,
  );
}

type LoginInput = {
  workspaceSlug: string;
  email: string;
  password: string;
};

export async function login(input: LoginInput, context: AuthContext) {
  if (
    !input.workspaceSlug.trim() ||
    input.workspaceSlug.length > 100 ||
    !input.email.trim() ||
    input.email.length > 254 ||
    input.password.length < 1 ||
    input.password.length > 256
  ) {
    throw authError("Invalid login input.", "BAD_USER_INPUT");
  }

  const [account] = await database
    .select({
      user: users,
      workspace: workspaces,
    })
    .from(users)
    .innerJoin(workspaces, eq(users.workspaceId, workspaces.id))
    .where(
      and(
        eq(workspaces.slug, input.workspaceSlug.trim().toLowerCase()),
        eq(workspaces.kind, "OWNER"),
        eq(users.email, input.email.trim().toLowerCase()),
        eq(users.active, true),
      ),
    )
    .limit(1);

  const passwordMatches = await verifyPassword(
    input.password,
    account?.user.passwordHash ?? null,
  );

  if (!account || !passwordMatches) {
    throw authError("Invalid login details.", "UNAUTHENTICATED");
  }

  const token = randomBytes(32).toString("hex");
  const csrf = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + sessionDurationSeconds * 1000);

  await database.transaction(async (transaction) => {
    if (context.session) {
      await transaction
        .delete(sessions)
        .where(eq(sessions.id, context.session.sessionId));
    }

    await transaction.insert(sessions).values({
      id: randomUUID(),
      userId: account.user.id,
      tokenHash: digest(token),
      csrfTokenHash: digest(csrf),
      expiresAt,
    });
  });

  setCookies(context.responseHeaders, token, csrf);

  return {
    user: {
      id: account.user.id,
      displayName: account.user.displayName,
      role: account.user.role,
    },
    workspace: account.workspace,
    expiresAt,
  };
}

export async function logout(context: AuthContext): Promise<boolean> {
  if (context.session) {
    await database
      .delete(sessions)
      .where(eq(sessions.id, context.session.sessionId));
  }

  clearCookies(context.responseHeaders);
  return true;
}