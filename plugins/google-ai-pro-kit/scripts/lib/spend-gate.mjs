// Decides, before a tool runs, whether it spends money or Colab compute units.
// Pure function: (hook input) -> { decision: "ask"|"deny"|null, reason }.
// null means "no opinion" and leaves Claude Code's normal permissions alone.

import { isKitTool } from "./hook-io.mjs";
import { RUNTIME_ID_RE } from "./ledger.mjs";

// gemini-api subcommands that bill the Gemini API on every run.
const PAID = new Set(["image", "video", "tts", "music", "analyze", "transcribe", "generate", "decide"]);
// Subcommands whose own sub-subcommand decides.
const PAID_NESTED = { agent: new Set(["run"]), voices: new Set(["create", "replicate"]) };

// Rough guide only; the skills show the dated table in docs/costs.md.
const HINT = {
  image: "one image, about $0.03 to $0.15 depending on size (estimate)",
  video: "video, roughly $0.05 to $0.15 per second of output (estimate); the most expensive command",
  tts: "speech, cents per minute (estimate)",
  music: "one track, about $0.04 to $0.08 (estimate)",
  analyze: "model call, usually under $0.05; long video or audio costs more (estimate)",
  transcribe: "transcription, cents per minute of audio (estimate)",
  generate: "model call, usually under $0.05 (estimate)",
  decide: "model call, usually under $0.01 (estimate)",
  "agent run": "agent or model run; Deep Research can cost several dollars (estimate)",
  "voices create": "custom voice design (cost not published; treat as paid)",
  "voices replicate": "custom voice cloning (cost not published; treat as paid)",
};

// Matches gemini-api, gemini-api.exe, a path to either, and a quoted path
// such as "C:\\Program Files\\gemini\\gemini-api.exe" (the closing quote is eaten).
const GEMINI_RE = /(?:^|[\s;&|()`'"])(?:[^;&|()`'"\n]*[\\/])?gemini-api(?:\.exe)?["']?(?=\s|$)([^;&|\n]*)/g;

/** Split one gemini-api invocation's argument text into words (rough, quote-aware). */
function words(argText) {
  const out = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(argText))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

export function classifyGeminiCommand(command) {
  const findings = [];
  for (const m of command.matchAll(GEMINI_RE)) {
    const args = words(m[1] || "");
    const flags = new Set(args.filter((a) => a.startsWith("-")).map((a) => a.split("=")[0]));
    const positional = args.filter((a) => !a.startsWith("-"));
    const sub = positional[0] || "";
    const sub2 = positional[1] || "";

    if (flags.has("--api-key") || flags.has("--access-token")) {
      findings.push({ decision: "deny", reason: "A Gemini key or token must not pass through a command line, where it lands in chat and shell history. Run `gemini-api auth login` yourself in your own terminal; it stores the key in your OS keychain." });
      continue;
    }
    if (flags.has("--no-keyring")) {
      findings.push({ decision: "deny", reason: "--no-keyring writes the Gemini key to a plain config file. This kit keeps keys in the OS keychain only." });
      continue;
    }
    if (flags.has("--dry-run") || flags.has("--help") || flags.has("-h") || flags.has("--schema")) continue;

    let label = null;
    if (PAID.has(sub)) label = sub;
    else if (PAID_NESTED[sub] && PAID_NESTED[sub].has(sub2)) label = `${sub} ${sub2}`;
    if (!label) continue;
    // Polling an existing job costs nothing new.
    if (sub === "video" && flags.has("--resume")) continue;

    const model = (() => {
      const i = args.findIndex((a) => a === "-m" || a === "--model");
      if (i !== -1 && args[i + 1]) return args[i + 1];
      const eq = args.find((a) => a.startsWith("--model="));
      return eq ? eq.slice(8) : "default model";
    })();
    findings.push({
      decision: "ask",
      reason: `Paid Gemini API call: gemini-api ${label} (${model}). Billed to your Gemini API prepaid balance, which uses your AI Pro credit first. Cost: ${HINT[label]}. Approve to run it.`,
    });
  }
  if (findings.some((f) => f.decision === "deny")) return findings.find((f) => f.decision === "deny");
  if (findings.length) {
    return { decision: "ask", reason: findings.map((f) => f.reason).join(" | ") };
  }
  return { decision: null };
}

export function decide(input) {
  const tool = input.tool_name || "";
  const ti = input.tool_input || {};

  if (isKitTool(tool, "colab", "create_runtime")) {
    // The kit always chooses the runtime ID, so the runtime can be recorded
    // before it exists and deleted even if the create times out.
    const id = typeof ti.runtimeId === "string" ? ti.runtimeId : "";
    if (!RUNTIME_ID_RE.test(id)) {
      return {
        decision: "deny",
        reason: 'google-ai-pro-kit: call create_runtime again with a "runtimeId" you choose, so the kit can track and delete the runtime: "kit-" plus 8 random lowercase hex characters, e.g. "kit-3f9a1c7e" (lowercase letters, digits and hyphens; starts with a letter; at most 63 characters). Keep the same requestId rule as before.',
      };
    }
    const spec = ti.runtime && ti.runtime.runtimeSpec ? JSON.stringify(ti.runtime.runtimeSpec) : "unspecified spec";
    return {
      decision: "ask",
      pending: `runtimes/${id}`,
      reason: `Start a Colab runtime (${spec}). It uses your monthly Colab compute units every minute it exists, until it is deleted. The kit deletes it when this session ends. Approve to start it.`,
    };
  }

  if ((tool === "Bash" || tool === "PowerShell") && typeof ti.command === "string" && ti.command.includes("gemini-api")) {
    return classifyGeminiCommand(ti.command);
  }
  return { decision: null };
}
