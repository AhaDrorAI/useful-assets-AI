#!/usr/bin/env node
// Upload a local file to a Gemini Notebook as a source, through the REST
// upload endpoint (up to 200 MiB). The MCP tool upload_source takes only
// 4 MiB and needs the whole file in the chat as base64, so the kit uses this.
//
//   node notebook-upload.mjs --data <dir> <notebooks/id> <file> [display name]
//
// Prints the new source as JSON. Ingestion is asynchronous: poll with the
// MCP tool get_source until state is ACTIVE or FAILED.

import fs from "node:fs";
import path from "node:path";
import { dataDirFrom, fail, googleFetch, errorText, KitError } from "./lib/google-auth.mjs";

const MIME = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".odt": "application/vnd.oasis.opendocument.text",
  ".epub": "application/epub+zip",
  ".rtf": "application/rtf",
  ".hwp": "application/x-hwp",
  ".csv": "text/csv",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".markdown": "text/markdown",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
  ".opus": "audio/opus",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".3gp": "video/3gpp",
  ".3g2": "video/3gpp2",
};
const MAX = 200 * 1024 * 1024;

function positional(argv) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--data") { i++; continue; }
    out.push(argv[i]);
  }
  return out;
}

try {
  const [parent, file, displayName] = positional(process.argv.slice(2));
  const dataDir = dataDirFrom(process.argv);
  if (!/^notebooks\/[A-Za-z0-9._-]+$/.test(parent || "") || !file) {
    throw new KitError("USAGE", "Usage: notebook-upload.mjs --data <dir> <notebooks/id> <file> [display name]");
  }
  const ext = path.extname(file).toLowerCase();
  const mime = MIME[ext];
  if (!mime) {
    throw new KitError("TYPE", `Gemini Notebook does not accept ${ext || "files without an extension"}.`,
      "supported: PDF, DOCX, PPTX, ODT, EPUB, RTF, HWP, CSV, TXT, MD, audio, images, 3GP video (not MP4). Convert first, or add a transcript as text.");
  }
  const size = fs.statSync(file).size;
  if (size > MAX) throw new KitError("SIZE", `File is ${(size / 1048576).toFixed(0)} MiB; the limit is 200 MiB.`);
  const name = displayName || path.basename(file);
  const url = `https://notebook.googleapis.com/upload/v1/${parent}/sources:upload?uploadType=media&source.displayName=${encodeURIComponent(name.slice(0, 500))}`;
  const res = await googleFetch("notebook", url, {
    method: "POST",
    headers: { "Content-Type": mime },
    body: fs.readFileSync(file),
    dataDir,
    timeoutMs: 600000,
  });
  if (!res.ok) throw new KitError("API", `Upload failed (${await errorText(res)}).`);
  process.stdout.write(JSON.stringify(await res.json(), null, 2) + "\n");
} catch (e) {
  fail(e);
}
