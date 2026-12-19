#!/usr/bin/env node
// PostToolUse + PostToolUseFailure hook for the kit's Colab MCP tools. Two jobs:
// 1. Ledger: after create_runtime ran (approved and sent), mark ran: true; on
//    success also mark it "created". A failed create stays "pending" because
//    Colab may still finish it. A successful delete_runtime drops the entry;
//    a failed one stays so SessionEnd retries. (A denied call fires neither
//    event, so its entry never gets ran: true.)
// 2. Redaction: hide connectionInfo.token (a live runtime credential) in every
//    Colab result before Claude sees it.

import { readStdinJson, parseMcpTool, PLUGIN } from "./lib/hook-io.mjs";
import { upsertRuntime, removeRuntimes, findRuntimeName, isErrorResponse } from "./lib/ledger.mjs";
import { redactToolResponse } from "./lib/redact.mjs";

let replacement = null;
try {
  const input = await readStdinJson();
  const dataDir = process.env.CLAUDE_PLUGIN_DATA;
  const t = parseMcpTool(input.tool_name);
  if (t && t.plugin === PLUGIN && t.server === "colab") {
    const failed = input.hook_event_name === "PostToolUseFailure" || isErrorResponse(input.tool_response);
    const ok = !failed;
    if (dataDir && t.tool === "create_runtime") {
      const id = input.tool_input && input.tool_input.runtimeId;
      const name = id ? `runtimes/${id}` : ok ? findRuntimeName(input.tool_response) : null;
      const errText = String(input.error || (typeof input.tool_response === "string" ? input.tool_response : ""));
      // Colab's own definitive "nothing was created" errors (see create_runtime's
      // tool description). A timeout (DEADLINE_EXCEEDED) is not one of them.
      const notCreated = failed && /FAILED_PRECONDITION|RESOURCE_EXHAUSTED|INVALID_ARGUMENT|PERMISSION_DENIED|UNAUTHENTICATED/.test(errText);
      if (name && notCreated) {
        removeRuntimes(dataDir, [name]);
      } else if (name) {
        const spec = input.tool_input && input.tool_input.runtime ? input.tool_input.runtime.runtimeSpec : undefined;
        upsertRuntime(dataDir, {
          name,
          status: ok ? "created" : "pending",
          ran: true,
          sessionId: input.session_id || null,
          createdAt: new Date().toISOString(),
          spec: spec ?? null,
        });
      }
    } else if (dataDir && t.tool === "delete_runtime" && ok) {
      const name = findRuntimeName(input.tool_input);
      if (name) removeRuntimes(dataDir, [name]);
    }
    if (ok) replacement = redactToolResponse(input.tool_response);
  }
} catch (e) {
  process.stderr.write(`google-ai-pro-kit colab hook: ${e.message}\n`);
}
if (replacement) {
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", updatedToolOutput: replacement } }),
  );
}
process.exit(0);
