import type {
  ArticleRecord,
  ExperienceDataset,
  GitHubSyncSettings,
  HubDatasets,
  JournalIssueRecord,
  KnowledgeEntry,
  Lang,
  MediaAssetRecord,
  ProfileSettings,
  ProjectRecord,
  WebsiteSettings,
} from "../types/hub";
import type { AdminAuditEntry } from "./adminAuth";
import { L, loc } from "./i18n";
import { getCanonicalShortHrefForArticle, getCanonicalShortHrefForIssue } from "./shortUrlEngine";

export const VERSION_SNAPSHOTS_STORAGE_KEY = "abdo_hub_version_snapshots_v1";
export const MAX_VERSION_SNAPSHOTS = 20;

export type VersionSnapshotTrigger =
  | "manual"
  | "settings"
  | "publish"
  | "github_sync"
  | "restore";

export type VersionTimelineSource = "snapshot" | "github_commit" | "release" | "audit";

export interface WorkspaceSnapshotPayload {
  website: WebsiteSettings;
  profileSettings: ProfileSettings;
  githubSyncSettings: GitHubSyncSettings;
  projects: ProjectRecord[];
  articles: ArticleRecord[];
  issues: JournalIssueRecord[];
  knowledge: KnowledgeEntry[];
  experience: ExperienceDataset;
  mediaAssets: MediaAssetRecord[];
}

export interface WorkspaceVersionSnapshot {
  id: string;
  versionTag: string;
  label: string;
  actor: string;
  trigger: VersionSnapshotTrigger;
  createdAt: string;
  fingerprint: string;
  metrics: {
    articles: number;
    publishedArticles: number;
    projects: number;
    issues: number;
    knowledge: number;
    media: number;
    designThemeId: string;
  };
  payload: WorkspaceSnapshotPayload;
}

export interface VersionTimelineEntry {
  id: string;
  source: VersionTimelineSource;
  timestamp: string;
  title: string;
  subtitle: string;
  tag: string;
  actor: string;
  href?: string;
  externalHref?: string;
  snapshot?: WorkspaceVersionSnapshot;
}

function getLocalStore(): Storage | undefined {
  return typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : undefined;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function suggestNextVersionTag(currentVersion: string): string {
  const clean = (currentVersion || "").trim().replace(/^v/i, "");
  const match = clean.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return clean ? `v${clean}` : "v1.0.1";
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]) + 1;
  return `v${major}.${minor}.${patch}`;
}

