import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { seedCollections, STAGING_SITE_ID } from "./staging-seed-data.mjs";

// Aligns selected CHPageSections fields with the seed manifest. Only the fields listed per section
// change; everything else on the item is kept. Dry run by default; pass --apply to write.
//   rooms.intro: Figma "Book a stay" (868:5979) eyebrow, two-line title and no body.
//   team.intro:  "Meet the team" button scrolling to the team grid (#team-members).
const MANAGED = {
  "rooms.intro": ["eyebrow", "title", "body"],
  "team.intro": ["primaryCtaLabel", "primaryRouteKey", "primaryAnchor"],
};
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const manifestSections = seedCollections.find(({ collectionId }) => collectionId === "CHPageSections")?.items ?? [];
const desiredBySection = Object.fromEntries(Object.entries(MANAGED).map(([sectionKey, fields]) => {
  const data = manifestSections.find(({ key }) => key === sectionKey)?.data;
  if (!data) throw new Error(`Migration manifest has no CHPageSections item "${sectionKey}".`);
  return [sectionKey, Object.fromEntries(fields.map((field) => [field, data[field] ?? ""]))];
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
  body: JSON.stringify({ dataCollectionId: "CHPageSections", query: { paging: { limit: 1000, offset: 0 } } }),
});
let pending = 0;
for (const [sectionKey, desired] of Object.entries(desiredBySection)) {
  const section = dataItems.find(({ data }) => data?.sectionKey === sectionKey);
  if (!section?.id) throw new Error(`Migration blocked: CHPageSections item "${sectionKey}" does not exist.`);
  const diff = Object.fromEntries(Object.entries(desired).filter(([field, value]) => (section.data[field] ?? "") !== value));
  if (Object.keys(diff).length === 0) {
    console.log(`CHPageSections:${sectionKey} already up to date.`);
    continue;
  }
  pending += 1;
  const before = Object.fromEntries(Object.keys(diff).map((field) => [field, section.data[field]]));
  console.log(`${apply ? "update" : "would update"} CHPageSections:${sectionKey}`, before, "->", diff);
  if (apply) {
    // Wix Data update replaces the item, so send every existing field with only the managed ones changed.
    await wixRequest("/wix-data/v2/items/update", {
      method: "POST",
      body: JSON.stringify({ dataCollectionId: "CHPageSections", dataItem: { id: section.id, data: { ...section.data, ...diff } } }),
    });
  }
}
if (pending > 0) console.log(apply ? "Applied." : "Dry run only. Re-run with --apply to write these changes.");
