---
name: colab-cleanup
description: Find and delete Colab runtimes that are still using compute units — kit-created ones automatically, the user's own only on request. Use after a job, after a crash, when the kit warns about leftover runtimes, or when the user asks what is running on Colab.
---

# Colab cleanup

1. **List** every runtime the account has, with the kit's own marked:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/colab-runtimes.mjs" list --data "${CLAUDE_PLUGIN_DATA}"
   ```
   (The colab MCP tool `list_runtimes` gives the same list if the script fails.)
2. **Kit-created runtimes** (`createdByKit: true`): delete them.
   - Delete without asking only those from **this** session.
   - If `kitSession` differs from this session or is unknown, ask before deleting, whatever its age: "Is another Claude Code window still using it?" Long jobs can run for many hours.
   - Command: `node "${CLAUDE_PLUGIN_ROOT}/scripts/colab-runtimes.mjs" delete --data "${CLAUDE_PLUGIN_DATA}" runtimes/ID ...`
3. **Other runtimes** (opened in the browser, or by another tool): list them with their spec and age, and say they use compute units. Delete one only when the user names it and says yes. Deleting wipes its files, so ask whether anything on it needs saving first.
4. **Confirm**: run `list` again.

Done when `list` shows no kit-created runtime and the user has decided about each of the others.
