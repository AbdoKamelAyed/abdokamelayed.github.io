import type { ArticleRecord, HubDatasets, Lang, ProjectRecord } from "../types/hub";
import { loc } from "./i18n";
import {
  buildSectionRouteHref,
  cleanShortToken,
  getCanonicalShortHrefForArticle,
  matchArticleByToken,
  matchIssueByToken,
  matchProjectByToken,
} from "./shortUrlEngine";

export const VISIT_INSIGHTS_STORAGE_KEY = "abdo_hub_visit_insights_v1";
const SESSION_ID_KEY = "abdo_hub_visit_session_id";
const SESSION_REFERRER_KEY = "abdo_hub_visit_session_referrer";
const MAX_RECENT_EVENTS = 500;
const DEDUPE_WINDOW_MS = 2000;

export type VisitorDeviceType = "mobile" | "tablet" | "desktop";
export type VisitorBrowserType = "Chrome" | "Firefox" | "Safari" | "Edge" | "Opera" | "Other";

export interface VisitEventRecord {
  id: string;
  path: string;
  section: string;
  targetId?: string;
  title: string;
  timestamp: string;
  dateKey: string;
  device: VisitorDeviceType;
  browser: VisitorBrowserType;
  referrerHost: string;
  referrerUrl?: string;
  utmSource?: string;
  lang: Lang;
  sessionId: string;
}

export interface VisitInsightsStore {
  version: number;
  totalVisits: number;
  uniqueSessionIds: string[];
  dailyCounts: Record<string, number>;
  sectionCounts: Record<string, number>;
  routeCounts: Record<string, number>;
  articleViews: Record<string, number>;
  projectViews: Record<string, number>;
  deviceCounts: Record<VisitorDeviceType, number>;
  browserCounts: Record<VisitorBrowserType, number>;
  langCounts: Record<Lang, number>;
  referrerCounts: Record<string, number>;
  recentEvents: VisitEventRecord[];
  lastRecordedPath?: string;
  lastRecordedSessionId?: string;
  lastRecordedAtMs?: number;
  resetCutoffMs?: number;
}

export interface VisitRecordInput {
  id?: string;
  path: string;
  section: string;
  targetId?: string | null;
  title?: string;
  timestamp?: string;
  device?: VisitorDeviceType;
  browser?: VisitorBrowserType;
  referrerHost?: string;
  referrerUrl?: string;
  utmSource?: string;
  lang?: Lang;
  sessionId?: string;
}

export interface PublicVisitInsightsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  topArticle: { id: string; title: string; views: number; href: string } | null;
  topSection: { section: string; label: string; visits: number } | null;
}

export interface AdminVisitAnalytics {
  totalVisits: number;
  uniqueSessions: number;
  todayVisits: number;
  avgDailyVisits: number;
  dailyTrend: { dateKey: string; label: string; count: number }[];
  topRoutes: { path: string; section: string; count: number; sharePercent: number }[];
  topArticles: { slugOrId: string; title: string; views: number }[];
  topProjects: { slugOrId: string; title: string; views: number }[];
  deviceSplit: { device: VisitorDeviceType; count: number; sharePercent: number }[];
  browserSplit: { browser: VisitorBrowserType; count: number; sharePercent: number }[];
  languageSplit: { lang: Lang; count: number; sharePercent: number }[];
  referrerSplit: { host: string; count: number; sharePercent: number }[];
  recentEvents: VisitEventRecord[];
}

export function createEmptyVisitStore(resetCutoffMs?: number): VisitInsightsStore {
  return {
    version: 2,
    totalVisits: 0,
    uniqueSessionIds: [],
    dailyCounts: {},
    sectionCounts: {},
    routeCounts: {},
    articleViews: {},
    projectViews: {},
    deviceCounts: { mobile: 0, tablet: 0, desktop: 0 },
    browserCounts: { Chrome: 0, Firefox: 0, Safari: 0, Edge: 0, Opera: 0, Other: 0 },
    langCounts: { en: 0, ar: 0 },
    referrerCounts: {},
    recentEvents: [],
    ...(typeof resetCutoffMs === "number" ? { resetCutoffMs } : {}),
  };
}

export function detectVisitorDevice(viewportWidth?: number, userAgent = ""): VisitorDeviceType {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return "tablet";
  if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(ua)) return "mobile";
  if (typeof viewportWidth === "number" && viewportWidth > 0) {
    if (viewportWidth < 640) return "mobile";
    if (viewportWidth < 1024) return "tablet";
  }
  return "desktop";
}

