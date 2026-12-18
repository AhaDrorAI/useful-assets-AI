#!/usr/bin/env node
// PostToolUse hook for the kit's Colab MCP tools.
// After create_runtime succeeds, the new runtime goes into the ledger with this
// session's id. After delete_runtime, it comes out. The SessionEnd hook deletes
// whatever this session still has in the ledger.

import { readStdinJson, parseMcpTool, PLUGIN } from "./lib/hook-io.mjs";
import { addRuntime, removeRuntimes, findRuntimeName, isErrorResponse } from "./lib/ledger.mjs";

try {
  const input = await readStdinJson();
  const dataDir = process.env.CLAUDE_PLUGIN_DATA;
  const t = parseMcpTool(input.tool_name);
  if (!dataDir || !t || t.plugin !== PLUGIN || t.server !== "colab") process.exit(0);

  if (t.tool === "create_runtime" && !isErrorResponse(input.tool_response)) {
    const name = findRuntimeName(input.tool_response);
    if (name) {
      const spec = input.tool_input && input.tool_input.runtime ? input.tool_input.runtime.runtimeSpec : undefined;
      addRuntime(dataDir, { name, sessionId: input.session_id || null, createdAt: new Date().toISOString(), spec: spec ?? null });
    }
  } else if (t.tool === "delete_runtime" && !isErrorResponse(input.tool_response)) {
    // Only a successful delete leaves the ledger; a failed one stays for SessionEnd.
    const name = findRuntimeName(input.tool_input);
    if (name) removeRuntimes(dataDir, [name]);
  }
} catch (e) {
  process.stderr.write(`google-ai-pro-kit ledger: ${e.message}\n`);
}
process.exit(0);
