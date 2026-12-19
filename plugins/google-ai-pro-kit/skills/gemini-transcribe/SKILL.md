---
name: gemini-transcribe
description: Transcribe audio or video to text, subtitles (SRT) or JSON with speaker labels and timestamps, through the official gemini-api CLI. Use for meeting recordings, lectures, interviews, podcasts or making captions.
---

# Gemini transcribe

Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`. For the estimate, get the media length first (for example `ffprobe -v error -show_entries format=duration -of csv=p=0 FILE`).

```
gemini-api transcribe -i FILE --format md --out gemini-output/NAME.md
```

| Need | Option |
|---|---|
| Readable transcript with speakers and times | `--format md` (default) |
| Plain text | `--format text` |
| Subtitles | `--format srt` |
| Data | `--format json` |
| No speaker labels / no timestamps | `--no-speakers`, `--no-timestamps` |
| Several files | repeat `-i`; `--out` names a folder |

- Default model `gemini-transcribe-1` handles audio up to 8 hours, with up to 8 speakers. Video input uses `gemini-4-neon`.
- Files over ~14 MB: `gemini-api files upload FILE`, then `-i files/ID`; delete the upload afterwards.
- Hebrew and mixed Hebrew–English recordings work. Spot-check names and technical terms and offer to fix them.

Done when the transcript file exists and you have read its first lines to confirm it is the right language and speaker split.
