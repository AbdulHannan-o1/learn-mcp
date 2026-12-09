**Live MCP URL:** https://learn-mcp-step-01.agenter.workers.dev/mcp

# Step 01 notes: Hello World MCP server

A minimal remote MCP server on Cloudflare Workers, with two read-only tools:

- `greet`: takes a required `name` and returns a friendly greeting.
- `get_time`: takes an optional IANA `timezone` (UTC if left out) and returns the current time.

## How it works

- `src/index.ts` creates the handler once with `createMcpHandler` from `agents/mcp/server`, and serves it at `/mcp`. Any other path returns 404.
- `src/server.ts` is the factory. The handler calls it on every request, so each request gets a brand-new `McpServer` (from `@modelcontextprotocol/server`, SDK v2). Nothing about a request is kept in memory between calls.
- `src/tools/` has one file per tool, each with a Zod input and output schema, annotations, and structured content plus a text summary.

## Run it locally

```bash
cd step-01-hello-world
npm install
npm run dev        # serves http://localhost:8787/mcp
```

Then inspect it with the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector
```

Choose **Streamable HTTP**, enter `http://localhost:8787/mcp`, click **Connect**, then **Tools → List Tools** and run each tool.

## Test it

```bash
npm run typecheck  # wrangler types, then tsc (type-check only, no output)
npm test           # Vitest in the Workers runtime
```

The test sends 20 concurrent `greet` calls with different names and checks that each reply has its own name, and that paths other than `/mcp` return 404.

## Deploy it

```bash
npx wrangler login   # once per computer
npm run deploy       # uploads the Worker learn-mcp-step-01
```

The URL is `https://learn-mcp-step-01.<subdomain>.workers.dev/mcp`. The subdomain (`agenter`) is set once per Cloudflare account.

## Connect it

- **Claude:** add the live URL as a custom connector under **Customize → Connectors**, then turn it on in a chat.
- **ChatGPT:** add the live URL as a custom MCP server in **Plugins** (formerly developer mode).

Test prompt: *"Use the greet tool to say hello to Hannan."*

Screenshots: `claude.png` and `chatgpt.png` in this folder.

## Reflection

- **What I learned:**  "how to deploy and connect a custom mcp"
- **What was hard, and how I got past it:** "nothing was hard "
- **What I will learn next on my own:** "about cloudfare worker inb detail"
