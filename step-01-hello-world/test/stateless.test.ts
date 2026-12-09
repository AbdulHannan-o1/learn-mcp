import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Sends one tools/call to greet, the way a 2026-07-28 client does: no
// session and no initialize handshake, so the request carries its own
// protocol version and client info in _meta, plus the Mcp-Method and
// Mcp-Name headers the spec requires.
async function callGreet(name: string, id: number) {
  const response = await exports.default.fetch("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/call",
      "mcp-name": "greet",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name: "greet",
        arguments: { name },
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "0" },
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
    }),
  });
  expect(response.status).toBe(200);
  // responseMode "auto" answers a single call with plain JSON.
  return (await response.json()) as {
    id: number;
    result: { structuredContent: { greeting: string } };
  };
}

describe("the /mcp endpoint keeps no state between requests", () => {
  it("answers 20 concurrent greet calls, each with its own name", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Person-${i + 1}`);

    // Fire all 20 at once. greet never waits on anything, so today each call
    // finishes before the next begins; once a tool awaits a database (step 5),
    // these calls really overlap and this test catches a shared McpServer.
    const replies = await Promise.all(names.map((name, i) => callGreet(name, i + 1)));

    replies.forEach((reply, i) => {
      expect(reply.id).toBe(i + 1); // the reply belongs to its own request
      const greeting = reply.result.structuredContent.greeting;
      expect(greeting).toContain(names[i]);
      // ...and to no other request: no name leaked in from a neighbour. The "!"
      // stops "Person-1" from matching inside "Person-10".
      for (const other of names) {
        if (other !== names[i]) expect(greeting).not.toContain(`${other}!`);
      }
    });
  });

  it("returns 404 for any path other than /mcp", async () => {
    const response = await exports.default.fetch("http://example.com/");
    expect(response.status).toBe(404);
  });
});
