import {
  isAdminWorkspaceSection,
  type AdminWorkspaceSection,
} from "./adminPermissions";
import type { HubRoute, HubRouteSection } from "./breadcrumbs";
import { getCustomPageByIdOrSlug, getExistingPageByUniqueId } from "./pageBuilder";
import {
  buildSectionRouteHref,
  buildShortIdHref,
  cleanShortToken,
  getEntityShortId,
  resolveShortUrlToken,
} from "./shortUrlEngine";
import { getSurveyFormByIdOrSlug } from "./surveyForms";

export type PublicRouteId =
  | "home"
  | "tek"
  | "letra"
  | "crea"
  | "genr"
  | "now"
  | "projects"
  | "github"
  | "work"
  | "journal"
  | "knowledge"
  | "about"
  | "contact"
  | "privacy";

export interface PublicRouteDef {
  id: PublicRouteId;
  href: string;
  shortId: string;
  i18nKey: string;
  showInHeader: boolean;
  showInFooter: boolean;
}

export const PUBLIC_ROUTE_DEFS: PublicRouteDef[] = [
  { id: "home", href: buildSectionRouteHref("home"), shortId: "1000", i18nKey: "nav.home", showInHeader: true, showInFooter: false },
  { id: "tek", href: buildSectionRouteHref("tek"), shortId: "1011", i18nKey: "nav.tek", showInHeader: true, showInFooter: true },
  { id: "letra", href: buildSectionRouteHref("letra"), shortId: "1012", i18nKey: "nav.letra", showInHeader: true, showInFooter: true },
  { id: "crea", href: buildSectionRouteHref("crea"), shortId: "1013", i18nKey: "nav.crea", showInHeader: true, showInFooter: true },
  { id: "genr", href: buildSectionRouteHref("genr"), shortId: "1014", i18nKey: "nav.genr", showInHeader: true, showInFooter: true },
  { id: "now", href: buildSectionRouteHref("now"), shortId: "1002", i18nKey: "nav.now", showInHeader: false, showInFooter: true },
  { id: "projects", href: buildSectionRouteHref("projects"), shortId: "1004", i18nKey: "nav.projects", showInHeader: true, showInFooter: true },
  { id: "github", href: buildSectionRouteHref("github"), shortId: "1009", i18nKey: "nav.github", showInHeader: false, showInFooter: false },
  { id: "work", href: buildSectionRouteHref("work"), shortId: "1008", i18nKey: "nav.work", showInHeader: false, showInFooter: false },
  { id: "journal", href: buildSectionRouteHref("journal"), shortId: "1005", i18nKey: "nav.journal", showInHeader: true, showInFooter: true },
  { id: "knowledge", href: buildSectionRouteHref("knowledge"), shortId: "1006", i18nKey: "nav.knowledge", showInHeader: false, showInFooter: false },
  { id: "about", href: buildSectionRouteHref("about"), shortId: "1001", i18nKey: "nav.about", showInHeader: true, showInFooter: true },
  { id: "contact", href: buildSectionRouteHref("contact"), shortId: "1003", i18nKey: "nav.contact", showInHeader: false, showInFooter: true },
  { id: "privacy", href: buildSectionRouteHref("privacy"), shortId: "1007", i18nKey: "nav.privacy", showInHeader: false, showInFooter: true },
];

export type AppRoute =
  | { kind: "home"; path: string }
  | { kind: "tek"; path: string }
  | { kind: "letra"; path: string }
  | { kind: "crea"; path: string }
  | { kind: "genr"; path: string }
  | { kind: "now"; path: string }
  | { kind: "projects"; path: string }
  | { kind: "project-detail"; slugOrId: string; path: string }
  | { kind: "github"; path: string }
  | { kind: "work"; path: string }
  | { kind: "journal"; path: string }
  | { kind: "article-detail"; slugOrId: string; path: string }
  | { kind: "issues"; path: string }
  | { kind: "issue-detail"; slugOrId: string; path: string }
  | { kind: "knowledge"; path: string }
  | { kind: "about"; path: string }
  | { kind: "contact"; path: string }
  | { kind: "privacy"; path: string }
  | { kind: "survey"; formId: string; path: string }
  | { kind: "custom-page"; pageId: string; path: string }
  | { kind: "admin"; adminSection: AdminWorkspaceSection; invalidSubSection?: string; path: string }
  | { kind: "not-found"; rawHash: string; path: string };

