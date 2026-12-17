import type {
  ArticleRecord,
  HubDatasets,
  JournalIssueRecord,
  KnowledgeEntry,
  ProjectRecord,
} from "../types/hub";

export const SHORT_URL_ENGINE_STORAGE_KEY = "abdo_hub_short_url_engine_v1";

export type ShortUrlEntityType =
  | "section"
  | "article"
  | "project"
  | "issue"
  | "knowledge"
  | "custom-page"
  | "survey";

export interface ShortUrlVersionEntry {
  versionTag: string; // e.g. "v1", "v2", "v3"
  code: string; // e.g. "17899" or ultra-short alias "a2"
  isCanonical: boolean;
  createdAt: string;
  note?: string;
}

export interface ShortUrlRecord {
  targetKey: string;
  entityType: ShortUrlEntityType;
  entityId: string;
  slug?: string;
  label: string;
  canonicalCode: string;
  activeVersion: string;
  versions: ShortUrlVersionEntry[];
  updatedAt: string;
}

export interface ShortUrlResolution {
  entityType: ShortUrlEntityType;
  entityId: string;
  slug?: string;
  shortId: string;
  canonicalHref: string;
  matchedVersion?: string;
}

export type PublicSectionKey =
  | "home"
  | "about"
  | "now"
  | "contact"
  | "projects"
  | "journal"
  | "knowledge"
  | "privacy"
  | "work"
  | "github"
  | "issues"
  | "tek"
  | "letra"
  | "crea"
  | "genr";

export const CANONICAL_SECTION_SHORT_IDS: Record<PublicSectionKey, string> = {
  home: "1000",
  about: "1001",
  now: "1002",
  contact: "1003",
  projects: "1004",
  journal: "1005",
  knowledge: "1006",
  privacy: "1007",
  work: "1008",
  github: "1009",
  issues: "1010",
  tek: "1011",
  letra: "1012",
  crea: "1013",
  genr: "1014",
};

const SHORT_ID_TO_SECTION: Record<string, PublicSectionKey> = Object.fromEntries(
  Object.entries(CANONICAL_SECTION_SHORT_IDS).map(([sec, id]) => [id, sec as PublicSectionKey])
) as Record<string, PublicSectionKey>;

const ENGINE_MEMORY_STORE = new Map<string, ShortUrlRecord>();
let lastSyncedData: Partial<HubDatasets> | null = null;

function safeLoadRegistry(): Record<string, ShortUrlRecord> {
  const result: Record<string, ShortUrlRecord> = {};
  for (const [k, v] of ENGINE_MEMORY_STORE.entries()) {
    result[k] = v;
  }
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(SHORT_URL_ENGINE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, ShortUrlRecord>;
        if (parsed && typeof parsed === "object") {
          for (const [k, v] of Object.entries(parsed)) {
            if (v && typeof v === "object" && v.targetKey) {
              result[k] = v;
              ENGINE_MEMORY_STORE.set(k, v);
            }
          }
        }
      }
    }
  } catch {
    // Ignore unavailable storage
  }
  return result;
}

function safeSaveRegistry(records: Record<string, ShortUrlRecord>): void {
  ENGINE_MEMORY_STORE.clear();
  for (const [k, v] of Object.entries(records)) {
    ENGINE_MEMORY_STORE.set(k, v);
  }
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SHORT_URL_ENGINE_STORAGE_KEY, JSON.stringify(records));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function cleanShortToken(raw: string | null | undefined): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  return trimmed
    .replace(/^#/, "")
    .replace(/^\((?:id|survey|form|page)[?=]/i, "")
    .replace(/\)$/, "")
    .replace(/^\??(?:id|survey|form|page)[?=]/i, "")
    .trim();
}

export function deterministicShortId(seed: string, min = 50000, span = 39999): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = (hash >>> 0) % span;
  return String(min + normalized);
}

export function getEntityShortId(
  entity: {
    id?: string;
    slug?: string;
    shortId?: string;
    shortCode?: string;
  },
  fallbackPrefix = "item"
): string {
  const explicit = cleanShortToken(entity.shortId || entity.shortCode);
  if (explicit) return explicit;
  const seed = entity.id || entity.slug || fallbackPrefix;
  return deterministicShortId(`${fallbackPrefix}:${seed}`);
}

