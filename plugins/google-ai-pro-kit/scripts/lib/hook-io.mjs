// Small helpers shared by the kit's hook scripts.

export const PLUGIN = "google-ai-pro-kit";

export async function readStdinJson() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  return JSON.parse(text);
}

/** MCP tool names look like mcp__plugin_<plugin>_<server>__<tool>. */
export function parseMcpTool(toolName) {
  const m = /^mcp__plugin_(.+)_([A-Za-z0-9-]+)__([A-Za-z0-9_-]+)$/.exec(toolName || "");
  if (!m) return null;
  return { plugin: m[1], server: m[2], tool: m[3] };
}

export function isKitTool(toolName, server, tool) {
  const p = parseMcpTool(toolName);
  return !!p && p.plugin === PLUGIN && p.server === server && p.tool === tool;
}

export function emitPreToolUse(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: decision,
        permissionDecisionReason: reason,
      },
    }),
  );
}
