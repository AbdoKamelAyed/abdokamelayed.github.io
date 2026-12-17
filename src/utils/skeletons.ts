import type { HubRoute } from "./breadcrumbs";

export type SkeletonVariant =
  | "home"
  | "now"
  | "projects-grid"
  | "project-detail"
  | "github"
  | "work"
  | "journal-list"
  | "journal-issues"
  | "article-detail"
  | "issue-detail"
  | "knowledge"
  | "about"
  | "contact"
  | "admin";

export function resolveSkeletonVariant(route: HubRoute): SkeletonVariant {
  switch (route.section) {
    case "home":
    case "genr":
      return "home";
    case "tek":
    case "github":
      return "github";
    case "letra":
      return "journal-list";
    case "crea":
      return "projects-grid";
    case "projects":
      return route.param ? "project-detail" : "projects-grid";
    case "now":
      return "now";
    case "work":
      return "work";
    case "journal":
      if (route.param === "issues") {
        return route.subParam ? "issue-detail" : "journal-issues";
      }
      return route.param ? "article-detail" : "journal-list";
    case "knowledge":
      return "knowledge";
    case "about":
      return "about";
    case "contact":
    case "privacy":
      return "contact";
    case "admin":
      return "admin";
    case "survey":
    case "custom-page":
    case "not-found":
    default:
      return "home";
  }
}
