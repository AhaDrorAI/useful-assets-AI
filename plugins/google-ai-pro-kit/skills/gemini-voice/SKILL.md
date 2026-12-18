---
name: gemini-voice
description: Turn text into spoken audio with Gemini TTS through the official gemini-api CLI — one voice or a two-speaker dialogue, with delivery style. Use for voice-over, narration, podcast-style dialogue or any text-to-speech request.
---

# Gemini voice (text to speech)

Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`.

## Build the command

| Job | Command |
|---|---|
| One voice | `gemini-api tts -f script.txt --voice Kore --out gemini-output/NAME.wav` |
| With direction | add `--style "calm, warm, slow"`. The text is read word for word, so direction goes in `--style`, not in the text |
| Two speakers | `gemini-api tts -f dialogue.txt --multi-speaker "Dana=Kore,Avi=Puck" --out gemini-output/NAME.wav`, where each line starts `Dana:` or `Avi [excited]:` |
| Language hint | `--language he-IL`, `en-GB`, … |

- Free lookups: `gemini-api voices list` shows the available voices (no cost).
- Long text goes in a file (`-f`), not on the command line.
- Output is 24 kHz mono WAV. Convert with ffmpeg afterwards if the user needs MP3.
- Custom voices (`--voice-prompt`, `gemini-api voices create`) are stored in the project for a year. Treat them as paid and confirm separately.

Done when the .wav exists at the reported path and its length roughly matches the script.
