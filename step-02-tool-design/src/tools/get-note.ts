import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { getNote, noteIdSchema, noteSchema } from "../notes/store";

const inputSchema = z.object({ id: noteIdSchema });

export function registerGetNote(server: McpServer, kv: KVNamespace): void {
  server.registerTool(
    "get_note",
    {
      title: "Read a note",
      description:
        "Read one note in full, including its text, by its ID. Use this when the user wants to open, read or quote a specific note. If you only know the note's title or topic, call list_notes first to find its ID.",
      inputSchema,
      outputSchema: noteSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      const note = await getNote(kv, id);
      if (!note) {
        // A clear, recoverable error: it tells the model what to do next.
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `No note has the ID ${id}. Call list_notes to see the notes that exist and their IDs.`,
            },
          ],
        };
      }
      return {
        content: [{ type: "text", text: `${note.title} (${note.category}, ${note.createdAt})\n\n${note.body}` }],
        structuredContent: note,
      };
    },
  );
}