export function getSectionShortId(section: string): string {
  const norm = (section || "home").trim().toLowerCase() as PublicSectionKey;
  return CANONICAL_SECTION_SHORT_IDS[norm] || deterministicShortId(`section:${norm}`, 1100, 899);
}

export function buildShortIdHref(shortIdOrCode: string | null | undefined): string {
  const cleaned = cleanShortToken(shortIdOrCode);
  if (!cleaned) return "#id?1000";
  return `#id?${encodeURIComponent(cleaned)}`;
}

export function buildSectionRouteHref(section: PublicSectionKey | string): string {
  if (section === "admin") return "#/admin";
  return buildShortIdHref(getSectionShortId(section));
}

export function generateUltraShortAlias(
  entityType: ShortUrlEntityType,
  entityId: string,
  versionNum = 2
): string {
  const prefixMap: Record<ShortUrlEntityType, string> = {
    section: "s",
    article: "a",
    project: "p",
    issue: "i",
    knowledge: "k",
    "custom-page": "c",
    survey: "f",
  };
  const prefix = prefixMap[entityType] || "x";
  const base36 = Math.abs(
    Number(deterministicShortId(`${entityType}:${entityId}:v${versionNum}`, 100, 46655))
  )
    .toString(36)
    .slice(0, 3);
  return versionNum <= 2 ? `${prefix}${base36}` : `${prefix}${versionNum}${base36.slice(0, 2)}`;
}

function getPreferredLabel(
  value: string | { en?: string; ar?: string } | undefined,
  fallback: string
): string {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.en || value.ar || fallback;
}

function upsertRecord(
  registry: Record<string, ShortUrlRecord>,
  input: {
    entityType: ShortUrlEntityType;
    entityId: string;
    slug?: string;
    label: string;
    canonicalCode: string;
    defaultShortAlias?: string;
  }
): void {
  const targetKey = `${input.entityType}:${input.entityId}`;
  const existing = registry[targetKey];
  const now = new Date().toISOString();

  if (!existing) {
    const versions: ShortUrlVersionEntry[] = [
      {
        versionTag: "v1",
        code: input.canonicalCode,
        isCanonical: true,
        createdAt: now,
        note: "Canonical 5-digit/4-digit short ID",
      },
    ];
    if (input.defaultShortAlias && input.defaultShortAlias !== input.canonicalCode) {
      versions.push({
        versionTag: "v2",
        code: input.defaultShortAlias,
        isCanonical: false,
        createdAt: now,
        note: "Compact ultra-short alias",
      });
    }
    registry[targetKey] = {
      targetKey,
      entityType: input.entityType,
      entityId: input.entityId,
      slug: input.slug,
      label: input.label,
      canonicalCode: input.canonicalCode,
      activeVersion: "v1",
      versions,
      updatedAt: now,
    };
    return;
  }

  const hasV1 = existing.versions.some((v) => v.code === input.canonicalCode);
  const nextVersions = hasV1
    ? existing.versions.map((v) =>
        v.versionTag === "v1" ? { ...v, code: input.canonicalCode, isCanonical: true } : v
      )
    : [
        {
          versionTag: "v1",
          code: input.canonicalCode,
          isCanonical: true,
          createdAt: existing.updatedAt || now,
          note: "Canonical short ID",
        },
        ...existing.versions,
      ];

  registry[targetKey] = {
    ...existing,
    slug: input.slug || existing.slug,
    label: input.label || existing.label,
    canonicalCode: input.canonicalCode,
    versions: nextVersions,
  };
}

