import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  KeyRound,
  Palette,
  Plus,
  SearchCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  GitCommitHorizontal,
  Upload,
  User,
  Users,
  XCircle,
  Image as ImageIcon,
  Link2,
  RotateCcw,
} from "lucide-react";
import type { HubDatasets, Lang } from "../../types/hub";
import { saveLocalDraft, savePublishedDataset, updateDatasetCache } from "../../services/dataService";
import {
  resolveGitHubSyncTargetFromSettings,
  syncLocalDraftsToGitHubRepo,
  writeTextFileToGitHubRepo,
} from "../../services/githubStorageService";
import { readFileAsDataUrl } from "../../services/mediaLibraryService";
import { ActionButton, OrbitalSpinner } from "../ActionButton";
import {
  evaluatePassphraseStrength,
  listAdminAccounts,
  removeAdminAccount,
  setupAdminCredential,
  type AdminAccountRecord,
} from "../../utils/adminAuth";
import { safeMediaUrl } from "../../utils/analytics";
import {
  BACKGROUND_PATTERN_OPTIONS,
  DEFAULT_DESIGN_THEME_ID,
  DESIGN_THEMES,
  getDesignThemeById,
  type CanvasPatternKind,
} from "../../utils/designThemes";
import { FONT_SCALES, normalizeFontScale, type FontScale } from "../../utils/typography";
import { L, loc } from "../../utils/i18n";
import {
  analyzeSeoAudit,
  applyFaviconToDocument,
  buildGeneratedSvgFaviconDataUrl,
  evaluateAgenticAiReadiness,
  generateLlmsFullTxt,
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
} from "../../utils/seoEngine";
import { generateSeoSuggestions, mergeSuggestedKeywords } from "../../utils/seoDataset";
import { resolveLinkPreviewImage } from "../../utils/socialShare";
import {
  computeSettingsSnapshotFingerprint,
  DEFAULT_SETTINGS_AUTOSAVE_DELAY_MS,
  formatAutoSaveStatusCopy,
  shouldTriggerAutoSave,
  type SettingsAutoSaveStatus,
} from "../../utils/settingsAutoSave";
import { AuthorAvatar, DEFAULT_AUTHOR_AVATAR } from "../AuthorProfileCard";
import { InternalProfilesEditor } from "./InternalProfilesEditor";

import { maskGitHubToken, purgeLegacyPlaintextGitHubTokens } from "../../utils/tokenVault";
import { createWorkspaceSnapshot, saveWorkspaceSnapshot } from "../../utils/versionTimeline";
import {
  buildShortIdHref,
  createShortUrlVersion,
  deleteShortUrlVersion,
  listAllShortUrlRecords,
  setActiveShortUrlVersion,
  type ShortUrlRecord,
} from "../../utils/shortUrlEngine";

