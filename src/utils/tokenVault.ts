const ENCRYPTED_PAT_VAULT_KEY = "abdo_hub_encrypted_pat_v1";
const LEGACY_PLAINTEXT_PAT_KEY = "abdo_hub_github_pat";

export const TOKEN_VAULT_PBKDF2_ITERATIONS = 150_000;

export interface EncryptedTokenVaultEnvelope {
  version: 1;
  algorithm: "AES-GCM-256";
  kdf: "PBKDF2-SHA-256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  fingerprint: string;
  owner: string;
  repo: string;
  branch: string;
  savedAt: string;
}

export interface TokenVaultMetadata {
  algorithm: "AES-GCM-256";
  kdf: "PBKDF2-SHA-256";
  iterations: number;
  fingerprint: string;
  owner: string;
  repo: string;
  branch: string;
  savedAt: string;
}

function getLocalStorage(): Storage | undefined {
  return typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : undefined;
}

function getSessionStorage(): Storage | undefined {
  return typeof globalThis.sessionStorage !== "undefined" ? globalThis.sessionStorage : undefined;
}

export function purgeLegacyPlaintextGitHubTokens(): void {
  try {
    getLocalStorage()?.removeItem(LEGACY_PLAINTEXT_PAT_KEY);
    getSessionStorage()?.removeItem(LEGACY_PLAINTEXT_PAT_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function maskGitHubToken(token: string): string {
  const clean = token.trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••";
  const prefixMatch = clean.match(/^(github_pat_|ghp_|gho_|ghu_|ghs_)/);
  const prefix = prefixMatch ? prefixMatch[1] : "";
  const tail = clean.slice(-4);
  return `${prefix}••••${tail}`;
}

export function validateGitHubTokenFormat(token: string): {
  valid: boolean;
  tokenType: "fine-grained" | "classic" | "oauth" | "custom" | "invalid";
  error?: string;
} {
  const clean = token.trim();
  if (!clean) {
    return { valid: false, tokenType: "invalid", error: "GitHub Personal Access Token is required." };
  }
  if (/\s/.test(clean)) {
    return { valid: false, tokenType: "invalid", error: "Token must not contain spaces or line breaks." };
  }
  if (clean.length < 16) {
    return { valid: false, tokenType: "invalid", error: "Token appears too short to be a valid GitHub PAT." };
  }
  if (clean.startsWith("github_pat_")) return { valid: true, tokenType: "fine-grained" };
  if (clean.startsWith("ghp_")) return { valid: true, tokenType: "classic" };
  if (clean.startsWith("gho_") || clean.startsWith("ghu_") || clean.startsWith("ghs_")) {
    return { valid: true, tokenType: "oauth" };
  }
  return { valid: true, tokenType: "custom" };
}

async function deriveAesGcmKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const saltBuffer = new Uint8Array(salt).buffer;
  return globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    usage
  );
}

export async function encryptGitHubToken(params: {
  token: string;
  passphrase: string;
  owner: string;
  repo: string;
  branch?: string;
}): Promise<EncryptedTokenVaultEnvelope> {
  const tokenCheck = validateGitHubTokenFormat(params.token);
  if (!tokenCheck.valid) {
    throw new Error(tokenCheck.error || "Invalid GitHub token.");
  }
  if (!params.passphrase || params.passphrase.length < 8) {
    throw new Error("Vault encryption passphrase must be at least 8 characters.");
  }

  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesGcmKey(params.passphrase, salt, TOKEN_VAULT_PBKDF2_ITERATIONS, ["encrypt"]);
  const plainBytes = new TextEncoder().encode(params.token.trim());
  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plainBytes
  );

  return {
    version: 1,
    algorithm: "AES-GCM-256",
    kdf: "PBKDF2-SHA-256",
    iterations: TOKEN_VAULT_PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    fingerprint: maskGitHubToken(params.token),
    owner: params.owner.trim() || "AbdoKamelAyed",
    repo: params.repo.trim() || "abdokamelayed.github.io",
    branch: params.branch?.trim() || "main",
    savedAt: new Date().toISOString(),
  };
}

