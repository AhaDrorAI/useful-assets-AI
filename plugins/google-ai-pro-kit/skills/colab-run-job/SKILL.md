---
name: colab-run-job
description: Run code on a Colab GPU/TPU end to end — confirm cost, start a runtime, upload inputs, run, download results, delete the runtime. Use when the user wants to train, fine-tune, run inference or any heavy computation on Colab.
---

# Run a job on Colab

Every path through this skill, success or failure, ends in **teardown**: the runtime is deleted and the deletion is confirmed. A runtime uses compute units every minute it exists.

The colab MCP tools are this plugin's `colab` server: `get_subscription`, `list_runtime_specs`, `list_runtimes`, `get_runtime`, `create_runtime`, `delete_runtime`, `create_session`, `list_sessions`, `delete_session`, `execute_code`. If they are missing, run `/google-ai-pro-kit:kit-status`.

## 1. Plan

Settle with the user: the code (a script, notebook cells or a task you will write), the input files, the outputs to bring back, and the accelerator. If they have not picked one, use the colab-pick-gpu routine. Estimate the run time.

Done when you can state: spec, inputs, outputs, estimated hours × CU/hour (from `${CLAUDE_PLUGIN_ROOT}/docs/costs.md`) = estimated CU.

## 2. Confirm

Show that estimate and ask for a clear yes before creating anything. The kit's spend gate shows a second prompt on `create_runtime`; it does not replace this question.

## 3. Start

1. Call `list_runtimes`. Reuse a runtime only if the kit created it in this session for this job. Runtimes the user opened in the browser stay untouched.
2. Call `create_runtime` with the chosen `runtime.runtimeSpec`, a **new UUID** as `requestId`, and a `runtimeId` you choose: `kit-` plus 8 random lowercase hex characters (e.g. `kit-3f9a1c7e`). Keep both. The kit records `runtimes/<runtimeId>` before the call runs, so the runtime is cleaned up even if the create times out and the session ends. Without a valid `runtimeId` the kit refuses the call.
   - `DEADLINE_EXCEEDED`: the runtime is still being created. Repeat the **identical** call (same `requestId`); it waits for the same runtime.
   - `FAILED_PRECONDITION`: no capacity, compute units used up, or too many runtimes. Stop and offer the fallback spec or a later time. Retry only on a yes.
   - `RESOURCE_EXHAUSTED`: rate limit, nothing was created. Wait ~30 s and retry once.
3. The runtime name is `runtimes/<runtimeId>`. From the moment of the first create call, teardown applies, even if the create failed or timed out: Colab may still finish creating it.
4. Call `create_session` on it.

## 4. Inputs

- Larger files: upload with the kit script. It fetches the runtime's access token itself; the kit hides that token in every Colab tool result, so you never see or need it:
  ```
  node "${CLAUDE_PLUGIN_ROOT}/scripts/colab-files.mjs" upload --data "${CLAUDE_PLUGIN_DATA}" runtimes/ID LOCAL_FILE /content/NAME
  ```
- Small text or config (a few KB): `execute_code` that writes the text directly. Anything binary or larger goes through the script above, which is what Google advises.
- Data on the web or in Hugging Face: download it inside the runtime with `execute_code`. It is faster than uploading from this PC.

## 5. Run

`execute_code` takes `session` (from step 3) and a **new UUID** `executionId` for every new piece of code. It returns stdout, stderr, `result` and `executionError`. Output is text only, so charts and images must be saved to files and downloaded in step 6.

- **Any length of job**: call `execute_code` and wait. A call is cut off after 600 s with `DEADLINE_EXCEEDED` (community reports say sometimes after ~300 s), but the code keeps running. Repeat the **identical** call, with the same `session` and the same `executionId`: it reattaches and returns the output once the code finishes. Repeat as many times as needed. This is Google's recommended pattern; it never runs the code twice.
- After the result has come back, the same `executionId` would run the code again. New code gets a new UUID.
- Print progress (epoch, loss, step) so each reattach shows the user how far it got.
- Check GPU use early (`nvidia-smi`; in PyTorch, `torch.cuda.is_available()`). A job running on CPU by mistake wastes the whole runtime.
- `ABORTED`: the kernel died, usually out of memory. Variables are gone. Fix the cause first (smaller batch, 8/4-bit loading, bigger spec), then rerun.
- `NOT_FOUND`: the runtime stopped. Check `list_runtimes`; start again from step 3 only after telling the user.
- A failing script: show the error, fix it and rerun on the same runtime and session. A new runtime does not fix a code bug.
- One call at a time per session. For parallel work use one session per task.

## 6. Outputs

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/colab-files.mjs" download --data "${CLAUDE_PLUGIN_DATA}" runtimes/ID /content/OUTPUT LOCAL_PATH
```

Done when every output the user asked for is on this computer, with its size checked.

## 7. Teardown (always)

The user has already asked for this: the kit's standing rule is that every runtime it creates is deleted when the job ends. That is the user's request the `delete_runtime` tool description refers to.

1. Call `delete_runtime` with the runtime name and `allowMissing: true`. It deletes the files and sessions on it, so step 6 comes first.
2. Call `list_runtimes` and confirm it is gone.
3. If `delete_runtime` failed, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/colab-runtimes.mjs" delete --data "${CLAUDE_PLUGIN_DATA}" runtimes/ID` and check again.

Teardown runs after errors too: on any failure in steps 3–6, salvage what you can, then tear down before reporting. The only exception: the user explicitly asks to keep the runtime for a follow-up job. Then remind them it uses compute units, and that the kit deletes it when the session ends anyway.

## 8. Report

What ran, where the outputs are, run time, and the estimated compute units used (hours × rate, marked as an estimate). Done when the user has the results and `list_runtimes` shows no kit runtime left.