type SettingsSubTab = "theme" | "profiles" | "controls" | "seo" | "security";

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const SiteSettingsPanel: React.FC<{
  data: HubDatasets;
  lang: Lang;
  adminUsername: string;
  githubToken?: string;
  onChangeGithubToken?: (token: string) => void;
  onOpenGithubVault?: () => void;
  onUpdateData: (updater: (prev: HubDatasets) => HubDatasets) => void;
  onApplyWebsiteTheme: (website: HubDatasets["website"]) => void;
  onNotify: (msg: string) => void;
  onAudit: (action: string, target: string) => void;
  onDownloadJson: (filename: string, payload: unknown) => void;
}> = ({
  data,
  lang,
  adminUsername,
  githubToken,
  onChangeGithubToken,
  onOpenGithubVault,
  onUpdateData,
  onApplyWebsiteTheme,
  onNotify,
  onAudit,
  onDownloadJson,
}) => {
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>("theme");

  // Website settings
  const [siteName, setSiteName] = useState(data.website.siteName);
  const [shortTitle, setShortTitle] = useState(data.website.shortTitle);
  const [domain, setDomain] = useState(data.website.domain);
  const [version, setVersion] = useState(data.website.version);
  const [defaultAuthor, setDefaultAuthor] = useState(
    data.website.defaultAuthor || loc(data.profileSettings.fullName, "en") || "Abdo Kamel"
  );
  const [defaultLanguage, setDefaultLanguage] = useState<Lang>(data.website.defaultLanguage);
  const [designThemeId, setDesignThemeId] = useState<string>(
    data.website.designThemeId || DEFAULT_DESIGN_THEME_ID
  );
  const [canvasPattern, setCanvasPattern] = useState<CanvasPatternKind>(
    data.website.canvasPattern || getDesignThemeById(data.website.designThemeId).canvasPattern || "blueprint-grid"
  );
  const [defaultTheme, setDefaultTheme] = useState<"light" | "dark">(data.website.defaultTheme);
  const [defaultGlassMode, setDefaultGlassMode] = useState(Boolean(data.website.defaultGlassMode));
  const [defaultFontScale, setDefaultFontScale] = useState<FontScale>(
    normalizeFontScale(data.website.defaultFontScale)
  );
  const [showBreadcrumbs, setShowBreadcrumbs] = useState<boolean>(
    data.website.showBreadcrumbs !== false
  );
  const [showReadingProgress, setShowReadingProgress] = useState<boolean>(
    data.website.showReadingProgress !== false
  );
  const [enableGlobalSearch, setEnableGlobalSearch] = useState<boolean>(
    data.website.enableGlobalSearch !== false
  );
  const [primaryAccent, setPrimaryAccent] = useState(data.website.primaryAccent || "#0f172a");
  const [secondaryAccent, setSecondaryAccent] = useState(data.website.secondaryAccent || "#2563eb");
  const [seoEn, setSeoEn] = useState(
    typeof data.website.seoDescription === "string"
      ? data.website.seoDescription
      : data.website.seoDescription.en || ""
  );
  const [seoAr, setSeoAr] = useState(
    typeof data.website.seoDescription === "string"
      ? data.website.seoDescription
      : data.website.seoDescription.ar || ""
  );
  const [ogImage, setOgImage] = useState(data.website.ogImage || DEFAULT_AUTHOR_AVATAR);
  const [faviconUrl, setFaviconUrl] = useState(data.website.faviconUrl || "/favicon.svg");
  const [faviconLetter, setFaviconLetter] = useState((data.website.shortTitle || "A").slice(0, 2));
  const [faviconShape, setFaviconShape] = useState<"rounded" | "circle" | "square">("rounded");
  const [faviconBg, setFaviconBg] = useState(data.website.primaryAccent || "#0f172a");
  const [faviconAccent, setFaviconAccent] = useState(data.website.secondaryAccent || "#2563eb");
  const [faviconImgError, setFaviconImgError] = useState(false);
  const [ogImgError, setOgImgError] = useState(false);
  const [twitterHandle, setTwitterHandle] = useState(data.website.twitterHandle || "");
  const [seoKeywordsInput, setSeoKeywordsInput] = useState((data.website.seoKeywords || []).join(", "));

  // Profile & author identity settings
  const [fullNameEn, setFullNameEn] = useState(
    typeof data.profileSettings.fullName === "string"
      ? data.profileSettings.fullName
      : data.profileSettings.fullName.en || ""
  );
  const [fullNameAr, setFullNameAr] = useState(
    typeof data.profileSettings.fullName === "string"
      ? data.profileSettings.fullName
      : data.profileSettings.fullName.ar || ""
  );
  const [githubUsername, setGithubUsername] = useState(data.profileSettings.githubUsername);
  const [avatarUrl, setAvatarUrl] = useState(data.profileSettings.avatarUrl || DEFAULT_AUTHOR_AVATAR);
  const [roleTitleEn, setRoleTitleEn] = useState(
    typeof data.profileSettings.roleTitle === "string"
      ? data.profileSettings.roleTitle
      : data.profileSettings.roleTitle?.en || ""
  );
  const [roleTitleAr, setRoleTitleAr] = useState(
    typeof data.profileSettings.roleTitle === "string"
      ? data.profileSettings.roleTitle
      : data.profileSettings.roleTitle?.ar || ""
  );
  const [locationEn, setLocationEn] = useState(
    typeof data.profileSettings.location === "string"
      ? data.profileSettings.location
      : data.profileSettings.location?.en || "Egypt"
  );
  const [headlineEn, setHeadlineEn] = useState(
    typeof data.profileSettings.headline === "string"
      ? data.profileSettings.headline
      : data.profileSettings.headline.en || ""
  );
  const [headlineAr, setHeadlineAr] = useState(
    typeof data.profileSettings.headline === "string"
      ? data.profileSettings.headline
      : data.profileSettings.headline.ar || ""
  );
  const [bioEn, setBioEn] = useState(
    typeof data.profileSettings.shortBio === "string"
      ? data.profileSettings.shortBio
      : data.profileSettings.shortBio.en || ""
  );
  const [bioAr, setBioAr] = useState(
    typeof data.profileSettings.shortBio === "string"
      ? data.profileSettings.shortBio
      : data.profileSettings.shortBio.ar || ""
  );
  const [missionEn, setMissionEn] = useState(
    typeof data.profileSettings.mission === "string"
      ? data.profileSettings.mission
      : data.profileSettings.mission.en || ""
  );
  const [interestsInput, setInterestsInput] = useState(data.profileSettings.technicalInterests.join(", "));
  const [email, setEmail] = useState(data.profileSettings.contact.email || "");
  const [linkedin, setLinkedin] = useState(data.profileSettings.contact.linkedin || "");
  const [websiteUrl, setWebsiteUrl] = useState(data.profileSettings.contact.website || "");
  const [otherLinks, setOtherLinks] = useState<{ label: string; url: string }[]>(
    data.profileSettings.contact.otherLinks || []
  );

  // Admin Vault passphrase & multi-account directory
  const [vaultUser, setVaultUser] = useState(adminUsername);
  const [newPass, setNewPass] = useState("");
  const [vaultStatus, setVaultStatus] = useState("");
  const [accounts, setAccounts] = useState<AdminAccountRecord[]>(() => listAdminAccounts());

  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const faviconFileInputRef = useRef<HTMLInputElement | null>(null);
  const ogFileInputRef = useRef<HTMLInputElement | null>(null);
  const passStrength = evaluatePassphraseStrength(newPass);

  const [shortUrlRecords, setShortUrlRecords] = useState<ShortUrlRecord[]>(() =>
    listAllShortUrlRecords(data)
  );
  const [shortUrlFilter, setShortUrlFilter] = useState("");
  const [shortAliasDrafts, setShortAliasDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setShortUrlRecords(listAllShortUrlRecords(data));
  }, [data]);

  const filteredShortUrlRecords = useMemo(() => {
    const q = shortUrlFilter.trim().toLowerCase();
    if (!q) return shortUrlRecords;
    return shortUrlRecords.filter(
      (rec) =>
        rec.label.toLowerCase().includes(q) ||
        rec.canonicalCode.toLowerCase().includes(q) ||
        rec.entityType.toLowerCase().includes(q) ||
        rec.versions.some((v) => v.code.toLowerCase().includes(q))
    );
  }, [shortUrlRecords, shortUrlFilter]);

  const liveSeoData: HubDatasets = useMemo(
    () => ({
      ...data,
      website: {
        ...data.website,
        siteName,
        shortTitle,
        domain,
        ogImage,
        faviconUrl,
        twitterHandle,
        seoKeywords: seoKeywordsInput.split(",").map((s) => s.trim()).filter(Boolean),
        seoDescription: { en: seoEn, ar: seoAr || seoEn },
      },
      profileSettings: {
        ...data.profileSettings,
        avatarUrl,
        fullName: { en: fullNameEn, ar: fullNameAr || fullNameEn },
      },
    }),
    [
      data,
      siteName,
      shortTitle,
      domain,
      ogImage,
      faviconUrl,
      twitterHandle,
      seoKeywordsInput,
      seoEn,
      seoAr,
      avatarUrl,
      fullNameEn,
      fullNameAr,
    ]
  );

  const resolvedOgPreview = useMemo(
    () => resolveLinkPreviewImage(ogImage, avatarUrl, domain),
    [ogImage, avatarUrl, domain]
  );

  const resolvedFaviconPreview = useMemo(() => {
    const c = (faviconUrl || "").trim();
    const safe = c ? safeMediaUrl(c) || (c.startsWith("/") ? c : "") : "";
    return safe || "/favicon.svg";
  }, [faviconUrl]);

  const seoDiagnostics = useMemo(() => analyzeSeoAudit(liveSeoData, lang), [liveSeoData, lang]);
  const seoPassed = seoDiagnostics.filter((d) => d.status === "pass").length;
  const seoSuggestions = useMemo(() => generateSeoSuggestions(liveSeoData, lang), [liveSeoData, lang]);
  const agenticReadiness = useMemo(() => evaluateAgenticAiReadiness(liveSeoData, lang), [liveSeoData, lang]);
  const [agenticPreviewTab, setAgenticPreviewTab] = useState<"llms" | "llms-full" | "robots" | "sitemap">("llms");
  const [pushingSeoBundle, setPushingSeoBundle] = useState(false);
  const [seoBundleStatus, setSeoBundleStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [seoCopiedKey, setSeoCopiedKey] = useState("");

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify(L("Please select an image file for the author portrait.", "يرجى اختيار ملف صورة لصورة الكاتب.", lang));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onNotify(L("Portrait image must be under 2 MB.", "حجم صورة الكاتب يجب أن يقل عن 2 ميجابايت.", lang));
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    if (safeMediaUrl(dataUrl)) {
      setAvatarUrl(dataUrl);
      onNotify(L("Portrait loaded into draft. Click Save All Site Settings to apply.", "تم تحميل الصورة. اضغط حفظ الإعدادات لتطبيقها.", lang));
    }
    e.target.value = "";
  };

  const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify(L("Please select an image or SVG file for the favicon.", "يرجى اختيار ملف صورة أو SVG للأيقونة.", lang));
      return;
    }
    if (file.size > 512 * 1024) {
      onNotify(L("Favicon file should be under 512 KB.", "يجب أن يقل حجم الأيقونة عن 512 كيلوبايت.", lang));
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl) {
      setFaviconImgError(false);
      setFaviconUrl(dataUrl);
      applyFaviconToDocument(dataUrl);
      onNotify(L("Favicon updated cleanly.", "تم تحديث أيقونة الموقع بنجاح.", lang));
    }
    e.target.value = "";
  };

  const handleOgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify(L("Please select an image file for OpenGraph preview.", "يرجى اختيار ملف صورة للمشاركة الاجتماعية.", lang));
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onNotify(L("OpenGraph cover image must be under 3 MB.", "يجب أن يقل حجم صورة الغلاف عن 3 ميجابايت.", lang));
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    if (safeMediaUrl(dataUrl)) {
      setOgImgError(false);
      setOgImage(dataUrl);
      onNotify(L("OpenGraph cover loaded cleanly.", "تم تحميل صورة المشاركة الاجتماعية.", lang));
    }
    e.target.value = "";
  };

  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [autoSaveStatus, setAutoSaveStatus] = useState<SettingsAutoSaveStatus>("idle");
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string | null>(null);
  const [autoSaveError, setAutoSaveError] = useState<string | null>(null);

  const currentFingerprint = useMemo(
    () =>
      computeSettingsSnapshotFingerprint({
        siteName,
        shortTitle,
        domain,
        version,
        defaultAuthor,
        defaultLanguage,
        designThemeId,
        canvasPattern,
        defaultTheme,
        defaultGlassMode,
        defaultFontScale,
        showBreadcrumbs,
        showReadingProgress,
        enableGlobalSearch,
        primaryAccent,
        secondaryAccent,
        seoEn,
        seoAr,
        ogImage,
        faviconUrl,
        twitterHandle,
        seoKeywordsInput,
        fullNameEn,
        fullNameAr,
        githubUsername,
        avatarUrl,
        roleTitleEn,
        roleTitleAr,
        locationEn,
        headlineEn,
        headlineAr,
        bioEn,
        bioAr,
        missionEn,
        interestsInput,
        email,
        linkedin,
        websiteUrl,
        otherLinks,
      }),
    [
      siteName,
      shortTitle,
      domain,
      version,
      defaultAuthor,
      defaultLanguage,
      designThemeId,
      canvasPattern,
      defaultTheme,
      defaultGlassMode,
      defaultFontScale,
      showBreadcrumbs,
      showReadingProgress,
      enableGlobalSearch,
      primaryAccent,
      secondaryAccent,
      seoEn,
      seoAr,
      ogImage,
      faviconUrl,
      twitterHandle,
      seoKeywordsInput,
      fullNameEn,
      fullNameAr,
      githubUsername,
      avatarUrl,
      roleTitleEn,
      roleTitleAr,
      locationEn,
      headlineEn,
      headlineAr,
      bioEn,
      bioAr,
      missionEn,
      interestsInput,
      email,
      linkedin,
      websiteUrl,
      otherLinks,
    ]
  );

  const lastSavedFingerprintRef = useRef<string>(currentFingerprint);
  const currentFingerprintRef = useRef<string>(currentFingerprint);
  currentFingerprintRef.current = currentFingerprint;
  const autoSaveEnabledRef = useRef<boolean>(autoSaveEnabled);
  autoSaveEnabledRef.current = autoSaveEnabled;
  const debounceTimerRef = useRef<number | null>(null);

  const persistSettingsSnapshot = (options?: { silent?: boolean }) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const ts = new Date().toISOString();

    const nextWebsite = {
      ...data.website,
      siteName: siteName.trim() || "ABDO — Personal Digital Hub",
      shortTitle: shortTitle.trim() || "ABDO",
      domain: domain.trim() || "https://abdokamelayed.github.io",
      version: version.trim() || "1.0.0",
      defaultAuthor: defaultAuthor.trim() || "Abdo Kamel",
      ogImage: ogImage.trim() || avatarUrl.trim() || DEFAULT_AUTHOR_AVATAR,
      faviconUrl: faviconUrl.trim() || "/favicon.svg",
      twitterHandle: twitterHandle.trim() || undefined,
      seoKeywords: seoKeywordsInput.split(",").map((s) => s.trim()).filter(Boolean),
      defaultLanguage,
      designThemeId,
      canvasPattern,
      defaultTheme,
      defaultGlassMode,
      defaultFontScale,
      showBreadcrumbs,
      showReadingProgress,
      enableGlobalSearch,
      primaryAccent,
      secondaryAccent,
      seoDescription: {
        en: seoEn.trim(),
        ar: seoAr.trim() || seoEn.trim(),
      },
      updatedAt: ts,
    };

    const nextProfile = {
      ...data.profileSettings,
      fullName: {
        en: fullNameEn.trim() || "Abdo Kamel",
        ar: fullNameAr.trim() || fullNameEn.trim() || "عبدو كامل",
      },
      githubUsername: githubUsername.trim() || "AbdoKamelAyed",
      avatarUrl: avatarUrl.trim() || DEFAULT_AUTHOR_AVATAR,
      roleTitle: {
        en: roleTitleEn.trim() || "Software Engineer & Systems Builder",
        ar: roleTitleAr.trim() || roleTitleEn.trim() || "مهندس برمجيات ومطور أنظمة",
      },
      location: {
        en: locationEn.trim() || "Egypt",
        ar: typeof data.profileSettings.location === "object" ? data.profileSettings.location.ar : locationEn.trim(),
      },
      headline: {
        en: headlineEn.trim(),
        ar: headlineAr.trim() || headlineEn.trim(),
      },
      shortBio: {
        en: bioEn.trim(),
        ar: bioAr.trim() || bioEn.trim(),
      },
      mission: {
        en: missionEn.trim(),
        ar: typeof data.profileSettings.mission === "object" ? data.profileSettings.mission.ar : missionEn.trim(),
      },
      technicalInterests: interestsInput.split(",").map((s) => s.trim()).filter(Boolean),
      contact: {
        ...data.profileSettings.contact,
        email: email.trim(),
        linkedin: linkedin.trim(),
        website: websiteUrl.trim(),
        otherLinks: otherLinks.filter((l) => l.label.trim() && l.url.trim()),
      },
      updatedAt: ts,
    };

    try {
      saveLocalDraft("./data/settings/website.json", nextWebsite);
      saveLocalDraft("./data/settings/profile.json", nextProfile);
      savePublishedDataset("./data/settings/website.json", nextWebsite);
      savePublishedDataset("./data/settings/profile.json", nextProfile);
      updateDatasetCache("./data/settings/website.json", nextWebsite);
      updateDatasetCache("./data/settings/profile.json", nextProfile);
      onUpdateData((prev) => ({ ...prev, website: nextWebsite, profileSettings: nextProfile }));
      onApplyWebsiteTheme(nextWebsite);
      applyFaviconToDocument(nextWebsite.faviconUrl);

      lastSavedFingerprintRef.current = currentFingerprintRef.current;
      setAutoSaveError(null);
      setLastAutoSavedAt(ts);
      setAutoSaveStatus("saved");

      if (!options?.silent) {
        saveWorkspaceSnapshot(
          createWorkspaceSnapshot(
            { ...data, website: nextWebsite, profileSettings: nextProfile },
            {
              label: `Saved site & SEO settings (${nextWebsite.designThemeId || "default"})`,
              actor: data.profileSettings.githubUsername || "Owner",
              trigger: "settings",
            }
          )
        );
        onAudit("Updated Site Settings & SEO", nextWebsite.siteName);
        onNotify(L("Site, author profile, theme, and SEO settings saved.", "تم حفظ إعدادات الموقع والكاتب والمظهر وSEO.", lang));
      }
      return { nextWebsite, nextProfile };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to persist settings.";
      setAutoSaveError(msg);
      setAutoSaveStatus("error");
      if (!options?.silent) {
        onNotify(msg);
      }
      return { nextWebsite, nextProfile };
    }
  };

  const handleSaveSiteSettings = (e?: React.FormEvent) => {
    e?.preventDefault();
    return persistSettingsSnapshot({ silent: false });
  };

  const latestSilentPersistRef = useRef<() => void>(() => {});
  latestSilentPersistRef.current = () => {
    persistSettingsSnapshot({ silent: true });
  };

  useEffect(() => {
    const hasUnsaved = currentFingerprint !== lastSavedFingerprintRef.current;
    if (!hasUnsaved) {
      return;
    }

    if (!shouldTriggerAutoSave({
      autoSaveEnabled,
      currentFingerprint,
      lastSavedFingerprint: lastSavedFingerprintRef.current,
    })) {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      setAutoSaveStatus("pending");
      return;
    }

    setAutoSaveError(null);
    setAutoSaveStatus("pending");

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      setAutoSaveStatus("saving");
      latestSilentPersistRef.current();
    }, DEFAULT_SETTINGS_AUTOSAVE_DELAY_MS);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [currentFingerprint, autoSaveEnabled]);

  useEffect(() => {
    const flushPendingIfNeeded = () => {
      if (
        autoSaveEnabledRef.current &&
        currentFingerprintRef.current !== lastSavedFingerprintRef.current
      ) {
        latestSilentPersistRef.current();
      }
    };

    window.addEventListener("beforeunload", flushPendingIfNeeded);
    return () => {
      window.removeEventListener("beforeunload", flushPendingIfNeeded);
      flushPendingIfNeeded();
    };
  }, []);

  const hasUnsavedSettingsChanges = currentFingerprint !== lastSavedFingerprintRef.current;
  const autoSavePresentation = useMemo(
    () =>
      formatAutoSaveStatusCopy({
        status: autoSaveStatus,
        autoSaveEnabled,
        hasUnsavedChanges: hasUnsavedSettingsChanges,
        lastSavedAt: lastAutoSavedAt,
        errorMessage: autoSaveError,
        lang,
      }),
    [autoSaveStatus, autoSaveEnabled, hasUnsavedSettingsChanges, lastAutoSavedAt, autoSaveError, lang]
  );

  const syncTarget = useMemo(
    () => resolveGitHubSyncTargetFromSettings(data.githubSyncSettings),
    [data.githubSyncSettings]
  );

  const [pushingSettings, setPushingSettings] = useState(false);
  const [showSettingsPat, setShowSettingsPat] = useState(false);
  const [fallbackPat, setFallbackPat] = useState("");
  const githubPat = githubToken !== undefined ? githubToken : fallbackPat;
  const setGithubPat = (val: string) => {
    purgeLegacyPlaintextGitHubTokens();
    if (onChangeGithubToken) {
      onChangeGithubToken(val);
    } else {
      setFallbackPat(val);
    }
  };
  const [settingsPushStatus, setSettingsPushStatus] = useState<{
    ok: boolean;
    message: string;
    htmlUrl?: string;
  } | null>(null);

  const handlePushSettingsToGitHub = async () => {
    const res = handleSaveSiteSettings();
    const nextWebsite = res.nextWebsite;
    const nextProfile = res.nextProfile;

    if (!githubPat.trim()) {
      setShowSettingsPat(true);
      const msg = L(
        `Unlock your encrypted GitHub Token Vault or enter a session PAT (contents:write) below to push website and profile settings to ${syncTarget.owner}/${syncTarget.repo}.`,
        `افتح خزنة رمز GitHub المشفرة أو أدخل رمز الجلسة المؤقت (contents:write) بالأسفل لدفع إعدادات الموقع إلى ${syncTarget.owner}/${syncTarget.repo}.`,
        lang
      );
      setSettingsPushStatus({ ok: false, message: msg });
      onNotify(msg);
      return;
    }

    setPushingSettings(true);
    setSettingsPushStatus(null);
    try {
      const syncRes = await syncLocalDraftsToGitHubRepo({
        token: githubPat.trim(),
        owner: syncTarget.owner,
        repo: syncTarget.repo,
        branch: syncTarget.branch,
        drafts: [
          {
            datasetPath: "./data/settings/website.json",
            repoPath: "public/data/settings/website.json",
            payload: nextWebsite,
          },
          {
            datasetPath: "./data/settings/profile.json",
            repoPath: "public/data/settings/profile.json",
            payload: nextProfile,
          },
        ],
        commitMessagePrefix: "Update site and profile settings",
        allowOverwrite: true,
      });

      if (syncRes.synced.length > 0) {
        savePublishedDataset("./data/settings/website.json", nextWebsite);
        savePublishedDataset("./data/settings/profile.json", nextProfile);
        updateDatasetCache("./data/settings/website.json", nextWebsite);
        updateDatasetCache("./data/settings/profile.json", nextProfile);
        purgeLegacyPlaintextGitHubTokens();
        onAudit("Pushed Site Settings to GitHub", `${syncTarget.owner}/${syncTarget.repo}`);
        const msg = L(
          `Successfully pushed site settings and author profile to ${syncTarget.owner}/${syncTarget.repo} (${syncTarget.branch}).`,
          `تم دفع إعدادات الموقع والملف الشخصي بنجاح إلى ${syncTarget.owner}/${syncTarget.repo}.`,
          lang
        );
        setSettingsPushStatus({ ok: true, message: msg, htmlUrl: syncRes.synced[0].htmlUrl });
        onNotify(msg);
      } else {
        const errMsg = syncRes.failed[0]?.error || L("Failed to push settings to GitHub.", "تعذر دفع الإعدادات إلى GitHub.", lang);
        setSettingsPushStatus({ ok: false, message: errMsg });
        onNotify(errMsg);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to push settings to GitHub.";
      setSettingsPushStatus({ ok: false, message: errMsg });
      onNotify(errMsg);
    } finally {
      setPushingSettings(false);
    }
  };

  const handleCopyAgenticAsset = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setSeoCopiedKey(key);
      window.setTimeout(() => setSeoCopiedKey(""), 1600);
      onNotify(L(`Copied ${key} to clipboard.`, `تم نسخ ${key} إلى الحافظة.`, lang));
    } catch {
      onNotify(L("Clipboard access unavailable — use Download instead.", "تعذر النسخ — استخدم زر التنزيل.", lang));
    }
  };

  const handlePushSeoBundleToGitHub = async () => {
    persistSettingsSnapshot({ silent: true });
    if (!githubPat.trim()) {
      setShowSettingsPat(true);
      const msg = L(
        `Enter or unlock your GitHub Token (contents:write) to push robots.txt, sitemap.xml, llms.txt & llms-full.txt to ${syncTarget.owner}/${syncTarget.repo}.`,
        `أدخل أو افتح رمز GitHub لدفع حزمة SEO و Agentic AI إلى ${syncTarget.owner}/${syncTarget.repo}.`,
        lang
      );
      setSeoBundleStatus({ ok: false, message: msg });
      onNotify(msg);
      return;
    }

    setPushingSeoBundle(true);
    setSeoBundleStatus(null);
    const files: { path: string; content: string }[] = [
      { path: "public/robots.txt", content: generateRobotsTxt(domain) },
      { path: "public/sitemap.xml", content: generateSitemapXml(liveSeoData) },
      { path: "public/llms.txt", content: generateLlmsTxt(liveSeoData, lang) },
      { path: "public/llms-full.txt", content: generateLlmsFullTxt(liveSeoData, lang) },
    ];

    try {
      let pushedCount = 0;
      for (const file of files) {
        await writeTextFileToGitHubRepo({
          token: githubPat.trim(),
          owner: syncTarget.owner,
          repo: syncTarget.repo,
          branch: syncTarget.branch,
          path: file.path,
          content: file.content,
          commitMessage: `chore(seo): update ${file.path} for search & agentic discovery`,
          allowOverwrite: true,
        });
        pushedCount += 1;
      }
      onAudit("Pushed SEO & Agentic AI Bundle", `${syncTarget.owner}/${syncTarget.repo}`);
      const okMsg = L(
        `Pushed ${pushedCount} SEO & Agentic AI files (robots.txt, sitemap.xml, llms.txt, llms-full.txt) to ${syncTarget.owner}/${syncTarget.repo}.`,
        `تم رفع ${pushedCount} ملفات لـ SEO ووكلاء الذكاء الاصطناعي بنجاح إلى ${syncTarget.owner}/${syncTarget.repo}.`,
        lang
      );
      setSeoBundleStatus({ ok: true, message: okMsg });
      onNotify(okMsg);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to push SEO & Agentic bundle.";
      setSeoBundleStatus({ ok: false, message: errMsg });
      onNotify(errMsg);
    } finally {
      setPushingSeoBundle(false);
    }
  };

  const handleUpdatePassphrase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passStrength.valid) {
      setVaultStatus(L(passStrength.issues[0] || "Choose a stronger passphrase (min 8 chars + mix).", "اختر كلمة مرور أقوى (8 أحرف على الأقل مع أرقام أو رموز).", lang));
      return;
    }
    await setupAdminCredential(vaultUser, newPass, 8);
    setNewPass("");
    setAccounts(listAdminAccounts());
    onAudit("Rotated Admin Passphrase", vaultUser);
    setVaultStatus(L("PBKDF2 admin credential updated cleanly.", "تم تحديث كلمة مرور الإدارة (PBKDF2) بنجاح.", lang));
  };

  const selectedDirection = useMemo(() => getDesignThemeById(designThemeId), [designThemeId]);

  const handleSelectAdminDirection = (nextId: string) => {
    const picked = getDesignThemeById(nextId);
    setDesignThemeId(picked.id);
    setCanvasPattern(picked.canvasPattern);
    setDefaultTheme(picked.polarity);
    setDefaultGlassMode(picked.glassRecommended);
    setPrimaryAccent(picked.tokens.primary);
    setSecondaryAccent(picked.tokens.secondary);
    onApplyWebsiteTheme({
      ...data.website,
      designThemeId: picked.id,
      canvasPattern: picked.canvasPattern,
      defaultTheme: picked.polarity,
      defaultGlassMode: picked.glassRecommended,
      primaryAccent: picked.tokens.primary,
      secondaryAccent: picked.tokens.secondary,
    });
    onAudit("Previewed Design Direction", picked.id);
  };

  const handleSelectCanvasPattern = (nextPattern: CanvasPatternKind) => {
    setCanvasPattern(nextPattern);
    onUpdateData((prev) => ({
      ...prev,
      website: {
        ...prev.website,
        canvasPattern: nextPattern,
      },
    }));
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme-pattern", nextPattern);
    }
    onAudit("Updated Canvas Background Pattern", nextPattern);
  };

  return (
    <div className="space-y-6">
      {/* Focused Sub-tab Navigation + Auto-Save Status Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hub-border)] pb-3">
        <div
          role="tablist"
          aria-label={L("Site settings categories", "أقسام إعدادات الموقع", lang)}
          className="flex flex-wrap items-center gap-2"
        >
          {(
            [
              ["theme", Palette, L("Theme & Design Studio (15)", "استوديو التصميم (١٥)", lang)],
              ["profiles", Users, L("Internal Profiles & Bio", "الملفات الداخلية والسيرة", lang)],
              ["controls", SlidersHorizontal, L("Specific Site Controls", "إعدادات الموقع الدقيقة", lang)],
              ["seo", SearchCheck, L("SEO & Indexing", "محرك SEO والفهرسة", lang)],
              ["security", KeyRound, L("Security & Operators", "الأمان وحسابات الإدارة", lang)],
            ] as [SettingsSubTab, React.ComponentType<{ className?: string }>, string][]
          ).map(([subId, SubIcon, subLabel]) => (
            <button
              key={subId}
              type="button"
              role="tab"
              aria-selected={settingsSubTab === subId}
              data-testid={`settings-subtab-${subId}`}
              onClick={() => setSettingsSubTab(subId)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                settingsSubTab === subId
                  ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]"
                  : "border border-[var(--hub-border)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
              }`}
            >
              <SubIcon className="w-3.5 h-3.5" />
              <span>{subLabel}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="status"
            aria-live={autoSavePresentation.ariaLive}
            data-testid="settings-autosave-indicator"
            data-autosave-tone={autoSavePresentation.tone}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono inline-flex items-center gap-2 transition-colors ${
              autoSavePresentation.tone === "saved"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : autoSavePresentation.tone === "pending"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : autoSavePresentation.tone === "saving"
                ? "border-[var(--hub-secondary)]/45 bg-[var(--hub-secondary)]/10 text-[var(--hub-secondary)]"
                : autoSavePresentation.tone === "error"
                ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)]"
            }`}
          >
            {autoSavePresentation.tone === "saving" ? (
              <OrbitalSpinner className="w-3.5 h-3.5" />
            ) : autoSavePresentation.tone === "saved" ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : autoSavePresentation.tone === "pending" ? (
              <Clock className="w-3.5 h-3.5 shrink-0" />
            ) : autoSavePresentation.tone === "error" ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Check className="w-3.5 h-3.5 shrink-0 opacity-70" />
            )}
            <span>{autoSavePresentation.label}</span>
          </div>

          <button
            type="button"
            data-testid="settings-autosave-toggle"
            aria-pressed={autoSaveEnabled}
            onClick={() => setAutoSaveEnabled((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
              autoSaveEnabled
                ? "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)]"
                : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            }`}
          >
            {autoSaveEnabled
              ? L("Auto-save: On", "الحفظ التلقائي: مفعل", lang)
              : L("Auto-save: Off", "الحفظ التلقائي: متوقف", lang)}
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* SUB-TAB 1: 15 Design Directions + Brand Identity & Accents */}
        {settingsSubTab === "theme" && (
          <div className="space-y-6">
            <section
              data-testid="admin-design-directions"
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[var(--hub-secondary)]" />
                    <span>{L("Global Site Design Directions (15 Complete Systems)", "الاتجاهات التصميمية الشاملة للموقع (١٥ نظاماً)", lang)}</span>
                  </h2>
                  <p className="text-xs text-[var(--hub-text-muted)] max-w-3xl">
                    {L(
                      "Select a complete architectural direction below. Admin controls the site's design direction, palette, typography pairing, and glass surface defaults while visitors get clean Light/Dark and Font Size controls.",
                      "اختر اتجاهاً تصميمياً متكاملاً للموقع من لوحة الإدارة، بينما يمتلك الزوار أدوات التبديل السريع بين الفاتح/الداكن وتكبير/تصغير الخط.",
                      lang
                    )}
                  </p>
                </div>
                <div className="text-xs font-mono text-[var(--hub-text-muted)]">
                  #{String(selectedDirection.order).padStart(2, "0")} · {loc(selectedDirection.name, lang)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {DESIGN_THEMES.map((item) => {
                  const active = item.id === designThemeId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`admin-theme-option-${item.id}`}
                      onClick={() => handleSelectAdminDirection(item.id)}
                      style={{
                        backgroundColor: item.tokens.surfaceElevated,
                        borderColor: active ? item.tokens.secondary : item.tokens.border,
                        color: item.tokens.text,
                        borderRadius: item.geometry.cardRadius,
                      }}
                      className={`text-start p-3.5 border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                        active ? "ring-2 ring-offset-1 ring-[var(--hub-secondary)]" : ""
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            style={{ color: item.tokens.textMuted }}
                            className="text-[11px] font-mono tabular-nums"
                          >
                            {String(item.order).padStart(2, "0")} · {item.polarity.toUpperCase()} · {loc(item.geometry.styleLabel, lang)}
                          </span>
                          <div className="flex items-center gap-1" aria-hidden="true">
                            <span
                              className="w-3 h-3 rounded-full border"
                              style={{ backgroundColor: item.tokens.bg, borderColor: item.tokens.border }}
                            />
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: item.tokens.secondary }}
                            />
                            {active && <Check className="w-3.5 h-3.5 ms-0.5" style={{ color: item.tokens.secondary }} />}
                          </div>
                        </div>

                        <div
                          style={{ fontFamily: item.fonts.display, color: item.tokens.text }}
                          className="text-base font-bold leading-snug"
                        >
                          {loc(item.name, lang)}
                        </div>

                        <div style={{ color: item.tokens.secondary }} className="text-[11px] font-semibold">
                          {loc(item.directionTagline, lang)}
                        </div>

                        <p
                          style={{ fontFamily: item.fonts.body, color: item.tokens.textMuted }}
                          className="text-[11px] leading-relaxed line-clamp-2"
                        >
                          {loc(item.directionGuide, lang)}
                        </p>
                      </div>

                      <div
                        style={{ borderColor: item.tokens.border, color: item.tokens.textMuted }}
                        className="pt-2 border-t flex items-center justify-between gap-2 text-[10px] font-mono"
                      >
                        <span className="truncate">{item.fonts.label}</span>
                        <span className="shrink-0 font-sans font-semibold" style={{ color: item.tokens.secondary }}>
                          {loc(item.idealFor, lang)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Admin-Only Background Pattern Settings */}
            <section
              data-testid="admin-background-settings"
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--hub-secondary)]" />
                    <span>{L("Site Canvas Background Pattern (Admin Only)", "نمط خلفية الموقع (للمشرف فقط)", lang)}</span>
                  </h2>
                  <p className="text-xs text-[var(--hub-text-muted)] max-w-3xl">
                    {L(
                      "Choose the architectural canvas background applied across the public hub. Only administrators can modify and publish this setting.",
                      "اختر نمط الخلفية المعمارية المطبق على المنصة للزوار. هذا الإعداد متاح للمشرفين فقط ويتم نشره مع إعدادات الموقع.",
                      lang
                    )}
                  </p>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded-[var(--hub-control-radius)] hub-subtle text-[var(--hub-secondary)] border border-[var(--hub-border)]">
                  {canvasPattern}
                </span>
              </div>

              <div
                data-testid="admin-bg-pattern-selector"
                className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5"
              >
                {BACKGROUND_PATTERN_OPTIONS.map((opt) => {
                  const isSelected = canvasPattern === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`admin-bg-pattern-btn-${opt.id}`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectCanvasPattern(opt.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        isSelected
                          ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/15 text-[var(--hub-secondary)] ring-2 ring-[var(--hub-secondary)] font-semibold"
                          : "border-[var(--hub-border)] bg-[var(--hub-bg)] hover:border-[var(--hub-secondary)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                      }`}
                    >
                      <span className="font-semibold">{opt.label[lang]}</span>
                      <span className="text-[10px] opacity-75 font-mono leading-tight">{opt.desc[lang]}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Site Identity & Color Accents */}
            <section className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                <Palette className="w-4 h-4 text-[var(--hub-secondary)]" />
                <span>{L("Site Identity & Accent Overrides", "هوية الموقع والألوان المخصصة", lang)}</span>
              </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-site-name" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Site Name", "اسم الموقع", lang)}
                </label>
                <input
                  id="set-site-name"
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-short-title" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Header Brand Title", "الشعار النصي", lang)}
                </label>
                <input
                  id="set-short-title"
                  type="text"
                  value={shortTitle}
                  onChange={(e) => setShortTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-display font-bold"
                />
              </div>
              <div>
                <label htmlFor="set-domain" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Primary Domain", "النطاق الرئيسي", lang)}
                </label>
                <input
                  id="set-domain"
                  type="url"
                  dir="ltr"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="set-version" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Release Version", "رقم الإصدار", lang)}
                </label>
                <input
                  id="set-version"
                  type="text"
                  dir="ltr"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="set-lang" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Default Language", "اللغة الافتراضية", lang)}
                </label>
                <select
                  id="set-lang"
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value as Lang)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                >
                  <option value="en">English (LTR)</option>
                  <option value="ar">العربية (RTL)</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-theme" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Default Theme", "السمة الافتراضية", lang)}
                </label>
                <select
                  id="set-theme"
                  value={defaultTheme}
                  onChange={(e) => setDefaultTheme(e.target.value as "light" | "dark")}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                >
                  <option value="light">{L("Light", "فاتح", lang)}</option>
                  <option value="dark">{L("Dark", "داكن", lang)}</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={defaultGlassMode}
                    onChange={(e) => setDefaultGlassMode(e.target.checked)}
                  />
                  <span>{L("Default Glass Mode", "الوضع الزجاجي", lang)}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="set-primary-accent" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Primary Accent", "اللون الأساسي", lang)}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="set-primary-accent"
                    type="color"
                    value={primaryAccent}
                    onChange={(e) => setPrimaryAccent(e.target.value)}
                    className="h-9 w-12 rounded border border-[var(--hub-border)] cursor-pointer"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={primaryAccent}
                    onChange={(e) => setPrimaryAccent(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="set-secondary-accent" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Secondary Accent", "اللون الثانوي", lang)}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="set-secondary-accent"
                    type="color"
                    value={secondaryAccent}
                    onChange={(e) => setSecondaryAccent(e.target.value)}
                    className="h-9 w-12 rounded border border-[var(--hub-border)] cursor-pointer"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={secondaryAccent}
                    onChange={(e) => setSecondaryAccent(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                </div>
              </div>
            </div>
            </section>

            {/* Site Favicon & Browser Tab Icon Manager */}
            <section
              data-testid="favicon-manager-section"
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--hub-secondary)]" />
                    <span>{L("Site Favicon & Browser Tab Icon", "أيقونة الموقع وعلامة التبويب (Favicon)", lang)}</span>
                  </h2>
                  <p className="text-xs text-[var(--hub-text-muted)]">
                    {L(
                      "Upload a custom icon, paste a URL, or generate a crisp vector SVG monogram applied immediately to browser tabs.",
                      "ارفع أيقونة مخصصة أو أدخل رابطاً أو أنشئ شعار SVG يظهر فوراً في تبويب المتصفح.",
                      lang
                    )}
                  </p>
                </div>

                {/* Live Browser Tab Mockup */}
                <div
                  data-testid="favicon-browser-tab-preview"
                  className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-t-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] shadow-xs max-w-[260px]"
                >
                  {!faviconImgError ? (
                    <img
                      src={resolvedFaviconPreview}
                      alt="Site favicon preview"
                      referrerPolicy="no-referrer"
                      onError={() => setFaviconImgError(true)}
                      className="w-4 h-4 rounded-xs object-contain shrink-0"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[var(--hub-text-muted)] shrink-0" />
                  )}
                  <span className="text-xs font-medium truncate">{siteName || "ABDO Digital Hub"}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <div>
                    <label htmlFor="set-favicon-url" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                      {L("Favicon URL or Data URI", "رابط الأيقونة", lang)}
                    </label>
                    <input
                      id="set-favicon-url"
                      data-testid="favicon-url-input"
                      type="text"
                      dir="ltr"
                      value={faviconUrl}
                      onChange={(e) => {
                        setFaviconImgError(false);
                        setFaviconUrl(e.target.value);
                        applyFaviconToDocument(e.target.value);
                      }}
                      placeholder="/favicon.svg"
                      className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={faviconFileInputRef}
                      type="file"
                      accept="image/png,image/svg+xml,image/x-icon,image/webp,image/*"
                      onChange={handleFaviconUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => faviconFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{L("Upload Icon (PNG/SVG/ICO)", "رفع أيقونة", lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFaviconImgError(false);
                        setFaviconUrl("/favicon.svg");
                        applyFaviconToDocument("/favicon.svg");
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{L("Reset Default", "استعادة الافتراضي", lang)}</span>
                    </button>
                  </div>
                </div>

                {/* Quick Vector SVG Monogram Generator */}
                <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3">
                  <div className="text-xs font-semibold">
                    {L("Quick SVG Favicon Generator", "مولد أيقونة SVG السريع", lang)}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--hub-text-muted)] block mb-1">
                        {L("Monogram", "الأحرف", lang)}
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        value={faviconLetter}
                        onChange={(e) => setFaviconLetter(e.target.value)}
                        className="w-full px-2 py-1 text-xs font-bold font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--hub-text-muted)] block mb-1">
                        {L("Shape", "الشكل", lang)}
                      </label>
                      <select
                        value={faviconShape}
                        onChange={(e) => setFaviconShape(e.target.value as "rounded" | "circle" | "square")}
                        className="w-full px-2 py-1 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      >
                        <option value="rounded">{L("Rounded", "مستدير الزوايا", lang)}</option>
                        <option value="circle">{L("Circle", "دائري", lang)}</option>
                        <option value="square">{L("Square", "مربع", lang)}</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--hub-text-muted)] block mb-1">
                        {L("Background", "الخلفية", lang)}
                      </label>
                      <input
                        type="color"
                        value={faviconBg}
                        onChange={(e) => setFaviconBg(e.target.value)}
                        className="h-7 w-full rounded border border-[var(--hub-border)] cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--hub-text-muted)] block mb-1">
                        {L("Dot Accent", "النقطة", lang)}
                      </label>
                      <input
                        type="color"
                        value={faviconAccent}
                        onChange={(e) => setFaviconAccent(e.target.value)}
                        className="h-7 w-full rounded border border-[var(--hub-border)] cursor-pointer"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="generate-svg-favicon-btn"
                    onClick={() => {
                      const generated = buildGeneratedSvgFaviconDataUrl({
                        letter: faviconLetter || "A",
                        bg: faviconBg,
                        fg: "#ffffff",
                        accent: faviconAccent,
                        shape: faviconShape,
                      });
                      setFaviconImgError(false);
                      setFaviconUrl(generated);
                      applyFaviconToDocument(generated);
                      onNotify(L("Generated SVG favicon applied!", "تم توليد وتطبيق أيقونة SVG!", lang));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--hub-secondary)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    {L("Generate & Apply Favicon", "توليد وتطبيق الأيقونة", lang)}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* SUB-TAB 3: Specific Site Controls (Typography Scale, Breadcrumbs, Progress, Search, Domain) */}
        {settingsSubTab === "controls" && (
          <section
            data-testid="specific-site-controls"
            className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-6"
          >
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--hub-secondary)]" />
                <span>{L("Specific Site & Reader Controls", "إعدادات الموقع والقراءة الدقيقة", lang)}</span>
              </h2>
              <p className="text-xs text-[var(--hub-text-muted)]">
                {L(
                  "Configure default reader typography scale, navigation breadcrumbs, reading progress indicator, and keyboard-first global search visibility.",
                  "تحديد حجم الخط الافتراضي للقراءة وتفعيل مسار التنقل وشريط تقدم القراءة والبحث الشامل.",
                  lang
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-default-font-scale" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Default Reader Font Size", "حجم الخط الافتراضي للزوار", lang)}
                </label>
                <select
                  id="set-default-font-scale"
                  data-testid="admin-default-font-scale"
                  value={defaultFontScale}
                  onChange={(e) => setDefaultFontScale(normalizeFontScale(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                >
                  {(Object.keys(FONT_SCALES) as FontScale[]).map((scaleId) => {
                    const def = FONT_SCALES[scaleId];
                    return (
                      <option key={scaleId} value={scaleId}>
                        {loc(def.label, lang)} ({def.rootFontSizePx}px)
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Default Site Polarity", "وضع السطوع الافتراضي", lang)}
                </label>
                <div className="px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono">
                  {defaultTheme === "dark" ? L("Dark Mode", "الوضع الداكن", lang) : L("Light Mode", "الوضع الفاتح", lang)}
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Active Design System", "النظام التصميمي النشط", lang)}
                </label>
                <div className="px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm truncate">
                  {loc(selectedDirection.name, lang)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[var(--hub-border)]">
              <label className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="toggle-show-breadcrumbs"
                  checked={showBreadcrumbs}
                  onChange={(e) => setShowBreadcrumbs(e.target.checked)}
                  className="mt-1"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold">{L("Dynamic Breadcrumbs", "مسار التنقل الهرمي", lang)}</span>
                  <span className="block text-xs text-[var(--hub-text-muted)]">
                    {L("Show hierarchical route breadcrumb trail under the header.", "إظهار شريط المسار التفصيلي أسفل الرأسية.", lang)}
                  </span>
                </span>
              </label>

              <label className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="toggle-show-reading-progress"
                  checked={showReadingProgress}
                  onChange={(e) => setShowReadingProgress(e.target.checked)}
                  className="mt-1"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold">{L("Reading Progress Bar", "شريط تقدم القراءة", lang)}</span>
                  <span className="block text-xs text-[var(--hub-text-muted)]">
                    {L("Show fixed viewport scroll progress on articles & issues.", "إظهار شريط تقدم القراءة أعلى المقالات والأعداد.", lang)}
                  </span>
                </span>
              </label>

              <label className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="toggle-enable-global-search"
                  checked={enableGlobalSearch}
                  onChange={(e) => setEnableGlobalSearch(e.target.checked)}
                  className="mt-1"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold">{L("Global Search (Ctrl+K)", "البحث الشامل السريع", lang)}</span>
                  <span className="block text-xs text-[var(--hub-text-muted)]">
                    {L("Enable the Ctrl+K search modal & header trigger.", "تفعيل نافذة البحث الشامل واختصار لوحة المفاتيح.", lang)}
                  </span>
                </span>
              </label>
            </div>
          </section>
        )}

        {/* SUB-TAB 2: Primary Author Identity + Contact + Custom Internal Profiles */}
        {settingsSubTab === "profiles" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Author Portrait & Identity */}
              <section className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                  <User className="w-4 h-4 text-[var(--hub-secondary)]" />
                  <span>{L("Author Portrait & Public Profile", "صورة الكاتب والملف التعريفي", lang)}</span>
                </h2>

            {/* Portrait uploader + live preview */}
            <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-3.5 flex flex-col sm:flex-row sm:items-center gap-4">
              <AuthorAvatar src={avatarUrl} name={fullNameEn || "Abdo Kamel"} sizeClass="w-16 h-16" />
              <div className="flex-1 min-w-0 space-y-2">
                <label htmlFor="set-avatar-url" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                  {L("Author Portrait URL or Upload", "رابط أو رفع صورة الكاتب", lang)}
                </label>
                <input
                  id="set-avatar-url"
                  type="text"
                  dir="ltr"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={avatarFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => avatarFileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[var(--hub-subtle)] cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{L("Upload Portrait", "رفع صورة", lang)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(DEFAULT_AUTHOR_AVATAR)}
                    className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] hover:bg-[var(--hub-subtle)] cursor-pointer"
                  >
                    {L("Studio Portrait", "الصورة الافتراضية", lang)}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-default-author" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Default Article Author", "كاتب المقالات الافتراضي", lang)}
                </label>
                <input
                  id="set-default-author"
                  type="text"
                  value={defaultAuthor}
                  onChange={(e) => setDefaultAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-gh-user" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("GitHub Username", "اسم مستخدم GitHub", lang)}
                </label>
                <input
                  id="set-gh-user"
                  type="text"
                  dir="ltr"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="set-name-en" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Full Name (EN)", "الاسم الكامل (EN)", lang)}
                </label>
                <input
                  id="set-name-en"
                  type="text"
                  value={fullNameEn}
                  onChange={(e) => setFullNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-name-ar" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Full Name (AR)", "الاسم الكامل (AR)", lang)}
                </label>
                <input
                  id="set-name-ar"
                  type="text"
                  dir="rtl"
                  value={fullNameAr}
                  onChange={(e) => setFullNameAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-role-en" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Author Role Title (EN)", "المسمى المهني (EN)", lang)}
                </label>
                <input
                  id="set-role-en"
                  type="text"
                  value={roleTitleEn}
                  onChange={(e) => setRoleTitleEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-location-en" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Author Location", "الموقع", lang)}
                </label>
                <input
                  id="set-location-en"
                  type="text"
                  value={locationEn}
                  onChange={(e) => setLocationEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-headline-en" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Headline (EN)", "العنوان المهني (EN)", lang)}
                </label>
                <input
                  id="set-headline-en"
                  type="text"
                  value={headlineEn}
                  onChange={(e) => setHeadlineEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-headline-ar" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Headline (AR)", "العنوان المهني (AR)", lang)}
                </label>
                <input
                  id="set-headline-ar"
                  type="text"
                  dir="rtl"
                  value={headlineAr}
                  onChange={(e) => setHeadlineAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-bio-en" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Short Bio (EN)", "النبذة (EN)", lang)}
                </label>
                <textarea
                  id="set-bio-en"
                  rows={2}
                  value={bioEn}
                  onChange={(e) => setBioEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-bio-ar" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Short Bio (AR)", "النبذة (AR)", lang)}
                </label>
                <textarea
                  id="set-bio-ar"
                  rows={2}
                  dir="rtl"
                  value={bioAr}
                  onChange={(e) => setBioAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-interests" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Technical Interests", "الاهتمامات التقنية", lang)}
                </label>
                <input
                  id="set-interests"
                  type="text"
                  value={interestsInput}
                  onChange={(e) => setInterestsInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-mission-en" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Engineering Mission (EN)", "الرسالة الهندسية", lang)}
                </label>
                <input
                  id="set-mission-en"
                  type="text"
                  value={missionEn}
                  onChange={(e) => setMissionEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            </div>
          </section>

          {/* Contact & Channels */}
          <section className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
              <Globe className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>{L("Contact & Social Channels", "قنوات التواصل والروابط", lang)}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="set-email" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Public Email", "البريد العام", lang)}
                </label>
                <input
                  id="set-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-linkedin" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  LinkedIn URL
                </label>
                <input
                  id="set-linkedin"
                  type="url"
                  dir="ltr"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="set-website-url" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Website URL", "رابط الموقع", lang)}
                </label>
                <input
                  id="set-website-url"
                  type="url"
                  dir="ltr"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--hub-text-muted)]">
                  {L("Additional Public Links", "روابط إضافية", lang)}
                </span>
                <button
                  type="button"
                  onClick={() => setOtherLinks((prev) => [...prev, { label: "", url: "" }])}
                  className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{L("Add Link", "إضافة رابط", lang)}</span>
                </button>
              </div>
              {otherLinks.map((lnk, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1.4fr_auto] gap-2 items-center">
                  <input
                    type="text"
                    value={lnk.label}
                    onChange={(e) =>
                      setOtherLinks((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                    }
                    placeholder="Label"
                    aria-label="Link label"
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={lnk.url}
                    onChange={(e) =>
                      setOtherLinks((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                    }
                    placeholder="https://..."
                    aria-label="Link URL"
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setOtherLinks((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={L("Remove link", "حذف الرابط", lang)}
                    className="p-1.5 rounded border border-red-500/40 text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
              </section>
            </div>

            <InternalProfilesEditor
              data={data}
              lang={lang}
              onUpdateData={onUpdateData}
              onNotify={onNotify}
              onAudit={onAudit}
            />
          </div>
        )}

        {/* SUB-TAB 4: Intelligent SEO Engine & Agentic AI Discovery Studio */}
        {settingsSubTab === "seo" && (
          <section
            data-testid="seo-engine-panel"
            className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
                <SearchCheck className="w-4 h-4 text-[var(--hub-secondary)]" />
                <span>{L("Intelligent SEO & Agentic AI Studio", "محرك SEO الذكي وفهرسة وكلاء الذكاء الاصطناعي", lang)}</span>
              </h2>
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[var(--hub-text-muted)]">
                <span>
                  SEO: {seoPassed}/{seoDiagnostics.length}
                </span>
                <span>·</span>
                <span>
                  Agentic AI: {agenticReadiness.score}/{agenticReadiness.maxScore}
                </span>
              </div>
            </div>

            {/* Primary Title + Canonical + Title Strength Meter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="seo-site-title-input" className="text-xs font-semibold text-[var(--hub-text-muted)]">
                    {L("Site Title (<title>)", "عنوان الموقع الرئيسي (<title>)", lang)}
                  </label>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      seoSuggestions.titleReport.status === "optimal"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {seoSuggestions.titleReport.charCount}/60 · ~{seoSuggestions.titleReport.estimatedPixelWidth}px
                  </span>
                </div>
                <input
                  id="seo-site-title-input"
                  data-testid="seo-site-title-input"
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
                <div className="h-1.5 w-full rounded-full bg-[var(--hub-subtle)] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      seoSuggestions.titleReport.status === "optimal"
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${seoSuggestions.titleReport.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-[var(--hub-text-muted)]">{seoSuggestions.titleReport.feedback}</p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="seo-canonical-domain" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                  {L("Canonical HTTPS Domain", "النطاق الأساسي المعتمد (HTTPS)", lang)}
                </label>
                <input
                  id="seo-canonical-domain"
                  type="url"
                  dir="ltr"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="https://abdokamelayed.github.io"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                />
                <p className="text-[11px] text-[var(--hub-text-muted)]">
                  {L(
                    "Used for canonical links, sitemap.xml, robots.txt, and llms.txt endpoints.",
                    "يُستخدم في الروابط المعتمدة وملفات sitemap.xml و robots.txt و llms.txt.",
                    lang
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="set-og-image" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                  {L("OpenGraph Share Image URL (og:image)", "صورة المشاركة الاجتماعية (og:image)", lang)}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="set-og-image"
                    data-testid="seo-og-image-input"
                    type="text"
                    dir="ltr"
                    value={ogImage}
                    onChange={(e) => {
                      setOgImgError(false);
                      setOgImage(e.target.value);
                    }}
                    placeholder="/og-cover.jpg or https://..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                  <input
                    ref={ogFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleOgImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => ogFileInputRef.current?.click()}
                    className="px-3 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                    title={L("Upload cover image", "رفع صورة غلاف", lang)}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{L("Upload", "رفع", lang)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOgImgError(false);
                      setOgImage("/og-cover.jpg");
                    }}
                    className="px-2.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                    title="/og-cover.jpg"
                  >
                    /og-cover.jpg
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="set-seo-keywords" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-2">
                  {L("SEO Keywords", "الكلمات المفتاحية", lang)}
                </label>
                <input
                  id="set-seo-keywords"
                  data-testid="seo-keywords-input"
                  type="text"
                  value={seoKeywordsInput}
                  onChange={(e) => setSeoKeywordsInput(e.target.value)}
                  placeholder="systems, react, engineering"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="set-seo-en" className="text-xs font-semibold text-[var(--hub-text-muted)]">
                    {L("Meta Description (EN)", "الوصف التعريفي (EN)", lang)}
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--hub-text-muted)]">
                    {seoEn.trim().length}/160
                  </span>
                </div>
                <textarea
                  id="set-seo-en"
                  rows={2}
                  value={seoEn}
                  onChange={(e) => setSeoEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="set-seo-ar" className="text-xs font-semibold text-[var(--hub-text-muted)]">
                    {L("Meta Description (AR)", "الوصف التعريفي (AR)", lang)}
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--hub-text-muted)]">
                    {seoAr.trim().length}/160
                  </span>
                </div>
                <textarea
                  id="set-seo-ar"
                  rows={2}
                  dir="rtl"
                  value={seoAr}
                  onChange={(e) => setSeoAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            </div>

            {/* Collective Dataset Smart Suggestions */}
            <div
              data-testid="seo-smart-suggestions"
              className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[var(--hub-secondary)]" />
                    <span>
                      {L(
                        "Standard Collective Dataset & Smart Suggestions",
                        "مجموعة البيانات القياسية والاقتراحات الذكية للعناوين والوصف",
                        lang
                      )}
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--hub-text-muted)]">
                    {L(
                      "Synthesized from live projects, articles, technical domains, and 30–60 char / 110–160 char SERP benchmarks.",
                      "مولدة تلقائياً من مشاريعك ومقالاتك ومعايير الظهور القياسية (30–60 حرفاً للعنوان و110–160 للوصف).",
                      lang
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Title Suggestions */}
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
                    {L("Recommended Titles (<title>)", "عناوين مقترحة متوازنة", lang)}
                  </div>
                  <div className="space-y-2">
                    {seoSuggestions.titles.map((sug, idx) => (
                      <div
                        key={sug.id}
                        className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-[var(--hub-text)] break-words">
                            {sug.value}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--hub-text-muted)]">
                            {sug.clusterLabel} · {sug.charCount} chars · ~{sug.pixelWidth}px
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`apply-seo-suggestion-title-${idx}`}
                          onClick={() => {
                            setSiteName(sug.value);
                            onNotify(L("Applied suggested SERP title.", "تم تطبيق العنوان المقترح.", lang));
                          }}
                          className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold text-[var(--hub-secondary)] hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                        >
                          {L("Apply", "تطبيق", lang)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Meta Descriptions (EN + AR) & Keyword Clusters */}
                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
                      {L("Recommended Meta Descriptions (EN & AR)", "مقترحات الوصف التعريفي", lang)}
                    </div>
                    {seoSuggestions.descriptionsEn.slice(0, 2).map((sug, idx) => (
                      <div
                        key={sug.id}
                        className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs text-[var(--hub-text)] leading-relaxed">{sug.value}</p>
                          <div className="text-[10px] font-mono text-[var(--hub-text-muted)]">
                            EN · {sug.charCount}/160 chars
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`apply-seo-suggestion-desc-en-${idx}`}
                          onClick={() => {
                            setSeoEn(sug.value);
                            onNotify(L("Applied English meta description.", "تم تطبيق الوصف الإنجليزي.", lang));
                          }}
                          className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold text-[var(--hub-secondary)] hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                        >
                          {L("Apply", "تطبيق", lang)}
                        </button>
                      </div>
                    ))}
                    {seoSuggestions.descriptionsAr.slice(0, 2).map((sug, idx) => (
                      <div
                        key={sug.id}
                        className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p dir="rtl" className="text-xs text-[var(--hub-text)] leading-relaxed">{sug.value}</p>
                          <div className="text-[10px] font-mono text-[var(--hub-text-muted)]">
                            AR · {sug.charCount}/160 chars
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`apply-seo-suggestion-desc-ar-${idx}`}
                          onClick={() => {
                            setSeoAr(sug.value);
                            onNotify(L("Applied Arabic meta description.", "تم تطبيق الوصف العربي.", lang));
                          }}
                          className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold text-[var(--hub-secondary)] hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                        >
                          {L("Apply", "تطبيق", lang)}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
                      {L("Topical Keyword Clusters", "حزم الكلمات المفتاحية", lang)}
                    </div>
                    <div className="space-y-1.5">
                      {seoSuggestions.keywordClusters.map((cluster, idx) => (
                        <div
                          key={cluster.id}
                          className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] px-2.5 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold truncate">{cluster.label}</div>
                            <div className="text-[10px] font-mono text-[var(--hub-text-muted)] truncate">
                              {cluster.keywords.join(" · ")}
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid={`apply-seo-suggestion-kw-${idx}`}
                            onClick={() => {
                              setSeoKeywordsInput((prev) => mergeSuggestedKeywords(prev, cluster.keywords));
                              onNotify(L("Merged keyword cluster.", "تم دمج الكلمات المفتاحية.", lang));
                            }}
                            className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold text-[var(--hub-secondary)] hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                          >
                            {L("Merge", "دمج", lang)}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Search SERP + OpenGraph Social Share Card Previews */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-2 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
                    {L("Search Engine Result Preview", "معاينة نتائج محرك البحث", lang)}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <img
                      src={resolvedFaviconPreview}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-xs object-contain"
                    />
                    <span className="text-[11px] font-mono text-[var(--hub-text-muted)] truncate" dir="ltr">
                      {domain}
                    </span>
                  </div>
                  <div className="text-base font-semibold text-[var(--hub-secondary)] hover:underline cursor-pointer truncate">
                    {siteName}
                  </div>
                  <p className="text-xs text-[var(--hub-text-muted)] line-clamp-2 leading-relaxed">{seoEn}</p>
                </div>
                <div className="pt-2 border-t border-[var(--hub-border)] text-[10px] font-mono text-[var(--hub-text-muted)] truncate" dir="ltr">
                  og:image → {resolvedOgPreview.absoluteUrl}
                </div>
              </div>

              <div
                data-testid="live-og-card-preview"
                className="rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] overflow-hidden flex flex-col"
              >
                <div className="px-3.5 py-2 border-b border-[var(--hub-border)] hub-subtle flex items-center justify-between text-[10px] font-mono text-[var(--hub-text-muted)]">
                  <span>{L("Live OpenGraph / X Share Card", "معاينة بطاقة المشاركة الاجتماعية", lang)}</span>
                  <span className="truncate max-w-[180px]" dir="ltr">
                    {resolvedOgPreview.displaySrc.startsWith("data:") ? "Uploaded Data URI" : resolvedOgPreview.displaySrc}
                  </span>
                </div>
                <div className="aspect-[1.91/1] w-full bg-[var(--hub-subtle)] border-b border-[var(--hub-border)] overflow-hidden flex items-center justify-center">
                  {!ogImgError && resolvedOgPreview.displaySrc ? (
                    <img
                      src={resolvedOgPreview.displaySrc}
                      alt={siteName}
                      referrerPolicy="no-referrer"
                      onError={() => setOgImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-6 text-center space-y-1.5">
                      <ImageIcon className="w-7 h-7 text-[var(--hub-text-muted)] mx-auto opacity-60" />
                      <div className="text-xs font-semibold text-[var(--hub-text)]">{siteName}</div>
                      <div className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                        {L("Fallback preview active — verify URL or upload an image", "تعذر تحميل الصورة — تحقق من الرابط أو ارفع صورة", lang)}
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-[var(--hub-text-muted)] truncate" dir="ltr">
                    {domain.replace(/^https?:\/\//, "")}
                  </div>
                  <div className="text-sm font-bold text-[var(--hub-text)] truncate">{siteName}</div>
                  <p className="text-xs text-[var(--hub-text-muted)] line-clamp-1">{seoEn}</p>
                </div>
              </div>
            </div>

            {/* Agentic AI Discovery Studio (llms.txt + AI robots.txt + Sitemap + GitHub Bundle Push) */}
            <div
              data-testid="agentic-ai-studio"
              className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-[var(--hub-secondary)]" />
                    <span>
                      {L(
                        "Agentic AI Discovery Studio (llms.txt + AI Crawlers)",
                        "استوديو جاهزية وكلاء الذكاء الاصطناعي (llms.txt)",
                        lang
                      )}
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--hub-text-muted)]">
                    {L(
                      "Expose structured machine context, Speakable Schema.org @graph, and explicit permissions for OAI-SearchBot, ClaudeBot, PerplexityBot, and Google-Extended.",
                      "تهيئة سياق منظم وقابل للقراءة الآلية لوكلاء البحث والذكاء الاصطناعي وتصديره لمستودعك مباشرة.",
                      lang
                    )}
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-[var(--hub-secondary)]">
                  {agenticReadiness.score}/{agenticReadiness.maxScore} {L("Ready", "جاهز", lang)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {agenticReadiness.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] px-3 py-2 flex items-start gap-2 text-xs"
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{chk.label}</div>
                      <div className="text-[10px] font-mono text-[var(--hub-text-muted)] truncate">{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-1 text-xs">
                    {(
                      [
                        { id: "llms", label: "llms.txt" },
                        { id: "llms-full", label: "llms-full.txt" },
                        { id: "robots", label: "robots.txt" },
                        { id: "sitemap", label: "sitemap.xml" },
                      ] as const
                    ).map((tabItem) => (
                      <button
                        key={tabItem.id}
                        type="button"
                        data-testid={`agentic-tab-${tabItem.id}`}
                        onClick={() => setAgenticPreviewTab(tabItem.id)}
                        className={`px-2.5 py-1 rounded-md font-mono font-medium cursor-pointer ${
                          agenticPreviewTab === tabItem.id
                            ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]"
                            : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                        }`}
                      >
                        {tabItem.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const map = {
                          llms: { name: "llms.txt", text: generateLlmsTxt(liveSeoData, lang), mime: "text/plain" },
                          "llms-full": { name: "llms-full.txt", text: generateLlmsFullTxt(liveSeoData, lang), mime: "text/plain" },
                          robots: { name: "robots.txt", text: generateRobotsTxt(domain), mime: "text/plain" },
                          sitemap: { name: "sitemap.xml", text: generateSitemapXml(liveSeoData), mime: "application/xml" },
                        } as const;
                        const active = map[agenticPreviewTab];
                        handleCopyAgenticAsset(active.name, active.text);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-[var(--hub-secondary)]"
                    >
                      {seoCopiedKey ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{seoCopiedKey ? L("Copied", "تم النسخ", lang) : L("Copy", "نسخ", lang)}</span>
                    </button>
                    <ActionButton
                      type="button"
                      variant="terminal-primary"
                      size="xs"
                      data-testid="push-seo-bundle-github-btn"
                      loading={pushingSeoBundle}
                      loadingText={L("Pushing Bundle...", "جارٍ الرفع...", lang)}
                      icon={<GitCommitHorizontal className="w-3.5 h-3.5" />}
                      onClick={handlePushSeoBundleToGitHub}
                    >
                      {L("Push SEO & Agentic Bundle to GitHub", "رفع حزمة SEO ووكلاء AI إلى GitHub", lang)}
                    </ActionButton>
                  </div>
                </div>

                <pre
                  dir="ltr"
                  data-testid="agentic-asset-preview"
                  className="rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] p-3.5 text-[11px] font-mono leading-relaxed overflow-auto max-h-60 text-[var(--hub-text)] whitespace-pre-wrap"
                >
                  {agenticPreviewTab === "llms"
                    ? generateLlmsTxt(liveSeoData, lang)
                    : agenticPreviewTab === "llms-full"
                      ? generateLlmsFullTxt(liveSeoData, lang)
                      : agenticPreviewTab === "robots"
                        ? generateRobotsTxt(domain)
                        : generateSitemapXml(liveSeoData)}
                </pre>

                {seoBundleStatus && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      seoBundleStatus.ok
                        ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                        : "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
                    }`}
                  >
                    {seoBundleStatus.message}
                  </div>
                )}
              </div>
            </div>

            {/* Short URL Version Engine Studio */}
            <div
              data-testid="short-url-engine-studio"
              className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-[var(--hub-secondary)]" />
                    <span>
                      {L(
                        "Short URL Version Engine (#id?17899)",
                        "محرك الروابط القصيرة وإصداراتها (#id?17899)",
                        lang
                      )}
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--hub-text-muted)]">
                    {L(
                      "Manage canonical id?codes, generate ultra-short aliases (v2, v3...), switch active versions, and keep all older links resolving automatically.",
                      "إدارة الأكواد القصيرة الموحدة وتوليد إصدارات أقصر (v2, v3...) والتبديل بينها مع بقاء جميع الإصدارات السابقة فعالة تلقائياً.",
                      lang
                    )}
                  </p>
                </div>
                <input
                  type="search"
                  data-testid="short-url-filter-input"
                  value={shortUrlFilter}
                  onChange={(e) => setShortUrlFilter(e.target.value)}
                  placeholder={L("Filter by code, title, or type...", "تصفية بالكود أو العنوان...", lang)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs w-full sm:w-64"
                />
              </div>

              <div className="space-y-2.5 max-h-96 overflow-y-auto pe-1">
                {filteredShortUrlRecords.map((rec) => {
                  const activeEntry =
                    rec.versions.find((v) => v.versionTag === rec.activeVersion) || rec.versions[0];
                  const activeHref = buildShortIdHref(activeEntry?.code || rec.canonicalCode);
                  const draftCode = shortAliasDrafts[rec.targetKey] || "";
                  return (
                    <div
                      key={rec.targetKey}
                      data-testid={`short-url-row-${rec.canonicalCode}`}
                      className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold truncate">
                            <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--hub-subtle)] text-[var(--hub-secondary)]">
                              {rec.entityType}
                            </span>
                            <span className="truncate">{rec.label}</span>
                          </div>
                          <div className="text-[11px] font-mono text-[var(--hub-text-muted)] mt-0.5 truncate" dir="ltr">
                            {activeHref} · ?id={activeEntry?.code || rec.canonicalCode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const fullUrl = `${domain.replace(/\/+$/, "")}/${activeHref}`;
                            navigator.clipboard?.writeText(fullUrl).catch(() => {});
                            onNotify(L(`Copied ${activeHref}`, `تم نسخ ${activeHref}`, lang));
                          }}
                          className="px-2.5 py-1 rounded border border-[var(--hub-border)] text-[11px] font-mono inline-flex items-center gap-1 hover:border-[var(--hub-secondary)] cursor-pointer shrink-0"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{L("Copy", "نسخ", lang)}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {rec.versions.map((ver) => {
                          const isCurrent = ver.versionTag === rec.activeVersion;
                          return (
                            <span
                              key={ver.versionTag}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono ${
                                isCurrent
                                  ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10 text-[var(--hub-secondary)] font-semibold"
                                  : "border-[var(--hub-border)] text-[var(--hub-text-muted)]"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = setActiveShortUrlVersion(rec.targetKey, ver.versionTag);
                                  if (updated) {
                                    setShortUrlRecords(listAllShortUrlRecords(data));
                                    onAudit("Switched Short URL Version", `${rec.targetKey} -> ${ver.versionTag}`);
                                    onNotify(
                                      L(
                                        `Active link switched to ${ver.versionTag} (#id?${ver.code}).`,
                                        `تم التبديل إلى الإصدار ${ver.versionTag} (#id?${ver.code}).`,
                                        lang
                                      )
                                    );
                                  }
                                }}
                                className="cursor-pointer hover:underline"
                                title={L("Activate this version", "تفعيل هذا الإصدار", lang)}
                              >
                                {ver.versionTag}: id?{ver.code}
                              </button>
                              {ver.versionTag !== "v1" && (
                                <button
                                  type="button"
                                  aria-label={`Remove ${ver.versionTag}`}
                                  onClick={() => {
                                    const updated = deleteShortUrlVersion(rec.targetKey, ver.versionTag);
                                    if (updated) {
                                      setShortUrlRecords(listAllShortUrlRecords(data));
                                    }
                                  }}
                                  className="text-red-500 hover:text-red-600 cursor-pointer ms-0.5"
                                >
                                  ×
                                </button>
                              )}
                            </span>
                          );
                        })}

                        <div className="inline-flex items-center gap-1 ms-auto">
                          <input
                            type="text"
                            dir="ltr"
                            value={draftCode}
                            onChange={(e) =>
                              setShortAliasDrafts((prev) => ({
                                ...prev,
                                [rec.targetKey]: e.target.value,
                              }))
                            }
                            placeholder={L("custom alias...", "كود مختصر...", lang)}
                            className="w-28 px-2 py-0.5 rounded border border-[var(--hub-border)] bg-[var(--hub-subtle)] text-[11px] font-mono"
                          />
                          <button
                            type="button"
                            data-testid={`add-short-version-${rec.canonicalCode}`}
                            onClick={() => {
                              const updated = createShortUrlVersion({
                                targetKey: rec.targetKey,
                                customCode: draftCode.trim() || undefined,
                                activate: true,
                              });
                              if (!updated) {
                                onNotify(
                                  L(
                                    "Short code already in use by another entity.",
                                    "هذا الكود المختصر مستخدم بالفعل لعنصر آخر.",
                                    lang
                                  )
                                );
                                return;
                              }
                              setShortAliasDrafts((prev) => ({ ...prev, [rec.targetKey]: "" }));
                              setShortUrlRecords(listAllShortUrlRecords(data));
                              const newest = updated.versions[updated.versions.length - 1];
                              onAudit("Created Short URL Version", `${rec.targetKey} -> ${newest.code}`);
                              onNotify(
                                L(
                                  `Added & activated ${newest.versionTag}: #id?${newest.code}`,
                                  `تم إنشاء وتفعيل ${newest.versionTag}: #id?${newest.code}`,
                                  lang
                                )
                              );
                            }}
                            className="px-2 py-0.5 rounded bg-[var(--hub-primary)] text-[var(--hub-bg)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{L("New Version", "إصدار جديد", lang)}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rule-based Diagnostics */}
            <ul className="divide-y divide-[var(--hub-border)] border border-[var(--hub-border)] rounded-xl overflow-hidden">
              {seoDiagnostics.map((item) => (
                <li key={item.id} className="p-3 flex items-start gap-2.5 text-xs bg-[var(--hub-bg)]">
                  {item.status === "pass" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : item.status === "warn" ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{item.title}</span>
                      <span className="font-mono text-[11px] text-[var(--hub-text-muted)]">{item.detail}</span>
                    </div>
                    <p className="text-[11px] text-[var(--hub-text-muted)]">{item.fixHint}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  downloadTextFile("sitemap.xml", generateSitemapXml(liveSeoData), "application/xml");
                  onAudit("Generated sitemap.xml", domain);
                  onNotify(L("Downloaded dynamic sitemap.xml covering all pages, portals & surveys.", "تم تنزيل sitemap.xml الشامل لجميع الصفحات.", lang));
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{L("Download sitemap.xml", "تصدير sitemap.xml", lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile("robots.txt", generateRobotsTxt(domain), "text/plain");
                  onNotify(L("Downloaded AI-ready robots.txt.", "تم تنزيل robots.txt.", lang));
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{L("Download robots.txt", "تصدير robots.txt", lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile("llms.txt", generateLlmsTxt(liveSeoData, lang), "text/plain");
                  onNotify(L("Downloaded llms.txt index.", "تم تنزيل llms.txt.", lang));
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>{L("Download llms.txt", "تصدير llms.txt", lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile("llms-full.txt", generateLlmsFullTxt(liveSeoData, lang), "text/plain");
                  onNotify(L("Downloaded llms-full.txt archive.", "تم تنزيل llms-full.txt.", lang));
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{L("Download llms-full.txt", "تصدير llms-full.txt", lang)}</span>
              </button>
            </div>
          </section>
        )}

        {settingsSubTab !== "security" && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleSaveSiteSettings()}
                data-testid="save-all-site-settings-btn"
                className="px-5 py-2.5 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Check className="w-4 h-4" />
                <span>{L("Save All Site Settings", "حفظ جميع إعدادات الموقع", lang)}</span>
              </button>

              <ActionButton
                type="button"
                variant="terminal-primary"
                size="md"
                loading={pushingSettings}
                loadingText={L("Pushing Settings...", "جارٍ دفع الإعدادات...", lang)}
                icon={<GitCommitHorizontal className="w-4 h-4" />}
                onClick={handlePushSettingsToGitHub}
                data-testid="push-settings-github-btn"
                className="!bg-emerald-600 hover:!bg-emerald-700 !border-emerald-600 shadow-sm"
              >
                {L("Save & Push to GitHub", "حفظ ودفع الإعدادات إلى GitHub", lang)}
              </ActionButton>

              <button
                type="button"
                onClick={() => setShowSettingsPat((p) => !p)}
                className="px-3 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-mono inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
                <span>{githubPat ? L("PAT Configured", "الرمز محفوظ", lang) : L("Set GitHub PAT", "تعيين رمز PAT", lang)}</span>
              </button>

              <button
                type="button"
                onClick={() => onDownloadJson("website.json", data.website)}
                className="px-4 py-2.5 rounded-lg border border-[var(--hub-border)] text-sm inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--hub-subtle)]"
              >
                <Download className="w-4 h-4" />
                <span>{L("Export website.json", "تصدير website.json", lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => onDownloadJson("profile.json", data.profileSettings)}
                className="px-4 py-2.5 rounded-lg border border-[var(--hub-border)] text-sm inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--hub-subtle)]"
              >
                <Download className="w-4 h-4" />
                <span>{L("Export profile.json", "تصدير profile.json", lang)}</span>
              </button>

              <span
                data-testid="settings-autosave-footer-status"
                className="text-xs font-mono text-[var(--hub-text-muted)] ms-auto"
              >
                {autoSavePresentation.label}
              </span>
            </div>

            {showSettingsPat && (
              <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-2.5 max-w-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="settings-github-pat" className="text-xs font-semibold text-[var(--hub-text)]">
                    {L("Session GitHub Token (In-Memory Only)", "رمز GitHub المؤقت (في الذاكرة فقط)", lang)}
                  </label>
                  <span className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                    {syncTarget.owner}/{syncTarget.repo} ({syncTarget.branch})
                  </span>
                </div>
                <input
                  id="settings-github-pat"
                  type="password"
                  dir="ltr"
                  autoComplete="off"
                  value={githubPat}
                  onChange={(e) => setGithubPat(e.target.value)}
                  placeholder="github_pat_... (requires repo or contents:write)"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--hub-text-muted)]">
                  <span>
                    {githubPat.trim()
                      ? `${L("Active in memory:", "نشط في الذاكرة:", lang)} ${maskGitHubToken(githubPat)}`
                      : L("Never saved as plaintext in browser storage.", "لا يتم حفظ الرمز كنص عادي في المتصفح مطلقاً.", lang)}
                  </span>
                  {onOpenGithubVault && (
                    <button
                      type="button"
                      onClick={onOpenGithubVault}
                      className="font-semibold text-[var(--hub-secondary)] hover:underline cursor-pointer"
                    >
                      {L("Manage Encrypted Token Vault →", "إدارة خزنة الرمز المشفرة ←", lang)}
                    </button>
                  )}
                </div>
              </div>
            )}

            {settingsPushStatus && (
              <div
                data-testid="settings-github-push-status"
                className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                  settingsPushStatus.ok
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                    : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200"
                }`}
              >
                <span>{settingsPushStatus.message}</span>
                {settingsPushStatus.htmlUrl && (
                  <a
                    href={settingsPushStatus.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline text-[var(--hub-secondary)]"
                  >
                    <span>{L("View on GitHub", "عرض على GitHub", lang)}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SUB-TAB 5: Admin Security Credentials + Registered Operators */}
      {settingsSubTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleUpdatePassphrase}
          className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[var(--hub-secondary)]" />
            <span>{L("Rotate Admin Passphrase (PBKDF2)", "تحديث كلمة مرور الإدارة (PBKDF2)", lang)}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="vault-user" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Admin Username", "اسم المستخدم", lang)}
              </label>
              <input
                id="vault-user"
                type="text"
                value={vaultUser}
                onChange={(e) => setVaultUser(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="vault-pass" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("New Passphrase (min 8 chars)", "كلمة المرور الجديدة", lang)}
              </label>
              <input
                id="vault-pass"
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
              />
            </div>
          </div>
          {newPass.length > 0 && (
            <div className="space-y-1 text-[11px]">
              <div className="flex items-center justify-between text-[var(--hub-text-muted)]">
                <span>{L("Strength:", "القوة:", lang)}</span>
                <span className="font-mono font-semibold">{passStrength.label}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--hub-border)] overflow-hidden grid grid-cols-4 gap-0.5">
                {[1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className={`h-full ${
                      passStrength.score >= lvl
                        ? passStrength.score >= 3
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                        : "bg-transparent"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
          {vaultStatus && <p className="text-xs text-[var(--hub-secondary)]">{vaultStatus}</p>}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
          >
            {L("Update PBKDF2 Credential", "تحديث بيانات الأمان", lang)}
          </button>
        </form>

        <section className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>{L("Registered Admin Operators", "حسابات الإدارة المسجلة", lang)} ({accounts.length})</span>
            </h2>
            <span className="text-[11px] font-mono text-[var(--hub-text-muted)]">PBKDF2-SHA-256</span>
          </div>
          <ul className="divide-y divide-[var(--hub-border)]">
            {accounts.map((acc) => {
              const isSelf = acc.username.toLowerCase() === adminUsername.toLowerCase();
              return (
                <li key={acc.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AuthorAvatar src={acc.avatarUrl || avatarUrl} name={acc.displayName} sizeClass="w-8 h-8" />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {acc.displayName} <span className="font-mono text-[var(--hub-text-muted)]">@{acc.username}</span>
                      </div>
                      <div className="text-[11px] text-[var(--hub-text-muted)] font-mono">
                        {acc.role} · {acc.algorithm}
                      </div>
                    </div>
                  </div>
                  {!isSelf && accounts.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const next = removeAdminAccount(acc.id);
                        setAccounts(next);
                        onAudit("Removed Admin Operator", acc.username);
                      }}
                      aria-label={L("Remove operator", "حذف الحساب", lang)}
                      className="px-2 py-1 rounded border border-red-500/40 text-red-600 dark:text-red-400 cursor-pointer"
                    >
                      {L("Remove", "حذف", lang)}
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                      {isSelf ? L("Active", "نشط", lang) : L("Primary", "أساسي", lang)}
                    </span>
                  )}
                </li>
              );
            })}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};
