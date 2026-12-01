import React, { useRef, useState } from "react";
import type { Lang, LocalizedText } from "../../types/hub";
import { L, loc } from "../../utils/i18n";
import { readFileAsDataUrl } from "../../services/mediaLibraryService";
import { safeMediaUrl } from "../../utils/analytics";
import type {
  PageBlock,
  PageBlockBanner,
  PageBlockColumns,
  PageBlockCta,
  PageBlockDivider,
  PageBlockFaq,
  PageBlockFeatures,
  PageBlockHero,
  PageBlockMedia,
  PageBlockPricing,
  PageBlockProgress,
  PageBlockSplit,
  PageBlockStats,
  PageBlockSteps,
  PageBlockStyle,
  PageBlockSurveyEmbed,
  PageBlockTabs,
  PageBlockTestimonials,
  PageBlockText,
} from "../../utils/pageBuilder";
import type { SurveyFormRecord } from "../../utils/surveyForms";
import { Plus, Trash2, Upload, Sliders, FileEdit, Sparkles } from "lucide-react";

const ensureLoc = (t: unknown): { en: string; ar: string } => {
  if (typeof t === "object" && t !== null) {
    const obj = t as { en?: string; ar?: string };
    return { en: obj.en || "", ar: obj.ar || "" };
  }
  return { en: String(t || ""), ar: "" };
};

const BilingualInput: React.FC<{
  label: string;
  value: unknown;
  onChange: (next: LocalizedText) => void;
  multiline?: boolean;
  rows?: number;
  placeholderEn?: string;
  placeholderAr?: string;
}> = ({ label, value, onChange, multiline, rows = 2, placeholderEn, placeholderAr }) => {
  const v = ensureLoc(value);
  return (
    <div className="space-y-1.5">
      <span className="text-[11px] font-semibold text-[var(--hub-text-muted)] block">{label}</span>
      <div className="grid grid-cols-1 gap-1.5">
        {multiline ? (
          <>
            <textarea
              rows={rows}
              value={v.en}
              onChange={(e) => onChange({ ...v, en: e.target.value })}
              placeholder={placeholderEn || "English..."}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
            <textarea
              rows={rows}
              dir="rtl"
              value={v.ar}
              onChange={(e) => onChange({ ...v, ar: e.target.value })}
              placeholder={placeholderAr || "العربية..."}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </>
        ) : (
          <>
            <input
              type="text"
              value={v.en}
              onChange={(e) => onChange({ ...v, en: e.target.value })}
              placeholder={placeholderEn || "English..."}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
            <input
              type="text"
              dir="rtl"
              value={v.ar}
              onChange={(e) => onChange({ ...v, ar: e.target.value })}
              placeholder={placeholderAr || "العربية..."}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </>
        )}
      </div>
    </div>
  );
};