export function syncShortUrlDatasets(data: Partial<HubDatasets>): ShortUrlRecord[] {
  lastSyncedData = data;
  const registry = safeLoadRegistry();

  (Object.entries(CANONICAL_SECTION_SHORT_IDS) as [PublicSectionKey, string][]).forEach(
    ([sec, code]) => {
      upsertRecord(registry, {
        entityType: "section",
        entityId: sec,
        slug: sec,
        label: sec.charAt(0).toUpperCase() + sec.slice(1),
        canonicalCode: code,
      });
    }
  );

  for (const art of data.articles || []) {
    const code = getEntityShortId(art, "article");
    upsertRecord(registry, {
      entityType: "article",
      entityId: art.id,
      slug: art.slug,
      label: getPreferredLabel(art.title, art.slug || art.id),
      canonicalCode: code,
      defaultShortAlias: generateUltraShortAlias("article", art.id, 2),
    });
  }

  for (const proj of data.projects || []) {
    const code = getEntityShortId(proj, "project");
    upsertRecord(registry, {
      entityType: "project",
      entityId: proj.id,
      slug: proj.slug,
      label: getPreferredLabel(proj.name, proj.slug || proj.id),
      canonicalCode: code,
      defaultShortAlias: generateUltraShortAlias("project", proj.id, 2),
    });
  }

  for (const issue of data.issues || []) {
    const code = getEntityShortId(issue, "issue");
    upsertRecord(registry, {
      entityType: "issue",
      entityId: issue.id,
      slug: issue.slug,
      label: getPreferredLabel(issue.title, issue.slug || issue.id),
      canonicalCode: code,
      defaultShortAlias: generateUltraShortAlias("issue", issue.id, 2),
    });
  }

  for (const k of data.knowledge || []) {
    const code = getEntityShortId(k, "knowledge");
    upsertRecord(registry, {
      entityType: "knowledge",
      entityId: k.id,
      label: getPreferredLabel(k.title, k.id),
      canonicalCode: code,
    });
  }

  safeSaveRegistry(registry);
  return Object.values(registry);
}

export function listAllShortUrlRecords(data?: Partial<HubDatasets>): ShortUrlRecord[] {
  if (data) {
    return syncShortUrlDatasets(data);
  }
  const registry = safeLoadRegistry();
  if (Object.keys(registry).length === 0) {
    return syncShortUrlDatasets(lastSyncedData || {});
  }
  return Object.values(registry);
}

export function resolveActiveShortCodeForEntity(
  entityType: ShortUrlEntityType,
  entity: { id: string; slug?: string; shortId?: string; shortCode?: string }
): string {
  const registry = safeLoadRegistry();
  const targetKey = `${entityType}:${entity.id}`;
  const rec = registry[targetKey];
  if (rec) {
    const active = rec.versions.find((v) => v.versionTag === rec.activeVersion);
    if (active?.code) return active.code;
    return rec.canonicalCode;
  }
  return getEntityShortId(entity, entityType);
}

export function getCanonicalShortHrefForArticle(article: Pick<ArticleRecord, "id" | "slug" | "shortId" | "shortCode">): string {
  return buildShortIdHref(resolveActiveShortCodeForEntity("article", article));
}

export function getCanonicalShortHrefForProject(project: Pick<ProjectRecord, "id" | "slug" | "shortId" | "shortCode">): string {
  return buildShortIdHref(resolveActiveShortCodeForEntity("project", project));
}

export function getCanonicalShortHrefForIssue(issue: Pick<JournalIssueRecord, "id" | "slug" | "shortId" | "shortCode">): string {
  return buildShortIdHref(resolveActiveShortCodeForEntity("issue", issue));
}

export function getCanonicalShortHrefForKnowledge(entry: Pick<KnowledgeEntry, "id" | "shortId" | "shortCode">): string {
  return buildShortIdHref(resolveActiveShortCodeForEntity("knowledge", entry));
}

export function createShortUrlVersion(params: {
  targetKey: string;
  customCode?: string;
  note?: string;
  activate?: boolean;
}): ShortUrlRecord | null {
  const registry = safeLoadRegistry();
  const rec = registry[params.targetKey];
  if (!rec) return null;

  const nextVerNum = rec.versions.length + 1;
  const versionTag = `v${nextVerNum}`;
  const cleanedCustom = cleanShortToken(params.customCode).replace(/[^a-zA-Z0-9_-]/g, "");
  const code =
    cleanedCustom || generateUltraShortAlias(rec.entityType, rec.entityId, nextVerNum);

  // Prevent code collisions with other records
  for (const other of Object.values(registry)) {
    if (other.targetKey !== rec.targetKey && other.versions.some((v) => v.code.toLowerCase() === code.toLowerCase())) {
      return null;
    }
  }

  const now = new Date().toISOString();
  const nextVersions = rec.versions.some((v) => v.code.toLowerCase() === code.toLowerCase())
    ? rec.versions
    : [
        ...rec.versions,
        {
          versionTag,
          code,
          isCanonical: false,
          createdAt: now,
          note: params.note || `Short alias ${versionTag}`,
        },
      ];

  const updated: ShortUrlRecord = {
    ...rec,
    activeVersion: params.activate ? versionTag : rec.activeVersion,
    versions: nextVersions,
    updatedAt: now,
  };

  registry[params.targetKey] = updated;
  safeSaveRegistry(registry);
  return updated;
}

