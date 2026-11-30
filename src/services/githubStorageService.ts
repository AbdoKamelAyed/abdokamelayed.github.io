import { validateGitHubTokenFormat } from "../utils/tokenVault";
import type { AdminRole } from "../utils/adminPermissions";

export interface GitHubRepoTarget {
  owner: string;
  repo: string;
  branch: string;
}

export interface GitHubStoredFileEntry {
  name: string;
  path: string;
  sha: string;
  size: number;
  downloadUrl: string;
  htmlUrl: string;
  type: "file" | "dir";
}

export interface GitHubUploadResult {
  path: string;
  sha: string;
  htmlUrl: string;
  rawUrl: string;
}

const SLUG_RE = /^[A-Za-z0-9._-]+$/;
const BRANCH_RE = /^[A-Za-z0-9._/-]+$/;

export function validateGitHubRepoTarget(target: GitHubRepoTarget): {
  valid: boolean;
  error?: string;
} {
  const owner = target.owner.trim();
  const repo = target.repo.trim();
  const branch = target.branch.trim() || "main";

  if (!owner || !SLUG_RE.test(owner)) {
    return { valid: false, error: "Invalid repository owner username." };
  }
  if (!repo || !SLUG_RE.test(repo)) {
    return { valid: false, error: "Invalid repository name." };
  }
  if (!BRANCH_RE.test(branch) || branch.includes("..") || branch.startsWith("/")) {
    return { valid: false, error: "Invalid branch name." };
  }
  return { valid: true };
}

export function sanitizeRepoStoragePath(folder: string, fileName: string): string | null {
  const combined = [folder, fileName]
    .map((part) => part.trim().replace(/^\/+|\/+$/g, ""))
    .filter(Boolean)
    .join("/");

  if (!combined) return null;
  if (combined.includes("\\") || combined.includes("..") || combined.includes("\0")) {
    return null;
  }

  const segments = combined.split("/").filter(Boolean);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === "." || seg === ".." || /[\x00-\x1f<>:"|?*]/.test(seg)) {
      return null;
    }
  }
  return segments.join("/");
}

export function buildGitHubRawUrl(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): string {
  const encodedPath = filePath
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
  return `https://raw.githubusercontent.com/${encodeURIComponent(owner.trim())}/${encodeURIComponent(
    repo.trim()
  )}/${encodeURIComponent(branch.trim() || "main")}/${encodedPath}`;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return arrayBufferToBase64(bytes.buffer);
}

function encodeContentsPath(path: string): string {
  return path
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

export async function getGitHubFileSha(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  path: string;
  fetchImpl?: typeof fetch;
}): Promise<string | null> {
  const fetchFn = params.fetchImpl || fetch;
  const url = `https://api.github.com/repos/${encodeURIComponent(params.owner)}/${encodeURIComponent(
    params.repo
  )}/contents/${encodeContentsPath(params.path)}?ref=${encodeURIComponent(params.branch)}`;
  const res = await fetchFn(url, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${params.token}`,
      Accept: "application/vnd.github+json",
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub lookup failed (${res.status})`);
  }
  const data = (await res.json()) as { sha?: string };
  return data.sha || null;
}

