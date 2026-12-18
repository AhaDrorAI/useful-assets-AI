#!/usr/bin/env node
// headersHelper for the kit's two Google MCP servers.
// Claude Code runs this on every connect and again after a 401/403, and sends
// the JSON object it prints as HTTP headers. Usage:
//   node google-headers.mjs <colab|notebook> [plugin-data-dir]
// Prints: {"Authorization":"Bearer …","x-goog-user-project":"…"}
// The token lives only in this process and in Claude Code's memory.

import { googleHeaders, fail } from "./lib/google-auth.mjs";

const [server, dataDir] = process.argv.slice(2);
try {
  const headers = await googleHeaders(server, { dataDir: dataDir || process.env.CLAUDE_PLUGIN_DATA });
  process.stdout.write(JSON.stringify(headers));
} catch (e) {
  fail(e);
}
