---
name: gemini-analyze
description: Ask Gemini questions about images, PDFs, audio, video, CSV or YouTube links through the official gemini-api CLI — summaries, comparisons, extraction, yes/no checks. Use when the user wants Gemini to read or watch media, especially long video or audio that Claude cannot open directly.
---

# Gemini analyze

Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`. Analysis calls are cheap, but they send the file to Google. Mention that in the confirmation for anything private.

Use this when Gemini adds something: long video, long audio, YouTube, or very large documents. For a short PDF or image that you can read yourself, read it yourself and spend nothing.

## Commands

| Job | Command |
|---|---|
| Question about files | `gemini-api analyze -i report.pdf "Summarize the key findings as bullet points"` |
| Compare | `gemini-api analyze -i a.png -i b.png "What changed between these?"` |
| YouTube | `gemini-api analyze -i https://youtu.be/ID "List the main claims with timestamps"` |
| Steer the style | add `--system "Answer in Hebrew, concise"` |
| Yes/no, pick-one or score with probabilities | `gemini-api decide -i photo.jpg "Is a package visible?"` |

Files over ~14 MB: `gemini-api files upload FILE` first, then `-i files/ID`. Run `gemini-api files delete ID` when done (see the rules file).

Run the dry run without any `>` redirection: a shell writes `>` targets before the command starts, so a preview would wipe an existing file. For a long answer, take the paid call's output as it comes back to you and, only after the call succeeds, save it with your file-writing tool to `gemini-output/NAME.md` (create the folder if needed). Give the user the key points.

Done when the user has the answer and any uploaded `files/ID` is deleted.
