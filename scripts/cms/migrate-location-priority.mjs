import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { seedCollections, STAGING_SITE_ID } from "./staging-seed-data.mjs";

// Marks Andorra as Coming soon and makes Barcelona the default first location.
// Dry run by default; pass --apply to write. Only the status and order fields are changed.
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const manifestLocations = seedCollections.find(({ collectionId }) => collectionId === "CHLocations")?.items ?? [];
const MANAGED_FIELDS = ["status", "sortOrder", "homeSortOrder"];
const desired = Object.fromEntries(["barcelona", "andorra"].map((slug) => {
  const data = manifestLocations.find(({ key }) => key === slug)?.data;
  if (!data) throw new Error(`Migration manifest has no CHLocations item "${slug}".`);
  return [slug, Object.fromEntries(MANAGED_FIELDS.map((field) => [field, data[field]]))];
}));

const wixCli = join(repositoryRoot, "node_modules", ".bin", "wix");
const tokenResult = spawnSync(wixCli, ["token", "--site", wixConfig.siteId], {
  cwd: repositoryRoot,
  encoding: "utf8",
  env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
});
if (tokenResult?.error) throw new Error(`Unable to start the Wix CLI: ${tokenResult.error.message}`);
if (tokenResult.status !== 0) throw new Error(`Unable to obtain a site-scoped Wix token: ${tokenResult.stderr.trim()}`);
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
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} from ${path}: ${body}`);
  return body ? JSON.parse(body) : {};
}

const { dataItems = [] } = await wixRequest("/wix-data/v2/items/query", {
  method: "POST",
  body: JSON.stringify({ dataCollectionId: "CHLocations", query: { paging: { limit: 100, offset: 0 } } }),
});

const changes = [];
for (const [slug, fields] of Object.entries(desired)) {
  const item = dataItems.find(({ data }) => data?.slug === slug);
  if (!item?.id) throw new Error(`Migration blocked: CHLocations item "${slug}" does not exist.`);
  const diff = Object.fromEntries(Object.entries(fields).filter(([field, value]) => item.data[field] !== value));
  if (Object.keys(diff).length === 0) continue;
  changes.push({ slug, item, diff, before: Object.fromEntries(Object.keys(diff).map((field) => [field, item.data[field]])) });
}

for (const { slug, before, diff } of changes) console.log(`${apply ? "update" : "would update"} CHLocations:${slug}`, before, "->", diff);
if (changes.length === 0) console.log("CHLocations already up to date.");

if (apply) {
  for (const { item, diff } of changes) {
    // Wix Data update replaces the item, so send every existing field with only the managed ones changed.
    await wixRequest("/wix-data/v2/items/update", {
      method: "POST",
      body: JSON.stringify({ dataCollectionId: "CHLocations", dataItem: { id: item.id, data: { ...item.data, ...diff } } }),
    });
  }
  console.log(`Applied ${changes.length} CHLocations update(s).`);
} else if (changes.length > 0) {
  console.log("Dry run only. Re-run with --apply to write these changes.");
}
