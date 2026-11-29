import React, { useMemo, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Github, KeyRound, Lock, ShieldCheck, X, AlertCircle } from "lucide-react";
import type { Lang } from "../../types/hub";
import {
  createAccountAfterGithubLogin,
  evaluatePassphraseStrength,
  validateAdminUsername,
  type AdminAccountRecord,
  type AdminSessionRecord,
} from "../../utils/adminAuth";
import { encryptAndSaveTokenVault } from "../../utils/tokenVault";
import { L } from "../../utils/i18n";

export const PostLoginCredentialSetupModal: React.FC<{
  lang: Lang;
  session: AdminSessionRecord;
  githubToken: string;
  repoOwner: string;
  repoName: string;
  repoBranch: string;
  onCompleted: (result: {
    session: AdminSessionRecord;
    account: AdminAccountRecord;
    savedTokenVault: boolean;
  }) => void;
  onDefer: () => void;
}> = ({
  lang,
  session,
  githubToken,
  repoOwner,
  repoName,
  repoBranch,
  onCompleted,
  onDefer,
}) => {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState(session.displayName || session.githubLogin || "");
  const [passphrase, setPassphrase] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [saveToVault, setSaveToVault] = useState(Boolean(githubToken));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const usernameCheck = useMemo(() => {
    if (!username.trim()) return null;
    return validateAdminUsername(username);
  }, [username]);

  const strength = useMemo(() => evaluatePassphraseStrength(passphrase), [passphrase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const userStatus = validateAdminUsername(username);
    if (!userStatus.valid) {
      setError(
        userStatus.error ||
          L(
            "Choose a unique administrator username (at least 2 characters, no spaces).",
            "اختر اسم مستخدم فريداً للمسؤول (حرفان على الأقل بدون مسافات).",
            lang
          )
      );
      return;
    }

    if (!strength.valid) {
      setError(
        strength.issues[0] ||
          L(
            "Password must be at least 8 characters combining letters with numbers or symbols.",
            "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل مع أرقام أو رموز.",
            lang
          )
      );
      return;
    }

    if (passphrase !== confirmPass) {
      setError(L("Passwords do not match.", "كلمتا المرور غير متطابقتين.", lang));
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAccountAfterGithubLogin({
        sessionToken: session.sessionToken,
        username: userStatus.cleanUsername,
        displayName: displayName.trim() || userStatus.cleanUsername,
        passphrase,
      });

      if (!res.ok || !res.session || !res.account) {
        setError(
          res.error ||
            L("Could not create administrator credentials.", "تعذر إنشاء بيانات حساب المسؤول.", lang)
        );
        setSubmitting(false);
        return;
      }

      let savedTokenVault = false;
      if (saveToVault && githubToken.trim()) {
        try {
          await encryptAndSaveTokenVault({
            token: githubToken.trim(),
            passphrase,
            owner: repoOwner,
            repo: repoName,
            branch: repoBranch,
          });
          savedTokenVault = true;
        } catch {
          // Non-fatal: account creation succeeded; keep token in memory
        }
      }

      onCompleted({
        session: res.session,
        account: res.account,
        savedTokenVault,
      });
    } catch {
      setError(L("Failed to save credentials in this browser.", "تعذر حفظ بيانات الدخول في المتصفح.", lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-login-cred-title"
      data-testid="post-login-credential-setup"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--hub-border)] hub-surface shadow-xl p-6 sm:p-7 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400">
              <Github className="w-3.5 h-3.5" />
              <span>
                {L("GitHub Verified", "تم التحقق عبر GitHub", lang)} · @{session.githubLogin || "user"} · {session.role}
              </span>
            </div>
            <h2 id="post-login-cred-title" className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              {L("Create Your Unique Username & Password", "إنشاء اسم مستخدم وكلمة مرور فريدة", lang)}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed">
              {L(
                "You signed in with your GitHub token. Create a unique administrator username and strong password so you can sign in directly without re-entering your token each time.",
                "لقد سجّلت الدخول برمز GitHub. أنشئ اسم مستخدم فريداً وكلمة مرور قوية للدخول المباشر لاحقاً دون الحاجة لإعادة إدخال الرمز.",
                lang
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onDefer}
            aria-label={L("Remind me later", "تذكير لاحقاً", lang)}
            className="p-1.5 rounded-lg border border-[var(--hub-border)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            data-testid="post-login-error"
            className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="post-login-username" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                {L("Unique Username", "اسم المستخدم الفريد", lang)}
              </label>
              <input
                id="post-login-username"
                data-testid="post-login-username-input"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={L("e.g. abdo.studio", "مثال: abdo.studio", lang)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
              />
              {usernameCheck && (
                <div
                  data-testid="post-login-username-status"
                  className={`text-[11px] flex items-center gap-1.5 font-mono ${
                    usernameCheck.valid
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {usernameCheck.valid ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{L("Unique username available", "اسم المستخدم فريد ومتاح", lang)}</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{usernameCheck.error}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="post-login-display" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
                {L("Display Name", "الاسم الظاهر", lang)}
              </label>
              <input
                id="post-login-display"
                data-testid="post-login-display-name-input"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Abdo Kamel"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="post-login-pass" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
              {L("New Password", "كلمة المرور الجديدة", lang)}
            </label>
            <div className="relative">
              <input
                id="post-login-pass"
                data-testid="post-login-password-input"
                type={showPass ? "text" : "password"}
                autoComplete="new-password"
                required
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pe-10 px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? L("Hide password", "إخفاء كلمة المرور", lang) : L("Show password", "إظهار كلمة المرور", lang)}
                className="absolute inset-y-0 end-0 px-3 inline-flex items-center text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {passphrase.length > 0 && (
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

          <div className="space-y-1.5">
            <label htmlFor="post-login-pass-confirm" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
              {L("Confirm Password", "تأكيد كلمة المرور", lang)}
            </label>
            <input
              id="post-login-pass-confirm"
              data-testid="post-login-confirm-password-input"
              type={showPass ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
            />
          </div>

          {githubToken.trim() && (
            <label className="flex items-start gap-2.5 rounded-xl border border-[var(--hub-border)] hub-subtle p-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                data-testid="post-login-save-vault-checkbox"
                checked={saveToVault}
                onChange={(e) => setSaveToVault(e.target.checked)}
                className="mt-0.5"
              />
              <span className="space-y-0.5">
                <span className="font-semibold text-[var(--hub-text)] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  {L(
                    "Also lock my GitHub token in an AES-GCM-256 encrypted vault",
                    "حفظ رمز GitHub أيضاً داخل خزنة مشفرة بمعيار AES-GCM-256",
                    lang
                  )}
                </span>
                <span className="block text-[var(--hub-text-muted)]">
                  {L(
                    "Protected with this password via PBKDF2-SHA-256 (150,000 iterations) so you can unlock GitHub sync later.",
                    "محمية بهذه الكلمة عبر PBKDF2-SHA-256 لفتح مزامنة GitHub بسهولة لاحقاً.",
                    lang
                  )}
                </span>
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              data-testid="post-login-defer-btn"
              onClick={onDefer}
              className="h-10 px-4 rounded-lg border border-[var(--hub-border)] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              {L("Remind me later", "لاحقاً", lang)}
            </button>
            <button
              type="submit"
              data-testid="post-login-create-credentials-btn"
              disabled={submitting || (usernameCheck !== null && !usernameCheck.valid)}
              className="h-10 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-sm font-semibold hover:opacity-90 disabled:opacity-55 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {submitting
                  ? L("Hashing & Creating...", "جارٍ التشفير والإنشاء...", lang)
                  : L("Save Username & Password", "حفظ اسم المستخدم وكلمة المرور", lang)}
              </span>
            </button>
          </div>
        </form>

        <div className="pt-2 border-t border-[var(--hub-border)] flex items-center gap-2 text-[11px] font-mono text-[var(--hub-text-muted)]">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            {L(
              "PBKDF2-SHA-256 (120,000 iterations) · Plaintext passwords are never stored.",
              "تشفير PBKDF2-SHA-256 · لا يتم تخزين كلمات المرور النصية إطلاقاً.",
              lang
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
