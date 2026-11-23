import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { seedCollections, STAGING_SITE_ID } from "./staging-seed-data.mjs";

// Aligns the Rooms page intro copy with Figma "Book a stay" (868:5979). Only the eyebrow, title and
// body of CHPageSections "rooms.intro" change. Dry run by default; pass --apply to write.
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const manifest = seedCollections.find(({ collectionId }) => collectionId === "CHPageSections")?.items
  .find(({ key }) => key === "rooms.intro")?.data;
if (!manifest) throw new Error('Migration manifest has no CHPageSections item "rooms.intro".');
const desired = { eyebrow: manifest.eyebrow, title: manifest.title, body: manifest.body ?? "" };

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
  body: JSON.stringify({ dataCollectionId: "CHPageSections", query: { paging: { limit: 1000, offset: 0 } } }),
});
const section = dataItems.find(({ data }) => data?.sectionKey === "rooms.intro");
if (!section?.id) throw new Error('Migration blocked: CHPageSections item "rooms.intro" does not exist.');

const diff = Object.fromEntries(Object.entries(desired).filter(([field, value]) => (section.data[field] ?? "") !== value));
if (Object.keys(diff).length === 0) {
  console.log("CHPageSections:rooms.intro already up to date.");
} else {
  const before = Object.fromEntries(Object.keys(diff).map((field) => [field, section.data[field]]));
  console.log(`${apply ? "update" : "would update"} CHPageSections:rooms.intro`, before, "->", diff);
  if (apply) {
    // Wix Data update replaces the item, so send every existing field with only these three changed.
    await wixRequest("/wix-data/v2/items/update", {
      method: "POST",
      body: JSON.stringify({ dataCollectionId: "CHPageSections", dataItem: { id: section.id, data: { ...section.data, ...diff } } }),
    });
    console.log("Applied.");
  } else {
    console.log("Dry run only. Re-run with --apply to write these changes.");
  }
}
