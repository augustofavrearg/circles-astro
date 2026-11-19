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

const fromManifest = (collectionId) =>
  seedCollections.find((collection) => collection.collectionId === collectionId)?.items ?? [];
const desiredPage = fromManifest("CHPages").find(({ key }) => key === "coworking-andorra");
const desiredSections = fromManifest("CHPageSections").filter(({ key }) => key.startsWith("coworking-andorra."));
const desiredItems = fromManifest("CHSectionItems").filter(({ key }) => key.startsWith("coworking-andorra.pricing."));
const desiredSpaceKeys = [
  "barcelona-kitchen",
  "barcelona-social-club",
  "barcelona-living-room",
  "barcelona-gym",
  "barcelona-booths",
  "andorra-coworking",
];
const desiredSpaces = fromManifest("CHSpaces").filter(({ key }) => desiredSpaceKeys.includes(key));
const deleteSpaceKeys = [
  "barcelona-cabins",
  "barcelona-hot-desks",
  "barcelona-gyms",
  "barcelona-coworking",
];
const desiredFaqs = fromManifest("CHFaqs").filter(({ multiReferences }) =>
  multiReferences?.pages?.includes("coworking-andorra"));

if (!desiredPage || desiredSections.length !== 5 || desiredItems.length !== 4 ||
    desiredSpaces.length !== desiredSpaceKeys.length || desiredFaqs.length === 0) {
  throw new Error("Migration manifest is incomplete for the Andorra coworking page and spaces update.");
}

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

async function saveItem(dataCollectionId, existing, data) {
  return wixRequest(existing ? "/wix-data/v2/items/update" : "/wix-data/v2/items", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId, dataItem: existing ? { id: existing.id, data } : { data } }),
  });
}

async function deleteItem(dataCollectionId, item) {
  return wixRequest(`/wix-data/v2/items/${encodeURIComponent(item.id)}?dataCollectionId=${encodeURIComponent(dataCollectionId)}`, {
    method: "DELETE",
  });
}

const withoutSystemFields = (data = {}) =>
  Object.fromEntries(Object.entries(data).filter(([key]) => !key.startsWith("_")));
const compact = (data) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
const resolveReferences = (data, references) => compact(Object.fromEntries(Object.entries(data).map(([key, value]) => {
  if (!value?.$seedReference) return [key, value];
  const referenceKey = `${value.$seedReference.collectionId}:${value.$seedReference.key}`;
  const id = references.get(referenceKey);
  if (!id) throw new Error(`Migration cannot resolve ${referenceKey}.`);
  return [key, id];
})));

async function insertReferences(dataCollectionId, references) {
  if (references.length === 0) return;
  const response = await wixRequest("/wix-data/v2/bulk/items/insert-references", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId, dataItemReferences: references }),
  });
  const failures = (response.results ?? []).filter((result) =>
    result.error && result.error.status !== "ALREADY_EXISTS");
  if (failures.length > 0) throw new Error(`Some ${dataCollectionId} multi-references failed.`);
}

async function readState() {
  const [pages, sections, items, spaces, locations, amenities, faqs] = await Promise.all([
    queryItems("CHPages"),
    queryItems("CHPageSections"),
    queryItems("CHSectionItems"),
    queryItems("CHSpaces"),
    queryItems("CHLocations"),
    queryItems("CHAmenities"),
    queryItems("CHFaqs"),
  ]);
  return { pages, sections, items, spaces, locations, amenities, faqs };
}

const initial = await readState();
const rootReferences = new Map();
for (const locationKey of ["barcelona", "andorra"]) {
  const location = initial.locations.find((item) => item.data?.slug === locationKey);
  if (!location?.id) throw new Error(`Migration blocked: CHLocations item "${locationKey}" does not exist.`);
  rootReferences.set(`CHLocations:${locationKey}`, location.id);
}
for (const amenity of initial.amenities) {
  if (amenity.id && amenity.data?.amenityKey) rootReferences.set(`CHAmenities:${amenity.data.amenityKey}`, amenity.id);
}
for (const faq of initial.faqs) {
  if (faq.id && faq.data?.faqKey) rootReferences.set(`CHFaqs:${faq.data.faqKey}`, faq.id);
}
for (const manifest of desiredFaqs) {
  if (!rootReferences.has(`CHFaqs:${manifest.key}`)) {
    throw new Error(`Migration blocked: CHFaqs item "${manifest.key}" does not exist.`);
  }
}
if (!initial.spaces.some((item) => item.data?.slug === "barcelona-gym")) {
  throw new Error('Migration blocked: canonical CHSpaces item "barcelona-gym" does not exist.');
}