export async function uploadFileToGitHubRepo(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  folder: string;
  fileName: string;
  contentBase64: string;
  commitMessage?: string;
  allowOverwrite?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<GitHubUploadResult> {
  const fetchFn = params.fetchImpl || fetch;
  const targetCheck = validateGitHubRepoTarget({
    owner: params.owner,
    repo: params.repo,
    branch: params.branch,
  });
  if (!targetCheck.valid) {
    throw new Error(targetCheck.error || "Invalid repository target.");
  }

  const cleanPath = sanitizeRepoStoragePath(params.folder, params.fileName);
  if (!cleanPath) {
    throw new Error("Invalid storage folder or filename.");
  }

  const branch = params.branch.trim() || "main";
  const owner = params.owner.trim();
  const repo = params.repo.trim();
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${encodeContentsPath(cleanPath)}`;

  const executePut = async (sha: string | null) =>
    fetchFn(endpoint, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${params.token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: params.commitMessage?.trim() || `Upload ${cleanPath} via Hub Studio`,
        content: params.contentBase64,
        branch,
        ...(sha ? { sha } : {}),
      }),
    });

  const existingSha = await getGitHubFileSha({
    token: params.token,
    owner,
    repo,
    branch,
    path: cleanPath,
    fetchImpl: fetchFn,
  });

  if (existingSha && !params.allowOverwrite) {
    throw new Error(
      `File "${cleanPath}" already exists in the repository. Enable overwrite confirmation to replace it.`
    );
  }

  let res = await executePut(existingSha);

  // Automatic single retry if SHA changed concurrently or was stale (HTTP 409 Conflict)
  if (res.status === 409 && params.allowOverwrite !== false) {
    const freshSha = await getGitHubFileSha({
      token: params.token,
      owner,
      repo,
      branch,
      path: cleanPath,
      fetchImpl: fetchFn,
    });
    res = await executePut(freshSha);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = (errBody as { message?: string }).message || `HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403) {
      throw new Error(`GitHub authorization error (${res.status}): verify token has "Contents: Read & write" for ${owner}/${repo}.`);
    }
    throw new Error(`GitHub upload error (${res.status}): ${msg}`);
  }

  const result = (await res.json()) as {
    content?: { path?: string; sha?: string; html_url?: string; download_url?: string };
  };
  const finalPath = result.content?.path || cleanPath;

  return {
    path: finalPath,
    sha: result.content?.sha || "",
    htmlUrl:
      result.content?.html_url ||
      `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(
        repo
      )}/blob/${encodeURIComponent(branch)}/${finalPath}`,
    rawUrl:
      result.content?.download_url ||
      buildGitHubRawUrl(owner, repo, branch, finalPath),
  };
}

export async function listGitHubRepoFiles(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  folder: string;
}): Promise<GitHubStoredFileEntry[]> {
  const targetCheck = validateGitHubRepoTarget({
    owner: params.owner,
    repo: params.repo,
    branch: params.branch,
  });
  if (!targetCheck.valid) {
    throw new Error(targetCheck.error || "Invalid repository target.");
  }

  const cleanFolder = sanitizeRepoStoragePath(params.folder, "") || "";
  const branch = params.branch.trim() || "main";
  const pathPart = cleanFolder ? `/${encodeContentsPath(cleanFolder)}` : "";
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    params.owner.trim()
  )}/${encodeURIComponent(params.repo.trim())}/contents${pathPart}?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(endpoint, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${params.token}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`Failed to list repository folder (${res.status})`);
  }

  const items = await res.json();
  if (!Array.isArray(items)) return [];

  return items.map((entry: Record<string, unknown>) => ({
    name: String(entry.name || ""),
    path: String(entry.path || ""),
    sha: String(entry.sha || ""),
    size: Number(entry.size || 0),
    downloadUrl: String(
      entry.download_url ||
        buildGitHubRawUrl(params.owner, params.repo, branch, String(entry.path || ""))
    ),
    htmlUrl: String(entry.html_url || ""),
    type: entry.type === "dir" ? "dir" : "file",
  }));
}

export async function deleteFileFromGitHubRepo(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  path: string;
  sha: string;
  commitMessage?: string;
}): Promise<void> {
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    params.owner.trim()
  )}/${encodeURIComponent(params.repo.trim())}/contents/${encodeContentsPath(params.path)}`;
  const res = await fetch(endpoint, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${params.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: params.commitMessage?.trim() || `Remove ${params.path} via Hub Studio`,
      sha: params.sha,
      branch: params.branch.trim() || "main",
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to delete file (${res.status})`);
  }
}

export function splitRepoPath(repoPath: string): { folder: string; fileName: string } | null {
  const normalized = sanitizeRepoStoragePath("", repoPath);
  if (!normalized) return null;
  const parts = normalized.split("/");
  const fileName = parts.pop();
  if (!fileName) return null;
  return {
    folder: parts.join("/"),
    fileName,
  };
}