export function detectVisitorBrowser(userAgent = ""): VisitorBrowserType {
  const ua = (userAgent || "").trim();
  if (!ua) return "Other";
  if (/Edg\/|EdgA\/|EdgiOS\/|Edge\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Firefox\/|FxiOS\//i.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS\//i.test(ua)) return "Chrome";
  if (/Safari\//i.test(ua)) return "Safari";
  return "Other";
}

function normalizeHostToken(rawHost: string): string {
  return rawHost
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0]
    .slice(0, 140);
}

export function extractReferrerHost(referrer?: string, currentHost?: string): string {
  const raw = (referrer || "").trim();
  if (!raw) return "direct";
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!host) return "direct";
    const cleanCurrent = (currentHost || "").toLowerCase().replace(/^www\./, "");
    if (cleanCurrent && host === cleanCurrent) return "internal";
    return host;
  } catch {
    return "direct";
  }
}

export interface TrafficSourceResolution {
  referrerHost: string;
  referrerUrl?: string;
  utmSource?: string;
}

export function extractTrafficSource(params: {
  referrer?: string;
  currentHost?: string;
  pageUrl?: string;
  sessionReferrer?: string;
}): TrafficSourceResolution {
  const cleanCurrent = (params.currentHost || "").toLowerCase().replace(/^www\./, "");
  const querySources: URLSearchParams[] = [];

  if (params.pageUrl) {
    try {
      const parsed = new URL(params.pageUrl, "https://abdokamelayed.github.io");
      if (parsed.search) querySources.push(new URLSearchParams(parsed.search));
      const hashStr = parsed.hash || "";
      if (/^#\(?(?:id|survey|form|page)\?/i.test(hashStr)) {
        const hashAfterShortId = hashStr.replace(
          /^#\(?(?:id|survey|form|page)\?[^)&?]+(?:\))?/i,
          ""
        );
        const cleanedHashQuery = hashAfterShortId.replace(/^[?&]+/, "");
        if (cleanedHashQuery) {
          querySources.push(new URLSearchParams(cleanedHashQuery));
        }
      } else {
        const hashParts = hashStr.split("?");
        if (hashParts.length > 1) {
          querySources.push(new URLSearchParams(hashParts.slice(1).join("?")));
        }
      }
    } catch {
      // Ignore malformed URL
    }
  }

  let explicitUtm = "";
  for (const sp of querySources) {
    const utm = (
      sp.get("utm_source") ||
      sp.get("ref") ||
      sp.get("source") ||
      sp.get("referrer") ||
      sp.get("via") ||
      ""
    ).trim();
    if (utm) {
      explicitUtm = normalizeHostToken(utm);
      break;
    }
    if (sp.has("fbclid")) {
      explicitUtm = "facebook.com";
      break;
    }
    if (sp.has("gclid")) {
      explicitUtm = "google.com";
      break;
    }
    if (sp.has("igshid")) {
      explicitUtm = "instagram.com";
      break;
    }
    if (sp.has("ttclid")) {
      explicitUtm = "tiktok.com";
      break;
    }
  }

  const refHostFromHeader = extractReferrerHost(params.referrer, cleanCurrent);
  const rawReferrer = (params.referrer || "").trim();

  if (refHostFromHeader !== "direct" && refHostFromHeader !== "internal") {
    return {
      referrerHost: refHostFromHeader,
      referrerUrl: rawReferrer.slice(0, 320),
      ...(explicitUtm ? { utmSource: explicitUtm.slice(0, 80) } : {}),
    };
  }

  if (explicitUtm && explicitUtm !== cleanCurrent && explicitUtm !== "internal") {
    return {
      referrerHost: explicitUtm,
      ...(rawReferrer ? { referrerUrl: rawReferrer.slice(0, 320) } : {}),
      utmSource: explicitUtm.slice(0, 80),
    };
  }

  const sessionHost = (params.sessionReferrer || "").trim().toLowerCase();
  if (sessionHost && sessionHost !== "direct" && sessionHost !== "internal" && sessionHost !== cleanCurrent) {
    return {
      referrerHost: sessionHost,
      ...(rawReferrer ? { referrerUrl: rawReferrer.slice(0, 320) } : {}),
    };
  }

  return {
    referrerHost: refHostFromHeader === "internal" ? "internal" : "direct",
    ...(rawReferrer && refHostFromHeader === "internal"
      ? { referrerUrl: rawReferrer.slice(0, 320) }
      : {}),
  };
}

