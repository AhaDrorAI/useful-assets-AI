#!/usr/bin/env node
// SessionStart hook: warns when kit-created Colab runtimes from an earlier
// session are still in the ledger (for example after a crash, when no
// SessionEnd hook ran). It only reads a local file; no network, no deletes.

import { readStdinJson } from "./lib/hook-io.mjs";
import { readLedger } from "./lib/ledger.mjs";

try {
  const input = await readStdinJson();
  const dataDir = process.env.CLAUDE_PLUGIN_DATA;
  if (!dataDir) process.exit(0);
  const stale = readLedger(dataDir).runtimes.filter((r) => r.sessionId !== input.session_id);
  if (stale.length) {
    const list = stale.map((r) => `${r.name} (created ${r.createdAt})`).join(", ");
    const msg = `google-ai-pro-kit: ${stale.length} Colab runtime(s) created by the kit in an earlier session may still be running and using compute units: ${list}. Run /google-ai-pro-kit:colab-cleanup to check and delete them.`;
    process.stdout.write(
      JSON.stringify({
        systemMessage: msg,
        hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: msg + " Tell the user about this before other Colab work." },
      }),
    );
  }
} catch {}
process.exit(0);
