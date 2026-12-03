import { useState, type FormEvent } from "react";
import { CombinedGraphQLErrors } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";

import { LOGIN, LOGOUT } from "./graphql/auth-mutations";
import { CURRENT_SESSION } from "./graphql/current-session";
import TicketInbox from "./TicketInbox";

export default function App() {
  const { data, loading, error, refetch } = useQuery(CURRENT_SESSION);
  const [login, { loading: signingIn }] = useMutation(LOGIN);
  const [logout, { loading: signingOut }] = useMutation(LOGOUT);
  const [message, setMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const form = new FormData(event.currentTarget);

    try {
      await login({
        variables: {
          input: {
            workspaceSlug: "parceldesk",
            email: String(form.get("email")).trim(),
            password: String(form.get("password")),
          },
        },
      });
      await refetch();
    } catch (error) {
      const invalidCredentials =
        CombinedGraphQLErrors.is(error) &&
        error.errors.some(
          (item) => item.extensions?.code === "UNAUTHENTICATED",
        );

      setMessage(
        invalidCredentials
          ? "Incorrect email or password."
          : "Unable to sign in. Please try again.",
      );
    }
  }

  async function handleLogout() {
    setMessage("");

    try {
      await logout();
      await refetch();
    } catch {
      setMessage("Unable to sign out. Please try again.");
    }
  }

  return (
    <main className="workspace">
      <p className="eyebrow">RESOLVE</p>
      <h1>ParcelDesk support workspace</h1>

      <section className="setup-card" aria-labelledby="session-heading">
        <h2 id="session-heading">Your session</h2>

        {loading ? (
          <p role="status">Checking your session…</p>
        ) : error ? (
          <p role="alert">
            Unable to check your session. Make sure the API is running,
            then refresh the page.
          </p>
        ) : data?.me ? (
          <>
            <p>
              Signed in as <strong>{data.me.user.displayName}</strong>{" "}
              ({data.me.user.role})
            </p>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </>
        ) : (
          <form className="login-form" onSubmit={handleLogin}>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="username"
                maxLength={254}
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                maxLength={256}
                required
              />
            </label>

            <button type="submit" disabled={signingIn}>
              {signingIn ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}

        {message && <p role="alert">{message}</p>}
      </section>
      {!loading && !error && data?.me && <TicketInbox />}
    </main>
  );
}