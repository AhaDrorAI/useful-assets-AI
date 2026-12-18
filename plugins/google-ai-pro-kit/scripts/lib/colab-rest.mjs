// Thin client for the Colab REST API (v1beta), used by hooks and helper
// scripts that run outside the MCP connection. Same sign-in as the MCP server.

import { googleFetch, errorText, KitError } from "./google-auth.mjs";

export const COLAB_API = "https://colaboratory.googleapis.com/v1beta";

function checkName(name) {
  if (!/^runtimes\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name || "")) {
    throw new KitError("USAGE", `Not a runtime name: "${name}". Expected runtimes/<id>.`);
  }
}

export async function listRuntimes({ dataDir, fetchImpl } = {}) {
  const out = [];
  let pageToken = "";
  for (let i = 0; i < 20; i++) {
    const url = `${COLAB_API}/runtimes${pageToken ? `?pageToken=${encodeURIComponent(pageToken)}` : ""}`;
    const res = await googleFetch("colab", url, { dataDir, fetchImpl });
    if (!res.ok) throw new KitError("API", `Listing Colab runtimes failed (${await errorText(res)}).`);
    const j = await res.json();
    out.push(...(j.runtimes || []));
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  return out;
}

export async function getRuntime(name, { dataDir, fetchImpl } = {}) {
  checkName(name);
  const res = await googleFetch("colab", `${COLAB_API}/${name}`, { dataDir, fetchImpl });
  if (!res.ok) throw new KitError("API", `Reading ${name} failed (${await errorText(res)}).`);
  return res.json();
}

/** Delete one runtime. Resolves to "deleted" or "gone" (already absent). */
export async function deleteRuntime(name, { dataDir, fetchImpl, timeoutMs = 25000 } = {}) {
  checkName(name);
  const res = await googleFetch("colab", `${COLAB_API}/${name}`, { method: "DELETE", dataDir, fetchImpl, timeoutMs });
  if (res.ok) return "deleted";
  if (res.status === 404) return "gone";
  throw new KitError("API", `Deleting ${name} failed (${await errorText(res)}).`);
}

export async function getSubscription({ dataDir, fetchImpl } = {}) {
  const res = await googleFetch("colab", `${COLAB_API}/subscription`, { dataDir, fetchImpl });
  if (!res.ok) throw new KitError("API", `Reading the Colab subscription failed (${await errorText(res)}).`);
  return res.json();
}
