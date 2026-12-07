import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  editorialEntityTypes,
  editorialSourceKeys,
  editorialSourceModes,
} from "./cms/editorial-composition-schema.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const wixConfig = JSON.parse(
  await readFile(join(repositoryRoot, "wix.config.json"), "utf8"),
);
const wixCli = join(repositoryRoot, "node_modules", ".bin", "wix");

const providedToken = process.env.WIX_ACCESS_TOKEN?.trim();
const tokenResult = providedToken
  ? undefined
  : spawnSync(wixCli, ["token", "--site", wixConfig.siteId], {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    });

if (tokenResult?.error) {
  throw new Error(
    `Unable to start the Wix CLI to obtain a site-scoped token: ${tokenResult.error.message}`,
  );
}

if (tokenResult && tokenResult.status !== 0) {
  throw new Error(
    `Unable to obtain a site-scoped Wix token: ${tokenResult.stderr.trim()}`,
  );
}

const token = providedToken || tokenResult?.stdout.trim();
if (!token) throw new Error("The Wix CLI returned an empty access token.");

async function wixRequest(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: token,
      ...(init.headers ?? {}),
    },
  });
  const body = await response.text();
  let parsedBody;
  try {
    parsedBody = body ? JSON.parse(body) : {};
  } catch {
    parsedBody = { raw: body };
  }

  if (!response.ok) {
    const error = new Error(
      `${response.status} ${response.statusText} from ${url}`,
    );
    error.status = response.status;
    error.details = parsedBody;
    throw error;
  }
  return parsedBody;
}

async function optionalRequest(url, init) {
  try {
    return { ok: true, data: await wixRequest(url, init) };
  } catch (error) {
    return {
      ok: false,
      status: error.status,
      error: error.details ?? error.message,
    };
  }
}

const collectionResponse = await wixRequest(
  "https://www.wixapis.com/wix-data/v2/collections?paging.limit=1000",
);
const allCollections = collectionResponse.collections ?? [];

if (process.env.CMS_AUDIT_LIST === "1") {
  console.log(
    JSON.stringify(
      allCollections.map(({ id, displayName, collectionType }) => ({
        id,
        displayName,
        collectionType,
      })),
      null,
      2,
    ),
  );
  process.exit(0);
}

const collectionFilter = process.env.CMS_AUDIT_COLLECTION?.trim();
const includeItems = process.env.CMS_AUDIT_ITEMS === "1";
const includedReferenceFields = (process.env.CMS_AUDIT_INCLUDE_REFERENCES ?? "")
  .split(",")
  .map((field) => field.trim())
  .filter(Boolean);
const exactIdMatches = collectionFilter
  ? allCollections.filter((collection) => collection.id === collectionFilter)
  : [];
const normalizedFilter = collectionFilter?.toLowerCase();
const collections = collectionFilter
  ? exactIdMatches.length > 0
    ? exactIdMatches
    : allCollections.filter(
        (collection) =>
          collection.id.toLowerCase() === normalizedFilter ||
          collection.displayName.toLowerCase() === normalizedFilter,
      )
  : allCollections;
const audit = [];

for (const collection of collections) {
  const collectionId = collection.id;
  const encodedId = encodeURIComponent(collectionId);
  const includeHealthItems = process.env.CMS_AUDIT_HEALTH === "1" && [
    "CHPages",
    "CHPeople",
    "CHStayCampaigns",
    "CHSpaces",
    "CHPageSections",
    "CHSectionItems",
    "CHPartners",
    "CHRooms",
    "CHNavigationItems",
    "CHAmenities",
    "CHLocations",
    "CHPrograms",
    "CHEvents",
  ].includes(collectionId);
  // Amenity rules need the referenced amenities, which a query only returns when asked.
  const healthReferenceFields = includeHealthItems
    ? { CHLocations: ["amenities", "coworkingAmenities"], CHSpaces: ["amenities"], CHRooms: ["amenities"], CHPrograms: ["locations"] }[collectionId] ?? []
    : [];
  const [permissions, indexes, itemQuery] = await Promise.all([
    optionalRequest(
      `https://www.wixapis.com/wix-data/v1/permissions?data_collection_id=${encodedId}`,
    ),
    optionalRequest(
      `https://www.wixapis.com/wix-data/v2/indexes?dataCollectionId=${encodedId}`,
    ),
    optionalRequest("https://www.wixapis.com/wix-data/v2/items/query", {
      method: "POST",
      body: JSON.stringify({
        dataCollectionId: collectionId,
        query: { paging: { limit: includeItems || includeHealthItems ? 100 : 1, offset: 0 } },
        includeReferencedItems: [...new Set([...includedReferenceFields, ...healthReferenceFields])],
        returnTotalCount: true,
      }),
    }),
  ]);

  const itemData = itemQuery.ok ? itemQuery.data : undefined;
  audit.push({
    id: collectionId,
    displayName: collection.displayName,
    collectionType: collection.collectionType,
    displayField: collection.displayField,
    fields: (collection.fields ?? []).map((field) => ({
      key: field.key,
      displayName: field.displayName,
      type: field.type,
      typeMetadata: field.typeMetadata,
    })),
    plugins: collection.plugins ?? [],
    capabilities: collection.capabilities,
    permissions: permissions.ok ? permissions.data.dataPermissions : permissions,
    indexes: indexes.ok ? indexes.data.indexes ?? [] : indexes,
    itemCount:
      itemData?.pagingMetadata?.total ??
      itemData?.pagingMetadata?.count ??
      itemData?.totalCount ??
      null,
    items: includeItems || includeHealthItems
      ? (itemData?.dataItems ?? []).map((item) => ({
          _id: item.id ?? item.data?._id,
          ...(item.data ?? item),
        }))
      : undefined,
    itemQueryError: itemQuery.ok ? undefined : itemQuery,
  });
}

