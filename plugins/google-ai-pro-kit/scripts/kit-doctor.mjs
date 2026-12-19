#!/usr/bin/env node
// Checks every part of the kit and says what to fix. Read-only: it creates,
// deletes and spends nothing. Never prints a token or key.
//   node kit-doctor.mjs --data <plugin data dir> [--json] [--quick]
// --quick skips the slow gcloud and gemini-api process checks.

import { execFileSync, execSync } from "node:child_process";
import {
  adcPath, readAdc, readKitConfig, quotaProject, getAccessToken, dataDirFrom,
  SCOPE, LOGIN_COMMAND,
} from "./lib/google-auth.mjs";
import { readLedger } from "./lib/ledger.mjs";

const dataDir = dataDirFrom(process.argv);
const asJson = process.argv.includes("--json");
const quick = process.argv.includes("--quick");
const checks = [];
const add = (id, ok, detail, fix) => checks.push({ id, ok, detail, ...(fix ? { fix } : {}) });

function run(cmd, args, timeout = 20000) {
  try {
    return execFileSync(cmd, args, { timeout, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], windowsHide: true }).trim();
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "EINVAL") {
      // Windows .cmd shims (gcloud.cmd) need a shell.
      try {
        return execSync([cmd, ...args].join(" "), { timeout, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], windowsHide: true }).trim();
      } catch { return null; }
    }
    return null;
  }
}

async function call(url, token, project, timeoutMs = 15000) {
  const headers = { Authorization: `Bearer ${token}` };
  if (project) headers["x-goog-user-project"] = project;
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  } catch (e) {
    return { status: 0, body: { error: { message: e.name } } };
  }
}
const msg = (r) => (r.body && r.body.error && (r.body.error.message || r.body.error.status)) || `HTTP ${r.status}`;

// 1. Node
const major = Number(process.versions.node.split(".")[0]);
add("node", major >= 18, `Node.js ${process.versions.node}`, major >= 18 ? null : "install Node.js 18 or newer from nodejs.org");

// 2. gcloud (needed for sign-in and enabling APIs, not for daily use)
if (!quick) {
  const v = run("gcloud", ["--version"], 30000);
  add("gcloud", !!v, v ? v.split("\n")[0] : "gcloud not found on PATH",
    v ? null : "install the Google Cloud CLI: https://cloud.google.com/sdk/docs/install (Windows installer), then open a new terminal");
}

// 3-5. Sign-in, scopes, project
let token = null, scopes = null, project = null;
try {
  const adc = readAdc();
  add("google-signin-file", true, `found (${adc.type || "unknown type"}) at ${adcPath()}`);
  project = quotaProject(adc, readKitConfig(dataDir));
  add("quota-project", !!project, project ? project : "not set",
    project ? null : "kit-setup step 4 (kit-config.mjs set-project YOUR_PROJECT_ID)");
  const t = await getAccessToken({ adc });
  token = t.token;
  scopes = t.scopes;
  add("google-token", true, "sign-in works (token minted in memory, not stored)");
  if (scopes) {
    const missing = [SCOPE.colab, SCOPE.notebook, SCOPE.cloud].filter((s) => !scopes.has(s));
    add("google-scopes", missing.length === 0,
      missing.length ? `missing: ${missing.map((s) => s.split("/").pop()).join(", ")}` : "colaboratory, notebook, cloud-platform granted",
      missing.length ? `in your own terminal: ${LOGIN_COMMAND}` : null);
  } else {
    add("google-scopes", null, "this credential type does not report scopes; the API calls below are the real test");
  }
} catch (e) {
  add(e.code === "NO_ADC" ? "google-signin-file" : "google-token", false, e.message.split("\n")[0], e.hint);
}

