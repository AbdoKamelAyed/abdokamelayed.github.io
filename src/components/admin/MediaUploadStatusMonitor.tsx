import React from "react";
import {
  Activity,
  Database,
  FolderGit2,
  HardDrive,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";
import type { Lang } from "../../types/hub";
import { formatDateTime, L } from "../../utils/i18n";
import {
  getMediaServiceToneClasses,
  type MediaUploadServiceId,
  type MediaUploadStatusSnapshot,
} from "../../utils/mediaUploadStatus";
import { ActionButton } from "../ActionButton";

function serviceIcon(id: MediaUploadServiceId) {
  if (id === "local") return <Database className="w-4 h-4 shrink-0" aria-hidden="true" />;
  if (id === "github") return <FolderGit2 className="w-4 h-4 shrink-0" aria-hidden="true" />;
  return <HardDrive className="w-4 h-4 shrink-0" aria-hidden="true" />;
}

export const MediaUploadStatusMonitor: React.FC<{
  lang: Lang;
  snapshot: MediaUploadStatusSnapshot;
  activeUploadMode: "upload" | "github" | "drive" | "url" | "code";
  onSelectServiceMode: (mode: "upload" | "github" | "drive") => void;
  onToggleAutoCheck: () => void;
  onCheckNow: () => void;
}> = ({
  lang,
  snapshot,
  activeUploadMode,
  onSelectServiceMode,
  onToggleAutoCheck,
  onCheckNow,
}) => {
  const modeForService = (id: MediaUploadServiceId): "upload" | "github" | "drive" => {
    if (id === "local") return "upload";
    if (id === "github") return "github";
    return "drive";
  };

  return (
    <section
      data-testid="media-upload-status-monitor"
      aria-labelledby="media-service-monitor-heading"
      className="rounded-2xl border border-[var(--hub-border)] hub-surface p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="media-service-monitor-heading"
              className="font-display text-base sm:text-lg font-semibold inline-flex items-center gap-2"
            >
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>{L("Media Upload Status by Service", "حالة رفع الوسائط حسب الخدمة", lang)}</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--hub-text-muted)]">
              {snapshot.readyServicesCount}/{snapshot.totalServices}{" "}
              {L("services ready", "خدمات جاهزة", lang)}
              {snapshot.activeUploadCount > 0 && (
                <>
                  {" "}
                  · {snapshot.activeUploadCount} {L("uploading", "قيد الرفع", lang)}
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-[var(--hub-text-muted)]">
            {L(
              "Continuously monitors upload readiness across Local IndexedDB, GitHub Repository Storage, and Google Drive.",
              "يفحص جاهزية الرفع باستمرار عبر التخزين المحلي IndexedDB ومستودع GitHub وخدمة Google Drive.",
              lang
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="media-continuous-check-toggle"
            aria-pressed={snapshot.autoCheckEnabled}
            onClick={onToggleAutoCheck}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              snapshot.autoCheckEnabled
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)]"
            }`}
          >
            {snapshot.autoCheckEnabled ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                <Pause className="w-3 h-3" aria-hidden="true" />
                <span>
                  {L("Live Check", "فحص مستمر", lang)} · {snapshot.nextCheckInSeconds}s
                </span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>{L("Auto-Check Paused", "الفحص التلقائي متوقف", lang)}</span>
              </>
            )}
          </button>

          <ActionButton
            type="button"
            data-testid="media-check-services-btn"
            variant="secondary"
            size="sm"
            loading={snapshot.checking}
            loadingText={L("Checking Services...", "جارٍ فحص الخدمات...", lang)}
            icon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={onCheckNow}
          >
            {L("Check Services Now", "فحص الخدمات الآن", lang)}
          </ActionButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {snapshot.services.map((svc) => {
          const tones = getMediaServiceToneClasses(svc.health);
          const targetMode = modeForService(svc.id);
          const isSelected = activeUploadMode === targetMode;
          const pct =
            svc.job.active && svc.job.totalCount && svc.job.totalCount > 0
              ? Math.max(
                  12,
                  Math.min(
                    100,
                    Math.round(((svc.job.completedCount || 0) / svc.job.totalCount) * 100)
                  )
                )
              : 0;

          return (
            <article
              key={svc.id}
              data-testid={`media-service-card-${svc.id}`}
              data-service-health={svc.health}
              className={`rounded-xl border ${
                isSelected ? "ring-1 ring-blue-500/40 border-blue-500/50" : tones.border
              } bg-[var(--hub-bg)] p-4 flex flex-col justify-between gap-3 min-w-0`}
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--hub-text)] min-w-0">
                    <span className="text-[var(--hub-text-muted)]">{serviceIcon(svc.id)}</span>
                    <span className="truncate">{svc.name}</span>
                  </div>
                  <span
                    data-testid={`media-service-badge-${svc.id}`}
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold inline-flex items-center gap-1.5 shrink-0 ${tones.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${tones.dot}`} aria-hidden="true" />
                    <span>{svc.statusLabel}</span>
                  </span>
                </div>

                <div className="text-[11px] font-mono text-[var(--hub-text-muted)] truncate" title={svc.targetLabel}>
                  {svc.targetLabel}
                </div>

                <p className="text-xs leading-relaxed text-[var(--hub-text)] break-words">
                  {svc.detail}
                </p>

                {svc.job.active && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-blue-600 dark:text-blue-400">
                      <span className="truncate">{svc.job.fileName || L("Uploading...", "جارٍ الرفع...", lang)}</span>
                      <span>
                        {svc.job.completedCount || 0}/{svc.job.totalCount || 1}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${tones.progress} transition-transform duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--hub-border)] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[var(--hub-text-muted)]">
                <span>
                  {svc.uploadCount} {L("assets", "ملفات", lang)}
                  {svc.lastCheckedAt ? ` · ${formatDateTime(svc.lastCheckedAt, lang)}` : ""}
                </span>

                <button
                  type="button"
                  data-testid={`media-select-service-${svc.id}`}
                  onClick={() => onSelectServiceMode(targetMode)}
                  className={`px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? "border-[var(--hub-primary)] bg-[var(--hub-primary)] text-[var(--hub-bg)]"
                      : "border-[var(--hub-border)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)]"
                  }`}
                >
                  {isSelected
                    ? L("Active Tab", "التبويب النشط", lang)
                    : L("Open", "فتح", lang)}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