function getDateKey(iso: string): string {
  const match = iso.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function normalizeArticleCounterIncrement(
  nextArticleViews: Record<string, number>,
  cleanSection: string,
  targetId?: string
): void {
  if (
    (cleanSection === "article-detail" ||
      (cleanSection === "journal" && targetId && targetId !== "issues")) &&
    targetId
  ) {
    nextArticleViews[targetId] = (nextArticleViews[targetId] || 0) + 1;
  }
}

function normalizeProjectCounterIncrement(
  nextProjectViews: Record<string, number>,
  cleanSection: string,
  targetId?: string
): void {
  if (
    (cleanSection === "project-detail" || (cleanSection === "projects" && targetId)) &&
    targetId
  ) {
    nextProjectViews[targetId] = (nextProjectViews[targetId] || 0) + 1;
  }
}

export function recordVisitEvent(
  prevStore: VisitInsightsStore,
  input: VisitRecordInput
): VisitInsightsStore {
  const cleanSection = (input.section || "home").trim().toLowerCase();
  if (cleanSection === "admin" || cleanSection === "not-found") {
    return prevStore;
  }

  const ts = input.timestamp || new Date().toISOString();
  const parsedMs = Date.parse(ts);
  const nowMs = Number.isNaN(parsedMs) ? Date.now() : parsedMs;
  const cleanPath = (input.path || "#(id?1000)").trim() || "#(id?1000)";
  const sessionId = (input.sessionId || "anon").trim().replace(/[^a-zA-Z0-9_-]/g, "") || "anon";

  // Deduplicate rapid double-mounts from the SAME sessionId + same path within 2 seconds,
  // while NEVER dropping simultaneous visits from different browsers/sessions.
  if (
    prevStore.lastRecordedPath === cleanPath &&
    (!prevStore.lastRecordedSessionId || prevStore.lastRecordedSessionId === sessionId) &&
    typeof prevStore.lastRecordedAtMs === "number" &&
    Math.abs(nowMs - prevStore.lastRecordedAtMs) < DEDUPE_WINDOW_MS
  ) {
    return prevStore;
  }

  const dateKey = getDateKey(ts);
  const device: VisitorDeviceType = input.device || "desktop";
  const browser: VisitorBrowserType = input.browser || "Other";
  const lang: Lang = input.lang === "ar" ? "ar" : "en";
  const referrerHost = (input.referrerHost || "direct").trim().slice(0, 160) || "direct";
  const targetId = input.targetId?.trim() || undefined;
  const eventId =
    (input.id || `vis-${nowMs}-${Math.random().toString(36).slice(2, 8)}`)
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 80) || `vis-${nowMs}`;

  if (prevStore.recentEvents.some((ev) => ev.id === eventId)) {
    return prevStore;
  }

  const uniqueSessionIds = prevStore.uniqueSessionIds.includes(sessionId)
    ? prevStore.uniqueSessionIds
    : [...prevStore.uniqueSessionIds.slice(-999), sessionId];

  const nextArticleViews = { ...prevStore.articleViews };
  normalizeArticleCounterIncrement(nextArticleViews, cleanSection, targetId);

  const nextProjectViews = { ...prevStore.projectViews };
  normalizeProjectCounterIncrement(nextProjectViews, cleanSection, targetId);

  const event: VisitEventRecord = {
    id: eventId,
    path: cleanPath.slice(0, 200),
    section: cleanSection.slice(0, 40),
    targetId: targetId?.slice(0, 120),
    title: ((input.title || cleanPath).trim() || cleanPath).slice(0, 200),
    timestamp: ts.slice(0, 40),
    dateKey,
    device,
    browser,
    referrerHost,
    ...(input.referrerUrl ? { referrerUrl: input.referrerUrl.slice(0, 320) } : {}),
    ...(input.utmSource ? { utmSource: input.utmSource.slice(0, 80) } : {}),
    lang,
    sessionId: sessionId.slice(0, 80),
  };

  return {
    version: 2,
    totalVisits: prevStore.totalVisits + 1,
    uniqueSessionIds,
    dailyCounts: {
      ...prevStore.dailyCounts,
      [dateKey]: (prevStore.dailyCounts[dateKey] || 0) + 1,
    },
    sectionCounts: {
      ...prevStore.sectionCounts,
      [cleanSection]: (prevStore.sectionCounts[cleanSection] || 0) + 1,
    },
    routeCounts: {
      ...prevStore.routeCounts,
      [cleanPath]: (prevStore.routeCounts[cleanPath] || 0) + 1,
    },
    articleViews: nextArticleViews,
    projectViews: nextProjectViews,
    deviceCounts: {
      ...prevStore.deviceCounts,
      [device]: (prevStore.deviceCounts[device] || 0) + 1,
    },
    browserCounts: {
      Chrome: prevStore.browserCounts?.Chrome || 0,
      Firefox: prevStore.browserCounts?.Firefox || 0,
      Safari: prevStore.browserCounts?.Safari || 0,
      Edge: prevStore.browserCounts?.Edge || 0,
      Opera: prevStore.browserCounts?.Opera || 0,
      Other: prevStore.browserCounts?.Other || 0,
      [browser]: ((prevStore.browserCounts?.[browser] || 0) + 1),
    },
    langCounts: {
      ...prevStore.langCounts,
      [lang]: (prevStore.langCounts[lang] || 0) + 1,
    },
    referrerCounts: {
      ...prevStore.referrerCounts,
      [referrerHost]: (prevStore.referrerCounts[referrerHost] || 0) + 1,
    },
    recentEvents: [event, ...prevStore.recentEvents].slice(0, MAX_RECENT_EVENTS),
    lastRecordedPath: cleanPath,
    lastRecordedSessionId: sessionId,
    lastRecordedAtMs: nowMs,
    ...(typeof prevStore.resetCutoffMs === "number"
      ? { resetCutoffMs: prevStore.resetCutoffMs }
      : {}),
  };
}