// 6. APIs enabled on the project
if (token && project) {
  for (const svc of ["colaboratory.googleapis.com", "notebook.googleapis.com"]) {
    const r = await call(`https://serviceusage.googleapis.com/v1/projects/${project}/services/${svc}`, token, project);
    const on = r.status === 200 && r.body.state === "ENABLED";
    add(`api:${svc}`, r.status === 200 ? on : null, r.status === 200 ? (r.body.state || "unknown") : `could not check (${msg(r)})`,
      on ? null : `gcloud services enable ${svc} --project ${project}`);
  }
}

// 7-8. Colab
if (token && project) {
  const sub = await call("https://colaboratory.googleapis.com/v1beta/subscription", token, project);
  add("colab", sub.status === 200, sub.status === 200 ? `reachable; subscription: ${JSON.stringify(sub.body)}` : msg(sub),
    sub.status === 200 ? null : "check the colaboratory scope, the API, and that this account has Colab access");
  if (sub.status === 200) {
    const rt = await call("https://colaboratory.googleapis.com/v1beta/runtimes", token, project);
    if (rt.status === 200) {
      const live = rt.body.runtimes || [];
      const kit = new Set(readLedger(dataDir).runtimes.map((r) => r.name));
      const kitLive = live.filter((r) => kit.has(r.name)).length;
      add("colab-runtimes", live.length === 0 ? true : null,
        live.length === 0 ? "no runtimes running" : `${live.length} running (${kitLive} created by the kit), each one uses compute units`,
        live.length ? "run /google-ai-pro-kit:colab-cleanup if you are not using them" : null);
    }
  }
}

// 9. Notebook
if (token && project) {
  const nb = await call("https://notebook.googleapis.com/v1/notebooks?pageSize=1", token, project);
  let fix = null;
  if (nb.status === 404) fix = "sign in once at https://notebook.google.com with this Google account";
  else if (nb.status === 403 && /WORKSPACE/i.test(JSON.stringify(nb.body))) fix = "the Notebook API works only with personal Google accounts, not Workspace accounts";
  else if (nb.status !== 200) fix = "check the notebook scope and that notebook.googleapis.com is enabled";
  add("notebook", nb.status === 200, nb.status === 200 ? "reachable" : msg(nb), fix);
}

// 10. Gemini API CLI
if (!quick) {
  const ver = run("gemini-api", ["--version"]);
  add("gemini-api-cli", !!ver, ver || "not found on PATH",
    ver ? null : "Windows PowerShell: $env:GEMINI_VERSION=\"v0.8.0\"; iwr -useb https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.ps1 | iex   (see the kit-setup skill)");
  if (ver) {
    const src = run("gemini-api", ["whoami", "-o", "json", "--jq", '.credentials["api-key"].source']);
    const ok = !!src && !/unset/.test(src);
    add("gemini-api-key", ok, ok ? `stored (source: ${src.replace(/"/g, "")})` : "no key stored",
      ok ? null : "in your own terminal (not in chat): gemini-api auth login");
    if (ok) {
      add("gemini-key-project", null, `cannot be checked automatically: make sure the stored key belongs to ${project || "the kit's project"}`,
        "aistudio.google.com/api-keys lists the project of each key; if it is another project, run gemini-api auth login in your own terminal and pick a key from the kit's project");
    }
  }
}

// 11. Ledger
const ledger = readLedger(dataDir);
add("colab-ledger", ledger.runtimes.length === 0 ? true : null,
  ledger.runtimes.length ? `${ledger.runtimes.length} kit-created runtime(s) on record: ${ledger.runtimes.map((r) => r.name).join(", ")}` : "empty",
  ledger.runtimes.length ? "run /google-ai-pro-kit:colab-cleanup" : null);

if (asJson) {
  process.stdout.write(JSON.stringify({ checks }, null, 2) + "\n");
} else {
  for (const c of checks) {
    const mark = c.ok === true ? "OK  " : c.ok === false ? "FAIL" : "NOTE";
    process.stdout.write(`${mark}  ${c.id}: ${c.detail}\n${c.fix ? `      fix: ${c.fix}\n` : ""}`);
  }
}
process.exit(checks.some((c) => c.ok === false) ? 1 : 0);
