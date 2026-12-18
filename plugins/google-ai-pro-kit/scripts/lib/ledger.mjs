// The Colab ledger: which runtimes this kit created, in which session.
// It holds runtime names only (e.g. "runtimes/abc123"), never credentials.
// Hooks write it; the SessionEnd hook and colab-cleanup read it.

import fs from "node:fs";
import path from "node:path";
import { writeJsonAtomic } from "./google-auth.mjs";

const FILE = "colab-ledger.json";
export const RUNTIME_RE = /runtimes\/[A-Za-z0-9][A-Za-z0-9._-]*/;

export function ledgerPath(dataDir) {
  return path.join(dataDir, FILE);
}

export function readLedger(dataDir) {
  if (!dataDir) return { runtimes: [] };
  try {
    const j = JSON.parse(fs.readFileSync(ledgerPath(dataDir), "utf8"));
    return { runtimes: Array.isArray(j.runtimes) ? j.runtimes : [] };
  } catch {
    return { runtimes: [] };
  }
}

export function writeLedger(dataDir, ledger) {
  fs.mkdirSync(dataDir, { recursive: true });
  writeJsonAtomic(ledgerPath(dataDir), ledger);
}

export function addRuntime(dataDir, entry) {
  const l = readLedger(dataDir);
  if (!l.runtimes.some((r) => r.name === entry.name)) l.runtimes.push(entry);
  writeLedger(dataDir, l);
  return l;
}

export function removeRuntimes(dataDir, names) {
  const drop = new Set(names);
  const l = readLedger(dataDir);
  l.runtimes = l.runtimes.filter((r) => !drop.has(r.name));
  writeLedger(dataDir, l);
  return l;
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
 * name one of the user's own runtimes, and that runtime must never enter the
 * ledger, or the SessionEnd hook would delete it.
 */
export function isErrorResponse(resp) {
  if (resp == null || typeof resp === "string") return true;
  if (resp.isError === true) return true;
  return false;
}
