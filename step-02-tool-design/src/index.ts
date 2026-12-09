import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server";

// Created once, when the Worker starts. The handler itself holds no request
// data: it calls createServer() afresh for every request to /mcp.
const handler = createMcpHandler(createServer, { route: "/mcp" });

// The default export must be an object with fetch. Exporting the handler
// function directly would make Wrangler treat it as a WorkerEntrypoint class.
export default {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/mcp") {
      return handler(request, env, ctx);
    }
    return new Response("Not found. The MCP endpoint is at /mcp.", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
