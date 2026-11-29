import type { HubDatasets, Lang } from "../types/hub";
import type { GitHubConnectionVerification } from "../services/githubStorageService";
import type { AdminWorkspaceSection } from "./adminPermissions";
import { formatDateTime, L } from "./i18n";
import type { TokenVaultMetadata } from "./tokenVault";

export type PlatformConnectionHealth =
  | "connected"
  | "partial"
  | "locked"
  | "offline"
  | "disconnected"
  | "error";

export type PlatformServiceId =
  | "network_cache"
  | "github_repo"
  | "github_sync"
  | "google_drive";

export type ServiceWorkerCacheState = "active" | "registered" | "idle" | "unsupported";

export interface PlatformLiveCheckResult {
  checkedAt: string;
  githubApiOk: boolean | null;
  githubApiMessage: string;
  swState: ServiceWorkerCacheState;
}

export interface PlatformConnectionInput {
  isOnline: boolean;
  swState: ServiceWorkerCacheState;
  localDraftCount: number;
  githubToken: string;
  githubConnection: GitHubConnectionVerification | null;
  githubVaultMeta: TokenVaultMetadata | null;
  githubSyncMeta: HubDatasets["github"]["syncMeta"];
  githubUsername: string;
  storageOwner: string;
  storageRepo: string;
  liveCheck: PlatformLiveCheckResult | null;
  googleDriveConnected: boolean;
  googleDriveEmail: string | null;
}

export interface PlatformServiceStatusItem {
  id: PlatformServiceId;
  title: string;
  health: PlatformConnectionHealth;
  statusLabel: string;
  summary: string;
  detail: string;
  targetSection?: AdminWorkspaceSection;
  actionLabel?: string;
}

export interface PlatformConnectionSummary {
  overallHealth: PlatformConnectionHealth;
  overallLabel: string;
  compactHeaderLabel: string;
  connectedCount: number;
  totalCount: number;
  attentionCount: number;
  lastCheckedAt: string | null;
  services: PlatformServiceStatusItem[];
}

export function getPlatformHealthToneClasses(health: PlatformConnectionHealth): {
  badge: string;
  dot: string;
  cardBorder: string;
} {
  switch (health) {
    case "connected":
      return {
        badge:
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        dot: "bg-emerald-500",
        cardBorder: "border-emerald-500/30",
      };
    case "locked":
    case "partial":
      return {
        badge:
          "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
        dot: "bg-amber-500",
        cardBorder: "border-amber-500/30",
      };
    case "offline":
    case "error":
      return {
        badge: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
        dot: "bg-red-500",
        cardBorder: "border-red-500/35",
      };
    case "disconnected":
    default:
      return {
        badge:
          "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)]",
        dot: "bg-slate-400 dark:bg-slate-500",
        cardBorder: "border-[var(--hub-border)]",
      };
  }
}

