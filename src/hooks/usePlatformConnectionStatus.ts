import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HubDatasets, Lang } from "../types/hub";
import { getLocalDraftCount, refreshPublicGithubLive } from "../services/dataService";
import {
  verifyGitHubTokenConnection,
  type GitHubConnectionVerification,
} from "../services/githubStorageService";
import {
  getCurrentGoogleUser,
  getGoogleDriveAccessToken,
  initGoogleDriveAuth,
} from "../services/googleDriveService";
import {
  buildPlatformConnectionSummary,
  type PlatformConnectionSummary,
  type PlatformLiveCheckResult,
  type ServiceWorkerCacheState,
} from "../utils/platformConnectionStatus";
import { getEncryptedTokenVaultMeta, type TokenVaultMetadata } from "../utils/tokenVault";
import { useNetworkStatus } from "./useNetworkStatus";

export const TOKEN_VAULT_UPDATED_EVENT = "abdo-token-vault-updated";

async function detectServiceWorkerState(): Promise<ServiceWorkerCacheState> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return "unsupported";
  }
  try {
    if (navigator.serviceWorker.controller) {
      return "active";
    }
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg?.active) return "active";
    if (reg) return "registered";
    return "idle";
  } catch {
    return "idle";
  }
}

export function usePlatformConnectionStatus(params: {
  data: HubDatasets;
  lang: Lang;
  githubToken: string;
  githubConnection: GitHubConnectionVerification | null;
  onChangeGithubConnection?: (conn: GitHubConnectionVerification | null) => void;
}) {
  const { data, lang, githubToken, githubConnection, onChangeGithubConnection } = params;
  const { isOnline } = useNetworkStatus();

  const [swState, setSwState] = useState<ServiceWorkerCacheState>(() =>
    typeof navigator !== "undefined" && !("serviceWorker" in navigator)
      ? "unsupported"
      : typeof navigator !== "undefined" && navigator.serviceWorker?.controller
      ? "active"
      : "idle"
  );
  const [vaultMeta, setVaultMeta] = useState<TokenVaultMetadata | null>(() =>
    getEncryptedTokenVaultMeta()
  );
  const [googleDriveConnected, setGoogleDriveConnected] = useState<boolean>(
    () => Boolean(getGoogleDriveAccessToken() && getCurrentGoogleUser())
  );
  const [googleDriveEmail, setGoogleDriveEmail] = useState<string | null>(
    () => getCurrentGoogleUser()?.email || null
  );
  const [liveCheck, setLiveCheck] = useState<PlatformLiveCheckResult | null>(null);
  const [checking, setChecking] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Detect Service Worker cache readiness
  useEffect(() => {
    let active = true;
    detectServiceWorkerState().then((state) => {
      if (active && mountedRef.current) setSwState(state);
    });
    const onControllerChange = () => {
      detectServiceWorkerState().then((state) => {
        if (active && mountedRef.current) setSwState(state);
      });
    };
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    }
    return () => {
      active = false;
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      }
    };
  }, []);

  // Keep Google Drive auth state live
  useEffect(() => {
    const unsub = initGoogleDriveAuth(
      (user, token) => {
        if (!mountedRef.current) return;
        setGoogleDriveConnected(Boolean(token));
        setGoogleDriveEmail(user?.email || null);
      },
      () => {
        if (!mountedRef.current) return;
        setGoogleDriveConnected(false);
        setGoogleDriveEmail(getCurrentGoogleUser()?.email || null);
      }
    );
    return () => unsub();
  }, []);

  // Keep encrypted token vault metadata synchronized
  useEffect(() => {
    const refreshVaultMeta = () => {
      if (mountedRef.current) {
        setVaultMeta(getEncryptedTokenVaultMeta());
      }
    };
    refreshVaultMeta();
    window.addEventListener(TOKEN_VAULT_UPDATED_EVENT, refreshVaultMeta);
    window.addEventListener("storage", refreshVaultMeta);
    return () => {
      window.removeEventListener(TOKEN_VAULT_UPDATED_EVENT, refreshVaultMeta);
      window.removeEventListener("storage", refreshVaultMeta);
    };
  }, [githubToken, githubConnection]);

  const owner =
    data.githubSyncSettings.storageOwner || data.profileSettings.githubUsername || "AbdoKamelAyed";
  const repo =
    data.githubSyncSettings.storageRepo ||
    `${data.profileSettings.githubUsername || "AbdoKamelAyed"}.github.io`;
  const branch = data.githubSyncSettings.storageBranch || "main";
  const githubUsername = data.githubSyncSettings.username || data.profileSettings.githubUsername || "AbdoKamelAyed";

  const runLiveCheck = useCallback(async () => {
    setChecking(true);
    try {
      const nextSwState = await detectServiceWorkerState();
      const nextVault = getEncryptedTokenVaultMeta();
      const driveUser = getCurrentGoogleUser();
      const driveToken = getGoogleDriveAccessToken();

      if (mountedRef.current) {
        setSwState(nextSwState);
        setVaultMeta(nextVault);
        setGoogleDriveConnected(Boolean(driveToken && driveUser));
        setGoogleDriveEmail(driveUser?.email || null);
      }

      if (!isOnline) {
        if (mountedRef.current) {
          setLiveCheck({
            checkedAt: new Date().toISOString(),
            githubApiOk: false,
            githubApiMessage: lang === "ar" ? "الشبكة غير متصلة حالياً" : "Browser is offline",
            swState: nextSwState,
          });
        }
        return;
      }

      let githubApiOk: boolean | null = null;
      let githubApiMessage = "";

      if (githubToken.trim()) {
        const verified = await verifyGitHubTokenConnection({
          token: githubToken.trim(),
          owner,
          repo,
          branch,
        });
        onChangeGithubConnection?.(verified);
        githubApiOk = verified.ok;
        githubApiMessage = verified.ok
          ? `@${verified.username} · ${verified.repoFullName}`
          : verified.error || "GitHub verification failed";
      } else {
        const pubRes = await refreshPublicGithubLive(githubUsername);
        githubApiOk = pubRes.ok;
        githubApiMessage = pubRes.message;
      }

      if (mountedRef.current) {
        setLiveCheck({
          checkedAt: new Date().toISOString(),
          githubApiOk,
          githubApiMessage,
          swState: nextSwState,
        });
      }
    } finally {
      if (mountedRef.current) {
        setChecking(false);
      }
    }
  }, [
    isOnline,
    lang,
    githubToken,
    owner,
    repo,
    branch,
    githubUsername,
    onChangeGithubConnection,
  ]);

  const summary: PlatformConnectionSummary = useMemo(
    () =>
      buildPlatformConnectionSummary(
        {
          isOnline,
          swState,
          localDraftCount: getLocalDraftCount(),
          githubToken,
          githubConnection,
          githubVaultMeta: vaultMeta,
          githubSyncMeta: data.github.syncMeta,
          githubUsername,
          storageOwner: owner,
          storageRepo: repo,
          liveCheck,
          googleDriveConnected,
          googleDriveEmail,
        },
        lang
      ),
    [
      isOnline,
      swState,
      githubToken,
      githubConnection,
      vaultMeta,
      data.github.syncMeta,
      githubUsername,
      owner,
      repo,
      liveCheck,
      googleDriveConnected,
      googleDriveEmail,
      lang,
    ]
  );

  return {
    summary,
    checking,
    runLiveCheck,
  };
}
