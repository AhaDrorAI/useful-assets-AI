---
name: colab-pick-gpu
description: Choose a Colab GPU or TPU for a job — lists what this account may use with estimated compute-unit cost and hours left. Use when the user asks which GPU to use, what Colab offers, or how long their compute units last. Starts nothing.
---

# Pick a Colab GPU

Read-only: this skill lists and recommends. Creating a runtime is the colab-run-job skill's job.

1. **Learn the job.** Get the facts that decide the choice: model or workload, its size (parameters, precision), dataset size, and the expected run time. Ask only for what is missing and matters. Done when you can estimate the memory the job needs.
2. **Read the menu.** Call the colab MCP tools `get_subscription` and `list_runtime_specs`. Keep only specs where the account is eligible. If the tools are missing, run `/google-ai-pro-kit:kit-status`.
3. **Match memory first, then cost.** Rough memory needs: inference ≈ parameters × 2 bytes (16-bit) plus ~20%; LoRA fine-tuning ≈ 1.5–2× that; full fine-tuning far more. Pick the **cheapest** eligible accelerator with enough memory and some headroom. Take CU/hour estimates from `${CLAUDE_PLUGIN_ROOT}/docs/costs.md`.
   - Small models, classic ML, data prep: CPU or T4.
   - 7–8B models in 16-bit, most diffusion: L4 (24 GB).
   - 13–30B, or training that needs speed: A100.
   - Anything that needs 80–96 GB: G4 (96 GB) or H100.
4. **Answer** with a short table: accelerator, memory, estimated CU/hour, estimated CU for this job, hours from 200 CU. Mark the recommendation and give one line of why. Say plainly that capacity is not guaranteed: at peak times a create can fail with "no capacity", and the next-cheapest option is the fallback.

Done when the user has one recommended spec and one fallback. To run it, hand over to `/google-ai-pro-kit:colab-run-job`.
