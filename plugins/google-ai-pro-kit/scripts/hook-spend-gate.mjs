#!/usr/bin/env node
// PreToolUse hook: forces a confirmation before anything that spends money or
// Colab compute units, and blocks commands that would expose a Gemini key.
// Fails closed: if this script cannot read its input, it still asks.

import { readStdinJson, emitPreToolUse } from "./lib/hook-io.mjs";
import { decide } from "./lib/spend-gate.mjs";

try {
  const input = await readStdinJson();
  const { decision, reason } = decide(input);
  if (decision) emitPreToolUse(decision, reason);
} catch (e) {
  emitPreToolUse("ask", `google-ai-pro-kit could not check this call for cost (${e.message}). Confirm only if you expect it.`);
}
