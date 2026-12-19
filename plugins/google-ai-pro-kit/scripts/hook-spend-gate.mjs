#!/usr/bin/env node
// PreToolUse hook: forces a confirmation before anything that spends money or
// Colab compute units, and blocks commands that would expose a Gemini key.
// For create_runtime it also records the runtime as "pending" in the ledger
// before it exists, so cleanup can find it even if the create times out.
// Fails closed: if this script cannot read its input, it still asks.

import { readStdinJson, emitPreToolUse } from "./lib/hook-io.mjs";
import { decide } from "./lib/spend-gate.mjs";
import { upsertRuntime, readLedger } from "./lib/ledger.mjs";

try {
  const input = await readStdinJson();
  let { decision, reason, pending } = decide(input);
  const dataDir = process.env.CLAUDE_PLUGIN_DATA;
  if (pending && dataDir) {
    // Repeating the identical create (Google's advice after DEADLINE_EXCEEDED)
    // returns the same runtime and costs nothing extra: no second prompt.
    // Only when the first call really ran: a pending entry alone may come from
    // a prompt the user declined, and that must be asked again.
    const prior = readLedger(dataDir).runtimes.find((r) => r.name === pending && r.ran === true && r.sessionId === (input.session_id || null));
    if (prior) {
      decision = null;
      pending = null;
    }
  }
  if (pending && dataDir) {
    const ti = input.tool_input || {};
    upsertRuntime(dataDir, {
      name: pending,
      status: "pending",
      sessionId: input.session_id || null,
      createdAt: new Date().toISOString(),
      spec: ti.runtime && ti.runtime.runtimeSpec ? ti.runtime.runtimeSpec : null,
    });
  }
  if (decision) emitPreToolUse(decision, reason);
} catch (e) {
  emitPreToolUse("ask", `google-ai-pro-kit could not check this call for cost (${e.message}). Confirm only if you expect it.`);
}
