import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { seedCollections, STAGING_SITE_ID } from "./staging-seed-data.mjs";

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

// Coworking Barcelona: replaces the staging hero placeholder and gives the pricing break its own
// coworking-specific message. Media is deliberately untouched.
const bandManifest = seedCollections
  .find(({ collectionId }) => collectionId === "CHPageSections")
  ?.items.find(({ key }) => key === "coworking-barcelona.band")?.data;
if (!bandManifest) throw new Error('Migration manifest has no CHPageSections item "coworking-barcelona.band".');

const targets = [
  {
    sectionKey: "coworking-barcelona.hero",
    componentKey: "coworking.hero",
    desired: {
      eyebrow: "Coworking @ Circles Barcelona",
      title: "Work Surrounded by Nature",
      subtitle: "See What Makes our Inspiring Coworking Spaces Perfect for Entrepreneurs and Innovators",
    },
    preserveMedia: true,
  },
  {
    sectionKey: "coworking-barcelona.band",
    componentKey: "coworking.band",
    desired: {
      title: bandManifest.title,
      body: bandManifest.body,
      primaryCtaLabel: bandManifest.primaryCtaLabel,
      primaryExternalUrl: bandManifest.primaryExternalUrl,
      primaryRouteKey: "",
      primaryRouteParam: "",
      primaryAnchor: "",
      secondaryCtaLabel: "",
      secondaryExternalUrl: "",
      secondaryRouteKey: "",
      secondaryRouteParam: "",
      secondaryAnchor: "",
    },
  },
];

const findSections = async () => {
  const items = await queryItems("CHPageSections");
  return targets.map((target) => {
    const matches = items.filter((item) => item.data?.sectionKey === target.sectionKey);
    if (matches.length !== 1) {
      throw new Error(`Migration blocked: expected one CHPageSections "${target.sectionKey}" item, found ${matches.length}.`);
    }
    const section = matches[0];
    if (section.data.componentKey !== target.componentKey) {
      throw new Error(`Migration blocked: "${target.sectionKey}" has componentKey "${section.data.componentKey}", expected "${target.componentKey}".`);
    }
    return { target, section };
  });
};

const entries = await findSections();
const plan = entries.map(({ target, section }) => {
  const changes = Object.entries(target.desired)
    .filter(([field, value]) => (section.data[field] ?? "") !== value)
    .map(([field, value]) => ({ field, from: section.data[field] ?? "", to: value }));
  return {
    sectionKey: target.sectionKey,
    action: changes.length ? "update" : "unchanged",
    changes,
    ...(target.preserveMedia
      ? { untouched: { image: Boolean(section.data.image), galleryCount: Array.isArray(section.data.gallery) ? section.data.gallery.length : 0 } }
      : {}),
  };
});

console.log(JSON.stringify({
  mode: apply ? "apply" : "dry-run",
  site: "approved-staging",
  collection: "CHPageSections",
  sections: plan,
}, null, 2));
if (!apply || plan.every(({ action }) => action === "unchanged")) process.exit(0);

for (const { target, section } of entries) {
  const changes = Object.entries(target.desired).some(([field, value]) => (section.data[field] ?? "") !== value);
  if (!changes) continue;
  await wixRequest("/wix-data/v2/items/update", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: "CHPageSections",
      dataItem: { id: section.id, data: { ...section.data, ...target.desired } },
    }),
  });
}

const verified = await findSections();
for (const { target, section } of verified) {
  const failed = Object.entries(target.desired).filter(([field, value]) => (section.data?.[field] ?? "") !== value).map(([field]) => field);
  if (failed.length) throw new Error(`Verification failed for ${target.sectionKey}: ${failed.join(", ")} not updated.`);
  if (target.preserveMedia) {
    const before = entries.find((entry) => entry.target.sectionKey === target.sectionKey)?.section;
    if (section.data?.image !== before?.data?.image) throw new Error("Verification failed: the hero image changed.");
  }
}
console.log("Applied and verified.");