if (process.env.CMS_AUDIT_SUMMARY === "1") {
  console.log(
    JSON.stringify(
      {
        auditedAt: new Date().toISOString(),
        collectionCount: audit.length,
        collections: audit.map((collection) => {
          const customFields = collection.fields.filter(
            (field) => !field.key.startsWith("_"),
          );
          return {
            id: collection.id,
            displayName: collection.displayName,
            displayField: collection.displayField,
            manualFields: customFields
              .filter((field) => !field.key.includes("_"))
              .map(({ key, type }) => ({ key, type })),
            generatedRelationFields: customFields
              .filter((field) => field.key.includes("_"))
              .map(({ key, type, typeMetadata }) => ({
                key,
                type,
                typeMetadata,
              })),
            permissions: collection.permissions,
            userIndexes: Array.isArray(collection.indexes)
              ? collection.indexes
                  .filter((index) => index.source === "USER")
                  .map(({ name, fields, status, unique }) => ({
                    name,
                    fields,
                    status,
                    unique,
                  }))
              : collection.indexes,
            itemCount: collection.itemCount,
          };
        }),
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

if (process.env.CMS_AUDIT_HEALTH === "1") {
  const expectedCollections = {
    CHSiteSettings: [11, "key"],
    CHPages: [9, "pageKey"],
    CHAmenities: [6, "amenityKey"],
    CHLocations: [18, "name"],
    CHPeople: [10, "name"],
    CHPrograms: [9, "name"],
    CHStayCampaigns: [8, "name"],
    CHPageSections: [28, "sectionKey"],
    CHSectionItems: [22, "itemKey"],
    CHSocialLinks: [5, "label"],
    CHNavigationItems: [12, "label"],
    CHSpaces: [18, "title"],
    CHRooms: [18, "name"],
    CHEvents: [19, "title"],
    CHDeals: [13, "title"],
    CHTestimonials: [10, "authorName"],
    CHPartners: [8, "name"],
    CHFaqs: [7, "question"],
    CHMembershipPlans: [11, "label"],
    CHLegalPages: [9, "title"],
  };
  const expectedIds = new Set(Object.keys(expectedCollections));
  const expectedManualFieldCount = Object.values(expectedCollections).reduce(
    (total, [fieldCount]) => total + fieldCount,
    0,
  );
  const customCollections = audit.filter(
    (collection) => collection.collectionType === "NATIVE",
  );
  const byId = new Map(customCollections.map((collection) => [collection.id, collection]));
  const missingCollections = [...expectedIds].filter((id) => !byId.has(id));
  const unexpectedCollections = customCollections
    .filter((collection) => !expectedIds.has(collection.id))
    .map(({ id, displayName, itemCount }) => ({ id, displayName, itemCount }));
  const issues = [];
  const generatedRelationFields = [];
  let manualFieldCount = 0;
  let userIndexCount = 0;
  let itemCount = 0;
  const nonEmptyCollections = [];

  const stayCampaignItems = byId.get("CHStayCampaigns")?.items ?? [];
  const stayCampaignPairs = stayCampaignItems.map((item) => `${item.location ?? ""}:${item.period ?? ""}`);
  if (new Set(stayCampaignPairs).size !== stayCampaignPairs.length) {
    issues.push({ collectionId: "CHStayCampaigns", issue: "duplicate-location-period" });
  }
  const campaignKeys = stayCampaignItems.map((item) => item.campaignKey);
  if (new Set(campaignKeys).size !== campaignKeys.length) {
    issues.push({ collectionId: "CHStayCampaigns", issue: "duplicate-campaign-key" });
  }
  const legacyRouteParams = stayCampaignItems.map((item) => item.legacyRouteParam).filter(Boolean);
  if (new Set(legacyRouteParams).size !== legacyRouteParams.length) {
    issues.push({ collectionId: "CHStayCampaigns", issue: "duplicate-legacy-route-param" });
  }
  if (stayCampaignItems.some((item) => !/^\d{4}-(0[1-9]|1[0-2])$/.test(item.period ?? ""))) {
    issues.push({ collectionId: "CHStayCampaigns", issue: "invalid-period" });
  }
  if (stayCampaignItems.some((item) => Boolean(item.page))) {
    issues.push({ collectionId: "CHStayCampaigns", issue: "legacy-page-reference-must-be-empty" });
  }

  // Navigation: one record per link, placed with inHeader and footerColumn.
  const navigationItems = byId.get("CHNavigationItems")?.items ?? [];
  const navigationKeys = new Set(navigationItems.map((item) => item.itemKey));
  if (navigationKeys.size !== navigationItems.length) {
    issues.push({ collectionId: "CHNavigationItems", issue: "duplicate-item-key" });
  }
  for (const item of navigationItems) {
    const navigationIssue = (issue) =>
      issues.push({ collectionId: "CHNavigationItems", itemKey: item.itemKey, issue });
    if (item.footerColumn && !["main", "extras", "legal"].includes(item.footerColumn)) {
      navigationIssue("invalid-footer-column");
    }
    if (!["active", "comingSoon"].includes(item.status)) navigationIssue("invalid-status");
    if (item.parentKey) {
      if (!navigationKeys.has(item.parentKey)) navigationIssue("missing-parent");
      if (item.inHeader || item.footerColumn || item.isButton) navigationIssue("child-with-placement");
    } else if (item.published === true && !item.inHeader && !item.footerColumn) {
      navigationIssue("published-without-placement");
    }
    if (item.isButton && !item.inHeader) navigationIssue("button-outside-header");
    if (item.status === "active" && !item.routeKey && !item.externalUrl) {
      navigationIssue("link-without-destination");
    }
  }
  const headerButtons = navigationItems.filter(
    (item) => item.published === true && item.inHeader && item.isButton,
  );
  if (headerButtons.length > 1) {
    issues.push({ collectionId: "CHNavigationItems", issue: "more-than-one-header-button" });
  }

  // Amenities: the catalogue says what each amenity is (kind shared or room), each house lists the
  // shared ones it has (residents) and marks the part its coworking includes; rooms add room ones.
  const amenityKinds = new Map(
    (byId.get("CHAmenities")?.items ?? []).map((item) => [item.amenityKey, item.kind]),
  );
  for (const [amenityKey, kind] of amenityKinds) {
    if (!["shared", "room"].includes(kind)) {
      issues.push({ collectionId: "CHAmenities", itemKey: amenityKey, issue: "invalid-amenity-kind" });
    }
  }
  // Shared amenities are shown with an icon; keep in step with coworkingAmenityIconKeys in src/domain/content.ts.
  const amenityIconKeys = new Set([
    "wifi", "booths", "meeting", "printing", "gym", "events", "rooftop", "coworking", "kitchen", "air-conditioning",
    "coffee", "lift", "parking", "garden", "social-club",
  ]);
  for (const amenity of byId.get("CHAmenities")?.items ?? []) {
    if (amenity.kind === "shared" && !amenityIconKeys.has(amenity.iconKey)) {
      issues.push({ collectionId: "CHAmenities", itemKey: amenity.amenityKey, iconKey: amenity.iconKey, issue: "unknown-icon-key" });
    }
  }
  const amenityKeys = (value) =>
    (Array.isArray(value) ? value : []).map((amenity) => amenity?.amenityKey).filter(Boolean);
  const houseAmenities = new Map();
  for (const location of byId.get("CHLocations")?.items ?? []) {
    const house = amenityKeys(location.amenities);
    houseAmenities.set(location._id, { keys: new Set(house), comingSoon: location.status === "comingSoon" });
    const locationIssue = (issue, amenityKey) =>
      issues.push({ collectionId: "CHLocations", itemKey: location.slug, amenityKey, issue });
    for (const key of house) {
      if (amenityKinds.get(key) !== "shared") locationIssue("house-lists-room-amenity", key);
    }
    for (const key of amenityKeys(location.coworkingAmenities)) {
      if (!house.includes(key)) locationIssue("coworking-amenity-not-in-house", key);
    }
    if (location.published === true && location.status !== "comingSoon" && house.length === 0) {
      locationIssue("open-house-without-amenities");
    }
  }
  // CHLocations.status is a fixed list in Wix: `open` opens a house, `comingSoon` keeps it closed.
  // `label` is free extra information ("Members only", "Coming soon"); a closed house must have one.
  const locationStatuses = ["open", "comingSoon"];
  const statusField = byId.get("CHLocations")?.fields?.find((field) => field.key === "status");
  const allowedStatuses = statusField?.typeMetadata?.text?.enumValues?.values ?? [];
  if (allowedStatuses.length !== locationStatuses.length || !locationStatuses.every((value) => allowedStatuses.includes(value))) {
    issues.push({ collectionId: "CHLocations", fieldKey: "status", issue: "status-options-not-fixed", expected: locationStatuses, actual: allowedStatuses });
  }
  for (const location of byId.get("CHLocations")?.items ?? []) {
    if (location.published !== true) continue;
    const locationIssue = (issue) => issues.push({ collectionId: "CHLocations", itemKey: location.slug, issue });
    if (!locationStatuses.includes(location.status)) locationIssue("invalid-status");
    if (location.label !== undefined && typeof location.label !== "string") locationIssue("label-not-text");
    if (location.status === "comingSoon" && !(typeof location.label === "string" && location.label.trim())) {
      locationIssue("coming-soon-without-label");
    }
    if (location.status === "open" && (!location.heroImage || !String(location.address ?? "").trim())) {
      locationIssue("open-house-without-hero-image-or-address");
    }
  }
  // Rooms: size and bathroom have their own fields; `features` holds only what is neither an
  // amenity, the views, the size nor the bathroom. Without an HTTPS booking link a room is not listed.
  for (const room of (byId.get("CHRooms")?.items ?? []).filter((item) => item.published === true)) {
    const roomIssue = (issue, extra = {}) => issues.push({ collectionId: "CHRooms", itemKey: room.slug, issue, ...extra });
    const bookingUrl = String((room.bookingUrl && typeof room.bookingUrl === "object" ? room.bookingUrl.url : room.bookingUrl) ?? "");
    if (!/^https:\/\//.test(bookingUrl)) roomIssue("room-without-https-booking-url");
    if (!["private", "shared"].includes(room.occupancyType)) roomIssue("invalid-occupancy-type");
    if (!["private", "shared", "sharedInRoom"].includes(room.bathroom)) roomIssue("invalid-bathroom");
    if (!(Number(room.sizeM2) > 0)) roomIssue("missing-size");
    const amenityLabels = (Array.isArray(room.amenities) ? room.amenities : []).map((amenity) => String(amenity?.label ?? "").toLowerCase());
    for (const feature of Array.isArray(room.features) ? room.features : []) {
      const text = String(feature).toLowerCase().trim();
      // Views belong in `views`; "360° view" is kept as a feature on purpose.
      const isView = /\bviews?\b/.test(text) && !text.startsWith("360");
      if (amenityLabels.includes(text) || isView || /\d+\s*(m2|m²)/.test(text) || /bathroom/.test(text)) {
        roomIssue("feature-repeats-other-field", { feature });
      }
    }
  }
  for (const room of byId.get("CHRooms")?.items ?? []) {
    for (const key of amenityKeys(room.amenities)) {
      if (amenityKinds.get(key) !== "room") {
        issues.push({ collectionId: "CHRooms", itemKey: room.slug, amenityKey: key, issue: "room-uses-shared-amenity" });
      }
    }
  }
  for (const space of byId.get("CHSpaces")?.items ?? []) {
    const house = houseAmenities.get(typeof space.location === "object" ? space.location?._id : space.location);
    // Houses that have not opened yet are completed when they open.
    if (house?.comingSoon) continue;
    for (const key of amenityKeys(space.amenities)) {
      if (!house?.keys.has(key)) {
        issues.push({ collectionId: "CHSpaces", itemKey: space.slug, amenityKey: key, issue: "space-amenity-not-in-house" });
      }
    }
  }

  const pages = byId.get("CHPages")?.items ?? [];
  const stayTemplate = pages.find((item) => item.pageKey === "stay-campaign-template");
  if (!stayTemplate || stayTemplate.published !== true) {
    issues.push({ collectionId: "CHPages", itemKey: "stay-campaign-template", issue: "required-template-missing" });
  }
  if (pages.some((item) => item.pageKey === "june")) {
    issues.push({ collectionId: "CHPages", itemKey: "june", issue: "legacy-month-page-present" });
  }
  const referenceIdOf = (value) => (value && typeof value === "object" ? value._id : value) || "";
  const spaceItems = byId.get("CHSpaces")?.items ?? [];
  const approvedAccessScopes = new Set(["coworking", "coliving", "public"]);
  const publishedSpaces = spaceItems.filter((item) => item.published === true);
  if (publishedSpaces.some((item) => !Array.isArray(item.accessScopes) || item.accessScopes.length === 0)) {
    issues.push({ collectionId: "CHSpaces", issue: "published-space-missing-access-scopes" });
  }
  if (spaceItems.some((item) => Array.isArray(item.accessScopes) && item.accessScopes.some((scope) => !approvedAccessScopes.has(scope)))) {
    issues.push({ collectionId: "CHSpaces", issue: "invalid-access-scope" });
  }
  const discoverableSpaces = spaceItems.filter((item) => item.discoverable === true);
  const spaceRoutes = discoverableSpaces.map((item) => `${item.location ?? ""}:${item.routeSlug ?? ""}`);
  if (discoverableSpaces.some((item) => !item.location || !item.routeSlug)) {
    issues.push({ collectionId: "CHSpaces", issue: "discoverable-space-missing-location-or-route-slug" });
  }
  if (discoverableSpaces.some((item) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.routeSlug ?? ""))) {
    issues.push({ collectionId: "CHSpaces", issue: "invalid-route-slug" });
  }
  if (new Set(spaceRoutes).size !== spaceRoutes.length) {
    issues.push({ collectionId: "CHSpaces", issue: "duplicate-location-route-slug" });
  }
  // CHSpaces.status is a fixed list (`active`, `comingSoon`); a space is hidden with `published`.
  const spaceStatuses = ["active", "comingSoon"];
  const spaceStatusField = byId.get("CHSpaces")?.fields?.find((field) => field.key === "status");
  const allowedSpaceStatuses = spaceStatusField?.typeMetadata?.text?.enumValues?.values ?? [];
  if (allowedSpaceStatuses.length !== spaceStatuses.length || !spaceStatuses.every((value) => allowedSpaceStatuses.includes(value))) {
    issues.push({ collectionId: "CHSpaces", fieldKey: "status", issue: "status-options-not-fixed", expected: spaceStatuses, actual: allowedSpaceStatuses });
  }
  const spaceOrderByHouse = new Map();
  for (const space of publishedSpaces) {
    const spaceIssue = (issue) => issues.push({ collectionId: "CHSpaces", itemKey: space.slug, issue });
    if (!spaceStatuses.includes(space.status)) spaceIssue("invalid-status");
    if (!String(space.categoryLabel ?? "").trim()) spaceIssue("missing-category-label");
    // The button needs both its text and its destination.
    if (Boolean(String(space.ctaLabel ?? "").trim()) !== Boolean(String(space.externalUrl ?? "").trim())) spaceIssue("incomplete-cta");
    // Stay campaigns show a house's first three spaces by sortOrder, so the order must be unambiguous.
    const key = `${referenceIdOf(space.location)}:${space.sortOrder}`;
    if (spaceOrderByHouse.has(key)) spaceIssue("duplicate-sort-order-in-house");
    spaceOrderByHouse.set(key, space.slug);
  }

  const pageSections = byId.get("CHPageSections")?.items ?? [];
  const requiredStaySections = ["hero", "form", "space", "rooms", "band", "events", "faq"]
    .map((key) => `stay-campaign.${key}`);
  for (const sectionKey of requiredStaySections) {
    const section = pageSections.find((item) => item.sectionKey === sectionKey);
    if (!section || section.page !== stayTemplate?._id || section.enabled !== true) {
      issues.push({ collectionId: "CHPageSections", itemKey: sectionKey, issue: "required-template-section-missing" });
    }
  }
  const requiredFooterPageSections = {
    team: ["intro", "members", "band", "faq"],
    "what-is-circles": ["intro", "purpose", "values", "edge", "manifesto", "faq"],
    "life-at-circles": ["intro", "highlights", "band", "faq"],
    partnerships: ["intro", "partners", "membership", "faq"],
    "for-investors": ["intro", "benefits", "features", "band", "faq"],
  };
  for (const [pageKey, sectionNames] of Object.entries(requiredFooterPageSections)) {
    const page = pages.find((item) => item.pageKey === pageKey);
    for (const sectionName of sectionNames) {
      const sectionKey = `${pageKey}.${sectionName}`;
      const section = pageSections.find((item) => item.sectionKey === sectionKey);
      if (!page || page.published !== true || !section || section.page !== page._id || section.enabled !== true) {
        issues.push({ collectionId: "CHPageSections", itemKey: sectionKey, issue: "required-footer-page-section-missing" });
      }
    }
  }
  if (pageSections.some((item) => String(item.sectionKey ?? "").startsWith("june."))) {
    issues.push({ collectionId: "CHPageSections", issue: "legacy-month-sections-present" });
  }
  for (const section of pageSections) {
    const mode = String(section.sourceMode ?? "").trim() || "manual";
    const sourceKey = String(section.sourceKey ?? "").trim();
    const sourceLimit = section.sourceLimit;
    if (!editorialSourceModes.includes(mode)) {
      issues.push({ collectionId: "CHPageSections", itemKey: section.sectionKey, issue: "invalid-source-mode", actual: mode });
    }
    if ((mode === "manual" && sourceKey) || (mode !== "manual" && !sourceKey)) {
      issues.push({ collectionId: "CHPageSections", itemKey: section.sectionKey, issue: "inconsistent-source-key" });
    }
    if (sourceKey && !editorialSourceKeys.includes(sourceKey)) {
      issues.push({ collectionId: "CHPageSections", itemKey: section.sectionKey, issue: "invalid-source-key", actual: sourceKey });
    }
    if (sourceLimit !== undefined && sourceLimit !== null && sourceLimit !== "" &&
      (!Number.isInteger(Number(sourceLimit)) || Number(sourceLimit) < 1 || Number(sourceLimit) > 100)) {
      issues.push({ collectionId: "CHPageSections", itemKey: section.sectionKey, issue: "invalid-source-limit", actual: sourceLimit });
    }
  }
  const requiredAutomaticSources = {
    "location-barcelona.rooms": "location.rooms",
    "location-andorra.rooms": "location.rooms",
    "partnerships.partners": "partners.published",
    "deals.list": "deals.active",
  };
  for (const [sectionKey, sourceKey] of Object.entries(requiredAutomaticSources)) {
    const section = pageSections.find((candidate) => candidate.sectionKey === sectionKey);
    if (!section || section.sourceMode !== "automatic" || section.sourceKey !== sourceKey) {
      issues.push({
        collectionId: "CHPageSections",
        itemKey: sectionKey,
        issue: "required-automatic-source-missing",
        expected: sourceKey,
      });
    }
  }

  const sectionItems = byId.get("CHSectionItems")?.items ?? [];
  if (sectionItems.some((item) => String(item.itemKey ?? "").startsWith("june."))) {
    issues.push({ collectionId: "CHSectionItems", issue: "legacy-month-items-present" });
  }
  const requiredFooterItems = {
    "team.faq.": 3,
    "what-is-circles.values.": 4,
    "life-at-circles.highlights.": 3,
    "what-is-circles.faq.": 1,
    "life-at-circles.faq.": 1,
    "partnerships.faq.": 5,
    "for-investors.benefits.": 3,
    "for-investors.features.": 3,
    "for-investors.faq.": 5,
  };
  for (const [prefix, minimum] of Object.entries(requiredFooterItems)) {
    const publishedCount = sectionItems.filter((item) =>
      String(item.itemKey ?? "").startsWith(prefix) && item.published === true).length;
    if (publishedCount < minimum) {
      issues.push({ collectionId: "CHSectionItems", itemKey: prefix, issue: "required-footer-page-items-missing", expectedMinimum: minimum, actual: publishedCount });
    }
  }

  const partners = byId.get("CHPartners")?.items ?? [];
  const featuredPartnership = partners.find((item) => item.slug === "barcelona-tech-city");
  const featuredPublishedPartners = partners.filter((item) => item.published === true && item.featured === true);
  if (!featuredPartnership || featuredPartnership.published !== true || featuredPartnership.featured !== true ||
    featuredPublishedPartners.length !== 1) {
    issues.push({
      collectionId: "CHPartners",
      itemKey: "barcelona-tech-city",
      issue: "required-unique-featured-partner-missing",
      actualFeaturedPartners: featuredPublishedPartners.map((item) => item.slug),
    });
  }
  for (const partner of partners.filter((item) => item.published === true && String(item.slug ?? "").startsWith("sandbox-"))) {
    issues.push({ collectionId: "CHPartners", itemKey: partner.slug, issue: "published-sandbox-partner" });
  }
  for (const item of sectionItems) {
    const entityType = String(item.entityType ?? "").trim();
    const entityKey = String(item.entityKey ?? "").trim();
    if (Boolean(entityType) !== Boolean(entityKey)) {
      issues.push({ collectionId: "CHSectionItems", itemKey: item.itemKey, issue: "incomplete-entity-reference" });
    }
    if (entityType && !editorialEntityTypes.includes(entityType)) {
      issues.push({ collectionId: "CHSectionItems", itemKey: item.itemKey, issue: "invalid-entity-type", actual: entityType });
    }
  }

  const publishedTeam = (byId.get("CHPeople")?.items ?? []).filter((item) =>
    item.published === true && Array.isArray(item.personTypes) && item.personTypes.includes("team"));
  if (publishedTeam.length < 6 || publishedTeam.some((item) => !item.name || !item.role || !item.bio || !item.photo)) {
    issues.push({
      collectionId: "CHPeople",
      issue: "published-team-profile-incomplete",
      expectedMinimum: 6,
      actual: publishedTeam.length,
    });
  }

  // Keep in step with personTypes in src/domain/content.ts.
  const allowedPersonTypes = new Set(["team", "house-manager"]);
  for (const person of byId.get("CHPeople")?.items ?? []) {
    const unknown = (Array.isArray(person.personTypes) ? person.personTypes : []).filter((type) => !allowedPersonTypes.has(type));
    if (!Array.isArray(person.personTypes) || person.personTypes.length === 0 || unknown.length > 0) {
      issues.push({ collectionId: "CHPeople", itemKey: person.slug, issue: "invalid-person-types", actual: person.personTypes });
    }
  }
  // A house manager is a CHPeople record of one house. Changing managers means unpublishing the
  // previous one and publishing the new one: only one may be published per house.
  const locationIds = new Set((byId.get("CHLocations")?.items ?? []).map((location) => location._id));
  const managersByLocation = new Map();
  for (const person of byId.get("CHPeople")?.items ?? []) {
    if (person.published !== true || !Array.isArray(person.personTypes) || !person.personTypes.includes("house-manager")) continue;
    const locationId = referenceIdOf(person.location);
    if (!locationIds.has(locationId) || !person.name || !person.role || !person.bio) {
      issues.push({ collectionId: "CHPeople", itemKey: person.slug, issue: "house-manager-incomplete" });
    }
    managersByLocation.set(locationId, [...(managersByLocation.get(locationId) ?? []), person.slug]);
  }
  for (const [locationId, managers] of managersByLocation) {
    if (managers.length > 1) issues.push({ collectionId: "CHPeople", locationId, issue: "several-house-managers", actual: managers });
  }

  // Programs (hidden behind FEATURE_EVENT_PROGRAMS): `locationScope` is a fixed list in Wix, dates
  // must be in order and each event of a program must fall within its houses and dates. The site
  // never fails on these: it shows the event without its program.
  const programScopes = ["selected", "all"];
  const scopeField = byId.get("CHPrograms")?.fields?.find((field) => field.key === "locationScope");
  const allowedScopes = scopeField?.typeMetadata?.text?.enumValues?.values ?? [];
  if (allowedScopes.length !== programScopes.length || !programScopes.every((value) => allowedScopes.includes(value))) {
    issues.push({ collectionId: "CHPrograms", fieldKey: "locationScope", issue: "location-scope-options-not-fixed", expected: programScopes, actual: allowedScopes });
  }
  const dateOnly = (value) => String((value && typeof value === "object" ? value.$date : value) ?? "").slice(0, 10);
  const programsById = new Map();
  for (const program of byId.get("CHPrograms")?.items ?? []) {
    const programIssue = (issue) => issues.push({ collectionId: "CHPrograms", itemKey: program.slug, issue });
    const locationIds = (Array.isArray(program.locations) ? program.locations : []).map(referenceIdOf).filter(Boolean);
    if (!programScopes.includes(program.locationScope)) programIssue("invalid-location-scope");
    if (program.locationScope === "selected" && locationIds.length === 0) programIssue("selected-scope-without-locations");
    const startsOn = dateOnly(program.startsOn);
    const endsOn = dateOnly(program.endsOn);
    if (startsOn && endsOn && endsOn < startsOn) programIssue("program-ends-before-it-starts");
    if (program.published === true) programsById.set(program._id, { ...program, locationIds, startsOn, endsOn });
  }
  const locationTimezones = new Map((byId.get("CHLocations")?.items ?? []).map((location) => [location._id, location.timezone]));
  for (const event of byId.get("CHEvents")?.items ?? []) {
    const programId = referenceIdOf(event.program);
    if (event.published !== true || !programId) continue;
    const eventIssue = (issue, extra = {}) => issues.push({ collectionId: "CHEvents", itemKey: event.slug, issue, ...extra });
    const program = programsById.get(programId);
    if (!program) {
      eventIssue("event-program-unpublished-or-missing");
      continue;
    }
    const locationId = referenceIdOf(event.location);
    if (program.locationScope !== "all" && !program.locationIds.includes(locationId)) eventIssue("event-outside-program-locations");
    const startsAt = new Date((event.startsAt && typeof event.startsAt === "object" ? event.startsAt.$date : event.startsAt) ?? "");
    if (Number.isNaN(startsAt.valueOf())) continue;
    // The event's local day, in its own timezone or its house's.
    const timeZone = event.timezone || locationTimezones.get(locationId) || "UTC";
    let day;
    try {
      day = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(startsAt);
    } catch {
      day = startsAt.toISOString().slice(0, 10);
    }
    if ((program.startsOn && day < program.startsOn) || (program.endsOn && day > program.endsOn)) {
      eventIssue("event-outside-program-dates", { program: program.slug, day, startsOn: program.startsOn, endsOn: program.endsOn });
    }
  }

  const discoverableRooms = (byId.get("CHRooms")?.items ?? []).filter((item) => item.discoverable === true);
  const roomRoutes = discoverableRooms.map((item) => `${item.location ?? ""}:${item.slug ?? ""}`);
  if (discoverableRooms.some((item) =>
    item.published !== true || !item.location || !item.slug || !item.name || !item.description || !item.bookingUrl)) {
    issues.push({ collectionId: "CHRooms", issue: "discoverable-room-incomplete" });
  }
  if (new Set(roomRoutes).size !== roomRoutes.length) {
    issues.push({ collectionId: "CHRooms", issue: "duplicate-location-room-slug" });
  }

  for (const [id, [expectedFieldCount, expectedDisplayField]] of Object.entries(
    expectedCollections,
  )) {
    const collection = byId.get(id);
    if (!collection) continue;
    const collectionItemCount = Number(collection.itemCount ?? 0);
    itemCount += collectionItemCount;
    if (collectionItemCount > 0) {
      nonEmptyCollections.push({ collectionId: id, itemCount: collectionItemCount });
    }
    const customFields = collection.fields.filter(
      (field) => !field.key.startsWith("_"),
    );
    const manualFields = customFields.filter((field) => !field.key.includes("_"));
    const generatedFields = customFields.filter((field) => field.key.includes("_"));
    manualFieldCount += manualFields.length;
    generatedRelationFields.push(
      ...generatedFields.map((field) => ({ collectionId: id, fieldKey: field.key })),
    );
    if (manualFields.length !== expectedFieldCount) {
      issues.push({
        collectionId: id,
        issue: "manual-field-count",
        expected: expectedFieldCount,
        actual: manualFields.length,
      });
    }
    if (collection.displayField !== expectedDisplayField) {
      issues.push({
        collectionId: id,
        issue: "display-field",
        expected: expectedDisplayField,
        actual: collection.displayField,
      });
    }
    const permissions = collection.permissions;
    const expectedRemovePermission = id === "CHStayCampaigns" ? "CMS_EDITOR" : "PRIVILEGED";
    if (
      permissions?.itemRead !== "ANYONE" ||
      permissions?.itemInsert !== "CMS_EDITOR" ||
      permissions?.itemUpdate !== "CMS_EDITOR" ||
      permissions?.itemRemove !== expectedRemovePermission
    ) {
      issues.push({ collectionId: id, issue: "permissions", actual: permissions });
    }
    const userIndexes = Array.isArray(collection.indexes)
      ? collection.indexes.filter((index) => index.source === "USER")
      : [];
    userIndexCount += userIndexes.length;
    const inactiveIndexes = userIndexes
      .filter((index) => index.status !== "ACTIVE")
      .map(({ name, status }) => ({ name, status }));
    if (inactiveIndexes.length > 0) {
      issues.push({ collectionId: id, issue: "inactive-indexes", inactiveIndexes });
    }
    const uniqueIndexes = userIndexes.filter((index) => index.unique);
    const expectedUniqueIndexes = id === "CHStayCampaigns" ? 0 : 1;
    if (uniqueIndexes.length !== expectedUniqueIndexes) {
      issues.push({
        collectionId: id,
        issue: "unique-index-count",
        expected: expectedUniqueIndexes,
        actual: uniqueIndexes.length,
      });
    }
  }

  console.log(
    JSON.stringify(
      {
        auditedAt: new Date().toISOString(),
        expectedCollectionCount: expectedIds.size,
        actualCustomCollectionCount: customCollections.length,
        expectedManualFieldCount,
        actualManualFieldCount: manualFieldCount,
        userIndexCount,
        itemCount,
        nonEmptyCollections,
        missingCollections,
        unexpectedCollections,
        generatedRelationFields,
        issues,
        passed:
          missingCollections.length === 0 &&
          unexpectedCollections.length === 0 &&
          issues.length === 0 &&
          manualFieldCount === expectedManualFieldCount,
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

console.log(
  JSON.stringify(
    {
      auditedAt: new Date().toISOString(),
      siteId: wixConfig.siteId,
      appId: wixConfig.appId,
      collectionCount: audit.length,
      collections: audit,
    },
    null,
    2,
  ),
);
