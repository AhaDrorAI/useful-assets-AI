#!/usr/bin/env node
// Move files between this computer and a Colab runtime without the runtime's
// proxy token ever appearing in chat. The script asks the Colab API for the
// runtime's connection details itself and keeps the token in memory.
//
//   node colab-files.mjs upload   --data <dir> <runtimes/id> <local-file> <remote-path>
//   node colab-files.mjs download --data <dir> <runtimes/id> <remote-path> <local-file>
//
// Remote paths are absolute on the runtime, e.g. /content/data.csv.
// Uploads go in chunks under the 50 MB per-request limit.

import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { dataDirFrom, fail, KitError } from "./lib/google-auth.mjs";
import { getRuntime } from "./lib/colab-rest.mjs";
import { fileURLToPath } from "node:url";

const CHUNK = 24 * 1024 * 1024; // raw bytes per request; base64 makes it ~32 MB

function positional(argv) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--data") { i++; continue; }
    out.push(argv[i]);
  }
  return out;
}

function remoteRel(p) {
  const rel = p.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!rel || rel.split("/").includes("..")) throw new KitError("USAGE", `Bad remote path "${p}". Use an absolute path such as /content/file.csv.`);
  return rel;
}

async function connection(runtime, dataDir) {
  const r = await getRuntime(runtime, { dataDir });
  const ci = r.connectionInfo || {};
  if (!ci.url || !ci.token) {
    throw new KitError("NO_CONNECTION", `The Colab API returned no connection details for ${runtime}.`,
      "use the small-file route in the colab-run-job skill (execute_code with base64), or check the runtime is running");
  }
  return { base: ci.url.replace(/\/+$/, ""), headers: { "X-Colab-Runtime-Proxy-Token": ci.token } };
}

async function put(c, rel, body) {
  const res = await fetch(`${c.base}/api/contents/${rel.split("/").map(encodeURIComponent).join("/")}`, {
    method: "PUT",
    headers: { ...c.headers, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok && !(body.type === "directory" && (res.status === 409 || res.status === 400))) {
    throw new KitError("UPLOAD", `Upload to ${rel} failed (HTTP ${res.status}).`);
  }
}

async function upload(runtime, local, remote, dataDir) {
  const rel = remoteRel(remote);
  const stat = fs.statSync(local);
  const c = await connection(runtime, dataDir);
  const parts = rel.split("/");
  for (let i = 1; i < parts.length; i++) {
    await put(c, parts.slice(0, i).join("/"), { type: "directory" });
  }
  const fd = fs.openSync(local, "r");
  try {
    const total = Math.max(1, Math.ceil(stat.size / CHUNK));
    for (let n = 0; n < total; n++) {
      const buf = Buffer.alloc(Math.min(CHUNK, stat.size - n * CHUNK));
      fs.readSync(fd, buf, 0, buf.length, n * CHUNK);
      const body = { type: "file", format: "base64", content: buf.toString("base64") };
      if (total > 1) body.chunk = n === total - 1 ? -1 : n + 1;
      await put(c, rel, body);
    }
  } finally {
    fs.closeSync(fd);
  }
  return { uploaded: path.resolve(local), to: "/" + rel, bytes: stat.size };
}

/** Stream {base}/files/{rel} to local; the target changes only on success. */
export async function downloadFrom(c, rel, local, { timeoutMs = 600000 } = {}) {
  const res = await fetch(`${c.base}/files/${rel.split("/").map(encodeURIComponent).join("/")}`, {
    headers: c.headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new KitError("DOWNLOAD", `Download of /${rel} failed (HTTP ${res.status}).`);
  // Write to a temporary file beside the target and rename it into place only
  // when the transfer is complete, so a broken download never damages an
  // existing file at that path.
  const dest = path.resolve(local);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.${process.pid}.${Date.now()}.partial`;
  try {
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp, { flags: "wx" }));
    fs.renameSync(tmp, dest);
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    throw new KitError("DOWNLOAD", `Download of /${rel} broke off (${e.message}); ${dest} was left unchanged.`);
  }
  return { downloaded: "/" + rel, to: dest, bytes: fs.statSync(dest).size };
}

async function download(runtime, remote, local, dataDir) {
  const rel = remoteRel(remote);
  return downloadFrom(await connection(runtime, dataDir), rel, local);
}

const norm = (p) => (process.platform === "win32" ? path.resolve(p).toLowerCase() : path.resolve(p));
const isMain = !!process.argv[1] && norm(process.argv[1]) === norm(fileURLToPath(import.meta.url));
if (isMain) try {
  const [cmd, runtime, a, b] = positional(process.argv.slice(2));
  const dataDir = dataDirFrom(process.argv);
  if (!runtime || !a || !b) throw new KitError("USAGE", "Usage: colab-files.mjs upload|download --data <dir> <runtimes/id> <from> <to>");
  let out;
  if (cmd === "upload") out = await upload(runtime, a, b, dataDir);
  else if (cmd === "download") out = await download(runtime, a, b, dataDir);
  else throw new KitError("USAGE", "First argument must be upload or download.");
  process.stdout.write(JSON.stringify(out) + "\n");
} catch (e) {
  fail(e);
}
