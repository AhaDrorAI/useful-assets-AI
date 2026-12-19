# google-ai-pro-kit — Research (Phase 1)

Researched: 2026-12-07. Every claim has a confidence tag:
**[Certain]** = official doc or source code read today · **[Likely]** = several consistent community reports, or strong inference from docs · **[Guessing]** = single or unverified report; must be tested in Phase 4.

---

## 0. Headline findings (read these first)

1. **Gemini Notebook MCP can't ask a notebook a question yet.** Google's own roadmap lists "retrieving information from a notebook", "generating artifacts", deleting, Drive URLs and Workspace support as *planned*. Today it creates/lists/renames notebooks and adds/lists sources. [Certain, Google roadmap page 2026-11-19] The "research notebook" skill can **build and fill** a notebook. You then ask questions in the web UI.
2. **One Google login can cover both MCP servers.** Both hosted MCPs (Colab, Notebook) take a Google OAuth bearer token plus an `x-goog-user-project` header. Neither works with Claude Code's built-in OAuth: Google doesn't do dynamic client registration. So `headersHelper` is the right design. [Likely] One `gcloud auth application-default login` with the scopes `openid, cloud-platform, userinfo.email, colaboratory, notebook` should feed both. Each scope is documented separately. The combined login is my inference [Likely] and gets verified in Phase 4.
3. **headersHelper has known bugs.** It has a 10-second timeout and no caching. A plugin's helper can't read `userConfig` values or env vars whose names look like credentials. There are open bug reports about slow helpers losing their header and about a Claude Desktop regression. Design: a fast helper that caches the token in `${CLAUDE_PLUGIN_DATA}`. [Certain for the doc rules, Likely for the bugs]
4. **The $10/month Gemini credit only works while your prepaid Cloud balance is above $0.** Several accounts in late Nov/Dec 2026 were forced to prepay **$30** instead of $5. No API reads the credit balance, so kit-status can only link to the AI Studio Billing page. [Certain for the doc rules, Likely for the $30 reports, Guessing that no balance API exists]
5. **Colab: eligible doesn't mean available.** `create_runtime` fails with `FAILED_PRECONDITION` when there's no capacity. G4 GPUs queue at peak times. `execute_code` streams may drop at ~300 s even though the documented limit is 600 s. [Certain for the error semantics, Likely for the 300 s drop]

---

## 1. Claude Code plugin mechanics

Sources: code.claude.com/docs/en/plugins, /plugins/create, /plugins/components, /plugins/manifest-reference, /mcp (all fetched 2026-12-07). Local Claude Code: **v2.1.337**.

| Topic | Finding | Conf. |
|---|---|---|
| Layout | `.claude-plugin/plugin.json` (only `name` required); `skills/<name>/SKILL.md`; `.mcp.json` at root; `hooks/hooks.json`; `bin/` goes on Bash PATH | Certain |
| Skill names | `/google-ai-pro-kit:<dir>` | Certain |
| Validate | `claude plugin validate <dir>` (`--strict` makes warnings fail). It checks `.mcp.json` entries (v2.1.281+), warns on literal credentials in headers, and warns about `CLAUDE.md` at the plugin root (not loaded) | Certain |
| Test | `claude --plugin-dir ./google-ai-pro-kit`, then `/reload-plugins` after edits; `/mcp` shows `plugin:google-ai-pro-kit:<server>` | Certain |
| Remote MCP entry | `{"type":"http","url":...,"headersHelper":"..."}`. An entry with a `url` but no `type` is treated as stdio and rejected | Certain |
| headersHelper contract | Prints a JSON object of string headers to stdout. Runs in a shell, 10 s timeout, on each connect/reconnect, **no caching**. On a 401/403 tool error it re-runs once and retries. If the output includes `Authorization`, OAuth is skipped | Certain |
| Helper environment | Gets `CLAUDE_CODE_MCP_SERVER_NAME`, `CLAUDE_CODE_MCP_SERVER_URL`, `CLAUDE_PLUGIN_ROOT`. For plugin servers, env vars that look like credentials (`*TOKEN*`, `*KEY*`, `*SECRET*`, `*AUTH*`) are stripped. `${user_config.*}` is rejected in `headersHelper`. `${CLAUDE_PLUGIN_ROOT}` / `${CLAUDE_PLUGIN_DATA}` are substituted in the command string. Working dir = plugin root | Certain |
| Tool names | `mcp__plugin_google-ai-pro-kit_<server>__<tool>`, used in hook matchers and permission rules | Certain |
| Persistent data | `${CLAUDE_PLUGIN_DATA}` = `~/.claude/plugins/data/<id>/`; survives updates | Certain |
| Output limit | MCP text results over 50k chars go to a file; `MAX_MCP_OUTPUT_TOKENS` tunable | Certain |

