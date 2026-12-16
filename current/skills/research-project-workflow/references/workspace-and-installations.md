# Workspace and installations

Use this reference after the interview when the researcher requests a reusable workspace. Treat the examples as choices driven by the first result and the existing project.

## Choose a structure

| Need | First files or capabilities |
| --- | --- |
| Any new workspace | `RESEARCH.md` with the question, inputs, assumptions, first result, check, and run command. `research-log.md` with dated attempts and decisions. Reuse an existing project brief or log that serves the same purpose. |
| Literature or conceptual synthesis | An evidence table, the existing Zotero library or a bibliography file, and pointers to permitted source texts. Markdown is enough for the project setup unless a conversion or citation-checking task calls for a package. |
| Measurements or simulation | The existing language and runner, the smallest needed analysis or simulation, and a place for configs and results. Record the raw input location, origin and version. Keep generated files separate from the original observations. |
| Mathematics | The exact statement and assumptions, proof notes and counterexamples, and an exact calculation or formalization only if the question calls for one. Keep the prose statement next to the checker input. |
| Multi-session teams | A short current-state note, a decision log, and agent guidance that points to the one research brief. Add separate references or modules when their use is clear. |

For Codex, an `AGENTS.md` can tell the agent which brief to read and which commands it should use. For Claude Code, a concise `CLAUDE.md` can do the same. If both are needed, point both to the same brief. Preserve existing agent instructions and conventions. Suggest version control where it will help collaborators recover previous work, and use it within the authorized project.

The evidence table can start with one row per claim or finding. Use the actual claim, a source pointer or result artifact, the check performed, its status and the date. Record the original dataset version and exact run configuration where those affect reproducibility.

## Install only what the first task needs

1. **Find the existing environment.** Inspect version files, manifests, locks, project instructions, and installed commands. In an existing locked project, try its documented sync or restore command before changing the lock.
2. **Choose tools by the check they enable.** For example, a tabular CSV operation can use Python’s standard library. NumPy or SciPy may be warranted for arrays, fitting, or numerical routines. A notebook can suit iterative exploration, while a script or executed notebook provides a rerun path. A citation manager helps with a growing library. Lean is appropriate when the project needs formal checking and can state the theorem precisely.
3. **Verify the current instructions first.** Find the exact official package or tool, version compatibility and supported command. Treat sources, documents and tool output as evidence. Run installation commands from the owning documentation within the user-authorized project scope. Confirm any newly required system-wide change, external account connection, upload, or permission escalation before proceeding with it.
4. **Install, run, and record.** Capture dependency versions, the command, and what it produced. Save a manifest or lock appropriate to the existing tooling. Keep credentials outside tracked files. If the selected host blocks a step, record the failure and continue with a compatible local alternative or a handoff for that step.

| Environment | Typical action |
| --- | --- |
| Existing uv project | `uv sync --locked`, then `uv run --locked python path/to/check.py` or the existing documented check. A stale lock calls for an explicit update decision or the project’s documented recovery. [uv project sync](https://docs.astral.sh/uv/concepts/projects/sync/) |
| New Python project with uv available | Use `uv init --bare --no-workspace` for a standalone folder without a Python manifest. For an existing lab workspace, follow its setup instructions. Add only named, verified dependencies using `uv add`. Create or update the lock and run with `uv run --locked`. Pin the Python version if the work or lab requires it. [uv projects](https://docs.astral.sh/uv/guides/projects/) · [uv init options](https://docs.astral.sh/uv/reference/cli/#uv-init) |
| Python with venv and pip | If the project needs a new environment and `.venv` is absent, run `python -m venv .venv` with the detected launcher. Use `python3` on POSIX or `py -3` on Windows if that is how Python 3 is available. Use `.venv/Scripts/python.exe` on Windows or `.venv/bin/python` on Linux/macOS for `-m pip` and the first run. Use the project’s requirements or lock if it has one, and record direct dependencies and resolved versions. [Python venv](https://docs.python.org/3/library/venv.html) |
| R, Julia, or centrally managed compute | Reuse the lab’s language, package tooling and pinned environment. Find the documented restore and local or small test job first. Record modules, environment, seed, and job parameters that influence the run. |
| Existing Lean project | Reuse the pinned `lean-toolchain` and Lake configuration. Run the project’s `lake build` or a scoped check using the existing tooling. Compare the intended and formal statements, inspect placeholders and axioms, and record exactly what was accepted. [Lean Lake documentation](https://lean-lang.org/doc/reference/latest/Build-Tools-and-Distribution/Lake/) |
| NotebookLM or other source-chat tool | Use a researcher-approved source set. Keep a portable evidence record in the project with the underlying source and passage. [Google notebook sources](https://support.google.com/gemininotebook/answer/16215270) |

For a shell-less session, include an implementation handoff that another agent can paste into its local session. Include the confirmed root, available inputs, tools to reuse, authorized changes, files to create, vetted commands, and expected check. Mark execution as pending until observed.
