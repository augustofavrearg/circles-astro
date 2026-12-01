import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { seedCollections, STAGING_SITE_ID } from "./staging-seed-data.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const spaceManifest = seedCollections
  .find(({ collectionId }) => collectionId === "CHSpaces")
  ?.items.find(({ key }) => key === "barcelona-coworking");
if (!spaceManifest) throw new Error('Migration manifest has no CHSpaces item "barcelona-coworking".');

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
  const parsed = body ? JSON.parse(body) : {};
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} from ${path}: ${body}`);
  return parsed;
}

async function queryItems(dataCollectionId) {
  const response = await wixRequest("/wix-data/v2/items/query", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId, query: { paging: { limit: 1000, offset: 0 } } }),
  });
  return response.dataItems ?? [];
}

const withoutSystemFields = (data = {}) =>
  Object.fromEntries(Object.entries(data).filter(([key]) => !key.startsWith("_")));
const same = (left, right) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);

const [spaces, locations, sections, amenities] = await Promise.all([
  queryItems("CHSpaces"),
  queryItems("CHLocations"),
  queryItems("CHPageSections"),
  queryItems("CHAmenities"),
]);
const location = locations.find((item) => item.data?.slug === "barcelona");
const hero = sections.find((item) => item.data?.sectionKey === "coworking-barcelona.hero");
if (!location?.id) throw new Error('Migration blocked: CHLocations item "barcelona" does not exist.');
if (!hero?.id || !hero.data?.image) {
  throw new Error('Migration blocked: CHPageSections item "coworking-barcelona.hero" has no image to reuse.');
}

const existing = spaces.find((item) => item.data?.slug === spaceManifest.key);
const desired = {
  ...withoutSystemFields(existing?.data),
  ...spaceManifest.data,
  location: location.id,
  image: hero.data.image,
  gallery: Array.isArray(hero.data.gallery) ? hero.data.gallery : [],
};
const managedFields = [
  "slug",
  "location",
  "spaceType",
  "accessScopes",
  "categoryLabel",
  "title",
  "description",
  "accessLabel",
  "status",
  "featuredHome",
  "published",
  "sortOrder",
  "image",
  "gallery",
];
const changes = managedFields
  .filter((field) => !same(existing?.data?.[field], desired[field]))
  .map((field) => ({ field, from: existing?.data?.[field] ?? null, to: desired[field] }));
const amenityKeys = spaceManifest.multiReferences?.amenities ?? [];
const amenityIds = amenityKeys.map((key) => {
  const amenity = amenities.find((item) => item.data?.amenityKey === key);
  if (!amenity?.id) throw new Error(`Migration blocked: CHAmenities item "${key}" does not exist.`);
  return amenity.id;
});

console.log(JSON.stringify({
  mode: apply ? "apply" : "dry-run",
  site: "approved-staging",
  collection: "CHSpaces",
  slug: spaceManifest.key,
  action: existing ? (changes.length ? "update" : "unchanged") : "create",
  changes,
  media: { image: true, galleryCount: desired.gallery.length, source: "coworking-barcelona.hero" },
  amenities: amenityKeys,
}, null, 2));
if (!apply) process.exit(0);

let spaceId = existing?.id;
if (!existing || changes.length > 0) {
  const response = await wixRequest(existing ? "/wix-data/v2/items/update" : "/wix-data/v2/items", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: "CHSpaces",
      dataItem: existing ? { id: existing.id, data: desired } : { data: desired },
    }),
  });
  spaceId = existing?.id ?? response.dataItem?.id;
}
if (!spaceId) throw new Error("Migration could not resolve the Barcelona coworking space ID.");

const referenceResponse = await wixRequest("/wix-data/v2/bulk/items/insert-references", {
  method: "POST",
  body: JSON.stringify({
    dataCollectionId: "CHSpaces",
    dataItemReferences: amenityIds.map((referencedItemId) => ({
      referringItemFieldName: "amenities",
      referringItemId: spaceId,
      referencedItemId,
    })),
  }),
});
const failures = (referenceResponse.results ?? []).filter((result) =>
  result.error && result.error.status !== "ALREADY_EXISTS");
if (failures.length > 0) throw new Error("Some CHSpaces amenity references failed.");

const verified = (await queryItems("CHSpaces")).find((item) => item.data?.slug === spaceManifest.key);
const failed = managedFields.filter((field) => !same(verified?.data?.[field], desired[field]));
if (failed.length > 0) throw new Error(`Verification failed: ${failed.join(", ")} not updated.`);
console.log("Applied and verified.");