**Known headersHelper bugs** (claudeissues.com mirrors of anthropics/claude-code issues):
- #93776, Win desktop 2.1.266: connect can fire before a slow helper finishes, so the auth header is silently lost → keep the helper fast. [Likely]
- #90968, Claude Desktop 2.1.247: `CLAUDE_PLUGIN_ROOT` missing for plugin helpers → exit 127. [Likely; may be fixed]
- #73537, 2.1.197: a mid-session 401 left the server wedged until `/mcp` reconnect. Current docs describe auto re-run on 401/403. [Likely fixed]
- #68229: relative helper paths resolved against the session working dir. Docs now say plugin root → use `${CLAUDE_PLUGIN_ROOT}` absolute paths anyway. [Likely]

---

## 2. Colab GPUs via the official Colab MCP

Sources: developers.google.com/colab/api/reference/mcp (last updated 2026-11-20); /colab/api/reference/rest (2026-11-02); dev.to "The Colab MCP Endpoint From Claude Code" by xbill (GDE, 2026-11-18); github.com/xbill9/colab; googlecolab/google-colab-cli docs/04_automation_and_utility.md; lucaberton.com (2026-11-30); X posts (Sep–Nov 2026); fastero.com Colab pricing (Nov 2026).

**Connect** [Certain]: hosted, `https://colaboratory.googleapis.com/mcp`, Streamable HTTP (JSON-RPC POST). Launched ~17 Nov 2026. Not to be confused with the older open-source `googlecolab/colab-mcp` (local, browser-based).

**Auth**
- Scope `https://www.googleapis.com/auth/colaboratory` (also `.readonly`). [Certain]
- Quota project: `x-goog-user-project: <project>` with `colaboratory.googleapis.com` enabled on that project. Without it you get a 403 "requires a quota project". [Likely]
- A plain `gcloud auth application-default login` (no `--scopes`) fails with 403 `ACCESS_TOKEN_SCOPE_INSUFFICIENT`. [Likely]
- The Colab CLI docs give the working ADC login: `--scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory`. gcloud rejects scope lists without `cloud-platform`. Asking an existing ADC credential for extra scopes in code doesn't work: you must log in again. [Likely]
- The REST reference once said "beta, allowlist"; the current page doesn't. Tutorials from 17–18 Nov worked on personal projects. [Guessing that no allowlist is needed now]

**Tools (10)** [Certain]: `get_subscription` (free / Pro / Pro+), `list_runtime_specs`, `list_runtimes`, `get_runtime`, `create_runtime` (needs a `requestId` UUID), `delete_runtime` (irreversible), `create_session`, `list_sessions`, `delete_session`, `execute_code` (needs an `executionId` UUID).

