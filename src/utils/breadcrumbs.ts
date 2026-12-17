import type { HubDatasets, Lang } from "../types/hub";
import { L, loc, t } from "./i18n";

import { getAdminModuleLabel, isAdminWorkspaceSection } from "./adminPermissions";
import {
  buildSectionRouteHref,
  buildShortIdHref,
  getCanonicalShortHrefForArticle,
  getCanonicalShortHrefForIssue,
  getCanonicalShortHrefForProject,
  matchArticleByToken,
  matchIssueByToken,
  matchProjectByToken,
} from "./shortUrlEngine";

export type HubRouteSection =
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
  | "privacy"
  | "survey"
  | "custom-page"
  | "admin"
  | "not-found";

export interface HubRoute {
  section: HubRouteSection;
  param?: string | null;
  subParam?: string | null;
}

export interface BreadcrumbItem {
  id: string;
  label: string;
  href: string;
  current: boolean;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function buildBreadcrumbs(
  route: HubRoute,
  data: HubDatasets,
  lang: Lang
): BreadcrumbItem[] {
  if (route.section === "home") {
    return [];
  }

  const homeHref = buildSectionRouteHref("home");

  const items: BreadcrumbItem[] = [
    {
      id: "home",
      label: t("nav.home", lang),
      href: homeHref,
      current: false,
    },
  ];

  const param = route.param ? safeDecode(route.param) : null;
  const subParam = route.subParam ? safeDecode(route.subParam) : null;

  switch (route.section) {
    case "projects": {
      items.push({
        id: "projects",
        label: t("nav.projects", lang),
        href: buildSectionRouteHref("projects"),
        current: !param,
      });
      if (param) {
        const project = matchProjectByToken(data.projects || [], param);
        items.push({
          id: `project-${param}`,
          label: project ? loc(project.name, lang) : param,
          href: project ? getCanonicalShortHrefForProject(project) : buildShortIdHref(param),
          current: true,
        });
      }
      break;
    }

    case "journal": {
      items.push({
        id: "journal",
        label: t("nav.journal", lang),
        href: buildSectionRouteHref("journal"),
        current: !param,
      });
      if (param === "issues") {
        items.push({
          id: "journal-issues",
          label: L("Editions & Issues", "الأعداد والإصدارات", lang),
          href: buildSectionRouteHref("issues"),
          current: !subParam,
        });
        if (subParam) {
          const issue = matchIssueByToken(data.issues || [], subParam);
          const issueLabel = issue
            ? `${issue.issueNumber} — ${loc(issue.title, lang)}`
            : subParam;
          items.push({
            id: `issue-${subParam}`,
            label: issueLabel,
            href: issue ? getCanonicalShortHrefForIssue(issue) : buildShortIdHref(subParam),
            current: true,
          });
        }
      } else if (param) {
        const article = matchArticleByToken(data.articles || [], param);
        items.push({
          id: `article-${param}`,
          label: article ? loc(article.title, lang) : param,
          href: article ? getCanonicalShortHrefForArticle(article) : buildShortIdHref(param),
          current: true,
        });
      }
      break;
    }

    case "github":
      items.push({
        id: "github",
        label: t("nav.github", lang),
        href: buildSectionRouteHref("github"),
        current: true,
      });
      break;

    case "tek":
      items.push({
        id: "tek",
        label: t("nav.tek", lang),
        href: buildSectionRouteHref("tek"),
        current: true,
      });
      break;

    case "letra":
      items.push({
        id: "letra",
        label: t("nav.letra", lang),
        href: buildSectionRouteHref("letra"),
        current: true,
      });
      break;

    case "crea":
      items.push({
        id: "crea",
        label: t("nav.crea", lang),
        href: buildSectionRouteHref("crea"),
        current: true,
      });
      break;

    case "genr":
      items.push({
        id: "genr",
        label: t("nav.genr", lang),
        href: buildSectionRouteHref("genr"),
        current: true,
      });
      break;

    case "now":
      items.push({
        id: "now",
        label: t("nav.now", lang),
        href: buildSectionRouteHref("now"),
        current: true,
      });
      break;

    case "work":
      items.push({
        id: "work",
        label: t("nav.work", lang),
        href: buildSectionRouteHref("work"),
        current: true,
      });
      break;

    case "knowledge":
      items.push({
        id: "knowledge",
        label: t("nav.knowledge", lang),
        href: buildSectionRouteHref("knowledge"),
        current: true,
      });
      break;

    case "about":
      items.push({
        id: "about",
        label: t("nav.about", lang),
        href: buildSectionRouteHref("about"),
        current: true,
      });
      break;

    case "contact":
      items.push({
        id: "contact",
        label: t("nav.contact", lang),
        href: buildSectionRouteHref("contact"),
        current: true,
      });
      break;

    case "privacy":
      items.push({
        id: "privacy",
        label: t("nav.privacy", lang),
        href: buildSectionRouteHref("privacy"),
        current: true,
      });
      break;

    case "survey":
      items.push({
        id: "survey",
        label: L("Survey Form", "استبيان", lang),
        href: param ? buildShortIdHref(param) : homeHref,
        current: true,
      });
      break;

    case "custom-page":
      items.push({
        id: "custom-page",
        label: L("Modular Page", "صفحة معيارية", lang),
        href: param ? buildShortIdHref(param) : homeHref,
        current: true,
      });
      break;

    case "admin":
      items.push({
        id: "admin",
        label: L("Admin Workspace", "مساحة الإدارة", lang),
        href: "#/admin",
        current: !param || param === "overview",
      });
      if (param && param !== "overview" && isAdminWorkspaceSection(param)) {
        items.push({
          id: `admin-${param}`,
          label: getAdminModuleLabel(param, lang),
          href: `#/admin/${param}`,
          current: true,
        });
      }
      break;

    case "not-found":
      items.push({
        id: "not-found",
        label: L("Not Found", "غير موجود", lang),
        href: homeHref,
        current: true,
      });
      break;
  }

  return items;
}