export function mergeVisitEventsIntoStore(
  baseStore: VisitInsightsStore,
  incomingEvents: VisitEventRecord[]
): VisitInsightsStore {
  const cutoff = typeof baseStore.resetCutoffMs === "number" ? baseStore.resetCutoffMs : 0;
  const byId = new Map<string, VisitEventRecord>();

  const acceptEvent = (ev: VisitEventRecord | undefined) => {
    if (!ev || !ev.id) return;
    if (ev.section === "admin" || ev.section === "not-found") return;
    const ms = Date.parse(ev.timestamp);
    if (cutoff > 0 && !Number.isNaN(ms) && ms <= cutoff) return;
    byId.set(ev.id, {
      ...ev,
      browser: ev.browser || "Other",
      device: ev.device || "desktop",
      lang: ev.lang === "ar" ? "ar" : "en",
      referrerHost: ev.referrerHost || "direct",
    });
  };

  for (const ev of baseStore.recentEvents || []) acceptEvent(ev);
  for (const ev of incomingEvents || []) acceptEvent(ev);

  const mergedEvents = [...byId.values()]
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, MAX_RECENT_EVENTS);

  const rebuilt = createEmptyVisitStore(baseStore.resetCutoffMs);
  const seenSessions = new Set<string>();

  for (const ev of mergedEvents) {
    rebuilt.totalVisits += 1;
    seenSessions.add(ev.sessionId || "anon");
    const dateKey = ev.dateKey || getDateKey(ev.timestamp);
    rebuilt.dailyCounts[dateKey] = (rebuilt.dailyCounts[dateKey] || 0) + 1;
    rebuilt.sectionCounts[ev.section] = (rebuilt.sectionCounts[ev.section] || 0) + 1;
    rebuilt.routeCounts[ev.path] = (rebuilt.routeCounts[ev.path] || 0) + 1;
    rebuilt.deviceCounts[ev.device] = (rebuilt.deviceCounts[ev.device] || 0) + 1;
    rebuilt.browserCounts[ev.browser] = (rebuilt.browserCounts[ev.browser] || 0) + 1;
    rebuilt.langCounts[ev.lang] = (rebuilt.langCounts[ev.lang] || 0) + 1;
    rebuilt.referrerCounts[ev.referrerHost] =
      (rebuilt.referrerCounts[ev.referrerHost] || 0) + 1;
    normalizeArticleCounterIncrement(rebuilt.articleViews, ev.section, ev.targetId);
    normalizeProjectCounterIncrement(rebuilt.projectViews, ev.section, ev.targetId);
  }

  rebuilt.uniqueSessionIds = [...seenSessions].slice(-1000);
  rebuilt.recentEvents = mergedEvents;
  rebuilt.lastRecordedPath = baseStore.lastRecordedPath;
  rebuilt.lastRecordedSessionId = baseStore.lastRecordedSessionId;
  rebuilt.lastRecordedAtMs = baseStore.lastRecordedAtMs;

  return rebuilt;
}