**Behaviour** [Certain unless tagged]
- Reuse: call `list_runtimes` before creating. `list_runtimes` also shows runtimes you opened in the browser, so blind cleanup could destroy your notebook work.
- `create_runtime`: slow and quota-limited. `FAILED_PRECONDITION` = no capacity, quota used, or too many active runtimes. `DEADLINE_EXCEEDED` = still creating; repeat the identical call.
- `execute_code`: text only (no images). Output is truncated and flagged when too big. Cut off at 600 s, but the code keeps running; re-call with the same `executionId` to reattach. One call at a time per session.
- Community test: the stream dropped at 300 s and the kernel got `KeyboardInterrupt`. Rule: keep each call under ~300 s and run long jobs in the background with polling. [Likely]
- Files: HTTP to `connectionInfo.url` with header `X-Colab-Runtime-Proxy-Token`; `GET {url}/files/{path}`, `PUT {url}/api/contents/{path}`; 50 MB per request (chunk larger). The proxy token expires after ~1 h (404 after that).
- `RESOURCE_EXHAUSTED` = rate limit; nothing ran; retry with backoff.
- Specs seen (one account, 2026-11-17): CPU standard/highmem; GPU T4, L4, A100, G4 (RTX PRO 6000 Blackwell 96 GB), H100; TPU v5e-1, v6e-1. Eligibility varies per account. [Likely]
- Startup: TPU v5e-1 ready in 4 s in one test. [Guessing; one data point]
- Idle/auto-delete policy: not documented. Assume a runtime keeps **burning compute units until deleted**. [Guessing → hence mandatory cleanup]

**Cost / limits on AI Pro**
- Google AI Pro includes **~200 Colab compute units (CU) per month** (since 22 Sep 2026, phased rollout by country; the primary/plan-manager account only; 18+). [Likely; many consistent reports, official plan table not fetched]
- CUs can't go negative. When they run out, you fall back to the free tier; no overage billing. [Likely]
- Burn rates (third-party estimates): T4 ≈1.2 CU/h, A100 ≈5.4–6.8 CU/h, G4 ≈10 CU/h. That's roughly 20 h on G4 or ~30–37 h on A100 per month. [Guessing; skills show these as estimates]
- User report (30 Nov): only older GPUs available for a week. [Guessing]

**GitHub issues:** the hosted endpoint has no public repo. Feedback goes through Google's Issue Tracker. The community workarounds (bridges, cookie-based servers) are **not** used in this kit.

---

## 3. Monthly Gemini API credit (Google AI Pro)

Sources: aistudio.google.com/docs/google-ai-plans (no date on page); discuss.ai.google.dev forum threads (late Nov – 7 Dec 2026); cornfm.com (Nov 2026); lucaberton.com (2026-11-30).

| Item | Finding | Conf. |
|---|---|---|
| Amount | AI Pro: **$10/month** Google Cloud promotional credit through the Google Developer Program; each grant expires after 12 months | Certain |
| Eligibility | Personal Google account, **primary** subscriber only (family members and AI Plus are not eligible); Workspace plans excluded | Certain |
| Claim | AI Studio → "Claim monthly credits" → pick project + key (a "Default Gemini Project" is auto-created) → set up Prepay billing → min. $5 prepay → accept terms → Redeem → keep auto-apply on → link the paid key | Certain |
| Catch 1 | Promo credits apply **only while the paid prepaid balance is above $0**. If it hits $0, the credits pause until you top up | Certain |
| Catch 2 | Since late Nov 2026 some new accounts see "minimum prepayment raised to US$30" | Likely |
| Coverage | Any paid Gemini API key (AI Studio, external apps such as this kit) and other Cloud services, on one Cloud Billing account | Certain |
| Not covered | The AI Studio subscription quota is web-UI only. Agents (Deep Research, Antigravity) need the paid key, which **can** use the credits | Certain |
| Spend control | AI Studio **Spend** page: monthly project spend cap. Recommend setting it to ~$10 | Certain |
| Monitoring | Balance and expiry: AI Studio Billing page / Developer Program profile. No API found for the promo balance | Certain / Guessing |

---

## 4. Official Gemini API CLI (`gemini-api`)

Sources: ai.google.dev/gemini-api/docs/cli (last updated 2026-10-28); github.com/google-gemini/gemini-api-cli README + source code (commit e495b88, 2026-12-04); CHANGELOG.

