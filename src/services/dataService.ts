import type {
  GitHubActivity,
  GitHubCommit,
  GitHubProfile,
  GitHubRepo,
  HubDatasets,
} from "../types/hub";

const CACHE_PREFIX = "abdo_hub_cache_v1:";
export const DRAFT_PREFIX = "abdo_hub_admin_draft:";

export interface LocalDraftRecord {
  datasetPath: string;
  repoPath: string;
  label: string;
  itemCount: number | null;
  updatedAt: string | null;
  sizeBytes: number;
  payload: unknown;
}

export function mapDatasetPathToRepoPath(datasetPath: string): string {
  const clean = datasetPath.trim().replace(/^\.\//, "").replace(/^\/+/, "");
  if (clean.startsWith("public/")) return clean;
  if (clean.startsWith("data/")) return `public/${clean}`;
  return `public/data/${clean}`;
}

export const PUBLISHED_PREFIX = "abdo_hub_published_v1:";

import { fetchDatasetFromFirestore, saveDatasetToFirestore } from "./hubSyncService";

export function savePublishedDataset(datasetPath: string, payload: unknown): void {
  try {
    localStorage.setItem(`${PUBLISHED_PREFIX}${datasetPath}`, JSON.stringify(payload));
    localStorage.setItem(`${CACHE_PREFIX}${datasetPath}`, JSON.stringify(payload));
    void saveDatasetToFirestore(datasetPath, payload);
  } catch {
    // Ignore restricted or full localStorage
  }
}

export function getPublishedDataset<T>(datasetPath: string): T | null {
  try {
    const raw = localStorage.getItem(`${PUBLISHED_PREFIX}${datasetPath}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveLocalDraft(datasetPath: string, payload: unknown): void {
  try {
    localStorage.setItem(`${DRAFT_PREFIX}${datasetPath}`, JSON.stringify(payload));
    void saveDatasetToFirestore(datasetPath, payload);
  } catch {
    // Ignore restricted or full localStorage
  }
}

export function removeLocalDraft(datasetPath: string): void {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${datasetPath}`);
  } catch {
    // Ignore restricted localStorage
  }
}

export function hasLocalDraft(datasetPath: string): boolean {
  try {
    return localStorage.getItem(`${DRAFT_PREFIX}${datasetPath}`) !== null;
  } catch {
    return false;
  }
}

export function updateDatasetCache(datasetPath: string, payload: unknown): void {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${datasetPath}`, JSON.stringify(payload));
  } catch {
    // Ignore restricted or full localStorage
  }
}

export function listLocalDrafts(): LocalDraftRecord[] {
  try {
    const keys = Object.keys(localStorage)
      .filter((k) => k.startsWith(DRAFT_PREFIX))
      .sort((a, b) => {
        if (a.includes("projects.json")) return -1;
        if (b.includes("projects.json")) return 1;
        return a.localeCompare(b);
      });

    const drafts: LocalDraftRecord[] = [];
    for (const fullKey of keys) {
      const raw = localStorage.getItem(fullKey);
      if (!raw) continue;
      const datasetPath = fullKey.slice(DRAFT_PREFIX.length);
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }
      const obj = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
      const items = obj && Array.isArray(obj.items) ? obj.items : null;
      const updatedAt = obj && typeof obj.updatedAt === "string" ? obj.updatedAt : null;
      const fileName = datasetPath.split("/").pop() || datasetPath;
      drafts.push({
        datasetPath,
        repoPath: mapDatasetPathToRepoPath(datasetPath),
        label: fileName,
        itemCount: items ? items.length : null,
        updatedAt,
        sizeBytes: new TextEncoder().encode(raw).length,
        payload: parsed,
      });
    }
    return drafts;
  } catch {
    return [];
  }
}

export function clearLocalDrafts(): void {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(DRAFT_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore restricted localStorage
  }
}

export function getLocalDraftCount(): number {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(DRAFT_PREFIX)).length;
  } catch {
    return 0;
  }
}

async function fetchJsonWithCache<T>(path: string, fallback: T): Promise<T> {
  const draftKey = `${DRAFT_PREFIX}${path}`;
  const pubKey = `${PUBLISHED_PREFIX}${path}`;
  let localData: T | null = null;
  let localTimestamp = "";

  try {
    const draftRaw = localStorage.getItem(draftKey);
    const pubRaw = localStorage.getItem(pubKey);
    const raw = draftRaw || pubRaw;
    if (raw) {
      localData = JSON.parse(raw) as T;
      if (localData && typeof localData === "object" && "updatedAt" in (localData as Record<string, unknown>)) {
        localTimestamp = String((localData as Record<string, unknown>).updatedAt || "");
      }
    }
  } catch {
    // Ignore malformed or restricted localStorage
  }

  // Check Firestore remote sync first across browsers and devices
  const remoteData = await fetchDatasetFromFirestore<T>(path);
  if (remoteData) {
    const remoteTimestamp =
      remoteData && typeof remoteData === "object" && "updatedAt" in (remoteData as Record<string, unknown>)
        ? String((remoteData as Record<string, unknown>).updatedAt || "")
        : "";
    if (!localTimestamp || (remoteTimestamp && remoteTimestamp.localeCompare(localTimestamp) >= 0)) {
      try {
        localStorage.setItem(`${PUBLISHED_PREFIX}${path}`, JSON.stringify(remoteData));
        localStorage.setItem(`${CACHE_PREFIX}${path}`, JSON.stringify(remoteData));
      } catch {
        // Ignore quota
      }
      return remoteData;
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(path, { cache: "no-cache", signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as T;

    if (localData && localTimestamp) {
      const remoteTimestamp =
        data && typeof data === "object" && "updatedAt" in (data as Record<string, unknown>)
          ? String((data as Record<string, unknown>).updatedAt || "")
          : "";
      if (remoteTimestamp && localTimestamp.localeCompare(remoteTimestamp) > 0) {
        return localData;
      }
    }

    try {
      localStorage.setItem(`${CACHE_PREFIX}${path}`, JSON.stringify(data));
    } catch {
      // Ignore quota exceeded
    }
    return localData || remoteData || data;
  } catch {
    if (localData) return localData;
    if (remoteData) return remoteData;
    try {
      const cached = localStorage.getItem(`${CACHE_PREFIX}${path}`);
      if (cached) return JSON.parse(cached) as T;
    } catch {
      // Ignore
    }
    return fallback;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function loadAllDatasets(): Promise<HubDatasets> {
  const [
    website,
    profileSettings,
    githubSyncSettings,
    ghProfile,
    ghRepos,
    ghContributions,
    ghActivity,
    ghCommits,
    ghLanguages,
    ghStats,
    ghReleases,
    ghSyncMeta,
    projects,
    projectCategories,
    experience,
    articles,
    journalCategories,
    issuesData,
    mediaLibraryData,
    knowledge,
    knowledgeCategories,
  ] = await Promise.all([
    fetchJsonWithCache<HubDatasets["website"]>("./data/settings/website.json", {
      id: "settings-website",
      siteName: "ABDO — Personal Digital Hub",
      shortTitle: "ABDO",
      domain: "https://abdokamelayed.github.io",
      defaultLanguage: "en",
      supportedLanguages: ["en", "ar"],
      designThemeId: "abdo-editorial",
      canvasPattern: "none",
      defaultTheme: "light",
      defaultGlassMode: false,
      primaryAccent: "#171717",
      secondaryAccent: "#A64B38",
      seoDescription: { en: "", ar: "" },
      createdAt: "",
      updatedAt: "",
      status: "active",
      source: "fallback",
      version: "1.0.0",
    }),
    fetchJsonWithCache<HubDatasets["profileSettings"]>("./data/settings/profile.json", {
      id: "settings-profile",
      fullName: { en: "Abdo Kamel", ar: "عبدو كامل" },
      githubUsername: "AbdoKamelAyed",
      avatarUrl: "/src/assets/images/author_abdo_portrait_1795606693025.jpg",
      headline: { en: "", ar: "" },
      shortBio: { en: "", ar: "" },
      mission: { en: "", ar: "" },
      careerDirection: { en: "", ar: "" },
      technicalInterests: [],
      selectedAchievements: [],
      contact: { email: "", github: "https://github.com/AbdoKamelAyed", linkedin: "", website: "", otherLinks: [] },
      createdAt: "",
      updatedAt: "",
      status: "active",
      source: "fallback",
    }),
    fetchJsonWithCache<HubDatasets["githubSyncSettings"]>("./data/settings/github-sync.json", {
      id: "settings-github-sync",
      username: "AbdoKamelAyed",
      schedule: "daily",
      excludedRepos: [],
      featuredRepos: [],
      includeForksInLanguageStats: false,
      createdAt: "",
      updatedAt: "",
      status: "active",
      source: "fallback",
    }),
    fetchJsonWithCache<GitHubProfile>("./data/github/profile.json", {
      id: "gh-profile-fallback",
      username: "AbdoKamelAyed",
      name: "Abdo Kamel",
      avatarUrl: null,
      bio: null,
      company: null,
      location: null,
      blog: null,
      publicRepos: null,
      publicGists: null,
      followers: null,
      following: null,
      profileUrl: "https://github.com/AbdoKamelAyed",
      createdAt: "",
      updatedAt: "",
      status: "unavailable",
      source: "fallback",
    }),
    fetchJsonWithCache<{ items: GitHubRepo[] }>("./data/github/repositories.json", { items: [] }),
    fetchJsonWithCache<HubDatasets["github"]["contributions"]>("./data/github/contributions.json", {
      id: "gh-contributions-summary",
      note: "",
      available: false,
      unavailableReason: "Unavailable",
      totals: null,
      streaks: { currentStreak: null, longestStreak: null, mostActiveDay: null, weeklyTotals: [] },
      calendar: null,
      createdAt: "",
      updatedAt: "",
      status: "unavailable",
      source: "fallback",
    }),
    fetchJsonWithCache<{ items: GitHubActivity[] }>("./data/github/activity.json", { items: [] }),
    fetchJsonWithCache<{ items: GitHubCommit[] }>("./data/github/commits.json", { items: [] }),
    fetchJsonWithCache<HubDatasets["github"]["languages"]>("./data/github/languages.json", {
      disclaimer: "",
      totalBytes: 0,
      languages: [],
    }),
    fetchJsonWithCache<HubDatasets["github"]["statistics"]>("./data/github/statistics.json", {
      id: "gh-statistics-summary",
      totalPublicRepositories: null,
      syncedRepositoryCount: null,
      totalStarsReceived: null,
      totalForks: null,
      totalAvailableCommitsSampled: null,
      activeRepositoryCount: null,
      archivedRepositoryCount: null,
      creationByYear: {},
    }),
    fetchJsonWithCache<{ items: HubDatasets["github"]["releases"] }>("./data/github/releases.json", { items: [] }),
    fetchJsonWithCache<HubDatasets["github"]["syncMeta"]>("./data/github/sync-meta.json", {
      id: "gh-sync-meta",
      username: "AbdoKamelAyed",
      syncStatus: "unavailable",
      lastSuccessfulSync: null,
      errorCount: 0,
      errors: [],
    }),
    fetchJsonWithCache<{ items: HubDatasets["projects"] }>("./data/projects/projects.json", { items: [] }),
    fetchJsonWithCache<{ items: HubDatasets["projectCategories"] }>("./data/projects/categories.json", { items: [] }),
    fetchJsonWithCache<HubDatasets["experience"]>("./data/experience/experience.json", {
      id: "experience-collection",
      items: [],
      skills: [],
      knowledgeAreas: [],
      researchInterests: [],
      caseStudies: [],
      professionalDevelopment: [],
      createdAt: "",
      updatedAt: "",
      status: "active",
      source: "fallback",
    }),
    fetchJsonWithCache<{ items: HubDatasets["allArticlesRaw"] }>("./data/journal/articles.json", { items: [] }),
    fetchJsonWithCache<{ items: HubDatasets["journalCategories"] }>("./data/journal/categories.json", { items: [] }),
    fetchJsonWithCache<{ items: HubDatasets["allIssuesRaw"] }>("./data/journal/issues.json", { items: [] }),
    fetchJsonWithCache<{ items: HubDatasets["mediaAssets"] }>("./data/library/assets.json", { items: [] }),
    fetchJsonWithCache<{ items: HubDatasets["allKnowledgeRaw"] }>("./data/knowledge/entries.json", { items: [] }),
    fetchJsonWithCache<{ items: HubDatasets["knowledgeCategories"] }>("./data/knowledge/categories.json", { items: [] }),
  ]);

  const rawArticles = articles.items || [];
  const rawIssues = issuesData.items || [];
  const rawKnowledge = knowledge.items || [];

  return {
    website,
    profileSettings,
    githubSyncSettings,
    github: {
      profile: ghProfile,
      repositories: ghRepos.items || [],
      contributions: ghContributions,
      activity: ghActivity.items || [],
      commits: ghCommits.items || [],
      languages: ghLanguages,
      statistics: ghStats,
      releases: ghReleases.items || [],
      syncMeta: ghSyncMeta,
    },
    projects: projects.items || [],
    projectCategories: projectCategories.items || [],
    experience,
    articles: rawArticles.filter((a) => a.status === "published"),
    allArticlesRaw: rawArticles,
    journalCategories: journalCategories.items || [],
    issues: rawIssues.filter((i) => i.status === "published"),
    allIssuesRaw: rawIssues,
    mediaAssets: mediaLibraryData.items || [],
    knowledge: rawKnowledge.filter((k) => k.status === "published"),
    allKnowledgeRaw: rawKnowledge,
    knowledgeCategories: knowledgeCategories.items || [],
  };
}

/**
 * Unauthenticated client-side public GitHub refresh (strictly optional, zero tokens, graceful fallback).
 */
export async function refreshPublicGithubLive(username: string): Promise<{
  ok: boolean;
  message: string;
  publicRepos?: number;
  followers?: number;
}> {
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) {
      return { ok: false, message: `GitHub API returned HTTP ${res.status}. Using cached JSON datasets.` };
    }
    const raw = await res.json();
    return {
      ok: true,
      message: `Live public check succeeded (${raw.public_repos} public repositories, ${raw.followers} followers). Full deep sync runs via GitHub Actions.`,
      publicRepos: raw.public_repos,
      followers: raw.followers,
    };
  } catch {
    return { ok: false, message: "Network unavailable for live GitHub check. Cached JSON datasets remain active." };
  }
}
