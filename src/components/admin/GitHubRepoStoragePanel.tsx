import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  CloudDownload,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FilePenLine,
  FolderGit2,
  FolderSearch,
  GitCommitHorizontal,
  KeyRound,
  Lock,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Unlock,
  UploadCloud,
} from "lucide-react";
import type { HubDatasets, Lang } from "../../types/hub";
import {
  listLocalDrafts,
  removeLocalDraft,
  saveLocalDraft,
  updateDatasetCache,
} from "../../services/dataService";
import {
  arrayBufferToBase64,
  createGitHubRelease,
  deleteFileFromGitHubRepo,
  deleteGitHubRelease,
  fetchJsonFromGitHubRepo,
  generateReleaseChangelog,
  listGitHubReleases,
  listGitHubRepoFiles,
  readGitHubRepoFile,
  syncLocalDraftsToGitHubRepo,
  uploadFileToGitHubRepo,
  utf8ToBase64,
  verifyGitHubTokenConnection,
  writeTextFileToGitHubRepo,
  type GitHubConnectionVerification,
  type GitHubReleaseRecord,
  type GitHubRepoFileContent,
  type GitHubStoredFileEntry,
  type LocalSyncFileOutcome,
} from "../../services/githubStorageService";
import { detectMediaTypeFromFile } from "../../services/mediaLibraryService";
import { formatBytesCompact, slugify } from "../../utils/analytics";
import { L } from "../../utils/i18n";
import {
  clearEncryptedTokenVault,
  encryptAndSaveTokenVault,
  getEncryptedTokenVaultMeta,
  maskGitHubToken,
  purgeLegacyPlaintextGitHubTokens,
  unlockTokenVault,
  validateGitHubTokenFormat,
  type TokenVaultMetadata,
} from "../../utils/tokenVault";
import { TOKEN_VAULT_UPDATED_EVENT } from "../../hooks/usePlatformConnectionStatus";
import { ActionButton } from "../ActionButton";
import { LoadingSpinner } from "../LoadingSpinner";

type DatasetPushTarget = {
  id: string;
  label: string;
  folder: string;
  fileName: string;
  buildPayload: (data: HubDatasets) => unknown;
};

const DATASET_TARGETS: DatasetPushTarget[] = [
  {
    id: "website",
    label: "website.json",
    folder: "public/data/settings",
    fileName: "website.json",
    buildPayload: (d) => d.website,
  },
  {
    id: "profile",
    label: "profile.json",
    folder: "public/data/settings",
    fileName: "profile.json",
    buildPayload: (d) => d.profileSettings,
  },
  {
    id: "github-sync",
    label: "github-sync.json",
    folder: "public/data/settings",
    fileName: "github-sync.json",
    buildPayload: (d) => d.githubSyncSettings,
  },
  {
    id: "projects",
    label: "projects.json",
    folder: "public/data/projects",
    fileName: "projects.json",
    buildPayload: (d) => ({
      id: "projects-collection",
      items: d.projects,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: new Date().toISOString(),
      status: "active",
      source: "manual-portfolio",
    }),
  },
  {
    id: "articles",
    label: "articles.json",
    folder: "public/data/journal",
    fileName: "articles.json",
    buildPayload: (d) => ({
      id: "journal-articles-collection",
      items: d.allArticlesRaw,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: new Date().toISOString(),
      status: "active",
      source: "manual-journal",
    }),
  },
  {
    id: "issues",
    label: "issues.json",
    folder: "public/data/journal",
    fileName: "issues.json",
    buildPayload: (d) => ({
      id: "journal-issues-collection",
      items: d.allIssuesRaw,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: new Date().toISOString(),
      status: "active",
      source: "manual-issues",
    }),
  },
  {
    id: "assets",
    label: "assets.json",
    folder: "public/data/library",
    fileName: "assets.json",
    buildPayload: (d) => ({
      id: "media-library-collection",
      items: d.mediaAssets,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: new Date().toISOString(),
      status: "active",
      source: "media-library",
    }),
  },
];

