#!/usr/bin/env node
// List or delete Colab runtimes through the REST API.
//   node colab-runtimes.mjs list   --data <dir>            all runtimes, kit-created ones marked
//   node colab-runtimes.mjs delete --data <dir> <name>...  delete named runtimes (irreversible)
//   node colab-runtimes.mjs delete-kit --data <dir>        delete every runtime in the kit ledger
// Output is JSON on stdout. Nothing here prints a token.

import { dataDirFrom, fail, KitError } from "./lib/google-auth.mjs";
import { listRuntimes, deleteRuntime } from "./lib/colab-rest.mjs";
import { readLedger, removeRuntimes, mayStillBeCreating } from "./lib/ledger.mjs";

const argv = process.argv.slice(2);
const cmd = argv[0];
const dataDir = dataDirFrom(process.argv);
const names = argv.slice(1).filter((a, i, all) => a !== "--data" && all[i - 1] !== "--data");

async function del(list) {
  const out = [];
  for (const name of list) {
    try {
      out.push({ name, result: await deleteRuntime(name, { dataDir }) });
    } catch (e) {
      out.push({ name, result: "failed", error: e.message.split("\n")[0] });
    }
  }
  const gone = out.filter((r) => r.result !== "failed").map((r) => r.name);
  if (dataDir && gone.length) removeRuntimes(dataDir, gone);
  return out;
}

try {
  if (cmd === "list") {
    const ledger = readLedger(dataDir);
    const kit = new Map(ledger.runtimes.map((r) => [r.name, r]));
    const live = await listRuntimes({ dataDir });
    const rows = live.map((r) => ({
      name: r.name,
      spec: r.runtimeSpec || r.spec || null,
      createdByKit: kit.has(r.name),
      kitSession: kit.has(r.name) ? kit.get(r.name).sessionId : null,
      createTime: r.createTime || null,
    }));
    const liveNames = new Set(live.map((r) => r.name));
    const ledgerOnly = ledger.runtimes.filter((r) => !liveNames.has(r.name) && !mayStillBeCreating(r)).map((r) => r.name);
    const stillCreating = ledger.runtimes.filter((r) => !liveNames.has(r.name) && mayStillBeCreating(r)).map((r) => r.name);
    process.stdout.write(JSON.stringify({ runtimes: rows, ledgerEntriesAlreadyGone: ledgerOnly, kitCreatesPossiblyInProgress: stillCreating }, null, 2) + "\n");
    if (ledgerOnly.length && dataDir) removeRuntimes(dataDir, ledgerOnly);
  } else if (cmd === "delete") {
    if (!names.length) throw new KitError("USAGE", "Name at least one runtime, e.g. runtimes/abc123.");
    process.stdout.write(JSON.stringify({ deleted: await del(names) }, null, 2) + "\n");
  } else if (cmd === "delete-kit") {
    const list = readLedger(dataDir).runtimes.map((r) => r.name);
    process.stdout.write(JSON.stringify({ deleted: await del(list) }, null, 2) + "\n");
  } else {
    throw new KitError("USAGE", "Usage: colab-runtimes.mjs list|delete|delete-kit --data <plugin data dir> [runtimes/<id> ...]");
  }
} catch (e) {
  fail(e);
}