export function setActiveShortUrlVersion(targetKey: string, versionTag: string): ShortUrlRecord | null {
  const registry = safeLoadRegistry();
  const rec = registry[targetKey];
  if (!rec) return null;
  if (!rec.versions.some((v) => v.versionTag === versionTag)) return null;
  const updated: ShortUrlRecord = {
    ...rec,
    activeVersion: versionTag,
    updatedAt: new Date().toISOString(),
  };
  registry[targetKey] = updated;
  safeSaveRegistry(registry);
  return updated;
}

export function deleteShortUrlVersion(targetKey: string, versionTag: string): ShortUrlRecord | null {
  const registry = safeLoadRegistry();
  const rec = registry[targetKey];
  if (!rec || versionTag === "v1") return rec || null;
  const filtered = rec.versions.filter((v) => v.versionTag !== versionTag);
  const updated: ShortUrlRecord = {
    ...rec,
    activeVersion: rec.activeVersion === versionTag ? "v1" : rec.activeVersion,
    versions: filtered,
    updatedAt: new Date().toISOString(),
  };
  registry[targetKey] = updated;
  safeSaveRegistry(registry);
  return updated;
}

export function resolveShortUrlToken(
  rawToken: string,
  explicitData?: Partial<HubDatasets>
): ShortUrlResolution | null {
  const token = cleanShortToken(rawToken);
  if (!token) return null;
  const lower = token.toLowerCase();

  // 1. Check exact canonical section IDs (1000..1010)
  if (SHORT_ID_TO_SECTION[token]) {
    const sec = SHORT_ID_TO_SECTION[token];
    return {
      entityType: "section",
      entityId: sec,
      slug: sec,
      shortId: token,
      canonicalHref: buildShortIdHref(token),
    };
  }

  // 2. Check explicit datasets if provided (most authoritative for SSR/tests/live updates)
  const dataset = explicitData || lastSyncedData;
  if (dataset) {
    const matchedArticle = (dataset.articles || []).find(
      (a) =>
        cleanShortToken(a.shortId).toLowerCase() === lower ||
        cleanShortToken(a.shortCode).toLowerCase() === lower ||
        a.id.toLowerCase() === lower ||
        a.slug.toLowerCase() === lower ||
        getEntityShortId(a, "article") === token
    );
    if (matchedArticle) {
      const code = getEntityShortId(matchedArticle, "article");
      return {
        entityType: "article",
        entityId: matchedArticle.id,
        slug: matchedArticle.slug,
        shortId: code,
        canonicalHref: buildShortIdHref(code),
      };
    }

    const matchedProject = (dataset.projects || []).find(
      (p) =>
        cleanShortToken(p.shortId).toLowerCase() === lower ||
        cleanShortToken(p.shortCode).toLowerCase() === lower ||
        p.id.toLowerCase() === lower ||
        p.slug.toLowerCase() === lower ||
        getEntityShortId(p, "project") === token
    );
    if (matchedProject) {
      const code = getEntityShortId(matchedProject, "project");
      return {
        entityType: "project",
        entityId: matchedProject.id,
        slug: matchedProject.slug,
        shortId: code,
        canonicalHref: buildShortIdHref(code),
      };
    }

    const matchedIssue = (dataset.issues || []).find(
      (i) =>
        cleanShortToken(i.shortId).toLowerCase() === lower ||
        cleanShortToken(i.shortCode).toLowerCase() === lower ||
        i.id.toLowerCase() === lower ||
        i.slug.toLowerCase() === lower ||
        getEntityShortId(i, "issue") === token
    );
    if (matchedIssue) {
      const code = getEntityShortId(matchedIssue, "issue");
      return {
        entityType: "issue",
        entityId: matchedIssue.id,
        slug: matchedIssue.slug,
        shortId: code,
        canonicalHref: buildShortIdHref(code),
      };
    }

    const matchedKnowledge = (dataset.knowledge || []).find(
      (k) =>
        cleanShortToken(k.shortId).toLowerCase() === lower ||
        cleanShortToken(k.shortCode).toLowerCase() === lower ||
        k.id.toLowerCase() === lower ||
        getEntityShortId(k, "knowledge") === token
    );
    if (matchedKnowledge) {
      const code = getEntityShortId(matchedKnowledge, "knowledge");
      return {
        entityType: "knowledge",
        entityId: matchedKnowledge.id,
        shortId: code,
        canonicalHref: buildShortIdHref(code),
      };
    }
  }

  // 3. Check persisted versioned short codes (v1, v2, v3, custom aliases)
  const registry = safeLoadRegistry();
  for (const rec of Object.values(registry)) {
    const matchedVer = rec.versions.find((v) => v.code.toLowerCase() === lower);
    if (
      matchedVer ||
      rec.entityId.toLowerCase() === lower ||
      (rec.slug && rec.slug.toLowerCase() === lower)
    ) {
      return {
        entityType: rec.entityType,
        entityId: rec.entityId,
        slug: rec.slug,
        shortId: rec.canonicalCode,
        canonicalHref: buildShortIdHref(rec.canonicalCode),
        matchedVersion: matchedVer?.versionTag || "v1",
      };
    }
  }

  return null;
}

