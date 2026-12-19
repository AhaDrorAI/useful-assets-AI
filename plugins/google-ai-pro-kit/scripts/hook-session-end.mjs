#!/usr/bin/env node
// SessionEnd hook: deletes every Colab runtime this session created and did
// not delete, so a crash, an error or a forgotten cleanup never leaves a GPU
// burning compute units. Runtimes the kit did not create are never touched.
// Results go to <plugin data>/cleanup.log (runtime names only, no secrets).

import fs from "node:fs";
import path from "node:path";
import { readStdinJson } from "./lib/hook-io.mjs";
import { readLedger, removeRuntimes, mayStillBeCreating } from "./lib/ledger.mjs";
import { deleteRuntime } from "./lib/colab-rest.mjs";

const dataDir = process.env.CLAUDE_PLUGIN_DATA;
function log(line) {
  if (!dataDir) return;
  try {
    fs.appendFileSync(path.join(dataDir, "cleanup.log"), `${new Date().toISOString()} ${line}\n`);
  } catch {}
}

try {
  const input = await readStdinJson();
  if (!dataDir) process.exit(0);
  const mine = readLedger(dataDir).runtimes.filter((r) => r.sessionId && r.sessionId === input.session_id);
  if (mine.length) {
    const results = await Promise.allSettled(mine.map((r) => deleteRuntime(r.name, { dataDir })));
    const done = [];
    results.forEach((res, i) => {
      const name = mine[i].name;
      if (res.status === "fulfilled" && res.value === "gone" && mayStillBeCreating(mine[i])) {
        // Colab may still be creating it; keep the record so the next session warns.
        log(`session-end not-found-yet (create may still be running) ${name}`);
      } else if (res.status === "fulfilled") {
        done.push(name);
        log(`session-end ${res.value} ${name}`);
      } else {
        log(`session-end FAILED ${name}: ${res.reason && res.reason.message ? res.reason.message.split("\n")[0] : res.reason}`);
      }
    });
    if (done.length) removeRuntimes(dataDir, done);
  }
} catch (e) {
  log(`session-end error: ${e.message.split("\n")[0]}`);
}
process.exit(0);
