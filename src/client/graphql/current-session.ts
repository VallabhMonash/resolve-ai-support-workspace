import { gql, type TypedDocumentNode } from "@apollo/client";

type CurrentSessionData = {
  me: {
    user: {
      displayName: string;
      role: "MANAGER" | "AGENT";
    };
  } | null;
};

export const CURRENT_SESSION: TypedDocumentNode<CurrentSessionData> = gql`
  query CurrentSession {
    me {
      user {
        displayName
        role
      }
    }
  }
`;