function safeDecodeSegment(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export function buildAdminRouteHref(section: AdminWorkspaceSection = "overview"): string {
  return section === "overview" ? "#/admin" : `#/admin/${section}`;
}

export function buildProjectRouteHref(
  slugOrEntity: string | { id: string; slug?: string; shortId?: string; shortCode?: string }
): string {
  if (typeof slugOrEntity === "object" && slugOrEntity !== null) {
    return buildShortIdHref(getEntityShortId(slugOrEntity, "project"));
  }
  const resolved = resolveShortUrlToken(slugOrEntity);
  if (resolved?.entityType === "project") return resolved.canonicalHref;
  const cleaned = cleanShortToken(slugOrEntity);
  if (/^\d{3,6}$/.test(cleaned)) return buildShortIdHref(cleaned);
  return buildShortIdHref(getEntityShortId({ id: cleaned, slug: cleaned }, "project"));
}

export function buildArticleRouteHref(
  slugOrEntity: string | { id: string; slug?: string; shortId?: string; shortCode?: string }
): string {
  if (typeof slugOrEntity === "object" && slugOrEntity !== null) {
    return buildShortIdHref(getEntityShortId(slugOrEntity, "article"));
  }
  const resolved = resolveShortUrlToken(slugOrEntity);
  if (resolved?.entityType === "article") return resolved.canonicalHref;
  const cleaned = cleanShortToken(slugOrEntity);
  if (/^\d{3,6}$/.test(cleaned)) return buildShortIdHref(cleaned);
  return buildShortIdHref(getEntityShortId({ id: cleaned, slug: cleaned }, "article"));
}

export function buildIssueRouteHref(
  slugOrEntity: string | { id: string; slug?: string; shortId?: string; shortCode?: string }
): string {
  if (typeof slugOrEntity === "object" && slugOrEntity !== null) {
    return buildShortIdHref(getEntityShortId(slugOrEntity, "issue"));
  }
  const resolved = resolveShortUrlToken(slugOrEntity);
  if (resolved?.entityType === "issue") return resolved.canonicalHref;
  const cleaned = cleanShortToken(slugOrEntity);
  if (/^\d{3,6}$/.test(cleaned)) return buildShortIdHref(cleaned);
  return buildShortIdHref(getEntityShortId({ id: cleaned, slug: cleaned }, "issue"));
}

export function buildSurveyRouteHref(formId: string): string {
  return buildShortIdHref(formId);
}

export function buildCustomPageRouteHref(pageId: string): string {
  return buildShortIdHref(pageId);
}

function resolveIdTokenToRoute(
  matchedId: string,
  rawInput = ""
): AppRoute {
  const cleanId = safeDecodeSegment(cleanShortToken(matchedId));
  const canonicalPath = buildShortIdHref(cleanId);
  const lowerInput = rawInput.toLowerCase();

  if (lowerInput.includes("survey?") || lowerInput.includes("form?") || lowerInput.includes("/forms?") || lowerInput.includes("/survey?")) {
    return { kind: "survey", formId: cleanId, path: canonicalPath };
  }
  if (lowerInput.includes("page?") || lowerInput.includes("/page?")) {
    return { kind: "custom-page", pageId: cleanId, path: canonicalPath };
  }

  // 1. Check Custom Pages built in Elementor Page Builder
  if (getCustomPageByIdOrSlug(cleanId)) {
    return { kind: "custom-page", pageId: cleanId, path: canonicalPath };
  }

  // 2. Check customized existing page ID overrides
  const existingTarget = getExistingPageByUniqueId(cleanId);
  if (existingTarget) {
    return { kind: existingTarget, path: buildSectionRouteHref(existingTarget) };
  }

  // 3. Check Short URL Version Engine across articles, projects, issues, knowledge, sections, aliases
  const shortRes = resolveShortUrlToken(cleanId);
  if (shortRes) {
    switch (shortRes.entityType) {
      case "section": {
        const sec = shortRes.entityId;
        if (
          sec === "home" ||
          sec === "tek" ||
          sec === "letra" ||
          sec === "crea" ||
          sec === "genr" ||
          sec === "now" ||
          sec === "projects" ||
          sec === "github" ||
          sec === "work" ||
          sec === "journal" ||
          sec === "issues" ||
          sec === "knowledge" ||
          sec === "about" ||
          sec === "contact" ||
          sec === "privacy"
        ) {
          return { kind: sec, path: shortRes.canonicalHref };
        }
        return { kind: "home", path: buildSectionRouteHref("home") };
      }
      case "article":
        return {
          kind: "article-detail",
          slugOrId: shortRes.shortId,
          path: shortRes.canonicalHref,
        };
      case "project":
        return {
          kind: "project-detail",
          slugOrId: shortRes.shortId,
          path: shortRes.canonicalHref,
        };
      case "issue":
        return {
          kind: "issue-detail",
          slugOrId: shortRes.shortId,
          path: shortRes.canonicalHref,
        };
      case "knowledge":
        return {
          kind: "knowledge",
          path: buildSectionRouteHref("knowledge"),
        };
      case "custom-page":
        return {
          kind: "custom-page",
          pageId: shortRes.entityId,
          path: shortRes.canonicalHref,
        };
      case "survey":
        return {
          kind: "survey",
          formId: shortRes.entityId,
          path: shortRes.canonicalHref,
        };
    }
  }

  // 4. Fallback to Survey Form lookup (e.g., "1234" or new survey IDs)
  if (getSurveyFormByIdOrSlug(cleanId) || /^\d+$/.test(cleanId)) {
    return { kind: "survey", formId: cleanId, path: canonicalPath };
  }

  return { kind: "survey", formId: cleanId, path: canonicalPath };
}

export function extractQueryIdFromWindowLocation(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const pathname = window.location.pathname || "";
    const search = window.location.search || "";
    if (search) {
      const sp = new URLSearchParams(search);
      const idParam = sp.get("id");
      if (idParam && idParam.trim()) return idParam.trim();
      // Support bare query `?17899` at `/id?17899` or `/?17899`
      const bareMatch = search.match(/^\?([A-Za-z0-9_-]+)(?:&|$)/);
      if (bareMatch && (pathname.endsWith("/id") || pathname === "/" || /^\d+$/.test(bareMatch[1]))) {
        return bareMatch[1];
      }
    }
    const parenPath = pathname.match(/\/\((?:id|survey|form|page)\?([^)]+)\)/i);
    if (parenPath?.[1]) return parenPath[1].trim();
  } catch {
    return null;
  }
  return null;
}

