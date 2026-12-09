import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

type ToolReply = {
  id: number;
  result: {
    isError?: boolean;
    content: { type: string; text: string }[];
    structuredContent?: Record<string, unknown>;
  };
};

// Sends one tools/call the way a 2026-07-28 client does: no session and no
// initialize handshake, so the request carries its own protocol version and
// client info in _meta, plus the Mcp-Method and Mcp-Name headers the spec requires.
async function callTool(name: string, args: Record<string, unknown>, id = 1): Promise<ToolReply> {
  const response = await exports.default.fetch("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/call",
      "mcp-name": name,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name,
        arguments: args,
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
  return (await response.json()) as ToolReply;
}

describe("the notes tools", () => {
  it("saves 20 notes at once, each with its own title and ID", async () => {
    const titles = Array.from({ length: 20 }, (_, i) => `Note-${i + 1}`);

    // These calls await KV, so they really overlap: a shared McpServer or a
    // note kept in memory would mix up replies here.
    const replies = await Promise.all(
      titles.map((title, i) => callTool("create_note", { title, body: `Body of ${title}.` }, i + 1)),
    );

    const ids = new Set<string>();
    replies.forEach((reply, i) => {
      expect(reply.id).toBe(i + 1); // the reply belongs to its own request
      const note = reply.result.structuredContent!;
      expect(note.title).toBe(titles[i]);
      expect(note.body).toBe(`Body of ${titles[i]}.`);
      expect(note.category).toBe("general"); // the default
      ids.add(note.id as string);
    });
    expect(ids.size).toBe(20); // every note got a different ID

    // The notes are in KV, not in a Worker's memory, so a fresh request (and
    // so a fresh McpServer) still lists them all.
    const list = await callTool("list_notes", { limit: 50 });
    const listed = (list.result.structuredContent!.notes as { id: string }[]).map((n) => n.id);
    for (const id of ids) expect(listed).toContain(id);
  });

  it("reads a note back, deletes it, then reports it missing", async () => {
    const created = await callTool("create_note", {
      title: "Call back Al-Noor Traders",
      category: "customer",
      body: "They asked about the late order.",
    });
    const id = created.result.structuredContent!.id as string;
    expect(id).toMatch(/^note_[0-9a-f]{32}$/);

    const read = await callTool("get_note", { id });
    expect(read.result.structuredContent).toMatchObject({ id, category: "customer" });

    const deleted = await callTool("delete_note", { id });
    expect(deleted.result.structuredContent).toEqual({
      id,
      title: "Call back Al-Noor Traders",
      deleted: true,
    });

    // A missing note is a recoverable error that points to list_notes.
    const missing = await callTool("get_note", { id });
    expect(missing.result.isError).toBe(true);
    expect(missing.result.content[0].text).toContain("list_notes");
  });

  it("rejects a category outside the enum", async () => {
    const reply = await callTool("create_note", { title: "x", category: "misc", body: "y" });
    expect(reply.result.isError).toBe(true);
  });

  it("returns 404 for any path other than /mcp", async () => {
    const response = await exports.default.fetch("http://example.com/");
    expect(response.status).toBe(404);
  });
});
