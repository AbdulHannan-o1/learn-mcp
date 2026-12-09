import { env } from "cloudflare:workers";
import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server";

// Created once, when the Worker starts. The handler itself holds no request
// data: it calls createServer() afresh for every request to /mcp. The env
// import gives the Worker's bindings (here the NOTES namespace), which are the
// same for every request, so reading them at module level is safe.
const handler = createMcpHandler(() => createServer(env.NOTES), { route: "/mcp" });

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
