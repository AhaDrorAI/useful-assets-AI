# useful-assets-AI

Writing gates and working skills for Claude Code, Claude Desktop, Cowork, Codex, and ChatGPT. Hebrew and English. Built so a skill stays small, loads only the rules the current language needs, and refuses to give a fake pass on text it cannot judge.

Course path: [start-here/](start-here/).

## Install

The skills install as one plugin. The marketplace catalog lives in this repository, so an install stays connected to the source and can be updated later.

### Claude Code

```
/plugin marketplace add AhaDrorAI/useful-assets-AI
```

Run that on its own and wait for it to finish. Then, as a separate command:

```
/plugin install useful-assets-ai@aha-dror-ai
```

If the install reports `Run /reload-plugins to activate.`, run that too.

### Claude Desktop and Cowork

`Customize` → `Plugins` → under **Personal plugins**, `+` → `Add marketplace` → `Add from a repository` → enter `AhaDrorAI/useful-assets-AI` (the repo root, not a `/tree/.../current` path). Then install `useful-assets-ai` from the marketplace that appears.

If marketplace sync still fails, that is a Claude Desktop server-side limit on some third-party catalogs. Upload the plugin folder instead: zip the contents of `current/` (so the zip has `.claude-plugin/` and `skills/` at its root) and use **Add plugin** → upload file.

### Codex and ChatGPT desktop

These read skills from a local folder rather than a marketplace. Clone the repo once and point the skills directory at it:

```bash
git clone https://github.com/AhaDrorAI/useful-assets-AI.git
```

Then link `~/.agents/skills` to `current/skills` inside the clone. After that, `git pull` updates every skill at once.

## Update

```
/plugin marketplace update
/plugin update
```

In Claude Desktop and Cowork, refresh the marketplace from the same Plugins screen. For Codex, `git pull` in the clone.

## Skills

| Skill | What it does |
|---|---|
| [expert-problem-solving](current/skills/expert-problem-solving/README.md) | Frames unfamiliar problems, checks assumptions and evidence, and delivers simple solutions with practical validation. Includes English and Hebrew custom instructions. |
| [avoid-ai-writing](current/skills/avoid-ai-writing/SKILL.md) | Audits and rewrites text to remove AI writing patterns. English and Hebrew. |
| [outside-reader-audit](current/skills/outside-reader-audit/SKILL.md) | Reads external-facing text as an outsider with no hidden context. Has an Israeli-reader module. |
| [improve-codebase-architecture](current/skills/improve-codebase-architecture/SKILL.md) | Surveys a codebase for shallow modules and ranks deepening candidates. Proposes only, never edits. |
| [cv-story-builder](current/skills/cv-story-builder/SKILL.md) | Builds a tailored CV from a job post and candidate source files. |
| [agent-onboarding-wizard](current/skills/agent-onboarding-wizard/SKILL.md) | Sets up a safe AI coding environment after installing Claude Code or Codex. |
| [new-project-from-prd](current/skills/new-project-from-prd/SKILL.md) | Turns a PRD or product idea into a project an agent can build. |
| [research-project-workflow](current/skills/research-project-workflow/SKILL.md) | Interviews the researcher, sets up a workspace, installs project dependencies, and runs the first reproducible check. [Researcher guide](guides/research-project-workflow/README.md) |
| [startup-free-traffic](current/skills/startup-free-traffic/SKILL.md) | Organic, zero-budget traffic and launch strategy for early-stage startups. |
| [google-play-publishing](current/skills/google-play-publishing/SKILL.md) | Walks through publishing an Android app on Google Play. |
| [security-audit](current/skills/security-audit/SKILL.md) | Security audit for AI-built web apps (Next.js, Netlify, Supabase): maps the attack surface, checks live RLS, grants and functions, proves each hole without changing data, then fixes and re-verifies. |

Claude Code, Desktop, and Cowork load these through the plugin. Codex and ChatGPT use the same folders from `current/skills`.

## Other plugins in this marketplace

| Plugin | What it does |
|---|---|
| [google-ai-pro-kit](plugins/google-ai-pro-kit/README.md) | Uses a personal Google AI Pro plan from Claude Code: Colab GPUs (official Colab MCP), the monthly Gemini API credit (official `gemini-api` CLI) and Gemini Notebook (official MCP). Asks before anything that costs, and deletes every Colab runtime it starts. Claude Code only. Install: `/plugin install google-ai-pro-kit@aha-dror-ai` |

Unlike the skills above, it is a separate plugin with MCP servers, hooks and scripts, so it lives in `plugins/` rather than `current/`. Packaged `.zip` files are built by CI and attached to [GitHub Releases](https://github.com/AhaDrorAI/useful-assets-AI/releases) when a version is tagged.

## How the skills are structured

Each `SKILL.md` stays small, because that file is read in full every time the skill loads. Detailed rule sets live in `references/` and load only when the task needs them.

`avoid-ai-writing` is the clearest example. `SKILL.md` holds the method and the highest-signal checks. Vocabulary tiers, the pattern catalogue, Simplified Technical English, context profiles, and the Hebrew module are separate reference files. Auditing Hebrew text loads the Hebrew module and skips the English tables.

An English pattern list does not fire on Hebrew, so running it on Hebrew would return a clean bill of health that means nothing. Skills that can face more than one language name their reference file per language and are told to say "I have no module for this language" rather than report a false pass.

## Guides

- [New machine setup, English](guides/new-machine-claude-code-setup.en.html)
- [New machine setup, Hebrew](guides/new-machine-claude-code-setup.he.html)
- [AI agent repo advisor, English](guides/ai-agent-repo-advisor.en.html)
- [AI agent repo advisor, Hebrew](guides/ai-agent-repo-advisor.he.html)
- [AI agent repo operating guide](guides/ai-agent-repo-operating-guide.md)
- [AI-assisted research project workflow](guides/research-project-workflow/README.md) · [Hebrew guide](guides/research-project-workflow/GUIDE.he.md)

Maintainers: [docs/maintaining.md](docs/maintaining.md).

## License

MIT. See [LICENSE](LICENSE).
