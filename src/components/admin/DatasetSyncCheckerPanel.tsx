import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Binary,
  CheckCircle2,
  CloudUpload,
  Cpu,
  Database,
  FileCheck,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Zap,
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
      onNotify(L("Quantum dataset sync & upload telemetry verified.", "تم التحقق من قياسات مزامنة ورفع البيانات الكمية.", lang));
    } catch {
      onNotify(L("Telemetry audit failed.", "فشل فحص القياسات السحابية.", lang));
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
      onNotify(L(`Quantum uplink success: ${item.nameEn} synchronized.`, `تم رفع ${item.nameAr} بنجاح عبر الرابط الكمي.`, lang));
    } catch {
      onNotify(L(`Uplink failed for ${item.nameEn}.`, `فشل رفع ${item.nameAr}.`, lang));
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
          "All quantum datasets and files successfully synchronized with Firestore cloud matrix.",
          "تم بنجاح رفع ومزامنة جميع البيانات والملفات مع مصفوفة سحابة Firestore الكمية.",
          lang
        )
      );
    } catch {
      onNotify(L("Matrix uplink interrupted during bulk sync.", "حدث انقطاع في مزامنة المصفوفة.", lang));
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
      className="space-y-6 relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 p-6 sm:p-8 text-slate-100 shadow-2xl shadow-cyan-950/40"
    >
      {/* Holographic background ambient glow */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

      {/* Top Cybernetic Banner / Summary */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-cyan-500/20">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-lg shadow-cyan-500/20 animate-pulse">
              <Cpu className="w-6 h-6" aria-hidden="true" />
            </span>
            <h2
              id="dataset-sync-checker-heading"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-purple-400 flex items-center gap-2"
            >
              <span>{L("QUANTUM MATRIX SYNC & UPLINK TELEMETRY", "مصفوفة المزامنة الكمية وبث البيانات", lang)}</span>
              <Sparkles className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: "6s" }} />
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 max-w-3xl leading-relaxed font-mono">
            {L(
              "High-frequency quantum checker monitoring all local datasets, editorial blocks, media vaults, and settings. Real-time encrypted uplink to Firebase Firestore cloud cluster.",
              "مدقق كمي عالي التردد يراقب جميع البيانات المحلية، كتل التحرير، خزائن الوسائط، والإعدادات. رابط تشفير فوري ومباشر إلى سحابة Firebase Firestore.",
              lang
            )}
          </p>

          {/* Holographic Progress Bar */}
          <div className="pt-2 space-y-1.5 max-w-xl">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-cyan-300">
              <span className="inline-flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                {L("Cloud Matrix Sync Readiness", "جاهزية مزامنة السحابة الكمية", lang)}
              </span>
              <span className="font-bold">{syncPercentage}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-900 border border-cyan-500/30 p-0.5 overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-purple-500 transition-all duration-700 shadow-lg shadow-cyan-500/50"
                style={{ width: `${syncPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            data-testid="dataset-check-status-btn"
            disabled={checking || uploadingAll}
            onClick={() => void runCheck()}
            className="px-4 py-2.5 rounded-xl border border-cyan-500/40 bg-slate-900/80 hover:bg-slate-800/80 text-cyan-300 text-xs font-mono font-semibold inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 shadow-lg shadow-cyan-950"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
            <span>{L("RUN TELEMETRY SCAN", "إجراء فحص القياسات", lang)}</span>
          </button>

          <button
            type="button"
            data-testid="dataset-upload-all-btn"
            disabled={uploadingAll || checking}
            onClick={() => void handleUploadAllToCloud()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-teal-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white text-xs font-mono font-bold inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 shadow-xl shadow-cyan-600/30 border border-cyan-400/40"
          >
            <UploadCloud className={`w-4 h-4 ${uploadingAll ? "animate-bounce" : ""}`} />
            <span>
              {uploadingAll
                ? L(`UPLOADING MATRIX... ${uploadProgress}%`, `جارٍ الرفع للمصفوفة... ${uploadProgress}%`, lang)
                : L("UPLINK ALL TO CLOUD", "رفع ومزامنة الكل للسحابة", lang)}
            </span>
          </button>
        </div>
      </div>

      {/* Cybernetic Filter Matrix */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {[
            { id: "all", labelEn: "All Datasets & Files", labelAr: "جميع البيانات والملفات" },
            { id: "settings", labelEn: "Settings", labelAr: "الإعدادات" },
            { id: "content", labelEn: "Content & Journal", labelAr: "المحتوى والمدونة" },
            { id: "media", labelEn: "Media Assets", labelAr: "أصول الوسائط" },
            { id: "forms", labelEn: "Forms & Pages", labelAr: "الاستمارات والصفحات" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCategory(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-mono font-semibold cursor-pointer transition-all ${
                filterCategory === tab.id
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-300 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400/40"
                  : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-cyan-500/40 hover:text-slate-200"
              }`}
            >
              {L(tab.labelEn, tab.labelAr, lang)}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400/80 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-cyan-500/20">
          <Binary className="w-3.5 h-3.5 animate-pulse" />
          <span>{filteredItems.length} {L("nodes monitored", "عقدة مراقبة", lang)}</span>
        </div>
      </div>

      {/* Futuristic Datasets Cards Grid */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const isUploading = activeUploadId === item.id;
          const isSynced = item.status === "synced";

          return (
            <div
              key={item.id}
              data-testid={`dataset-card-${item.id}`}
              className="rounded-2xl border border-cyan-500/20 bg-slate-900/70 backdrop-blur-md p-5 flex flex-col justify-between gap-4 transition-all hover:border-cyan-500/50 hover:shadow-xl hover:shadow-cyan-950 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 min-w-0">
                    <Database className="w-4 h-4 text-cyan-400 shrink-0 group-hover:rotate-12 transition-transform" aria-hidden="true" />
                    <span className="truncate">{L(item.nameEn, item.nameAr, lang)}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-mono font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                      isSynced
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 shadow-md shadow-emerald-950"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300 shadow-md shadow-amber-950"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isSynced ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isSynced
                        ? L("SYNCED", "متزامن", lang)
                        : L("LOCAL ONLY", "محلي فقط", lang)}
                    </span>
                  </span>
                </div>

                <div className="text-[11px] font-mono text-slate-400 truncate bg-slate-950/60 px-2.5 py-1 rounded-lg border border-slate-800" title={item.path}>
                  {item.path}
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <Zap className="w-3 h-3 text-cyan-400" />
                    {item.itemCount} {L("records", "سجل", lang)}
                  </span>
                  <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 tracking-wider">
                    {item.category}
                  </span>
                </div>

                {isUploading && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-cyan-300">
                      <span className="animate-pulse">{L("Uplinking to matrix...", "جارٍ الرفع للمصفوفة...", lang)}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-950 border border-cyan-500/40 p-0.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-teal-400 shadow-md shadow-cyan-500/50 transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-cyan-500/10 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-400 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                  {isSynced
                    ? L("Secured in Firestore", "محفوظ في Firestore", lang)
                    : L("Pending cloud push", "بانتظار الرفع السحابي", lang)}
                </span>

                <button
                  type="button"
                  data-testid={`dataset-upload-btn-${item.id}`}
                  disabled={isUploading || uploadingAll}
                  onClick={() => void handleUploadSingle(item)}
                  className="px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-mono font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 shadow-md shadow-cyan-950"
                >
                  <CloudUpload className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {isSynced
                      ? L("Re-sync", "إعادة مزامنة", lang)
                      : L("Uplink Now", "رفع الآن", lang)}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
