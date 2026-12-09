import { McpServer } from "@modelcontextprotocol/server";
import { registerGetTime } from "./tools/get-time";
import { registerGreet } from "./tools/greet";

/**
 * The factory: createMcpHandler calls this once for every request, so each
 * request gets a brand-new McpServer with its own tool registrations.
 * Never keep a server (or anything about a request) at module level.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "learn-mcp-step-02",
    version: "0.1.0",
  });

  registerGreet(server);
  registerGetTime(server);

  return server;
}