export function matchArticleByToken<
  T extends { id: string; slug?: string; shortId?: string; shortCode?: string }
>(articles: T[], rawToken: string | null | undefined): T | undefined {
  const token = cleanShortToken(rawToken);
  if (!token) return undefined;
  let decoded = token;
  try {
    decoded = decodeURIComponent(token);
  } catch {
    decoded = token;
  }
  const lower = decoded.toLowerCase();

  const direct = articles.find(
    (a) =>
      a.id.toLowerCase() === lower ||
      (a.slug && a.slug.toLowerCase() === lower) ||
      cleanShortToken(a.shortId).toLowerCase() === lower ||
      cleanShortToken(a.shortCode).toLowerCase() === lower ||
      getEntityShortId(a, "article") === decoded
  );
  if (direct) return direct;

  const resolved = resolveShortUrlToken(decoded);
  if (resolved && resolved.entityType === "article") {
    return articles.find((a) => a.id === resolved.entityId);
  }
  return undefined;
}

export function matchProjectByToken<
  T extends { id: string; slug?: string; shortId?: string; shortCode?: string }
>(projects: T[], rawToken: string | null | undefined): T | undefined {
  const token = cleanShortToken(rawToken);
  if (!token) return undefined;
  let decoded = token;
  try {
    decoded = decodeURIComponent(token);
  } catch {
    decoded = token;
  }
  const lower = decoded.toLowerCase();

  const direct = projects.find(
    (p) =>
      p.id.toLowerCase() === lower ||
      (p.slug && p.slug.toLowerCase() === lower) ||
      cleanShortToken(p.shortId).toLowerCase() === lower ||
      cleanShortToken(p.shortCode).toLowerCase() === lower ||
      getEntityShortId(p, "project") === decoded
  );
  if (direct) return direct;

  const resolved = resolveShortUrlToken(decoded);
  if (resolved && resolved.entityType === "project") {
    return projects.find((p) => p.id === resolved.entityId);
  }
  return undefined;
}

export function matchIssueByToken<
  T extends { id: string; slug?: string; shortId?: string; shortCode?: string }
>(issues: T[], rawToken: string | null | undefined): T | undefined {
  const token = cleanShortToken(rawToken);
  if (!token) return undefined;
  let decoded = token;
  try {
    decoded = decodeURIComponent(token);
  } catch {
    decoded = token;
  }
  const lower = decoded.toLowerCase();

  const direct = issues.find(
    (i) =>
      i.id.toLowerCase() === lower ||
      (i.slug && i.slug.toLowerCase() === lower) ||
      cleanShortToken(i.shortId).toLowerCase() === lower ||
      cleanShortToken(i.shortCode).toLowerCase() === lower ||
      getEntityShortId(i, "issue") === decoded
  );
  if (direct) return direct;

  const resolved = resolveShortUrlToken(decoded);
  if (resolved && resolved.entityType === "issue") {
    return issues.find((i) => i.id === resolved.entityId);
  }
  return undefined;
}
