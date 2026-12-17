import React, { useMemo, useState } from "react";
import { Activity, BookMarked, BookOpen, CheckCircle2, Download, Eye, FolderGit2, History, Layers, PenSquare, RotateCcw, Settings2 } from "lucide-react";
import type { HubDatasets, Lang } from "../../types/hub";
import { clearLocalDrafts, getLocalDraftCount } from "../../services/dataService";
import { listAdminAccounts, type AdminAuditEntry, type AdminSessionRecord } from "../../utils/adminAuth";
import { canAccessAdminModule, type AdminWorkspaceSection } from "../../utils/adminPermissions";
import { calculateReadingTimeMinutes, countWords, validateCollectionSchema } from "../../utils/analytics";
import { formatDateTime, L, loc } from "../../utils/i18n";
import type { VisitInsightsStore } from "../../utils/visitInsights";
import type { PlatformConnectionSummary } from "../../utils/platformConnectionStatus";
import { AdminCharts } from "./AdminCharts";
import { PlatformConnectionStatusPanel } from "./PlatformConnectionStatusPanel";
import { ActionButton } from "../ActionButton";

export const AdminOverview: React.FC<{
  data: HubDatasets;
  lang: Lang;
  auditLog: AdminAuditEntry[];
  session?: AdminSessionRecord;
  visitStore?: VisitInsightsStore;
  platformStatus?: PlatformConnectionSummary;
  platformChecking?: boolean;
  onCheckPlatformStatus?: () => void;
  onNavigateTab: (tab: AdminWorkspaceSection) => void;
  onReloadFromSource: () => Promise<void>;
  onNotify: (msg: string) => void;
  onExportBundle: () => void;
}> = ({
  data,
  lang,
  auditLog,
  session,
  visitStore,
  platformStatus,
  platformChecking = false,
  onCheckPlatformStatus,
  onNavigateTab,
  onReloadFromSource,
  onNotify,
  onExportBundle,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [reloadingReset, setReloadingReset] = useState(false);
  const canOpen = (mod: AdminWorkspaceSection) => !session || canAccessAdminModule(session, mod);

  const metrics = useMemo(() => {
    const publishedArticles = data.allArticlesRaw.filter((a) => a.status === "published");
    const draftArticles = data.allArticlesRaw.filter((a) => a.status !== "published");
    const totalWords = data.allArticlesRaw.reduce(
      (sum, a) => sum + countWords(loc(a.content, lang)),
      0
    );
    const avgRead =
      data.allArticlesRaw.length > 0
        ? Math.round(
            data.allArticlesRaw.reduce(
              (sum, a) => sum + calculateReadingTimeMinutes(loc(a.content, lang)),
              0
            ) / data.allArticlesRaw.length
          )
        : 0;
    const featuredProjects = data.projects.filter((p) => p.featured).length;
    const totalStars = data.github.statistics.totalStarsReceived ?? 0;

    const projCheck = validateCollectionSchema({ items: data.projects });
    const artCheck = validateCollectionSchema({ items: data.allArticlesRaw });
    const knowCheck = validateCollectionSchema({ items: data.allKnowledgeRaw });
    const expCheck = validateCollectionSchema({ items: data.experience.items });

    const allValid = projCheck.valid && artCheck.valid && knowCheck.valid && expCheck.valid;
    const totalErrors =
      projCheck.errors.length + artCheck.errors.length + knowCheck.errors.length + expCheck.errors.length;

    const categoryCounts = new Map<string, number>();
    for (const a of data.allArticlesRaw) {
      categoryCounts.set(a.type, (categoryCounts.get(a.type) || 0) + 1);
    }

    return {
      publishedCount: publishedArticles.length,
      draftCount: draftArticles.length,
      totalWords,
      avgRead,
      featuredProjects,
      totalStars,
      allValid,
      totalErrors,
      categoryCounts: [...categoryCounts.entries()],
    };
  }, [data, lang]);

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">{L("Published Articles", "مقالات منشورة", lang)}</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">{metrics.publishedCount}</div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5 tabular-nums">
            {metrics.draftCount} {L("drafts", "مسودات", lang)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">{L("Total Words", "إجمالي الكلمات", lang)}</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">{metrics.totalWords.toLocaleString()}</div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5 tabular-nums">
            ~{metrics.avgRead} {L("min avg read", "د متوسط القراءة", lang)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">{L("Projects", "المشاريع", lang)}</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">{data.projects.length}</div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5 tabular-nums">
            {metrics.featuredProjects} {L("featured", "مميزة", lang)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">{L("Issues & Media", "الأعداد والوسائط", lang)}</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
            {data.issues.length} / {data.mediaAssets.length}
          </div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5 tabular-nums">
            {data.allKnowledgeRaw.length} {L("knowledge", "معرفة", lang)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">{L("GitHub Repos", "مستودعات GitHub", lang)}</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">{data.github.repositories.length}</div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5 tabular-nums">
            {metrics.totalStars} {L("stars", "نجمة", lang)} · {data.github.syncMeta.syncStatus}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">{L("Local Drafts", "المسودات المحلية", lang)}</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">{getLocalDraftCount()}</div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5">
            {metrics.allValid ? L("Schemas clean", "المخططات سليمة", lang) : `${metrics.totalErrors} ${L("errors", "أخطاء", lang)}`}
          </div>
        </div>
      </div>

      {platformStatus && onCheckPlatformStatus && (
        <PlatformConnectionStatusPanel
          lang={lang}
          summary={platformStatus}
          checking={platformChecking}
          session={session}
          onCheckLive={onCheckPlatformStatus}
          onNavigateTab={onNavigateTab}
        />
      )}

      {/* Quick Actions Bar */}
      <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-base font-semibold">{L("Quick Operations", "العمليات السريعة", lang)}</h2>
          <p className="text-xs text-[var(--hub-text-muted)]">
            {L("Jump directly to editorial publishing, project management, or full JSON dataset backup.", "انتقل مباشرة إلى المحرر، إدارة المشاريع، أو تصدير نسخة احتياطية كاملة.", lang)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canOpen("editor") && (
            <button
              type="button"
              onClick={() => onNavigateTab("editor")}
              className="px-3.5 py-2 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PenSquare className="w-3.5 h-3.5" />
              <span>{L("Open Rich Editor", "فتح المحرر المتقدم", lang)}</span>
            </button>
          )}
          {canOpen("media") && (
            <button
              type="button"
              onClick={() => onNavigateTab("media")}
              className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{L("Media Library", "مكتبة الوسائط", lang)}</span>
            </button>
          )}
          {canOpen("issues") && (
            <button
              type="button"
              onClick={() => onNavigateTab("issues")}
              className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>{L("Issues & PDF Maker", "الأعداد وصانع PDF", lang)}</span>
            </button>
          )}
          {canOpen("projects") && (
            <button
              type="button"
              onClick={() => onNavigateTab("projects")}
              className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>{L("Projects", "المشاريع", lang)}</span>
            </button>
          )}
          {canOpen("visits") && (
            <button
              type="button"
              onClick={() => onNavigateTab("visits")}
              className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {L("Visit Insights", "تحليلات الزيارات", lang)}
                {visitStore ? ` (${visitStore.totalVisits})` : ""}
              </span>
            </button>
          )}
          {canOpen("versions") && (
            <button
              type="button"
              onClick={() => onNavigateTab("versions")}
              className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>{L("Versions Timeline", "الخط الزمني للإصدارات", lang)}</span>
            </button>
          )}
          {canOpen("settings") && (
            <button
              type="button"
              onClick={() => onNavigateTab("settings")}
              className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{L("SEO & Settings", "SEO والإعدادات", lang)}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportBundle}
            className="px-3.5 py-2 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{L("Export Full Backup", "تصدير نسخة كاملة", lang)}</span>
          </button>
        </div>
      </div>

      {/* Data-Driven Role-Tailored SVG Analytics Charts */}
      <AdminCharts
        data={data}
        lang={lang}
        role={session?.role || "Owner"}
        accounts={listAdminAccounts()}
        auditLog={auditLog}
      />

      {/* Main Analytics + Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Content Mix & Integrity */}
        <section className="lg:col-span-6 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>{L("Editorial Mix & Schema Integrity", "توزيع المحتوى وسلامة البيانات", lang)}</span>
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {metrics.allValid ? L("All Valid", "الكل سليم", lang) : `${metrics.totalErrors} errors`}
            </span>
          </div>

          <div className="space-y-3">
            {metrics.categoryCounts.map(([cat, count]) => {
              const pct = data.allArticlesRaw.length > 0 ? Math.round((count / data.allArticlesRaw.length) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono">{cat}</span>
                    <span className="font-mono tabular-nums text-[var(--hub-text-muted)]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-[var(--hub-control-radius)] bg-[var(--hub-bg)] border border-[var(--hub-border)] overflow-hidden">
                    <div
                      className="h-full"
                      style={{ width: `${pct}%`, backgroundColor: "var(--hub-secondary)" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[var(--hub-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[var(--hub-text-muted)]">
              {L("Last GitHub Sync:", "آخر مزامنة GitHub:", lang)}{" "}
              <span className="font-mono text-[var(--hub-text)]">
                {formatDateTime(data.github.syncMeta.lastSuccessfulSync, lang)}
              </span>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-600/40 text-red-700 dark:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{L("Reset Local Drafts", "مسح المسودات المحلية", lang)}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-red-600 dark:text-red-400">{L("Revert all local edits?", "تأكيد المسح؟", lang)}</span>
                <ActionButton
                  type="button"
                  variant="danger"
                  size="xs"
                  loading={reloadingReset}
                  loadingText={L("Reloading...", "جارٍ التحديث...", lang)}
                  onClick={async () => {
                    setReloadingReset(true);
                    try {
                      clearLocalDrafts();
                      await onReloadFromSource();
                      setConfirmReset(false);
                      onNotify(L("Cleared local drafts and reloaded published JSON.", "تم مسح المسودات المحلية وإعادة تحميل البيانات.", lang));
                    } finally {
                      setReloadingReset(false);
                    }
                  }}
                >
                  {L("Confirm", "تأكيد", lang)}
                </ActionButton>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded border border-[var(--hub-border)] cursor-pointer"
                >
                  {L("Cancel", "إلغاء", lang)}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Audit Trail & Recent Commits */}
        <section className="lg:col-span-6 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold inline-flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--hub-secondary)]" />
            <span>{L("Admin Audit Trail & Activity", "سجل عمليات الإدارة والنشاط", lang)}</span>
          </h2>

          {auditLog.length > 0 ? (
            <ul className="divide-y divide-[var(--hub-border)]">
              {auditLog.slice(0, 6).map((entry) => (
                <li key={entry.id} className="py-2.5 flex items-baseline justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--hub-text)]">{entry.action}</span>
                    <span className="text-[var(--hub-text-muted)]"> — {entry.target}</span>
                    <span className="ms-2 font-mono text-[11px] text-[var(--hub-text-muted)]">({entry.actor})</span>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--hub-text-muted)] shrink-0">
                    {formatDateTime(entry.timestamp, lang)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--hub-text-muted)]">
              {L("No admin edits recorded in this browser yet. Recent repository commits:", "لا توجد تعديلات محلية مسجلة بعد. أحدث التزامات المستودع:", lang)}
            </p>
          )}

          {data.github.commits.length > 0 && (
            <div className="pt-3 border-t border-[var(--hub-border)] space-y-2">
              <div className="text-xs font-semibold text-[var(--hub-text-muted)]">
                {L("Latest GitHub Commits", "أحدث التزامات GitHub", lang)}
              </div>
              <ul className="space-y-1.5 text-xs">
                {data.github.commits.slice(0, 3).map((c) => (
                  <li key={c.id} className="flex items-baseline justify-between gap-2">
                    <span className="truncate">
                      <span className="font-mono text-[var(--hub-secondary)]">{c.shortSha}</span> {c.message}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--hub-text-muted)] shrink-0">{c.repo}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
