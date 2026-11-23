import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pageFaqDrafts, seedCollections, STAGING_SITE_ID } from "./staging-seed-data.mjs";

// Gives Home, Events, Deals, Rooms and Posts their own FAQs: creates the missing "posts" page and
// the draft CHFaqs, then links each draft to its pages. Additive only: existing items are never
// changed or deleted. Dry run by default; pass --apply to write.
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const apply = process.argv.includes("--apply");
const wixConfig = JSON.parse(await readFile(join(repositoryRoot, "wix.config.json"), "utf8"));
if (wixConfig.siteId !== STAGING_SITE_ID) {
  throw new Error("Migration blocked: Wix is not pointing to the approved staging site.");
}

const postsPage = seedCollections.find(({ collectionId }) => collectionId === "CHPages")?.items.find(({ key }) => key === "posts");
if (!postsPage || pageFaqDrafts.length === 0) throw new Error("Migration manifest has no posts page or FAQ drafts.");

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

async function queryItems(dataCollectionId) {
  const response = await wixRequest("/wix-data/v2/items/query", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId, query: { paging: { limit: 1000, offset: 0 } } }),
  });
  return response.dataItems ?? [];
}

async function insertItem(dataCollectionId, data) {
  const response = await wixRequest("/wix-data/v2/items", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId, dataItem: { data } }),
  });
  return response.dataItem;
}

async function linkedPageIds(faqId) {
  const response = await wixRequest("/wix-data/v2/items/query-referenced", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId: "CHFaqs", referringItemId: faqId, referringItemFieldName: "pages" }),
  });
  return new Set((response.results ?? []).map((result) => result.dataItem?.id).filter(Boolean));
}

async function insertReferences(references) {
  if (references.length === 0) return;
  const response = await wixRequest("/wix-data/v2/bulk/items/insert-references", {
    method: "POST",
    body: JSON.stringify({ dataCollectionId: "CHFaqs", dataItemReferences: references }),
  });
  const failures = (response.results ?? []).filter((result) => result.error && result.error.status !== "ALREADY_EXISTS");
  if (failures.length > 0) throw new Error(`Some CHFaqs page references failed: ${JSON.stringify(failures)}`);
}

const [pages, faqs] = await Promise.all([queryItems("CHPages"), queryItems("CHFaqs")]);
const pageIds = new Map(pages.map((item) => [item.data?.pageKey, item.id]));
const faqIds = new Map(faqs.map((item) => [item.data?.faqKey, item.id]));
const log = (message) => console.log(`${apply ? "" : "would "}${message}`);

if (!pageIds.has("posts")) {
  log('create CHPages:posts');
  if (apply) pageIds.set("posts", (await insertItem("CHPages", postsPage.data)).id);
}

const references = [];
for (const draft of pageFaqDrafts) {
  for (const pageKey of draft.multiReferences.pages) {
    if (!pageIds.has(pageKey) && !(pageKey === "posts" && !apply)) {
      throw new Error(`Migration blocked: CHPages item "${pageKey}" does not exist.`);
    }
  }
  let faqId = faqIds.get(draft.key);
  if (!faqId) {
    log(`create CHFaqs:${draft.key} — "${draft.data.question}"`);
    if (apply) faqId = (await insertItem("CHFaqs", draft.data)).id;
  }
  const existing = faqId ? await linkedPageIds(faqId) : new Set();
  for (const pageKey of draft.multiReferences.pages) {
    const pageId = pageIds.get(pageKey);
    if (pageId && existing.has(pageId)) continue;
    log(`link CHFaqs:${draft.key} -> CHPages:${pageKey}`);
    if (apply) references.push({ referringItemFieldName: "pages", referringItemId: faqId, referencedItemId: pageId });
  }
}
if (apply) await insertReferences(references);
console.log(apply ? "Page FAQ migration applied." : "Dry run only. Re-run with --apply to write these changes.");
