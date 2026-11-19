import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { galleryImage, STAGING_SITE_ID } from "./staging-seed-data.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const targetKeys = [
  "home.introduction",
  "home.memberships",
  "memberships.hub",
  "what-is-circles.manifesto",
];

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

async function querySections() {
  const response = await wixRequest("/wix-data/v2/items/query", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: "CHPageSections",
      query: { paging: { limit: 1000, offset: 0 } },
    }),
  });
  return response.dataItems ?? [];
}

function mediaSource(media) {
  if (typeof media === "string") return media;
  if (media && typeof media === "object" && typeof media.src === "string") return media.src;
  throw new Error("Migration blocked: gallery contains an unsupported media value.");
}

function normalizeGallery(gallery) {
  if (!Array.isArray(gallery) || gallery.length === 0) {
    throw new Error("Migration blocked: target section has no gallery media.");
  }
  return gallery.map((media) => {
    if (media && typeof media === "object" && media.type === "image" && typeof media.src === "string") {
      return media;
    }
    return galleryImage(mediaSource(media));
  });
}

const collections = await wixRequest("/wix-data/v2/collections?paging.limit=1000");
const sectionCollection = (collections.collections ?? []).find(({ id }) => id === "CHPageSections");
const galleryField = sectionCollection?.fields?.find(({ key }) => key === "gallery");
if (galleryField?.type !== "MEDIA_GALLERY") {
  throw new Error(`Migration blocked: CHPageSections.gallery is ${galleryField?.type ?? "missing"}, expected MEDIA_GALLERY.`);
}

const sections = await querySections();
const targets = targetKeys.map((sectionKey) => {
  const item = sections.find((candidate) => candidate.data?.sectionKey === sectionKey);
  if (!item) throw new Error(`Migration blocked: missing CHPageSections record ${sectionKey}.`);
  const gallery = normalizeGallery(item.data?.gallery);
  const before = item.data.gallery.map(mediaSource);
  const after = gallery.map(mediaSource);
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error(`Migration blocked: normalization changed gallery order for ${sectionKey}.`);
  }
  return { item, gallery };
});

const updates = targets.map(({ item, gallery }) => ({
  sectionKey: item.data.sectionKey,
  mediaCount: gallery.length,
  action: item.data.gallery.every((media) => media && typeof media === "object" && media.type === "image" && typeof media.src === "string")
    ? "unchanged"
    : "normalize",
}));
console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", site: "approved-staging", updates }, null, 2));
if (!apply) process.exit(0);

for (const { item, gallery } of targets) {
  if (item.data.gallery.every((media) => media && typeof media === "object" && media.type === "image" && typeof media.src === "string")) continue;
  await wixRequest("/wix-data/v2/items/update", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: "CHPageSections",
      dataItem: { id: item.id, data: { ...item.data, gallery } },
    }),
  });
}

const verified = await querySections();
const verification = targetKeys.map((sectionKey) => {
  const item = verified.find((candidate) => candidate.data?.sectionKey === sectionKey);
  const gallery = item?.data?.gallery;
  return {
    sectionKey,
    mediaCount: Array.isArray(gallery) ? gallery.length : 0,
    passed: Array.isArray(gallery) && gallery.length > 0 && gallery.every(
      (media) => media && typeof media === "object" && media.type === "image" && typeof media.src === "string",
    ),
  };
});
const passed = verification.every(({ passed: itemPassed }) => itemPassed);
console.log(JSON.stringify({ verification: passed ? "passed" : "failed", items: verification }, null, 2));
if (!passed) throw new Error("Post-migration verification failed.");