function getSectionDisplayLabel(section: string, lang: Lang): string {
  const labels: Record<string, { en: string; ar: string }> = {
    home: { en: "Home", ar: "الرئيسية" },
    projects: { en: "Projects", ar: "المشاريع" },
    "project-detail": { en: "Project Details", ar: "تفاصيل المشروع" },
    github: { en: "GitHub Intelligence", ar: "تحليلات GitHub" },
    work: { en: "Experience & Work", ar: "الخبرات" },
    now: { en: "Working On Now", ar: "ما أعمل عليه الآن" },
    journal: { en: "Journal", ar: "المدونة" },
    "article-detail": { en: "Articles", ar: "المقالات" },
    issues: { en: "Journal Issues", ar: "أعداد المجلة" },
    "issue-detail": { en: "Issue Editions", ar: "الأعداد" },
    knowledge: { en: "Knowledge", ar: "المعرفة" },
    about: { en: "About", ar: "عني" },
    contact: { en: "Contact", ar: "تواصل" },
    privacy: { en: "Privacy Policy", ar: "سياسة الخصوصية" },
  };
  const entry = labels[section];
  if (!entry) return section;
  return lang === "ar" ? entry.ar : entry.en;
}

export function getArticleViewCount(
  store: VisitInsightsStore,
  slugOrId: string,
  fallbackId?: string,
  shortId?: string
): number {
  const keys = new Set(
    [slugOrId, fallbackId, shortId]
      .filter((x): x is string => Boolean(x && x.trim()))
      .map((x) => cleanShortToken(x))
  );
  let total = 0;
  for (const key of keys) {
    total += store.articleViews[key] || 0;
  }
  return total;
}

export function getPublicVisitInsights(
  store: VisitInsightsStore,
  articles: ArticleRecord[],
  lang: Lang,
  todayKey = new Date().toISOString().slice(0, 10)
): PublicVisitInsightsSummary {
  const todayVisits = store.dailyCounts[todayKey] || 0;

  let topArticle: PublicVisitInsightsSummary["topArticle"] = null;
  const aggregatedByArticle = new Map<string, { article: ArticleRecord; views: number }>();

  for (const [key, views] of Object.entries(store.articleViews)) {
    const matched = matchArticleByToken(articles, key);
    if (matched) {
      const existing = aggregatedByArticle.get(matched.id);
      aggregatedByArticle.set(matched.id, {
        article: matched,
        views: (existing?.views || 0) + views,
      });
    }
  }

  const sortedArticles = [...aggregatedByArticle.values()].sort((a, b) => b.views - a.views);
  if (sortedArticles.length > 0) {
    const top = sortedArticles[0];
    topArticle = {
      id: top.article.id,
      title: loc(top.article.title, lang),
      views: top.views,
      href: getCanonicalShortHrefForArticle(top.article),
    };
  }

  let topSection: PublicVisitInsightsSummary["topSection"] = null;
  const sectionEntries = Object.entries(store.sectionCounts).sort((a, b) => b[1] - a[1]);
  if (sectionEntries.length > 0) {
    const [section, visits] = sectionEntries[0];
    topSection = {
      section,
      label: getSectionDisplayLabel(section, lang),
      visits,
    };
  }

  return {
    totalVisits: store.totalVisits,
    uniqueVisitors: store.uniqueSessionIds.length,
    todayVisits,
    topArticle,
    topSection,
  };
}

