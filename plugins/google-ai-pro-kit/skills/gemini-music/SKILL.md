---
name: gemini-music
description: Generate music tracks with Google's Lyria model through the official gemini-api CLI, billed to the AI Pro Gemini credit. Use when the user wants a song, jingle, background track or instrumental made with Gemini/Lyria.
---

# Gemini music (Lyria)

Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`.

```
gemini-api music "PROMPT" --out gemini-output/NAME.wav --no-interactive
```

- Default model: `lyria-4` (full-length songs). Use `-m lyria-3-clip-preview` for short clips; it is cheaper.
- A good prompt names genre, mood, tempo (BPM), instruments, structure (intro, verse, chorus) and length. Lyrics, if wanted, are the user's own text, given in the prompt or with `-f lyrics.txt`.
- Each track is a separate paid call. Confirm batches once.

Done when the audio file exists at the reported path.