export function computeWorkspacePayloadFingerprint(payload: WorkspaceSnapshotPayload): string {
  const basis = JSON.stringify({
    website: {
      siteName: payload.website.siteName,
      shortTitle: payload.website.shortTitle,
      version: payload.website.version,
      designThemeId: payload.website.designThemeId,
      canvasPattern: payload.website.canvasPattern,
      defaultTheme: payload.website.defaultTheme,
      defaultLanguage: payload.website.defaultLanguage,
      defaultGlassMode: payload.website.defaultGlassMode,
      primaryAccent: payload.website.primaryAccent,
      secondaryAccent: payload.website.secondaryAccent,
      seoDescription: payload.website.seoDescription,
      ogImage: payload.website.ogImage,
    },
    profileUpdatedAt: payload.profileSettings.updatedAt,
    profileName: payload.profileSettings.fullName,
    githubSync: {
      excluded: payload.githubSyncSettings.excludedRepos,
      featured: payload.githubSyncSettings.featuredRepos,
      owner: payload.githubSyncSettings.storageOwner,
      repo: payload.githubSyncSettings.storageRepo,
    },
    counts: [
      payload.articles.length,
      payload.articles.filter((a) => a.status === "published").length,
      payload.projects.length,
      payload.issues.length,
      payload.knowledge.length,
      payload.experience.items.length,
      payload.mediaAssets.length,
    ],
    latestIds: [
      payload.articles[0]?.id || "",
      payload.articles[0]?.updatedAt || "",
      payload.projects[0]?.id || "",
      payload.projects[0]?.updatedAt || "",
      payload.issues[0]?.id || "",
      payload.knowledge[0]?.id || "",
    ],
  });

  let hash = 2166136261;
  for (let i = 0; i < basis.length; i += 1) {
    hash ^= basis.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ws-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function createWorkspaceSnapshot(
  data: HubDatasets,
  options: {
    versionTag?: string;
    label: string;
    actor: string;
    trigger: VersionSnapshotTrigger;
    createdAt?: string;
  }
): WorkspaceVersionSnapshot {
  const createdAt = options.createdAt || new Date().toISOString();
  const payload: WorkspaceSnapshotPayload = {
    website: deepClone(data.website),
    profileSettings: deepClone(data.profileSettings),
    githubSyncSettings: deepClone(data.githubSyncSettings),
    projects: deepClone(data.projects),
    articles: deepClone(data.allArticlesRaw),
    issues: deepClone(data.allIssuesRaw),
    knowledge: deepClone(data.allKnowledgeRaw),
    experience: deepClone(data.experience),
    mediaAssets: deepClone(data.mediaAssets),
  };
  const tag =
    options.versionTag?.trim() ||
    (data.website.version ? `v${data.website.version.replace(/^v/i, "")}` : "v1.0.0");

  return {
    id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    versionTag: tag,
    label: options.label.trim() || "Workspace Checkpoint",
    actor: options.actor.trim() || "Owner",
    trigger: options.trigger,
    createdAt,
    fingerprint: computeWorkspacePayloadFingerprint(payload),
    metrics: {
      articles: payload.articles.length,
      publishedArticles: payload.articles.filter((a) => a.status === "published").length,
      projects: payload.projects.length,
      issues: payload.issues.length,
      knowledge: payload.knowledge.length,
      media: payload.mediaAssets.length,
      designThemeId: payload.website.designThemeId || "swiss-studio",
    },
    payload,
  };
}

export function listWorkspaceSnapshots(): WorkspaceVersionSnapshot[] {
  const store = getLocalStore();
  if (!store) return [];
  try {
    const raw = store.getItem(VERSION_SNAPSHOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is WorkspaceVersionSnapshot =>
          Boolean(item && typeof item === "object" && item.id && item.payload && item.createdAt)
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export function saveWorkspaceSnapshot(
  snapshot: WorkspaceVersionSnapshot,
  options?: { allowDuplicateFingerprint?: boolean }
): WorkspaceVersionSnapshot[] {
  const current = listWorkspaceSnapshots();
  if (
    !options?.allowDuplicateFingerprint &&
    current.length > 0 &&
    current[0].fingerprint === snapshot.fingerprint &&
    current[0].versionTag === snapshot.versionTag &&
    current[0].trigger === snapshot.trigger
  ) {
    return current;
  }

  let next = [snapshot, ...current].slice(0, MAX_VERSION_SNAPSHOTS);
  const store = getLocalStore();
  if (store) {
    while (next.length > 0) {
      try {
        store.setItem(VERSION_SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
        break;
      } catch {
        // Trim oldest snapshot on storage quota error
        next = next.slice(0, next.length - 1);
      }
    }
  }
  return next;
}

export function deleteWorkspaceSnapshot(snapshotId: string): WorkspaceVersionSnapshot[] {
  const next = listWorkspaceSnapshots().filter((s) => s.id !== snapshotId);
  const store = getLocalStore();
  if (store) {
    try {
      store.setItem(VERSION_SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }
  return next;
}

export function clearWorkspaceSnapshots(): void {
  const store = getLocalStore();
  try {
    store?.removeItem(VERSION_SNAPSHOTS_STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}

export function applySnapshotToDatasets(
  prev: HubDatasets,
  snapshot: WorkspaceVersionSnapshot
): HubDatasets {
  const restored = deepClone(snapshot.payload);
  return {
    ...prev,
    website: restored.website,
    profileSettings: restored.profileSettings,
    githubSyncSettings: restored.githubSyncSettings,
    projects: restored.projects,
    allArticlesRaw: restored.articles,
    articles: restored.articles.filter((a) => a.status === "published"),
    allIssuesRaw: restored.issues,
    issues: restored.issues.filter((i) => i.status === "published"),
    allKnowledgeRaw: restored.knowledge,
    knowledge: restored.knowledge.filter((k) => k.status === "published"),
    experience: restored.experience,
    mediaAssets: restored.mediaAssets,
  };
}

export function summarizeSnapshotDiff(
  snapshot: WorkspaceVersionSnapshot,
  currentData: HubDatasets,
  lang: Lang
): string[] {
  const diffs: string[] = [];
  const snapWeb = snapshot.payload.website;
  const curWeb = currentData.website;

  if (snapWeb.siteName !== curWeb.siteName) {
    diffs.push(
      L(
        `Site name: "${snapWeb.siteName}" → "${curWeb.siteName}"`,
        `اسم الموقع: "${snapWeb.siteName}" ← "${curWeb.siteName}"`,
        lang
      )
    );
  }
  if ((snapWeb.designThemeId || "") !== (curWeb.designThemeId || "")) {
    diffs.push(
      L(
        `Theme: ${snapWeb.designThemeId || "default"} → ${curWeb.designThemeId || "default"}`,
        `السمة: ${snapWeb.designThemeId || "default"} ← ${curWeb.designThemeId || "default"}`,
        lang
      )
    );
  }
  if ((snapWeb.canvasPattern || "blueprint-grid") !== (curWeb.canvasPattern || "blueprint-grid")) {
    diffs.push(
      L(
        `Canvas: ${snapWeb.canvasPattern || "blueprint-grid"} → ${curWeb.canvasPattern || "blueprint-grid"}`,
        `الخلفية: ${snapWeb.canvasPattern || "blueprint-grid"} ← ${curWeb.canvasPattern || "blueprint-grid"}`,
        lang
      )
    );
  }
  if (snapshot.metrics.articles !== currentData.allArticlesRaw.length) {
    diffs.push(
      L(
        `Articles: ${snapshot.metrics.articles} vs ${currentData.allArticlesRaw.length} now`,
        `المقالات: ${snapshot.metrics.articles} مقابل ${currentData.allArticlesRaw.length} حالياً`,
        lang
      )
    );
  }
  if (snapshot.metrics.projects !== currentData.projects.length) {
    diffs.push(
      L(
        `Projects: ${snapshot.metrics.projects} vs ${currentData.projects.length} now`,
        `المشاريع: ${snapshot.metrics.projects} مقابل ${currentData.projects.length} حالياً`,
        lang
      )
    );
  }
  if (snapshot.metrics.issues !== currentData.allIssuesRaw.length) {
    diffs.push(
      L(
        `Issues: ${snapshot.metrics.issues} vs ${currentData.allIssuesRaw.length} now`,
        `الأعداد: ${snapshot.metrics.issues} مقابل ${currentData.allIssuesRaw.length} حالياً`,
        lang
      )
    );
  }
  if (snapshot.metrics.media !== currentData.mediaAssets.length) {
    diffs.push(
      L(
        `Media assets: ${snapshot.metrics.media} vs ${currentData.mediaAssets.length} now`,
        `الوسائط: ${snapshot.metrics.media} مقابل ${currentData.mediaAssets.length} حالياً`,
        lang
      )
    );
  }

  if (diffs.length === 0) {
    const currentFp = computeWorkspacePayloadFingerprint({
      website: currentData.website,
      profileSettings: currentData.profileSettings,
      githubSyncSettings: currentData.githubSyncSettings,
      projects: currentData.projects,
      articles: currentData.allArticlesRaw,
      issues: currentData.allIssuesRaw,
      knowledge: currentData.allKnowledgeRaw,
      experience: currentData.experience,
      mediaAssets: currentData.mediaAssets,
    });
    diffs.push(
      currentFp === snapshot.fingerprint
        ? L("Matches active workspace state", "يطابق الحالة النشطة الحالية", lang)
        : L("Minor metadata or profile updates differ", "توجد فروق طفيفة في البيانات الوصفية", lang)
    );
  }

  return diffs;
}

export function buildVersionsTimeline(params: {
  data: HubDatasets;
  snapshots: WorkspaceVersionSnapshot[];
  auditLog: AdminAuditEntry[];
  lang: Lang;
}): VersionTimelineEntry[] {
  const { data, snapshots, auditLog, lang } = params;
  const entries: VersionTimelineEntry[] = [];

  for (const snap of snapshots) {
    entries.push({
      id: `snap:${snap.id}`,
      source: "snapshot",
      timestamp: snap.createdAt,
      title: snap.label,
      subtitle: L(
        `${snap.metrics.articles} articles · ${snap.metrics.projects} projects · ${snap.metrics.issues} issues · theme ${snap.metrics.designThemeId}`,
        `${snap.metrics.articles} مقالات · ${snap.metrics.projects} مشاريع · ${snap.metrics.issues} أعداد · سمة ${snap.metrics.designThemeId}`,
        lang
      ),
      tag: snap.versionTag,
      actor: `@${snap.actor}`,
      snapshot: snap,
    });
  }

  for (const commit of data.github.commits.slice(0, 20)) {
    const ts = commit.createdAt || commit.updatedAt;
    if (!ts) continue;
    entries.push({
      id: `commit:${commit.id}`,
      source: "github_commit",
      timestamp: ts,
      title: commit.message.split("\n")[0] || commit.shortSha,
      subtitle: `${commit.repo} · ${commit.authorName || commit.authorLogin || "GitHub"}`,
      tag: commit.shortSha || commit.sha.slice(0, 7),
      actor: commit.authorLogin ? `@${commit.authorLogin}` : commit.authorName || "GitHub",
      externalHref: commit.url || undefined,
    });
  }

  for (const rel of data.github.releases.slice(0, 10)) {
    const ts = rel.createdAt || rel.updatedAt;
    if (!ts) continue;
    entries.push({
      id: `ghrel:${rel.id}`,
      source: "release",
      timestamp: ts,
      title: rel.name || `${rel.repo} ${rel.tagName}`,
      subtitle: `${rel.repo}${rel.prerelease ? " · Pre-release" : " · GitHub Release"}`,
      tag: rel.tagName,
      actor: "GitHub Releases",
      externalHref: rel.url || undefined,
    });
  }

  for (const issue of data.allIssuesRaw.filter((i) => i.status === "published")) {
    const ts = issue.publishedAt || issue.updatedAt || issue.createdAt;
    if (!ts) continue;
    entries.push({
      id: `issue:${issue.id}`,
      source: "release",
      timestamp: ts,
      title: loc(issue.title, lang) || issue.issueNumber,
      subtitle: L(
        `Journal Issue · ${issue.articleIds.length} articles · ${issue.cadence}`,
        `عدد المجلة · ${issue.articleIds.length} مقالات · ${issue.cadence}`,
        lang
      ),
      tag: issue.issueNumber || issue.periodKey,
      actor: data.website.defaultAuthor || "Editorial",
      href: getCanonicalShortHrefForIssue(issue),
    });
  }

  for (const article of data.allArticlesRaw.filter((a) => a.status === "published").slice(0, 12)) {
    const ts = article.publishedAt || article.updatedAt || article.createdAt;
    if (!ts) continue;
    entries.push({
      id: `article:${article.id}`,
      source: "release",
      timestamp: ts,
      title: loc(article.title, lang) || article.slug,
      subtitle: L(
        `Published Article · ${article.readingTimeMinutes} min read`,
        `مقال منشور · ${article.readingTimeMinutes} د قراءة`,
        lang
      ),
      tag: article.type.toUpperCase(),
      actor: article.author || data.website.defaultAuthor || "Author",
      href: getCanonicalShortHrefForArticle(article),
    });
  }

  for (const audit of auditLog.slice(0, 25)) {
    entries.push({
      id: `audit:${audit.id}`,
      source: "audit",
      timestamp: audit.timestamp,
      title: `${audit.action} — ${audit.target}`,
      subtitle: L("Admin Workspace Audit Action", "إجراء تدقيق في مساحة الإدارة", lang),
      tag: L("AUDIT", "تدقيق", lang),
      actor: `@${audit.actor}`,
    });
  }

  return entries.sort((a, b) => {
    const ta = Date.parse(a.timestamp) || 0;
    const tb = Date.parse(b.timestamp) || 0;
    return tb - ta;
  });
}

export function filterVersionsTimeline(
  entries: VersionTimelineEntry[],
  options: {
    sourceFilter: "all" | VersionTimelineSource;
    query?: string;
  }
): VersionTimelineEntry[] {
  const q = (options.query || "").trim().toLowerCase();
  return entries.filter((item) => {
    if (options.sourceFilter !== "all" && item.source !== options.sourceFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = `${item.title} ${item.subtitle} ${item.tag} ${item.actor}`.toLowerCase();
    return haystack.includes(q);
  });
}
