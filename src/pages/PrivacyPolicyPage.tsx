import React, { useState } from "react";
import { Check, Copy, Database, Lock, ShieldCheck, Trash2 } from "lucide-react";
import type { HubDatasets, Lang } from "../types/hub";
import { L, loc } from "../utils/i18n";
import { getExistingPageConfig } from "../utils/pageBuilder";
import { resetVisitStore } from "../utils/visitInsights";
import { buildSectionRouteHref } from "../utils/shortUrlEngine";
import { ExistingPageBlocksSection } from "./PublicCustomPageView";

export const PrivacyPolicyPage: React.FC<{ data: HubDatasets; lang: Lang }> = ({ data, lang }) => {
  const pageConfig = getExistingPageConfig("privacy");
  const badgeOverride = pageConfig.customBadge ? loc(pageConfig.customBadge, lang) : "";
  const titleOverride = pageConfig.customTitle ? loc(pageConfig.customTitle, lang) : "";
  const subtitleOverride = pageConfig.customSubtitle ? loc(pageConfig.customSubtitle, lang) : "";

  const contactEmail = data.profileSettings.contact.email || "abdokamel200514@gmail.com";
  const siteName = data.website.siteName || "ABDO — Personal Digital Hub";
  const ownerName = loc(data.profileSettings.fullName, lang) || L("Abdo Kamel", "عبدو كامل", lang);

  const [analyticsCleared, setAnalyticsCleared] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleClearLocalAnalytics = () => {
    resetVisitStore();
    setAnalyticsCleared(true);
    window.setTimeout(() => setAnalyticsCleared(false), 3000);
  };

  const handleCopyEmail = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(contactEmail).then(() => {
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2000);
      });
    }
  };

  return (
    <div className="space-y-10" data-testid="privacy-policy-page">
      <header className="border-b border-[var(--hub-border)] pb-6 space-y-2">
        <div className="text-xs font-mono text-[var(--hub-secondary)]">
          {badgeOverride || L("Legal · Transparency · Zero-Backend Architecture", "الخصوصية والشفافية · بنية بدون خادم", lang)}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          {titleOverride || L("Privacy & Data Policy", "سياسة الخصوصية وحماية البيانات", lang)}
        </h1>
        <p className="text-base text-[var(--hub-text-muted)] max-w-3xl">
          {subtitleOverride ||
            L(
              `How ${siteName} operates as a client-side static application, what stays strictly in your browser, and how optional sync integrations work.`,
              `توضح هذه الصفحة آلية عمل منصة ${siteName} كتطبيق ويب ثابت بدون خوادم، وما يتم حفظه محلياً في متصفحك، وكيفية عمل التكاملات الاختيارية.`,
              lang
            )}
        </p>
        <div className="text-xs font-mono text-[var(--hub-text-muted)] pt-1">
          {L("Operator:", "المسؤول:", lang)} {ownerName} · {L("Updated:", "آخر تحديث:", lang)} 2026-11-30
        </div>
      </header>

      <ExistingPageBlocksSection pageId="privacy" position="top" lang={lang} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-[var(--hub-border)] hub-surface p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--hub-secondary)]">
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[var(--hub-text)]">
              {L("No Tracking Cookies", "لا ملفات تتبع خارجية", lang)}
            </h2>
          </div>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "This platform uses zero third-party advertising trackers, behavioral fingerprinting scripts, or external analytics servers.",
              "لا تستخدم المنصة أي ملفات تعريف ارتباط إعلانية أو خوادم تتبع خارجية أو بصمات سلوكية للزوار.",
              lang
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--hub-border)] hub-surface p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--hub-secondary)]">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[var(--hub-text)]">
              {L("AES-GCM-256 Encryption", "تشفير AES-GCM-256", lang)}
            </h2>
          </div>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "Administrative credentials use PBKDF2-SHA-256 hashes, and optional GitHub Personal Access Tokens are encrypted in-browser before storage.",
              "تُحفظ صلاحيات الإدارة بتجزئة PBKDF2-SHA-256 وتُشفّر رموز GitHub محلياً قبل تخزينها.",
              lang
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--hub-border)] hub-surface p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--hub-secondary)]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[var(--hub-text)]">
              {L("Full Data Ownership", "ملكية كاملة للبيانات", lang)}
            </h2>
          </div>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "Survey submissions, reading preferences, and draft edits stay on your device unless an administrator explicitly syncs to GitHub or Google Drive.",
              "تبقى استجابات الاستبيانات وتفضيلات القراءة على جهازك ما لم يقم المسؤول بمزامنتها يدوياً.",
              lang
            )}
          </p>
        </div>
      </div>

      <article className="w-full rounded-2xl border border-[var(--hub-border)] hub-surface p-6 sm:p-8 space-y-7">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold">
            {L("1. Local Browser Storage & Preferences", "1. التخزين المحلي وتفضيلات المتصفح", lang)}
          </h2>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "To remember your language choice (English or Arabic), light/dark theme polarity, typography scale, and local visit insights without needing a backend database, this site stores lightweight state inside your browser's localStorage and IndexedDB.",
              "لحفظ اختيار اللغة (العربية أو الإنجليزية) والوضع الفاتح/الداكن وحجم الخط وإحصائيات الزيارات المحلية دون الحاجة إلى قاعدة بيانات خلفية، تحفظ المنصة بيانات خفيفة في localStorage وIndexedDB داخل متصفحك.",
              lang
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold">
            {L("2. Survey Forms & Direct Submissions", "2. نماذج الاستبيانات والمشاركات المباشرة", lang)}
          </h2>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "When you submit feedback through a survey link (such as #(id?1234)), only the fields you explicitly fill out are recorded along with a submission timestamp. No IP addresses, geolocation coordinates, or hidden hardware identifiers are collected.",
              "عند إرسال نموذج استبيان (مثل #(id?1234))، تُسجّل الحقول التي أدخلتها فقط مع الطابع الزمني للإرسال. لا يتم جمع عناوين IP أو الموقع الجغرافي أو معرفات الجهاز.",
              lang
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold">
            {L("3. Third-Party Services & External Links", "3. الخدمات الخارجية والروابط", lang)}
          </h2>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "Public GitHub profile and repository analytics are fetched statically or via the public GitHub API. Administrators may optionally configure GitHub repository publishing or client-side Google Drive sync; those interactions occur directly between the user's browser and the respective API endpoints.",
              "يتم جلب إحصائيات GitHub العامة عبر ملفات البيانات الثابتة أو واجهة GitHub العامة. كما يمكن للمسؤول تفعيل النشر إلى GitHub أو المزامنة الاختيارية مع Google Drive مباشرة من المتصفح.",
              lang
            )}
          </p>
        </section>

        <section className="space-y-3 pt-2 border-t border-[var(--hub-border)]">
          <h2 className="font-display text-xl font-bold">
            {L("4. Clear Your Local Visit History", "4. مسح سجل الزيارات المحلي", lang)}
          </h2>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "You may clear all locally recorded page-visit counts stored in this browser at any time.",
              "يمكنك مسح جميع إحصائيات الزيارات المخزنة محلياً في هذا المتصفح في أي وقت.",
              lang
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="privacy-clear-analytics-btn"
              onClick={handleClearLocalAnalytics}
              className="px-4 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-red-500/50 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{L("Clear Local Visit Insights", "مسح إحصائيات الزيارات المحلية", lang)}</span>
            </button>
            {analyticsCleared && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{L("Local visit history cleared.", "تم مسح سجل الزيارات المحلي.", lang)}</span>
              </span>
            )}
          </div>
        </section>

        <section className="space-y-3 pt-2 border-t border-[var(--hub-border)]">
          <h2 className="font-display text-xl font-bold">
            {L("5. Privacy Questions & Contact", "5. الاستفسارات والتواصل حول الخصوصية", lang)}
          </h2>
          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "For data removal requests, security disclosures, or questions about how information is handled on this site, reach out directly:",
              "لأي استفسار يتعلق بالخصوصية أو طلب حذف بيانات أو الإبلاغ الأمني، تواصل مباشرة عبر:",
              lang
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <a
              href={`mailto:${encodeURIComponent(contactEmail)}`}
              className="px-3.5 py-2 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] font-semibold hover:opacity-90"
            >
              {contactEmail}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="px-3 py-2 rounded-lg border border-[var(--hub-border)] font-medium inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEmail ? L("Copied", "تم النسخ", lang) : L("Copy Email", "نسخ البريد", lang)}</span>
            </button>
            <a
              href={buildSectionRouteHref("contact")}
              className="px-3 py-2 rounded-lg border border-[var(--hub-border)] font-medium hover:border-[var(--hub-secondary)]"
            >
              {L("Contact Page →", "صفحة التواصل ←", lang)}
            </a>
          </div>
        </section>
      </article>

      <ExistingPageBlocksSection pageId="privacy" position="bottom" lang={lang} />
    </div>
  );
};
