import React from "react";
import {
  Activity,
  ArrowUpRight,
  FolderGit2,
  GitBranch,
  HardDrive,
  Lock,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { Lang } from "../../types/hub";
import type { AdminSessionRecord } from "../../utils/adminAuth";
import { canAccessAdminModule, type AdminWorkspaceSection } from "../../utils/adminPermissions";
import { formatDateTime, L } from "../../utils/i18n";
import {
  getPlatformHealthToneClasses,
  type PlatformConnectionSummary,
  type PlatformServiceId,
  type PlatformServiceStatusItem,
} from "../../utils/platformConnectionStatus";

function renderServiceIcon(item: PlatformServiceStatusItem) {
  const id: PlatformServiceId = item.id;
  if (id === "network_cache") {
    return item.health === "offline" ? (
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
    ) : (
      <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
    );
  }
  if (id === "github_repo") {
    return item.health === "locked" ? (
      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
    ) : (
      <FolderGit2 className="w-4 h-4 shrink-0" aria-hidden="true" />
    );
  }
  if (id === "github_sync") {
    return <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
  return <HardDrive className="w-4 h-4 shrink-0" aria-hidden="true" />;
}

export const PlatformConnectionStatusPanel: React.FC<{
  lang: Lang;
  summary: PlatformConnectionSummary;
  checking: boolean;
  session?: AdminSessionRecord;
  onCheckLive: () => void;
  onNavigateTab: (tab: AdminWorkspaceSection) => void;
}> = ({ lang, summary, checking, session, onCheckLive, onNavigateTab }) => {
  const overallTones = getPlatformHealthToneClasses(summary.overallHealth);
  const canOpen = (mod?: AdminWorkspaceSection) =>
    Boolean(mod && (!session || canAccessAdminModule(session, mod)));

  return (
    <section
      id="platform-connection-status"
      data-testid="platform-connection-status"
      data-overall-health={summary.overallHealth}
      aria-labelledby="platform-connection-heading"
      className="rounded-2xl border border-[var(--hub-border)] hub-surface p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="platform-connection-heading"
              className="font-display text-base sm:text-lg font-semibold inline-flex items-center gap-2"
            >
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>{L("Platform Connection Status", "حالة اتصال المنصات", lang)}</span>
            </h2>

            <span
              role="status"
              aria-live="polite"
              data-testid="platform-overall-health"
              data-health={summary.overallHealth}
              className={`px-2.5 py-0.5 rounded-md border text-[11px] font-mono font-semibold inline-flex items-center gap-1.5 ${overallTones.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${overallTones.dot}`} aria-hidden="true" />
              <span>{summary.overallLabel}</span>
            </span>
          </div>

          <p className="text-xs text-[var(--hub-text-muted)]">
            {L(
              "Live connectivity across network cache, encrypted GitHub PAT vault, repository sync API, and Google Drive media.",
              "حالة الاتصال الفورية عبر كاش الشبكة، خزنة رمز GitHub المشفرة، واجهة المزامنة، ووسائط Google Drive.",
              lang
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {summary.lastCheckedAt && (
            <span
              data-testid="platform-last-checked"
              className="text-[11px] font-mono text-[var(--hub-text-muted)]"
            >
              {L("Checked", "آخر فحص", lang)}: {formatDateTime(summary.lastCheckedAt, lang)}
            </span>
          )}
          <button
            type="button"
            data-testid="check-platform-connections-btn"
            disabled={checking}
            onClick={onCheckLive}
            className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>
              {checking
                ? L("Checking...", "جارٍ الفحص...", lang)
                : L("Check Live Connections", "فحص الاتصال الحي", lang)}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {summary.services.map((svc) => {
          const tones = getPlatformHealthToneClasses(svc.health);
          const actionable = svc.targetSection && svc.actionLabel && canOpen(svc.targetSection);
          return (
            <article
              key={svc.id}
              data-testid={`platform-card-${svc.id}`}
              data-platform-health={svc.health}
              className={`rounded-xl border ${tones.cardBorder} bg-[var(--hub-bg)] p-4 flex flex-col justify-between gap-3 min-w-0`}
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--hub-text)] min-w-0">
                    <span className="text-[var(--hub-text-muted)]">{renderServiceIcon(svc)}</span>
                    <span className="truncate">{svc.title}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold inline-flex items-center gap-1.5 shrink-0 ${tones.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${tones.dot}`} aria-hidden="true" />
                    <span>{svc.statusLabel}</span>
                  </span>
                </div>

                <div className="text-xs font-mono font-medium text-[var(--hub-text)] break-all" title={svc.summary}>
                  {svc.summary}
                </div>

                <p className="text-xs leading-relaxed text-[var(--hub-text-muted)] break-words">
                  {svc.detail}
                </p>
              </div>

              {actionable && svc.targetSection && (
                <div className="pt-2.5 border-t border-[var(--hub-border)]">
                  <button
                    type="button"
                    data-testid={`platform-action-${svc.id}`}
                    onClick={() => onNavigateTab(svc.targetSection!)}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{svc.actionLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
