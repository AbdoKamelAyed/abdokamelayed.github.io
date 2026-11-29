import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Github, KeyRound, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Lang } from "../../types/hub";
import {
  createGithubTokenAdminSession,
  evaluatePassphraseStrength,
  getLoginLockState,
  listAdminAccounts,
  registerAdminAccount,
  verifyAdminLogin,
  type AdminSessionRecord,
} from "../../utils/adminAuth";
import {
  authenticateGitHubTokenForAdmin,
  resolveGitHubSyncTargetFromSettings,
  type GitHubConnectionVerification,
} from "../../services/githubStorageService";
import { L } from "../../utils/i18n";
import { DEFAULT_AUTHOR_AVATAR } from "../AuthorProfileCard";

export const AdminLoginGate: React.FC<{
  lang: Lang;
  defaultUsername: string;
  defaultAvatarUrl?: string;
  storageOwner?: string;
  storageRepo?: string;
  storageBranch?: string;
  onAuthenticated: (
    session: AdminSessionRecord,
    githubAuth?: { token: string; connection: GitHubConnectionVerification }
  ) => void;
}> = ({
  lang,
  defaultUsername,
  defaultAvatarUrl,
  storageOwner,
  storageRepo,
  storageBranch,
  onAuthenticated,
}) => {
  const [hasAccounts, setHasAccounts] = useState<boolean>(() => listAdminAccounts().length > 0);
  const isInitialSetup = !hasAccounts;

  const [authMode, setAuthMode] = useState<"credentials" | "github-token">("credentials");
  const [username, setUsername] = useState(() =>
    isInitialSetup ? defaultUsername || "AbdoKamelAyed" : ""
  );
  const [displayName, setDisplayName] = useState(defaultUsername || "Abdo Kamel");
  const [avatarUrl, setAvatarUrl] = useState(defaultAvatarUrl || DEFAULT_AUTHOR_AVATAR);
  const [passphrase, setPassphrase] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [githubTokenInput, setGithubTokenInput] = useState("");
  const [showGithubToken, setShowGithubToken] = useState(false);
  const [durationHours, setDurationHours] = useState<number>(8);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lockSeconds, setLockSeconds] = useState<number>(() => getLoginLockState().remainingSeconds);

  const repoTarget = resolveGitHubSyncTargetFromSettings({
    storageOwner,
    profileUsername: defaultUsername,
    storageRepo,
    storageBranch,
  });

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const next = getLoginLockState().remainingSeconds;
      setLockSeconds(next);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const strength = evaluatePassphraseStrength(passphrase);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || username.trim().length < 2) {
      setError(L("Enter an administrator username (at least 2 characters).", "أدخل اسم مستخدم لا يقل عن حرفين.", lang));
      return;
    }

    if (isInitialSetup) {
      if (!strength.valid) {
        setError(
          L(
            "Passphrase must be at least 8 characters combining letters with numbers or symbols.",
            "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل مع أرقام أو رموز.",
            lang
          )
        );
        return;
      }
      if (passphrase !== confirmPass) {
        setError(L("Passphrases do not match.", "كلمتا المرور غير متطابقتين.", lang));
        return;
      }
    } else if (!passphrase) {
      setError(L("Enter your administrator passphrase.", "أدخل كلمة مرور المسؤول.", lang));
      return;
    }

    setSubmitting(true);
    try {
      if (isInitialSetup) {
        const res = await registerAdminAccount({
          username,
          displayName: displayName.trim() || username.trim(),
          passphrase,
          role: "Owner",
          avatarUrl,
          durationHours,
        });
        if (!res.ok || !res.session) {
          setError(res.error || L("Could not initialize owner account.", "تعذر إعداد حساب المالك.", lang));
          setSubmitting(false);
          return;
        }
        setHasAccounts(true);
        onAuthenticated(res.session);
      } else {
        const res = await verifyAdminLogin(username, passphrase, durationHours);
        if (!res.ok || !res.session) {
          if (res.lockedSeconds) setLockSeconds(res.lockedSeconds);
          setError(
            res.lockedSeconds
              ? L(
                  `Too many failed attempts. Sign-in locked for ${res.lockedSeconds}s.`,
                  `محاولات خاطئة كثيرة. تم القفل لمدة ${res.lockedSeconds} ثانية.`,
                  lang
                )
              : res.attemptsLeft !== undefined
              ? `${L("Invalid credentials.", "بيانات الدخول غير صحيحة.", lang)} (${res.attemptsLeft} ${L("attempts left", "محاولات متبقية", lang)})`
              : L("Invalid credentials.", "بيانات الدخول غير صحيحة.", lang)
          );
          setSubmitting(false);
          return;
        }
        onAuthenticated(res.session);
      }
    } catch {
      setError(L("Authentication failed in this browser context.", "تعذر التحقق من الهوية في هذا المتصفح.", lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGithubTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanToken = githubTokenInput.trim();
    if (!cleanToken) {
      setError(L("Enter your GitHub Personal Access Token.", "أدخل رمز الوصول الشخصي لحساب GitHub.", lang));
      return;
    }

    setSubmitting(true);
    try {
      const auth = await authenticateGitHubTokenForAdmin({
        token: cleanToken,
        expectedOwner: repoTarget.owner,
        repo: repoTarget.repo,
        branch: repoTarget.branch,
      });

      if (!auth.ok || !auth.githubLogin || !auth.role || !auth.connection) {
        setError(
          auth.error ||
            L(
              "Could not authorize GitHub Personal Access Token for this workspace.",
              "تعذر تفويض رمز GitHub للوصول إلى مساحة الإدارة هذه.",
              lang
            )
        );
        setSubmitting(false);
        return;
      }

      const session = createGithubTokenAdminSession({
        githubLogin: auth.githubLogin,
        displayName: auth.displayName,
        role: auth.role,
        avatarUrl: auth.avatarUrl,
        durationHours,
      });

      setGithubTokenInput("");
      onAuthenticated(session, {
        token: cleanToken,
        connection: auth.connection,
      });
    } catch {
      setError(
        L(
          "GitHub token verification encountered an unexpected error.",
          "حدث خطأ أثناء التحقق من رمز GitHub.",
          lang
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[72vh] flex items-center justify-center py-10">
      <div
        data-testid="private-admin-gate"
        className="w-full max-w-lg rounded-2xl border border-[var(--hub-border)] hub-surface p-7 sm:p-8 space-y-6 shadow-sm"
      >
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {authMode === "github-token"
                ? L("Private Workspace · GitHub Token Sign-In", "مساحة خاصة · الدخول برمز GitHub", lang)
                : isInitialSetup
                ? L("Private Workspace · Initial Owner Setup", "مساحة خاصة · إعداد المالك الأول", lang)
                : L("Private Workspace · Authorized Access Only", "مساحة إدارة خاصة · للمصرح لهم فقط", lang)}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {authMode === "github-token"
              ? L("Sign In with GitHub Token", "تسجيل الدخول برمز GitHub", lang)
              : isInitialSetup
              ? L("Initialize Workspace Owner", "تهيئة مالك مساحة الإدارة", lang)
              : L("Private Administrator Sign In", "دخول مساحة الإدارة الخاصة", lang)}
          </h1>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {authMode === "github-token"
              ? L(
                  "Authenticate with a GitHub Personal Access Token authorized on the workspace repository. After signing in, you will create a unique username and password.",
                  "تحقق باستخدام رمز وصول شخصي مصرح له على مستودع المنصة. بعد الدخول ستنشئ اسم مستخدم فريداً وكلمة مرور خاصة بك.",
                  lang
                )
              : isInitialSetup
              ? L(
                  "No administrator exists in this browser yet. Create the primary Owner account once—public registration closes automatically afterward.",
                  "لا يوجد حساب مالك مهيأ بعد. أنشئ حساب المالك الرئيسي لمرة واحدة فقط؛ يُغلق التسجيل العام تلقائياً بعد ذلك.",
                  lang
                )
              : L(
                  "Public access and self-registration are disabled. Sign in with credentials provisioned by an Owner administrator or your authorized GitHub token.",
                  "الوصول العام والتسجيل الذاتي معطلان. سجّل الدخول ببيانات حساب مصرح به أو عبر رمز GitHub المفوض.",
                  lang
                )}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={L("Sign-in method", "طريقة تسجيل الدخول", lang)}
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-[var(--hub-border)] hub-subtle"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authMode === "credentials"}
            data-testid="auth-mode-credentials"
            onClick={() => {
              setAuthMode("credentials");
              setError("");
            }}
            className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === "credentials"
                ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] shadow-xs"
                : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isInitialSetup
                ? L("Owner Setup", "إعداد المالك", lang)
                : L("User & Password", "المستخدم وكلمة المرور", lang)}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMode === "github-token"}
            data-testid="auth-mode-github-token"
            onClick={() => {
              setAuthMode("github-token");
              setError("");
            }}
            className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === "github-token"
                ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] shadow-xs"
                : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
            }`}
          >
            <Github className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{L("GitHub Token", "رمز GitHub", lang)}</span>
          </button>
        </div>

        {lockSeconds > 0 && authMode === "credentials" && (
          <div
            role="status"
            className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2 font-mono tabular-nums"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              {L("Security cooldown active:", "الحماية نشطة ضد المحاولات:", lang)} {lockSeconds}s
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            data-testid="admin-login-error"
            className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {authMode === "github-token" ? (
          <form onSubmit={handleGithubTokenSubmit} className="space-y-4">
            <div className="rounded-xl border border-[var(--hub-border)] hub-subtle px-3.5 py-2.5 text-xs space-y-1">
              <div className="text-[var(--hub-text-muted)] font-semibold">
                {L("Target Workspace Repository", "مستودع التحقق المستهدف", lang)}
              </div>
              <div className="font-mono text-[var(--hub-text)]">
                {repoTarget.owner}/{repoTarget.repo} · {repoTarget.branch}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="github-login-token" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                {L("GitHub Personal Access Token (PAT)", "رمز الوصول الشخصي لـ GitHub", lang)}
              </label>
              <div className="relative">
                <input
                  id="github-login-token"
                  data-testid="github-token-login-input"
                  type={showGithubToken ? "text" : "password"}
                  autoComplete="off"
                  required
                  dir="ltr"
                  value={githubTokenInput}
                  onChange={(e) => setGithubTokenInput(e.target.value)}
                  placeholder="github_pat_... or ghp_..."
                  className="w-full pe-10 px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowGithubToken((v) => !v)}
                  aria-label={
                    showGithubToken
                      ? L("Hide GitHub token", "إخفاء الرمز", lang)
                      : L("Show GitHub token", "إظهار الرمز", lang)
                  }
                  className="absolute inset-y-0 end-0 px-3 inline-flex items-center text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] cursor-pointer"
                >
                  {showGithubToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-[var(--hub-text-muted)] leading-relaxed">
                {L(
                  "Verified directly against GitHub REST API and held strictly in memory for this session.",
                  "يُتحقق منه مباشرة عبر GitHub API ويُحفظ في الذاكرة المؤقتة فقط طوال الجلسة.",
                  lang
                )}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="gh-session-ttl" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                {L("Session Lifetime (sessionStorage only)", "مدة الجلسة المؤمنة", lang)}
              </label>
              <select
                id="gh-session-ttl"
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
              >
                <option value={1}>{L("1 hour (strict)", "ساعة واحدة", lang)}</option>
                <option value={8}>{L("8 hours (workday)", "8 ساعات", lang)}</option>
                <option value={24}>{L("24 hours", "24 ساعة", lang)}</option>
              </select>
            </div>

            <button
              type="submit"
              data-testid="github-token-login-submit"
              disabled={submitting}
              className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-sm font-semibold hover:opacity-90 disabled:opacity-55 cursor-pointer"
            >
              <Github className="w-4 h-4" />
              <span>
                {submitting
                  ? L("Verifying GitHub Token...", "جارٍ التحقق عبر GitHub...", lang)
                  : L("Verify Token & Sign In", "التحقق من الرمز وتسجيل الدخول", lang)}
              </span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className={isInitialSetup ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "space-y-1.5"}>
              <div className="space-y-1.5">
                <label htmlFor="admin-user" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                  {L("Administrator Username", "اسم مستخدم المسؤول", lang)}
                </label>
                <input
                  id="admin-user"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={L("Enter username", "أدخل اسم المستخدم", lang)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
                />
              </div>

              {isInitialSetup && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-display-name" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                    {L("Owner Display Name", "اسم المالك الظاهر", lang)}
                  </label>
                  <input
                    id="admin-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Abdo Kamel"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                  />
                </div>
              )}
            </div>

            {isInitialSetup && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                    {L("Assigned Role", "الدور المعين", lang)}
                  </span>
                  <div className="px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle text-sm font-mono">
                    Owner
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="admin-avatar-url" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                    {L("Owner Avatar URL", "رابط صورة المالك", lang)}
                  </label>
                  <input
                    id="admin-avatar-url"
                    type="text"
                    dir="ltr"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-pass" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                {L("Passphrase", "كلمة المرور", lang)}
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPass ? "text" : "password"}
                  autoComplete={isInitialSetup ? "new-password" : "current-password"}
                  required
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pe-10 px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? L("Hide passphrase", "إخفاء كلمة المرور", lang) : L("Show passphrase", "إظهار كلمة المرور", lang)}
                  className="absolute inset-y-0 end-0 px-3 inline-flex items-center text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {isInitialSetup && passphrase.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full ${
                          strength.score >= step
                            ? strength.score >= 3
                              ? "bg-emerald-500"
                              : "bg-amber-500"
                            : "bg-slate-200 dark:bg-slate-800"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                    {L("Strength:", "القوة:", lang)} {strength.label}
                    {strength.issues[0] ? ` · ${strength.issues[0]}` : ""}
                  </div>
                </div>
              )}
            </div>

            {isInitialSetup && (
              <div className="space-y-1.5">
                <label htmlFor="admin-pass-confirm" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                  {L("Confirm Passphrase", "تأكيد كلمة المرور", lang)}
                </label>
                <input
                  id="admin-pass-confirm"
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-session-ttl" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                {L("Session Lifetime (sessionStorage only)", "مدة الجلسة المؤمنة", lang)}
              </label>
              <select
                id="admin-session-ttl"
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
              >
                <option value={1}>{L("1 hour (strict)", "ساعة واحدة", lang)}</option>
                <option value={8}>{L("8 hours (workday)", "8 ساعات", lang)}</option>
                <option value={24}>{L("24 hours", "24 ساعة", lang)}</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || (!isInitialSetup && lockSeconds > 0)}
              className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-sm font-semibold hover:opacity-90 disabled:opacity-55 cursor-pointer"
            >
              {isInitialSetup ? <KeyRound className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {submitting
                  ? L("Deriving PBKDF2 key...", "جارٍ التحقق المشفر...", lang)
                  : isInitialSetup
                  ? L("Initialize Owner & Enter Workspace", "تهيئة المالك ودخول الإدارة", lang)
                  : L("Unlock Private Workspace", "فتح مساحة الإدارة الخاصة", lang)}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

