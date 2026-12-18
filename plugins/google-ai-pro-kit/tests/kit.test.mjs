// Run: node --test plugins/google-ai-pro-kit/tests/
// No network, no Google account needed: Google's token endpoint is mocked.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { decide, classifyGeminiCommand } from "../scripts/lib/spend-gate.mjs";
import { parseMcpTool } from "../scripts/lib/hook-io.mjs";
import { findRuntimeName, isErrorResponse, addRuntime, removeRuntimes, readLedger } from "../scripts/lib/ledger.mjs";
import { adcPath, getAccessToken, googleHeaders, quotaProject, SCOPE, LOGIN_COMMAND } from "../scripts/lib/google-auth.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KIT = "mcp__plugin_google-ai-pro-kit_colab__";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "kit-test-"));

// ---------- MCP tool names ----------
test("parseMcpTool splits plugin, server and tool", () => {
  assert.deepEqual(parseMcpTool(`${KIT}create_runtime`), { plugin: "google-ai-pro-kit", server: "colab", tool: "create_runtime" });
  assert.deepEqual(parseMcpTool("mcp__plugin_google-ai-pro-kit_notebook__list_sources").server, "notebook");
  assert.equal(parseMcpTool("Bash"), null);
});

// ---------- spend gate ----------
const bash = (command) => decide({ tool_name: "Bash", tool_input: { command } }).decision;

test("spend gate asks before creating a Colab runtime", () => {
  const r = decide({ tool_name: `${KIT}create_runtime`, tool_input: { runtime: { runtimeSpec: { accelerator: "L4" } } } });
  assert.equal(r.decision, "ask");
  assert.match(r.reason, /L4/);
});

test("spend gate ignores other plugins' create_runtime and free Colab tools", () => {
  assert.equal(decide({ tool_name: "mcp__plugin_other_colab__create_runtime", tool_input: {} }).decision, null);
  assert.equal(decide({ tool_name: `${KIT}list_runtimes`, tool_input: {} }).decision, null);
  assert.equal(decide({ tool_name: `${KIT}delete_runtime`, tool_input: {} }).decision, null);
});

test("spend gate asks for every paid gemini-api command", () => {
  for (const c of [
    'gemini-api image "a red apple" --out x.png',
    "gemini-api video 'waves' --async",
    "gemini-api tts -f s.txt",
    "gemini-api music lofi",
    "gemini-api analyze -i a.pdf q",
    "gemini-api transcribe -i a.mp3",
    "gemini-api generate hi",
    "gemini-api decide -i a.jpg q",
    "gemini-api agent run task --agent deep-research-preview-04-2026 --background",
    "gemini-api voices create --name x",
    "cd out && gemini-api image cat",
    'C:\\Users\\dror\\bin\\gemini-api.exe tts "hello"',
    "& gemini-api.exe image cat",
  ]) assert.equal(bash(c), "ask", c);
});

test("spend gate lets free and preview commands through", () => {
  for (const c of [
    "gemini-api --version",
    "gemini-api whoami -o json",
    "gemini-api models",
    "gemini-api voices list",
    "gemini-api files upload big.mp4",
    "gemini-api files delete files/abc",
    "gemini-api agent status ID -o json",
    "gemini-api video --resume ID --out x.mp4",
    'gemini-api image "apple" --dry-run',
    "gemini-api image --help",
    "ls gemini-output",
    "grep gemini-api README.md",
  ]) assert.equal(bash(c), null, c);
});

test("spend gate blocks keys on the command line and --no-keyring", () => {
  assert.equal(bash("gemini-api auth login --api-key AIzaFAKE"), "deny");
  assert.equal(bash('gemini-api image cat --access-token "$TOK"'), "deny");
  assert.equal(bash("gemini-api auth login --no-keyring"), "deny");
  assert.equal(bash("gemini-api image cat --api-key=AIzaFAKE --dry-run"), "deny");
});

test("spend gate works for the PowerShell tool too", () => {
  assert.equal(decide({ tool_name: "PowerShell", tool_input: { command: "gemini-api image cat" } }).decision, "ask");
});

test("spend gate reason names the model", () => {
  assert.match(classifyGeminiCommand("gemini-api image cat -m gemini-nano-banana-2.1").reason, /gemini-nano-banana-2\.1/);
});

// ---------- ledger ----------
test("a failed create (string response) never enters the ledger", () => {
  assert.equal(isErrorResponse("FAILED_PRECONDITION: too many active runtimes: runtimes/users-own"), true);
  assert.equal(isErrorResponse({ isError: true, content: [] }), true);
  assert.equal(isErrorResponse([{ type: "text", text: '{"name":"runtimes/abc"}' }]), false);
});

test("findRuntimeName reads names from MCP content blocks", () => {
  assert.equal(findRuntimeName([{ type: "text", text: '{"name":"runtimes/r-123_x","connectionInfo":{}}' }]), "runtimes/r-123_x");
  assert.equal(findRuntimeName({ name: "runtimes/abc" }), "runtimes/abc");
  assert.equal(findRuntimeName("nothing here"), null);
});

