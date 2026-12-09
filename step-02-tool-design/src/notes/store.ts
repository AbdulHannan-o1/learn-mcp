import { z } from "zod";

// Every note lives in Workers KV, never in the Worker's memory: Cloudflare runs
// many copies of this Worker, and only KV is shared by all of them.

export const CATEGORIES = ["customer", "order", "product", "supplier", "general"] as const;

// IDs are "note_" plus 32 hex characters, so the schema can reject a made-up
// or mistyped ID before it ever reaches KV.
export const noteIdSchema = z
  .string()
  .regex(/^note_[0-9a-f]{32}$/, 'A note ID looks like "note_" followed by 32 hex characters.')
  .describe('The note\'s ID, for example "note_3f2a…". Get it from list_notes or create_note.');

export const noteSchema = z.object({
  id: noteIdSchema,
  title: z.string().describe("The note's short title."),
  category: z.enum(CATEGORIES).describe("What the note is about."),
  body: z.string().describe("The full text of the note."),
  createdAt: z.string().describe("When the note was created, in ISO 8601 format (UTC)."),
});
export type Note = z.infer<typeof noteSchema>;

// The summary is stored as KV metadata (limit 1,024 bytes), so list_notes can
// show titles without reading every note's body.
export const noteSummarySchema = noteSchema.omit({ body: true });
export type NoteSummary = z.infer<typeof noteSummarySchema>;

const PREFIX = "note:";
const keyFor = (id: string) => `${PREFIX}${id}`;

export async function createNote(
  kv: KVNamespace,
  input: { title: string; category: Note["category"]; body: string },
): Promise<Note> {
  const note: Note = {
    id: `note_${crypto.randomUUID().replaceAll("-", "")}`,
    title: input.title,
    category: input.category,
    body: input.body,
    createdAt: new Date().toISOString(),
  };
  const summary: NoteSummary = {
    id: note.id,
    title: note.title,
    category: note.category,
    createdAt: note.createdAt,
  };
  await kv.put(keyFor(note.id), JSON.stringify(note), { metadata: summary });
  return note;
}

export async function getNote(kv: KVNamespace, id: string): Promise<Note | null> {
  return kv.get<Note>(keyFor(id), "json");
}

export async function listNotes(
  kv: KVNamespace,
  options: { limit: number; cursor?: string },
): Promise<{ notes: NoteSummary[]; nextCursor?: string }> {
  const page = await kv.list<NoteSummary>({
    prefix: PREFIX,
    limit: options.limit,
    cursor: options.cursor,
  });
  const notes = page.keys.flatMap((key) => (key.metadata ? [key.metadata] : []));
  return page.list_complete ? { notes } : { notes, nextCursor: page.cursor };
}

export async function deleteNote(kv: KVNamespace, id: string): Promise<void> {
  await kv.delete(keyFor(id));
}
