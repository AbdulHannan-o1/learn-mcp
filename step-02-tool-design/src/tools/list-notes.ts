import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { listNotes, noteSummarySchema } from "../notes/store";

const inputSchema = z.object({
  limit: z
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20)
    .describe("How many notes to return, from 1 to 50. Defaults to 20."),
  cursor: z
    .string()
    .min(1)
    .max(1024)
    .optional()
    .describe(
      "Leave this out for the first page. To get the next page, pass the nextCursor from the previous list_notes result.",
    ),
});

const outputSchema = z.object({
  notes: z.array(noteSummarySchema).describe("The notes on this page, without their full text."),
  nextCursor: z
    .string()
    .optional()
    .describe("Present only when there are more notes. Pass it as cursor to get the next page."),
});

export function registerListNotes(server: McpServer, kv: KVNamespace): void {
  server.registerTool(
    "list_notes",
    {
      title: "List notes",
      description:
        "List the saved notes, showing each note's ID, title, category and creation time but not its full text. Use this when the user wants to see, browse or count their notes, or to find a note's ID before reading or deleting it by title. To read a note's full text, use get_note. Notes come in no particular order, and a note saved in the last minute may not appear yet.",
      inputSchema,
      outputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false, // only our own KV namespace
      },
    },
    async ({ limit, cursor }) => {
      const result = await listNotes(kv, { limit, cursor });
      const lines = result.notes.map((n) => `- ${n.id}: ${n.title} (${n.category}, ${n.createdAt})`);
      const more = result.nextCursor ? "\nMore notes exist: call list_notes again with the nextCursor." : "";
      const text =
        result.notes.length === 0
          ? "There are no notes yet."
          : `${result.notes.length} note(s):\n${lines.join("\n")}${more}`;
      return {
        content: [{ type: "text", text }],
        structuredContent: result,
      };
    },
  );
}