export function parseAppRoute(hash: string, searchQuery?: string): AppRoute {
  const rawHash = (hash || "").trim();

  // If browser arrived at `/id?17899` or `/?id=17899` with no hash (or bare `#`)
  if ((!rawHash || rawHash === "#" || rawHash === "#/") && searchQuery) {
    const sp = new URLSearchParams(searchQuery);
    const idParam = sp.get("id");
    if (idParam?.trim()) {
      return resolveIdTokenToRoute(idParam.trim(), searchQuery);
    }
    const bareMatch = searchQuery.match(/^\?([A-Za-z0-9_-]+)(?:&|$)/);
    if (bareMatch?.[1]) {
      return resolveIdTokenToRoute(bareMatch[1], searchQuery);
    }
  }

  // 1. Legacy parenthesized pattern matching: #(id?17899), #(survey?1234), #(page?1234)
  const parenMatch = rawHash.match(/\((?:id|survey|form|page)\?([^)&?]+)(?:[&?][^)]*)?\)/i);
  if (parenMatch) {
    return resolveIdTokenToRoute(parenMatch[1].trim(), rawHash);
  }

  // 2. Canonical pattern matching for #id?17899, #/id?17899, or #?17899 (excluding #/page?id=... and #/forms?id=...)
  const bareIdMatch = rawHash.match(/^#\/?(?:(?:id|survey|form|page)\?(?!id=)|\?)([A-Za-z0-9_-]+)/i);
  if (bareIdMatch) {
    return resolveIdTokenToRoute(bareIdMatch[1].trim(), rawHash);
  }

  const withoutHash = rawHash.replace(/^#/, "");
  const [rawPath, rawQuery] = withoutHash.split("?");
  const cleaned = rawPath.replace(/^\/+|\/+$/g, "");
  const queryParams = new URLSearchParams(rawQuery || "");
  const queryId = queryParams.get("id");

  if (!cleaned || cleaned === "home") {
    if (queryId) {
      return resolveIdTokenToRoute(queryId, rawHash);
    }
    return { kind: "home", path: buildSectionRouteHref("home") };
  }

  if (cleaned.toLowerCase() === "id") {
    if (queryId) {
      return resolveIdTokenToRoute(queryId, rawHash);
    }
    if (rawQuery && /^[A-Za-z0-9_-]+$/.test(rawQuery.trim())) {
      return resolveIdTokenToRoute(rawQuery.trim(), rawHash);
    }
  }

  const parts = cleaned.split("/").filter(Boolean);
  const head = parts[0].toLowerCase();
  const second = parts[1] ? safeDecodeSegment(parts[1]) : null;
  const third = parts[2] ? safeDecodeSegment(parts[2]) : null;

  switch (head) {
    case "survey":
    case "forms":
    case "form": {
      const formId = second || queryId || "1234";
      return {
        kind: "survey",
        formId,
        path: buildShortIdHref(formId),
      };
    }

    case "page":
    case "pages": {
      const pageId = second || queryId || "1234";
      return {
        kind: "custom-page",
        pageId,
        path: buildShortIdHref(pageId),
      };
    }

    case "tek":
    case "letra":
    case "crea":
    case "genr":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: head, path: buildSectionRouteHref(head) };

    case "now":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "now", path: buildSectionRouteHref("now") };

    case "projects":
      if (second) {
        return {
          kind: "project-detail",
          slugOrId: second,
          path: `#/projects/${encodeURIComponent(second)}`,
        };
      }
      return { kind: "projects", path: buildSectionRouteHref("projects") };

    case "github":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "github", path: buildSectionRouteHref("github") };

    case "work":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "work", path: buildSectionRouteHref("work") };

    case "journal":
      if (second === "issues") {
        if (third) {
          return {
            kind: "issue-detail",
            slugOrId: third,
            path: `#/journal/issues/${encodeURIComponent(third)}`,
          };
        }
        return { kind: "issues", path: buildSectionRouteHref("issues") };
      }
      if (second) {
        return {
          kind: "article-detail",
          slugOrId: second,
          path: `#/journal/${encodeURIComponent(second)}`,
        };
      }
      return { kind: "journal", path: buildSectionRouteHref("journal") };

    case "knowledge":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "knowledge", path: buildSectionRouteHref("knowledge") };

    case "about":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "about", path: buildSectionRouteHref("about") };

    case "contact":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "contact", path: buildSectionRouteHref("contact") };

    case "privacy":
    case "privacy-policy":
    case "policy":
      if (parts.length > 1) {
        return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
      }
      return { kind: "privacy", path: buildSectionRouteHref("privacy") };

    case "admin": {
      if (!second) {
        return { kind: "admin", adminSection: "overview", path: "#/admin" };
      }
      const normalized = second.toLowerCase();
      if (isAdminWorkspaceSection(normalized)) {
        return {
          kind: "admin",
          adminSection: normalized,
          path: buildAdminRouteHref(normalized),
        };
      }
      return {
        kind: "admin",
        adminSection: "overview",
        invalidSubSection: second,
        path: "#/admin",
      };
    }

    default:
      return { kind: "not-found", rawHash: hash, path: `#/${cleaned}` };
  }
}

