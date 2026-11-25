import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { STAGING_SITE_ID } from "./staging-seed-data.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));

if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: wix.config.json does not point to the approved staging site.");
}

const wixCli = join(repositoryRoot, "node_modules", ".bin", "wix");
const tokenResult = spawnSync(wixCli, ["token", "--site", wixConfig.siteId], {
  cwd: repositoryRoot,
  encoding: "utf8",
  env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
});
if (tokenResult.status !== 0) {
  throw new Error(`Unable to obtain a site-scoped Wix token: ${tokenResult.stderr.trim()}`);
}
const token = tokenResult.stdout.trim();
if (!token) throw new Error("The Wix CLI returned an empty access token.");

async function wixRequest(path, init = {}) {
  const response = await fetch(`https://www.wixapis.com${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: token,
      "wix-site-id": wixConfig.siteId,
      ...(init.headers ?? {}),
    },
  });
  const body = await response.text();
  const parsed = body ? JSON.parse(body) : {};
  if (!response.ok) {
    const error = new Error(`${response.status} ${response.statusText} from ${path}`);
    error.details = parsed;
    throw error;
  }
  return parsed;
}

async function queryItems(collectionId) {
  const response = await wixRequest("/wix-data/v2/items/query", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: collectionId,
      query: { paging: { limit: 1000, offset: 0 } },
    }),
  });
  return response.dataItems ?? [];
}

async function updateItem(collectionId, item) {
  return wixRequest("/wix-data/v2/items/update", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: collectionId,
      dataItem: { id: item.id, data: item.data },
    }),
  });
}

// Footer copyright: replaces the staging placeholder ("Circles House — Sandbox") with the final text.
const desiredTemplate = "© {year} Circles House · All rights reserved";
const settings = (await queryItems("CHSiteSettings")).filter((item) => item.data?.key === "global");
if (settings.length !== 1) throw new Error(`Migration blocked: expected one CHSiteSettings "global" item, found ${settings.length}.`);
const [global] = settings;
const current = global.data?.copyrightTemplate ?? "";

const plan = {
  mode: apply ? "apply" : "dry-run",
  site: "approved-staging",
  collection: "CHSiteSettings",
  key: "global",
  field: "copyrightTemplate",
  from: current,
  to: desiredTemplate,
  action: current === desiredTemplate ? "unchanged" : "update",
};
console.log(JSON.stringify(plan, null, 2));
if (!apply || plan.action === "unchanged") process.exit(0);

await updateItem("CHSiteSettings", { ...global, data: { ...global.data, copyrightTemplate: desiredTemplate } });
const [verified] = (await queryItems("CHSiteSettings")).filter((item) => item.data?.key === "global");
if (verified?.data?.copyrightTemplate !== desiredTemplate) throw new Error("Verification failed: copyrightTemplate was not updated.");
console.log("Applied and verified.");
