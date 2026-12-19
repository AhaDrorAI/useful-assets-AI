---
name: kit-setup
description: Set up or repair google-ai-pro-kit — Google sign-in, Cloud project, Colab and Notebook APIs, the Gemini API credit and key, the gemini-api CLI. Use for first-time setup, or when a kit tool fails on sign-in, scopes, project or a missing CLI.
---

# Set up google-ai-pro-kit

Goal: every check in the kit doctor reads OK. Work through the steps in order and skip any step the doctor already shows as OK, except step 9, which always needs the user's confirmation.

The user does the parts that touch secrets or money themselves, in their own browser or terminal: the Google sign-in, the Gemini key, billing. You run the rest. No key, token or password ever appears in chat or in a file you write.

## 1. Take stock

Run the doctor and show the user its result as a short list:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/kit-doctor.mjs" --data "${CLAUDE_PLUGIN_DATA}"
```

Each FAIL line carries its fix. Done when you know which of steps 2–9 are needed.

If `node` itself is missing, the user installs Node.js LTS from https://nodejs.org (Windows installer), then restarts Claude Code. Nothing else in the kit works without it.

## 2. Google Cloud CLI (gcloud)

Needed for the sign-in and for switching APIs on.
- Windows: the installer from https://cloud.google.com/sdk/docs/install. Then close and reopen the terminal, and restart Claude Code so the new PATH is picked up.
- macOS/Linux: same page.

Done when `gcloud --version` prints a version.

## 3. Google sign-in, one login for both MCP servers

The user runs this in their own terminal. A browser opens. They pick the **personal** Google account that has the AI Pro plan and approve every permission:

```
gcloud auth application-default login --scopes=openid,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/colaboratory,https://www.googleapis.com/auth/notebook
```

What this does: gcloud saves a sign-in file (Application Default Credentials) on this computer. The kit reads that file to make short-lived access tokens when it connects. The tokens are never stored.

If Google refuses one of the permissions (for example "this app is blocked"), the fallback is the user's own OAuth client. In Google Cloud Console → APIs & Services → Credentials, create an OAuth client ID of type **Desktop app** and download its JSON. Then run the same command with `--client-id-file=PATH_TO_JSON` added.

Done when the doctor shows `google-token` OK and `google-scopes` OK.

## 4. Choose the Google Cloud project

Use one project for everything: quota, billing and the Gemini credit. Recommend the **"Default Gemini Project"** that AI Studio created, if it exists. List the projects with the kit's own sign-in; the gcloud command line itself is not signed in by step 3, so `gcloud projects list` would fail:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/kit-project.mjs" list
```

Confirm the project ID with the user, then save it as the kit's project:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/kit-config.mjs" --data "${CLAUDE_PLUGIN_DATA}" set-project PROJECT_ID
```

Done when the doctor shows `quota-project` with that ID.

## 5. Switch on the two APIs

Ask once ("Turn on the Colab and Gemini Notebook APIs in PROJECT_ID? They are free to enable."), then run:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/kit-project.mjs" enable PROJECT_ID
```

Done when both `api:` lines in the doctor read ENABLED.

If `kit-project.mjs` is refused in step 4 or 5, use gcloud instead. The user first signs the command line in, in their own terminal, with the same account: `gcloud auth login`. Then: `gcloud projects list`, and `gcloud services enable colaboratory.googleapis.com notebook.googleapis.com --project PROJECT_ID`.

## 6. Gemini Notebook, one-time visit

The user opens https://notebook.google.com once with the same personal account. The API refuses accounts that never visited. Workspace (work/school) accounts are not supported in the preview.

Done when the doctor shows `notebook` OK.

## 7. Claim the monthly Gemini API credit

The user does this in the browser; you explain. The steps come from AI Studio's Google AI plans page:
1. aistudio.google.com → **Claim monthly credits**. Pick the same project as step 4.
2. Set up **Prepay** billing. The minimum top-up is normally $5. Some new accounts are asked for $30.
3. Redeem the credit and keep **auto-apply** on.
4. In **Spend**, set a monthly cap (suggest $10, the size of the credit).

Say the catch plainly: the $10 credit only applies while the prepaid balance is above $0. Done when the user confirms the credit shows on the Billing page. This step can wait if the user only wants Colab or Notebook today.

## 8. Install the gemini-api CLI

Windows PowerShell (this pins the version the kit was tested with):

```
$env:GEMINI_VERSION = "v0.8.0"; iwr -useb https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.ps1 | iex
```

macOS/Linux: `curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | GEMINI_VERSION=v0.8.0 bash`. If the Windows script fails (a known issue, gemini-api-cli #124), the user downloads the Windows `.zip` for v0.8.0 from the GitHub Releases page and puts `gemini-api.exe` on PATH.

Done when `gemini-api --version` prints 0.8.0 or newer.

## 9. Store the Gemini key, from the right project

Do this step even when the doctor already shows a key. The doctor can only see that **a** key is stored, not which project it belongs to. A key from another project bills that project's account, not the AI Pro credit.

1. Ask the user to open aistudio.google.com/api-keys and check that the key they use belongs to the project from step 4 (the page lists the project next to each key).
2. If it does not, or they are unsure, they run this in **their own terminal window**, not in chat, and pick or create a key in the step-4 project:
   ```
   gemini-api auth login
   ```
   It checks the key and saves it to the OS keychain, replacing the old one.

Done when the user confirms the stored key is from the step-4 project and the doctor shows `gemini-api-key` stored.

## 10. Connect and confirm

Ask the user to run `/mcp` and reconnect `colab` and `notebook` (or restart Claude Code). Then run the doctor one last time.

Finish with a short summary: what is ready, what is still open (for example the credit claim), and three things to try: `/google-ai-pro-kit:colab-pick-gpu`, `/google-ai-pro-kit:gemini-image`, `/google-ai-pro-kit:notebook-research`.
