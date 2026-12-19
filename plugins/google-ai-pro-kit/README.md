# Google AI Pro Kit

A Claude Code plugin that puts your personal **Google AI Pro** plan to work from Claude Code:

- **Colab GPUs**: start a T4, L4, A100, G4 (96 GB) or H100 runtime, run a job, bring the results back, delete the runtime. Uses Google's official Colab MCP server and your monthly Colab compute units.
- **The monthly Gemini API credit**: images, video, speech, music, transcription, analysis and Deep Research through Google's official `gemini-api` CLI. The $10 AI Pro credit pays first.
- **Gemini Notebook** (formerly NotebookLM): build notebooks from web pages, YouTube, files and notes, and ask questions about their sources. Uses Google's official Notebook MCP server.

The kit **asks before anything that costs money or compute units**, **deletes every Colab runtime it creates**, and **never puts a key or token in chat or in a file**.

## What you need

- A **personal** Google account with Google AI Pro (Workspace accounts don't work with the Notebook API yet).
- Claude Code 2.1.330 or newer, on Windows, macOS or Linux.
- **Node.js 18+** (nodejs.org), **Google Cloud CLI** (`gcloud`), and the **gemini-api CLI**. The setup skill walks you through each one.
- A Google Cloud project. The "Default Gemini Project" that AI Studio creates is fine.

## Install

In Claude Code:

```
/plugin marketplace add AhaDrorAI/useful-assets-AI
/plugin install google-ai-pro-kit@aha-dror-ai
```

Then run the setup and follow it:

```
/google-ai-pro-kit:kit-setup
```

To try a local copy without installing: `claude --plugin-dir path/to/plugins/google-ai-pro-kit`.

## Skills

| Skill | What it does | Costs |
|---|---|---|
| `kit-setup` | Sign-in, project, APIs, credit, CLI, key | free |
| `kit-status` | Checks everything; shows what is running | free |
| `colab-pick-gpu` | Recommends a GPU for a job, with estimated compute units | free |
| `colab-run-job` | Start → upload → run → download → delete | compute units |
| `colab-cleanup` | Finds and deletes leftover runtimes | free |
| `gemini-image` | Create, edit, upscale images (Nano Banana) | Gemini credit |
| `gemini-video` | Short videos (Gemini Omni), the priciest command | Gemini credit |
| `gemini-voice` | Text to speech, one or two speakers | Gemini credit |
| `gemini-music` | Songs and tracks (Lyria) | Gemini credit |
| `gemini-analyze` | Questions about PDFs, images, audio, video, YouTube | Gemini credit |
| `gemini-transcribe` | Transcripts and subtitles with speakers | Gemini credit |
| `gemini-deep-research` | Google's Deep Research agent report | Gemini credit, can be several dollars |
| `notebook-research` | Build a Gemini Notebook from sources | free (preview) |
| `notebook-ask` | Answer questions from a notebook's sources, with citations | free (preview) |
| `notebook-inspect` | List notebooks and source states | free (preview) |

You can call a skill by name (`/google-ai-pro-kit:gemini-image`) or just ask ("make me a 16:9 image of …"), and Claude picks the skill.

## Safety

- **Spend gate**: before a Colab runtime starts or a paid `gemini-api` command runs, Claude Code shows a confirmation prompt with an estimate. Free previews (`--dry-run`), status checks and polling pass without a prompt.
- **Runtime cleanup**:
  - The kit picks each runtime's ID itself and records it *before* asking Colab to create it, so even a create that times out is tracked.
  - The job skill deletes the runtime when the job ends, even after an error. When the Claude Code session ends, a hook deletes any it missed.
  - A crash or power cut skips that hook; the next session then warns you, and `colab-cleanup` deletes them.
  - Runtimes you open yourself in the browser, or that another Claude Code window is using, are never deleted without your yes.
- **Runtime tokens hidden**: Colab's tool results include a live access token for each runtime. The kit hides it before Claude sees it; file transfers fetch it on their own.
- **Keys and tokens**:
  - You sign in to Google with `gcloud` in your own terminal. gcloud keeps the sign-in in its own file.
  - The kit makes short-lived access tokens from it in memory when it connects, and never writes them anywhere.
  - Your Gemini key lives in the Windows Credential Manager (or macOS Keychain), put there by `gemini-api auth login`, which you run yourself.
  - The spend gate blocks any command that would put a key on a command line.
- **Node.js is part of the safety net**: the hooks run on Node. If Node is missing, the kit blocks Colab runtime creation outright rather than letting it through unchecked. Paid `gemini-api` calls then rely on the skills asking you in chat.

Estimates and allowances: [docs/costs.md](docs/costs.md). Your real balances: Colab's resources panel, AI Studio → Billing, and AI Studio → Spend.

## Limits worth knowing

- **GPU capacity isn't guaranteed.** At busy times Colab answers "no capacity"; the kit offers a cheaper fallback rather than retrying in a loop.
- **The $10 Gemini credit only applies while your prepaid balance is above $0.** Some new accounts are asked to prepay $30 instead of $5.
- **Gemini Notebook API is in preview.** You can't delete notebooks or sources through it, Audio Overviews still need the web app, and MP4 uploads aren't accepted.
- **These Google APIs are new and change fast.** `research/RESEARCH.md` has the sources and dates behind every choice, and `research/mcp-tools-2026-12-18.json` holds Google's tool definitions as they were on build day.

## First run on Windows: 5-minute check

1. `/google-ai-pro-kit:kit-status`. Every line should read OK after setup.
2. `/mcp`: `plugin:google-ai-pro-kit:colab` and `…:notebook` show as connected.
3. Ask: "Make a 1K test image of a red apple". You should see a dry run, then a confirmation prompt. Approve, and the image lands in `gemini-output\`.
4. Ask: "Run `print(1+1)` on a Colab CPU runtime". You should see a confirmation prompt, the result `2`, then the runtime deleted (`colab-cleanup` shows none).
5. Ask: "Create a notebook called Kit test with https://en.wikipedia.org/wiki/Photosynthesis, then tell me in one line what it says". This checks `notebook-research` and `notebook-ask`.

If a step fails, `kit-status` names the fix.

## Privacy

- The kit sends your requests and the files you choose straight to Google's APIs: Colab, Gemini API and Gemini Notebook, under Google's terms for your account. Nothing goes to any other service.
- It stores only non-secret settings (your project ID, a list of runtime names it created, a cleanup log) in Claude Code's plugin data folder.

## License

MIT, see [LICENSE](../../LICENSE).

## Development

```
node --test plugins/google-ai-pro-kit/tests/*.test.mjs   # no network or Google account needed
claude plugin validate plugins/google-ai-pro-kit --strict
```
