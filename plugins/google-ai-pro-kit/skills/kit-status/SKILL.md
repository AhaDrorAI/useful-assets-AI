---
name: kit-status
description: Health and usage check for google-ai-pro-kit — sign-in, APIs, MCP connections, running Colab runtimes, Gemini key, where to see credit and compute-unit balances. Use when the user asks if the kit works, what is running, or what they have left.
---

# Kit status

Read-only. This skill creates, deletes and spends nothing.

1. Run the doctor:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/kit-doctor.mjs" --data "${CLAUDE_PLUGIN_DATA}"
   ```
2. Check that the MCP tools are connected: the `colab` and `notebook` servers of this plugin should be listed in your tools. If they are missing while the doctor is all OK, ask the user to run `/mcp` and reconnect them.
3. Report as a compact table: component, state, fix (only for problems). Put anything **running and using compute units** first. If any Colab runtime is running, name it and offer `/google-ai-pro-kit:colab-cleanup`.
4. Balances: the kit cannot read them through an API. Give the links from `${CLAUDE_PLUGIN_ROOT}/docs/costs.md` ("Where the real numbers are"):
   - Colab compute units: the resources panel at colab.research.google.com.
   - Gemini credit and expiry: AI Studio → Billing.
   - Gemini spend and cap: AI Studio → Spend.

If any line FAILs, offer `/google-ai-pro-kit:kit-setup`, naming the step that fixes it.