export function base64ToUtf8(base64: string): string {
  const clean = base64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export interface LocalSyncInput {
  datasetPath: string;
  repoPath: string;
  payload: unknown;
}

export interface LocalSyncFileOutcome {
  datasetPath: string;
  repoPath: string;
  ok: boolean;
  htmlUrl?: string;
  sha?: string;
  error?: string;
}

export async function syncLocalDraftsToGitHubRepo(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  drafts: LocalSyncInput[];
  commitMessagePrefix?: string;
  allowOverwrite?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<{ synced: LocalSyncFileOutcome[]; failed: LocalSyncFileOutcome[] }> {
  const synced: LocalSyncFileOutcome[] = [];
  const failed: LocalSyncFileOutcome[] = [];
  const prefix = params.commitMessagePrefix?.trim() || "Sync hub changes";

  for (const draft of params.drafts) {
    const split = splitRepoPath(draft.repoPath);
    if (!split) {
      failed.push({
        datasetPath: draft.datasetPath,
        repoPath: draft.repoPath,
        ok: false,
        error: "Invalid target repository path.",
      });
      continue;
    }
    try {
      const jsonText = `${JSON.stringify(draft.payload, null, 2)}\n`;
      const res = await uploadFileToGitHubRepo({
        token: params.token,
        owner: params.owner,
        repo: params.repo,
        branch: params.branch,
        folder: split.folder,
        fileName: split.fileName,
        contentBase64: utf8ToBase64(jsonText),
        commitMessage: `${prefix}: ${split.fileName}`,
        allowOverwrite: params.allowOverwrite ?? true,
        fetchImpl: params.fetchImpl,
      });
      synced.push({
        datasetPath: draft.datasetPath,
        repoPath: res.path,
        ok: true,
        htmlUrl: res.htmlUrl,
        sha: res.sha,
      });
    } catch (err) {
      failed.push({
        datasetPath: draft.datasetPath,
        repoPath: draft.repoPath,
        ok: false,
        error: err instanceof Error ? err.message : "Sync failed.",
      });
    }
  }

  return { synced, failed };
}

export function resolveGitHubSyncTargetFromSettings(params: {
  storageOwner?: string;
  username?: string;
  profileUsername?: string;
  storageRepo?: string;
  storageBranch?: string;
}): GitHubRepoTarget {
  const owner =
    params.storageOwner?.trim() ||
    params.username?.trim() ||
    params.profileUsername?.trim() ||
    "AbdoKamelAyed";
  const repo = params.storageRepo?.trim() || `${owner}.github.io`;
  const branch = params.storageBranch?.trim() || "main";
  return { owner, repo, branch };
}

export interface GitHubConnectionVerification {
  ok: boolean;
  username: string;
  avatarUrl?: string;
  repoFullName: string;
  defaultBranch: string;
  canRead: boolean;
  canWrite: boolean;
  isAdmin: boolean;
  scopes: string[];
  rateLimitRemaining?: number;
  verifiedAt: string;
  error?: string;
}

export interface GitHubRepoFileContent {
  path: string;
  name: string;
  sha: string;
  size: number;
  htmlUrl: string;
  downloadUrl: string;
  isBinary: boolean;
  textContent: string;
  contentBase64: string;
}

export async function verifyGitHubTokenConnection(params: {
  token: string;
  owner: string;
  repo: string;
  branch?: string;
  fetchImpl?: typeof fetch;
}): Promise<GitHubConnectionVerification> {
  const fetchFn = params.fetchImpl || fetch;
  const cleanToken = params.token.trim();
  const owner = params.owner.trim();
  const repo = params.repo.trim();

  if (!cleanToken) {
    return {
      ok: false,
      username: "",
      repoFullName: `${owner}/${repo}`,
      defaultBranch: params.branch?.trim() || "main",
      canRead: false,
      canWrite: false,
      isAdmin: false,
      scopes: [],
      verifiedAt: new Date().toISOString(),
      error: "GitHub Personal Access Token is required.",
    };
  }

  const targetCheck = validateGitHubRepoTarget({
    owner,
    repo,
    branch: params.branch || "main",
  });
  if (!targetCheck.valid) {
    return {
      ok: false,
      username: "",
      repoFullName: `${owner}/${repo}`,
      defaultBranch: params.branch?.trim() || "main",
      canRead: false,
      canWrite: false,
      isAdmin: false,
      scopes: [],
      verifiedAt: new Date().toISOString(),
      error: targetCheck.error || "Invalid repository target.",
    };
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${cleanToken}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const userRes = await fetchFn("https://api.github.com/user", { cache: "no-store", headers });
  if (!userRes.ok) {
    const errBody = await userRes.json().catch(() => ({}));
    const msg = (errBody as { message?: string }).message || `HTTP ${userRes.status}`;
    return {
      ok: false,
      username: "",
      repoFullName: `${owner}/${repo}`,
      defaultBranch: params.branch?.trim() || "main",
      canRead: false,
      canWrite: false,
      isAdmin: false,
      scopes: [],
      verifiedAt: new Date().toISOString(),
      error:
        userRes.status === 401
          ? "Invalid or expired GitHub Personal Access Token (401)."
          : `GitHub authentication failed (${userRes.status}): ${msg}`,
    };
  }

  const userJson = (await userRes.json()) as { login?: string; avatar_url?: string };
  const scopesHeader = userRes.headers.get("x-oauth-scopes") || "";
  const scopes = scopesHeader
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rateHeader = userRes.headers.get("x-ratelimit-remaining");
  const rateLimitRemaining = rateHeader !== null ? Number(rateHeader) : undefined;

  const repoRes = await fetchFn(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    { cache: "no-store", headers }
  );

  if (!repoRes.ok) {
    return {
      ok: false,
      username: userJson.login || "",
      avatarUrl: userJson.avatar_url,
      repoFullName: `${owner}/${repo}`,
      defaultBranch: params.branch?.trim() || "main",
      canRead: false,
      canWrite: false,
      isAdmin: false,
      scopes,
      rateLimitRemaining: Number.isFinite(rateLimitRemaining) ? rateLimitRemaining : undefined,
      verifiedAt: new Date().toISOString(),
      error:
        repoRes.status === 404
          ? `Authenticated as @${userJson.login || "user"}, but repository ${owner}/${repo} was not found or token lacks access.`
          : `Failed to verify access to ${owner}/${repo} (${repoRes.status}).`,
    };
  }

  const repoJson = (await repoRes.json()) as {
    full_name?: string;
    default_branch?: string;
    permissions?: { pull?: boolean; push?: boolean; admin?: boolean };
  };

  const canRead = repoJson.permissions?.pull ?? true;
  const canWrite = Boolean(repoJson.permissions?.push || repoJson.permissions?.admin);
  const isAdmin = Boolean(repoJson.permissions?.admin);

  return {
    ok: true,
    username: userJson.login || "",
    avatarUrl: userJson.avatar_url,
    repoFullName: repoJson.full_name || `${owner}/${repo}`,
    defaultBranch: repoJson.default_branch || params.branch?.trim() || "main",
    canRead,
    canWrite,
    isAdmin,
    scopes,
    rateLimitRemaining: Number.isFinite(rateLimitRemaining) ? rateLimitRemaining : undefined,
    verifiedAt: new Date().toISOString(),
  };
}

export interface GitHubTokenAdminAuthResult {
  ok: boolean;
  githubLogin?: string;
  displayName?: string;
  avatarUrl?: string;
  role?: AdminRole;
  connection?: GitHubConnectionVerification;
  error?: string;
}

export async function authenticateGitHubTokenForAdmin(params: {
  token: string;
  expectedOwner: string;
  repo: string;
  branch?: string;
  fetchImpl?: typeof fetch;
}): Promise<GitHubTokenAdminAuthResult> {
  const fetchFn = params.fetchImpl || fetch;
  const cleanToken = params.token.trim();
  const formatCheck = validateGitHubTokenFormat(cleanToken);
  if (!formatCheck.valid) {
    return { ok: false, error: formatCheck.error || "Invalid GitHub Personal Access Token format." };
  }

  const expectedOwner = params.expectedOwner.trim() || "AbdoKamelAyed";
  const repo = params.repo.trim() || `${expectedOwner}.github.io`;
  const branch = params.branch?.trim() || "main";

  const targetCheck = validateGitHubRepoTarget({ owner: expectedOwner, repo, branch });
  if (!targetCheck.valid) {
    return { ok: false, error: targetCheck.error || "Invalid workspace repository configuration." };
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${cleanToken}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  let userRes: Response;
  try {
    userRes = await fetchFn("https://api.github.com/user", { cache: "no-store", headers });
  } catch {
    return { ok: false, error: "Network error reaching GitHub API. Check your internet connection." };
  }

  if (!userRes.ok) {
    return {
      ok: false,
      error:
        userRes.status === 401
          ? "Invalid or expired GitHub Personal Access Token (401)."
          : `GitHub token verification failed (${userRes.status}).`,
    };
  }

  const userJson = (await userRes.json()) as {
    login?: string;
    name?: string;
    avatar_url?: string;
  };
  const githubLogin = (userJson.login || "").trim();
  if (!githubLogin) {
    return { ok: false, error: "GitHub user identity could not be resolved from token." };
  }

  const scopesHeader = userRes.headers.get("x-oauth-scopes") || "";
  const scopes = scopesHeader
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rateHeader = userRes.headers.get("x-ratelimit-remaining");
  const rateLimitRemaining = rateHeader !== null ? Number(rateHeader) : undefined;

  let repoRes: Response;
  try {
    repoRes = await fetchFn(
      `https://api.github.com/repos/${encodeURIComponent(expectedOwner)}/${encodeURIComponent(repo)}`,
      { cache: "no-store", headers }
    );
  } catch {
    return { ok: false, error: "Network error verifying GitHub repository permissions." };
  }

  if (!repoRes.ok) {
    return {
      ok: false,
      error:
        repoRes.status === 404 || repoRes.status === 403
          ? `Authenticated as @${githubLogin}, but token lacks access to ${expectedOwner}/${repo}.`
          : `Failed to verify permissions on ${expectedOwner}/${repo} (${repoRes.status}).`,
    };
  }

  const repoJson = (await repoRes.json()) as {
    full_name?: string;
    default_branch?: string;
    permissions?: { pull?: boolean; push?: boolean; admin?: boolean };
  };

  const isWorkspaceOwner = githubLogin.toLowerCase() === expectedOwner.toLowerCase();
  const hasAdminPerm = Boolean(repoJson.permissions?.admin);
  const hasPushPerm = Boolean(repoJson.permissions?.push);

  if (!isWorkspaceOwner && !hasAdminPerm && !hasPushPerm) {
    return {
      ok: false,
      error: `GitHub account @${githubLogin} is not the workspace owner (${expectedOwner}) and does not have push/admin permissions on ${expectedOwner}/${repo}.`,
    };
  }

  const role: AdminRole = isWorkspaceOwner || hasAdminPerm ? "Owner" : "Managing Editor";
  const connection: GitHubConnectionVerification = {
    ok: true,
    username: githubLogin,
    avatarUrl: userJson.avatar_url,
    repoFullName: repoJson.full_name || `${expectedOwner}/${repo}`,
    defaultBranch: repoJson.default_branch || branch,
    canRead: repoJson.permissions?.pull ?? true,
    canWrite: hasPushPerm || hasAdminPerm || isWorkspaceOwner,
    isAdmin: isWorkspaceOwner || hasAdminPerm,
    scopes,
    rateLimitRemaining: Number.isFinite(rateLimitRemaining) ? rateLimitRemaining : undefined,
    verifiedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    githubLogin,
    displayName: userJson.name?.trim() || githubLogin,
    avatarUrl: userJson.avatar_url,
    role,
    connection,
  };
}

function isLikelyTextFile(filePath: string): boolean {
  const ext = filePath.toLowerCase().split(".").pop() || "";
  return [
    "json",
    "md",
    "mdx",
    "txt",
    "ts",
    "tsx",
    "js",
    "jsx",
    "mjs",
    "cjs",
    "css",
    "scss",
    "html",
    "xml",
    "svg",
    "yml",
    "yaml",
    "csv",
    "env",
    "sh",
    "py",
    "gitignore",
  ].includes(ext);
}

export async function readGitHubRepoFile(params: {
  token?: string;
  owner: string;
  repo: string;
  branch: string;
  path: string;
  fetchImpl?: typeof fetch;
}): Promise<GitHubRepoFileContent> {
  const fetchFn = params.fetchImpl || fetch;
  const targetCheck = validateGitHubRepoTarget({
    owner: params.owner,
    repo: params.repo,
    branch: params.branch,
  });
  if (!targetCheck.valid) {
    throw new Error(targetCheck.error || "Invalid repository target.");
  }

  const cleanPath = sanitizeRepoStoragePath("", params.path);
  if (!cleanPath) {
    throw new Error("Invalid repository file path.");
  }

  const branch = params.branch.trim() || "main";
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    params.owner.trim()
  )}/${encodeURIComponent(params.repo.trim())}/contents/${encodeContentsPath(cleanPath)}?ref=${encodeURIComponent(
    branch
  )}`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (params.token?.trim()) {
    headers.Authorization = `Bearer ${params.token.trim()}`;
  }

  const res = await fetchFn(endpoint, { cache: "no-store", headers });
  if (!res.ok) {
    throw new Error(`Failed to read ${cleanPath} from GitHub (${res.status})`);
  }

  const body = (await res.json()) as {
    name?: string;
    path?: string;
    sha?: string;
    size?: number;
    content?: string;
    encoding?: string;
    html_url?: string;
    download_url?: string;
    type?: string;
  };

  if (body.type && body.type !== "file") {
    throw new Error(`"${cleanPath}" is a ${body.type}, not a file.`);
  }

  const cleanB64 = (body.content || "").replace(/\s+/g, "");
  let isBinary = !isLikelyTextFile(cleanPath);
  let textContent = "";

  if (cleanB64) {
    try {
      const decoded = base64ToUtf8(cleanB64);
      if (!isBinary || !/\x00/.test(decoded.slice(0, 512))) {
        textContent = decoded;
        if (!/\x00/.test(decoded.slice(0, 512)) && isLikelyTextFile(cleanPath)) {
          isBinary = false;
        }
      }
    } catch {
      isBinary = true;
    }
  } else if (body.download_url && !isBinary) {
    // Large text files (> 1MB) don't include inline base64 content in Contents API
    const rawRes = await fetchFn(body.download_url, { cache: "no-store" });
    if (rawRes.ok) {
      textContent = await rawRes.text();
    }
  }

  return {
    path: body.path || cleanPath,
    name: body.name || cleanPath.split("/").pop() || cleanPath,
    sha: body.sha || "",
    size: Number(body.size || 0),
    htmlUrl:
      body.html_url ||
      `https://github.com/${encodeURIComponent(params.owner.trim())}/${encodeURIComponent(
        params.repo.trim()
      )}/blob/${encodeURIComponent(branch)}/${cleanPath}`,
    downloadUrl:
      body.download_url ||
      buildGitHubRawUrl(params.owner, params.repo, branch, cleanPath),
    isBinary,
    textContent,
    contentBase64: cleanB64,
  };
}

export async function writeTextFileToGitHubRepo(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  path: string;
  content: string;
  commitMessage?: string;
  allowOverwrite?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<GitHubUploadResult> {
  const split = splitRepoPath(params.path);
  if (!split) {
    throw new Error("Invalid repository file path.");
  }
  return uploadFileToGitHubRepo({
    token: params.token,
    owner: params.owner,
    repo: params.repo,
    branch: params.branch,
    folder: split.folder,
    fileName: split.fileName,
    contentBase64: utf8ToBase64(params.content),
    commitMessage: params.commitMessage || `Update ${split.fileName} via Hub Studio`,
    allowOverwrite: params.allowOverwrite ?? true,
    fetchImpl: params.fetchImpl,
  });
}

export async function fetchJsonFromGitHubRepo<T = unknown>(params: {
  token?: string;
  owner: string;
  repo: string;
  branch: string;
  repoPath: string;
}): Promise<{ data: T; sha: string }> {
  const file = await readGitHubRepoFile({
    token: params.token,
    owner: params.owner,
    repo: params.repo,
    branch: params.branch,
    path: params.repoPath,
  });
  if (!file.textContent) {
    throw new Error(`Repository file ${file.path} has no readable JSON content.`);
  }
  return {
    data: JSON.parse(file.textContent) as T,
    sha: file.sha,
  };
}

export interface GitHubReleaseRecord {
  id: number;
  tagName: string;
  name: string;
  body: string;
  draft: boolean;
  prerelease: boolean;
  targetCommitish: string;
  htmlUrl: string;
  publishedAt: string;
  createdAt: string;
  authorLogin?: string;
}

export function generateReleaseChangelog(
  data: {
    website: { siteName?: string; version?: string; designThemeId?: string };
    projects: { name: { en: string; ar: string } | string; category: string }[];
    articles: { title: { en: string; ar: string } | string; publishedAt: string }[];
    issues: { title: { en: string; ar: string } | string; issueNumber: string | number }[];
  },
  tagName = "",
  previousSnapshotCounts?: { projects?: number; articles?: number; issues?: number }
): string {
  const cleanTag = (tagName || "").trim() || `v${(data.website.version || "1.0.0").replace(/^v/i, "")}`;
  const dateStr = new Date().toISOString().slice(0, 10);
  const projectDelta =
    previousSnapshotCounts?.projects !== undefined
      ? data.projects.length - previousSnapshotCounts.projects
      : 0;
  const articleDelta =
    previousSnapshotCounts?.articles !== undefined
      ? data.articles.length - previousSnapshotCounts.articles
      : 0;

  const lines: string[] = [
    `## Release ${cleanTag} (${dateStr})`,
    "",
    `Published from **${data.website.siteName || "ABDO Digital Hub"}** (${data.website.designThemeId || "default"} theme).`,
    "",
    "### Summary Metrics",
    `- Portfolio Projects: ${data.projects.length}${projectDelta > 0 ? ` (+${projectDelta} new)` : ""}`,
    `- Engineering Journal Articles: ${data.articles.length}${articleDelta > 0 ? ` (+${articleDelta} new)` : ""}`,
    `- Curated Journal Issues: ${data.issues.length}`,
  ];

  const recentProjects = data.projects.slice(0, 4);
  if (recentProjects.length > 0) {
    lines.push("", "### Highlighted Builds");
    for (const p of recentProjects) {
      const n = typeof p.name === "string" ? p.name : p.name.en || p.name.ar;
      lines.push(`- **${n}** (${p.category})`);
    }
  }

  const recentArticles = data.articles.slice(0, 4);
  if (recentArticles.length > 0) {
    lines.push("", "### Recent Journal Dispatches");
    for (const a of recentArticles) {
      const t = typeof a.title === "string" ? a.title : a.title.en || a.title.ar;
      lines.push(`- ${t} (${a.publishedAt.slice(0, 10)})`);
    }
  }

  return `${lines.join("\n")}\n`;
}

