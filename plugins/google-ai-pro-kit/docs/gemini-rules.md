# Rules for every gemini-api call (gemini-image, -video, -voice, -music, -analyze, -transcribe, -deep-research)

The CLI is `gemini-api`, Google's official Gemini API CLI (v0.8.0 when this kit was written). Its own `--help` is the source of truth for flags: run `gemini-api <command> --help` when unsure rather than guessing.

## The key stays in the keychain

- The user stores the key once, in their own terminal: `gemini-api auth login`. It saves the key to the OS keychain (Windows Credential Manager on Windows).
- Every command you run reads the key from there by itself. Commands carry no key, token or `--no-keyring`; the kit's spend gate blocks any that do.
- If the user pastes a key into chat, tell them to revoke it in AI Studio (aistudio.google.com/api-keys) and make a new one through `gemini-api auth login`. Do not repeat the key.

## The paid-call routine

1. **Check the tool**: `gemini-api --version`. Missing → run the kit-setup skill.
2. **Dry run first**: run the exact command with `--dry-run` added. It is free, offline and needs no key. It shows the model and parameters that would be sent.
3. **Confirm**: tell the user, in one short block: what will be made, the model, the output path, and the cost estimate from `costs.md` (same folder as this file) (say "estimate"). Wait for a clear yes. The spend gate will also show a confirmation prompt. That prompt is a second lock, not a replacement for asking.
4. **Run** the same command without `--dry-run`. Add `--no-interactive` so the CLI never waits for keyboard input. Write outputs into `./gemini-output/` unless the user names a place (`--out`).
5. **Report** the output path(s), the model, and the estimate. Offer one natural next step (an edit, a variation, a different format).

Batch requests (several images, many files) get one confirmation for the whole batch, stating count × estimate.

## Inputs

- Local files up to ~14 MB go inline. Larger files: `gemini-api files upload <file>` (free; kept 48 h), then pass the returned `files/<id>` with `-i`. When the job is done, delete it: `gemini-api files delete <id>`.
- Public YouTube URLs can be passed directly with `-i` (analyze, image, video).
- Sending a file means it leaves this computer for Google. For anything personal or confidential, say so in the confirmation.

## Errors

| Exit code / message | Meaning | Do |
|---|---|---|
| 3 | No key, or key rejected | Ask the user to run `gemini-api auth login` in their own terminal; retry after they confirm |
| Free Tier / billing hint | The key's project has no active paid billing, or the prepaid balance is $0 (the AI Pro credit pauses at $0) | Point to AI Studio → Billing; kit-setup step 6 explains the claim |
| 429 / RESOURCE_EXHAUSTED | Rate limit | Wait and retry once; do not loop |
| 2 | Wrong flag | Read `gemini-api <command> --help` and fix |
