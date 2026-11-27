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

// Coworking Barcelona hero: replaces the staging placeholder ("Sandbox" / "Coworking Barcelona", no
// subtitle) with the approved copy from Figma "Coworking - Barcelona" (868:6387, 868:6388, 868:6389).
// Image and gallery are left untouched: editors manage the hero photos in CHPageSections.gallery.
const sectionKey = "coworking-barcelona.hero";
const desired = {
  eyebrow: "Coworking @ Circles Barcelona",
  title: "Work Surrounded by Nature",
  subtitle: "See What Makes our Inspiring Coworking Spaces Perfect for Entrepreneurs and Innovators",
};

const findSection = async () => {
  const matches = (await queryItems("CHPageSections")).filter((item) => item.data?.sectionKey === sectionKey);
  if (matches.length !== 1) throw new Error(`Migration blocked: expected one CHPageSections "${sectionKey}" item, found ${matches.length}.`);
  return matches[0];
};

const section = await findSection();
if (section.data.componentKey !== "coworking.hero") {
  throw new Error(`Migration blocked: "${sectionKey}" has componentKey "${section.data.componentKey}", expected "coworking.hero".`);
}

const changes = Object.entries(desired)
  .filter(([field, value]) => (section.data[field] ?? "") !== value)
  .map(([field, value]) => ({ field, from: section.data[field] ?? "", to: value }));
const galleryCount = Array.isArray(section.data.gallery) ? section.data.gallery.length : 0;

console.log(JSON.stringify({
  mode: apply ? "apply" : "dry-run",
  site: "approved-staging",
  collection: "CHPageSections",
  sectionKey,
  action: changes.length ? "update" : "unchanged",
  changes,
  untouched: { image: Boolean(section.data.image), galleryCount },
}, null, 2));
if (!apply || changes.length === 0) process.exit(0);

await wixRequest("/wix-data/v2/items/update", {
  method: "POST",
  body: JSON.stringify({
    dataCollectionId: "CHPageSections",
    dataItem: { id: section.id, data: { ...section.data, ...desired } },
  }),
});

const verified = await findSection();
const failed = Object.entries(desired).filter(([field, value]) => verified.data?.[field] !== value).map(([field]) => field);
if (failed.length) throw new Error(`Verification failed: ${failed.join(", ")} not updated.`);
if (verified.data?.image !== section.data.image) throw new Error("Verification failed: the hero image changed.");
console.log("Applied and verified.");
