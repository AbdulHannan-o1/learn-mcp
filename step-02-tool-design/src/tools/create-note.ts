import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { CATEGORIES, createNote, noteSchema } from "../notes/store";

const inputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .describe(
      'A short title for the note, up to 120 characters, for example "Call back Al-Noor Traders about the late order".',
    ),
  category: z
    .enum(CATEGORIES)
    .default("general")
    .describe("What the note is about: a customer, an order, a product, a supplier, or general. Defaults to general."),
  body: z.string().trim().min(1).max(4000).describe("The full text of the note, up to 4,000 characters."),
});

export function registerCreateNote(server: McpServer, kv: KVNamespace): void {
  server.registerTool(
    "create_note",
    {
      title: "Save a new note",
      description:
        "Save a new note with a title, a category and its text. Use this when the user asks to write down, save, remember or jot down something. Each call creates a separate note, even with the same title, and notes cannot be edited afterwards. Returns the new note, including its ID.",
      inputSchema,
      outputSchema: noteSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false, // adds a note, never changes or removes one
        idempotentHint: false, // calling twice saves two notes
        openWorldHint: false,
      },
    },
    async (input) => {
      const note = await createNote(kv, input);
      return {
        content: [{ type: "text", text: `Saved note ${note.id}: "${note.title}" (${note.category}).` }],
        structuredContent: note,
      };
    },
  );
}
