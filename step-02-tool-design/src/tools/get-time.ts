import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const inputSchema = z.object({
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe(
      "An IANA time zone name such as \"Asia/Karachi\", \"Europe/London\" or \"America/New_York\". Leave it out to get the time in UTC.",
    ),
});

const outputSchema = z.object({
  timezone: z.string().describe("The IANA time zone the time is given in."),
  iso: z.string().describe("The current instant in ISO 8601 format, in UTC."),
  local: z.string().describe("The current date and time in that time zone, readable by a person."),
});

// Intl throws a RangeError for a zone it doesn't know, which makes it the
// simplest reliable check for a valid IANA name in the Workers runtime.
function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function registerGetTime(server: McpServer): void {
  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Get the current date and time, in UTC or in a given IANA time zone. Use this whenever the user asks what time or date it is, here or somewhere else. Convert city or country names to an IANA zone (for example Lahore to \"Asia/Karachi\").",
      inputSchema,
      outputSchema,
      annotations: {
        readOnlyHint: true,
        idempotentHint: false, // the answer changes every second
        openWorldHint: false,
      },
    },
    async ({ timezone = "UTC" }) => {
      if (!isValidTimeZone(timezone)) {
        // A clear, recoverable error: the model can fix the input and retry.
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `"${timezone}" is not a valid IANA time zone. Use a name like "Asia/Karachi" or "Europe/London", or leave timezone out for UTC.`,
            },
          ],
        };
      }

      const now = new Date();
      const local = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        dateStyle: "full",
        timeStyle: "long",
      }).format(now);

      const result = { timezone, iso: now.toISOString(), local };
      return {
        content: [{ type: "text", text: `The time in ${timezone} is ${local}.` }],
        structuredContent: result,
      };
    },
  );
}