export const GitHubRepoStoragePanel: React.FC<{
  data: HubDatasets;
  lang: Lang;
  githubToken: string;
  onChangeGithubToken: (token: string) => void;
  githubConnection?: GitHubConnectionVerification | null;
  onChangeGithubConnection?: (conn: GitHubConnectionVerification | null) => void;
  onUpdateData: (updater: (prev: HubDatasets) => HubDatasets) => void;
  onReloadFromSource?: () => Promise<void>;
  onNotify: (msg: string) => void;
  onAudit: (action: string, target: string) => void;
}> = ({
  data,
  lang,
  githubToken,
  onChangeGithubToken,
  githubConnection,
  onChangeGithubConnection,
  onUpdateData,
  onReloadFromSource,
  onNotify,
  onAudit,
}) => {
  const defaultOwner =
    data.githubSyncSettings.storageOwner ||
    data.githubSyncSettings.username ||
    data.profileSettings.githubUsername ||
    "AbdoKamelAyed";
  const defaultRepo = data.githubSyncSettings.storageRepo || `${defaultOwner}.github.io`;

  const [storageOwner, setStorageOwner] = useState(defaultOwner);
  const [storageRepo, setStorageRepo] = useState(defaultRepo);
  const [storageBranch, setStorageBranch] = useState(data.githubSyncSettings.storageBranch || "main");
  const [storageFolder, setStorageFolder] = useState(data.githubSyncSettings.storageFolder || "media");

  // Encrypted Vault State
  const [vaultMeta, setVaultMeta] = useState<TokenVaultMetadata | null>(() => getEncryptedTokenVaultMeta());
  const [patInput, setPatInput] = useState("");
  const [showPatInput, setShowPatInput] = useState(false);
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [showVaultPassphrase, setShowVaultPassphrase] = useState(false);
  const [unlockPassphrase, setUnlockPassphrase] = useState("");
  const [showUnlockPassphrase, setShowUnlockPassphrase] = useState(false);
  const [replaceVaultMode, setReplaceVaultMode] = useState(false);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [vaultFeedback, setVaultFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [localConnection, setLocalConnection] = useState<GitHubConnectionVerification | null>(null);

  const activeConnection = githubConnection !== undefined ? githubConnection : localConnection;
  const setActiveConnection = (conn: GitHubConnectionVerification | null) => {
    if (onChangeGithubConnection) {
      onChangeGithubConnection(conn);
    } else {
      setLocalConnection(conn);
    }
  };

  useEffect(() => {
    purgeLegacyPlaintextGitHubTokens();
  }, []);

  // File Read & Write State
  const [rwFilePath, setRwFilePath] = useState("public/data/settings/website.json");
  const [rwLoadedFile, setRwLoadedFile] = useState<GitHubRepoFileContent | null>(null);
  const [rwEditorText, setRwEditorText] = useState("");
  const [rwCommitMsg, setRwCommitMsg] = useState("Update repository file via Hub Studio");
  const [rwAllowOverwrite, setRwAllowOverwrite] = useState(true);
  const [rwBusy, setRwBusy] = useState(false);
  const [rwFeedback, setRwFeedback] = useState<{
    ok: boolean;
    message: string;
    htmlUrl?: string;
  } | null>(null);

  const [allowOverwrite, setAllowOverwrite] = useState(true);
  const [busy, setBusy] = useState(false);
  const [opStatus, setOpStatus] = useState("");
  const [opIsError, setOpIsError] = useState(false);
  const [entries, setEntries] = useState<GitHubStoredFileEntry[]>([]);
  const [hasLoadedEntries, setHasLoadedEntries] = useState(false);
  const [deleteConfirmPath, setDeleteConfirmPath] = useState<string | null>(null);
  const [selectedDatasetId, setSelectedDatasetId] = useState("website");

  // Pending local drafts sync state
  const [draftVersion, setDraftVersion] = useState(0);
  const pendingDrafts = useMemo(() => {
    void draftVersion;
    void data;
    return listLocalDrafts();
  }, [draftVersion, data]);
  const [deselectedPaths, setDeselectedPaths] = useState<string[]>([]);
  const [syncCommitMsg, setSyncCommitMsg] = useState("Sync local hub updates");
  const [clearDraftsOnSync, setClearDraftsOnSync] = useState(true);
  const [confirmSyncPending, setConfirmSyncPending] = useState(false);
  const [lastSyncOutcomes, setLastSyncOutcomes] = useState<LocalSyncFileOutcome[]>([]);

  const selectedDrafts = useMemo(
    () => pendingDrafts.filter((d) => !deselectedPaths.includes(d.datasetPath)),
    [pendingDrafts, deselectedPaths]
  );

  // GitHub Releases Publisher state
  const defaultReleaseTag = `v${(data.website.version || "1.0.0").replace(/^v/i, "")}`;
  const [releaseTag, setReleaseTag] = useState(defaultReleaseTag);
  const [releaseTitle, setReleaseTitle] = useState(`${defaultReleaseTag} — ${data.website.shortTitle || "ABDO"} Hub Release`);
  const [releaseBody, setReleaseBody] = useState(() => generateReleaseChangelog(data, defaultReleaseTag));
  const [releaseDraft, setReleaseDraft] = useState(false);
  const [releasePrerelease, setReleasePrerelease] = useState(false);
  const [releaseAutoNotes, setReleaseAutoNotes] = useState(false);
  const [releaseBusy, setReleaseBusy] = useState(false);
  const [releasesList, setReleasesList] = useState<GitHubReleaseRecord[]>([]);
  const [hasLoadedReleases, setHasLoadedReleases] = useState(false);
  const [releaseFeedback, setReleaseFeedback] = useState<{
    ok: boolean;
    message: string;
    htmlUrl?: string;
  } | null>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const patInputRef = useRef<HTMLInputElement | null>(null);
  const unlockInputRef = useRef<HTMLInputElement | null>(null);

  const promptForPat = (message: string) => {
    setOpIsError(true);
    setOpStatus(message);
    window.requestAnimationFrame(() => {
      if (vaultMeta && !replaceVaultMode && unlockInputRef.current) {
        unlockInputRef.current.focus();
      } else {
        patInputRef.current?.focus();
      }
    });
  };

  const runLiveVerification = async (
    tokenToVerify: string,
    ownerOverride?: string,
    repoOverride?: string,
    branchOverride?: string
  ): Promise<GitHubConnectionVerification | null> => {
    try {
      const result = await verifyGitHubTokenConnection({
        token: tokenToVerify,
        owner: ownerOverride || storageOwner,
        repo: repoOverride || storageRepo,
        branch: branchOverride || storageBranch,
      });
      setActiveConnection(result);
      return result;
    } catch (err) {
      const fallback: GitHubConnectionVerification = {
        ok: false,
        username: "",
        repoFullName: `${ownerOverride || storageOwner}/${repoOverride || storageRepo}`,
        defaultBranch: branchOverride || storageBranch || "main",
        canRead: false,
        canWrite: false,
        isAdmin: false,
        scopes: [],
        verifiedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : "Network error verifying GitHub token.",
      };
      setActiveConnection(fallback);
      return fallback;
    }
  };

  const handleEncryptSaveAndConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const tokenCheck = validateGitHubTokenFormat(patInput);
    if (!tokenCheck.valid) {
      setVaultFeedback({
        ok: false,
        message: tokenCheck.error || L("Invalid GitHub Personal Access Token.", "رمز الوصول غير صالح.", lang),
      });
      return;
    }
    if (vaultPassphrase.length < 8) {
      setVaultFeedback({
        ok: false,
        message: L(
          "Vault encryption passphrase must be at least 8 characters.",
          "يجب أن تكون عبارة مرور التشفير 8 أحرف على الأقل.",
          lang
        ),
      });
      return;
    }

    setVaultBusy(true);
    setVaultFeedback(null);
    try {
      const cleanPat = patInput.trim();
      const meta = await encryptAndSaveTokenVault({
        token: cleanPat,
        passphrase: vaultPassphrase,
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
      });
      setVaultMeta(meta);
      window.dispatchEvent(new Event(TOKEN_VAULT_UPDATED_EVENT));
      onChangeGithubToken(cleanPat);
      setPatInput("");
      setVaultPassphrase("");
      setReplaceVaultMode(false);
      onAudit("Encrypted GitHub PAT Vault", `${meta.owner}/${meta.repo} (${meta.fingerprint})`);

      const verified = await runLiveVerification(cleanPat, meta.owner, meta.repo, meta.branch);
      if (verified?.ok) {
        const msg = L(
          `Token encrypted with AES-GCM-256 and connected to ${verified.repoFullName} as @${verified.username}.`,
          `تم تشفير الرمز بـ AES-GCM-256 والاتصال بالمستودع ${verified.repoFullName} بحساب @${verified.username}.`,
          lang
        );
        setVaultFeedback({ ok: true, message: msg });
        onNotify(msg);
      } else {
        const msg = L(
          `Token encrypted and saved (${meta.fingerprint}). Live check: ${verified?.error || "verify network or permissions."}`,
          `تم تشفير الرمز وحفظه (${meta.fingerprint}). حالة التحقق: ${verified?.error || "تحقق من الصلاحيات."}`,
          lang
        );
        setVaultFeedback({ ok: true, message: msg });
        onNotify(msg);
      }
    } catch (err) {
      setVaultFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to encrypt GitHub token.",
      });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleConnectSessionOnly = async () => {
    const tokenCheck = validateGitHubTokenFormat(patInput);
    if (!tokenCheck.valid) {
      setVaultFeedback({
        ok: false,
        message: tokenCheck.error || L("Invalid GitHub Personal Access Token.", "رمز الوصول غير صالح.", lang),
      });
      return;
    }

    setVaultBusy(true);
    setVaultFeedback(null);
    try {
      const cleanPat = patInput.trim();
      onChangeGithubToken(cleanPat);
      setPatInput("");
      setReplaceVaultMode(false);
      onAudit("Connected Session GitHub PAT", `${storageOwner}/${storageRepo}`);
      const verified = await runLiveVerification(cleanPat);
      const msg = verified?.ok
        ? L(
            `Session token active in memory only and verified for @${verified.username}.`,
            `رمز الجلسة نشط في الذاكرة فقط ومُتحقق منه لحساب @${verified.username}.`,
            lang
          )
        : L(
            `Session token loaded in memory only. ${verified?.error || ""}`.trim(),
            `تم تحميل رمز الجلسة في الذاكرة فقط.`,
            lang
          );
      setVaultFeedback({ ok: true, message: msg });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockPassphrase) {
      setVaultFeedback({
        ok: false,
        message: L("Enter your vault encryption passphrase to unlock.", "أدخل عبارة مرور الخزنة لفك التشفير.", lang),
      });
      return;
    }

    setVaultBusy(true);
    setVaultFeedback(null);
    try {
      const unlocked = await unlockTokenVault(unlockPassphrase);
      if (!unlocked.ok || !unlocked.token) {
        setVaultFeedback({
          ok: false,
          message: unlocked.error || L("Incorrect passphrase.", "عبارة المرور غير صحيحة.", lang),
        });
        return;
      }

      onChangeGithubToken(unlocked.token);
      setUnlockPassphrase("");
      if (unlocked.meta) {
        setVaultMeta(unlocked.meta);
        setStorageOwner(unlocked.meta.owner);
        setStorageRepo(unlocked.meta.repo);
        setStorageBranch(unlocked.meta.branch);
      }
      window.dispatchEvent(new Event(TOKEN_VAULT_UPDATED_EVENT));
      onAudit("Unlocked Encrypted GitHub PAT", unlocked.meta?.fingerprint || "vault");

      const verified = await runLiveVerification(
        unlocked.token,
        unlocked.meta?.owner || storageOwner,
        unlocked.meta?.repo || storageRepo,
        unlocked.meta?.branch || storageBranch
      );
      const msg = verified?.ok
        ? L(
            `Vault decrypted in memory and verified as @${verified.username} (${verified.canWrite ? "Read & Write" : "Read-only"}).`,
            `تم فك التشفير في الذاكرة والتحقق من حساب @${verified.username}.`,
            lang
          )
        : L(
            `Vault decrypted into session memory (${unlocked.meta?.fingerprint}). ${verified?.error || ""}`.trim(),
            `تم فك تشفير الرمز إلى الذاكرة (${unlocked.meta?.fingerprint}).`,
            lang
          );
      setVaultFeedback({ ok: true, message: msg });
      onNotify(msg);
    } finally {
      setVaultBusy(false);
    }
  };

  const handleVerifyActiveToken = async () => {
    if (!githubToken.trim()) return;
    setVaultBusy(true);
    setVaultFeedback(null);
    try {
      const verified = await runLiveVerification(githubToken.trim());
      setVaultFeedback({
        ok: Boolean(verified?.ok),
        message: verified?.ok
          ? L(
              `Verified @${verified.username} on ${verified.repoFullName} (${verified.canWrite ? "Read, Write & Upload enabled" : "Read-only permissions"}).`,
              `تم التحقق من @${verified.username} على ${verified.repoFullName}.`,
              lang
            )
          : verified?.error || L("Verification failed.", "فشل التحقق.", lang),
      });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleLockTokenFromMemory = () => {
    onChangeGithubToken("");
    setActiveConnection(null);
    setPatInput("");
    setUnlockPassphrase("");
    setVaultFeedback({
      ok: true,
      message: L(
        "Token cleared from session memory. Encrypted vault remains protected on disk.",
        "تم قفل الرمز ومسحه من الذاكرة. الخزنة المشفرة ما زالت محمية.",
        lang
      ),
    });
    onAudit("Locked GitHub PAT Memory", `${storageOwner}/${storageRepo}`);
    window.dispatchEvent(new Event(TOKEN_VAULT_UPDATED_EVENT));
  };

  const handleDeleteVault = () => {
    clearEncryptedTokenVault();
    setVaultMeta(null);
    window.dispatchEvent(new Event(TOKEN_VAULT_UPDATED_EVENT));
    onChangeGithubToken("");
    setActiveConnection(null);
    setPatInput("");
    setVaultPassphrase("");
    setUnlockPassphrase("");
    setReplaceVaultMode(false);
    setVaultFeedback({
      ok: true,
      message: L(
        "Encrypted GitHub token vault deleted from browser storage.",
        "تم حذف خزنة رمز GitHub المشفرة من المتصفح.",
        lang
      ),
    });
    onAudit("Deleted Encrypted GitHub Vault", `${storageOwner}/${storageRepo}`);
  };

  const handleSaveStorageTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const ts = new Date().toISOString();
    const nextSync = {
      ...data.githubSyncSettings,
      storageOwner: storageOwner.trim(),
      storageRepo: storageRepo.trim(),
      storageBranch: storageBranch.trim() || "main",
      storageFolder: storageFolder.trim() || "media",
      updatedAt: ts,
    };
    saveLocalDraft("./data/settings/github-sync.json", nextSync);
    onUpdateData((prev) => ({ ...prev, githubSyncSettings: nextSync }));
    onAudit("Saved GitHub Storage Target", `${nextSync.storageOwner}/${nextSync.storageRepo}`);
    onNotify(L("GitHub repository storage target saved to settings.", "تم حفظ إعدادات مستودع التخزين على GitHub.", lang));
  };

  const handleReadRepoFile = async (overridePath?: string) => {
    const targetPath = (overridePath ?? rwFilePath).trim();
    if (!targetPath) {
      setRwFeedback({
        ok: false,
        message: L("Enter a repository file path to read.", "أدخل مسار الملف في المستودع لقراءته.", lang),
      });
      return;
    }
    if (overridePath) {
      setRwFilePath(overridePath);
    }
    setRwBusy(true);
    setRwFeedback(null);
    try {
      const file = await readGitHubRepoFile({
        token: githubToken.trim() || undefined,
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
        path: targetPath,
      });
      setRwLoadedFile(file);
      setRwEditorText(file.isBinary ? "" : file.textContent);
      setRwCommitMsg(`Update ${file.path} via Hub Studio`);
      setRwFeedback({
        ok: true,
        message: file.isBinary
          ? L(
              `Loaded binary file metadata for ${file.path} (${formatBytesCompact(file.size)}).`,
              `تم جلب بيانات الملف الثنائي ${file.path}.`,
              lang
            )
          : L(
              `Loaded ${file.path} (${formatBytesCompact(file.size)}) ready for editing.`,
              `تمت قراءة ${file.path} وهو جاهز للتعديل والكتابة.`,
              lang
            ),
        htmlUrl: file.htmlUrl,
      });
      onAudit("Read GitHub Repo File", file.path);
    } catch (err) {
      setRwLoadedFile(null);
      setRwFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to read file from GitHub.",
      });
    } finally {
      setRwBusy(false);
    }
  };

  const handleWriteRepoFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubToken.trim()) {
      promptForPat(
        L(
          "Unlock or enter your encrypted GitHub Personal Access Token first to write repository files.",
          "افتح خزنة رمز GitHub أولاً لكتابة وحفظ الملفات في المستودع.",
          lang
        )
      );
      return;
    }
    const targetPath = rwFilePath.trim();
    if (!targetPath) {
      setRwFeedback({
        ok: false,
        message: L("Enter a target repository file path.", "أدخل مسار الملف المستهدف للكتابة.", lang),
      });
      return;
    }

    setRwBusy(true);
    setRwFeedback(null);
    try {
      const res = await writeTextFileToGitHubRepo({
        token: githubToken.trim(),
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
        path: targetPath,
        content: rwEditorText,
        commitMessage: rwCommitMsg.trim() || `Write ${targetPath} via Hub Studio`,
        allowOverwrite: rwAllowOverwrite,
      });
      onAudit("Wrote GitHub Repo File", res.path);
      const msg = L(
        `Committed ${res.path} to ${storageOwner}/${storageRepo} (${storageBranch}).`,
        `تمت كتابة وحفظ ${res.path} في المستودع ${storageOwner}/${storageRepo}.`,
        lang
      );
      setRwFeedback({ ok: true, message: msg, htmlUrl: res.htmlUrl });
      onNotify(msg);
      if (hasLoadedEntries) {
        await handleBrowseFolder();
      }
    } catch (err) {
      setRwFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to write file to GitHub.",
      });
    } finally {
      setRwBusy(false);
    }
  };

  const handleBrowseFolder = async () => {
    if (!githubToken.trim()) {
      promptForPat(
        L(
          "Unlock or enter a GitHub Personal Access Token first to browse repository storage.",
          "افتح خزنة رمز GitHub أولاً لاستعراض مجلد المستودع.",
          lang
        )
      );
      return;
    }
    setBusy(true);
    setOpIsError(false);
    setDeleteConfirmPath(null);
    setOpStatus(L("Fetching repository folder contents...", "جارٍ جلب محتويات المجلد...", lang));
    try {
      const list = await listGitHubRepoFiles({
        token: githubToken.trim(),
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
        folder: storageFolder,
      });
      setEntries(list);
      setHasLoadedEntries(true);
      setOpStatus(
        list.length === 0
          ? L("Folder does not exist yet or is empty.", "المجلد فارغ أو غير منشأ بعد.", lang)
          : L(`Loaded ${list.length} entries from ${storageFolder}.`, `تم تحميل ${list.length} عنصر من المجلد.`, lang)
      );
    } catch (err) {
      setOpIsError(true);
      setOpStatus(err instanceof Error ? err.message : "Failed to list repository folder.");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!githubToken.trim()) {
      promptForPat(
        L(
          "Unlock or enter your GitHub PAT first to upload files.",
          "افتح أو أدخل رمز GitHub أولاً لرفع الملفات.",
          lang
        )
      );
      return;
    }
    setBusy(true);
    setOpIsError(false);
    setOpStatus(L("Pushing file(s) to GitHub repository...", "جارٍ رفع الملفات إلى مستودع GitHub...", lang));
    try {
      const uploadedNames: string[] = [];
      for (const file of Array.from(files)) {
        const buf = await file.arrayBuffer();
        const res = await uploadFileToGitHubRepo({
          token: githubToken.trim(),
          owner: storageOwner,
          repo: storageRepo,
          branch: storageBranch,
          folder: storageFolder,
          fileName: file.name,
          contentBase64: arrayBufferToBase64(buf),
          allowOverwrite,
        });
        uploadedNames.push(res.path);

        const detected = detectMediaTypeFromFile(file);
        const ts = new Date().toISOString();
        const newAssetId = `gh-${detected.mediaType}-${slugify(file.name.replace(/\.[^.]+$/, "")) || "file"}-${Date.now().toString(36).slice(-4)}`;
        const nextAssets = [
          {
            id: newAssetId,
            title: { en: file.name, ar: file.name },
            mediaType: detected.mediaType,
            mimeType: file.type || "application/octet-stream",
            url: res.rawUrl,
            storageMode: "url" as const,
            fileName: file.name,
            sizeBytes: file.size,
            caption: { en: `GitHub Storage (${res.path})`, ar: file.name },
            tags: [detected.mediaType, "github-storage"],
            createdAt: ts,
            updatedAt: ts,
            status: "published" as const,
            source: "github-storage",
          },
          ...data.mediaAssets,
        ];
        saveLocalDraft("./data/library/assets.json", {
          id: "media-library-collection",
          items: nextAssets,
          createdAt: "2026-11-25T00:00:00Z",
          updatedAt: ts,
          status: "active",
          source: "media-library",
        });
        onUpdateData((prev) => ({ ...prev, mediaAssets: nextAssets }));
      }

      onAudit("Pushed Files to GitHub Storage", uploadedNames.join(", "));
      const msg = L(
        `Uploaded ${uploadedNames.length} file(s) cleanly and registered in Media Library.`,
        `تم رفع ${uploadedNames.length} ملف(ات) وتسجيلها في مكتبة الوسائط.`,
        lang
      );
      setOpStatus(msg);
      onNotify(msg);
      await handleBrowseFolder();
    } catch (err) {
      setOpIsError(true);
      setOpStatus(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const handlePushDataset = async () => {
    if (!githubToken.trim()) {
      promptForPat(L("Unlock or enter a GitHub PAT before pushing datasets.", "افتح أو أدخل رمز GitHub أولاً لرفع البيانات.", lang));
      return;
    }
    const target = DATASET_TARGETS.find((t) => t.id === selectedDatasetId);
    if (!target) return;

    setBusy(true);
    setOpIsError(false);
    setOpStatus(L(`Publishing ${target.label} to GitHub...`, `جارٍ نشر ${target.label} إلى GitHub...`, lang));
    try {
      const jsonText = `${JSON.stringify(target.buildPayload(data), null, 2)}\n`;
      const res = await uploadFileToGitHubRepo({
        token: githubToken.trim(),
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
        folder: target.folder,
        fileName: target.fileName,
        contentBase64: utf8ToBase64(jsonText),
        commitMessage: `Update ${target.fileName} via Hub Studio`,
        allowOverwrite,
      });
      onAudit("Published Dataset to GitHub", res.path);
      const msg = L(`Published ${res.path} to ${storageOwner}/${storageRepo}.`, `تم نشر ${res.path} في المستودع.`, lang);
      setOpStatus(msg);
      onNotify(msg);
    } catch (err) {
      setOpIsError(true);
      setOpStatus(err instanceof Error ? err.message : "Dataset push failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async (entry: GitHubStoredFileEntry) => {
    if (!githubToken.trim()) return;
    setBusy(true);
    setOpIsError(false);
    try {
      await deleteFileFromGitHubRepo({
        token: githubToken.trim(),
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
        path: entry.path,
        sha: entry.sha,
      });
      setDeleteConfirmPath(null);
      onAudit("Deleted GitHub Storage File", entry.path);
      setOpStatus(L(`Removed ${entry.path} from repository.`, `تم حذف ${entry.path} من المستودع.`, lang));
      setEntries((prev) => prev.filter((x) => x.path !== entry.path));
    } catch (err) {
      setOpIsError(true);
      setOpStatus(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  const toggleDraftSelection = (datasetPath: string) => {
    setDeselectedPaths((prev) =>
      prev.includes(datasetPath) ? prev.filter((p) => p !== datasetPath) : [...prev, datasetPath]
    );
  };

  const handleSyncSelectedDrafts = async () => {
    if (!githubToken.trim()) {
      promptForPat(
        L(
          "Unlock or enter your GitHub PAT (contents:write) first to sync local changes to GitHub.",
          "افتح أو أدخل رمز GitHub (contents:write) أولاً لمزامنة التعديلات.",
          lang
        )
      );
      return;
    }
    if (selectedDrafts.length === 0) return;
    setConfirmSyncPending(false);
    setBusy(true);
    setOpIsError(false);
    setLastSyncOutcomes([]);
    setOpStatus(
      L(
        `Syncing ${selectedDrafts.length} local dataset(s) to ${storageOwner}/${storageRepo}...`,
        `جارٍ مزامنة ${selectedDrafts.length} ملف(ات) مع ${storageOwner}/${storageRepo}...`,
        lang
      )
    );
    try {
      const { synced, failed } = await syncLocalDraftsToGitHubRepo({
        token: githubToken.trim(),
        owner: storageOwner,
        repo: storageRepo,
        branch: storageBranch,
        drafts: selectedDrafts.map((d) => ({
          datasetPath: d.datasetPath,
          repoPath: d.repoPath,
          payload: d.payload,
        })),
        commitMessagePrefix: syncCommitMsg,
        allowOverwrite: true,
      });

      setLastSyncOutcomes([...synced, ...failed]);

      if (clearDraftsOnSync) {
        for (const item of synced) {
          const matching = selectedDrafts.find((d) => d.datasetPath === item.datasetPath);
          if (matching) {
            updateDatasetCache(matching.datasetPath, matching.payload);
            removeLocalDraft(matching.datasetPath);
          }
        }
        setDraftVersion((v) => v + 1);
      }

      if (synced.length > 0) {
        onAudit("Synced Local Changes to GitHub", synced.map((s) => s.repoPath).join(", "));
      }

      setOpIsError(failed.length > 0 && synced.length === 0);
      const summary =
        failed.length === 0
          ? L(
              `Synced ${synced.length} file(s) directly to ${storageOwner}/${storageRepo} (${storageBranch}).`,
              `تمت مزامنة ${synced.length} ملف(ات) بنجاح مع مستودع ${storageOwner}/${storageRepo}.`,
              lang
            )
          : L(
              `Synced ${synced.length} file(s), ${failed.length} failed (${failed[0]?.error || "error"}).`,
              `تمت مزامنة ${synced.length} ملف(ات)، وفشل ${failed.length}.`,
              lang
            );
      setOpStatus(summary);
      onNotify(summary);
    } catch (err) {
      setOpIsError(true);
      setOpStatus(err instanceof Error ? err.message : "Failed to sync local changes.");
    } finally {
      setBusy(false);
    }
  };

  const handlePullFromGitHub = async () => {
    setBusy(true);
    setOpStatus(
      L(
        `Pulling latest datasets from ${storageOwner}/${storageRepo} (${storageBranch})...`,
        `جارٍ سحب أحدث البيانات من ${storageOwner}/${storageRepo}...`,
        lang
      )
    );
    try {
      const pullTargets = [
        { datasetPath: "./data/projects/projects.json", repoPath: "public/data/projects/projects.json" },
        { datasetPath: "./data/journal/articles.json", repoPath: "public/data/journal/articles.json" },
        { datasetPath: "./data/journal/issues.json", repoPath: "public/data/journal/issues.json" },
        { datasetPath: "./data/knowledge/entries.json", repoPath: "public/data/knowledge/entries.json" },
        { datasetPath: "./data/settings/website.json", repoPath: "public/data/settings/website.json" },
      ];

      let pulledCount = 0;
      for (const item of pullTargets) {
        try {
          const res = await fetchJsonFromGitHubRepo({
            token: githubToken.trim() || undefined,
            owner: storageOwner,
            repo: storageRepo,
            branch: storageBranch,
            repoPath: item.repoPath,
          });
          updateDatasetCache(item.datasetPath, res.data);
          removeLocalDraft(item.datasetPath);
          pulledCount += 1;
        } catch {
          // Skip missing optional dataset files
        }
      }

      setDraftVersion((v) => v + 1);
      if (pulledCount > 0) {
        await onReloadFromSource?.();
        onAudit("Pulled Datasets from GitHub Repo", `${storageOwner}/${storageRepo} (${pulledCount})`);
        const msg = L(
          `Pulled ${pulledCount} dataset(s) from ${storageOwner}/${storageRepo} into the active hub.`,
          `تم سحب ${pulledCount} ملف(ات) بيانات من ${storageOwner}/${storageRepo} وتحديث المنصة.`,
          lang
        );
        setOpStatus(msg);
        onNotify(msg);
      } else {
        setOpStatus(
          L(
            "No matching dataset JSON files found in that repository/branch.",
            "لم يتم العثور على ملفات بيانات متطابقة في هذا المستودع أو الفرع.",
            lang
          )
        );
      }
    } catch (err) {
      setOpStatus(err instanceof Error ? err.message : "Failed to pull datasets from GitHub.");
    } finally {
      setBusy(false);
    }
  };

  const isTokenUnlocked = Boolean(githubToken.trim());

  return (
    <section
      data-testid="github-repo-storage-panel"
      className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-6"
    >
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold inline-flex items-center gap-2">
          <FolderGit2 className="w-5 h-5 text-[var(--hub-secondary)]" />
          <span>{L("GitHub Repository Storage & Publisher", "التخزين والنشر عبر مستودع GitHub", lang)}</span>
        </h2>
        <p className="text-xs text-[var(--hub-text-muted)] max-w-3xl">
          {L(
            "Connect your GitHub Personal Access Token inside an AES-GCM-256 encrypted browser vault (PBKDF2-SHA-256, 150,000 iterations) to read, edit, write, and upload repository files securely.",
            "اربط رمز الوصول الشخصي من GitHub داخل خزنة مشفرة (AES-GCM-256 + PBKDF2-SHA-256) لقراءة وكتابة وتعديل ورفع الملفات في المستودع بأمان.",
            lang
          )}
        </p>
      </div>

      {/* Repository Target Configuration */}
      <form onSubmit={handleSaveStorageTarget} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="gh-storage-owner" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Repo Owner", "مالك المستودع", lang)}
            </label>
            <input
              id="gh-storage-owner"
              type="text"
              dir="ltr"
              value={storageOwner}
              onChange={(e) => setStorageOwner(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="gh-storage-repo" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Repository Name", "اسم المستودع", lang)}
            </label>
            <input
              id="gh-storage-repo"
              type="text"
              dir="ltr"
              value={storageRepo}
              onChange={(e) => setStorageRepo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="gh-storage-branch" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Target Branch", "الفرع", lang)}
            </label>
            <input
              id="gh-storage-branch"
              type="text"
              dir="ltr"
              value={storageBranch}
              onChange={(e) => setStorageBranch(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="gh-storage-folder" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Storage Folder", "مجلد التخزين", lang)}
            </label>
            <input
              id="gh-storage-folder"
              type="text"
              dir="ltr"
              value={storageFolder}
              onChange={(e) => setStorageFolder(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--hub-subtle)] cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{L("Save Target Config", "حفظ إعدادات المستودع", lang)}</span>
          </button>
        </div>
      </form>

      {/* Encrypted GitHub Personal Token Vault & Connection */}
      <div
        data-testid="github-encrypted-token-vault"
        className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{L("Encrypted GitHub Personal Token Vault", "خزنة رمز GitHub الشخصي المشفرة", lang)}</span>
            </h3>
            <p className="text-xs text-[var(--hub-text-muted)] max-w-2xl">
              {L(
                "Tokens are encrypted client-side using Web Crypto AES-GCM-256 with a random 16-byte salt, 12-byte IV, and 150,000-round PBKDF2-SHA-256 key derivation. Plaintext tokens never touch localStorage or sessionStorage.",
                "يتم تشفير الرمز محلياً عبر AES-GCM-256 واشتقاق مفتاح PBKDF2-SHA-256 بـ 150,000 دورة. لا يُخزن الرمز كنص صريح أبداً.",
                lang
              )}
            </p>
          </div>
          <span
            data-testid="github-token-status-badge"
            className={`px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold inline-flex items-center gap-1.5 ${
              isTokenUnlocked
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : vaultMeta
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)]"
            }`}
          >
            {isTokenUnlocked ? (
              <>
                <Unlock className="w-3 h-3" />
                <span>{L("Unlocked in Memory", "مفتوح في الذاكرة", lang)}</span>
              </>
            ) : vaultMeta ? (
              <>
                <Lock className="w-3 h-3" />
                <span>{L("Encrypted & Locked", "مشفر ومقفل", lang)}</span>
              </>
            ) : (
              <>
                <KeyRound className="w-3 h-3" />
                <span>{L("Not Connected", "غير متصل", lang)}</span>
              </>
            )}
          </span>
        </div>

        {/* Connected / Unlocked State */}
        {isTokenUnlocked && !replaceVaultMode && (
          <div className="rounded-lg border border-emerald-500/30 bg-[var(--hub-bg)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--hub-text)]">
                    {L("Active Token:", "الرمز النشط:", lang)} {maskGitHubToken(githubToken)}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    {vaultMeta ? `${vaultMeta.algorithm} · ${vaultMeta.kdf}` : L("In-Memory Session Only", "جلسة ذاكرة فقط", lang)}
                  </span>
                </div>
                {activeConnection?.ok ? (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      @{activeConnection.username} · {activeConnection.repoFullName} ·{" "}
                      {activeConnection.canRead ? L("Read ✓", "قراءة ✓", lang) : L("No Read", "بدون قراءة", lang)} ·{" "}
                      {activeConnection.canWrite
                        ? L("Write & Upload ✓", "كتابة ورفع ✓", lang)
                        : L("Read-only token", "قراءة فقط", lang)}
                    </span>
                  </div>
                ) : activeConnection?.error ? (
                  <div className="text-[11px] text-amber-700 dark:text-amber-300">{activeConnection.error}</div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ActionButton
                  type="button"
                  variant="secondary"
                  size="xs"
                  data-testid="verify-github-connection-btn"
                  loading={vaultBusy}
                  loadingText={L("Verifying...", "جارٍ التحقق...", lang)}
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={handleVerifyActiveToken}
                >
                  {L("Verify Connection", "التحقق من الاتصال", lang)}
                </ActionButton>
                <button
                  type="button"
                  data-testid="lock-github-token-btn"
                  onClick={handleLockTokenFromMemory}
                  className="px-3 py-1.5 rounded-lg border border-amber-500/40 text-xs font-semibold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{L("Lock Token (Clear Memory)", "قفل الرمز (مسح الذاكرة)", lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReplaceVaultMode(true)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium cursor-pointer"
                >
                  {L("Replace Token", "تغيير الرمز", lang)}
                </button>
                {vaultMeta && (
                  <button
                    type="button"
                    data-testid="delete-github-vault-btn"
                    onClick={handleDeleteVault}
                    className="px-3 py-1.5 rounded-lg border border-red-500/40 text-xs font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{L("Delete Vault", "حذف الخزنة", lang)}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Vault Exists & Locked State */}
        {!isTokenUnlocked && vaultMeta && !replaceVaultMode && (
          <form
            onSubmit={handleUnlockVault}
            data-testid="unlock-github-vault-form"
            className="rounded-lg border border-amber-500/30 bg-[var(--hub-bg)] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span>
                {L("Encrypted Vault:", "الخزنة المشفرة:", lang)} <strong>{vaultMeta.fingerprint}</strong> ·{" "}
                {vaultMeta.owner}/{vaultMeta.repo} ({vaultMeta.branch})
              </span>
              <span className="text-[11px] text-[var(--hub-text-muted)]">
                {vaultMeta.algorithm} · {vaultMeta.iterations.toLocaleString()} PBKDF2
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2.5 items-center">
              <div className="relative">
                <input
                  id="gh-unlock-passphrase"
                  ref={unlockInputRef}
                  data-testid="unlock-vault-passphrase-input"
                  type={showUnlockPassphrase ? "text" : "password"}
                  autoComplete="off"
                  value={unlockPassphrase}
                  onChange={(e) => setUnlockPassphrase(e.target.value)}
                  placeholder={L("Enter vault encryption passphrase to unlock...", "أدخل عبارة مرور الخزنة لفك التشفير...", lang)}
                  aria-label={L("Vault encryption passphrase", "عبارة مرور الخزنة", lang)}
                  className="w-full ps-3 pe-9 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowUnlockPassphrase((s) => !s)}
                  aria-label={L("Toggle passphrase visibility", "إظهار أو إخفاء عبارة المرور", lang)}
                  className="absolute inset-y-0 end-2 flex items-center text-[var(--hub-text-muted)] cursor-pointer"
                >
                  {showUnlockPassphrase ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <ActionButton
                type="submit"
                variant="secondary"
                size="sm"
                data-testid="unlock-github-vault-btn"
                loading={vaultBusy}
                loadingText={L("Unlocking...", "جارٍ الفتح...", lang)}
                icon={<Unlock className="w-3.5 h-3.5" />}
                className="!bg-[var(--hub-secondary)] !text-white !border-transparent hover:opacity-92"
              >
                {L("Unlock & Connect GitHub", "فك التشفير والاتصال", lang)}
              </ActionButton>
              <button
                type="button"
                data-testid="delete-github-vault-btn"
                onClick={handleDeleteVault}
                className="px-3 py-2 rounded-lg border border-red-500/40 text-xs font-semibold text-red-600 dark:text-red-400 cursor-pointer"
              >
                {L("Delete Vault", "حذف الخزنة", lang)}
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setReplaceVaultMode(true)}
                className="text-[11px] font-semibold text-[var(--hub-secondary)] hover:underline cursor-pointer"
              >
                {L("Encrypt & Save a Different GitHub Token →", "تشفير وحفظ رمز GitHub جديد ←", lang)}
              </button>
            </div>
          </form>
        )}

        {/* Create / Replace Encrypted Vault State */}
        {((!isTokenUnlocked && !vaultMeta) || replaceVaultMode) && (
          <form
            onSubmit={handleEncryptSaveAndConnect}
            data-testid="create-github-vault-form"
            className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="gh-session-pat" className="text-xs font-semibold text-[var(--hub-text-muted)] flex items-center gap-1.5 mb-1">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{L("GitHub Personal Access Token (PAT)", "رمز الوصول الشخصي من GitHub (PAT)", lang)}</span>
                </label>
                <div className="relative">
                  <input
                    id="gh-session-pat"
                    ref={patInputRef}
                    data-testid="github-pat-input"
                    type={showPatInput ? "text" : "password"}
                    dir="ltr"
                    autoComplete="off"
                    value={patInput}
                    onChange={(e) => {
                      setOpIsError(false);
                      setVaultFeedback(null);
                      setPatInput(e.target.value);
                    }}
                    placeholder="github_pat_... or ghp_... (Contents: Read & write)"
                    className="w-full ps-3 pe-9 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPatInput((s) => !s)}
                    aria-label={L("Toggle token visibility", "إظهار أو إخفاء الرمز", lang)}
                    className="absolute inset-y-0 end-2 flex items-center text-[var(--hub-text-muted)] cursor-pointer"
                  >
                    {showPatInput ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="gh-vault-passphrase" className="text-xs font-semibold text-[var(--hub-text-muted)] flex items-center gap-1.5 mb-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{L("Vault Encryption Passphrase (min 8 chars)", "عبارة مرور التشفير (8 أحرف على الأقل)", lang)}</span>
                </label>
                <div className="relative">
                  <input
                    id="gh-vault-passphrase"
                    data-testid="github-vault-passphrase-input"
                    type={showVaultPassphrase ? "text" : "password"}
                    autoComplete="new-password"
                    value={vaultPassphrase}
                    onChange={(e) => {
                      setVaultFeedback(null);
                      setVaultPassphrase(e.target.value);
                    }}
                    placeholder={L("Passphrase used to encrypt PAT with AES-256-GCM", "عبارة مرور لتشفير الرمز بـ AES-256-GCM", lang)}
                    className="w-full ps-3 pe-9 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowVaultPassphrase((s) => !s)}
                    aria-label={L("Toggle encryption passphrase visibility", "إظهار أو إخفاء عبارة المرور", lang)}
                    className="absolute inset-y-0 end-2 flex items-center text-[var(--hub-text-muted)] cursor-pointer"
                  >
                    {showVaultPassphrase ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <ActionButton
                type="submit"
                variant="primary"
                size="sm"
                data-testid="encrypt-save-pat-btn"
                loading={vaultBusy}
                loadingText={L("Encrypting...", "جارٍ التشفير...", lang)}
                icon={<ShieldCheck className="w-3.5 h-3.5" />}
              >
                {L("Encrypt, Save & Connect", "تشفير وحفظ واتصال", lang)}
              </ActionButton>
              <ActionButton
                type="button"
                variant="secondary"
                size="sm"
                data-testid="connect-session-only-pat-btn"
                loading={vaultBusy}
                loadingText={L("Connecting...", "جارٍ الاتصال...", lang)}
                icon={<KeyRound className="w-3.5 h-3.5" />}
                onClick={handleConnectSessionOnly}
              >
                {L("Connect Session Only (In-Memory)", "اتصال للجلسة الحالية فقط", lang)}
              </ActionButton>
              {replaceVaultMode && (
                <button
                  type="button"
                  onClick={() => setReplaceVaultMode(false)}
                  className="px-3 py-2 rounded-lg text-xs text-[var(--hub-text-muted)] underline cursor-pointer"
                >
                  {L("Cancel", "إلغاء", lang)}
                </button>
              )}
            </div>
          </form>
        )}

        {vaultFeedback && (
          <div
            data-testid="github-vault-feedback"
            className={`rounded-lg border px-3 py-2 text-xs font-mono ${
              vaultFeedback.ok
                ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                : "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
            }`}
          >
            {vaultFeedback.message}
          </div>
        )}
      </div>

      {/* Repository File Reader & Writer */}
      <div
        data-testid="github-file-rw-panel"
        className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3"
      >
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
            <FileCode2 className="w-4 h-4 text-[var(--hub-secondary)]" />
            <span>{L("Read, Edit & Write Repository Files", "قراءة وتعديل وكتابة ملفات المستودع", lang)}</span>
          </h3>
          <p className="text-xs text-[var(--hub-text-muted)]">
            {L(
              "Read any file from your connected GitHub repository, inspect or edit its UTF-8 content, and commit updates directly to the branch.",
              "اقرأ أي ملف من مستودع GitHub المتصل وعدّل محتواه واحفظ التعديلات مباشرة على الفرع.",
              lang
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-center">
          <input
            type="text"
            dir="ltr"
            data-testid="github-rw-path-input"
            value={rwFilePath}
            onChange={(e) => setRwFilePath(e.target.value)}
            placeholder="public/data/settings/website.json or README.md"
            aria-label={L("Repository file path", "مسار الملف في المستودع", lang)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
          />
          <ActionButton
            type="button"
            variant="secondary"
            size="sm"
            data-testid="github-rw-read-btn"
            loading={rwBusy}
            loadingText={L("Reading...", "جارٍ القراءة...", lang)}
            icon={<FilePenLine className="w-3.5 h-3.5" />}
            onClick={() => handleReadRepoFile()}
          >
            {L("Read File", "قراءة الملف", lang)}
          </ActionButton>
        </div>

        <form onSubmit={handleWriteRepoFile} className="space-y-2.5">
          {rwLoadedFile && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--hub-text-muted)]">
              <span>
                {rwLoadedFile.path} · SHA: {rwLoadedFile.sha.slice(0, 10) || "new"} · {formatBytesCompact(rwLoadedFile.size)}
              </span>
              <div className="flex items-center gap-3">
                {rwLoadedFile.downloadUrl && (
                  <a
                    href={rwLoadedFile.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--hub-secondary)] hover:underline"
                  >
                    <span>{L("Raw", "المصدر", lang)}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {rwLoadedFile.htmlUrl && (
                  <a
                    href={rwLoadedFile.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--hub-secondary)] hover:underline"
                  >
                    <span>{L("GitHub", "عرض", lang)}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          <textarea
            rows={7}
            dir="ltr"
            data-testid="github-rw-content-textarea"
            value={rwEditorText}
            onChange={(e) => setRwEditorText(e.target.value)}
            placeholder={L(
              "Click 'Read File' to load existing contents, or write new text/JSON/Markdown to commit...",
              "اضغط 'قراءة الملف' لتحميل المحتوى، أو اكتب محتوى جديداً لحفظه في المستودع...",
              lang
            )}
            aria-label={L("Repository file contents", "محتوى الملف", lang)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono leading-relaxed"
          />

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2.5 items-center">
            <input
              type="text"
              value={rwCommitMsg}
              onChange={(e) => setRwCommitMsg(e.target.value)}
              placeholder={L("Commit message", "رسالة الحفظ", lang)}
              aria-label={L("File commit message", "رسالة حفظ الملف", lang)}
              className="px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            />
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={rwAllowOverwrite}
                onChange={(e) => setRwAllowOverwrite(e.target.checked)}
              />
              <span>{L("Overwrite if exists", "استبدال إذا كان موجوداً", lang)}</span>
            </label>
            <ActionButton
              type="submit"
              variant="secondary"
              size="sm"
              data-testid="github-rw-write-btn"
              loading={rwBusy}
              loadingText={L("Committing...", "جارٍ الحفظ...", lang)}
              icon={<GitCommitHorizontal className="w-3.5 h-3.5" />}
              className="!bg-[var(--hub-secondary)] !text-white !border-transparent hover:opacity-92"
            >
              {L("Write / Commit File", "كتابة وحفظ الملف", lang)}
            </ActionButton>
          </div>
        </form>

        {rwFeedback && (
          <div
            data-testid="github-rw-feedback"
            className={`rounded-lg border px-3 py-2 text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
              rwFeedback.ok
                ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                : "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
            }`}
          >
            <span>{rwFeedback.message}</span>
            {rwFeedback.htmlUrl && (
              <a
                href={rwFeedback.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline font-semibold"
              >
                <span>{L("View on GitHub", "عرض على GitHub", lang)}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Pending Local Changes & Direct GitHub Repository Sync */}
      <div
        data-testid="github-local-sync-panel"
        className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
              <GitCommitHorizontal className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>
                {L(
                  "Sync Local Changes & Project Updates to GitHub",
                  "مزامنة التعديلات المحلية وتحديثات المشاريع إلى GitHub",
                  lang
                )}
              </span>
            </h3>
            <p className="text-xs text-[var(--hub-text-muted)]">
              {L(
                "Commit local edits (projects, articles, settings) directly to your configured GitHub repository as a persistent storage backend.",
                "ارفع التعديلات المحلية (المشاريع، المقالات، الإعدادات) مباشرة لمستودع GitHub كقاعدة تخزين دائمة.",
                lang
              )}
            </p>
          </div>
          <ActionButton
            type="button"
            variant="secondary"
            size="xs"
            data-testid="pull-github-datasets-btn"
            loading={busy}
            loadingText={L("Pulling...", "جارٍ السحب...", lang)}
            icon={<CloudDownload className="w-3.5 h-3.5" />}
            onClick={handlePullFromGitHub}
          >
            {L("Pull Latest from Repo", "سحب أحدث البيانات من المستودع", lang)}
          </ActionButton>
        </div>

        {pendingDrafts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--hub-border)] bg-[var(--hub-bg)] px-3.5 py-3 text-xs text-[var(--hub-text-muted)]">
            {L(
              "All local drafts are clean — edit a project, article, or setting to queue changes for GitHub commit.",
              "لا توجد تعديلات محلية معلقة حالياً — عدّل مشروعاً أو مقالاً لإدراجه في المزامنة.",
              lang
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <ul className="divide-y divide-[var(--hub-border)] border border-[var(--hub-border)] rounded-lg overflow-hidden bg-[var(--hub-bg)]">
              {pendingDrafts.map((draft) => {
                const checked = !deselectedPaths.includes(draft.datasetPath);
                return (
                  <li key={draft.datasetPath} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDraftSelection(draft.datasetPath)}
                      />
                      <span className="font-mono font-semibold truncate">{draft.repoPath}</span>
                    </label>
                    <div className="text-[11px] font-mono text-[var(--hub-text-muted)] flex items-center gap-2">
                      {draft.itemCount !== null && (
                        <span>
                          {draft.itemCount} {L("items", "عناصر", lang)}
                        </span>
                      )}
                      <span>{formatBytesCompact(draft.sizeBytes)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2.5 items-center">
              <input
                type="text"
                value={syncCommitMsg}
                onChange={(e) => setSyncCommitMsg(e.target.value)}
                placeholder={L("Commit message prefix", "رسالة الحفظ (Commit)", lang)}
                aria-label={L("GitHub sync commit message", "رسالة الحفظ في GitHub", lang)}
                className="px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
              />
              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearDraftsOnSync}
                  onChange={(e) => setClearDraftsOnSync(e.target.checked)}
                />
                <span>{L("Clear local drafts after sync", "مسح المسودات المحلية بعد الرفع", lang)}</span>
              </label>
            </div>

            {!confirmSyncPending ? (
              <ActionButton
                type="button"
                variant="secondary"
                size="sm"
                data-testid="sync-local-changes-btn"
                loading={busy}
                disabled={selectedDrafts.length === 0}
                loadingText={L("Syncing...", "جارٍ المزامنة...", lang)}
                icon={<GitCommitHorizontal className="w-4 h-4" />}
                onClick={() => {
                  if (!githubToken.trim()) {
                    handleSyncSelectedDrafts();
                    return;
                  }
                  setConfirmSyncPending(true);
                }}
                className="!bg-[var(--hub-secondary)] !text-white !border-transparent hover:opacity-92"
              >
                {L(
                  `Sync ${selectedDrafts.length} Change(s) to ${storageOwner}/${storageRepo}`,
                  `مزامنة ${selectedDrafts.length} تعديل(ات) إلى ${storageOwner}/${storageRepo}`,
                  lang
                )}
              </ActionButton>
            ) : (
              <div
                role="dialog"
                aria-label={L("Confirm GitHub repository commit", "تأكيد الدفع إلى مستودع GitHub", lang)}
                data-testid="github-sync-confirm-dialog"
                className="rounded-lg border border-[var(--hub-secondary)]/40 bg-[var(--hub-bg)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium">
                  {L(
                    `Commit ${selectedDrafts.length} dataset file(s) to ${storageOwner}/${storageRepo} (${storageBranch})?`,
                    `تأكيد رفع ${selectedDrafts.length} ملف(ات) بيانات إلى ${storageOwner}/${storageRepo}؟`,
                    lang
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="confirm-github-sync-btn"
                    onClick={handleSyncSelectedDrafts}
                    className="px-3 py-1.5 rounded-md bg-[var(--hub-secondary)] text-white font-semibold cursor-pointer"
                  >
                    {L("Confirm & Push", "تأكيد ورفع", lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSyncPending(false)}
                    className="px-3 py-1.5 rounded-md border border-[var(--hub-border)] cursor-pointer"
                  >
                    {L("Cancel", "إلغاء", lang)}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {lastSyncOutcomes.length > 0 && (
          <ul className="space-y-1 text-xs font-mono">
            {lastSyncOutcomes.map((o) => (
              <li
                key={o.repoPath}
                className={o.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}
              >
                {o.ok ? "✓" : "✕"} {o.repoPath}{" "}
                {o.htmlUrl && (
                  <a href={o.htmlUrl} target="_blank" rel="noopener noreferrer" className="underline ms-1">
                    {L("View commit file", "عرض في GitHub", lang)}
                  </a>
                )}
                {o.error ? ` — ${o.error}` : ""}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions: Upload Files, Browse Folder, Publish Dataset JSON */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-[var(--hub-border)]">
        <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3">
          <h3 className="text-sm font-semibold">{L("Upload Assets to Repo Folder", "رفع ملفات إلى مجلد المستودع", lang)}</h3>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={allowOverwrite}
              onChange={(e) => setAllowOverwrite(e.target.checked)}
            />
            <span>{L("Allow overwriting files with matching names", "السماح باستبدال الملفات ذات الأسماء المتطابقة", lang)}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              ref={uploadInputRef}
              type="file"
              multiple
              onChange={(e) => {
                handleUploadFiles(e.target.files);
                e.target.value = "";
              }}
              aria-label={L("Select files to push to GitHub", "اختر ملفات للرفع إلى GitHub", lang)}
              className="sr-only"
            />
            <ActionButton
              type="button"
              variant="primary"
              size="sm"
              loading={busy}
              loadingText={L("Uploading...", "جارٍ الرفع...", lang)}
              icon={<UploadCloud className="w-3.5 h-3.5" />}
              onClick={() => uploadInputRef.current?.click()}
            >
              {L("Upload Files to Repo", "رفع ملفات للمستودع", lang)}
            </ActionButton>
            <ActionButton
              type="button"
              variant="secondary"
              size="sm"
              loading={busy}
              loadingText={L("Loading...", "جارٍ الاستعراض...", lang)}
              icon={<FolderSearch className="w-3.5 h-3.5" />}
              onClick={handleBrowseFolder}
            >
              {L("Browse Repo Folder", "استعراض المجلد", lang)}
            </ActionButton>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3">
          <h3 className="text-sm font-semibold">{L("Push Dataset JSON to Repository", "نشر ملف بيانات JSON مباشرة للمستودع", lang)}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDatasetId}
              onChange={(e) => setSelectedDatasetId(e.target.value)}
              aria-label={L("Select dataset to publish", "اختيار ملف البيانات للنشر", lang)}
              className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            >
              {DATASET_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.folder}/{t.fileName}
                </option>
              ))}
            </select>
            <ActionButton
              type="button"
              variant="secondary"
              size="sm"
              loading={busy}
              loadingText={L("Pushing...", "جارٍ الدفع...", lang)}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={handlePushDataset}
              className="!bg-[var(--hub-secondary)] !text-white !border-transparent hover:opacity-92"
            >
              {L("Push JSON Update", "دفع التحديث", lang)}
            </ActionButton>
          </div>
        </div>
      </div>

      {opStatus && (
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-mono flex items-center gap-2 ${
            opIsError
              ? "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
              : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-secondary)]"
          }`}
        >
          {busy && <LoadingSpinner size="sm" inline />}
          <span>{opStatus}</span>
        </div>
      )}

      {/* GitHub Releases Publisher & History */}
      <div
        data-testid="github-releases-panel"
        className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold inline-flex items-center gap-1.5">
              <Rocket className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>{L("Publish Releases to GitHub", "نشر الإصدارات إلى GitHub Releases", lang)}</span>
            </h3>
            <p className="text-xs text-[var(--hub-text-muted)]">
              {L(
                "Tag semantic versions, generate structured changelogs from your projects and articles, and publish GitHub Releases directly to your repository.",
                "إنشاء وسوم الإصدارات وتوليد سجل التغييرات تلقائياً ونشر الإصدارات مباشرة على مستودع GitHub.",
                lang
              )}
            </p>
          </div>
          <button
            type="button"
            data-testid="load-github-releases-btn"
            disabled={releaseBusy}
            onClick={async () => {
              setReleaseBusy(true);
              setReleaseFeedback(null);
              try {
                const items = await listGitHubReleases({
                  token: githubToken.trim() || undefined,
                  owner: storageOwner,
                  repo: storageRepo,
                });
                setReleasesList(items);
                setHasLoadedReleases(true);
              } catch (err) {
                setReleaseFeedback({
                  ok: false,
                  message: err instanceof Error ? err.message : "Failed to fetch releases.",
                });
              } finally {
                setReleaseBusy(false);
              }
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${releaseBusy ? "animate-spin" : ""}`} />
            <span>{L("Fetch Releases", "جلب الإصدارات", lang)}</span>
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!githubToken.trim()) {
              const msg = L(
                "Unlock your encrypted GitHub Token Vault (contents:write) above before publishing a GitHub Release.",
                "افتح خزنة رمز GitHub المشفرة بالأعلى قبل نشر الإصدار.",
                lang
              );
              setReleaseFeedback({ ok: false, message: msg });
              promptForPat(msg);
              return;
            }
            setReleaseBusy(true);
            setReleaseFeedback(null);
            try {
              const created = await createGitHubRelease({
                token: githubToken.trim(),
                owner: storageOwner,
                repo: storageRepo,
                tagName: releaseTag.trim(),
                name: releaseTitle.trim() || releaseTag.trim(),
                body: releaseBody,
                targetCommitish: storageBranch.trim() || "main",
                draft: releaseDraft,
                prerelease: releasePrerelease,
                generateReleaseNotes: releaseAutoNotes,
              });
              setReleasesList((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
              setHasLoadedReleases(true);
              onAudit("Published GitHub Release", `${storageOwner}/${storageRepo}@${created.tagName}`);
              const okMsg = L(
                `Published release ${created.tagName} to ${storageOwner}/${storageRepo}.`,
                `تم نشر الإصدار ${created.tagName} بنجاح إلى ${storageOwner}/${storageRepo}.`,
                lang
              );
              setReleaseFeedback({ ok: true, message: okMsg, htmlUrl: created.htmlUrl });
              onNotify(okMsg);
            } catch (err) {
              const msg = err instanceof Error ? err.message : "Failed to create release.";
              setReleaseFeedback({ ok: false, message: msg });
              onNotify(msg);
            } finally {
              setReleaseBusy(false);
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto] gap-2.5 items-end">
            <div>
              <label htmlFor="gh-release-tag" className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Release Tag", "وسم الإصدار", lang)}
              </label>
              <input
                id="gh-release-tag"
                data-testid="gh-release-tag-input"
                type="text"
                dir="ltr"
                required
                value={releaseTag}
                onChange={(e) => setReleaseTag(e.target.value)}
                placeholder="v1.0.1"
                className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
              />
            </div>
            <div>
              <label htmlFor="gh-release-title" className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Release Title", "عنوان الإصدار", lang)}
              </label>
              <input
                id="gh-release-title"
                data-testid="gh-release-title-input"
                type="text"
                value={releaseTitle}
                onChange={(e) => setReleaseTitle(e.target.value)}
                placeholder="v1.0.1 — Feature & SEO Update"
                className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
              />
            </div>
            <button
              type="button"
              data-testid="gh-release-auto-changelog-btn"
              onClick={() => setReleaseBody(generateReleaseChangelog(data, releaseTag))}
              className="h-9 px-3 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
              <span>{L("Auto Changelog", "توليد التغييرات", lang)}</span>
            </button>
          </div>

          <textarea
            rows={5}
            data-testid="gh-release-body-textarea"
            value={releaseBody}
            onChange={(e) => setReleaseBody(e.target.value)}
            aria-label={L("Release notes markdown", "ملاحظات الإصدار", lang)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={releaseDraft}
                  onChange={(e) => setReleaseDraft(e.target.checked)}
                />
                <span>{L("Save as Draft", "حفظ كمسودة", lang)}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={releasePrerelease}
                  onChange={(e) => setReleasePrerelease(e.target.checked)}
                />
                <span>{L("Pre-release", "إصدار تجريبي", lang)}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={releaseAutoNotes}
                  onChange={(e) => setReleaseAutoNotes(e.target.checked)}
                />
                <span>{L("Append GitHub auto-notes", "دمج ملاحظات GitHub التلقائية", lang)}</span>
              </label>
            </div>

            <ActionButton
              type="submit"
              variant="terminal-primary"
              size="sm"
              data-testid="publish-github-release-btn"
              loading={releaseBusy}
              loadingText={L("Publishing...", "جارٍ النشر...", lang)}
              icon={<Tag className="w-3.5 h-3.5" />}
            >
              {L(`Publish Release to ${storageOwner}/${storageRepo}`, `نشر الإصدار إلى ${storageOwner}/${storageRepo}`, lang)}
            </ActionButton>
          </div>
        </form>

        {releaseFeedback && (
          <div
            data-testid="github-release-feedback"
            className={`rounded-lg border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
              releaseFeedback.ok
                ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                : "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
            }`}
          >
            <span>{releaseFeedback.message}</span>
            {releaseFeedback.htmlUrl && (
              <a
                href={releaseFeedback.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline font-semibold"
              >
                <span>{L("View Release", "عرض الإصدار", lang)}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {hasLoadedReleases && (
          <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
            <div className="text-xs font-mono text-[var(--hub-text-muted)]">
              {storageOwner}/{storageRepo} {L("Releases", "الإصدارات", lang)} ({releasesList.length})
            </div>
            {releasesList.length === 0 ? (
              <p className="text-xs text-[var(--hub-text-muted)]">
                {L("No releases found on this repository yet.", "لا توجد إصدارات منشورة في هذا المستودع بعد.", lang)}
              </p>
            ) : (
              <ul className="divide-y divide-[var(--hub-border)] border border-[var(--hub-border)] rounded-lg overflow-hidden bg-[var(--hub-bg)]">
                {releasesList.map((rel) => (
                  <li key={rel.id} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold flex items-center gap-2">
                        <span className="font-mono text-[var(--hub-secondary)]">{rel.tagName}</span>
                        <span className="truncate">{rel.name}</span>
                        {rel.draft && <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">Draft</span>}
                        {rel.prerelease && <span className="text-[10px] font-mono text-[var(--hub-secondary)]">Pre-release</span>}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                        {rel.targetCommitish} · {rel.publishedAt.slice(0, 10)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={rel.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded border border-[var(--hub-border)] inline-flex items-center gap-1 hover:border-[var(--hub-secondary)]"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {githubToken.trim() && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteGitHubRelease({
                                token: githubToken.trim(),
                                owner: storageOwner,
                                repo: storageRepo,
                                releaseId: rel.id,
                              });
                              setReleasesList((prev) => prev.filter((x) => x.id !== rel.id));
                              onAudit("Deleted GitHub Release", rel.tagName);
                            } catch (err) {
                              onNotify(err instanceof Error ? err.message : "Delete failed.");
                            }
                          }}
                          aria-label={L(`Delete release ${rel.tagName}`, `حذف الإصدار ${rel.tagName}`, lang)}
                          className="p-1.5 rounded border border-red-500/40 text-red-600 dark:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Browsed Files List */}
      {hasLoadedEntries && (
        <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
          <div className="text-xs font-semibold text-[var(--hub-text-muted)] font-mono">
            {storageOwner}/{storageRepo}/{storageFolder} ({entries.length})
          </div>
          {entries.length > 0 && (
            <ul className="divide-y divide-[var(--hub-border)] border border-[var(--hub-border)] rounded-xl overflow-hidden">
              {entries.map((entry) => (
                <li key={entry.path} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs bg-[var(--hub-bg)]">
                  <div className="min-w-0">
                    <div className="font-mono font-semibold truncate">{entry.path}</div>
                    <div className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                      {entry.type} {entry.size > 0 ? `· ${formatBytesCompact(entry.size)}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {entry.type === "file" && (
                      <button
                        type="button"
                        onClick={() => handleReadRepoFile(entry.path)}
                        className="px-2.5 py-1 rounded border border-[var(--hub-border)] inline-flex items-center gap-1 hover:border-[var(--hub-secondary)] cursor-pointer"
                      >
                        <FilePenLine className="w-3 h-3" />
                        <span>{L("Read / Edit", "قراءة / تعديل", lang)}</span>
                      </button>
                    )}
                    {entry.downloadUrl && (
                      <a
                        href={entry.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded border border-[var(--hub-border)] inline-flex items-center gap-1 hover:text-[var(--hub-secondary)]"
                      >
                        <span>{L("Raw", "عرض", lang)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {entry.type === "file" && (
                      deleteConfirmPath === entry.path ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(entry)}
                            className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold cursor-pointer"
                          >
                            {L("Confirm Delete", "تأكيد الحذف", lang)}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmPath(null)}
                            className="px-2 py-1 rounded border border-[var(--hub-border)] cursor-pointer"
                          >
                            {L("Cancel", "إلغاء", lang)}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmPath(entry.path)}
                          aria-label={L(`Delete ${entry.name}`, `حذف ${entry.name}`, lang)}
                          className="p-1.5 rounded border border-red-500/40 text-red-600 dark:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};

