import React, { useState, useEffect, useCallback } from "react";
import {
  CloudUpload,
  Database,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import type { HubDatasets, Lang } from "../../types/hub";
import { L } from "../../utils/i18n";
import { listCustomPages } from "../../utils/pageBuilder";
import { listSurveyForms } from "../../utils/surveyForms";
import {
  checkAllDatasetsSyncStatus,
  uploadDatasetToCloud,
  type DatasetSyncItem,
} from "../../services/datasetSyncChecker";
import { ActionButton } from "../ActionButton";

export const DatasetSyncCheckerPanel: React.FC<{
  lang: Lang;
  data: HubDatasets;
  onNotify: (msg: string) => void;
}> = ({ lang, data, onNotify }) => {
  const [items, setItems] = useState<DatasetSyncItem[]>([]);
  const [checking, setChecking] = useState(false);
  const [uploadingAll, setUploadingAll] = useState(false);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const getLocalPayload = useCallback(
    (path: string): unknown => {
      if (path.includes("website.json")) return data.website;
      if (path.includes("profile.json")) return data.profileSettings;
      if (path.includes("github-sync.json")) return data.githubSyncSettings;
      if (path.includes("articles.json")) return { items: data.allArticlesRaw };
      if (path.includes("issues.json")) return { issues: data.issues };
      if (path.includes("projects.json")) return { items: data.projects };
      if (path.includes("knowledge.json") || path.includes("entries.json")) return { items: data.allKnowledgeRaw };
      if (path.includes("experience.json")) return data.experience;
      if (path.includes("assets.json")) return { assets: data.mediaAssets };
      if (path === "custom_pages") return { pages: listCustomPages() };
      if (path === "survey_forms") return { forms: listSurveyForms() };
      return null;
    },
    [data]
  );

  const runCheck = useCallback(async () => {
    setChecking(true);
    try {
      const res = await checkAllDatasetsSyncStatus(getLocalPayload);
      setItems(res);
      onNotify(L("Dataset cloud sync & upload status verified.", "تم التحقق من حالة مزامنة ورفع البيانات.", lang));
    } catch {
      onNotify(L("Sync telemetry check failed.", "فشل فحص حالة المزامنة.", lang));
    } finally {
      setChecking(false);
    }
  }, [getLocalPayload, lang, onNotify]);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  const handleUploadSingle = async (item: DatasetSyncItem) => {
    setActiveUploadId(item.id);
    setUploadProgress(20);
    try {
      const payload = getLocalPayload(item.path);
      await uploadDatasetToCloud(item.path, payload, (pct) => setUploadProgress(pct));
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: "synced", lastSyncedAt: new Date().toISOString() } : i))
      );
      onNotify(L(`Synchronized ${item.nameEn} to Firestore.`, `تم رفع ${item.nameAr} بنجاح إلى السحابة.`, lang));
    } catch {
      onNotify(L(`Upload failed for ${item.nameEn}.`, `فشل رفع ${item.nameAr}.`, lang));
    } finally {
      setActiveUploadId(null);
      setUploadProgress(0);
    }
  };

  const handleUploadAllToCloud = async () => {
    setUploadingAll(true);
    setUploadProgress(10);
    try {
      const total = items.length;
      for (let i = 0; i < total; i++) {
        const item = items[i];
        setActiveUploadId(item.id);
        const progressBase = Math.round(((i + 1) / total) * 100);
        setUploadProgress(progressBase);
        const payload = getLocalPayload(item.path);
        await uploadDatasetToCloud(item.path, payload);
      }
      const res = await checkAllDatasetsSyncStatus(getLocalPayload);
      setItems(res);
      onNotify(
        L(
          "All local datasets and editorial files synchronized with Firebase Firestore.",
          "تمت مزامنة جميع البيانات والملفات المحلية مع سحابة Firebase Firestore.",
          lang
        )
      );
    } catch {
      onNotify(L("Cloud synchronization interrupted during bulk upload.", "حدث انقطاع أثناء الرفع السحابي.", lang));
    } finally {
      setUploadingAll(false);
      setActiveUploadId(null);
      setUploadProgress(0);
    }
  };

  const filteredItems = items.filter((i) => (filterCategory === "all" ? true : i.category === filterCategory));
  const syncedCount = items.filter((i) => i.status === "synced").length;
  const totalCount = items.length;
  const syncPercentage = totalCount > 0 ? Math.round((syncedCount / totalCount) * 100) : 0;

  return (
    <section
      data-testid="dataset-sync-checker-panel"
      aria-labelledby="dataset-sync-checker-heading"
      className="space-y-6 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-6 sm:p-8"
    >
      {/* Editorial Sync Ledger Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-[var(--hub-border)]">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--hub-secondary)]">
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{L("Cloud Ledger & Sync Integrity", "سجل المزامنة السحابية وسلامة البيانات", lang)}</span>
          </div>
          <h2 id="dataset-sync-checker-heading" className="font-display text-2xl font-bold tracking-tight">
            {L("Datasets & Cloud Synchronization", "فاحص مزامنة البيانات والملفات", lang)}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed">
            {L(
              "Inspect synchronization status across all local datasets, editorial articles, media indexes, and publication settings synced to Firebase Firestore.",
              "تحقق من حالة مزامنة جميع مجموعات البيانات المحلية والمقالات وفهارس الوسائط والإعدادات مع Firebase Firestore.",
              lang
            )}
          </p>

          {/* Clean Hairline Progress Bar */}
          <div className="pt-2 space-y-1.5 max-w-lg">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--hub-text-muted)]">
              <span>{L("Firestore Sync Coverage", "تغطية المزامنة السحابية", lang)}</span>
              <span className="font-bold text-[var(--hub-text)]">
                {syncedCount}/{totalCount} ({syncPercentage}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-[var(--hub-control-radius)] bg-[var(--hub-bg)] border border-[var(--hub-border)] overflow-hidden">
              <div
                className="h-full bg-[var(--hub-secondary)] transition-all duration-300"
                style={{ width: `${syncPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <ActionButton
            type="button"
            variant="secondary"
            size="sm"
            data-testid="dataset-check-status-btn"
            loading={checking}
            loadingText={L("Checking...", "جارٍ الفحص...", lang)}
            disabled={uploadingAll}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => void runCheck()}
          >
            {L("Verify Sync Status", "فحص الحالة", lang)}
          </ActionButton>

          <ActionButton
            type="button"
            variant="primary"
            size="sm"
            data-testid="dataset-upload-all-btn"
            loading={uploadingAll}
            loadingText={L(`Uploading ${uploadProgress}%`, `رفع ${uploadProgress}%`, lang)}
            disabled={checking}
            icon={<UploadCloud className="w-4 h-4" />}
            onClick={() => void handleUploadAllToCloud()}
          >
            {L("Sync All to Cloud", "رفع ومزامنة الكل", lang)}
          </ActionButton>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: "all", labelEn: "All Datasets", labelAr: "كل البيانات" },
            { id: "settings", labelEn: "Settings", labelAr: "الإعدادات" },
            { id: "content", labelEn: "Editorial & Content", labelAr: "المحتوى والمدونة" },
            { id: "media", labelEn: "Media Vault", labelAr: "الوسائط" },
            { id: "forms", labelEn: "Pages & Forms", labelAr: "الصفحات والاستمارات" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCategory(tab.id)}
              className={`px-3 py-1.5 rounded-[var(--hub-control-radius)] border text-xs font-medium cursor-pointer transition-colors ${
                filterCategory === tab.id
                  ? "border-[var(--hub-primary)] bg-[var(--hub-primary)] text-[var(--hub-bg)] font-semibold"
                  : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)] hover:border-[var(--hub-secondary)] hover:text-[var(--hub-text)]"
              }`}
            >
              {L(tab.labelEn, tab.labelAr, lang)}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono tabular-nums text-[var(--hub-text-muted)]">
          {filteredItems.length} {L("datasets indexed", "مجموعة مفهرسة", lang)}
        </span>
      </div>

      {/* Editorial Datasets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const isUploading = activeUploadId === item.id;
          const isSynced = item.status === "synced";

          return (
            <article
              key={item.id}
              data-testid={`dataset-card-${item.id}`}
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--hub-text)] min-w-0">
                    <Database className="w-4 h-4 text-[var(--hub-secondary)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{L(item.nameEn, item.nameAr, lang)}</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider font-semibold shrink-0 ${
                      isSynced
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-[var(--hub-secondary)]"
                    }`}
                  >
                    {isSynced ? L("Synced", "متزامن", lang) : L("Local Only", "محلي فقط", lang)}
                  </span>
                </div>

                <div
                  className="text-[11px] font-mono text-[var(--hub-text-muted)] truncate border border-[var(--hub-border)] bg-[var(--hub-surface)] px-2.5 py-1 rounded-[var(--hub-control-radius)]"
                  title={item.path}
                >
                  {item.path}
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-[var(--hub-text-muted)] tabular-nums">
                  <span>
                    {item.itemCount} {L("records", "سجل", lang)}
                  </span>
                  <span className="uppercase text-[10px] tracking-wider">{item.category}</span>
                </div>

                {isUploading && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--hub-secondary)]">
                      <span>{L("Uploading...", "جارٍ الرفع...", lang)}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)] border border-[var(--hub-border)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--hub-secondary)] transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--hub-border)] flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[var(--hub-text-muted)] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--hub-secondary)]" aria-hidden="true" />
                  <span>{isSynced ? L("Firestore ready", "محفوظ سحابياً", lang) : L("Pending push", "بانتظار الرفع", lang)}</span>
                </span>

                <button
                  type="button"
                  data-testid={`dataset-upload-btn-${item.id}`}
                  disabled={isUploading || uploadingAll}
                  onClick={() => void handleUploadSingle(item)}
                  className="px-2.5 py-1 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5 text-[var(--hub-secondary)]" aria-hidden="true" />
                  <span>{isSynced ? L("Re-sync", "تحديث", lang) : L("Upload", "رفع", lang)}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
