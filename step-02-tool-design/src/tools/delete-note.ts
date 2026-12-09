import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { deleteNote, getNote, noteIdSchema } from "../notes/store";

const inputSchema = z.object({ id: noteIdSchema });

const outputSchema = z.object({
  id: z.string().describe("The ID of the deleted note."),
  title: z.string().describe("The title the deleted note had."),
  deleted: z.literal(true),
});

export function registerDeleteNote(server: McpServer, kv: KVNamespace): void {
  server.registerTool(
    "delete_note",
    {
      title: "Delete a note",
      description:
        "Permanently delete one note by its ID. This cannot be undone. Use this only when the user asks to delete, remove or discard a specific note. If you only know the note's title or topic, call list_notes first to find its ID.",
      inputSchema,
      outputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: true, // hosts should ask the user before running it
        idempotentHint: true, // deleting the same note again changes nothing more
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      // Read first, so a wrong ID gets a clear error instead of a silent no-op.
      const note = await getNote(kv, id);
      if (!note) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `No note has the ID ${id}, so nothing was deleted. Call list_notes to see the notes that exist and their IDs.`,
            },
          ],
        };
      }
      await deleteNote(kv, id);
      return {
        content: [{ type: "text", text: `Deleted note ${id}: "${note.title}".` }],
        structuredContent: { id, title: note.title, deleted: true as const },
      };
    },
  );
}
