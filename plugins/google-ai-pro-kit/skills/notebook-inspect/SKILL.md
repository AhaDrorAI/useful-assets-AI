---
name: notebook-inspect
description: List the user's Gemini Notebooks (NotebookLM) and check their sources — which are active, still processing or failed — and rename a notebook. Use when the user asks what is in their notebooks or why a source failed.
---

# Inspect notebooks

Read-only, apart from renaming when asked. Tools: this plugin's `notebook` MCP server.

1. `list_notebooks`. Add `filter: "notebook.is_owner = true"` for only the user's own notebooks. Page with `pageToken` until all are listed. Show name, display name and source count when available.
2. For the notebook the user cares about: `list_sources` with `parent` set to the notebook name, following `nextPageToken` until it is empty (up to 300 sources on AI Pro). Show each source's title, type and state.
3. For each `FAILED` source, give the likely reason: login or paywall page, YouTube without captions, unsupported file type (MP4, for example), or over 500,000 words. The API can't delete sources, so removal happens in the web app. A corrected source can be added with `/google-ai-pro-kit:notebook-research`.
4. Rename only on request: `update_notebook` with `{ "notebook": { "name": "notebooks/ID", "displayName": "NEW" }, "updateMask": "displayName" }`.

To see what a source actually contains, use `read_source_content` (it returns the extracted text). For questions across sources, use `/google-ai-pro-kit:notebook-ask`.

Done when the user has the list they asked for, with every failed source explained.
