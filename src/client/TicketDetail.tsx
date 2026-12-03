import { useState, type FormEvent } from "react";
import { CombinedGraphQLErrors } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";

import {
  GET_TICKET,
  LIST_ASSIGNEES,
  ADD_NOTE,
  SAVE_REPLY,
  UPDATE_TICKET,
  type TicketStatus,
  type TicketCategory,
  type TicketPriority,
} from "./graphql/ticket-operations";

type Props = {
  id: string;
  onClose: () => void;
  onUpdated: () => Promise<unknown>;
};

export default function TicketDetail({ id, onClose, onUpdated }: Props) {
  const { data, loading, error, refetch } = useQuery(GET_TICKET, {
    variables: { id },
    fetchPolicy: "no-cache",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const ticket = data?.ticket;
  const [addNote] = useMutation(ADD_NOTE, { fetchPolicy: "no-cache" });
  const [saveReply] = useMutation(SAVE_REPLY, { fetchPolicy: "no-cache" });
  const [saveTicket] = useMutation(UPDATE_TICKET, {
    fetchPolicy: "no-cache",
  });

  const assigneesQuery = useQuery(LIST_ASSIGNEES, {
    fetchPolicy: "no-cache",
  });

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ticket || saving) return;

    const fields = new FormData(event.currentTarget);
    const status = fields.get("status") as TicketStatus;
    const category = fields.get("category") as TicketCategory;
    const priority = fields.get("priority") as TicketPriority;
    const assigneeValue = fields.get("assigneeId");
    const assigneeId = assigneeValue === null ? undefined : String(assigneeValue) || null;

    if (
      status === ticket.status &&
      category === ticket.category &&
      priority === ticket.priority &&
      (assigneeId === undefined || assigneeId === (ticket.assignee?.id ?? null))
    ) return;

    setSaving(true);
    setMessage("");

    try {
        await saveTicket({
        variables: {
          input: { id, expectedVersion: ticket.version, status, category, priority, assigneeId },
        },
      });

      try {
        await Promise.all([refetch(), onUpdated()]);
      } catch {
        setMessage("Ticket saved. Refresh the page to see the latest ticket.");
      }
    } catch (error) {
      const conflict = CombinedGraphQLErrors.is(error) &&
        error.errors.some((item) => item.extensions?.code === "CONFLICT");

      setMessage(conflict
        ? "This ticket changed in another tab. Refresh the page before editing again."
        : "Unable to confirm the update. Refresh the page to check the status.");
    } finally {
      setSaving(false);
    }
  }

    async function handleSaveComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ticket || saving) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = String(fields.get("body") ?? "").trim();

    if (!body) {
      setMessage("Enter a note or reply before saving.");
      return;
    }

    const save = fields.get("kind") === "REPLY" ? saveReply : addNote;
    setSaving(true);
    setMessage("");

    try {
      await save({
        variables: { input: { ticketId: id, expectedVersion: ticket.version, body } },
      });
      form.reset();

      try {
        await Promise.all([refetch(), onUpdated()]);
      } catch {
        setMessage("Message saved. Refresh the page to see it.");
      }
    } catch (error) {
      const conflict = CombinedGraphQLErrors.is(error) &&
        error.errors.some((item) => item.extensions?.code === "CONFLICT");

      setMessage(conflict
        ? "This ticket changed in another tab. Copy your message before refreshing."
        : "Unable to confirm the save. Check the conversation before trying again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="ticket-detail-heading">
      <h3 id="ticket-detail-heading">Ticket details</h3>
      <button type="button" onClick={onClose}>Close details</button>

      {loading ? (
        <p role="status">Loading ticket…</p>
      ) : error ? (
        <p role="alert">Unable to load ticket details.</p>
      ) : !ticket ? (
        <p>Ticket not found.</p>
      ) : (
        <>
          <h4>#{ticket.number} {ticket.title}</h4>
          <p>{ticket.description}</p>

          <form
            key={ticket.version}
            className="login-form"
            onSubmit={handleSave}
          >
            <label>
              Status
              <select name="status" defaultValue={ticket.status} disabled={saving}>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </label>

                        <label>
              Category
              <select name="category" defaultValue={ticket.category} disabled={saving}>
                <option value="IMPORT_EXPORT">Import / Export</option>
                <option value="ACCESS">Access</option>
                <option value="SYNC">Sync</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label>
              Priority
              <select name="priority" defaultValue={ticket.priority} disabled={saving}>
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
              </select>
            </label>

            {assigneesQuery.data ? (
              <label>
                Assignee
                <select name="assigneeId" defaultValue={ticket.assignee?.id ?? ""} disabled={saving}>
                  <option value="">Unassigned</option>
                  {ticket.assignee && !assigneesQuery.data.assignees.some(
                    (person) => person.id === ticket.assignee?.id,
                  ) && (
                    <option value={ticket.assignee.id} disabled>
                      {ticket.assignee.displayName} (inactive)
                    </option>
                  )}
                  {assigneesQuery.data.assignees.map((person) => (
                    <option key={person.id} value={person.id}>{person.displayName}</option>
                  ))}
                </select>
              </label>
            ) : (
              <p>{assigneesQuery.error ? "Unable to load assignees." : "Loading assignees…"}</p>
            )}

            <button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save ticket"}
            </button>
          </form>

                    <h4>Conversation · latest 20 entries</h4>
          {ticket.comments.edges.length === 0 ? (
            <p>No notes or replies yet.</p>
          ) : (
            <ul>
              {[...ticket.comments.edges].reverse().map(({ node }) => (
                <li key={node.id}>
                  <strong>
                    {node.kind === "INTERNAL_NOTE" ? "Internal note" : "Saved reply"}
                    {" · "}{node.author.displayName}
                  </strong>
                  <p style={{ whiteSpace: "pre-wrap" }}>{node.body}</p>
                </li>
              ))}
            </ul>
          )}

          <form className="login-form" onSubmit={handleSaveComment}>
            <label>
              Entry type
              <select name="kind" defaultValue="INTERNAL_NOTE" disabled={saving}>
                <option value="INTERNAL_NOTE">Internal note</option>
                <option value="REPLY">Saved reply</option>
              </select>
            </label>

            <label>
              Message
              <textarea name="body" rows={4} required maxLength={4000} disabled={saving} />
            </label>

            <button type="submit" disabled={saving}>Save message</button>
          </form>
        </>
      )}

      {message && <p role="alert">{message}</p>}
    </section>
  );
}