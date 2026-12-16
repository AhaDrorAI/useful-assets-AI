# AI-assisted research project workflow

A research starter by Dror Moshe Aharoni for researchers who want an AI assistant to help with a real task and, when needed, set up a reproducible project around it. The first run can be as small as checking a cited claim, recreating one figure, or trying a counterexample.

[Hebrew quick guide](GUIDE.he.md) · [English flowchart](diagrams/workflow.svg) · [Hebrew flowchart](diagrams/workflow.he.svg) · [Research behind the workflow](RESEARCH.md)

## Start with a task

Pick one question you are already working on. Bring a source, a small dataset, existing code, or a precise mathematical statement. Decide what would count as a useful first result and what would make you doubt it.

Use this prompt in Claude, ChatGPT, or another assistant when you want to get started in chat.

> Help me start one real research task. Interview me about the question, the sources or data I can use, the first useful result, and how to check it. Reuse details I already gave you. Then propose the smallest first run and tell me what would count as a pass. If I ask for a project setup, give me a handoff for a local coding agent with the files, dependencies, and commands it should use.

Use NotebookLM when you want to ask questions over a selected set of papers or notes. Record the original page, section or figure in your research notes when a claim matters. [Google notebook sources](https://support.google.com/gemininotebook/answer/16215270)

## Install the Skill in a project

If you installed the Useful Assets AI plugin in Claude Code, run `/useful-assets-ai:research-project-workflow` in your research project.

For a project-local install, copy the whole [research-project-workflow](../../current/skills/research-project-workflow/) folder, including its references, into the client’s project skills directory. Open the **target research project** in the assistant and invoke the Skill.

| Client | Put the folder here relative to the project root | Start the interview |
| --- | --- | --- |
| Codex | `.agents/skills/research-project-workflow/` | `$research-project-workflow Help me set up this research project.` |
| Claude Code | `.claude/skills/research-project-workflow/` | `/research-project-workflow Help me set up this research project.` |

The same folder follows the Agent Skills format. You can also put it in your personal skills directory if you reuse it across projects. [Codex skill documentation](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) · [Claude Code skill documentation](https://code.claude.com/docs/en/skills#choose-where-skills-load) · [Agent Skills specification](https://agentskills.io/specification)

The agent reads what you already have, fills gaps in one short interview, and shows the first artifact and how to check it. When you request local setup, it can reuse or create a project environment, install the packages needed for that task, and run and record a check. A session without access to your project terminal can do the interview and prepare the local setup instructions. [Skill instructions](../../current/skills/research-project-workflow/SKILL.md)

## Continue a research project across sessions

Keep your question and the checks in the project brief. For physics, specify the units and a baseline or control. For mathematics, give the exact statement, assumptions, and the kind of check you need. For a literature project, choose a claim and find the passage that supports it. Add modules, packages, and project notes as they become useful.

Dror’s ongoing workflow keeps one research brief, source evidence beside each important claim, and a dated record of runs and decisions. Work from evidence to a plan, test competing explanations, then write from the results you can support. Save the last verified result and the next open question before starting another session.

If a result surprises you, save the run. Ask the assistant to give two explanations and propose one check that would tell them apart. Pick what to test next with the evidence in front of you.

## Try a small worked example

Tell the agent you are testing a linear response in synthetic data. You expect a slope of two in the signal series and zero in a control. Ask it to set up a repeatable check, report both results, and suggest what to do if the control moves too. Run the supplied [Python example](examples/check_signal.py) from this folder to see one implementation.

```sh
python examples/check_signal.py
```

Run with `python3` if that is how you launch Python 3. Expect two `passed: true` values, one for the synthetic signal and one for the control.