export function buildPlatformConnectionSummary(
  input: PlatformConnectionInput,
  lang: Lang
): PlatformConnectionSummary {
  const effectiveSwState = input.liveCheck?.swState ?? input.swState;
  const repoTarget =
    input.storageOwner && input.storageRepo
      ? `${input.storageOwner}/${input.storageRepo}`
      : `${input.githubUsername || "AbdoKamelAyed"}/${input.githubUsername || "AbdoKamelAyed"}.github.io`;

  // 1. Network & Offline Cache
  let networkHealth: PlatformConnectionHealth = input.isOnline ? "connected" : "offline";
  const swLabel =
    effectiveSwState === "active"
      ? L("SW cache active", "كاش SW نشط", lang)
      : effectiveSwState === "registered"
      ? L("SW registered", "SW مسجل", lang)
      : effectiveSwState === "unsupported"
      ? L("Local cache only", "تخزين محلي فقط", lang)
      : L("SW standby", "SW بالانتظار", lang);

  const draftText =
    input.localDraftCount > 0
      ? L(`${input.localDraftCount} local draft(s)`, `${input.localDraftCount} مسودة محلية`, lang)
      : L("0 pending drafts", "لا مسودات معلقة", lang);

  const networkService: PlatformServiceStatusItem = {
    id: "network_cache",
    title: L("Network & Offline Cache", "الشبكة والكاش المحلي", lang),
    health: networkHealth,
    statusLabel: input.isOnline ? L("Online", "متصل", lang) : L("Offline", "غير متصل", lang),
    summary: input.isOnline
      ? L("Live network reachable", "الاتصال بالشبكة متاح", lang)
      : L("Offline mode · cached hub active", "وضع دون اتصال · النسخة المخزنة نشطة", lang),
    detail: `${swLabel} · ${draftText}`,
  };

  // 2. GitHub Repository & Encrypted Vault
  const hasPat = input.githubToken.trim().length > 0;
  let githubRepoService: PlatformServiceStatusItem;

  if (!input.isOnline) {
    githubRepoService = {
      id: "github_repo",
      title: L("GitHub Repo & Vault", "مستودع GitHub والخزنة", lang),
      health: "offline",
      statusLabel: L("Offline", "غير متصل", lang),
      summary: L("Repository push paused while offline", "الرفع متوقف أثناء انقطاع الشبكة", lang),
      detail: hasPat
        ? L("PAT unlocked in memory", "الرمز مفتوح في الذاكرة", lang)
        : input.githubVaultMeta
        ? L(`Encrypted vault locked (${input.githubVaultMeta.fingerprint})`, `خزنة مشفرة مقفلة (${input.githubVaultMeta.fingerprint})`, lang)
        : L("No encrypted vault saved", "لا توجد خزنة مشفرة محفوظة", lang),
      targetSection: "github",
      actionLabel: L("Open GitHub Storage", "فتح تخزين GitHub", lang),
    };
  } else if (hasPat && input.githubConnection?.ok) {
    const conn = input.githubConnection;
    const perms = [
      conn.canRead ? L("Read ✓", "قراءة ✓", lang) : L("No Read", "بلا قراءة", lang),
      conn.canWrite ? L("Write ✓", "كتابة ✓", lang) : L("Read-only", "قراءة فقط", lang),
    ].join(" · ");
    githubRepoService = {
      id: "github_repo",
      title: L("GitHub Repo & Vault", "مستودع GitHub والخزنة", lang),
      health: conn.canWrite ? "connected" : "partial",
      statusLabel: conn.canWrite
        ? L("Verified", "موثّق", lang)
        : L("Read-only", "قراءة فقط", lang),
      summary: `@${conn.username} · ${conn.repoFullName}`,
      detail: `${perms}${conn.rateLimitRemaining !== undefined ? ` · API ${conn.rateLimitRemaining}` : ""}`,
      targetSection: "github",
      actionLabel: L("Manage Repo", "إدارة المستودع", lang),
    };
  } else if (hasPat && input.githubConnection && !input.githubConnection.ok) {
    githubRepoService = {
      id: "github_repo",
      title: L("GitHub Repo & Vault", "مستودع GitHub والخزنة", lang),
      health: "error",
      statusLabel: L("Auth Error", "خطأ تحقق", lang),
      summary: repoTarget,
      detail: input.githubConnection.error || L("Token verification failed", "فشل التحقق من الرمز", lang),
      targetSection: "github",
      actionLabel: L("Fix Connection", "إصلاح الاتصال", lang),
    };
  } else if (hasPat) {
    githubRepoService = {
      id: "github_repo",
      title: L("GitHub Repo & Vault", "مستودع GitHub والخزنة", lang),
      health: "partial",
      statusLabel: L("Unlocked", "مفتوح", lang),
      summary: repoTarget,
      detail: L("PAT in memory · click Check Live Connections to verify", "الرمز في الذاكرة · اضغط فحص الاتصال للتحقق", lang),
      targetSection: "github",
      actionLabel: L("Verify Repo", "التحقق من المستودع", lang),
    };
  } else if (input.githubVaultMeta) {
    githubRepoService = {
      id: "github_repo",
      title: L("GitHub Repo & Vault", "مستودع GitHub والخزنة", lang),
      health: "locked",
      statusLabel: L("Vault Locked", "الخزنة مقفلة", lang),
      summary: `${input.githubVaultMeta.owner}/${input.githubVaultMeta.repo}`,
      detail: L(
        `Encrypted (${input.githubVaultMeta.fingerprint}) · unlock to read/push`,
        `مشفر (${input.githubVaultMeta.fingerprint}) · افتح القفل للرفع`,
        lang
      ),
      targetSection: "github",
      actionLabel: L("Unlock Vault", "فتح الخزنة", lang),
    };
  } else {
    githubRepoService = {
      id: "github_repo",
      title: L("GitHub Repo & Vault", "مستودع GitHub والخزنة", lang),
      health: "disconnected",
      statusLabel: L("Not Configured", "غير مهيأ", lang),
      summary: repoTarget,
      detail: L("Configure an encrypted PAT vault to read, write, and upload files", "أضف رمز GitHub مشفر للقراءة والكتابة والرفع", lang),
      targetSection: "github",
      actionLabel: L("Connect GitHub", "ربط GitHub", lang),
    };
  }

  // 3. GitHub Public Sync API
  const syncStatusRaw = input.githubSyncMeta.syncStatus || "unknown";
  const lastSyncFormatted = formatDateTime(input.githubSyncMeta.lastSuccessfulSync, lang);
  let githubSyncService: PlatformServiceStatusItem;

  if (!input.isOnline) {
    githubSyncService = {
      id: "github_sync",
      title: L("GitHub Public Sync API", "مزامنة GitHub العامة", lang),
      health: "offline",
      statusLabel: L("Offline", "غير متصل", lang),
      summary: `@${input.githubUsername || "AbdoKamelAyed"}`,
      detail: L(`Using cached archive · Last sync ${lastSyncFormatted}`, `يستخدم الأرشيف المخزن · آخر مزامنة ${lastSyncFormatted}`, lang),
      targetSection: "github",
      actionLabel: L("Sync Settings", "إعدادات المزامنة", lang),
    };
  } else if (input.liveCheck && input.liveCheck.githubApiOk === false) {
    githubSyncService = {
      id: "github_sync",
      title: L("GitHub Public Sync API", "مزامنة GitHub العامة", lang),
      health: "error",
      statusLabel: L("Unreachable", "تعذر الوصول", lang),
      summary: `@${input.githubUsername || "AbdoKamelAyed"}`,
      detail: input.liveCheck.githubApiMessage,
      targetSection: "github",
      actionLabel: L("Inspect Sync", "فحص المزامنة", lang),
    };
  } else if (input.liveCheck?.githubApiOk) {
    githubSyncService = {
      id: "github_sync",
      title: L("GitHub Public Sync API", "مزامنة GitHub العامة", lang),
      health: "connected",
      statusLabel: L("API Reachable", "الواجهة متاحة", lang),
      summary: `@${input.githubUsername || "AbdoKamelAyed"} · ${syncStatusRaw}`,
      detail: input.liveCheck.githubApiMessage,
      targetSection: "github",
      actionLabel: L("Sync Settings", "إعدادات المزامنة", lang),
    };
  } else {
    const syncHealthy =
      syncStatusRaw.toLowerCase().includes("success") ||
      syncStatusRaw.toLowerCase().includes("active") ||
      syncStatusRaw.toLowerCase().includes("ok");
    githubSyncService = {
      id: "github_sync",
      title: L("GitHub Public Sync API", "مزامنة GitHub العامة", lang),
      health: input.githubSyncMeta.errorCount > 0 ? "partial" : syncHealthy ? "connected" : "partial",
      statusLabel: syncHealthy ? L("Synced", "متزامن", lang) : L("Cached", "مخزن", lang),
      summary: `@${input.githubUsername || "AbdoKamelAyed"} · ${syncStatusRaw}`,
      detail: L(`Last sync: ${lastSyncFormatted} · ${input.githubSyncMeta.errorCount} errors`, `آخر مزامنة: ${lastSyncFormatted} · أخطاء: ${input.githubSyncMeta.errorCount}`, lang),
      targetSection: "github",
      actionLabel: L("Sync Settings", "إعدادات المزامنة", lang),
    };
  }

  // 4. Google Drive Media
  let driveService: PlatformServiceStatusItem;
  if (!input.isOnline) {
    driveService = {
      id: "google_drive",
      title: L("Google Drive Media", "وسائط Google Drive", lang),
      health: "offline",
      statusLabel: L("Offline", "غير متصل", lang),
      summary: input.googleDriveEmail || L("Cloud Drive unavailable offline", "الخدمة غير متاحة دون اتصال", lang),
      detail: L("IndexedDB local media assets remain accessible offline", "ملفات الوسائط المحلية في IndexedDB متاحة دون اتصال", lang),
      targetSection: "media",
      actionLabel: L("Media Library", "مكتبة الوسائط", lang),
    };
  } else if (input.googleDriveConnected) {
    driveService = {
      id: "google_drive",
      title: L("Google Drive Media", "وسائط Google Drive", lang),
      health: "connected",
      statusLabel: L("Connected", "متصل", lang),
      summary: input.googleDriveEmail || L("Active OAuth Session", "جلسة OAuth نشطة", lang),
      detail: L("In-memory drive.file token active for media uploads", "رمز الجلسة نشط لرفع واستعراض الملفات", lang),
      targetSection: "media",
      actionLabel: L("Open Drive Media", "فتح وسائط Drive", lang),
    };
  } else {
    driveService = {
      id: "google_drive",
      title: L("Google Drive Media", "وسائط Google Drive", lang),
      health: "disconnected",
      statusLabel: L("Signed Out", "غير مسجل", lang),
      summary: L("Optional cloud media storage", "تخزين سحابي اختياري للوسائط", lang),
      detail: L("Sign in from Media Library to list or upload Drive files", "سجّل الدخول من مكتبة الوسائط لاستعراض أو رفع الملفات", lang),
      targetSection: "media",
      actionLabel: L("Connect Drive", "ربط Drive", lang),
    };
  }

  const services = [networkService, githubRepoService, githubSyncService, driveService];
  const connectedCount = services.filter((s) => s.health === "connected").length;
  const totalCount = services.length;
  const hasError = services.some((s) => s.health === "error");
  const hasAttention = services.some(
    (s) => s.health === "locked" || s.health === "partial" || s.health === "error"
  );

  let overallHealth: PlatformConnectionHealth;
  let overallLabel: string;
  let compactHeaderLabel: string;

  if (!input.isOnline) {
    overallHealth = "offline";
    overallLabel = L("Offline Mode", "وضع دون اتصال", lang);
    compactHeaderLabel = L("Offline", "دون اتصال", lang);
  } else if (hasError) {
    overallHealth = "error";
    overallLabel = L("Attention Required", "يتطلب مراجعة", lang);
    compactHeaderLabel = L(`${connectedCount}/${totalCount} · Issue`, `${connectedCount}/${totalCount} · تنبيه`, lang);
  } else if (connectedCount === totalCount) {
    overallHealth = "connected";
    overallLabel = L("All Platforms Connected", "جميع المنصات متصلة", lang);
    compactHeaderLabel = L(`${connectedCount}/${totalCount} Connected`, `${connectedCount}/${totalCount} متصل`, lang);
  } else if (hasAttention || githubRepoService.health === "locked") {
    overallHealth = "partial";
    overallLabel =
      githubRepoService.health === "locked"
        ? L("Online · Vault Locked", "متصل · الخزنة مقفلة", lang)
        : L("Partially Connected", "اتصال جزئي", lang);
    compactHeaderLabel =
      githubRepoService.health === "locked"
        ? L(`${connectedCount}/${totalCount} · Vault Locked`, `${connectedCount}/${totalCount} · الخزنة مقفلة`, lang)
        : L(`${connectedCount}/${totalCount} Active`, `${connectedCount}/${totalCount} نشط`, lang);
  } else {
    overallHealth = connectedCount > 0 ? "partial" : "disconnected";
    overallLabel = L(`${connectedCount} of ${totalCount} Platforms Ready`, `${connectedCount} من ${totalCount} منصات جاهزة`, lang);
    compactHeaderLabel = L(`${connectedCount}/${totalCount} Ready`, `${connectedCount}/${totalCount} جاهز`, lang);
  }

  return {
    overallHealth,
    overallLabel,
    compactHeaderLabel,
    connectedCount,
    totalCount,
    attentionCount: services.filter((s) => s.health !== "connected").length,
    lastCheckedAt: input.liveCheck?.checkedAt || null,
    services,
  };
}
