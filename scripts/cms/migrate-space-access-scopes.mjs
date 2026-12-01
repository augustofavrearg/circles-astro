import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { STAGING_SITE_ID } from "./staging-seed-data.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const approvedScopes = new Set(["coworking", "coliving"]);
const desiredScopes = new Map([
  ["barcelona-kitchen", ["coliving"]],
  ["barcelona-coworking", ["coworking", "coliving"]],
  ["barcelona-social-club", ["coworking", "coliving"]],
  ["barcelona-living-room", ["coliving"]],
  ["barcelona-gym", ["coworking", "coliving"]],
  ["barcelona-booths", ["coworking", "coliving"]],
  ["andorra-coworking", ["coworking", "coliving"]],
  ["andorra-spa", ["coliving"]],
  ["andorra-restaurant", ["coliving"]],
  ["barcelona-rooftop", ["coliving"]],
]);
const field = { key: "accessScopes", displayName: "Available To", type: "ARRAY_STRING" };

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

async function updateItem(item, accessScopes) {
  return wixRequest("/wix-data/v2/items/update", {
    method: "POST",
    body: JSON.stringify({
      dataCollectionId: "CHSpaces",
      dataItem: { id: item.id, data: { ...item.data, accessScopes } },
    }),
  });
}

const collectionResponse = await wixRequest("/wix-data/v2/collections?paging.limit=1000");
const spacesCollection = (collectionResponse.collections ?? []).find((collection) => collection.id === "CHSpaces");
if (!spacesCollection) throw new Error("Migration blocked: CHSpaces does not exist.");
const existingField = spacesCollection.fields.find((candidate) => candidate.key === field.key);
if (existingField && existingField.type !== field.type) {
  throw new Error(`Migration blocked: CHSpaces.${field.key} is ${existingField.type}, expected ${field.type}.`);
}

const spaces = await queryItems("CHSpaces");
const actualSlugs = new Set(spaces.map((item) => item.data?.slug).filter(Boolean));
const missingRecords = [...desiredScopes.keys()].filter((slug) => !actualSlugs.has(slug));
const unmanagedRecords = spaces
  .filter((item) => item.data?.published === true && String(item.data?.status ?? "").toLowerCase() !== "hidden")
  .map((item) => item.data?.slug)
  .filter((slug) => slug && !desiredScopes.has(slug));
if (missingRecords.length > 0 || unmanagedRecords.length > 0) {
  throw new Error(`Migration blocked: access scope manifest mismatch. Missing: ${missingRecords.join(", ") || "none"}; unmanaged: ${unmanagedRecords.join(", ") || "none"}.`);
}
for (const [slug, scopes] of desiredScopes) {
  if (scopes.length === 0 || scopes.some((scope) => !approvedScopes.has(scope))) {
    throw new Error(`Migration blocked: ${slug} has invalid access scopes.`);
  }
}

const arraysEqual = (left = [], right = []) =>
  left.length === right.length && left.every((value, index) => value === right[index]);
console.log(JSON.stringify({
  mode: apply ? "apply" : "dry-run",
  site: "approved-staging",
  schema: { CHSpaces: existingField ? [] : [field.key] },
  approvedScopes: [...approvedScopes],
  updates: spaces
    .filter((item) => desiredScopes.has(item.data?.slug))
    .map((item) => ({
      slug: item.data.slug,
      from: Array.isArray(item.data.accessScopes) ? item.data.accessScopes : [],
      to: desiredScopes.get(item.data.slug),
      action: arraysEqual(item.data.accessScopes, desiredScopes.get(item.data.slug)) ? "unchanged" : "update",
    })),
}, null, 2));
if (!apply) process.exit(0);

if (!existingField) {
  await wixRequest("/wix-data/v2/collections/create-field", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId: "CHSpaces", field }),
  });
}
for (const item of spaces) {
  const scopes = desiredScopes.get(item.data?.slug);
  if (scopes && !arraysEqual(item.data?.accessScopes, scopes)) await updateItem(item, scopes);
}

const [verifiedCollections, verifiedSpaces] = await Promise.all([
  wixRequest("/wix-data/v2/collections?paging.limit=1000"),
  queryItems("CHSpaces"),
]);
const verifiedCollection = verifiedCollections.collections.find((collection) => collection.id === "CHSpaces");
const verifiedField = verifiedCollection?.fields.find((candidate) => candidate.key === field.key);
const schemaPassed = verifiedField?.type === field.type;
const dataPassed = [...desiredScopes].every(([slug, scopes]) => {
  const item = verifiedSpaces.find((candidate) => candidate.data?.slug === slug);
  return item && arraysEqual(item.data?.accessScopes, scopes);
});
const passed = schemaPassed && dataPassed;
console.log(JSON.stringify({
  verification: passed ? "passed" : "failed",
  schemaPassed,
  dataPassed,
  manualFieldCount: verifiedCollection?.fields.filter((candidate) => !candidate.key.startsWith("_") && !candidate.key.includes("_")).length,
}, null, 2));
if (!passed) throw new Error("Post-migration verification failed.");
