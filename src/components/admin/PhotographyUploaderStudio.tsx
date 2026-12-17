import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import type { Lang, MediaAssetRecord } from "../../types/hub";
import { saveMediaBlob } from "../../services/mediaLibraryService";
import { formatBytesCompact, slugify } from "../../utils/analytics";
import {
  classifyMediaSubGenre,
  generatePublicationId,
  resolveMediaPublicationId,
} from "../../utils/hubSections";
import { L, loc } from "../../utils/i18n";
import { useIndexedDbObjectUrl } from "../../hooks/useIndexedDbObjectUrl";
import { ActionButton } from "../ActionButton";

interface PhotoAdjustmentsState {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  zoom: number;
}

const DEFAULT_ADJ: PhotoAdjustmentsState = {
  brightness: 100,
  contrast: 104,
  saturation: 104,
  warmth: 0,
  zoom: 100,
};

const StudioPhotoImg: React.FC<{
  url: string;
  alt: string;
  style?: React.CSSProperties;
  className?: string;
}> = ({ url, alt, style, className = "w-full h-full object-cover" }) => {
  const { resolvedUrl } = useIndexedDbObjectUrl(url);
  const src = resolvedUrl || url;
  if (!src) return null;
  return <img src={src} alt={alt} referrerPolicy="no-referrer" style={style} className={className} />;
};

