---
name: gemini-image
description: Generate, edit, upscale or layer images with Gemini (Nano Banana) through the official gemini-api CLI, billed to the AI Pro Gemini credit. Use for any request to create or change an image with Gemini or Nano Banana.
---

# Gemini image

Follow the paid-call routine in `${CLAUDE_PLUGIN_ROOT}/docs/gemini-rules.md`: dry run, confirm with the cost estimate, run, report.

## Build the command

| Job | Command |
|---|---|
| New image | `gemini-api image "PROMPT" --aspect-ratio 16:9 --image-size 2K --out gemini-output/NAME.png` |
| Edit a photo | `gemini-api image "WHAT TO CHANGE" -i photo.jpg --out gemini-output/NAME.png` |
| Edit one area | add `--mask mask.png` (lossless PNG: white = change, black = keep) |
| Transparent sticker / logo | add `--background transparent --output-mime-type image/png` |
| Upscale | `gemini-api image --task upscale -i image.png --out gemini-output/NAME.png` |
| Layered SVG | `gemini-api image "PROMPT" --task svg_layering --out gemini-output/` |
| Grounded in real facts | add `--search web` (or `web,image`) |

Defaults: model `gemini-nano-banana-3`. `--image-size` takes 1K, 2K, 4K, 8K or exact `WxH`. Size drives cost, so default to 1K for drafts and go up only for finals. Other models via `-m` (see `gemini-api image --help`).

Prompt craft: subject, setting, style, light, composition, and any text that must appear (in quotes). Several images means several calls; confirm the batch once (count × estimate).

## Follow-up edits

To edit the image you just made without re-uploading it, run the command with `-o json` and keep the interaction id. Then pass `--previous-interaction-id ID` with the change prompt.

Done when the file exists at the reported path and the user has seen the path (and the image, if the client can show it).