export const PageBlockInspector: React.FC<{
  block: PageBlock;
  surveys: SurveyFormRecord[];
  lang: Lang;
  onChangeBlock: (next: PageBlock) => void;
}> = ({ block, surveys, lang, onChangeBlock }) => {
  const [tab, setTab] = useState<"content" | "style" | "advanced">("content");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateContent = (nextContent: PageBlock["content"]) => {
    onChangeBlock({ ...block, content: nextContent });
  };

  const updateStyle = (patch: Partial<PageBlockStyle>) => {
    onChangeBlock({
      ...block,
      style: { ...(block.style || {}), ...patch },
    });
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    applyUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const dataUrl = await readFileAsDataUrl(file);
    if (safeMediaUrl(dataUrl)) {
      applyUrl(dataUrl);
    }
    e.target.value = "";
  };

  const st = block.style || {};

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-[var(--hub-border)] hub-subtle">
        <button
          type="button"
          data-testid="inspector-tab-content"
          onClick={() => setTab("content")}
          className={`px-2 py-1.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
            tab === "content"
              ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-xs"
              : "text-[var(--hub-text-muted)]"
          }`}
        >
          <FileEdit className="w-3.5 h-3.5" />
          <span>{L("Content", "المحتوى", lang)}</span>
        </button>
        <button
          type="button"
          data-testid="inspector-tab-style"
          onClick={() => setTab("style")}
          className={`px-2 py-1.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
            tab === "style"
              ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-xs"
              : "text-[var(--hub-text-muted)]"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>{L("Style", "المظهر", lang)}</span>
        </button>
        <button
          type="button"
          data-testid="inspector-tab-advanced"
          onClick={() => setTab("advanced")}
          className={`px-2 py-1.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
            tab === "advanced"
              ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-xs"
              : "text-[var(--hub-text-muted)]"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{L("Advanced", "متقدم", lang)}</span>
        </button>
      </div>

      {tab === "style" ? (
        <div className="space-y-3" data-testid="block-style-inspector">
          <div>
            <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Container Width", "عرض الحاوية", lang)}
            </label>
            <select
              value={st.containerWidth || "default"}
              onChange={(e) =>
                updateStyle({ containerWidth: e.target.value as PageBlockStyle["containerWidth"] })
              }
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            >
              <option value="narrow">{L("Narrow (Focused Reading)", "ضيق (للقراءة والنماذج)", lang)}</option>
              <option value="default">{L("Default (Balanced)", "افتراضي (متوازن)", lang)}</option>
              <option value="wide">{L("Wide (Full Container)", "عريض (كامل المساحة)", lang)}</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Surface Backdrop", "خلفية البطاقة", lang)}
            </label>
            <select
              value={st.surface || "default"}
              onChange={(e) => updateStyle({ surface: e.target.value as PageBlockStyle["surface"] })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            >
              <option value="default">{L("Transparent / Default", "افتراضي", lang)}</option>
              <option value="card">{L("Bordered Card Surface", "بطاقة مؤطرة", lang)}</option>
              <option value="subtle">{L("Subtle Tinted Panel", "لوح خفيف", lang)}</option>
              <option value="accent">{L("Accent Highlight Panel", "إبراز لوني", lang)}</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Vertical Padding", "التباعد الرأسي", lang)}
              </label>
              <select
                value={st.padding || "normal"}
                onChange={(e) => updateStyle({ padding: e.target.value as PageBlockStyle["padding"] })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              >
                <option value="compact">{L("Compact", "مضغوط", lang)}</option>
                <option value="normal">{L("Normal", "عادي", lang)}</option>
                <option value="spacious">{L("Spacious", "واسع", lang)}</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Alignment", "المحاذاة", lang)}
              </label>
              <select
                value={st.align || "start"}
                onChange={(e) => updateStyle({ align: e.target.value as PageBlockStyle["align"] })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              >
                <option value="start">{L("Start (Editorial)", "بداية السطر", lang)}</option>
                <option value="center">{L("Centered", "توسيط", lang)}</option>
              </select>
            </div>
          </div>

          {/* Elementor Background & Color Controls */}
          <div className="pt-2 border-t border-[var(--hub-border)] space-y-2.5">
            <div>
              <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Background Fill Mode", "نمط الخلفية المخصص", lang)}
              </label>
              <select
                value={st.backgroundType || "default"}
                onChange={(e) =>
                  updateStyle({ backgroundType: e.target.value as PageBlockStyle["backgroundType"] })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              >
                <option value="default">{L("Theme Default", "افتراضي القالب", lang)}</option>
                <option value="solid">{L("Custom Solid Color", "لون ثابت مخصص", lang)}</option>
                <option value="gradient">{L("Custom Linear Gradient", "تدرج لوني مخصص", lang)}</option>
              </select>
            </div>

            {st.backgroundType === "solid" && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--hub-text-muted)]">{L("Fill Color", "لون الخلفية", lang)}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={st.backgroundColor || "#0f172a"}
                    onChange={(e) => updateStyle({ backgroundColor: e.target.value })}
                    className="w-8 h-7 rounded border border-[var(--hub-border)] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateStyle({ backgroundColor: undefined })}
                    className="text-[10px] font-mono text-[var(--hub-text-muted)] hover:underline cursor-pointer"
                  >
                    {L("Reset", "تصفير", lang)}
                  </button>
                </div>
              </div>
            )}

            {st.backgroundType === "gradient" && (
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-[var(--hub-text-muted)] flex items-center justify-between gap-1.5">
                  <span>{L("From", "من", lang)}</span>
                  <input
                    type="color"
                    value={st.gradientFrom || "#0f172a"}
                    onChange={(e) => updateStyle({ gradientFrom: e.target.value })}
                    className="w-8 h-7 rounded border border-[var(--hub-border)] cursor-pointer"
                  />
                </label>
                <label className="text-[11px] text-[var(--hub-text-muted)] flex items-center justify-between gap-1.5">
                  <span>{L("To", "إلى", lang)}</span>
                  <input
                    type="color"
                    value={st.gradientTo || "#1d4ed8"}
                    onChange={(e) => updateStyle({ gradientTo: e.target.value })}
                    className="w-8 h-7 rounded border border-[var(--hub-border)] cursor-pointer"
                  />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--hub-text-muted)]">
                {L("Override Text Color", "لون النص", lang)}
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={st.textColor || "#ffffff"}
                  onChange={(e) => updateStyle({ textColor: e.target.value })}
                  className="w-8 h-7 rounded border border-[var(--hub-border)] cursor-pointer"
                />
                {st.textColor && (
                  <button
                    type="button"
                    onClick={() => updateStyle({ textColor: undefined })}
                    className="text-[10px] font-mono text-[var(--hub-text-muted)] hover:underline cursor-pointer"
                  >
                    {L("Reset", "تصفير", lang)}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Border, Radius, Shadow */}
          <div className="pt-2 border-t border-[var(--hub-border)] grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Corner Radius", "استدارة الحواف", lang)}
              </label>
              <select
                value={st.borderRadius || "xl"}
                onChange={(e) => updateStyle({ borderRadius: e.target.value as PageBlockStyle["borderRadius"] })}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              >
                <option value="none">{L("Sharp (0px)", "حادة", lang)}</option>
                <option value="md">{L("Medium", "متوسطة", lang)}</option>
                <option value="xl">{L("Rounded", "مستديرة", lang)}</option>
                <option value="2xl">{L("Extra Rounded", "عالية الاستدارة", lang)}</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                {L("Elevation Shadow", "الظل", lang)}
              </label>
              <select
                value={st.shadow || "none"}
                onChange={(e) => updateStyle({ shadow: e.target.value as PageBlockStyle["shadow"] })}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              >
                <option value="none">{L("None", "بدون", lang)}</option>
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </select>
            </div>
          </div>

          {/* Granular Padding & Margin Sliders */}
          <div className="pt-2 border-t border-[var(--hub-border)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--hub-text-muted)]">
              {L("Box Spacing & Border (px)", "الهوامش والحشو الدقيق (px)", lang)}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[10px] font-mono text-[var(--hub-text-muted)] space-y-0.5">
                <span>Pad Top ({st.paddingTop ?? "auto"})</span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={4}
                  value={st.paddingTop ?? 0}
                  onChange={(e) => updateStyle({ paddingTop: Number(e.target.value) })}
                  className="w-full accent-[var(--hub-secondary)]"
                />
              </label>
              <label className="text-[10px] font-mono text-[var(--hub-text-muted)] space-y-0.5">
                <span>Pad Bottom ({st.paddingBottom ?? "auto"})</span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={4}
                  value={st.paddingBottom ?? 0}
                  onChange={(e) => updateStyle({ paddingBottom: Number(e.target.value) })}
                  className="w-full accent-[var(--hub-secondary)]"
                />
              </label>
              <label className="text-[10px] font-mono text-[var(--hub-text-muted)] space-y-0.5">
                <span>Margin Top ({st.marginTop ?? 0})</span>
                <input
                  type="range"
                  min={0}
                  max={64}
                  step={4}
                  value={st.marginTop ?? 0}
                  onChange={(e) => updateStyle({ marginTop: Number(e.target.value) })}
                  className="w-full accent-[var(--hub-secondary)]"
                />
              </label>
              <label className="text-[10px] font-mono text-[var(--hub-text-muted)] space-y-0.5">
                <span>Border Width ({st.borderWidth ?? 0}px)</span>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={st.borderWidth ?? 0}
                  onChange={(e) => updateStyle({ borderWidth: Number(e.target.value) })}
                  className="w-full accent-[var(--hub-secondary)]"
                />
              </label>
            </div>
          </div>
        </div>
      ) : tab === "advanced" ? (
        <div className="space-y-3" data-testid="block-advanced-inspector">
          <div>
            <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("CSS / Section Anchor ID", "معرف القسم CSS ID", lang)}
            </label>
            <input
              type="text"
              dir="ltr"
              value={st.cssId || st.anchorId || ""}
              onChange={(e) => updateStyle({ cssId: e.target.value, anchorId: e.target.value })}
              placeholder="e.g. capabilities-section"
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Custom Utility Classes", "فئات CSS إضافية", lang)}
            </label>
            <input
              type="text"
              dir="ltr"
              value={st.customClass || ""}
              onChange={(e) => updateStyle({ customClass: e.target.value })}
              placeholder="e.g. border-dashed"
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
              {L("Entrance Motion", "حركة الظهور", lang)}
            </label>
            <select
              value={st.entranceAnimation || "none"}
              onChange={(e) =>
                updateStyle({
                  entranceAnimation: e.target.value as PageBlockStyle["entranceAnimation"],
                })
              }
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            >
              <option value="none">{L("None (Instant)", "بدون حركة", lang)}</option>
              <option value="fade-up">{L("Fade Up", "ظهور متدرج للأعلى", lang)}</option>
              <option value="zoom-in">{L("Zoom In", "تكبير خفيف", lang)}</option>
            </select>
          </div>

          <div className="pt-2 border-t border-[var(--hub-border)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--hub-text-muted)]">
              {L("Responsive Visibility", "الظهور حسب الجهاز", lang)}
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(st.hideOnDesktop)}
                onChange={(e) => updateStyle({ hideOnDesktop: e.target.checked })}
              />
              <span>{L("Hide on Desktop (>=1024px)", "إخفاء على سطح المكتب", lang)}</span>
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(st.hideOnTablet)}
                onChange={(e) => updateStyle({ hideOnTablet: e.target.checked })}
              />
              <span>{L("Hide on Tablet (768px–1023px)", "إخفاء على الجهاز اللوحي", lang)}</span>
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(st.hideOnMobile)}
                onChange={(e) => updateStyle({ hideOnMobile: e.target.checked })}
              />
              <span>{L("Hide on Mobile (<768px)", "إخفاء على الهاتف", lang)}</span>
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-3" data-testid={`block-content-editor-${block.kind}`}>
          {block.kind === "hero" && (() => {
            const c = block.content as PageBlockHero;
            return (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Hero Layout", "تخطيط الترويسة", lang)}
                  </label>
                  <select
                    value={c.layout || "centered"}
                    onChange={(e) => updateContent({ ...c, layout: e.target.value as "centered" | "editorial" })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value="centered">{L("Centered Showcase", "متمركز", lang)}</option>
                    <option value="editorial">{L("Editorial Left/Start", "تحريري بمحاذاة البداية", lang)}</option>
                  </select>
                </div>
                <BilingualInput
                  label={L("Eyebrow Badge", "الشارة العلوية", lang)}
                  value={c.badge}
                  onChange={(badge) => updateContent({ ...c, badge })}
                />
                <BilingualInput
                  label={L("Headline", "العنوان الرئيسي", lang)}
                  value={c.headline}
                  onChange={(headline) => updateContent({ ...c, headline })}
                />
                <BilingualInput
                  label={L("Subtitle", "النص التوضيحي", lang)}
                  value={c.subtitle}
                  multiline
                  onChange={(subtitle) => updateContent({ ...c, subtitle })}
                />
                <BilingualInput
                  label={L("Primary Button Label", "نص الزر الرئيسي", lang)}
                  value={c.primaryButtonText}
                  onChange={(primaryButtonText) => updateContent({ ...c, primaryButtonText })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Primary Button Link", "رابط الزر الرئيسي", lang)}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={c.primaryButtonHref || ""}
                    onChange={(e) => updateContent({ ...c, primaryButtonHref: e.target.value })}
                    placeholder="#(id?1004) or #(id?1234)"
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
                <BilingualInput
                  label={L("Secondary Button Label", "نص الزر الثانوي", lang)}
                  value={c.secondaryButtonText}
                  onChange={(secondaryButtonText) => updateContent({ ...c, secondaryButtonText })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Secondary Button Link", "رابط الزر الثانوي", lang)}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={c.secondaryButtonHref || ""}
                    onChange={(e) => updateContent({ ...c, secondaryButtonHref: e.target.value })}
                    placeholder="#(id?1003)"
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </>
            );
          })()}

          {block.kind === "text" && (() => {
            const c = block.content as PageBlockText;
            return (
              <>
                <BilingualInput
                  label={L("Heading / Lead", "العنوان الفرعي", lang)}
                  value={c.lead}
                  onChange={(lead) => updateContent({ ...c, lead })}
                />
                <BilingualInput
                  label={L("Body Copy", "النص التفصيلي", lang)}
                  value={c.body}
                  multiline
                  rows={4}
                  onChange={(body) => updateContent({ ...c, body })}
                />
              </>
            );
          })()}

          {block.kind === "split" && (() => {
            const c = block.content as PageBlockSplit;
            return (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Image Placement", "موضع الصورة", lang)}
                  </label>
                  <select
                    value={c.imagePosition || "right"}
                    onChange={(e) =>
                      updateContent({ ...c, imagePosition: e.target.value as "left" | "right" })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value="right">{L("Media on Right", "الصورة يميناً", lang)}</option>
                    <option value="left">{L("Media on Left", "الصورة يساراً", lang)}</option>
                  </select>
                </div>
                <BilingualInput
                  label={L("Eyebrow Badge", "شارة القسم", lang)}
                  value={c.badge}
                  onChange={(badge) => updateContent({ ...c, badge })}
                />
                <BilingualInput
                  label={L("Heading", "العنوان", lang)}
                  value={c.heading}
                  onChange={(heading) => updateContent({ ...c, heading })}
                />
                <BilingualInput
                  label={L("Narrative Body", "المحتوى", lang)}
                  value={c.body}
                  multiline
                  rows={3}
                  onChange={(body) => updateContent({ ...c, body })}
                />
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block">
                    {L("Image URL or Upload", "رابط أو رفع صورة", lang)}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      dir="ltr"
                      value={c.imageUrl || ""}
                      onChange={(e) => updateContent({ ...c, imageUrl: e.target.value })}
                      placeholder="/og-cover.jpg"
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadImage(e, (url) => updateContent({ ...c, imageUrl: url }))}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                      title={L("Upload image", "رفع صورة", lang)}
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <BilingualInput
                  label={L("CTA Link Label", "نص الرابط", lang)}
                  value={c.ctaText}
                  onChange={(ctaText) => updateContent({ ...c, ctaText })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("CTA Target Link", "وجهة الرابط", lang)}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={c.ctaHref || ""}
                    onChange={(e) => updateContent({ ...c, ctaHref: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </>
            );
          })()}

          {block.kind === "features" && (() => {
            const c = block.content as PageBlockFeatures;
            return (
              <>
                <BilingualInput
                  label={L("Section Heading", "عنوان الشبكة", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <BilingualInput
                  label={L("Section Subtitle", "الوصف", lang)}
                  value={c.sectionSubtitle}
                  onChange={(sectionSubtitle) => updateContent({ ...c, sectionSubtitle })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Grid Columns", "عدد الأعمدة", lang)}
                  </label>
                  <select
                    value={c.columns || 3}
                    onChange={(e) => updateContent({ ...c, columns: Number(e.target.value) as 2 | 3 | 4 })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                    <option value={4}>4 Columns</option>
                  </select>
                </div>
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Feature Cards (${c.items.length})`, `بطاقات الميزات (${c.items.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          items: [
                            ...c.items,
                            {
                              id: `f_${Date.now()}`,
                              title: { en: "New Capability", ar: "ميزة جديدة" },
                              description: { en: "Describe this engineering capability.", ar: "وصف هذه الميزة." },
                              badge: "New",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Card", "إضافة بطاقة", lang)}</span>
                    </button>
                  </div>
                  {c.items.map((item, idx) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[var(--hub-text-muted)]">#{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateContent({ ...c, items: c.items.filter((x) => x.id !== item.id) })
                          }
                          className="text-red-500 p-0.5 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.badge || ""}
                        onChange={(e) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, badge: e.target.value } : x)),
                          })
                        }
                        placeholder="Tag (optional)"
                        className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                      <BilingualInput
                        label={L("Title", "العنوان", lang)}
                        value={item.title}
                        onChange={(title) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, title } : x)),
                          })
                        }
                      />
                      <BilingualInput
                        label={L("Description", "الوصف", lang)}
                        value={item.description}
                        multiline
                        rows={2}
                        onChange={(description) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, description } : x)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "stats" && (() => {
            const c = block.content as PageBlockStats;
            return (
              <>
                <BilingualInput
                  label={L("Section Title (optional)", "عنوان القسم", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Metric Counters (${c.items.length})`, `المؤشرات (${c.items.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          items: [
                            ...c.items,
                            {
                              id: `s_${Date.now()}`,
                              value: "100%",
                              label: { en: "New Metric", ar: "مؤشر جديد" },
                              helper: "Verified",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Metric", "إضافة مؤشر", lang)}</span>
                    </button>
                  </div>
                  {c.items.map((item) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, value: e.target.value } : x)),
                            })
                          }
                          placeholder="99.9%"
                          className="w-1/2 px-2 py-1 text-xs font-mono font-bold rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          value={item.helper || ""}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, helper: e.target.value } : x)),
                            })
                          }
                          placeholder="Helper label"
                          className="w-1/2 px-2 py-1 text-[11px] font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateContent({ ...c, items: c.items.filter((x) => x.id !== item.id) })
                          }
                          className="text-red-500 p-1 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Metric Label", "اسم المؤشر", lang)}
                        value={item.label}
                        onChange={(label) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, label } : x)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "steps" && (() => {
            const c = block.content as PageBlockSteps;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان الخطوات", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <BilingualInput
                  label={L("Section Subtitle", "الوصف", lang)}
                  value={c.sectionSubtitle}
                  onChange={(sectionSubtitle) => updateContent({ ...c, sectionSubtitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Steps (${c.items.length})`, `الخطوات (${c.items.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          items: [
                            ...c.items,
                            {
                              id: `st_${Date.now()}`,
                              stepNumber: String(c.items.length + 1).padStart(2, "0"),
                              title: { en: "Next Step", ar: "الخطوة التالية" },
                              description: { en: "Execution details...", ar: "تفاصيل التنفيذ..." },
                              tag: `Phase ${c.items.length + 1}`,
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Step", "إضافة خطوة", lang)}</span>
                    </button>
                  </div>
                  {c.items.map((item) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item.stepNumber || ""}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, stepNumber: e.target.value } : x)),
                            })
                          }
                          placeholder="01"
                          className="w-16 px-2 py-1 text-xs font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          value={item.tag || ""}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, tag: e.target.value } : x)),
                            })
                          }
                          placeholder="Tag"
                          className="flex-1 px-2 py-1 text-[11px] font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateContent({ ...c, items: c.items.filter((x) => x.id !== item.id) })
                          }
                          className="text-red-500 p-1 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Step Title", "عنوان الخطوة", lang)}
                        value={item.title}
                        onChange={(title) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, title } : x)),
                          })
                        }
                      />
                      <BilingualInput
                        label={L("Step Description", "وصف الخطوة", lang)}
                        value={item.description}
                        multiline
                        onChange={(description) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, description } : x)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "testimonials" && (() => {
            const c = block.content as PageBlockTestimonials;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان الشهادات", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Quotes (${c.items.length})`, `الاقتباسات (${c.items.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          items: [
                            ...c.items,
                            {
                              id: `t_${Date.now()}`,
                              quote: { en: "Reliable engineering execution.", ar: "تنفيذ هندسي موثوق." },
                              author: "Client / Collaborator",
                              role: "Engineering Lead",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Quote", "إضافة اقتباس", lang)}</span>
                    </button>
                  </div>
                  {c.items.map((item) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item.author}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, author: e.target.value } : x)),
                            })
                          }
                          placeholder="Author Name"
                          className="w-1/2 px-2 py-1 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          value={item.role || ""}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, role: e.target.value } : x)),
                            })
                          }
                          placeholder="Role / Org"
                          className="w-1/2 px-2 py-1 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateContent({ ...c, items: c.items.filter((x) => x.id !== item.id) })
                          }
                          className="text-red-500 p-1 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Quote Text", "نص الاقتباس", lang)}
                        value={item.quote}
                        multiline
                        onChange={(quote) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, quote } : x)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "faq" && (() => {
            const c = block.content as PageBlockFaq;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان الأسئلة الشائعة", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Questions (${c.items.length})`, `الأسئلة (${c.items.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          items: [
                            ...c.items,
                            {
                              id: `q_${Date.now()}`,
                              question: { en: "New Question?", ar: "سؤال جديد؟" },
                              answer: { en: "Detailed answer here.", ar: "الإجابة التفصيلية هنا." },
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Q&A", "إضافة سؤال", lang)}</span>
                    </button>
                  </div>
                  {c.items.map((item, idx) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[var(--hub-text-muted)]">Q{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateContent({ ...c, items: c.items.filter((x) => x.id !== item.id) })
                          }
                          className="text-red-500 p-0.5 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Question", "السؤال", lang)}
                        value={item.question}
                        onChange={(question) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, question } : x)),
                          })
                        }
                      />
                      <BilingualInput
                        label={L("Answer", "الإجابة", lang)}
                        value={item.answer}
                        multiline
                        onChange={(answer) =>
                          updateContent({
                            ...c,
                            items: c.items.map((x) => (x.id === item.id ? { ...x, answer } : x)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "cta" && (() => {
            const c = block.content as PageBlockCta;
            return (
              <>
                <BilingualInput
                  label={L("Callout Headline", "عنوان الدعوة للإجراء", lang)}
                  value={c.title}
                  onChange={(title) => updateContent({ ...c, title })}
                />
                <BilingualInput
                  label={L("Supporting Copy", "النص الداعم", lang)}
                  value={c.subtitle}
                  multiline
                  onChange={(subtitle) => updateContent({ ...c, subtitle })}
                />
                <BilingualInput
                  label={L("Button Text", "نص الزر", lang)}
                  value={c.buttonText}
                  onChange={(buttonText) => updateContent({ ...c, buttonText })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Button Link", "الرابط", lang)}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={c.buttonHref}
                    onChange={(e) => updateContent({ ...c, buttonHref: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </>
            );
          })()}

          {block.kind === "media" && (() => {
            const c = block.content as PageBlockMedia;
            return (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Media Format", "نوع الوسائط", lang)}
                  </label>
                  <select
                    value={c.mediaType}
                    onChange={(e) =>
                      updateContent({ ...c, mediaType: e.target.value as "image" | "code" | "video" })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value="image">{L("Image / Visual", "صورة", lang)}</option>
                    <option value="code">{L("Code Snippet", "مقتطف برمجي", lang)}</option>
                    <option value="video">{L("Video URL", "فيديو", lang)}</option>
                  </select>
                </div>
                {c.mediaType === "code" ? (
                  <>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Language", "لغة البرمجة", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={c.codeLanguage || "typescript"}
                        onChange={(e) => updateContent({ ...c, codeLanguage: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Code Content", "الكود البرمجي", lang)}
                      </label>
                      <textarea
                        rows={6}
                        dir="ltr"
                        value={c.codeSnippet || ""}
                        onChange={(e) => updateContent({ ...c, codeSnippet: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block">
                      {L("Media URL", "رابط الوسائط", lang)}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        value={c.url || ""}
                        onChange={(e) => updateContent({ ...c, url: e.target.value })}
                        placeholder="/og-cover.jpg or https://..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                      {c.mediaType === "image" && (
                        <>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadImage(e, (url) => updateContent({ ...c, url }))}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)] shrink-0 cursor-pointer"
                            title={L("Upload image", "رفع صورة", lang)}
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
                <BilingualInput
                  label={L("Caption (optional)", "وصف توضيحي", lang)}
                  value={c.caption}
                  onChange={(caption) => updateContent({ ...c, caption })}
                />
              </>
            );
          })()}

          {block.kind === "survey_embed" && (() => {
            const c = block.content as PageBlockSurveyEmbed;
            return (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Embedded Survey Form", "الاستبيان المضمن", lang)}
                  </label>
                  <select
                    value={c.surveyFormId}
                    onChange={(e) => updateContent({ ...c, surveyFormId: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    {surveys.map((s) => (
                      <option key={s.id} value={s.id}>
                        id?{s.id} — {loc(s.title, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <BilingualInput
                  label={L("Custom Embed Title", "عنوان مخصص", lang)}
                  value={c.embedTitle}
                  onChange={(embedTitle) => updateContent({ ...c, embedTitle })}
                />
                <BilingualInput
                  label={L("Custom Embed Description", "وصف مخصص", lang)}
                  value={c.embedDescription}
                  multiline
                  onChange={(embedDescription) => updateContent({ ...c, embedDescription })}
                />
              </>
            );
          })()}

          {block.kind === "divider" && (() => {
            const c = block.content as PageBlockDivider;
            return (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Divider Variant", "نمط الفاصل", lang)}
                  </label>
                  <select
                    value={c.variant || "labeled"}
                    onChange={(e) =>
                      updateContent({ ...c, variant: e.target.value as "line" | "space" | "labeled" })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value="labeled">{L("Line with Center Label", "خط مع عنوان بالمنتصف", lang)}</option>
                    <option value="line">{L("Simple Horizontal Rule", "خط فاصل بسيط", lang)}</option>
                    <option value="space">{L("Whitespace Spacer", "مسافة فارغة", lang)}</option>
                  </select>
                </div>
                {c.variant === "labeled" && (
                  <BilingualInput
                    label={L("Divider Label", "نص الفاصل", lang)}
                    value={c.label}
                    onChange={(label) => updateContent({ ...c, label })}
                  />
                )}
              </>
            );
          })()}

          {block.kind === "columns" && (() => {
            const c = block.content as PageBlockColumns;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان الأعمدة", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Columns Count", "عدد الأعمدة", lang)}
                  </label>
                  <select
                    value={c.columnsCount || 2}
                    onChange={(e) => updateContent({ ...c, columnsCount: Number(e.target.value) as 2 | 3 })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                  </select>
                </div>
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Column Panes (${c.panes.length})`, `الأعمدة (${c.panes.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          panes: [
                            ...c.panes,
                            {
                              id: `col_${Date.now()}`,
                              title: { en: "New Column", ar: "عمود جديد" },
                              body: { en: "Column copy...", ar: "محتوى العمود..." },
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Column", "إضافة عمود", lang)}</span>
                    </button>
                  </div>
                  {c.panes.map((pane, idx) => (
                    <div key={pane.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[var(--hub-text-muted)]">Col #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => updateContent({ ...c, panes: c.panes.filter((x) => x.id !== pane.id) })}
                          className="text-red-500 p-0.5 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Title", "العنوان", lang)}
                        value={pane.title}
                        onChange={(title) =>
                          updateContent({ ...c, panes: c.panes.map((x) => (x.id === pane.id ? { ...x, title } : x)) })
                        }
                      />
                      <BilingualInput
                        label={L("Body", "المحتوى", lang)}
                        value={pane.body}
                        multiline
                        onChange={(body) =>
                          updateContent({ ...c, panes: c.panes.map((x) => (x.id === pane.id ? { ...x, body } : x)) })
                        }
                      />
                      <BilingualInput
                        label={L("Button Text (optional)", "نص الرابط", lang)}
                        value={pane.ctaText}
                        onChange={(ctaText) =>
                          updateContent({ ...c, panes: c.panes.map((x) => (x.id === pane.id ? { ...x, ctaText } : x)) })
                        }
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={pane.ctaHref || ""}
                        onChange={(e) =>
                          updateContent({
                            ...c,
                            panes: c.panes.map((x) => (x.id === pane.id ? { ...x, ctaHref: e.target.value } : x)),
                          })
                        }
                        placeholder="#(id?1004)"
                        className="w-full px-2 py-1 text-[11px] font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "pricing" && (() => {
            const c = block.content as PageBlockPricing;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان الباقات", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <BilingualInput
                  label={L("Section Subtitle", "الوصف", lang)}
                  value={c.sectionSubtitle}
                  onChange={(sectionSubtitle) => updateContent({ ...c, sectionSubtitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Tiers (${c.tiers.length})`, `الباقات (${c.tiers.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          tiers: [
                            ...c.tiers,
                            {
                              id: `pr_${Date.now()}`,
                              name: { en: "Custom Tier", ar: "باقة مخصصة" },
                              price: "$990",
                              period: { en: "project", ar: "للمشروع" },
                              description: { en: "Tailored scope.", ar: "نطاق مخصص." },
                              features: { en: "Item one\nItem two", ar: "بند أول\nبند ثانٍ" },
                              ctaText: { en: "Contact", ar: "تواصل" },
                              ctaHref: "#(id?1003)",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Tier", "إضافة باقة", lang)}</span>
                    </button>
                  </div>
                  {c.tiers.map((tier, idx) => (
                    <div key={tier.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-[var(--hub-text-muted)]">Tier #{idx + 1}</span>
                        <label className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(tier.highlighted)}
                            onChange={(e) =>
                              updateContent({
                                ...c,
                                tiers: c.tiers.map((x) =>
                                  x.id === tier.id ? { ...x, highlighted: e.target.checked } : x
                                ),
                              })
                            }
                          />
                          <span>{L("Featured", "مميزة", lang)}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => updateContent({ ...c, tiers: c.tiers.filter((x) => x.id !== tier.id) })}
                          className="text-red-500 p-0.5 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Tier Name", "اسم الباقة", lang)}
                        value={tier.name}
                        onChange={(name) =>
                          updateContent({ ...c, tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, name } : x)) })
                        }
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={tier.price}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, price: e.target.value } : x)),
                            })
                          }
                          placeholder="$990"
                          className="px-2 py-1 text-xs font-mono font-bold rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={tier.ctaHref || ""}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, ctaHref: e.target.value } : x)),
                            })
                          }
                          placeholder="#(id?1003)"
                          className="px-2 py-1 text-[11px] font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                      <BilingualInput
                        label={L("Period Label", "فترة الدفع", lang)}
                        value={tier.period}
                        onChange={(period) =>
                          updateContent({ ...c, tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, period } : x)) })
                        }
                      />
                      <BilingualInput
                        label={L("Description", "الوصف", lang)}
                        value={tier.description}
                        onChange={(description) =>
                          updateContent({
                            ...c,
                            tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, description } : x)),
                          })
                        }
                      />
                      <BilingualInput
                        label={L("Features (one per line)", "المزايا (سطر لكل ميزة)", lang)}
                        value={tier.features}
                        multiline
                        rows={3}
                        onChange={(features) =>
                          updateContent({
                            ...c,
                            tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, features } : x)),
                          })
                        }
                      />
                      <BilingualInput
                        label={L("CTA Button Text", "نص الزر", lang)}
                        value={tier.ctaText}
                        onChange={(ctaText) =>
                          updateContent({ ...c, tiers: c.tiers.map((x) => (x.id === tier.id ? { ...x, ctaText } : x)) })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "tabs" && (() => {
            const c = block.content as PageBlockTabs;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان التبويبات", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Tabs (${c.tabs.length})`, `التبويبات (${c.tabs.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          tabs: [
                            ...c.tabs,
                            {
                              id: `tb_${Date.now()}`,
                              label: { en: "Tab", ar: "تبويب" },
                              heading: { en: "Tab Heading", ar: "عنوان التبويب" },
                              body: { en: "Detailed technical notes.", ar: "ملاحظات تقنية تفصيلية." },
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Tab", "إضافة تبويب", lang)}</span>
                    </button>
                  </div>
                  {c.tabs.map((item, idx) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[var(--hub-text-muted)]">Tab #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => updateContent({ ...c, tabs: c.tabs.filter((x) => x.id !== item.id) })}
                          className="text-red-500 p-0.5 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Tab Label", "اسم التبويب", lang)}
                        value={item.label}
                        onChange={(label) =>
                          updateContent({ ...c, tabs: c.tabs.map((x) => (x.id === item.id ? { ...x, label } : x)) })
                        }
                      />
                      <BilingualInput
                        label={L("Content Heading", "العنوان الداخلي", lang)}
                        value={item.heading}
                        onChange={(heading) =>
                          updateContent({ ...c, tabs: c.tabs.map((x) => (x.id === item.id ? { ...x, heading } : x)) })
                        }
                      />
                      <BilingualInput
                        label={L("Content Body", "المحتوى", lang)}
                        value={item.body}
                        multiline
                        onChange={(body) =>
                          updateContent({ ...c, tabs: c.tabs.map((x) => (x.id === item.id ? { ...x, body } : x)) })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "progress" && (() => {
            const c = block.content as PageBlockProgress;
            return (
              <>
                <BilingualInput
                  label={L("Section Title", "عنوان شريط الإتقان", lang)}
                  value={c.sectionTitle}
                  onChange={(sectionTitle) => updateContent({ ...c, sectionTitle })}
                />
                <div className="space-y-2 pt-2 border-t border-[var(--hub-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--hub-text-muted)]">
                      {L(`Progress Bars (${c.items.length})`, `أشرطة التقدم (${c.items.length})`, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateContent({
                          ...c,
                          items: [
                            ...c.items,
                            {
                              id: `pg_${Date.now()}`,
                              label: { en: "New Skill", ar: "مهارة جديدة" },
                              percentage: 85,
                              note: "Verified",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--hub-border)] text-[11px] font-semibold hover:bg-[var(--hub-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{L("Add Bar", "إضافة شريط", lang)}</span>
                    </button>
                  </div>
                  {c.items.map((item) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle space-y-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={item.percentage}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) =>
                                x.id === item.id ? { ...x, percentage: Number(e.target.value) } : x
                              ),
                            })
                          }
                          className="w-16 px-2 py-1 text-xs font-mono font-bold rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          value={item.note || ""}
                          onChange={(e) =>
                            updateContent({
                              ...c,
                              items: c.items.map((x) => (x.id === item.id ? { ...x, note: e.target.value } : x)),
                            })
                          }
                          placeholder="Context note"
                          className="flex-1 px-2 py-1 text-[11px] font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <button
                          type="button"
                          onClick={() => updateContent({ ...c, items: c.items.filter((x) => x.id !== item.id) })}
                          className="text-red-500 p-1 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <BilingualInput
                        label={L("Bar Label", "اسم المهارة", lang)}
                        value={item.label}
                        onChange={(label) =>
                          updateContent({ ...c, items: c.items.map((x) => (x.id === item.id ? { ...x, label } : x)) })
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            );
          })()}

          {block.kind === "banner" && (() => {
            const c = block.content as PageBlockBanner;
            return (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Banner Tone", "نمط الإشعار", lang)}
                  </label>
                  <select
                    value={c.tone || "accent"}
                    onChange={(e) =>
                      updateContent({ ...c, tone: e.target.value as PageBlockBanner["tone"] })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value="accent">{L("Accent Highlight", "إبراز رئيسي", lang)}</option>
                    <option value="info">{L("Info (Blue)", "معلومة", lang)}</option>
                    <option value="success">{L("Success (Emerald)", "نجاح / تأكيد", lang)}</option>
                    <option value="warning">{L("Warning (Amber)", "تنبيه", lang)}</option>
                  </select>
                </div>
                <BilingualInput
                  label={L("Badge / Kicker", "الشارة", lang)}
                  value={c.badge}
                  onChange={(badge) => updateContent({ ...c, badge })}
                />
                <BilingualInput
                  label={L("Title", "العنوان", lang)}
                  value={c.title}
                  onChange={(title) => updateContent({ ...c, title })}
                />
                <BilingualInput
                  label={L("Message Body", "النص", lang)}
                  value={c.body}
                  multiline
                  onChange={(body) => updateContent({ ...c, body })}
                />
                <BilingualInput
                  label={L("Action Button Text (optional)", "نص الزر", lang)}
                  value={c.actionText}
                  onChange={(actionText) => updateContent({ ...c, actionText })}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Action Link", "رابط الزر", lang)}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={c.actionHref || ""}
                    onChange={(e) => updateContent({ ...c, actionHref: e.target.value })}
                    placeholder="#(id?1003)"
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};
