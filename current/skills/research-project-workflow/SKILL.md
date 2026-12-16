---
name: research-project-workflow
description: Interview a researcher, design a project workspace, install its dependencies, and run and record a first reproducible check for a new or existing research project.
---

# Set up a research project

Match the researcher’s language and level of coding experience. Start with **one real task** in the assistant they already use. Add tools when the task needs them. Keep the researcher in charge of the question, what counts as evidence, and which direction to pursue.

## 1. Read the project and fill the gaps

Confirm the target folder and whether the session can read, write, and run commands there. Inspect the research notes, existing agent instructions, files that define dependencies, and the intended entry point. Use what the researcher already supplied. A rough question and available inputs are enough to begin.

Ask the smallest batch of questions whose answers will change the setup. Use these when the answer is missing.

1. What are you trying to find out? What would count as a useful result in the first session?
2. Which papers, datasets, code, instruments, or notes can we use? Where are they, and which may be processed by external services?
3. What baseline or known example should we reproduce? What observation, control, or counterexample would make you doubt the result?
4. Which environment and tools does your work already depend on? Include the OS, existing project or lab conventions, and local or institutional compute constraints when they matter.
5. Where should the project live? Do you want a quick interactive start, a reusable project setup, or both? If you want setup, confirm the scope if it remains unclear.

Ask a follow-up when different answers would change the architecture, data handling, or success criteria. You can label a reversible working assumption when it lets a small first step proceed. If the scientific check is still unknown, identify it as an open research decision.

## 2. Propose the first run

Summarize the question, first artifact, inputs, success criterion, and one way to challenge the result. Name the files and capabilities you would add, with a reason for each. State any open decisions and the scope of changes. When the input already authorizes setup and the plan matches it, proceed with in-scope work.

For a quick start, use Claude or the existing assistant to produce one checkable result. Suggest NotebookLM when the task benefits from querying a set of papers or notes. Work with sources the researcher can use. See [Research methods](references/research-methods.md) for mode-specific checks.

For a reusable setup, choose the smallest structure and environment that can run the first task. See [Workspace and installations](references/workspace-and-installations.md). A session without shell or target-folder access can finish the interview and give a local agent a handoff containing the decisions, file plan, install commands verified against their docs, first-run command, expected result, and pending steps.

## 3. Build and verify the workspace

Reuse the project’s existing instructions, files, package manager, and toolchain. Record the research brief and a run log, adding an evidence record with stable source pointers as soon as the work uses claims, references, or results. Create only the directories and agent instructions the chosen workflow will use. A literature project may need only Markdown and its existing reference library.

Use the project’s dependency manifest or a project-local environment for needed packages. Verify installation instructions and package identity from official sources. Execute the installation and run the actual first task when the session and permissions allow. Record the installed versions, the commands that ran, the generated artifact, and the observed checks or errors. Distinguish environment setup from scientific verification.

## 4. Investigate what you find

Reproduce the known case, then run one independent check or control suited to the claim. Use a second implementation, held-out data, an analytic limit, or exact computation where appropriate. For a proof, check that the formal statement matches the question and inspect assumptions and unresolved steps. For a citation, resolve the identifier and locate the passage that supports the exact claim.

If a surprise survives the check, record the observation, competing explanations, and the smallest discriminating follow-up. If a check fails or the result changes across methods, save the failed run and ask the researcher which assumption or direction to revisit when that choice matters. Keep status and evidence together. A candidate result can be exploratory, checked by a tool, or reviewed by the researcher. Record withdrawals and corrections alongside earlier runs.

## 5. Leave a handoff

Report what was created or installed, how to rerun the first task, what was observed, what remains unverified, and one next experiment or reading task. For longer projects, record the last verified result and the next decision in a short session note, and update it when the direction changes. Use [Research methods](references/research-methods.md) to add a staged review or an evidence ledger as the project grows.