console.log(JSON.stringify({
  mode: apply ? "apply" : "dry-run",
  site: "approved-staging",
  page: {
    key: desiredPage.key,
    action: initial.pages.some((item) => item.data?.pageKey === desiredPage.key) ? "update" : "create",
  },
  sections: desiredSections.map(({ key }) => ({
    key,
    action: initial.sections.some((item) => item.data?.sectionKey === key) ? "update" : "create",
  })),
  pricingItems: desiredItems.map(({ key }) => ({
    key,
    action: initial.items.some((item) => item.data?.itemKey === key) ? "update" : "create",
  })),
  spaces: [
    ...deleteSpaceKeys.map((key) => ({
      key,
      action: initial.spaces.some((item) => item.data?.slug === key) ? "delete" : "already-absent",
    })),
    ...desiredSpaces.map(({ key }) => ({
      key,
      action: initial.spaces.some((item) => item.data?.slug === key) ? "update" : "create",
    })),
  ],
  faqReferences: desiredFaqs.map(({ key }) => ({ faq: key, page: desiredPage.key, action: "ensure" })),
}, null, 2));
if (!apply) process.exit(0);

const existingPage = initial.pages.find((item) => item.data?.pageKey === desiredPage.key);
const pageResponse = await saveItem("CHPages", existingPage, {
  ...withoutSystemFields(existingPage?.data),
  ...resolveReferences(desiredPage.data, rootReferences),
});
const pageId = existingPage?.id ?? pageResponse.dataItem?.id;
if (!pageId) throw new Error(`Migration could not resolve CHPages:${desiredPage.key}.`);
rootReferences.set(`CHPages:${desiredPage.key}`, pageId);

const sectionReferences = new Map(rootReferences);
for (const manifest of desiredSections) {
  const existing = initial.sections.find((item) => item.data?.sectionKey === manifest.key);
  const response = await saveItem("CHPageSections", existing, {
    ...withoutSystemFields(existing?.data),
    ...resolveReferences(manifest.data, rootReferences),
  });
  const id = existing?.id ?? response.dataItem?.id;
  if (!id) throw new Error(`Migration could not resolve CHPageSections:${manifest.key}.`);
  sectionReferences.set(`CHPageSections:${manifest.key}`, id);
}

for (const manifest of desiredItems) {
  const existing = initial.items.find((item) => item.data?.itemKey === manifest.key);
  await saveItem("CHSectionItems", existing, {
    ...withoutSystemFields(existing?.data),
    ...resolveReferences(manifest.data, sectionReferences),
  });
}

for (const key of deleteSpaceKeys) {
  const existing = initial.spaces.find((item) => item.data?.slug === key);
  if (existing?.id) await deleteItem("CHSpaces", existing);
}

const spaceIds = new Map();
for (const manifest of desiredSpaces) {
  const existing = initial.spaces.find((item) => item.data?.slug === manifest.key);
  const response = await saveItem("CHSpaces", existing, {
    ...withoutSystemFields(existing?.data),
    ...resolveReferences(manifest.data, rootReferences),
  });
  const id = existing?.id ?? response.dataItem?.id;
  if (!id) throw new Error(`Migration could not resolve CHSpaces:${manifest.key}.`);
  spaceIds.set(manifest.key, id);
}

await insertReferences("CHSpaces", desiredSpaces.flatMap((manifest) =>
  (manifest.multiReferences?.amenities ?? []).map((amenityKey) => ({
    referringItemFieldName: "amenities",
    referringItemId: spaceIds.get(manifest.key),
    referencedItemId: rootReferences.get(`CHAmenities:${amenityKey}`),
  }))));
await insertReferences("CHFaqs", desiredFaqs.map((manifest) => ({
  referringItemFieldName: "pages",
  referringItemId: rootReferences.get(`CHFaqs:${manifest.key}`),
  referencedItemId: pageId,
})));

const verified = await readState();
const verifiedPage = verified.pages.find((item) => item.data?.pageKey === desiredPage.key);
const sectionsPassed = desiredSections.every(({ key, data }) => {
  const item = verified.sections.find((candidate) => candidate.data?.sectionKey === key);
  return item?.data?.page === verifiedPage?.id && item.data?.componentKey === data.componentKey && item.data?.enabled === true;
});
const sectionIds = new Map(verified.sections.map((item) => [item.data?.sectionKey, item.id]));
const itemsPassed = desiredItems.every(({ key, data }) => {
  const item = verified.items.find((candidate) => candidate.data?.itemKey === key);
  return item?.data?.section === sectionIds.get(data.section.$seedReference.key) && item.data?.published === true;
});
const spacesPassed = desiredSpaces.every(({ key, data }) => {
  const item = verified.spaces.find((candidate) => candidate.data?.slug === key);
  return item?.data?.location === rootReferences.get(`CHLocations:${data.location.$seedReference.key}`) &&
    item.data?.spaceType === "coworking" && item.data?.published === true && item.data?.status !== "hidden" &&
    (key !== "barcelona-kitchen" || (item.data?.discoverable === true && item.data?.routeSlug === "kitchen"));
});
const deletionsPassed = deleteSpaceKeys.every((key) =>
  !verified.spaces.some((item) => item.data?.slug === key));
const pagePassed = verifiedPage?.data?.routeKey === "coworking" &&
  verifiedPage.data?.routeParam === "andorra" && verifiedPage.data?.published === true;
const passed = pagePassed && sectionsPassed && itemsPassed && spacesPassed && deletionsPassed;
console.log(JSON.stringify({
  verification: passed ? "passed" : "failed",
  pagePassed,
  sectionsPassed,
  itemsPassed,
  spacesPassed,
  deletionsPassed,
}, null, 2));
if (!passed) throw new Error("Post-migration verification failed.");
