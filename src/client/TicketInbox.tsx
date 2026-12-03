import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import TicketDetail from "./TicketDetail";

import {
  CREATE_TICKET,
  LIST_TICKETS,
  type TicketStatus,
} from "./graphql/ticket-operations";

export default function TicketInbox() {

  const [filter, setFilter] = useState<{ search?: string; status?: TicketStatus }>({});
  const [pageCursors, setPageCursors] = useState<(string | null)[]>([null]);

  const { data, loading, error, refetch } = useQuery(LIST_TICKETS, {
    fetchPolicy: "no-cache",
    variables: {
      first: 10,
      after: pageCursors.at(-1) ?? null,
      filter,
    },
  });

  const [createTicket, { loading: saving }] = useMutation(CREATE_TICKET, {
    fetchPolicy: "no-cache",
  });
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setFormError("");

    const form = event.currentTarget;
    const fields = new FormData(form);
    const title = String(fields.get("title")).trim();
    const description = String(fields.get("description")).trim();

    if (!title || !description) {
      setFormError("Enter a title and description.");
      return;
    }

    try {
      const result = await createTicket({
        variables: { input: { title, description } },
      });
      const ticket = result.data?.createTicket;

      if (!ticket) {
        setFormError("The server did not confirm the save. Check the inbox before retrying.");
        return;
      }

      form.reset();
      setNotice(`Ticket #${ticket.number} created.`);
    } catch {
      setFormError("Unable to confirm the save. Refresh the inbox before retrying.");
      return;
    }

    try {
      await refetch();
    } catch {
      setFormError("The ticket was saved, but the list could not refresh. Reload the page.");
    }
  }

    function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const fields = new FormData(event.currentTarget);
    const search = String(fields.get("search") ?? "").trim();
    const status = fields.get("status") as TicketStatus | "";

    setFilter({ search: search || undefined, status: status || undefined });
    setPageCursors([null]);
    setSelectedId(null);
  }

  const pageInfo = data?.tickets.pageInfo;
  const nextCursor = pageInfo?.hasNextPage ? pageInfo.endCursor : null;

  const edges = data?.tickets.edges ?? [];

  return (
    <section className="setup-card" aria-labelledby="inbox-heading">
      <h2 id="inbox-heading">Ticket inbox</h2>

      <h3>New ticket</h3>
      <form className="login-form" onSubmit={handleCreate}>
        <label>
          Title
          <input name="title" required maxLength={160} />
        </label>

        <label>
          Description
          <textarea name="description" required rows={4} maxLength={6000} />
        </label>

        <button type="submit" disabled={saving || loading}>
          {saving ? "Saving…" : "Create ticket"}
        </button>
      </form>

      {notice && <p role="status">{notice}</p>}
      {formError && <p role="alert">{formError}</p>}

      <h3>Latest tickets</h3>
        <form className="login-form" onSubmit={applyFilters}>
        <label>
          Search tickets
          <input name="search" type="search" maxLength={160} />
        </label>

        <label>
          Status
          <select name="status" defaultValue="">
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </label>

        <button type="submit">Apply filters</button>
      </form>

      {loading ? (
        <p role="status">Loading tickets…</p>
      ) : error ? (
        <p role="alert">Unable to load tickets. Refresh the page to try again.</p>
      ) : edges.length === 0 ? (
        <p>No Matching tickets.</p>
      ) : (
        <ul>
          {edges.map(({ node }) => (
            <li key={node.id}>
              <button type="button" onClick={() => setSelectedId(node.id)}>
                #{node.number} {node.title}
              </button>
              {" · "}{node.status.replaceAll("_", " ")}
              {" · "}{node.priority}
            </li>
          ))}
        </ul>
      )}
        <nav aria-label="Ticket pages">
        <button
          type="button"
          disabled={loading || pageCursors.length === 1}
          onClick={() => setPageCursors((pages) => pages.slice(0, -1))}
        >
          Previous
        </button>

        <span> Page {pageCursors.length} </span>

        <button
          type="button"
          disabled={loading || !!error || !nextCursor}
          onClick={() => {
            if (nextCursor) {
              setPageCursors((pages) => [...pages, nextCursor]);
            }
          }}
        >
          Next
        </button>
      </nav>

        {selectedId && (
        <TicketDetail
          key={selectedId}
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={() => refetch()}
        />
      )}
    </section>
  );
}