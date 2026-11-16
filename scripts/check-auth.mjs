import assert from "node:assert/strict";

const endpoint = "http://127.0.0.1:4000/api/graphql";
const origin = "http://127.0.0.1:5173";

const loginMutation = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      user { displayName role }
      workspace { slug }
      expiresAt
    }
  }
`;

const meQuery = `
  query CurrentSession {
    me {
      user { displayName role }
      workspace { slug }
    }
  }
`;

async function request(query, variables = {}, cookies = []) {
  const csrf = cookies
    .find((cookie) => cookie.startsWith("resolve_csrf="))
    ?.slice("resolve_csrf=".length);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      "x-resolve-request": "1",
      ...(cookies.length ? { Cookie: cookies.join("; ") } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  return {
    body: await response.json(),
    cookies: response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0]),
  };
}

async function checkAccount(role, email, password) {
  assert.ok(email && password, `Missing bootstrap inputs for ${role}`);

  const signedIn = await request(loginMutation, {
    input: {
      workspaceSlug: "parceldesk",
      email,
      password,
    },
  });

  assert.equal(signedIn.body.errors, undefined);
  assert.equal(signedIn.body.data.login.user.role, role);
  assert.equal(signedIn.cookies.length, 2);

  const current = await request(meQuery, {}, signedIn.cookies);
  assert.equal(current.body.errors, undefined);
  assert.equal(current.body.data.me.user.role, role);

  const signedOut = await request(
    "mutation Logout { logout }",
    {},
    signedIn.cookies,
  );

  assert.equal(signedOut.body.errors, undefined);
  assert.equal(signedOut.body.data.logout, true);

  // Reuse the old cookies to prove the server invalidated the session.
  const afterLogout = await request(meQuery, {}, signedIn.cookies);
  assert.equal(afterLogout.body.errors, undefined);
  assert.equal(afterLogout.body.data.me, null);
}

try {
  const anonymous = await request(meQuery);
  assert.equal(anonymous.body.errors, undefined);
  assert.equal(anonymous.body.data.me, null);

  const rejected = await request(loginMutation, {
    input: {
      workspaceSlug: "parceldesk",
      email: process.env.BOOTSTRAP_MANAGER_EMAIL,
      password: "deliberately-wrong-test-password",
    },
  });

  assert.equal(
    rejected.body.errors?.[0]?.extensions?.code,
    "UNAUTHENTICATED",
  );

  await checkAccount(
    "MANAGER",
    process.env.BOOTSTRAP_MANAGER_EMAIL,
    process.env.BOOTSTRAP_MANAGER_PASSWORD,
  );

  await checkAccount(
    "AGENT",
    process.env.BOOTSTRAP_AGENT_EMAIL,
    process.env.BOOTSTRAP_AGENT_PASSWORD,
  );

  console.log(
    "Passed: anonymous session, rejected login, both roles, session lookup, logout and old-cookie invalidation.",
  );
} catch {
  console.error(
    "Authentication check failed. Verify setup and server availability. Credentials and cookies have not been printed.",
  );
  process.exitCode = 1;
}