**Install** [Certain]: one Go binary. `curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash` (macOS/Linux), `install.ps1` (Windows), `go install github.com/google-gemini/gemini-api-cli/cmd/gemini-api@latest` (Go ≥1.26.10), or release archives. **Latest: v0.6.0 (2026-12-03)**. Open-source **beta**: breaking changes possible between minor versions, so pin the version.

**Auth** [Certain, from source code]
- `gemini-api auth login` (interactive, hidden input) → stores the key in the **OS keychain** (macOS Keychain / Linux Secret Service / Windows Credential Manager). This meets the "no keys in files or chat" rule, because you type the key in your own terminal.
- `--no-keyring` writes `~/.config/gemini-api/config.yaml`: **don't use**.
- Also accepts `GEMINI_ACCESS_TOKEN` (OAuth bearer) + `GEMINI_USER_PROJECT`. Whether OAuth calls get billed against the AI Pro credit is untested. [Guessing] → API key is the primary path.
- `whoami` shows the credential source; `--dry-run` previews requests offline with credentials redacted (it doesn't read the keychain).

**Commands** [Certain]: `image` (default model `gemini-nano-banana-2.1`), `video` (`gemini-omni-1.2-flash`, `--async` / `--resume <id>`), `tts` (`gemini-3.8-flash-tts`, `--voice`, `--multi-speaker "A=Kore,B=Puck"`), `music` (`lyria-3.5`), `generate` / `analyze` (`gemini-4-hydrogen`; PDFs, images, audio, video, CSV, public YouTube URLs), `transcribe` (`gemini-3.5-transcribe`; md / text / json / srt, speaker-labelled), `agent run` (e.g. `deep-research-preview-04-2026`), `files`, `models`.
- Agent use: `--agent-mode` (structured JSON errors on stderr); exit codes 0 / 1 runtime / 2 usage / 3 auth; media commands print the output path.
- Limits: inline files ≤14 MB (larger → `files upload`, auto-deleted after 48 h); no Live/WebSocket API.

**Prices** (paid tier, billed against the credit)
- The official pricing page I fetched was an older copy without the current model names, so these are third-party Nov 2026 figures. [Guessing]
- Nano Banana 2.1 ≈ $0.034 (1K) / $0.050 (2K) / $0.113 (4K) per image.
- Omni 1.2 Flash video ≈ $0.07/s at 720p, so a 10 s clip ≈ $0.70.
- Lyria ≈ $0.04–0.08 per track.
- TTS is billed per audio token (roughly cents per minute).
- Skills will show estimates **labelled as estimates** and always ask before running.

**Known issues:** GitHub issues (as of 2026-10-23): #124 Windows install failure, #125 docs. Small user base so far. [Certain]

---

## 5. Official Gemini Notebook API + MCP (formerly NotebookLM)

Re-researched 2026-12-07 from **Google's own pages only**: developers.google.com/notebook/docs (overview, 2026-11-19), /mcp (2026-11-19), /authentication (2026-11-19), /sources (2026-12-02), /rate-limits (2026-11-20), /roadmap (2026-11-19).
- I found no announcement for this API on blog.google, developers.googleblog.com or deepmind.google.
- The docs call it an "early access Public Preview".
- Third-party articles are no longer used in this section.

**Connect** [Certain]
- `https://notebook.googleapis.com/mcp`, Streamable HTTP (JSON-RPC 2.0). Free during the preview.
- Google's Claude Code example sends a static `Authorization: Bearer $ACCESS_TOKEN` header. That token expires (gcloud tokens last about 1 h), so our `headersHelper` replaces the static header.

**Auth** [Certain]
- Scopes:
  - `https://www.googleapis.com/auth/notebook`: read/write.
  - `https://www.googleapis.com/auth/notebook.readonly`: Get/List only. Useful for `notebook-inspect`.
- Credential types:
  - OAuth client ID (Desktop/Web app).
  - ADC: `gcloud auth application-default login --scopes=...cloud-platform,...notebook`.
  - **API keys are not accepted.** Service accounts aren't mentioned.
- Required headers and setup:
  - With an ADC token, send `x-goog-user-project` = a project with `notebook.googleapis.com` enabled.
  - A plain `gcloud auth print-access-token` lacks the scope.
- Account requirements:
  - Personal Google accounts only. Workspace accounts get 403 `WORKSPACE_ACCOUNT_NOT_SUPPORTED`.
  - The account must have signed in to Gemini Notebook once. Otherwise `CreateNotebook` returns 404 "Account not found for user".

**What it can do today** [Certain]
- MCP tools (7): `create_notebook`, `get_notebook`, `list_notebooks`, `update_notebook` (rename), `create_source`, `get_source`, `list_sources`.
- `create_source` accepts:
  - a public `https://` web page (no login wall or paywall);
  - a public or unlisted **YouTube video with captions**;
  - plain text or Markdown (≤500k words and ≤1 MB).
- **File upload works through REST only, not MCP:** `POST https://notebook.googleapis.com/upload/v1/{parent=notebooks/*}/sources:upload`.
  - Simple upload: `uploadType=media`, raw bytes, `Content-Type` = the file's MIME type. Multipart is rejected with 400.
  - Resumable upload: `X-Goog-Upload-Protocol: resumable`. Don't send the access token on the second step.
  - Limits: ≤200 MiB and ≤500k words per file.
  - Accepted formats: PDF, DOCX, PPTX, ODT, EPUB, RTF, HWP, CSV, TXT, MD, any `audio/*`, any `image/*`, and video only as 3GPP. **MP4 is not listed** and other types fail with 400.
- Ingestion is asynchronous. Source states are `PROCESSING` → `ACTIVE` / `FAILED` (`DELETING` also exists). The docs say to poll `get_source`.
- Listing: `pageSize` default 50, max 100.

**What it cannot do today** [Certain]
These five items are on Google's official roadmap, with no dates and "subject to change":
1. Google Workspace accounts
2. **Deleting notebooks and sources**
3. Adding **Drive URLs** as sources
4. **Retrieving information from a notebook**, i.e. asking questions and getting grounded answers
5. **Generating artifacts**: the roadmap doesn't name them. That Audio Overviews, reports and slides fall under this item is my inference. [Likely]

The roadmap doesn't mention source refresh or re-ingestion. A changed web page means adding the source again.

**Limits** [Certain]
- Per project: 100 RPM read, 100 RPM write.
- Per user: CreateSource 20/min, UploadSource 20/min, every other method 60/min. Over the limit you get 429 with RetryInfo.
- Capacity per tier (notebooks / sources per notebook): Free 100/50, Plus 200/100, **Pro 500/300**, Ultra 500/600.
- There's no delete, so a wrong source stays until you remove it in the web UI. The skill shows the source list and asks before adding.

---

## 5b. Windows specifics (you run Windows)

- **headersHelper runs through `cmd.exe` on Windows.** Two plugin authors measured this independently (switchboard PR #511; KoalaFix PR #24, Claude Code 2.1.316). The docs only say "a shell". [Likely]
  - A `.sh` helper therefore fails on Windows.
  - The command must work in both `cmd.exe` and `sh`, because the published plugin should also work on macOS and Linux.
  - Choice: `node "${CLAUDE_PLUGIN_ROOT}/scripts/google-headers.mjs" <server>`. It parses the same way in both shells.
  - **Node.js must be on PATH.**
- **Hooks** run in Git Bash on Windows, or PowerShell when Git Bash isn't installed. Exec form (`command` + `args`) skips the shell, but on Windows the command must be a real `.exe`. `node` + args works everywhere. [Certain]
- **SessionEnd hooks** get only 1.5 s by default. A per-hook `timeout` raises that up to 60 s. Colab cleanup sets about 30 s. [Certain]
- **gcloud on Windows** is `gcloud.cmd`, and starting it takes 1–3 s. [Likely]
  - The helper therefore doesn't call gcloud on every connect.
  - It reads gcloud's own ADC file (`%APPDATA%\gcloud\application_default_credentials.json`) and refreshes the access token directly against Google's token endpoint.
  - It caches the short-lived access token in `${CLAUDE_PLUGIN_DATA}`.
  - The refresh token never leaves gcloud's file. [Likely; tested in Phase 4]
- **gemini-api CLI on Windows**: `install.ps1`, key stored in Windows Credential Manager. There is an open issue #124, "installation failed on windows" (Oct 2026), so the fallback is the release `.zip` from GitHub Releases. [Certain for the issue's existence]
- **Testing limits:** from this session I can run `claude plugin validate` (Claude Code 2.1.337, Linux). I can't run Windows commands on your PC. The Windows `--plugin-dir` smoke test is a short checklist you run.

---

## 6. Design consequences for the plugin

- **Auth:** one Node script, `scripts/google-headers.mjs`, used as `headersHelper` for both MCP servers (see 5b for why Node).
  - It prints `{"Authorization":"Bearer …","x-goog-user-project":"…"}`.
  - The token comes from gcloud's own ADC credentials (refreshed directly, see 5b). It is cached in `${CLAUDE_PLUGIN_DATA}` with ~50-min reuse, so it stays fast and under the 10 s timeout.
  - The project ID is read from a non-secret config file in `${CLAUDE_PLUGIN_DATA}` (written by kit-setup).
  - **Nothing secret goes in plugin files.** The refresh token stays in gcloud's own credential store. The Gemini key stays in the OS keychain.
- **Colab safety, three layers:**
  1. Skills create runtimes inside a try/finally pattern.
  2. A **ledger** of kit-created runtime IDs in `${CLAUDE_PLUGIN_DATA}`.
  3. A **SessionEnd hook** deletes any ledger runtimes still alive (through the REST API with the same token).
  - Runtimes the kit didn't create (your browser notebooks) are never deleted without asking.
- **Spend gates:** a **PreToolUse hook** forces a confirmation prompt before `create_runtime` and before any paid `gemini-api` command that isn't a `--dry-run`. Asking stops depending on Claude remembering to.
- **Notebook expectations:** the "research notebook" skill builds and fills the notebook, then hands you the link for Q&A / Audio Overview in the browser.

---

## 7. Recheck, 2026-12-18 (before the build)

Changes since 2026-12-07, all [Certain] unless tagged:

- **Live MCP tool lists** (fetched from the endpoints with `tools/list`; saved in `mcp-tools-2026-12-18.json`). They are more current than the doc pages.
  - **Colab, 10 tools.**
    - `runtimeSpec` = `{variant: VARIANT_CPU|GPU|TPU, accelerator: "T4"|"L4"|"A100"|…|"NONE", shape: SHAPE_STANDARD|SHAPE_HIGHMEM}`.
    - `delete_runtime` takes `allowMissing`. `create_runtime` takes an optional `runtimeId`.
    - Google's guidance for long code: repeat the identical `execute_code` call (same `session` + `executionId`) to reattach after `DEADLINE_EXCEEDED`. Google prefers this to running code in the background and polling.
    - `ABORTED` = kernel died, usually out of memory.
    - Files go through HTTP via `connectionInfo`, not base64.
  - **Notebook, 9 tools.** Two new ones since 2026-12-07:
    - `upload_source`: base64, max 4 MiB.
    - `read_source_content`: a source's extracted text, up to 500k characters per call, pageable. This lets an agent answer questions from a notebook's sources itself → new skill `notebook-ask`.
- **Notebook roadmap** (2026-11-19 page) unchanged: Workspace accounts, delete, Drive URLs, retrieving information, generating artifacts.
- **gemini-api CLI v0.8.0** (2026-12-17). New default models: `gemini-nano-banana-3` (image), `lyria-4` (music), `gemini-transcribe-1` (transcribe), `gemini-4-neon` (generate/analyze). New `decide` command. `auth login` guides key setup. Built from source and every command in the skills checked with `--dry-run`. `agent run` has no `-f` flag.
- **Official pricing page** still lists none of the 0.8.0 default models → the skills use dated estimates (`docs/costs.md`) and the CLI's `--dry-run`.
- **Google's own Colab CLI docs** confirm that ADC with `--scopes=openid,…cloud-platform,…userinfo.email,…colaboratory` works. The xbill9 write-up's "ADC lacks the scope" refers to a login without `--scopes`. [Likely the kit's combined colab + notebook login works; needs one real sign-in to confirm]
- **Claude Code 2.1.352** facts used in the build:
  - `${CLAUDE_PLUGIN_DATA}` is substituted in `headersHelper`.
  - The helper's environment has no option values.
  - Exec-form hooks (`command: "node"`, `args`) need no shell on Windows.
  - SessionEnd budget: 1.5 s by default, raised by a per-hook `timeout` (max 60 s).
  - A failed MCP call's `tool_response` is a string.
- **Tested here (Linux, Claude Code 2.1.352):**
  - Claude Code ran `node "${CLAUDE_PLUGIN_ROOT}/scripts/google-headers.mjs"` from a folder path containing a space.
  - With a stub helper, it accepted the JSON headers and connected to both real Google endpoints.
  - Without a sign-in, the real helper fails cleanly.
  - Hooks could not run live here (this sandbox turns plugin hooks off). They are tested by feeding them Claude Code's documented hook input.

---

## 8. Review fixes, 2026-12-19

Devin's automated review of PR #6 raised 10 points. Each was checked against the code, the live tool definitions and the Claude Code docs before fixing:

| # | Finding | Verdict | Fix |
|---|---|---|---|
| 1 | ADC login leaves the gcloud command line signed out, so `gcloud projects list` / `services enable` fail | Real | `kit-project.mjs` lists projects and enables APIs with the kit's own sign-in; `gcloud auth login` remains as the fallback |
| 2 | An existing Gemini key from another project bills that project | Real | Doctor shows a "key project" note; kit-setup step 9 always asks the user to confirm the key's project |
| 3 | Cleanup deleted another session's older runtime without asking | Real | Asks for any runtime from another session, whatever its age |
| 4 | A timed-out create escaped the ledger | Real | The gate requires a caller-chosen `runtimeId` (supported by Colab) and records it as pending before the call; SessionEnd deletes pending ones too |
| 5 | Concurrent ledger read-modify-write could lose entries | Real (rare) | One file per runtime; test with 12 parallel writers |
| 6 | An interrupted download destroyed an existing file | Real | Temp file + rename; tested against a server that cuts the connection |
| 7 | `> file` with `--dry-run` wiped saved reports | Real | Skill saves only after the paid call succeeds, with the file tool |
| 8 | Notebook/source lookups ignored pagination | Real | Skills follow `nextPageToken`; shared notebooks kept in the search |
| 9 | Colab results expose live runtime proxy tokens to the assistant | Real | PostToolUse `updatedToolOutput` hides `connectionInfo.token` in every Colab result |
| 10 | A quoted path to gemini-api skipped the spend gate | Real | Regex accepts quoted paths with spaces; tests for Windows and POSIX forms |

Found in the own review pass:
- A hook whose executable can't start is a non-blocking error by default, so the gate failed open without Node. The create_runtime gate now sets `onFailure: "block"`. The Bash gate stays non-blocking so a missing Node does not block every shell command.
- Failed MCP calls fire `PostToolUseFailure`, not `PostToolUse`. The kit now handles both.
- A create that is still provisioning is not listed yet. Cleanup and SessionEnd keep such "pending" records for 30 minutes instead of treating "not found" as gone.
- An identical create retry (Google's advice after `DEADLINE_EXCEEDED`) no longer prompts twice. It skips the prompt only when the first call really ran, never after a declined prompt.
