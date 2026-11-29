import type { GitHubConnectionVerification } from "../services/githubStorageService";
import type { Lang, MediaAssetRecord } from "../types/hub";
import { L } from "./i18n";
import type { TokenVaultMetadata } from "./tokenVault";

export type MediaUploadServiceId = "local" | "github" | "drive";

export type MediaServiceHealth =
  | "ready"
  | "uploading"
  | "verifying"
  | "locked"
  | "auth-required"
  | "offline"
  | "error";

export interface MediaServiceUploadJob {
  active: boolean;
  stage?: string;
  fileName?: string;
  completedCount?: number;
  totalCount?: number;
  lastUploadedFile?: string;
  lastUploadedAt?: string;
  lastError?: string;
}

export interface MediaServiceStatusCard {
  id: MediaUploadServiceId;
  name: string;
  health: MediaServiceHealth;
  statusLabel: string;
  targetLabel: string;
  detail: string;
  canUpload: boolean;
  uploadCount: number;
  lastCheckedAt?: string;
  job: MediaServiceUploadJob;
}

export interface MediaUploadMonitorInput {
  isOnline: boolean;
  indexedDbAvailable: boolean;
  mediaAssets: MediaAssetRecord[];
  githubToken: string;
  githubConnection: GitHubConnectionVerification | null;
  githubVaultMeta: TokenVaultMetadata | null;
  githubTarget: { owner: string; repo: string; branch: string; folder: string };
  driveConnected: boolean;
  driveEmail?: string | null;
  driveProbeOk?: boolean | null;
  driveProbeError?: string | null;
  checking: boolean;
  autoCheckEnabled: boolean;
  intervalSeconds: number;
  nextCheckInSeconds: number;
  lastCheckedAt?: string;
  jobs: Partial<Record<MediaUploadServiceId, MediaServiceUploadJob>>;
}

export interface MediaUploadStatusSnapshot {
  checkedAt?: string;
  checking: boolean;
  autoCheckEnabled: boolean;
  intervalSeconds: number;
  nextCheckInSeconds: number;
  readyServicesCount: number;
  totalServices: number;
  activeUploadCount: number;
  services: MediaServiceStatusCard[];
}

export function getMediaServiceToneClasses(health: MediaServiceHealth): {
  badge: string;
  dot: string;
  border: string;
  progress: string;
} {
  switch (health) {
    case "ready":
      return {
        badge:
          "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        dot: "bg-emerald-500",
        border: "border-emerald-500/35",
        progress: "bg-emerald-500",
      };
    case "uploading":
    case "verifying":
      return {
        badge: "border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-300",
        dot: "bg-blue-500 animate-pulse",
        border: "border-blue-500/45",
        progress: "bg-blue-500",
      };
    case "locked":
    case "auth-required":
      return {
        badge:
          "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300",
        dot: "bg-amber-500",
        border: "border-amber-500/35",
        progress: "bg-amber-500",
      };
    case "offline":
    case "error":
    default:
      return {
        badge: "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300",
        dot: "bg-red-500",
        border: "border-red-500/40",
        progress: "bg-red-500",
      };
  }
}

export function countMediaAssetsByService(
  assets: MediaAssetRecord[]
): Record<MediaUploadServiceId, number> {
  const counts: Record<MediaUploadServiceId, number> = {
    local: 0,
    github: 0,
    drive: 0,
  };
  for (const a of assets) {
    if (a.source === "github-storage") {
      counts.github += 1;
    } else if (a.source === "google-drive") {
      counts.drive += 1;
    } else {
      counts.local += 1;
    }
  }
  return counts;
}

