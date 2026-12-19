---
name: notebook-ask
description: Answer questions from a Gemini Notebook's (NotebookLM) sources — read the sources' text through the official MCP and answer with citations to each source. Use when the user asks a question about one of their notebooks or wants a summary or study guide of its sources.
---

# Ask a notebook

The Notebook API has no "ask the notebook" call yet (Google's roadmap). It does have `read_source_content`, which returns each source's extracted text. So you read the sources and answer yourself, citing them. Free during the preview.

Tools: this plugin's `notebook` MCP server.

1. **Find the notebook.** Use `list_notebooks`, following `nextPageToken` until it is empty (50 per page). Keep shared notebooks in the search unless the user asks for their own only (then filter `notebook.is_owner = true`). Match the user's description. If two could fit, ask.
2. **List the sources**: `list_sources` with `parent` = `notebooks/ID`, again following `nextPageToken` to the end. Only `ACTIVE` sources can be read; mention any that are `PROCESSING` or `FAILED`.
3. **Read what the question needs.** Call `read_source_content` per source (`name` = `notebooks/ID/sources/SID`). The default is up to 100,000 characters per call. If `truncated` is true, call again with `offset` = previous offset + length of the returned content. For a notebook with many large sources, start with the sources whose titles fit the question. Read more only when the answer is not settled, and tell the user which sources you read.
4. **Answer** from the sources only. After each claim, cite the source by its display name in brackets, e.g. [Source: Annual report 2025]. If the sources don't cover something, say so rather than filling the gap from general knowledge. If you add general knowledge, label it clearly.
5. **Longer outputs** (a study guide, a briefing, an FAQ): offer to save them as a file or a doc. Offer to add them back into the notebook as a text source with `create_source` (`textContent`). Ask before adding, because sources can't be deleted through the API.

Done when every claim in the answer has a source citation, or is marked as coming from outside the notebook.

Audio Overviews and Gemini's own cited answers are still only in the web app (notebook.google.com). Mention that when the user wants audio.
