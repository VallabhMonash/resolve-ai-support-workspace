import { gql, type TypedDocumentNode } from "@apollo/client";

type TicketSummary = {
  id: string;
  number: number;
  title: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  priority: "LOW" | "NORMAL" | "HIGH";
};

export const LIST_TICKETS: TypedDocumentNode<
  {
    tickets: {
      edges: { node: TicketSummary }[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  },
  {
    first: number;
    after: string | null;
    filter: { search?: string; status?: TicketStatus };
  }
> = gql`
  query ListTickets($first: Int!, $after: String, $filter: TicketFilter) {
    tickets(first: $first, after: $after, filter: $filter) {
      edges {
        node {
          id
          number
          title
          status
          priority
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const CREATE_TICKET: TypedDocumentNode<
  { createTicket: { id: string; number: number } },
  { input: { title: string; description: string } }
> = gql`
  mutation CreateTicket($input: CreateTicketInput!) {
    createTicket(input: $input) {
      id
      number
    }
  }
`;

export type TicketStatus = TicketSummary["status"];

export type TicketCategory = "IMPORT_EXPORT" | "ACCESS" | "SYNC" | "OTHER";
export type TicketPriority = TicketSummary["priority"];

type Assignee = { id: string; displayName: string };

export const LIST_ASSIGNEES: TypedDocumentNode<{ assignees: Assignee[] }> = gql`
  query ListAssignees {
    assignees {
      id
      displayName
    }
  }
`;

type TicketComment = {
  id: string;
  kind: "INTERNAL_NOTE" | "REPLY";
  body: string;
  author: { displayName: string };
};

export const GET_TICKET: TypedDocumentNode<
  {
    ticket: (TicketSummary & {
      description: string;
      version: number;
      category: TicketCategory;
      assignee: Assignee | null;
      comments: { edges: { node: TicketComment }[] };
    }) | null;
  },
  { id: string }
> = gql`
  query GetTicket($id: ID!) {
    ticket(id: $id) {
      id
      number
      title
      description
      status
      priority
      version
      category
      assignee {
        id
        displayName
      }
      comments(first: 20) {
        edges {
          node {
            id
            kind
            body
            author {
              displayName
            }
          }
        }
      }
    }
  }
`;

export const UPDATE_TICKET: TypedDocumentNode<
  { updateTicket: { id: string; version: number } },
  {
    input: {
      id: string;
      expectedVersion: number;
      status: TicketStatus;
      category: TicketCategory;
      priority: TicketPriority;
      assigneeId?: string | null;
    };
  }
> = gql`
  mutation UpdateTicket($input: UpdateTicketInput!) {
    updateTicket(input: $input) {
      id
      version
    }
  }
`;

type SaveCommentVariables = {
  input: { ticketId: string; expectedVersion: number; body: string };
};

export const ADD_NOTE: TypedDocumentNode<
  { addNote: { comment: { id: string } } },
  SaveCommentVariables
> = gql`
  mutation AddNote($input: AddNoteInput!) {
    addNote(input: $input) {
      comment { id }
    }
  }
`;

export const SAVE_REPLY: TypedDocumentNode<
  { saveReply: { comment: { id: string } } },
  SaveCommentVariables
> = gql`
  mutation SaveReply($input: SaveReplyInput!) {
    saveReply(input: $input) {
      comment { id }
    }
  }
`;