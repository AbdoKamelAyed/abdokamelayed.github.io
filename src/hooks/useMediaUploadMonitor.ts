import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lang, MediaAssetRecord } from "../types/hub";
import {
  verifyGitHubTokenConnection,
  type GitHubConnectionVerification,
} from "../services/githubStorageService";
import {
  getCurrentGoogleUser,
  getGoogleDriveAccessToken,
  listGoogleDriveFiles,
} from "../services/googleDriveService";
import {
  buildMediaUploadStatusSnapshot,
  type MediaServiceUploadJob,
  type MediaUploadServiceId,
  type MediaUploadStatusSnapshot,
} from "../utils/mediaUploadStatus";
import { getEncryptedTokenVaultMeta, type TokenVaultMetadata } from "../utils/tokenVault";
import { useNetworkStatus } from "./useNetworkStatus";
import { TOKEN_VAULT_UPDATED_EVENT } from "./usePlatformConnectionStatus";

export const CONTINUOUS_MEDIA_CHECK_INTERVAL_SECONDS = 15;

export function useMediaUploadMonitor(params: {
  lang: Lang;
  mediaAssets: MediaAssetRecord[];
  githubToken: string;
  githubTarget: { owner: string; repo: string; branch: string; folder: string };
  driveConnected: boolean;
  driveEmail?: string | null;
}) {
  const {
    lang,
    mediaAssets,
    githubToken,
    githubTarget,
    driveConnected,
    driveEmail,
  } = params;
  const { isOnline } = useNetworkStatus();

  const [indexedDbAvailable, setIndexedDbAvailable] = useState<boolean>(
    () => typeof globalThis.indexedDB !== "undefined"
  );
  const [vaultMeta, setVaultMeta] = useState<TokenVaultMetadata | null>(() =>
    getEncryptedTokenVaultMeta()
  );
  const [githubConnection, setGithubConnection] =
    useState<GitHubConnectionVerification | null>(null);
  const [driveProbeOk, setDriveProbeOk] = useState<boolean | null>(null);
  const [driveProbeError, setDriveProbeError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [autoCheckEnabled, setAutoCheckEnabled] = useState(true);
  const [nextCheckInSeconds, setNextCheckInSeconds] = useState(
    CONTINUOUS_MEDIA_CHECK_INTERVAL_SECONDS
  );
  const [lastCheckedAt, setLastCheckedAt] = useState<string | undefined>(undefined);
  const [jobs, setJobs] = useState<
    Partial<Record<MediaUploadServiceId, MediaServiceUploadJob>>
  >({});

  const mountedRef = useRef(true);
  const checkingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const syncVault = () => {
      if (mountedRef.current) setVaultMeta(getEncryptedTokenVaultMeta());
    };
    syncVault();
    window.addEventListener(TOKEN_VAULT_UPDATED_EVENT, syncVault);
    window.addEventListener("storage", syncVault);
    return () => {
      window.removeEventListener(TOKEN_VAULT_UPDATED_EVENT, syncVault);
      window.removeEventListener("storage", syncVault);
    };
  }, [githubToken]);

  const runServiceChecks = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    if (mountedRef.current) setChecking(true);

    try {
      const idbOk = typeof globalThis.indexedDB !== "undefined";
      const nextVault = getEncryptedTokenVaultMeta();
      const driveToken = await getGoogleDriveAccessToken();
      const activeDriveUser = getCurrentGoogleUser();

      if (mountedRef.current) {
        setIndexedDbAvailable(idbOk);
        setVaultMeta(nextVault);
      }

      // Parallel check of remote services when online
      const tasks: Promise<void>[] = [];

      if (isOnline && githubToken.trim()) {
        tasks.push(
          verifyGitHubTokenConnection({
            token: githubToken.trim(),
            owner: githubTarget.owner,
            repo: githubTarget.repo,
            branch: githubTarget.branch,
          })
            .then((res) => {
              if (mountedRef.current) setGithubConnection(res);
            })
            .catch(() => {
              if (mountedRef.current) {
                setGithubConnection({
                  ok: false,
                  username: "",
                  repoFullName: `${githubTarget.owner}/${githubTarget.repo}`,
                  defaultBranch: githubTarget.branch,
                  canRead: false,
                  canWrite: false,
                  isAdmin: false,
                  scopes: [],
                  verifiedAt: new Date().toISOString(),
                  error: "Network error checking GitHub repository.",
                });
              }
            })
        );
      } else if (!githubToken.trim() && mountedRef.current) {
        setGithubConnection(null);
      }

      if (isOnline && driveToken && (driveConnected || activeDriveUser)) {
        tasks.push(
          listGoogleDriveFiles({ accessToken: driveToken, pageSize: 1 })
            .then(() => {
              if (mountedRef.current) {
                setDriveProbeOk(true);
                setDriveProbeError(null);
              }
            })
            .catch((err) => {
              if (mountedRef.current) {
                setDriveProbeOk(false);
                setDriveProbeError(
                  err instanceof Error ? err.message : "Google Drive API check failed."
                );
              }
            })
        );
      } else if (mountedRef.current) {
        setDriveProbeOk(null);
        setDriveProbeError(null);
      }

      await Promise.all(tasks);

      if (mountedRef.current) {
        setLastCheckedAt(new Date().toISOString());
        setNextCheckInSeconds(CONTINUOUS_MEDIA_CHECK_INTERVAL_SECONDS);
      }
    } finally {
      checkingRef.current = false;
      if (mountedRef.current) setChecking(false);
    }
  }, [
    isOnline,
    githubToken,
    githubTarget.owner,
    githubTarget.repo,
    githubTarget.branch,
    driveConnected,
  ]);

  // Initial check + re-check when connection parameters change
  useEffect(() => {
    runServiceChecks();
  }, [runServiceChecks]);

  // Continuous 1s countdown + 15s automatic polling check
  useEffect(() => {
    if (!autoCheckEnabled) return;
    const ticker = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      setNextCheckInSeconds((prev) => {
        if (prev <= 1) {
          runServiceChecks();
          return CONTINUOUS_MEDIA_CHECK_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(ticker);
  }, [autoCheckEnabled, runServiceChecks]);

  const startServiceJob = useCallback(
    (serviceId: MediaUploadServiceId, opts: { fileName: string; stage: string; totalCount?: number }) => {
      setJobs((prev) => ({
        ...prev,
        [serviceId]: {
          ...prev[serviceId],
          active: true,
          fileName: opts.fileName,
          stage: opts.stage,
          completedCount: 0,
          totalCount: opts.totalCount ?? 1,
          lastError: undefined,
        },
      }));
    },
    []
  );

  const updateServiceJob = useCallback(
    (
      serviceId: MediaUploadServiceId,
      patch: { fileName?: string; stage?: string; completedCount?: number; totalCount?: number }
    ) => {
      setJobs((prev) => ({
        ...prev,
        [serviceId]: {
          ...(prev[serviceId] || { active: true }),
          active: true,
          ...patch,
        },
      }));
    },
    []
  );

  const completeServiceJob = useCallback(
    (serviceId: MediaUploadServiceId, lastUploadedFile: string) => {
      setJobs((prev) => ({
        ...prev,
        [serviceId]: {
          active: false,
          lastUploadedFile,
          lastUploadedAt: new Date().toISOString(),
          lastError: undefined,
        },
      }));
      // Run an immediate follow-up verification check after upload completes
      void runServiceChecks();
    },
    [runServiceChecks]
  );

  const failServiceJob = useCallback((serviceId: MediaUploadServiceId, errorMsg: string) => {
    setJobs((prev) => ({
      ...prev,
      [serviceId]: {
        ...(prev[serviceId] || { active: false }),
        active: false,
        lastError: errorMsg,
      },
    }));
  }, []);

  const snapshot: MediaUploadStatusSnapshot = useMemo(
    () =>
      buildMediaUploadStatusSnapshot(
        {
          isOnline,
          indexedDbAvailable,
          mediaAssets,
          githubToken,
          githubConnection,
          githubVaultMeta: vaultMeta,
          githubTarget,
          driveConnected,
          driveEmail,
          driveProbeOk,
          driveProbeError,
          checking,
          autoCheckEnabled,
          intervalSeconds: CONTINUOUS_MEDIA_CHECK_INTERVAL_SECONDS,
          nextCheckInSeconds,
          lastCheckedAt,
          jobs,
        },
        lang
      ),
    [
      isOnline,
      indexedDbAvailable,
      mediaAssets,
      githubToken,
      githubConnection,
      vaultMeta,
      githubTarget,
      driveConnected,
      driveEmail,
      driveProbeOk,
      driveProbeError,
      checking,
      autoCheckEnabled,
      nextCheckInSeconds,
      lastCheckedAt,
      jobs,
      lang,
    ]
  );

  return {
    snapshot,
    autoCheckEnabled,
    setAutoCheckEnabled,
    runServiceChecks,
    startServiceJob,
    updateServiceJob,
    completeServiceJob,
    failServiceJob,
  };
}
