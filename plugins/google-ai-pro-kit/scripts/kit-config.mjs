#!/usr/bin/env node
// Store the kit's non-secret settings in <plugin data>/config.json.
//   node kit-config.mjs --data <dir> set-project <project-id>
//   node kit-config.mjs --data <dir> show
// The only setting today is the Google Cloud project used for quota and billing.

import { dataDirFrom, readKitConfig, writeKitConfig, fail, KitError } from "./lib/google-auth.mjs";

try {
  const dataDir = dataDirFrom(process.argv);
  const args = process.argv.slice(2).filter((a, i, all) => a !== "--data" && all[i - 1] !== "--data");
  const [cmd, value] = args;
  if (cmd === "set-project") {
    if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(value || "")) {
      throw new KitError("USAGE", `"${value}" is not a Google Cloud project ID (6-30 chars: lowercase letters, digits, hyphens).`);
    }
    process.stdout.write(JSON.stringify(writeKitConfig(dataDir, { project: value })) + "\n");
  } else if (cmd === "show") {
    process.stdout.write(JSON.stringify(readKitConfig(dataDir)) + "\n");
  } else {
    throw new KitError("USAGE", "Usage: kit-config.mjs --data <dir> set-project <id> | show");
  }
} catch (e) {
  fail(e);
}