export async function decryptGitHubToken(
  envelope: EncryptedTokenVaultEnvelope,
  passphrase: string
): Promise<string> {
  if (!envelope || envelope.version !== 1 || envelope.algorithm !== "AES-GCM-256") {
    throw new Error("Unsupported encrypted token format.");
  }
  if (!passphrase) {
    throw new Error("Enter your vault encryption passphrase to unlock the token.");
  }
  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);

  const key = await deriveAesGcmKey(
    passphrase,
    salt,
    envelope.iterations || TOKEN_VAULT_PBKDF2_ITERATIONS,
    ["decrypt"]
  );

  try {
    const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(iv) },
      key,
      new Uint8Array(ciphertext)
    );
    return new TextDecoder().decode(decryptedBuffer);
  } catch {
    throw new Error("Incorrect vault passphrase or corrupted encrypted token.");
  }
}

export async function encryptAndSaveTokenVault(params: {
  token: string;
  passphrase: string;
  owner: string;
  repo: string;
  branch?: string;
}): Promise<TokenVaultMetadata> {
  const envelope = await encryptGitHubToken(params);
  const store = getLocalStorage();
  if (!store) {
    throw new Error("Browser local storage is unavailable for saving the encrypted vault.");
  }
  purgeLegacyPlaintextGitHubTokens();
  store.setItem(ENCRYPTED_PAT_VAULT_KEY, JSON.stringify(envelope));
  return {
    algorithm: envelope.algorithm,
    kdf: envelope.kdf,
    iterations: envelope.iterations,
    fingerprint: envelope.fingerprint,
    owner: envelope.owner,
    repo: envelope.repo,
    branch: envelope.branch,
    savedAt: envelope.savedAt,
  };
}

export function getEncryptedTokenVaultEnvelope(): EncryptedTokenVaultEnvelope | null {
  try {
    const raw = getLocalStorage()?.getItem(ENCRYPTED_PAT_VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EncryptedTokenVaultEnvelope;
    if (!parsed || parsed.version !== 1 || !parsed.ciphertext || !parsed.iv || !parsed.salt) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getEncryptedTokenVaultMeta(): TokenVaultMetadata | null {
  const env = getEncryptedTokenVaultEnvelope();
  if (!env) return null;
  return {
    algorithm: env.algorithm,
    kdf: env.kdf,
    iterations: env.iterations,
    fingerprint: env.fingerprint,
    owner: env.owner,
    repo: env.repo,
    branch: env.branch,
    savedAt: env.savedAt,
  };
}

export function hasEncryptedTokenVault(): boolean {
  return getEncryptedTokenVaultMeta() !== null;
}

export async function unlockTokenVault(passphrase: string): Promise<{
  ok: boolean;
  token?: string;
  meta?: TokenVaultMetadata;
  error?: string;
}> {
  const envelope = getEncryptedTokenVaultEnvelope();
  if (!envelope) {
    return { ok: false, error: "No encrypted GitHub token vault found in this browser." };
  }
  try {
    const token = await decryptGitHubToken(envelope, passphrase);
    purgeLegacyPlaintextGitHubTokens();
    return {
      ok: true,
      token,
      meta: {
        algorithm: envelope.algorithm,
        kdf: envelope.kdf,
        iterations: envelope.iterations,
        fingerprint: envelope.fingerprint,
        owner: envelope.owner,
        repo: envelope.repo,
        branch: envelope.branch,
        savedAt: envelope.savedAt,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to decrypt GitHub token vault.",
    };
  }
}

export function clearEncryptedTokenVault(): void {
  try {
    getLocalStorage()?.removeItem(ENCRYPTED_PAT_VAULT_KEY);
    purgeLegacyPlaintextGitHubTokens();
  } catch {
    // Ignore
  }
}