export function buildMediaUploadStatusSnapshot(
  input: MediaUploadMonitorInput,
  lang: Lang
): MediaUploadStatusSnapshot {
  const counts = countMediaAssetsByService(input.mediaAssets);
  const localJob: MediaServiceUploadJob = input.jobs.local || { active: false };
  const ghJob: MediaServiceUploadJob = input.jobs.github || { active: false };
  const driveJob: MediaServiceUploadJob = input.jobs.drive || { active: false };

  // 1. Local IndexedDB & Inline Storage
  let localHealth: MediaServiceHealth = input.indexedDbAvailable ? "ready" : "error";
  let localStatusLabel = input.indexedDbAvailable
    ? L("Ready Offline", "جاهز محلياً", lang)
    : L("Storage Unavailable", "التخزين غير متاح", lang);
  let localDetail = input.indexedDbAvailable
    ? L(
        "IndexedDB and inline code storage accept uploads anytime, even offline.",
        "تخزين IndexedDB والأكواد المضمنة جاهز للرفع في أي وقت حتى دون اتصال.",
        lang
      )
    : L(
        "Browser IndexedDB is blocked in this context; use inline code or remote URLs.",
        "قاعدة IndexedDB محجوبة في هذا المتصفح؛ استخدم الأكواد أو الروابط.",
        lang
      );

  if (localJob.active) {
    localHealth = "uploading";
    localStatusLabel = L("Uploading...", "جارٍ الرفع...", lang);
    localDetail =
      localJob.stage ||
      L(`Saving "${localJob.fileName || "file"}" locally...`, `جارٍ حفظ "${localJob.fileName || "ملف"}" محلياً...`, lang);
  } else if (localJob.lastError) {
    localHealth = "error";
    localStatusLabel = L("Upload Error", "خطأ رفع", lang);
    localDetail = localJob.lastError;
  } else if (localJob.lastUploadedFile) {
    localDetail = L(
      `Last uploaded: ${localJob.lastUploadedFile}`,
      `آخر ملف مرفوع: ${localJob.lastUploadedFile}`,
      lang
    );
  }

  // 2. GitHub Repository Storage
  const targetStr = `${input.githubTarget.owner}/${input.githubTarget.repo}/${input.githubTarget.folder}`;
  const hasGhToken = Boolean(input.githubToken.trim());
  const hasVault = Boolean(input.githubVaultMeta);
  let ghHealth: MediaServiceHealth;
  let ghStatusLabel: string;
  let ghDetail: string;
  let ghCanUpload = false;

  if (ghJob.active) {
    ghHealth = "uploading";
    ghStatusLabel = L("Uploading...", "جارٍ الرفع...", lang);
    ghDetail =
      ghJob.stage ||
      L(`Pushing "${ghJob.fileName || "file"}" to GitHub...`, `جارٍ رفع "${ghJob.fileName || "ملف"}" إلى GitHub...`, lang);
    ghCanUpload = true;
  } else if (!input.isOnline) {
    ghHealth = "offline";
    ghStatusLabel = L("Offline", "غير متصل", lang);
    ghDetail = L(
      "Network is offline; GitHub repository uploads are paused until reconnected.",
      "الشبكة غير متصلة؛ رفع الملفات إلى GitHub متوقف مؤقتاً.",
      lang
    );
  } else if (input.checking && hasGhToken) {
    ghHealth = "verifying";
    ghStatusLabel = L("Checking...", "جارٍ الفحص...", lang);
    ghDetail = L("Verifying repository Contents API permissions...", "جارٍ التحقق من صلاحيات المستودع...", lang);
    ghCanUpload = true;
  } else if (ghJob.lastError) {
    ghHealth = "error";
    ghStatusLabel = L("Upload Error", "خطأ رفع", lang);
    ghDetail = ghJob.lastError;
    ghCanUpload = hasGhToken;
  } else if (hasGhToken && input.githubConnection?.ok) {
    if (input.githubConnection.canWrite) {
      ghHealth = "ready";
      ghStatusLabel = L("Ready (Read/Write)", "جاهز (قراءة/كتابة)", lang);
      ghDetail = ghJob.lastUploadedFile
        ? L(
            `Verified @${input.githubConnection.username} · Last: ${ghJob.lastUploadedFile}`,
            `موثق @${input.githubConnection.username} · الأخير: ${ghJob.lastUploadedFile}`,
            lang
          )
        : L(
            `Verified @${input.githubConnection.username} with write permission.`,
            `تم التحقق من @${input.githubConnection.username} بصلاحية الكتابة.`,
            lang
          );
      ghCanUpload = true;
    } else {
      ghHealth = "error";
      ghStatusLabel = L("Read-Only Token", "صلاحية قراءة فقط", lang);
      ghDetail = L(
        "Token lacks Contents write scope for uploading media files.",
        "الرمز يفتقر لصلاحية الكتابة لرفع الملفات للمستودع.",
        lang
      );
    }
  } else if (hasGhToken && input.githubConnection && !input.githubConnection.ok) {
    ghHealth = "error";
    ghStatusLabel = L("Token Rejected", "الرمز مرفوض", lang);
    ghDetail = input.githubConnection.error || L("GitHub token verification failed.", "فشل التحقق من رمز GitHub.", lang);
  } else if (hasGhToken) {
    ghHealth = "verifying";
    ghStatusLabel = L("Token Loaded", "تم تحميل الرمز", lang);
    ghDetail = L("Token in memory; running live permission check.", "الرمز في الذاكرة؛ جارٍ التحقق من الصلاحيات.", lang);
    ghCanUpload = true;
  } else if (hasVault) {
    ghHealth = "locked";
    ghStatusLabel = L("Vault Locked", "الخزنة مقفلة", lang);
    ghDetail = L(
      `Encrypted PAT (${input.githubVaultMeta!.fingerprint}) saved. Unlock to push media.`,
      `يوجد رمز مشفر (${input.githubVaultMeta!.fingerprint}). افتح الخزنة لرفع الوسائط.`,
      lang
    );
  } else {
    ghHealth = "auth-required";
    ghStatusLabel = L("Token Needed", "مطلوب رمز", lang);
    ghDetail = L(
      "Paste a session GitHub Personal Access Token to push media directly to GitHub.",
      "أدخل رمز وصول شخصي لرفع الوسائط مباشرة إلى مستودع GitHub.",
      lang
    );
  }

  // 3. Google Drive Media Service
  let driveHealth: MediaServiceHealth;
  let driveStatusLabel: string;
  let driveDetail: string;
  let driveCanUpload = false;

  if (driveJob.active) {
    driveHealth = "uploading";
    driveStatusLabel = L("Uploading...", "جارٍ الرفع...", lang);
    driveDetail =
      driveJob.stage ||
      L(`Uploading "${driveJob.fileName || "file"}" to Google Drive...`, `جارٍ رفع "${driveJob.fileName || "ملف"}" إلى Drive...`, lang);
    driveCanUpload = true;
  } else if (!input.isOnline) {
    driveHealth = "offline";
    driveStatusLabel = L("Offline", "غير متصل", lang);
    driveDetail = L(
      "Network is offline; Google Drive uploads resume when online.",
      "الشبكة غير متصلة؛ رفع ملفات Google Drive متوقف مؤقتاً.",
      lang
    );
  } else if (input.checking && input.driveConnected) {
    driveHealth = "verifying";
    driveStatusLabel = L("Checking...", "جارٍ الفحص...", lang);
    driveDetail = L("Probing Google Drive API session...", "جارٍ فحص جلسة Google Drive...", lang);
    driveCanUpload = true;
  } else if (driveJob.lastError) {
    driveHealth = "error";
    driveStatusLabel = L("Upload Error", "خطأ رفع", lang);
    driveDetail = driveJob.lastError;
    driveCanUpload = input.driveConnected;
  } else if (input.driveConnected) {
    if (input.driveProbeOk === false) {
      driveHealth = "error";
      driveStatusLabel = L("Session Expired", "انتهت الجلسة", lang);
      driveDetail =
        input.driveProbeError ||
        L("Google Drive authorization expired. Sign in again.", "انتهت صلاحية جلسة Drive؛ أعد تسجيل الدخول.", lang);
    } else {
      driveHealth = "ready";
      driveStatusLabel = L("Connected & Ready", "متصل وجاهز", lang);
      driveDetail = driveJob.lastUploadedFile
        ? L(
            `Signed in${input.driveEmail ? ` as ${input.driveEmail}` : ""} · Last: ${driveJob.lastUploadedFile}`,
            `متصل${input.driveEmail ? ` (${input.driveEmail})` : ""} · الأخير: ${driveJob.lastUploadedFile}`,
            lang
          )
        : L(
            `Google Drive OAuth active${input.driveEmail ? ` (${input.driveEmail})` : ""}.`,
            `جلسة Google Drive نشطة${input.driveEmail ? ` (${input.driveEmail})` : ""}.`,
            lang
          );
      driveCanUpload = true;
    }
  } else {
    driveHealth = "auth-required";
    driveStatusLabel = L("Sign-In Required", "مطلوب تسجيل دخول", lang);
    driveDetail = L(
      "Connect Google Drive to upload, list, and embed cloud media assets.",
      "سجّل الدخول عبر Google Drive لرفع وإدارة ملفات الوسائط السحابية.",
      lang
    );
  }

  const services: MediaServiceStatusCard[] = [
    {
      id: "local",
      name: L("Local Browser Vault", "المكتبة المحلية (IndexedDB)", lang),
      health: localHealth,
      statusLabel: localStatusLabel,
      targetLabel: "IndexedDB · Inline Code",
      detail: localDetail,
      canUpload: input.indexedDbAvailable,
      uploadCount: counts.local,
      lastCheckedAt: input.lastCheckedAt,
      job: localJob,
    },
    {
      id: "github",
      name: L("GitHub Repo Storage", "تخزين مستودع GitHub", lang),
      health: ghHealth,
      statusLabel: ghStatusLabel,
      targetLabel: targetStr,
      detail: ghDetail,
      canUpload: ghCanUpload,
      uploadCount: counts.github,
      lastCheckedAt: input.githubConnection?.verifiedAt || input.lastCheckedAt,
      job: ghJob,
    },
    {
      id: "drive",
      name: L("Google Drive Media", "وسائط Google Drive", lang),
      health: driveHealth,
      statusLabel: driveStatusLabel,
      targetLabel: input.driveEmail || L("Google OAuth Drive API", "واجهة Google Drive", lang),
      detail: driveDetail,
      canUpload: driveCanUpload,
      uploadCount: counts.drive,
      lastCheckedAt: input.lastCheckedAt,
      job: driveJob,
    },
  ];

  return {
    checkedAt: input.lastCheckedAt,
    checking: input.checking,
    autoCheckEnabled: input.autoCheckEnabled,
    intervalSeconds: input.intervalSeconds,
    nextCheckInSeconds: input.nextCheckInSeconds,
    readyServicesCount: services.filter((s) => s.health === "ready" || s.health === "uploading").length,
    totalServices: services.length,
    activeUploadCount: services.filter((s) => s.job.active).length,
    services,
  };
}
