import { useQuery } from "@apollo/client/react";

import { CURRENT_SESSION } from "./graphql/current-session";

export default function App() {
  const { data, loading, error } = useQuery(CURRENT_SESSION);

  let sessionMessage: string;

  if (loading) {
    sessionMessage = "Checking your session…";
  } else if (error) {
    sessionMessage = "Unable to check your session. Please try again.";
  } else if (data?.me) {
    sessionMessage =
      `Signed in as ${data.me.user.displayName} (${data.me.user.role}).`;
  } else {
    sessionMessage = "You are not signed in.";
  }

  return (
    <main className="workspace">
      <p className="eyebrow">RESOLVE</p>

      <h1>A clearer view of customer support.</h1>

      <p className="description">
        Manage ParcelDesk support tickets, find relevant documentation,
        and prepare replies with AI assistance.
      </p>

      <section className="setup-card" aria-labelledby="session-heading">
        <h2 id="session-heading">Your session</h2>
        <p role="status">{sessionMessage}</p>
      </section>
    </main>
  );
}