// Shared Google sign-in for google-ai-pro-kit. No dependencies; Node 18+.
//
// What it does: reads the Application Default Credentials (ADC) file that
// `gcloud auth application-default login` writes, and trades its refresh token
// for a short-lived access token at Google's token endpoint.
//
// What it never does: write a token to disk, print a token, or put a token in
// a URL. The refresh token stays in gcloud's own file. Callers get the access
// token in memory only.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";

export const SCOPE = {
  colab: "https://www.googleapis.com/auth/colaboratory",
  notebook: "https://www.googleapis.com/auth/notebook",
  cloud: "https://www.googleapis.com/auth/cloud-platform",
  email: "https://www.googleapis.com/auth/userinfo.email",
};

// One login covers both MCP servers. gcloud insists on openid + cloud-platform.
export const LOGIN_SCOPES = ["openid", SCOPE.email, SCOPE.cloud, SCOPE.colab, SCOPE.notebook];
export const LOGIN_COMMAND =
  "gcloud auth application-default login --scopes=" + LOGIN_SCOPES.join(",");

export const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ADC_FILE = "application_default_credentials.json";

export class KitError extends Error {
  constructor(code, message, hint) {
    super(message + (hint ? `\n  Fix: ${hint}` : ""));
    this.code = code;
    this.hint = hint;
  }
}

/** Where gcloud keeps ADC on this machine. */
export function adcPath(env = process.env, platform = process.platform) {
  if (env.GOOGLE_APPLICATION_CREDENTIALS) return env.GOOGLE_APPLICATION_CREDENTIALS;
  if (env.CLOUDSDK_CONFIG) return path.join(env.CLOUDSDK_CONFIG, ADC_FILE);
  if (platform === "win32") {
    const appData = env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    return path.join(appData, "gcloud", ADC_FILE);
  }
  return path.join(os.homedir(), ".config", "gcloud", ADC_FILE);
}

export function readAdc(file = adcPath()) {
  let raw;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch {
    throw new KitError(
      "NO_ADC",
      `No Google sign-in found (looked for ${file}).`,
      `run /google-ai-pro-kit:kit-setup, or in your own terminal: ${LOGIN_COMMAND}`,
    );
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new KitError("BAD_ADC", `The Google sign-in file is not valid JSON (${file}).`, `run again: ${LOGIN_COMMAND}`);
  }
}

/** Resolve the plugin's data folder: --data flag, then env, then null. */
export function dataDirFrom(argv = process.argv, env = process.env) {
  const i = argv.indexOf("--data");
  if (i !== -1 && argv[i + 1]) return argv[i + 1];
  return env.CLAUDE_PLUGIN_DATA || null;
}

export function readKitConfig(dataDir) {
  if (!dataDir) return {};
  try {
    return JSON.parse(fs.readFileSync(path.join(dataDir, "config.json"), "utf8"));
  } catch {
    return {};
  }
}

export function writeKitConfig(dataDir, patch) {
  if (!dataDir) throw new KitError("NO_DATA_DIR", "No plugin data folder given.", "pass --data \"${CLAUDE_PLUGIN_DATA}\"");
  fs.mkdirSync(dataDir, { recursive: true });
  const next = { ...readKitConfig(dataDir), ...patch };
  writeJsonAtomic(path.join(dataDir, "config.json"), next);
  return next;
}

export function writeJsonAtomic(file, value) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, file);
}

/** The Google Cloud project that quota and billing count against. */
export function quotaProject(adc, config) {
  return (config && config.project) || (adc && adc.quota_project_id) || null;
}

/**
 * Mint an access token. Returns { token, scopes } where scopes is a Set, or
 * null when the credential type does not report scopes.
 */
export async function getAccessToken({ adc, fetchImpl = fetch, tokenUrl = TOKEN_URL, timeoutMs = 8000 } = {}) {
  adc = adc || readAdc();
  if (adc.type === "authorized_user") {
    for (const k of ["client_id", "client_secret", "refresh_token"]) {
      if (!adc[k]) throw new KitError("BAD_ADC", `The Google sign-in file lacks "${k}".`, `run again: ${LOGIN_COMMAND}`);
    }
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: adc.client_id,
      client_secret: adc.client_secret,
      refresh_token: adc.refresh_token,
    });
    let res;
    try {
      res = await fetchImpl(tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      throw new KitError("NETWORK", `Could not reach Google's sign-in service (${e.name}).`, "check your internet connection or proxy");
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.access_token) {
      if (json.error === "invalid_grant" || json.error === "invalid_rapt") {
        throw new KitError("REAUTH", "Your Google sign-in has expired or was revoked.", `in your own terminal: ${LOGIN_COMMAND}`);
      }
      throw new KitError("TOKEN", `Google refused the sign-in (HTTP ${res.status}, ${json.error || "no error code"}).`, `run again: ${LOGIN_COMMAND}`);
    }
    const scopes = typeof json.scope === "string" ? new Set(json.scope.split(/\s+/).filter(Boolean)) : null;
    return { token: json.access_token, scopes };
  }

  // Other ADC types (service account, external account): let gcloud mint it.
  try {
    const token = execSync("gcloud auth application-default print-access-token", {
      timeout: timeoutMs,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      encoding: "utf8",
    }).trim();
    if (!token) throw new Error("empty");
    return { token, scopes: null };
  } catch {
    throw new KitError("TOKEN", `Could not get a token for ADC type "${adc.type}".`, `sign in as your own Google account: ${LOGIN_COMMAND}`);
  }
}

export function requireScope(scopes, needed) {
  if (!scopes) return; // unknown: let the server decide
  if (!scopes.has(needed)) {
    throw new KitError(
      "SCOPE",
      `Your Google sign-in lacks the permission ${needed}.`,
      `sign in again with all kit permissions, in your own terminal: ${LOGIN_COMMAND}`,
    );
  }
}

/** Headers for a Google API call: bearer token + quota project. */
export async function googleHeaders(server, { dataDir, fetchImpl, tokenUrl, adc } = {}) {
  const needed = SCOPE[server];
  if (!needed) throw new KitError("USAGE", `Unknown server "${server}". Use colab or notebook.`);
  adc = adc || readAdc();
  const project = quotaProject(adc, readKitConfig(dataDir));
  if (!project) {
    throw new KitError(
      "NO_PROJECT",
      "No Google Cloud project is set for quota and billing.",
      "run /google-ai-pro-kit:kit-setup, or in your own terminal: gcloud auth application-default set-quota-project YOUR_PROJECT_ID",
    );
  }
  const { token, scopes } = await getAccessToken({ adc, fetchImpl, tokenUrl });
  requireScope(scopes, needed);
  return { Authorization: `Bearer ${token}`, "x-goog-user-project": project };
}

/** fetch() with kit headers and a timeout. Never logs the token. */
export async function googleFetch(server, url, { method = "GET", headers = {}, body, dataDir, timeoutMs = 30000, fetchImpl = fetch } = {}) {
  const auth = await googleHeaders(server, { dataDir, fetchImpl });
  return fetchImpl(url, {
    method,
    headers: { ...auth, ...headers },
    body,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

/** Read Google's JSON error message without echoing request details. */
export async function errorText(res) {
  const j = await res.json().catch(() => null);
  const msg = j && j.error && (j.error.message || j.error.status);
  return `HTTP ${res.status}${msg ? `: ${msg}` : ""}`;
}

export function fail(e) {
  process.stderr.write(`google-ai-pro-kit: ${e && e.message ? e.message : String(e)}\n`);
  process.exit(e && e.code === "USAGE" ? 2 : 1);
}