test("ledger add/remove round-trips and ignores duplicates", () => {
  const d = tmp();
  addRuntime(d, { name: "runtimes/a", sessionId: "s1" });
  addRuntime(d, { name: "runtimes/a", sessionId: "s1" });
  addRuntime(d, { name: "runtimes/b", sessionId: "s2" });
  assert.equal(readLedger(d).runtimes.length, 2);
  removeRuntimes(d, ["runtimes/a"]);
  assert.deepEqual(readLedger(d).runtimes.map((r) => r.name), ["runtimes/b"]);
});

// ---------- Google sign-in ----------
const ADC = { type: "authorized_user", client_id: "cid", client_secret: "cs", refresh_token: "rt", quota_project_id: "my-proj-123" };
const okFetch = (scope) => async (url, init) => {
  assert.equal(String(init.body).includes("refresh_token=rt"), true);
  return new Response(JSON.stringify({ access_token: "ya29.FAKE", expires_in: 3599, scope }), { status: 200 });
};
const ALL = [SCOPE.cloud, SCOPE.colab, SCOPE.notebook, SCOPE.email, "openid"].join(" ");

test("ADC path follows gcloud's rules on Windows and elsewhere", () => {
  assert.equal(adcPath({ APPDATA: "C:\\Users\\d\\AppData\\Roaming" }, "win32"), path.join("C:\\Users\\d\\AppData\\Roaming", "gcloud", "application_default_credentials.json"));
  assert.equal(adcPath({ CLOUDSDK_CONFIG: "/x" }, "linux"), path.join("/x", "application_default_credentials.json"));
});

test("token refresh returns token and granted scopes", async () => {
  const t = await getAccessToken({ adc: ADC, fetchImpl: okFetch(ALL) });
  assert.equal(t.token, "ya29.FAKE");
  assert.ok(t.scopes.has(SCOPE.colab));
});

test("expired sign-in gives a re-login hint, not the token", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 });
  await assert.rejects(getAccessToken({ adc: ADC, fetchImpl }), (e) => e.code === "REAUTH" && e.message.includes(LOGIN_COMMAND) && !e.message.includes("rt"));
});

test("googleHeaders builds bearer + quota project headers", async () => {
  const h = await googleHeaders("colab", { adc: ADC, fetchImpl: okFetch(ALL) });
  assert.deepEqual(h, { Authorization: "Bearer ya29.FAKE", "x-goog-user-project": "my-proj-123" });
});

test("googleHeaders refuses a sign-in that lacks the server's scope", async () => {
  await assert.rejects(googleHeaders("notebook", { adc: ADC, fetchImpl: okFetch(SCOPE.cloud + " " + SCOPE.colab) }), (e) => e.code === "SCOPE");
});

test("googleHeaders needs a quota project; kit config wins over ADC", async () => {
  await assert.rejects(googleHeaders("colab", { adc: { ...ADC, quota_project_id: undefined }, fetchImpl: okFetch(ALL) }), (e) => e.code === "NO_PROJECT");
  assert.equal(quotaProject(ADC, { project: "other-proj-1" }), "other-proj-1");
  assert.equal(quotaProject(ADC, {}), "my-proj-123");
});

// ---------- hook scripts end to end ----------
function runHook(script, input, env = {}) {
  const home = tmp();
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", script)], {
    input: JSON.stringify(input),
    encoding: "utf8",
    timeout: 20000,
    env: { ...process.env, HOME: home, USERPROFILE: home, APPDATA: home, CLOUDSDK_CONFIG: path.join(home, "gcloud"), GOOGLE_APPLICATION_CREDENTIALS: "", ...env },
  });
  return r;
}

test("hook: spend gate emits a PreToolUse ask decision", () => {
  const r = runHook("hook-spend-gate.mjs", { tool_name: "Bash", tool_input: { command: "gemini-api image cat" } });
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout);
  assert.equal(out.hookSpecificOutput.permissionDecision, "ask");
});

test("hook: spend gate fails closed on garbage input", () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "hook-spend-gate.mjs")], { input: "{not json", encoding: "utf8" });
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask");
});

test("hook: ledger records successful creates and drops only successful deletes", () => {
  const d = tmp();
  runHook("hook-colab-ledger.mjs", { session_id: "S", tool_name: `${KIT}create_runtime`, tool_input: { runtime: { runtimeSpec: { accelerator: "T4" } } }, tool_response: [{ type: "text", text: '{"name":"runtimes/new1"}' }] }, { CLAUDE_PLUGIN_DATA: d });
  runHook("hook-colab-ledger.mjs", { session_id: "S", tool_name: `${KIT}create_runtime`, tool_input: {}, tool_response: "FAILED_PRECONDITION: too many runtimes: runtimes/users-own" }, { CLAUDE_PLUGIN_DATA: d });
  assert.deepEqual(readLedger(d).runtimes.map((r) => r.name), ["runtimes/new1"]);
  assert.equal(readLedger(d).runtimes[0].sessionId, "S");
  runHook("hook-colab-ledger.mjs", { session_id: "S", tool_name: `${KIT}delete_runtime`, tool_input: { name: "runtimes/new1" }, tool_response: "UNAVAILABLE: try again" }, { CLAUDE_PLUGIN_DATA: d });
  assert.equal(readLedger(d).runtimes.length, 1, "a failed delete must stay on record");
  runHook("hook-colab-ledger.mjs", { session_id: "S", tool_name: `${KIT}delete_runtime`, tool_input: { name: "runtimes/new1", allowMissing: true }, tool_response: [{ type: "text", text: "{}" }] }, { CLAUDE_PLUGIN_DATA: d });
  assert.equal(readLedger(d).runtimes.length, 0);
});

