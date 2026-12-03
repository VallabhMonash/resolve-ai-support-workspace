import { gql, type TypedDocumentNode } from "@apollo/client";

type LoginVariables = {
  input: {
    workspaceSlug: string;
    email: string;
    password: string;
  };
};

type LoginData = {
  login: {
    user: {
      displayName: string;
    };
  };
};

export const LOGIN: TypedDocumentNode<LoginData, LoginVariables> = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      user {
        displayName
      }
    }
  }
`;

export const LOGOUT: TypedDocumentNode<{ logout: boolean }> = gql`
  mutation Logout {
    logout
  }
`;