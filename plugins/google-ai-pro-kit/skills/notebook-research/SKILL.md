---
name: notebook-research
description: Build a Gemini Notebook (formerly NotebookLM) for a topic — create it and fill it with web pages, YouTube videos, local files and notes, ready for questions and Audio Overviews in the browser. Use when the user wants a research notebook, to load sources into Gemini Notebook or NotebookLM.
---

# Build a research notebook

Scope: the API builds and fills notebooks. For questions about a notebook in chat, use `/google-ai-pro-kit:notebook-ask`: it reads the sources' text and answers with citations. Audio Overviews and Gemini's own answers are only in the web app (notebook.google.com) for now. The API is free during the preview.

Tools: this plugin's `notebook` MCP server (`create_notebook`, `get_notebook`, `list_notebooks`, `update_notebook`, `create_source`, `upload_source`, `get_source`, `list_sources`, `read_source_content`). If they are missing, run `/google-ai-pro-kit:kit-status`.

## 1. Gather sources

Collect what the user already has: links, YouTube videos, local files, pasted notes. If they want you to find sources, search the web and pick authoritative, accessible pages: public `https://`, no login or paywall. YouTube videos must be public or unlisted and have captions.

Check local files against the accepted types: PDF, DOCX, PPTX, ODT, EPUB, RTF, HWP, CSV, TXT, MD, audio, images, and video as 3GP only. **MP4 is not accepted.** Offer to transcribe an MP4 with gemini-transcribe and add the transcript as text.

Show the source list (title, type, why it is in). Sources can't be deleted through the API, so wait for the user's OK. Done when the user has approved a list. AI Pro allows 300 sources per notebook.

## 2. Create or reuse the notebook

Use `list_notebooks`, following `nextPageToken` until it is empty, to avoid a duplicate (results come 50 per page). Otherwise call `create_notebook` with `{ "notebook": { "displayName": "TITLE" } }`. Keep the returned name (`notebooks/…`).

## 3. Add sources

- Web page or YouTube: `create_source` with `parent` = `notebooks/ID` and `source` = `{ "displayName": "TITLE", "webContent": { "url": "https://…" } }`.
- Notes or pasted text (up to 1 MB): `source` = `{ "displayName": "TITLE", "mimeType": "text/markdown", "textContent": { "content": "…" } }`.
- Local files: use the kit script. It uploads up to 200 MiB without putting the file in chat:
  ```
  node "${CLAUDE_PLUGIN_ROOT}/scripts/notebook-upload.mjs" --data "${CLAUDE_PLUGIN_DATA}" notebooks/ID "PATH/TO/FILE" "Display name"
  ```
  (`upload_source` also exists, but it takes only 4 MiB and needs the whole file as base64 in the call. Keep it for tiny files only.)

The limit is 20 adds per minute. For bigger batches, pause a minute after every 20.

## 4. Wait for processing

Sources start as `PROCESSING`. Poll `get_source` (or `list_sources`) every 15–30 s until each one is `ACTIVE` or `FAILED`. Done when no source is still processing.

## 5. Hand over

Report: notebook name, number of sources active, and each failed one with the likely reason (paywall, no captions, unsupported type). Failed sources stay listed until the user removes them in the web app.

Tell the user how to open it: if `get_notebook` returns a link, give it; otherwise notebook.google.com, where it is listed by its name. Offer `/google-ai-pro-kit:notebook-ask` for questions in chat. In the web app they can also get Gemini's cited answers and make an Audio Overview.
