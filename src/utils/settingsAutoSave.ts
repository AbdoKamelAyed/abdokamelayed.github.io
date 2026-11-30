import type { Lang } from "../types/hub";
import type { CanvasPatternKind } from "./designThemes";
import type { FontScale } from "./typography";
import { L } from "./i18n";

export type SettingsAutoSaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

export const DEFAULT_SETTINGS_AUTOSAVE_DELAY_MS = 900;

export interface SettingsAutoSaveSnapshotInput {
  siteName: string;
  shortTitle: string;
  domain: string;
  version: string;
  defaultAuthor: string;
  defaultLanguage: Lang;
  designThemeId: string;
  canvasPattern: CanvasPatternKind;
  defaultTheme: "light" | "dark";
  defaultGlassMode: boolean;
  defaultFontScale: FontScale;
  showBreadcrumbs: boolean;
  showReadingProgress: boolean;
  enableGlobalSearch: boolean;
  primaryAccent: string;
  secondaryAccent: string;
  seoEn: string;
  seoAr: string;
  faviconUrl?: string;
  ogImage: string;
  twitterHandle: string;
  seoKeywordsInput: string;
  fullNameEn: string;
  fullNameAr: string;
  githubUsername: string;
  avatarUrl: string;
  roleTitleEn: string;
  roleTitleAr: string;
  locationEn: string;
  headlineEn: string;
  headlineAr: string;
  bioEn: string;
  bioAr: string;
  missionEn: string;
  interestsInput: string;
  email: string;
  linkedin: string;
  websiteUrl: string;
  otherLinks: { label: string; url: string }[];
}

export function computeSettingsSnapshotFingerprint(input: SettingsAutoSaveSnapshotInput): string {
  return JSON.stringify([
    input.siteName,
    input.shortTitle,
    input.domain,
    input.version,
    input.defaultAuthor,
    input.defaultLanguage,
    input.designThemeId,
    input.canvasPattern,
    input.defaultTheme,
    input.defaultGlassMode,
    input.defaultFontScale,
    input.showBreadcrumbs,
    input.showReadingProgress,
    input.enableGlobalSearch,
    input.primaryAccent,
    input.secondaryAccent,
    input.seoEn,
    input.seoAr,
    input.faviconUrl || "",
    input.ogImage,
    input.twitterHandle,
    input.seoKeywordsInput,
    input.fullNameEn,
    input.fullNameAr,
    input.githubUsername,
    input.avatarUrl,
    input.roleTitleEn,
    input.roleTitleAr,
    input.locationEn,
    input.headlineEn,
    input.headlineAr,
    input.bioEn,
    input.bioAr,
    input.missionEn,
    input.interestsInput,
    input.email,
    input.linkedin,
    input.websiteUrl,
    input.otherLinks.map((lnk) => [lnk.label, lnk.url]),
  ]);
}

export function shouldTriggerAutoSave(params: {
  autoSaveEnabled: boolean;
  currentFingerprint: string;
  lastSavedFingerprint: string;
}): boolean {
  if (!params.autoSaveEnabled) return false;
  return params.currentFingerprint !== params.lastSavedFingerprint;
}

export function formatAutoSaveTimeLabel(iso: string | null, lang: Lang): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso.slice(11, 19);
  }
}

export interface AutoSaveStatusPresentation {
  label: string;
  tone: "neutral" | "pending" | "saving" | "saved" | "error";
  ariaLive: "polite" | "assertive";
}

export function formatAutoSaveStatusCopy(params: {
  status: SettingsAutoSaveStatus;
  autoSaveEnabled: boolean;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  errorMessage?: string | null;
  lang: Lang;
}): AutoSaveStatusPresentation {
  const { status, autoSaveEnabled, hasUnsavedChanges, lastSavedAt, errorMessage, lang } = params;

  if (status === "error") {
    return {
      label: errorMessage
        ? L(`Auto-save failed: ${errorMessage}`, `فشل الحفظ التلقائي: ${errorMessage}`, lang)
        : L("Auto-save failed — use Save All Site Settings", "فشل الحفظ التلقائي — استخدم زر الحفظ", lang),
      tone: "error",
      ariaLive: "assertive",
    };
  }

  if (!autoSaveEnabled) {
    return {
      label: hasUnsavedChanges
        ? L("Auto-save paused · Unsaved changes", "الحفظ التلقائي متوقف · توجد تغييرات غير محفوظة", lang)
        : L("Auto-save paused", "الحفظ التلقائي متوقف", lang),
      tone: hasUnsavedChanges ? "pending" : "neutral",
      ariaLive: "polite",
    };
  }

  if (status === "saving") {
    return {
      label: L("Saving changes...", "جارٍ حفظ الإعدادات...", lang),
      tone: "saving",
      ariaLive: "polite",
    };
  }

  if (status === "pending" || hasUnsavedChanges) {
    return {
      label: L("Unsaved changes · auto-saving...", "تغييرات معلقة · جارٍ الحفظ التلقائي...", lang),
      tone: "pending",
      ariaLive: "polite",
    };
  }

  if (status === "saved" && lastSavedAt) {
    const timeText = formatAutoSaveTimeLabel(lastSavedAt, lang);
    return {
      label: timeText
        ? L(`All changes auto-saved at ${timeText}`, `تم الحفظ التلقائي في ${timeText}`, lang)
        : L("All changes auto-saved", "تم الحفظ التلقائي لجميع التغييرات", lang),
      tone: "saved",
      ariaLive: "polite",
    };
  }

  return {
    label: L("Auto-save ready", "الحفظ التلقائي جاهز", lang),
    tone: "neutral",
    ariaLive: "polite",
  };
}