export function getAdminVisitAnalytics(
  store: VisitInsightsStore,
  articles: ArticleRecord[],
  projects: ProjectRecord[],
  lang: Lang,
  days = 7,
  anchorDateIso = new Date().toISOString().slice(0, 10)
): AdminVisitAnalytics {
  const anchor = new Date(`${anchorDateIso}T00:00:00Z`);
  const dailyTrend: { dateKey: string; label: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(anchor.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    dailyTrend.push({
      dateKey: key,
      label: key.slice(5),
      count: store.dailyCounts[key] || 0,
    });
  }

  const total = Math.max(1, store.totalVisits);
  const todayVisits = store.dailyCounts[anchorDateIso] || 0;
  const activeDayValues = Object.values(store.dailyCounts);
  const avgDailyVisits =
    activeDayValues.length > 0
      ? Math.round((activeDayValues.reduce((s, v) => s + v, 0) / activeDayValues.length) * 10) / 10
      : 0;

  const topRoutes = Object.entries(store.routeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([path, count]) => {
      const matched = store.recentEvents.find((ev) => ev.path === path);
      return {
        path,
        section: matched?.section || "page",
        count,
        sharePercent: Math.round((count / total) * 100),
      };
    });

  const articleAggregate = new Map<string, { slugOrId: string; title: string; views: number }>();
  for (const [slugOrId, views] of Object.entries(store.articleViews)) {
    const art = matchArticleByToken(articles, slugOrId);
    const canonicalKey = art ? art.id : slugOrId;
    const prev = articleAggregate.get(canonicalKey);
    articleAggregate.set(canonicalKey, {
      slugOrId: art ? art.shortId || art.slug || art.id : slugOrId,
      title: art ? loc(art.title, lang) : slugOrId,
      views: (prev?.views || 0) + views,
    });
  }
  const topArticles = [...articleAggregate.values()]
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const projectAggregate = new Map<string, { slugOrId: string; title: string; views: number }>();
  for (const [slugOrId, views] of Object.entries(store.projectViews)) {
    const proj = matchProjectByToken(projects, slugOrId);
    const canonicalKey = proj ? proj.id : slugOrId;
    const prev = projectAggregate.get(canonicalKey);
    projectAggregate.set(canonicalKey, {
      slugOrId: proj ? proj.shortId || proj.slug || proj.id : slugOrId,
      title: proj ? loc(proj.name, lang) : slugOrId,
      views: (prev?.views || 0) + views,
    });
  }
  const topProjects = [...projectAggregate.values()]
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const devices: VisitorDeviceType[] = ["desktop", "mobile", "tablet"];
  const deviceSplit = devices.map((device) => {
    const count = store.deviceCounts[device] || 0;
    return {
      device,
      count,
      sharePercent: store.totalVisits > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  const browsers: VisitorBrowserType[] = ["Chrome", "Firefox", "Safari", "Edge", "Opera", "Other"];
  const browserCountsSafe = store.browserCounts || {
    Chrome: 0,
    Firefox: 0,
    Safari: 0,
    Edge: 0,
    Opera: 0,
    Other: 0,
  };
  const browserSplit = browsers
    .map((browser) => {
      const count = browserCountsSafe[browser] || 0;
      return {
        browser,
        count,
        sharePercent: store.totalVisits > 0 ? Math.round((count / total) * 100) : 0,
      };
    })
    .filter((entry) => entry.count > 0 || entry.browser === "Chrome" || entry.browser === "Firefox");

  const langs: Lang[] = ["en", "ar"];
  const languageSplit = langs.map((l) => {
    const count = store.langCounts[l] || 0;
    return {
      lang: l,
      count,
      sharePercent: store.totalVisits > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  const referrerSplit = Object.entries(store.referrerCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([host, count]) => ({
      host,
      count,
      sharePercent: store.totalVisits > 0 ? Math.round((count / total) * 100) : 0,
    }));

  return {
    totalVisits: store.totalVisits,
    uniqueSessions: store.uniqueSessionIds.length,
    todayVisits,
    avgDailyVisits,
    dailyTrend,
    topRoutes,
    topArticles,
    topProjects,
    deviceSplit,
    browserSplit,
    languageSplit,
    referrerSplit,
    recentEvents: store.recentEvents.slice(0, 25),
  };
}

export function exportVisitsCsv(store: VisitInsightsStore): string {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = "timestamp,section,path,targetId,title,device,browser,lang,referrerHost,sessionId";
  const rows = store.recentEvents.map((ev) =>
    [
      escapeCsv(ev.timestamp),
      escapeCsv(ev.section),
      escapeCsv(ev.path),
      escapeCsv(ev.targetId || ""),
      escapeCsv(ev.title),
      escapeCsv(ev.device),
      escapeCsv(ev.browser || "Other"),
      escapeCsv(ev.lang),
      escapeCsv(ev.referrerHost),
      escapeCsv(ev.sessionId),
    ].join(",")
  );
  return `${header}\n${rows.join("\n")}\n`;
}

export function loadVisitStore(): VisitInsightsStore {
  try {
    const raw = localStorage.getItem(VISIT_INSIGHTS_STORAGE_KEY);
    if (!raw) return createEmptyVisitStore();
    const parsed = JSON.parse(raw) as Partial<VisitInsightsStore>;
    if (!parsed || typeof parsed !== "object") return createEmptyVisitStore();
    const base = createEmptyVisitStore();
    return {
      ...base,
      ...parsed,
      uniqueSessionIds: Array.isArray(parsed.uniqueSessionIds) ? parsed.uniqueSessionIds : [],
      dailyCounts: parsed.dailyCounts || {},
      sectionCounts: parsed.sectionCounts || {},
      routeCounts: parsed.routeCounts || {},
      articleViews: parsed.articleViews || {},
      projectViews: parsed.projectViews || {},
      deviceCounts: { ...base.deviceCounts, ...(parsed.deviceCounts || {}) },
      browserCounts: { ...base.browserCounts, ...(parsed.browserCounts || {}) },
      langCounts: { ...base.langCounts, ...(parsed.langCounts || {}) },
      referrerCounts: parsed.referrerCounts || {},
      recentEvents: Array.isArray(parsed.recentEvents)
        ? parsed.recentEvents.map((ev) => ({ ...ev, browser: ev.browser || "Other" }))
        : [],
    };
  } catch {
    return createEmptyVisitStore();
  }
}

export function saveVisitStore(store: VisitInsightsStore): void {
  try {
    localStorage.setItem(VISIT_INSIGHTS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore full or restricted storage
  }
}

export function resetVisitStore(): VisitInsightsStore {
  const empty = createEmptyVisitStore(Date.now());
  saveVisitStore(empty);
  return empty;
}

function getOrCreateVisitorSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const created = `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    sessionStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return "sess-browser";
  }
}

function readSessionReferrer(): string {
  try {
    return sessionStorage.getItem(SESSION_REFERRER_KEY) || "";
  } catch {
    return "";
  }
}

function saveSessionReferrer(host: string): void {
  if (!host || host === "direct" || host === "internal") return;
  try {
    if (!sessionStorage.getItem(SESSION_REFERRER_KEY)) {
      sessionStorage.setItem(SESSION_REFERRER_KEY, host);
    }
  } catch {
    // Ignore restricted sessionStorage
  }
}

export function trackRouteVisit(
  input: Omit<VisitRecordInput, "sessionId" | "device" | "browser" | "referrerHost">
): { store: VisitInsightsStore; recordedEvent: VisitEventRecord | null } {
  if (typeof window === "undefined") {
    return { store: createEmptyVisitStore(), recordedEvent: null };
  }
  const current = loadVisitStore();
  const ua = window.navigator?.userAgent || "";
  const traffic = extractTrafficSource({
    referrer: document.referrer,
    currentHost: window.location.hostname,
    pageUrl: window.location.href,
    sessionReferrer: readSessionReferrer(),
  });
  saveSessionReferrer(traffic.referrerHost);

  const next = recordVisitEvent(current, {
    ...input,
    device: detectVisitorDevice(window.innerWidth, ua),
    browser: detectVisitorBrowser(ua),
    referrerHost: traffic.referrerHost,
    referrerUrl: traffic.referrerUrl,
    utmSource: traffic.utmSource,
    sessionId: getOrCreateVisitorSessionId(),
  });

  if (next !== current) {
    saveVisitStore(next);
    return { store: next, recordedEvent: next.recentEvents[0] || null };
  }
  return { store: current, recordedEvent: null };
}

export function resolveRouteVisitTitle(
  data: HubDatasets,
  route: { section: string; param?: string | null; subParam?: string | null },
  lang: Lang
): string {
  if (route.section === "journal" && route.param === "issues" && route.subParam) {
    const issue = matchIssueByToken(data.issues, route.subParam);
    return issue ? loc(issue.title, lang) : route.subParam;
  }
  if (route.section === "journal" && route.param) {
    const art = matchArticleByToken(data.articles, route.param);
    return art ? loc(art.title, lang) : route.param;
  }
  if (route.section === "projects" && route.param) {
    const proj = matchProjectByToken(data.projects, route.param);
    return proj ? loc(proj.name, lang) : route.param;
  }
  return getSectionDisplayLabel(route.section, lang);
}

export { buildSectionRouteHref };
