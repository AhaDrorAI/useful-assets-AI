---
name: gemini-deep-research
description: Run Google's Gemini Deep Research agent through the official gemini-api CLI to produce a long, sourced research report, billed to the AI Pro Gemini credit. Use only when the user asks for Gemini Deep Research by name or wants that agent's report.
---

# Gemini Deep Research

Can cost several dollars per report (no published price). Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`, and say plainly in the confirmation that the cost is unknown and may be a large share of the $10 monthly credit.

1. **Sharpen the question** with the user first: scope, audience, time range, what to compare, desired length and language. A precise brief is the cheapest way to a useful report. Write it to `gemini-output/NAME-brief.md`.
2. **Dry run**, confirm, then start it in the background:
   ```
   gemini-api agent run "Research the brief in the attached file and write the report it asks for." -i gemini-output/NAME-brief.md --agent deep-research-preview-04-2026 --background -o json
   ```
   The brief goes in as an attached file. This works the same in PowerShell and bash, with no quoting trouble. Keep the interaction id from the output.
   Other agents (for example `deep-research-max-preview-04-2026`, which is deeper and costs more): `gemini-api agent list`.
3. **Poll** every few minutes. Polling is free:
   ```
   gemini-api agent status ID -o json
   ```
   Runs take minutes to tens of minutes. Tell the user it is running and that they can come back.
4. **Save** the final report to `gemini-output/NAME.md` with its source list. Give the user a short summary and the path.

Done when the report file exists and its sources are listed in it.
