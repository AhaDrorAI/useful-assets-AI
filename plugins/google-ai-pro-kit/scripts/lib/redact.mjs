// Hides Colab runtime proxy tokens in MCP tool results before Claude sees them.
// list_runtimes, get_runtime and create_runtime return connectionInfo.token, a
// live credential for the runtime (including runtimes the user opened in the
// browser). The kit's file helper fetches the token itself, so Claude never
// needs it, and it should not sit in the chat transcript.

export const HIDDEN = "[hidden by google-ai-pro-kit]";

// "token": "…" inside JSON text, with or without escaped quotes.
const JSON_TOKEN = /(\\?"token\\?"\s*:\s*\\?")((?:[^"\\]|\\(?!"))+)(\\?")/g;

export function redactText(text) {
  return text.replace(JSON_TOKEN, (_m, a, _tok, c) => `${a}${HIDDEN}${c}`);
}

function walk(value) {
  if (typeof value === "string") return redactText(value);
  if (Array.isArray(value)) return value.map(walk);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = k === "token" && typeof v === "string" ? HIDDEN : walk(v);
    }
    return out;
  }
  return value;
}

/**
 * Returns a redacted replacement in a shape Claude Code accepts for an MCP
 * tool (a string or an array of content blocks), or null when nothing needed
 * hiding.
 */
export function redactToolResponse(resp) {
  if (resp == null) return null;
  let base = resp;
  if (!Array.isArray(resp) && typeof resp === "object") {
    // { content: [...], structuredContent: {...} } -> the content blocks.
    base = Array.isArray(resp.content) ? resp.content : [{ type: "text", text: JSON.stringify(resp) }];
  }
  const after = walk(base);
  return JSON.stringify(after) === JSON.stringify(resp) ? null : after;
}
