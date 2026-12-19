#!/usr/bin/env node
// Project chores for kit-setup, done with the kit's own sign-in (gcloud ADC),
// so the gcloud command line does not need a second `gcloud auth login`.
//   node kit-project.mjs list                          active projects this account can see
//   node kit-project.mjs enable <project-id> [api...]  switch on APIs (default: Colab + Notebook)
// Prints JSON. Never prints a token.

import { readAdc, getAccessToken, fail, KitError } from "./lib/google-auth.mjs";

const DEFAULT_APIS = ["colaboratory.googleapis.com", "notebook.googleapis.com"];
const PROJECT_RE = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;

async function call(url, { token, project, method = "GET", body } = {}) {
  const headers = { Authorization: `Bearer ${token}` };
  if (project) headers["x-goog-user-project"] = project;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (json.error && (json.error.message || json.error.status)) || `HTTP ${res.status}`;
    throw new KitError("API", `Google refused (${msg}).`,
      "if this keeps failing, sign the gcloud command line in too (`gcloud auth login`, same account) and use the gcloud commands in the kit-setup skill instead");
  }
  return json;
}

try {
  const [cmd, project, ...apis] = process.argv.slice(2);
  const adc = readAdc();
  const { token } = await getAccessToken({ adc });

  if (cmd === "list") {
    const out = [];
    let pageToken = "";
    for (let i = 0; i < 10; i++) {
      const q = new URLSearchParams({ filter: "lifecycleState:ACTIVE", pageSize: "200" });
      if (pageToken) q.set("pageToken", pageToken);
      const j = await call(`https://cloudresourcemanager.googleapis.com/v1/projects?${q}`, { token, project: adc.quota_project_id });
      for (const p of j.projects || []) out.push({ projectId: p.projectId, name: p.name });
      if (!j.nextPageToken) break;
      pageToken = j.nextPageToken;
    }
    process.stdout.write(JSON.stringify({ projects: out }, null, 2) + "\n");
  } else if (cmd === "enable") {
    if (!PROJECT_RE.test(project || "")) throw new KitError("USAGE", `"${project}" is not a Google Cloud project ID.`);
    const ids = apis.length ? apis : DEFAULT_APIS;
    let op = await call(`https://serviceusage.googleapis.com/v1/projects/${project}/services:batchEnable`, {
      token, project, method: "POST", body: { serviceIds: ids },
    });
    for (let i = 0; i < 30 && op.name && !op.done; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      op = await call(`https://serviceusage.googleapis.com/v1/${op.name}`, { token, project });
    }
    if (op.error) throw new KitError("API", `Enabling failed (${op.error.message || op.error.code}).`);
    process.stdout.write(JSON.stringify({ project, enabled: ids, done: op.done !== false }, null, 2) + "\n");
  } else {
    throw new KitError("USAGE", "Usage: kit-project.mjs list | enable <project-id> [api ...]");
  }
} catch (e) {
  fail(e);
}