export async function listGitHubReleases(params: {
  token?: string;
  owner: string;
  repo: string;
  perPage?: number;
  fetchImpl?: typeof fetch;
}): Promise<GitHubReleaseRecord[]> {
  const fetchFn = params.fetchImpl || fetch;
  const owner = params.owner.trim();
  const repo = params.repo.trim();
  const targetCheck = validateGitHubRepoTarget({ owner, repo, branch: "main" });
  if (!targetCheck.valid) {
    throw new Error(targetCheck.error || "Invalid repository target.");
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (params.token?.trim()) {
    headers.Authorization = `Bearer ${params.token.trim()}`;
  }

  const perPage = Math.max(1, Math.min(30, params.perPage ?? 12));
  const res = await fetchFn(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases?per_page=${perPage}`,
    { cache: "no-store", headers }
  );

  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`Failed to fetch GitHub releases (${res.status})`);
  }

  const raw = await res.json();
  if (!Array.isArray(raw)) return [];

  return raw.map((item: Record<string, unknown>) => ({
    id: Number(item.id || 0),
    tagName: String(item.tag_name || ""),
    name: String(item.name || item.tag_name || ""),
    body: String(item.body || ""),
    draft: Boolean(item.draft),
    prerelease: Boolean(item.prerelease),
    targetCommitish: String(item.target_commitish || "main"),
    htmlUrl: String(item.html_url || ""),
    publishedAt: String(item.published_at || item.created_at || ""),
    createdAt: String(item.created_at || ""),
    authorLogin:
      item.author && typeof item.author === "object"
        ? String((item.author as { login?: unknown }).login || "")
        : undefined,
  }));
}

export async function createGitHubRelease(params: {
  token: string;
  owner: string;
  repo: string;
  tagName: string;
  name?: string;
  body?: string;
  targetCommitish?: string;
  draft?: boolean;
  prerelease?: boolean;
  generateReleaseNotes?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<GitHubReleaseRecord> {
  const fetchFn = params.fetchImpl || fetch;
  const owner = params.owner.trim();
  const repo = params.repo.trim();
  const tagName = params.tagName.trim();
  const branch = params.targetCommitish?.trim() || "main";

  if (!params.token.trim()) {
    throw new Error("GitHub Personal Access Token is required to publish a release.");
  }
  if (!tagName || /[\s\\?*]/.test(tagName)) {
    throw new Error("Please enter a valid semantic release tag (e.g. v1.2.0).");
  }
  const targetCheck = validateGitHubRepoTarget({ owner, repo, branch });
  if (!targetCheck.valid) {
    throw new Error(targetCheck.error || "Invalid repository target.");
  }

  const res = await fetchFn(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.token.trim()}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tag_name: tagName,
        target_commitish: branch,
        name: (params.name || tagName).trim(),
        body: params.body || "",
        draft: Boolean(params.draft),
        prerelease: Boolean(params.prerelease),
        generate_release_notes: Boolean(params.generateReleaseNotes),
      }),
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = (errBody as { message?: string }).message || `HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Authorization denied (${res.status}): ensure token has Contents write permission for ${owner}/${repo}.`);
    }
    if (res.status === 422) {
      throw new Error(`Release validation error (422): ${msg} — verify tag "${tagName}" is unique.`);
    }
    throw new Error(`Failed to create GitHub release (${res.status}): ${msg}`);
  }

  const item = (await res.json()) as Record<string, unknown>;
  return {
    id: Number(item.id || 0),
    tagName: String(item.tag_name || tagName),
    name: String(item.name || params.name || tagName),
    body: String(item.body || params.body || ""),
    draft: Boolean(item.draft),
    prerelease: Boolean(item.prerelease),
    targetCommitish: String(item.target_commitish || branch),
    htmlUrl: String(item.html_url || `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(tagName)}`),
    publishedAt: String(item.published_at || item.created_at || new Date().toISOString()),
    createdAt: String(item.created_at || new Date().toISOString()),
    authorLogin:
      item.author && typeof item.author === "object"
        ? String((item.author as { login?: unknown }).login || "")
        : undefined,
  };
}

export async function deleteGitHubRelease(params: {
  token: string;
  owner: string;
  repo: string;
  releaseId: number;
  fetchImpl?: typeof fetch;
}): Promise<void> {
  const fetchFn = params.fetchImpl || fetch;
  const owner = params.owner.trim();
  const repo = params.repo.trim();
  if (!params.token.trim()) {
    throw new Error("GitHub token is required to delete a release.");
  }
  const res = await fetchFn(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/${params.releaseId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${params.token.trim()}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to delete release (${res.status})`);
  }
}