export const PhotographyUploaderStudio: React.FC<{
  lang: Lang;
  mediaAssets: MediaAssetRecord[];
  onPersistAssets: (nextAssets: MediaAssetRecord[], action: string, target: string) => void;
  onSelectAsset: (assetId: string) => void;
  onNotify: (msg: string) => void;
  onMonitorStart?: (fileName: string, totalCount: number) => void;
  onMonitorUpdate?: (fileName: string, completedCount: number, totalCount: number) => void;
  onMonitorDone?: (fileName: string) => void;
  onMonitorFail?: (err: string) => void;
}> = ({
  lang,
  mediaAssets,
  onPersistAssets,
  onSelectAsset,
  onNotify,
  onMonitorStart,
  onMonitorUpdate,
  onMonitorDone,
  onMonitorFail,
}) => {
  const creaPhotos = useMemo(
    () => mediaAssets.filter((m) => m.mediaType === "image"),
    [mediaAssets]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [transitionMode, setTransitionMode] = useState<"crossfade" | "slide-zoom">("slide-zoom");
  const [compareSplit, setCompareSplit] = useState(55);
  const [adj, setAdj] = useState<PhotoAdjustmentsState>(DEFAULT_ADJ);

  const [subGenre, setSubGenre] = useState<"photography" | "photo" | "design">("photography");
  const [titleEn, setTitleEn] = useState("");
  const [captionEn, setCaptionEn] = useState("");
  const [exifSummary, setExifSummary] = useState("50mm · f/1.8 · 1/200s · ISO 160");
  const [pubIdDraft, setPubIdDraft] = useState(() =>
    generatePublicationId({ section: "crea", entityKind: "media", entityId: `photo-${Date.now()}` })
  );

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number; file: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const safeIdx = creaPhotos.length > 0 ? Math.min(activeIndex, creaPhotos.length - 1) : 0;
  const activePhoto = creaPhotos[safeIdx] || null;

  useEffect(() => {
    if (!activePhoto) return;
    setAdj({
      brightness: activePhoto.photoAdjustments?.brightness ?? 104,
      contrast: activePhoto.photoAdjustments?.contrast ?? 108,
      saturation: activePhoto.photoAdjustments?.saturate ?? 106,
      warmth: activePhoto.photoAdjustments?.warmth ?? 0,
      zoom: 100,
    });
    const sub = classifyMediaSubGenre(activePhoto);
    if (sub === "photography" || sub === "photo" || sub === "design") {
      setSubGenre(sub);
    }
    setExifSummary(activePhoto.exifSummary || "50mm · f/2.0 · 1/160s · ISO 100");
  }, [activePhoto?.id]);

  useEffect(() => {
    if (!autoPlay || creaPhotos.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % creaPhotos.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [autoPlay, creaPhotos.length]);

  const filterCss = `brightness(${adj.brightness}%) contrast(${adj.contrast}%) saturate(${adj.saturation}%) sepia(${adj.warmth}%)`;

  const handlePhotoFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      onNotify(L("Please select image files (JPG, PNG, WebP).", "يرجى اختيار ملفات صور صالحة.", lang));
      return;
    }

    setUploading(true);
    onMonitorStart?.(imageFiles[0].name, imageFiles.length);
    const ts = new Date().toISOString();
    const added: MediaAssetRecord[] = [];

    try {
      for (let i = 0; i < imageFiles.length; i += 1) {
        const file = imageFiles[i];
        setUploadProgress({ done: i, total: imageFiles.length, file: file.name });
        onMonitorUpdate?.(file.name, i, imageFiles.length);

        const baseSlug = slugify(file.name.replace(/\.[^.]+$/, "")) || "frame";
        const id = `asset-crea-${baseSlug}-${Date.now().toString(36).slice(-4)}`;
        await saveMediaBlob(id, file);

        const pubId =
          imageFiles.length === 1 && pubIdDraft.trim()
            ? pubIdDraft.trim()
            : generatePublicationId({ section: "crea", entityKind: "media", entityId: id, publishedAt: ts });

        added.push({
          id,
          publicationId: pubId,
          hubSection: "crea",
          subGenre,
          title: {
            en: titleEn.trim() || file.name.replace(/\.[^.]+$/, ""),
            ar: titleEn.trim() || file.name.replace(/\.[^.]+$/, ""),
          },
          mediaType: "image",
          mimeType: file.type || "image/jpeg",
          url: `idb://${id}`,
          storageMode: "indexeddb",
          fileName: file.name,
          sizeBytes: file.size,
          exifSummary: exifSummary.trim() || undefined,
          photoAdjustments: {
            brightness: adj.brightness,
            contrast: adj.contrast,
            saturate: adj.saturation,
            warmth: adj.warmth,
          },
          caption: {
            en: captionEn.trim() || `CREA ${subGenre} frame (${file.name})`,
            ar: captionEn.trim() || file.name,
          },
          tags: ["crea", subGenre, "photography"],
          createdAt: ts,
          updatedAt: ts,
          status: "published",
          source: "crea-photo-studio",
        });
        setUploadProgress({ done: i + 1, total: imageFiles.length, file: file.name });
      }

      if (added.length > 0) {
        const next = [...added, ...mediaAssets];
        onPersistAssets(next, "Uploaded CREA Photography", added.map((a) => a.fileName || a.id).join(", "));
        onSelectAsset(added[0].id);
        setActiveIndex(0);
        setTitleEn("");
        setCaptionEn("");
        setPubIdDraft(
          generatePublicationId({ section: "crea", entityKind: "media", entityId: `photo-${Date.now()}` })
        );
        onMonitorDone?.(added[added.length - 1].fileName || added[0].id);
        onNotify(
          L(
            `Uploaded ${added.length} frame(s) to CREA Studio with Publication IDs.`,
            `تم رفع ${added.length} صورة إلى استوديو CREA مع أرقام النشر الخاصة بها.`,
            lang
          )
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      onMonitorFail?.(msg);
      onNotify(msg);
    } finally {
      setUploading(false);
      window.setTimeout(() => setUploadProgress(null), 1200);
    }
  };

  const handleSaveActiveAdjustments = () => {
    if (!activePhoto) return;
    const ts = new Date().toISOString();
    const next = mediaAssets.map((item) =>
      item.id === activePhoto.id
        ? {
            ...item,
            hubSection: "crea" as const,
            subGenre,
            exifSummary: exifSummary.trim() || item.exifSummary,
            photoAdjustments: {
              brightness: adj.brightness,
              contrast: adj.contrast,
              saturate: adj.saturation,
              warmth: adj.warmth,
            },
            updatedAt: ts,
          }
        : item
    );
    onPersistAssets(next, "Updated CREA Photo Grading", activePhoto.id);
    onNotify(
      L(
        `Saved color grading & CREA metadata for ${resolveMediaPublicationId(activePhoto)}.`,
        `تم حفظ إعدادات الإضاءة والبيانات للصورة ${resolveMediaPublicationId(activePhoto)}.`,
        lang
      )
    );
  };

  return (
    <section
      data-testid="photography-uploader-studio"
      className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hub-border)] pb-4">
        <div>
          <h2 className="font-display text-xl font-bold inline-flex items-center gap-2">
            <Camera className="w-5 h-5 text-[var(--hub-secondary)]" />
            <span>{L("CREA Photography Studio & Transition Slider", "استوديو رفع ومعالجة صور CREA", lang)}</span>
          </h2>
          <p className="text-xs text-[var(--hub-text-muted)] mt-0.5">
            {L(
              "Upload photography or designs directly to CREA, tune light sliders with live before/after split preview, and assign Publication IDs.",
              "ارفع الصور والتصاميم إلى قسم CREA مع شرائح مقارنة فورية وضبط الإضاءة وتوليد رقم النشر تلقائياً.",
              lang
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--hub-border)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTransitionMode("slide-zoom")}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                transitionMode === "slide-zoom" ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]" : "text-[var(--hub-text-muted)]"
              }`}
            >
              {L("Slide & Zoom", "تحريك وتقريب", lang)}
            </button>
            <button
              type="button"
              onClick={() => setTransitionMode("crossfade")}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                transitionMode === "crossfade" ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]" : "text-[var(--hub-text-muted)]"
              }`}
            >
              {L("Crossfade", "تلاشي ناعم", lang)}
            </button>
          </div>
          <button
            type="button"
            data-testid="photo-studio-autoplay-btn"
            onClick={() => setAutoPlay((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[var(--hub-secondary)]"
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlay ? L("Pause Reel", "إيقاف العرض", lang) : L("Play Reel", "تشغيل العرض", lang)}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Upload Dropzone & Metadata */}
        <div className="xl:col-span-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void handlePhotoFilesUpload(e.dataTransfer.files);
            }}
            className={`rounded-[var(--hub-card-radius)] border-2 border-dashed p-5 text-center space-y-3 transition-colors ${
              dragActive
                ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/8"
                : "border-[var(--hub-border)] hub-subtle"
            }`}
          >
            <UploadCloud className="w-8 h-8 mx-auto text-[var(--hub-secondary)]" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                {L("Drop photography frames or design plates", "اسحب الصور أو التصاميم هنا", lang)}
              </p>
              <p className="text-xs text-[var(--hub-text-muted)]">
                {L("Indexed in CREA gallery with instant transition preview.", "تُفهرس في معرض CREA وتظهر فوراً في شريط العرض.", lang)}
              </p>
            </div>
            <input
              ref={photoInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => {
                void handlePhotoFilesUpload(e.target.files);
                e.target.value = "";
              }}
              aria-label={L("Select photography images", "اختر صوراً للرفع", lang)}
              className="sr-only"
            />
            <ActionButton
              type="button"
              data-testid="photo-studio-upload-btn"
              variant="primary"
              size="sm"
              loading={uploading}
              loadingText={L("Uploading Frames...", "جارٍ رفع الصور...", lang)}
              icon={<Camera className="w-4 h-4" />}
              onClick={() => photoInputRef.current?.click()}
            >
              {L("Upload Photos to CREA", "رفع صور إلى CREA", lang)}
            </ActionButton>

            {uploadProgress && (
              <div data-testid="photo-studio-progress" className="text-left space-y-1 pt-2">
                <div className="flex justify-between text-[11px] font-mono text-[var(--hub-text-muted)]">
                  <span className="truncate">{uploadProgress.file}</span>
                  <span>
                    {uploadProgress.done}/{uploadProgress.total}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-[var(--hub-control-radius)] bg-[var(--hub-bg)] border border-[var(--hub-border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--hub-secondary)] transition-transform duration-300 origin-left"
                    style={{
                      transform: `scaleX(${uploadProgress.done / Math.max(1, uploadProgress.total)})`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="photo-subgenre" className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("CREA Sub-Category", "التصنيف الفرعي", lang)}
                </label>
                <select
                  id="photo-subgenre"
                  value={subGenre}
                  onChange={(e) => setSubGenre(e.target.value as "photography" | "photo" | "design")}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
                >
                  <option value="photography">{L("Photography", "تصوير فوتوغرافي", lang)}</option>
                  <option value="photo">{L("Photos", "صور مختارة", lang)}</option>
                  <option value="design">{L("Designs", "تصاميم", lang)}</option>
                </select>
              </div>
              <div>
                <label htmlFor="photo-pub-id" className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Publication ID", "رقم النشر", lang)}
                </label>
                <input
                  id="photo-pub-id"
                  type="text"
                  dir="ltr"
                  value={pubIdDraft}
                  onChange={(e) => setPubIdDraft(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
                />
              </div>
            </div>

            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder={L("Frame title override (optional)", "عنوان مخصص للصورة (اختياري)", lang)}
              className="w-full px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
            />
            <input
              type="text"
              value={captionEn}
              onChange={(e) => setCaptionEn(e.target.value)}
              placeholder={L("Editorial caption / story note", "وصف أو قصة اللقطة", lang)}
              className="w-full px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
            />
            <input
              type="text"
              dir="ltr"
              value={exifSummary}
              onChange={(e) => setExifSummary(e.target.value)}
              placeholder="50mm · f/1.8 · 1/200s · ISO 160"
              className="w-full px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
            />
          </div>

          {/* Real-time Adjustment Sliders */}
          <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
                <span>{L("Optical Grading Sliders", "شرائح معالجة الضوء واللون", lang)}</span>
              </span>
              <button
                type="button"
                onClick={() => setAdj(DEFAULT_ADJ)}
                className="text-[11px] font-mono text-[var(--hub-secondary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{L("Reset", "استعادة", lang)}</span>
              </button>
            </div>

            {(
              [
                ["brightness", L("Exposure / Brightness", "السطوع", lang), 60, 150, "%"],
                ["contrast", L("Contrast", "التباين", lang), 60, 160, "%"],
                ["saturation", L("Saturation", "التشبع اللوني", lang), 0, 180, "%"],
                ["warmth", L("Film Warmth", "دفء الفيلم", lang), 0, 60, "%"],
                ["zoom", L("Optical Zoom", "التقريب", lang), 100, 175, "%"],
              ] as [keyof PhotoAdjustmentsState, string, number, number, string][]
            ).map(([key, label, min, max, unit]) => (
              <label key={key} className="block space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-[var(--hub-text-muted)]">
                  <span>{label}</span>
                  <span className="tabular-nums">
                    {adj[key]}
                    {unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={adj[key]}
                  data-testid={`photo-slider-${key}`}
                  onChange={(e) => setAdj((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                  className="w-full accent-[var(--hub-secondary)] cursor-pointer"
                />
              </label>
            ))}

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setAdj({ brightness: 108, contrast: 112, saturation: 116, warmth: 8, zoom: 100 })}
                className="px-2 py-1 rounded border border-[var(--hub-border)] bg-[var(--hub-bg)] text-[11px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[var(--hub-secondary)]" />
                <span>{L("Daylight", "إضاءة نهارية", lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdj({ brightness: 102, contrast: 124, saturation: 0, warmth: 0, zoom: 100 })}
                className="px-2 py-1 rounded border border-[var(--hub-border)] bg-[var(--hub-bg)] text-[11px] cursor-pointer"
              >
                {L("Monochrome", "أحادي اللون", lang)}
              </button>
              {activePhoto && (
                <button
                  type="button"
                  data-testid="save-photo-grading-btn"
                  onClick={handleSaveActiveAdjustments}
                  className="ms-auto px-3 py-1 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>{L("Save Grading", "حفظ المعالجة", lang)}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Interactive Showcase Stage & Comparison Slider */}
        <div className="xl:col-span-7 space-y-4">
          {activePhoto ? (
            <>
              <div
                data-testid="photo-studio-stage"
                className="relative rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[#0D0D0C] aspect-[16/10] overflow-hidden select-none"
              >
                {/* Graded Layer */}
                <div
                  key={`${activePhoto.id}-${transitionMode}`}
                  className="absolute inset-0 transition-[transform,opacity] duration-500 ease-out"
                  style={{
                    transform:
                      transitionMode === "slide-zoom"
                        ? `scale(${(adj.zoom / 100).toFixed(2)})`
                        : "scale(1)",
                    filter: filterCss,
                  }}
                >
                  <StudioPhotoImg url={activePhoto.url} alt={loc(activePhoto.title, lang)} />
                </div>

                {/* Original Unadjusted Layer (Split Clip) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                >
                  <StudioPhotoImg
                    url={activePhoto.url}
                    alt={`${loc(activePhoto.title, lang)} original`}
                    style={{ transform: `scale(${(adj.zoom / 100).toFixed(2)})` }}
                  />
                </div>

                {/* Vertical Split Marker */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 w-0.5 bg-white pointer-events-none"
                  style={{ left: `${compareSplit}%` }}
                />

                <div className="absolute top-3 start-3 px-2 py-0.5 rounded-[var(--hub-control-radius)] bg-[#0D0D0C]/85 text-white text-[11px] font-mono">
                  {L("Original", "الأصل", lang)}
                </div>
                <div className="absolute top-3 end-3 px-2 py-0.5 rounded-[var(--hub-control-radius)] bg-[#0D0D0C]/85 text-white text-[11px] font-mono">
                  {resolveMediaPublicationId(activePhoto)}
                </div>

                {creaPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      data-testid="studio-slide-prev"
                      aria-label={L("Previous frame", "الإطار السابق", lang)}
                      onClick={() => setActiveIndex((prev) => (prev - 1 + creaPhotos.length) % creaPhotos.length)}
                      className="absolute start-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-[var(--hub-control-radius)] bg-[#0D0D0C]/85 text-white border border-white/20 inline-flex items-center justify-center hover:bg-[var(--hub-secondary)] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                    </button>
                    <button
                      type="button"
                      data-testid="studio-slide-next"
                      aria-label={L("Next frame", "الإطار التالي", lang)}
                      onClick={() => setActiveIndex((prev) => (prev + 1) % creaPhotos.length)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-[var(--hub-control-radius)] bg-[#0D0D0C]/85 text-white border border-white/20 inline-flex items-center justify-center hover:bg-[var(--hub-secondary)] transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                  </>
                )}
              </div>

              {/* Comparison Slider Bar & Info */}
              <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{loc(activePhoto.title, lang)}</div>
                    <div className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                      {activePhoto.fileName || activePhoto.id}
                      {activePhoto.sizeBytes ? ` · ${formatBytesCompact(activePhoto.sizeBytes)}` : ""}
                      {activePhoto.exifSummary ? ` · ${activePhoto.exifSummary}` : ""}
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[var(--hub-secondary)] tabular-nums">
                    {safeIdx + 1} / {creaPhotos.length}
                  </span>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-[var(--hub-text-muted)]">
                    <span>{L("Before / After Comparison Slider", "مقارنة قبل وبعد التعديل", lang)}</span>
                    <span className="tabular-nums">{compareSplit}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={compareSplit}
                    data-testid="studio-comparison-slider"
                    onChange={(e) => setCompareSplit(Number(e.target.value))}
                    className="w-full accent-[var(--hub-secondary)] cursor-pointer"
                  />
                </label>
              </div>

              {/* Thumbnail Strip Slider */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {creaPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      onSelectAsset(photo.id);
                    }}
                    className={`relative shrink-0 w-20 h-14 rounded-[var(--hub-control-radius)] overflow-hidden border-2 transition-colors cursor-pointer ${
                      idx === safeIdx
                        ? "border-[var(--hub-secondary)]"
                        : "border-[var(--hub-border)] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <StudioPhotoImg url={photo.url} alt={loc(photo.title, lang)} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-12 text-center text-sm text-[var(--hub-text-muted)]">
              {L("Upload photos to launch the interactive CREA showcase slider.", "ارفع صوراً لبدء استعراض المعرض التفاعلي.", lang)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
