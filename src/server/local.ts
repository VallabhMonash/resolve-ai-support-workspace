import { createServer } from "node:http";
import { yoga } from "./graphql/yoga.js";

const host = "127.0.0.1";
const port = 4000;

const server = createServer(yoga);

server.on("error", (error: Error) => {
  console.error("The local API server could not run:", error.message);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`Resolve API: http://${host}:${port}/api/graphql`);
});