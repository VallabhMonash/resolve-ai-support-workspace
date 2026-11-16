import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";

function readCsrfCookie(): string | undefined {
  return document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("resolve_csrf="))
    ?.slice("resolve_csrf=".length);
}

export const apolloClient = new ApolloClient({
  link: new HttpLink({
    uri: "/api/graphql",
    credentials: "same-origin",

    fetch: (input, options) => {
      const headers = new Headers(options?.headers);
      headers.set("x-resolve-request", "1");

      const csrf = readCsrfCookie();

      if (csrf) {
        headers.set("x-csrf-token", csrf);
      }

      return fetch(input, {
        ...options,
        headers,
      });
    },
  }),

  cache: new InMemoryCache(),
});