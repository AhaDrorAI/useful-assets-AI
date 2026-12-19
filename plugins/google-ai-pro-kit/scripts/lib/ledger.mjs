// The Colab ledger: which runtimes this kit created (or is creating), and in
// which session. One small JSON file per runtime in <plugin data>/colab-ledger/,
// so two sessions writing at once can never overwrite each other's records.
// Entries hold runtime names only (e.g. "runtimes/kit-1a2b3c4d"), never credentials.
//
// Lifecycle: the spend gate writes a "pending" entry before create_runtime runs
// (the kit always chooses the runtime ID, so the name is known in advance). The
// PostToolUse hook marks it "created" on success. A failed or timed-out create
// stays "pending": Colab may still finish creating it, so SessionEnd tries to
// delete it anyway and drops the entry once Colab says it is gone.

import fs from "node:fs";
import path from "node:path";

const DIR = "colab-ledger";
export const RUNTIME_RE = /runtimes\/[A-Za-z0-9][A-Za-z0-9._-]*/;
// RFC-1034 label, as Colab requires for a caller-chosen runtime ID.
export const RUNTIME_ID_RE = /^[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function ledgerDir(dataDir) {
  return path.join(dataDir, DIR);
}

function fileFor(dataDir, name) {
  const id = String(name).replace(/^runtimes\//, "");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) throw new Error(`bad runtime name: ${name}`);
  return path.join(ledgerDir(dataDir), `${id}.json`);
}

export function readLedger(dataDir) {
  if (!dataDir) return { runtimes: [] };
  let files = [];
  try {
    files = fs.readdirSync(ledgerDir(dataDir)).filter((f) => f.endsWith(".json"));
  } catch {
    return { runtimes: [] };
  }
  const runtimes = [];
  for (const f of files) {
    try {
      runtimes.push(JSON.parse(fs.readFileSync(path.join(ledgerDir(dataDir), f), "utf8")));
    } catch {
      // A half-written or damaged entry: skip it rather than lose the others.
    }
  }
  runtimes.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  return { runtimes };
}

/** Create or update one entry. Fields of an existing entry are kept unless given. */
export function upsertRuntime(dataDir, entry) {
  fs.mkdirSync(ledgerDir(dataDir), { recursive: true });
  const file = fileFor(dataDir, entry.name);
  let prev = {};
  try {
    prev = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {}
  const next = { ...prev, ...Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)) };
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, file);
  return next;
}

// Kept for callers that only add.
export const addRuntime = upsertRuntime;

export function removeRuntimes(dataDir, names) {
  for (const name of names) {
    try {
      fs.unlinkSync(fileFor(dataDir, name));
    } catch {}
  }
}

/** A pending create this recent may still be provisioning: absence proves nothing yet. */
export const PENDING_GRACE_MS = 30 * 60 * 1000;
export function mayStillBeCreating(entry, now = Date.now()) {
  return entry.status === "pending" && now - Date.parse(entry.createdAt || 0) < PENDING_GRACE_MS;
}

/** Find the first runtime name anywhere in an MCP tool response or input. */
export function findRuntimeName(value) {
  if (value == null) return null;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  const m = text.match(RUNTIME_RE);
  return m ? m[0] : null;
}

/**
 * True when an MCP tool response is a failure. Claude Code passes a failed
 * call's tool_response as the error text (a string), so any string counts as
 * a failure. This matters: an error such as "too many active runtimes" can
 * name one of the user's own runtimes, and that name must never be taken as
 * one the kit created.
 */
export function isErrorResponse(resp) {
  if (resp == null || typeof resp === "string") return true;
  if (resp.isError === true) return true;
  return false;
}
