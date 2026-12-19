---
name: gemini-video
description: Generate or edit short videos with Gemini Omni through the official gemini-api CLI, billed to the AI Pro Gemini credit. Use when the user wants a video clip made, extended or changed with Gemini.
---

# Gemini video

The most expensive command in the kit. Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`, and give the estimate per clip in dollars (seconds × rate at the chosen resolution).

## Settle before the dry run

- Length: the prompt states the duration ("an 8-second shot of …"). There is no duration flag.
- Shape: `--aspect-ratio 16:9` (landscape) or `9:16` (vertical/social).
- Quality: `--resolution 720p` is the default and the right draft setting; 1080p and 4k cost more.
- Start from an image or clip: `-i first-frame.png` or `-i clip.mp4`.

## Run

```
gemini-api video "PROMPT" --aspect-ratio 16:9 --resolution 720p --async --no-interactive -o json --out gemini-output/NAME.mp4
```

`--async` returns an interaction id at once. Collect the result with `gemini-api video --resume ID --out gemini-output/NAME.mp4`. Resuming only polls, so it costs nothing new. Without `--async` the CLI polls until done, which can take minutes.

Edits and extensions of the clip you just made: `--previous-interaction-id ID` with the change prompt. Each edit is a new paid generation; confirm each one.

Done when the .mp4 exists at the reported path.