test("hook: session start warns about runtimes from other sessions only", () => {
  const d = tmp();
  addRuntime(d, { name: "runtimes/old", sessionId: "OLD", createdAt: "2026-12-01T00:00:00Z" });
  const warn = runHook("hook-session-start.mjs", { session_id: "NEW" }, { CLAUDE_PLUGIN_DATA: d });
  assert.match(JSON.parse(warn.stdout).systemMessage, /runtimes\/old/);
  const quiet = runHook("hook-session-start.mjs", { session_id: "OLD" }, { CLAUDE_PLUGIN_DATA: d });
  assert.equal(quiet.stdout, "");
});

test("hook: session end tries only this session's runtimes, logs, keeps failures, exits 0", () => {
  const d = tmp();
  addRuntime(d, { name: "runtimes/mine", sessionId: "S" });
  addRuntime(d, { name: "runtimes/theirs", sessionId: "OTHER" });
  const r = runHook("hook-session-end.mjs", { session_id: "S", reason: "other" }, { CLAUDE_PLUGIN_DATA: d });
  assert.equal(r.status, 0);
  const log = fs.readFileSync(path.join(d, "cleanup.log"), "utf8");
  assert.match(log, /FAILED runtimes\/mine/); // no sign-in in the test sandbox
  assert.doesNotMatch(log, /theirs/);
  assert.equal(readLedger(d).runtimes.length, 2); // failed delete stays on record
});

test("headersHelper exits non-zero with a fix hint and no secrets when not signed in", () => {
  const home = tmp();
  const h = spawnSync(process.execPath, [path.join(ROOT, "scripts", "google-headers.mjs"), "colab"], {
    encoding: "utf8",
    env: { ...process.env, HOME: home, APPDATA: home, CLOUDSDK_CONFIG: path.join(home, "g"), GOOGLE_APPLICATION_CREDENTIALS: "" },
  });
  assert.notEqual(h.status, 0);
  assert.equal(h.stdout, "");
  assert.match(h.stderr, /kit-setup|application-default login/);
});

// ---------- Colab REST client against a mocked Google ----------
test("colab REST: delete, already-gone, list with pages; headers carry token + project", async () => {
  const cfg = tmp();
  fs.writeFileSync(path.join(cfg, "application_default_credentials.json"), JSON.stringify(ADC));
  const saved = process.env.CLOUDSDK_CONFIG;
  process.env.CLOUDSDK_CONFIG = cfg;
  const seen = [];
  const fetchImpl = async (url, init = {}) => {
    if (String(url).startsWith("https://oauth2.googleapis.com/token")) return new Response(JSON.stringify({ access_token: "ya29.FAKE", scope: ALL }));
    seen.push({ url: String(url), method: init.method || "GET", h: init.headers });
    if (init.method === "DELETE") return new Response("{}", { status: String(url).endsWith("/gone") ? 404 : 200 });
    if (String(url).includes("pageToken=p2")) return new Response(JSON.stringify({ runtimes: [{ name: "runtimes/b" }] }));
    return new Response(JSON.stringify({ runtimes: [{ name: "runtimes/a" }], nextPageToken: "p2" }));
  };
  try {
    const { deleteRuntime, listRuntimes } = await import("../scripts/lib/colab-rest.mjs");
    assert.equal(await deleteRuntime("runtimes/x1", { fetchImpl }), "deleted");
    assert.equal(await deleteRuntime("runtimes/gone", { fetchImpl }), "gone");
    assert.deepEqual((await listRuntimes({ fetchImpl })).map((r) => r.name), ["runtimes/a", "runtimes/b"]);
    await assert.rejects(deleteRuntime("../../etc", { fetchImpl }), (e) => e.code === "USAGE");
    assert.equal(seen[0].url, "https://colaboratory.googleapis.com/v1beta/runtimes/x1");
    assert.equal(seen[0].h.Authorization, "Bearer ya29.FAKE");
    assert.equal(seen[0].h["x-goog-user-project"], "my-proj-123");
  } finally {
    if (saved === undefined) delete process.env.CLOUDSDK_CONFIG; else process.env.CLOUDSDK_CONFIG = saved;
  }
});

test("no script writes the access token to the plugin data folder", () => {
  const d = tmp();
  addRuntime(d, { name: "runtimes/x", sessionId: "S" });
  runHook("hook-session-end.mjs", { session_id: "S" }, { CLAUDE_PLUGIN_DATA: d });
  for (const f of fs.readdirSync(d)) assert.doesNotMatch(fs.readFileSync(path.join(d, f), "utf8"), /ya29\.|Bearer /);
});
