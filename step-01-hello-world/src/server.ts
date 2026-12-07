import { McpServer } from "@modelcontextprotocol/server";

/**
 * The factory: createMcpHandler calls this once for every request, so each
 * request gets a brand-new McpServer with its own tool registrations.
 * Never keep a server (or anything about a request) at module level.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "0.1.0",
  });

  // Tools are registered here (greet and get_time come in the next prompt).

  return server;
}
