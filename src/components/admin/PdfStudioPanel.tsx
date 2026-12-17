import React, { useMemo, useState } from "react";
import {
  Check,
  Code2,
  Columns2,
  Eye,
  FileDown,
  FileText,
  Layers,
  Palette,
  Plus,
  Ruler,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  HubDatasets,
  Lang,
  PdfCoverLayout,
  PdfDesignFormat,
  PdfFontChoice,
  PdfHeaderStyle,
  PdfMarginPreset,
  PdfPageSize,
} from "../../types/hub";
import { resolveArticlePublicationId, resolveIssuePublicationId } from "../../utils/hubSections";
import { L, loc } from "../../utils/i18n";
import { resolveIssueArticles } from "../../utils/issues";
import {
  buildArticlePdfInput,
  buildIssuePdfInput,
  estimatePdfLayout,
  generatePdfBytes,
  loadSavedPdfFormats,
  READY_PDF_FORMATS,
  savePdfStudioFormats,
  triggerPdfDownload,
} from "../../utils/pdfMaker";

const ACCENT_SWATCHES = ["#A64B38", "#171717", "#0f766e", "#777C78", "#334155"];

export const PdfStudioPanel: React.FC<{
  data: HubDatasets;
  lang: Lang;
  onNotify: (msg: string) => void;
  onAudit: (action: string, target: string) => void;
  onActiveFormatChange?: (format: PdfDesignFormat) => void;
}> = ({ data, lang, onNotify, onAudit, onActiveFormatChange }) => {
  const initialState = useMemo(() => loadSavedPdfFormats(), []);
  const [formats, setFormats] = useState<PdfDesignFormat[]>(initialState.formats);
  const [activeFormatId, setActiveFormatId] = useState<string>(initialState.activeFormatId);

  const activeSaved = useMemo(
    () => formats.find((f) => f.id === activeFormatId) || formats[0] || READY_PDF_FORMATS[0],
    [formats, activeFormatId]
  );

  const [draftFormat, setDraftFormat] = useState<PdfDesignFormat>(activeSaved);
  const [customFormatName, setCustomFormatName] = useState("");
  const [sourceType, setSourceType] = useState<"issue" | "article">(
    data.allIssuesRaw.length > 0 ? "issue" : "article"
  );
  const [selectedIssueId, setSelectedIssueId] = useState<string>(data.allIssuesRaw[0]?.id || "");
  const [selectedArticleId, setSelectedArticleId] = useState<string>(data.allArticlesRaw[0]?.id || "");
  const [previewSide, setPreviewSide] = useState<"both" | "admin" | "user">("both");

  const applyFormatPreset = (fmt: PdfDesignFormat) => {
    setActiveFormatId(fmt.id);
    setDraftFormat({ ...fmt });
    savePdfStudioFormats(formats, fmt.id);
    onActiveFormatChange?.(fmt);
    onNotify(
      L(
        `Applied PDF format: ${loc(fmt.name, "en")}`,
        `تم تطبيق تنسيق PDF: ${loc(fmt.name, "ar")}`,
        lang
      )
    );
  };

  const handleSaveDefaultActive = () => {
    const nextFormats = formats.map((f) =>
      f.id === draftFormat.id ? { ...draftFormat, updatedAt: new Date().toISOString() } : f
    );
    setFormats(nextFormats);
    savePdfStudioFormats(nextFormats, draftFormat.id);
    onActiveFormatChange?.(draftFormat);
    onAudit("Saved Active PDF Format", loc(draftFormat.name, "en"));
    onNotify(L("PDF format set as active studio template.", "تم حفظ تنسيق PDF كقالب نشط.", lang));
  };

  const handleSaveAsNewFormat = () => {
    const trimmed = customFormatName.trim();
    if (!trimmed) {
      onNotify(L("Enter a name for your custom PDF format.", "أدخل اسماً لتنسيق PDF المخصص.", lang));
      return;
    }
    const slugId = `custom-${trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || Date.now()}-${Date.now().toString(36).slice(-4)}`;
    const newFmt: PdfDesignFormat = {
      ...draftFormat,
      id: slugId,
      name: { en: trimmed, ar: trimmed },
      description: {
        en: `${draftFormat.pageSize} · ${draftFormat.fontFamily} · ${draftFormat.margins} margins`,
        ar: `${draftFormat.pageSize} · ${draftFormat.fontFamily} · هوامش ${draftFormat.margins}`,
      },
      isPreset: false,
      updatedAt: new Date().toISOString(),
    };
    const nextFormats = [...formats, newFmt];
    setFormats(nextFormats);
    setActiveFormatId(newFmt.id);
    setDraftFormat(newFmt);
    setCustomFormatName("");
    savePdfStudioFormats(nextFormats, newFmt.id);
    onActiveFormatChange?.(newFmt);
    onAudit("Created Custom PDF Format", trimmed);
    onNotify(L(`Saved custom format "${trimmed}".`, `تم حفظ التنسيق المخصص "${trimmed}".`, lang));
  };

  const handleDeleteCustomFormat = (fmtId: string) => {
    const target = formats.find((f) => f.id === fmtId);
    if (!target || target.isPreset) return;
    const nextFormats = formats.filter((f) => f.id !== fmtId);
    const fallback = nextFormats[0] || READY_PDF_FORMATS[0];
    setFormats(nextFormats);
    if (activeFormatId === fmtId) {
      setActiveFormatId(fallback.id);
      setDraftFormat(fallback);
    }
    savePdfStudioFormats(nextFormats, activeFormatId === fmtId ? fallback.id : activeFormatId);
    onNotify(L("Deleted custom PDF format.", "تم حذف التنسيق المخصص.", lang));
  };

  const selectedIssue = useMemo(
    () => data.allIssuesRaw.find((i) => i.id === selectedIssueId) || data.allIssuesRaw[0],
    [data.allIssuesRaw, selectedIssueId]
  );

  const selectedArticle = useMemo(
    () => data.allArticlesRaw.find((a) => a.id === selectedArticleId) || data.allArticlesRaw[0],
    [data.allArticlesRaw, selectedArticleId]
  );

  const docInput = useMemo(() => {
    if (sourceType === "issue" && selectedIssue) {
      const arts = resolveIssueArticles(selectedIssue, data.allArticlesRaw);
      return buildIssuePdfInput(selectedIssue, arts, lang, data.website.siteName);
    }
    if (selectedArticle) {
      return buildArticlePdfInput(selectedArticle, lang, data.website.siteName);
    }
    return {
      kicker: `${data.website.siteName} | SAMPLE`,
      publicationId: "PUB-TEK-2026-00001",
      title: "Studio Format Specimen",
      subtitle: "Live two-sided layout calibration document",
      metadataLine: "PUB-TEK-2026-00001 | Specimen Document",
      editorialNote: "Previewing typography scale, margins, Publication ID stamp, and running headers.",
      sections: [
        {
          title: "Section 01 — Layout Specimen",
          publicationId: "PUB-TEK-2026-00001",
          markdownContent: "## Typographic Hierarchy\n\nBalanced rhythm and crisp margins ensure long-form readability across print and screen.",
        },
      ],
    };
  }, [sourceType, selectedIssue, selectedArticle, data.allArticlesRaw, data.website.siteName, lang]);

  const layoutEst = useMemo(() => estimatePdfLayout(docInput, draftFormat), [docInput, draftFormat]);

  const handleGenerateAndDownload = () => {
    const bytes = generatePdfBytes(docInput, draftFormat);
    const baseName =
      sourceType === "issue" && selectedIssue
        ? selectedIssue.slug
        : selectedArticle?.slug || "studio-document";
    triggerPdfDownload(`${baseName}-${draftFormat.id}.pdf`, bytes);
    onAudit("Exported Studio PDF", `${docInput.publicationId || baseName} (${loc(draftFormat.name, "en")})`);
    onNotify(
      L(
        `Generated ${layoutEst.totalPages}-page PDF (${draftFormat.pageSize}) with format "${loc(draftFormat.name, "en")}".`,
        `تم إنشاء ملف PDF من ${layoutEst.totalPages} صفحات بتصميم "${loc(draftFormat.name, "ar")}".`,
        lang
      )
    );
  };

  const userFontClass =
    draftFormat.fontFamily === "times"
      ? "font-serif"
      : draftFormat.fontFamily === "courier"
        ? "font-mono"
        : "font-sans";

  const userPaddingClass =
    draftFormat.margins === "compact"
      ? "p-5 sm:p-6"
      : draftFormat.margins === "wide"
        ? "p-9 sm:p-11"
        : "p-7 sm:p-8";

  const firstSection = docInput.sections[0];
  const sampleParagraphs = useMemo(() => {
    const raw = (firstSection?.markdownContent || "")
      .replace(/```[\s\S]*?```/g, "[Code Block]")
      .replace(/\[\[embed:[^\]]+\]\]/g, "[Embedded Media Asset]")
      .split(/\n{2,}/)
      .map((p) => p.replace(/^#+\s*/, "").trim())
      .filter(Boolean);
    return raw.slice(0, docInput.sections.length > 1 ? 2 : 3);
  }, [firstSection, docInput.sections.length]);

  return (
    <div className="space-y-6" data-testid="pdf-engine-studio">
      {/* Ready & Custom Formats Shelf */}
      <section className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>{L("Ready PDF Formats & Saved Templates", "القوالب الجاهزة وتنسيقات PDF المحفوظة", lang)}</span>
            </h2>
            <p className="text-xs text-[var(--hub-text-muted)]">
              {L(
                "Click a ready editorial template to apply immediately, or customize margins, font scale, accent, and Publication ID stamp below.",
                "اختر قالباً جاهزاً للتطبيق الفوري، أو خصص الهوامش والخطوط واللون الأساسي وختم رقم النشر.",
                lang
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveDefaultActive}
              className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--hub-primary)] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{L("Save as Active Format", "اعتماد كتنسيق افتراضي", lang)}</span>
            </button>
            <button
              type="button"
              data-testid="pdf-studio-download-btn"
              onClick={handleGenerateAndDownload}
              className="px-4 py-1.5 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{L("Generate & Download .pdf", "توليد وتحميل PDF", lang)}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {formats.map((fmt) => {
            const isActive = draftFormat.id === fmt.id;
            return (
              <div
                key={fmt.id}
                data-testid={`pdf-format-${fmt.id}`}
                className={`rounded-xl border p-3.5 space-y-2 transition-colors ${
                  isActive
                    ? "border-[var(--hub-primary)] bg-[var(--hub-primary)]/5"
                    : "border-[var(--hub-border)] bg-[var(--hub-bg)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => applyFormatPreset(fmt)}
                    className="text-start flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: fmt.accentHex }}
                      />
                      <span className="font-display text-sm font-bold">{loc(fmt.name, lang)}</span>
                    </div>
                  </button>
                  {!fmt.isPreset && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomFormat(fmt.id)}
                      aria-label={L("Delete custom format", "حذف التنسيق", lang)}
                      className="text-red-500 hover:text-red-600 p-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[var(--hub-text-muted)] line-clamp-2">
                  {loc(fmt.description, lang)}
                </p>
                <div className="flex items-center justify-between pt-1 text-[10px] font-mono text-[var(--hub-text-muted)]">
                  <span>
                    {fmt.pageSize} · {fmt.fontFamily} · {fmt.margins}
                  </span>
                  <button
                    type="button"
                    onClick={() => applyFormatPreset(fmt)}
                    className={`font-semibold cursor-pointer ${
                      isActive ? "text-[var(--hub-primary)]" : "hover:underline"
                    }`}
                  >
                    {isActive ? L("Active", "نشط", lang) : L("Apply", "تطبيق", lang)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Studio Grid: Designer Controls (Left 4) + Two-Sided Previewer (Right 8) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Format Designer & Source Selector */}
        <aside className="xl:col-span-4 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 space-y-5">
          <div className="border-b border-[var(--hub-border)] pb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold inline-flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--hub-secondary)]" />
              <span>{L("Format Designer", "استوديو تصميم القالب", lang)}</span>
            </h3>
            <span className="text-[11px] font-mono text-[var(--hub-text-muted)]">
              {draftFormat.pageSize} · {draftFormat.fontScale.toFixed(2)}x
            </span>
          </div>

          {/* Target Document Picker */}
          <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-[var(--hub-text-muted)]">
              {L("Target Publication to Render", "المستند المراد معاينته وتصديره", lang)}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setSourceType("issue")}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  sourceType === "issue"
                    ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] border-transparent"
                    : "border-[var(--hub-border)] bg-[var(--hub-bg)]"
                }`}
              >
                {L("Journal Issue", "عدد مجلة", lang)}
              </button>
              <button
                type="button"
                onClick={() => setSourceType("article")}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  sourceType === "article"
                    ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] border-transparent"
                    : "border-[var(--hub-border)] bg-[var(--hub-bg)]"
                }`}
              >
                {L("Single Article", "مقال فردي", lang)}
              </button>
            </div>

            {sourceType === "issue" ? (
              <select
                value={selectedIssue?.id || ""}
                onChange={(e) => setSelectedIssueId(e.target.value)}
                aria-label={L("Select Journal Issue", "اختر عدد المجلة", lang)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                {data.allIssuesRaw.map((iss) => (
                  <option key={iss.id} value={iss.id}>
                    {loc(iss.title, lang)} ({resolveIssuePublicationId(iss)})
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={selectedArticle?.id || ""}
                onChange={(e) => setSelectedArticleId(e.target.value)}
                aria-label={L("Select Article", "اختر المقال", lang)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                {data.allArticlesRaw.map((art) => (
                  <option key={art.id} value={art.id}>
                    {loc(art.title, lang)} ({resolveArticlePublicationId(art)})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Geometry & Typography */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pdf-page-size" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Page Size", "مقاس الصفحة", lang)}
              </label>
              <select
                id="pdf-page-size"
                data-testid="pdf-page-size-select"
                value={draftFormat.pageSize}
                onChange={(e) => setDraftFormat((d) => ({ ...d, pageSize: e.target.value as PdfPageSize }))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                <option value="A4">A4 (595 × 842 pt)</option>
                <option value="Letter">Letter (612 × 792 pt)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pdf-margins" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Margins", "الهوامش", lang)}
              </label>
              <select
                id="pdf-margins"
                value={draftFormat.margins}
                onChange={(e) => setDraftFormat((d) => ({ ...d, margins: e.target.value as PdfMarginPreset }))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                <option value="compact">{L("Compact (38pt)", "ضيق (38pt)", lang)}</option>
                <option value="balanced">{L("Balanced (52pt)", "متوازن (52pt)", lang)}</option>
                <option value="wide">{L("Wide (68pt)", "واسع (68pt)", lang)}</option>
              </select>
            </div>

            <div>
              <label htmlFor="pdf-font-family" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Typeface", "الخط المطبعي", lang)}
              </label>
              <select
                id="pdf-font-family"
                value={draftFormat.fontFamily}
                onChange={(e) => setDraftFormat((d) => ({ ...d, fontFamily: e.target.value as PdfFontChoice }))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                <option value="helvetica">Helvetica (Sans)</option>
                <option value="times">Times Roman (Serif)</option>
                <option value="courier">Courier (Mono)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pdf-header-style" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Header Style", "نمط الترويسة", lang)}
              </label>
              <select
                id="pdf-header-style"
                value={draftFormat.headerStyle}
                onChange={(e) => setDraftFormat((d) => ({ ...d, headerStyle: e.target.value as PdfHeaderStyle }))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                <option value="boxed-banner">{L("Boxed Banner", "شريط ملون", lang)}</option>
                <option value="editorial-rule">{L("Editorial Rule", "خط تحريري", lang)}</option>
                <option value="minimal-mono">{L("Minimal Mono", "أحادي بسيط", lang)}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pdf-cover-layout" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Cover Layout", "تخطيط الغلاف", lang)}
              </label>
              <select
                id="pdf-cover-layout"
                value={draftFormat.coverLayout}
                onChange={(e) => setDraftFormat((d) => ({ ...d, coverLayout: e.target.value as PdfCoverLayout }))}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold"
              >
                <option value="classic">{L("Classic", "كلاسيكي", lang)}</option>
                <option value="monograph">{L("Monograph", "دراسة تقنية", lang)}</option>
                <option value="gallery">{L("Gallery", "معرض بصري", lang)}</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="pdf-font-scale" className="text-xs font-semibold text-[var(--hub-text-muted)]">
                  {L("Font Scale", "حجم الخط", lang)}
                </label>
                <span className="text-[11px] font-mono tabular-nums">{draftFormat.fontScale.toFixed(2)}x</span>
              </div>
              <input
                id="pdf-font-scale"
                type="range"
                min={0.84}
                max={1.2}
                step={0.02}
                value={draftFormat.fontScale}
                onChange={(e) => setDraftFormat((d) => ({ ...d, fontScale: Number(e.target.value) }))}
                className="w-full accent-[var(--hub-secondary)] mt-2"
              />
            </div>
          </div>

          {/* Accent Color */}
          <div className="space-y-2">
            <label htmlFor="pdf-accent-hex" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
              {L("Accent Color", "اللون المميز للترويسة والفواصل", lang)}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="pdf-accent-hex"
                type="color"
                value={draftFormat.accentHex}
                onChange={(e) => setDraftFormat((d) => ({ ...d, accentHex: e.target.value }))}
                className="w-9 h-8 rounded border border-[var(--hub-border)] cursor-pointer bg-transparent"
              />
              <input
                type="text"
                dir="ltr"
                value={draftFormat.accentHex}
                onChange={(e) => setDraftFormat((d) => ({ ...d, accentHex: e.target.value }))}
                className="w-24 px-2 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
              />
              <div className="flex items-center gap-1.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraftFormat((d) => ({ ...d, accentHex: hex }))}
                    aria-label={hex}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      draftFormat.accentHex.toLowerCase() === hex.toLowerCase()
                        ? "ring-2 ring-offset-1 ring-[var(--hub-primary)] border-white"
                        : "border-[var(--hub-border)]"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2 text-xs pt-1 border-t border-[var(--hub-border)]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draftFormat.showPublicationId}
                onChange={(e) => setDraftFormat((d) => ({ ...d, showPublicationId: e.target.checked }))}
              />
              <span>{L("Stamp Publication ID in header, TOC & footer", "ختم معرّف النشر في الترويسة والفهرس والتذييل", lang)}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draftFormat.showRunningHeader}
                onChange={(e) => setDraftFormat((d) => ({ ...d, showRunningHeader: e.target.checked }))}
              />
              <span>{L("Show running header on continuation pages", "إظهار ترويسة الصفحة الجارية", lang)}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draftFormat.showWatermark}
                onChange={(e) => setDraftFormat((d) => ({ ...d, showWatermark: e.target.checked }))}
              />
              <span>{L("Overlay subtle watermark stamp", "إضافة علامة مائية خفيفة", lang)}</span>
            </label>
            {draftFormat.showWatermark && (
              <input
                type="text"
                dir="ltr"
                value={draftFormat.watermarkText || ""}
                onChange={(e) => setDraftFormat((d) => ({ ...d, watermarkText: e.target.value }))}
                placeholder="ARCHIVE COPY"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-mono"
              />
            )}
          </div>

          <div>
            <label htmlFor="pdf-footer-credit" className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Footer Imprint", "توقيع التذييل", lang)}
            </label>
            <input
              id="pdf-footer-credit"
              type="text"
              dir="ltr"
              value={draftFormat.footerCredit || ""}
              onChange={(e) => setDraftFormat((d) => ({ ...d, footerCredit: e.target.value }))}
              placeholder="ABDO Digital Hub — Edition"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
            />
          </div>

          {/* Save New Custom Format */}
          <div className="pt-2 border-t border-[var(--hub-border)] space-y-2">
            <label htmlFor="pdf-new-format-name" className="text-xs font-semibold text-[var(--hub-text-muted)] block">
              {L("Save as New Ready Format", "حفظ كقالب جاهز جديد", lang)}
            </label>
            <div className="flex gap-2">
              <input
                id="pdf-new-format-name"
                data-testid="pdf-custom-format-name-input"
                type="text"
                value={customFormatName}
                onChange={(e) => setCustomFormatName(e.target.value)}
                placeholder={L("e.g. Physics Monograph", "مثال: نشرة الفيزياء", lang)}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
              />
              <button
                type="button"
                data-testid="pdf-save-custom-format-btn"
                onClick={handleSaveAsNewFormat}
                className="px-3 py-1.5 rounded-lg bg-[var(--hub-secondary)] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <Save className="w-3 h-3" />
              </button>
            </div>
          </div>
        </aside>

        {/* Right: Two-Sided Previewer (Admin Side + User Side) */}
        <section className="xl:col-span-8 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hub-border)] pb-3">
            <div>
              <h3 className="font-display text-base font-bold inline-flex items-center gap-2">
                <Columns2 className="w-4 h-4 text-[var(--hub-secondary)]" />
                <span>{L("Two-Sided PDF Previewer", "معاين PDF ثنائي الجانب (الإدارة والمستخدم)", lang)}</span>
              </h3>
              <p className="text-xs text-[var(--hub-text-muted)] font-mono tabular-nums mt-0.5">
                {layoutEst.totalPages} {L("pages", "صفحات", lang)} · {layoutEst.lineCount} {L("rendered lines", "سطر", lang)} ·{" "}
                {docInput.publicationId || "UNASSIGNED"}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[var(--hub-border)] p-0.5 text-xs">
              <button
                type="button"
                data-testid="pdf-preview-mode-both"
                onClick={() => setPreviewSide("both")}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  previewSide === "both" ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]" : "text-[var(--hub-text-muted)]"
                }`}
              >
                {L("Two Sides", "كلا الجانبين", lang)}
              </button>
              <button
                type="button"
                data-testid="pdf-preview-mode-admin"
                onClick={() => setPreviewSide("admin")}
                className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  previewSide === "admin" ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]" : "text-[var(--hub-text-muted)]"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{L("Admin Side", "جانب الإدارة", lang)}</span>
              </button>
              <button
                type="button"
                data-testid="pdf-preview-mode-user"
                onClick={() => setPreviewSide("user")}
                className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  previewSide === "user" ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]" : "text-[var(--hub-text-muted)]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{L("User Side", "جانب القارئ", lang)}</span>
              </button>
            </div>
          </div>

          <div className={`grid gap-5 items-start ${previewSide === "both" ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"}`}>
            {/* ADMIN SIDE */}
            {(previewSide === "both" || previewSide === "admin") && (
              <div
                data-testid="pdf-preview-admin"
                className={`${previewSide === "both" ? "lg:col-span-5" : ""} rounded-xl border border-[var(--hub-border)] hub-subtle p-4 space-y-4`}
              >
                <div className="flex items-center justify-between border-b border-[var(--hub-border)] pb-2.5">
                  <div className="text-xs font-mono uppercase tracking-wider font-bold text-[var(--hub-secondary)] inline-flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{L("Admin Side · Engine Specs", "جانب الإدارة · مواصفات المحرك", lang)}</span>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--hub-text-muted)]">{draftFormat.id}</span>
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                  <div className="rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5">
                    <div className="text-[10px] text-[var(--hub-text-muted)] uppercase">MediaBox (pt)</div>
                    <div className="font-bold mt-0.5">
                      {layoutEst.pageWidthPt} × {layoutEst.pageHeightPt}
                    </div>
                  </div>
                  <div className="rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5">
                    <div className="text-[10px] text-[var(--hub-text-muted)] uppercase">Margin X / Safe</div>
                    <div className="font-bold mt-0.5">
                      {layoutEst.marginXPt}pt · {(layoutEst.pageWidthPt - layoutEst.marginXPt * 2).toFixed(0)}pt
                    </div>
                  </div>
                  <div className="rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5">
                    <div className="text-[10px] text-[var(--hub-text-muted)] uppercase">Est. Pages</div>
                    <div className="font-bold mt-0.5">{layoutEst.totalPages} pages</div>
                  </div>
                  <div className="rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5">
                    <div className="text-[10px] text-[var(--hub-text-muted)] uppercase">Publication ID</div>
                    <div className="font-bold mt-0.5 truncate" title={docInput.publicationId}>
                      {docInput.publicationId || "N/A"}
                    </div>
                  </div>
                </div>

                {/* Blueprint Margin Box Visualization */}
                <div className="rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] p-3 space-y-2">
                  <div className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                    {L("Safe Print Zone Wireframe", "مخطط منطقة الطباعة الآمنة", lang)}
                  </div>
                  <div className="relative h-36 rounded-[var(--hub-control-radius)] border border-dashed border-[var(--hub-border)] flex items-center justify-center bg-[var(--hub-surface)] p-3">
                    <div
                      className="w-[84%] min-h-[108px] rounded-[var(--hub-control-radius)] border flex flex-col justify-between gap-1.5 p-2.5 text-[9.5px] font-mono leading-tight"
                      style={{ borderColor: draftFormat.accentHex }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate" style={{ color: draftFormat.accentHex }}>
                          HEADER ({draftFormat.headerStyle})
                        </span>
                        <span className="shrink-0">{draftFormat.coverLayout}</span>
                      </div>
                      <div className="text-center text-[var(--hub-text-muted)]">
                        {draftFormat.fontFamily} · {draftFormat.fontScale.toFixed(2)}x · {docInput.sections.length}{" "}
                        {L("section(s)", "أقسام", lang)}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[var(--hub-text-muted)] border-t border-[var(--hub-border)] pt-1.5">
                        <span className="truncate">{draftFormat.showPublicationId ? docInput.publicationId : "ID hidden"}</span>
                        <span className="shrink-0">1 / {layoutEst.totalPages}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chapters / Sections Ledger */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase text-[var(--hub-text-muted)] inline-flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    <span>{L("Document Sections", "أقسام الوثيقة", lang)} ({docInput.sections.length})</span>
                  </div>
                  <ul className="space-y-1 max-h-32 overflow-y-auto text-[11px] font-mono">
                    {docInput.sections.map((s, idx) => (
                      <li
                        key={`${s.title}-${idx}`}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-[var(--hub-control-radius)] bg-[var(--hub-bg)] border border-[var(--hub-border)]"
                      >
                        <span className="truncate">
                          {String(idx + 1).padStart(2, "0")}. {s.title}
                        </span>
                        {s.publicationId && <span className="text-[var(--hub-secondary)] shrink-0">{s.publicationId}</span>}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* JSON Spec */}
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase text-[var(--hub-text-muted)] inline-flex items-center gap-1">
                    <Code2 className="w-3 h-3" />
                    <span>JSON Format Blueprint</span>
                  </div>
                  <pre
                    dir="ltr"
                    className="rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] p-2.5 text-[10px] font-mono max-h-36 overflow-auto"
                  >
                    {JSON.stringify(
                      {
                        id: draftFormat.id,
                        pageSize: draftFormat.pageSize,
                        margins: draftFormat.margins,
                        fontFamily: draftFormat.fontFamily,
                        fontScale: draftFormat.fontScale,
                        accentHex: draftFormat.accentHex,
                        headerStyle: draftFormat.headerStyle,
                        coverLayout: draftFormat.coverLayout,
                        showPublicationId: draftFormat.showPublicationId,
                        showWatermark: draftFormat.showWatermark,
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>
              </div>
            )}

            {/* USER SIDE */}
            {(previewSide === "both" || previewSide === "user") && (
              <div
                data-testid="pdf-preview-user"
                className={`${previewSide === "both" ? "lg:col-span-7" : "max-w-2xl mx-auto w-full"} space-y-2`}
              >
                <div className="flex items-center justify-between text-xs font-mono text-[var(--hub-text-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{L("User Side · Rendered Reader Sheet", "جانب المستخدم · معاينة الورقة النهائية", lang)}</span>
                  </span>
                  <span>
                    {draftFormat.pageSize} · {draftFormat.margins}
                  </span>
                </div>

                {/* Realistic Paper Sheet */}
                <div
                  dir="ltr"
                  className={`relative rounded-[var(--hub-card-radius)] bg-[#FBF9F5] text-[#171717] border border-[#D8D4CB] ${userFontClass} ${userPaddingClass} ${
                    draftFormat.pageSize === "Letter" ? "min-h-[540px]" : "min-h-[580px]"
                  } flex flex-col justify-between gap-4`}
                >
                  {draftFormat.showWatermark && (draftFormat.watermarkText || docInput.publicationId) && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none overflow-hidden">
                      <span className="text-3xl sm:text-4xl font-bold tracking-[0.25em] text-[#171717]/[0.06] -rotate-12 uppercase">
                        {draftFormat.watermarkText || docInput.publicationId}
                      </span>
                    </div>
                  )}

                  <div className="relative space-y-3" style={{ fontSize: `${Math.round(draftFormat.fontScale * 12.5)}px` }}>
                    {/* Header Style Accent */}
                    {draftFormat.headerStyle === "boxed-banner" && (
                      <div
                        className="h-2.5 w-full rounded-[1px]"
                        style={{ backgroundColor: draftFormat.accentHex }}
                      />
                    )}
                    {draftFormat.headerStyle === "editorial-rule" && (
                      <div
                        className="border-t-2 pt-2"
                        style={{ borderColor: draftFormat.accentHex }}
                      />
                    )}
                    {draftFormat.headerStyle === "minimal-mono" && (
                      <div className="font-mono text-[10px] tracking-widest uppercase text-[#575B57] border-b border-[#D8D4CB] pb-1">
                        SPECIMEN // {draftFormat.coverLayout.toUpperCase()}
                      </div>
                    )}

                    {/* Kicker + Publication ID */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase" style={{ color: draftFormat.accentHex }}>
                      <span>{docInput.kicker}</span>
                      {draftFormat.showPublicationId && docInput.publicationId && (
                        <span className="font-mono px-1.5 py-0.5 rounded-[2px] bg-[#ECE9E2] text-[#171717] border border-[#D8D4CB]">
                          {docInput.publicationId}
                        </span>
                      )}
                    </div>

                    {/* Title & Subtitle */}
                    <h4 className="text-xl sm:text-2xl font-extrabold leading-tight text-[#171717]">
                      {docInput.title}
                    </h4>
                    {docInput.subtitle && (
                      <p className="text-xs sm:text-sm text-[#575B57] leading-snug">{docInput.subtitle}</p>
                    )}

                    <div
                      className="text-[10px] font-mono text-[#575B57] pb-2 border-b"
                      style={{ borderColor: draftFormat.accentHex }}
                    >
                      {docInput.metadataLine}
                    </div>

                    {/* Editorial Foreword */}
                    {docInput.editorialNote && (
                      <div className="rounded-[2px] bg-[#F5F3EE] border border-[#D8D4CB] p-3 space-y-1">
                        <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: draftFormat.accentHex }}>
                          Editorial Foreword
                        </div>
                        <p className="text-[11px] text-[#353735] leading-relaxed line-clamp-3">
                          {docInput.editorialNote}
                        </p>
                      </div>
                    )}

                    {/* TOC if Multi-section */}
                    {docInput.sections.length > 1 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#171717]">
                          Contents in This Edition
                        </div>
                        <ul className="space-y-0.5 text-[11px] text-[#353735]">
                          {docInput.sections.slice(0, 4).map((sec, idx) => (
                            <li key={`${sec.title}-${idx}`} className="flex justify-between gap-2">
                              <span className="truncate">
                                {String(idx + 1).padStart(2, "0")}. {sec.title}
                              </span>
                              {draftFormat.showPublicationId && sec.publicationId && (
                                <span className="font-mono text-[10px] text-[#575B57] shrink-0">{sec.publicationId}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* First Chapter Excerpt */}
                    <div className="space-y-1.5 pt-1 text-[11px] text-[#171717] leading-relaxed">
                      {sampleParagraphs.map((para, idx) => (
                        <p key={idx} className="line-clamp-3">
                          {para}
                        </p>
                      ))}
                    </div>
                  </div>

                  {/* Sheet Footer */}
                  <div className="relative pt-2 mt-3 border-t border-[#D8D4CB] flex items-center justify-between text-[10px] font-mono text-[#575B57]">
                    <span className="truncate">
                      {draftFormat.footerCredit || docInput.footerCredit}
                      {draftFormat.showPublicationId && docInput.publicationId ? ` | ${docInput.publicationId}` : ""}
                    </span>
                    <span className="shrink-0">Page 1 / {layoutEst.totalPages}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
