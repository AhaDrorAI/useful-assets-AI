# Costs and allowances (checked 2026-12-18)

Every figure here is an **estimate** unless tagged [official]. Say "estimate" when you quote one. Google changes prices and allowances without notice; the user's real numbers live on the pages linked at the end.

## Colab compute units (CU)

Google AI Pro includes about **200 CU per month** (primary plan account only; phased rollout since Sep 2026). When they run out, Colab falls back to the free tier; nothing is billed. Unused paid CU are reported to expire after 90 days.

A runtime uses CU **every minute it exists**, idle or busy, until it is deleted.

| Accelerator | Memory | CU per hour (community measurements, 2026) | Hours from 200 CU |
|---|---|---|---|
| CPU (standard) | — | well under 1 | many |
| T4 | 15–16 GB | ~1.2 | ~165 |
| L4 | 24 GB | ~1.7–1.9 | ~110 |
| A100 40 GB | 40 GB | ~5.4 | ~37 |
| A100 80 GB | 80 GB | ~7.5 | ~27 |
| G4 (RTX PRO 6000 Blackwell) | 96 GB | ~8.7–10 | ~20 |
| H100 | 80 GB | not measured publicly | — |
| TPU v5e-1 / v6e-1 | 16 / 32 GB HBM | not measured publicly | — |

Estimate a job as: hours × CU/hour, plus ~5 minutes for start-up and file transfer. Rates fluctuate a little by region and over time.

## Gemini API (billed to the prepaid balance; the AI Pro credit is used first)

- The AI Pro grant is **$10 per month** [official], usable only while the paid prepaid balance is above $0 [official].
- The official pricing page (ai.google.dev/gemini-api/docs/pricing) does not yet list the CLI 0.8.0 default models. The ranges below are third-party estimates from Nov–Dec 2026.

| Command (default model) | Estimate |
|---|---|
| `image` (gemini-nano-banana-3) | ~$0.03 (1K) to ~$0.15 (4K) per image |
| `video` (gemini-omni-1.2-flash) | ~$0.07 per second at 720p, more at 1080p/4K; a 10 s clip ≈ $0.70 |
| `tts` (gemini-3.8-flash-tts) | a few cents per minute of audio |
| `music` (lyria-4) | ~$0.04–0.08 per track (older Lyria models are listed at $0.04 / $0.08 [official]) |
| `transcribe` (gemini-transcribe-1) | a few cents per minute of audio |
| `analyze`, `generate` (gemini-4-neon) | usually under $0.05 per call; long video or audio input costs more |
| `decide` (gemini-decision-2) | usually under $0.01 |
| `agent run --agent deep-research-*` | several dollars per report is plausible; no published price |

## Gemini Notebook API

Free during the Public Preview [official]. AI Pro capacity: 500 notebooks, 300 sources per notebook [official].

## Where the real numbers are

- Colab CU balance and usage: colab.research.google.com → the resources panel of any notebook.
- Gemini credit balance and expiry: aistudio.google.com → Billing (and the Google Developer Program profile).
- Gemini spend so far and the monthly cap: aistudio.google.com → Spend.
