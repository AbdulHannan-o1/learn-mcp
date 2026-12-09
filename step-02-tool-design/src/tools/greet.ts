import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// One schema gives the TypeScript type, the runtime check and the JSON Schema
// the model sees, so the descriptions here are written for the model.
const inputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .describe("The name of the person to greet, for example \"Ayesha\"."),
});

const outputSchema = z.object({
  greeting: z.string().describe("The greeting text."),
});

export function registerGreet(server: McpServer): void {
  server.registerTool(
    "greet",
    {
      title: "Greet someone",
      description:
        "Say a friendly hello to a person by name. Use this when the user asks you to greet, welcome or say hi to someone.",
      inputSchema,
      outputSchema,
      annotations: {
        readOnlyHint: true, // changes nothing anywhere
        idempotentHint: true,
        openWorldHint: false, // touches no outside system
      },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom's MCP server.`;
      return {
        content: [{ type: "text", text: greeting }],
        structuredContent: { greeting },
      };
    },
  );
}