export function getPublicSectionForRoute(route: AppRoute): HubRouteSection {
  switch (route.kind) {
    case "home":
      return "home";
    case "tek":
      return "tek";
    case "letra":
      return "letra";
    case "crea":
      return "crea";
    case "genr":
      return "genr";
    case "now":
      return "now";
    case "projects":
    case "project-detail":
      return "projects";
    case "github":
      return "github";
    case "work":
      return "work";
    case "journal":
    case "article-detail":
    case "issues":
    case "issue-detail":
      return "journal";
    case "knowledge":
      return "knowledge";
    case "about":
      return "about";
    case "contact":
      return "contact";
    case "privacy":
      return "privacy";
    case "survey":
      return "survey";
    case "custom-page":
      return "custom-page";
    case "admin":
      return "admin";
    case "not-found":
      return "not-found";
  }
}

export function toLegacyRoute(route: AppRoute): HubRoute {
  switch (route.kind) {
    case "project-detail":
      return { section: "projects", param: route.slugOrId, subParam: null };
    case "issues":
      return { section: "journal", param: "issues", subParam: null };
    case "issue-detail":
      return { section: "journal", param: "issues", subParam: route.slugOrId };
    case "article-detail":
      return { section: "journal", param: route.slugOrId, subParam: null };
    case "survey":
      return { section: "survey", param: route.formId, subParam: null };
    case "custom-page":
      return { section: "custom-page", param: route.pageId, subParam: null };
    case "admin":
      return { section: "admin", param: route.adminSection, subParam: null };
    case "not-found":
      return { section: "not-found", param: route.rawHash || null, subParam: null };
    default:
      return { section: getPublicSectionForRoute(route), param: null, subParam: null };
  }
}

export function navigateToHash(href: string): void {
  if (typeof window === "undefined") return;
  const target = href.startsWith("#") ? href : `#/${href.replace(/^\/+/, "")}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}
