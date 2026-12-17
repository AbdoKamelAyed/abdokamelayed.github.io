import React, { useMemo, useState } from "react";
import type { Lang } from "../types/hub";
import { loc, L } from "../utils/i18n";
import { safeMediaUrl, safeUrl } from "../utils/analytics";
import {
  getCustomPageByIdOrSlug,
  getExistingPageConfig,
  type ExistingPageId,
  type PageBlock,
  type PageBlockBanner,
  type PageBlockColumns,
  type PageBlockHero,
  type PageBlockText,
  type PageBlockSplit,
  type PageBlockFeatures,
  type PageBlockPricing,
  type PageBlockProgress,
  type PageBlockSurveyEmbed,
  type PageBlockStats,
  type PageBlockSteps,
  type PageBlockTabs,
  type PageBlockTestimonials,
  type PageBlockFaq,
  type PageBlockCta,
  type PageBlockMedia,
  type PageBlockDivider,
} from "../utils/pageBuilder";
import { getSurveyFormByIdOrSlug, submitSurveyResponse, type SurveyFormField } from "../utils/surveyForms";
import { buildSectionRouteHref } from "../utils/shortUrlEngine";
import { ActionButton } from "../components/ActionButton";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  AlertCircle,
  ChevronDown,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  Star,
  Image as ImageIcon,
  Quote,
} from "lucide-react";

interface PublicCustomPageViewProps {
  pageId: string;
  lang: Lang;
}

export const PublicCustomPageView: React.FC<PublicCustomPageViewProps> = ({ pageId, lang }) => {
  const page = useMemo(() => getCustomPageByIdOrSlug(pageId), [pageId]);
  const [copiedLink, setCopiedLink] = useState(false);

  const directUrl = useMemo(() => {
    if (typeof window === "undefined") return `#id?${pageId}`;
    return `${window.location.origin}${window.location.pathname}#id?${pageId}`;
  }, [pageId]);

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(directUrl).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      });
    }
  };

  if (!page) {
    return (
      <main className="min-h-[60vh] py-16 px-4 flex flex-col items-center justify-center">
        <div className="max-w-md w-full hub-card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">
            {L("Page Not Found", "الصفحة غير موجودة", lang)}
          </h1>
          <p className="text-sm text-[var(--hub-text-muted)]">
            {L(
              `No custom page was found matching ID or slug "${pageId}".`,
              `لم يتم العثور على صفحة بالمعرف أو الرابط "${pageId}".`,
              lang
            )}
          </p>
          <div className="pt-2">
            <a
              href={buildSectionRouteHref("home")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-[var(--hub-accent)] text-white hover:opacity-90"
            >
              {L("Return to Home", "العودة للرئيسية", lang)}
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="py-6 sm:py-10 px-2 sm:px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top Bar with ID */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--hub-text-muted)] border-b border-[var(--hub-border)] pb-3">
          <a
            href={buildSectionRouteHref("home")}
            className="inline-flex items-center gap-1 hover:text-[var(--hub-accent)] transition-colors whitespace-nowrap"
          >
            {lang === "ar" ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {L("Home", "الرئيسية", lang)}
          </a>
          <div className="flex items-center gap-3 font-mono">
            {page.status === "draft" && (
              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                {L("Draft Preview", "مسودة", lang)}
              </span>
            )}
            <span>id?{page.id}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleCopyLink}
              title="Copy direct page link"
              className="inline-flex items-center gap-1 hover:text-[var(--hub-text)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">{L("Copied", "تم النسخ", lang)}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{L("Copy ID Link", "نسخ الرابط", lang)}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Render Blocks */}
        <div className="space-y-10">
          {page.blocks
            .filter((b) => b.visible !== false)
            .map((block) => (
              <RenderCustomPageBlock key={block.id} block={block} lang={lang} />
            ))}
        </div>
      </div>
    </div>
  );
};

export const ExistingPageBlocksSection: React.FC<{
  pageId: ExistingPageId;
  position: "top" | "bottom";
  lang: Lang;
}> = ({ pageId, position, lang }) => {
  const config = getExistingPageConfig(pageId);
  const pos = config.blocksPosition || "bottom";
  const blocks = (config.additionalBlocks || []).filter((b) => b.visible !== false);

  if (pos !== position || blocks.length === 0) return null;

  return (
    <div className="space-y-10" data-testid={`existing-page-blocks-${pageId}-${position}`}>
      {blocks.map((block) => (
        <RenderCustomPageBlock key={block.id} block={block} lang={lang} />
      ))}
    </div>
  );
};

interface RenderCustomPageBlockProps {
  block: PageBlock;
  lang: Lang;
  isPreview?: boolean;
}

function getBlockWrapperClasses(block: PageBlock): string {
  const st = block.style || {};
  const width =
    st.containerWidth === "narrow"
      ? "max-w-2xl mx-auto"
      : st.containerWidth === "wide"
      ? "max-w-full"
      : "max-w-4xl mx-auto";
  const pad =
    st.padding === "compact"
      ? "py-3"
      : st.padding === "spacious"
      ? "py-10"
      : "py-5";
  const radius =
    st.borderRadius === "none"
      ? "rounded-none"
      : st.borderRadius === "md"
      ? "rounded-lg"
      : st.borderRadius === "xl"
      ? "rounded-xl"
      : "rounded-2xl";
  const shadow =
    st.shadow === "sm"
      ? "shadow-xs"
      : st.shadow === "md"
      ? "shadow-sm"
      : st.shadow === "lg"
      ? "shadow-md"
      : "";
  const surface =
    st.surface === "card"
      ? `${radius} border border-[var(--hub-border)] hub-surface p-6 sm:p-8`
      : st.surface === "subtle"
      ? `${radius} border border-[var(--hub-border)] hub-subtle p-6 sm:p-8`
      : st.surface === "accent"
      ? `${radius} border border-[var(--hub-secondary)]/30 bg-[var(--hub-secondary)]/5 p-6 sm:p-8`
      : st.backgroundType === "solid" || st.backgroundType === "gradient" || (st.borderWidth && st.borderWidth > 0)
      ? `${radius} border border-[var(--hub-border)] p-6 sm:p-8`
      : "";
  const align = st.align === "center" ? "text-center" : "";
  const anim =
    st.entranceAnimation === "fade-up"
      ? "animate-[fadeIn_0.35s_ease-out]"
      : st.entranceAnimation === "zoom-in"
      ? "transition-transform duration-300"
      : "";
  const visMobile = st.hideOnMobile ? "max-md:hidden" : "";
  const visTablet = st.hideOnTablet ? "md:max-lg:hidden" : "";
  const visDesktop = st.hideOnDesktop ? "lg:hidden" : "";
  const custom = (st.customClass || "").replace(/[^A-Za-z0-9_\-\s]/g, "").trim();
  return `${width} ${pad} ${surface} ${shadow} ${align} ${anim} ${visMobile} ${visTablet} ${visDesktop} ${custom}`
    .replace(/\s+/g, " ")
    .trim();
}

function getBlockInlineStyle(block: PageBlock): React.CSSProperties | undefined {
  const st = block.style;
  if (!st) return undefined;
  const css: React.CSSProperties = {};
  if (st.backgroundType === "solid" && st.backgroundColor) {
    css.backgroundColor = st.backgroundColor;
  } else if (st.backgroundType === "gradient" && st.gradientFrom && st.gradientTo) {
    css.backgroundImage = `linear-gradient(135deg, ${st.gradientFrom}, ${st.gradientTo})`;
  }
  if (st.textColor) css.color = st.textColor;
  if (typeof st.paddingTop === "number") css.paddingTop = `${st.paddingTop}px`;
  if (typeof st.paddingBottom === "number") css.paddingBottom = `${st.paddingBottom}px`;
  if (typeof st.paddingX === "number") {
    css.paddingLeft = `${st.paddingX}px`;
    css.paddingRight = `${st.paddingX}px`;
  }
  if (typeof st.marginTop === "number") css.marginTop = `${st.marginTop}px`;
  if (typeof st.marginBottom === "number") css.marginBottom = `${st.marginBottom}px`;
  if (typeof st.borderWidth === "number") css.borderWidth = `${st.borderWidth}px`;
  return Object.keys(css).length > 0 ? css : undefined;
}

export const RenderCustomPageBlock: React.FC<RenderCustomPageBlockProps> = ({ block, lang, isPreview }) => {
  const wrapperClass = getBlockWrapperClasses(block);
  const inlineStyle = getBlockInlineStyle(block);
  const anchorId = (block.style?.cssId || block.style?.anchorId || "").trim() || undefined;

  switch (block.kind) {
    case "hero": {
      const c = block.content as PageBlockHero;
      const centered = (c.layout || block.style?.align || "centered") !== "editorial" && block.style?.align !== "start";
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} ${centered ? "text-center" : "text-start"} space-y-4`}>
          {c.badge && loc(c.badge, lang) && (
            <div className="text-xs font-mono tracking-wide text-[var(--hub-secondary)] font-semibold">
              {loc(c.badge, lang)}
            </div>
          )}
          <h1
            className={`font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--hub-text)] leading-[1.15] [text-wrap:balance] ${
              centered ? "max-w-2xl mx-auto" : "max-w-3xl"
            }`}
          >
            {loc(c.headline, lang)}
          </h1>
          <p
            className={`text-base sm:text-lg text-[var(--hub-text-muted)] leading-relaxed ${
              centered ? "max-w-2xl mx-auto" : "max-w-2xl"
            }`}
          >
            {loc(c.subtitle, lang)}
          </p>
          {((c.primaryButtonText && loc(c.primaryButtonText, lang)) ||
            (c.secondaryButtonText && loc(c.secondaryButtonText, lang))) && (
            <div className={`pt-2 flex flex-wrap items-center gap-3 ${centered ? "justify-center" : "justify-start"}`}>
              {c.primaryButtonText && loc(c.primaryButtonText, lang) && (
                <a
                  href={isPreview ? undefined : safeUrl(c.primaryButtonHref) || c.primaryButtonHref || "#"}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className="px-5 py-2.5 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] hover:opacity-90 font-semibold text-sm transition-opacity whitespace-nowrap"
                >
                  {loc(c.primaryButtonText, lang)}
                </a>
              )}
              {c.secondaryButtonText && loc(c.secondaryButtonText, lang) && (
                <a
                  href={isPreview ? undefined : safeUrl(c.secondaryButtonHref) || c.secondaryButtonHref || "#"}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className="px-5 py-2.5 rounded-lg border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)] font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  {loc(c.secondaryButtonText, lang)}
                </a>
              )}
            </div>
          )}
        </section>
      );
    }

    case "text": {
      const c = block.content as PageBlockText;
      const surfaceClass =
        block.style?.surface && block.style.surface !== "default"
          ? wrapperClass
          : `${wrapperClass} rounded-2xl border border-[var(--hub-border)] hub-surface p-6 sm:p-8`;
      return (
        <section id={anchorId} style={inlineStyle} className={`${surfaceClass} space-y-4`}>
          {c.lead && loc(c.lead, lang) && (
            <h2 className="font-display text-xl font-semibold text-[var(--hub-text)] leading-snug">
              {loc(c.lead, lang)}
            </h2>
          )}
          <div className="text-sm sm:text-base text-[var(--hub-text-muted)] leading-relaxed whitespace-pre-line max-w-[70ch]">
            {loc(c.body, lang)}
          </div>
        </section>
      );
    }

    case "split": {
      const c = block.content as PageBlockSplit;
      const imgFirst = c.imagePosition === "left";
      const surfaceClass =
        block.style?.surface && block.style.surface !== "default"
          ? wrapperClass
          : `${wrapperClass} rounded-2xl border border-[var(--hub-border)] hub-surface p-6 sm:p-8`;
      return (
        <section id={anchorId} style={inlineStyle} className={surfaceClass}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className={`md:col-span-7 space-y-3 ${imgFirst ? "md:order-2" : "md:order-1"}`}>
              {c.badge && loc(c.badge, lang) && (
                <div className="text-xs font-mono text-[var(--hub-secondary)] font-semibold">
                  {loc(c.badge, lang)}
                </div>
              )}
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--hub-text)]">
                {loc(c.heading, lang)}
              </h2>
              <p className="text-sm sm:text-base text-[var(--hub-text-muted)] leading-relaxed whitespace-pre-line">
                {loc(c.body, lang)}
              </p>
              {c.ctaText && loc(c.ctaText, lang) && (
                <div className="pt-2">
                  <a
                    href={isPreview ? undefined : safeUrl(c.ctaHref) || c.ctaHref || "#"}
                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--hub-secondary)] hover:underline"
                  >
                    <span>{loc(c.ctaText, lang)}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </a>
                </div>
              )}
            </div>
            <div className={`md:col-span-5 ${imgFirst ? "md:order-1" : "md:order-2"}`}>
              <ResilientBlockImage src={c.imageUrl} alt={loc(c.heading, lang)} />
            </div>
          </div>
        </section>
      );
    }

    case "features": {
      const c = block.content as PageBlockFeatures;
      const cols =
        c.columns === 2
          ? "sm:grid-cols-2"
          : c.columns === 4
          ? "sm:grid-cols-2 lg:grid-cols-4"
          : "sm:grid-cols-2 md:grid-cols-3";
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-6`}>
          {(c.sectionTitle || c.sectionSubtitle) && (
            <div className="space-y-1.5">
              {c.sectionTitle && loc(c.sectionTitle, lang) && (
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--hub-text)]">
                  {loc(c.sectionTitle, lang)}
                </h2>
              )}
              {c.sectionSubtitle && loc(c.sectionSubtitle, lang) && (
                <p className="text-sm text-[var(--hub-text-muted)] max-w-2xl">
                  {loc(c.sectionSubtitle, lang)}
                </p>
              )}
            </div>
          )}
          <div className={`grid grid-cols-1 ${cols} gap-4`}>
            {c.items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--hub-border)] hub-surface p-5 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--hub-text)]">{loc(item.title, lang)}</h3>
                    {item.badge && (
                      <span className="text-[11px] font-mono text-[var(--hub-secondary)] shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed">
                    {loc(item.description, lang)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "stats": {
      const c = block.content as PageBlockStats;
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-4`}>
          {c.sectionTitle && loc(c.sectionTitle, lang) && (
            <h2 className="font-display text-xl font-bold tracking-tight text-[var(--hub-text)]">
              {loc(c.sectionTitle, lang)}
            </h2>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {c.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-[var(--hub-border)] hub-surface p-4 space-y-1">
                <div className="text-2xl sm:text-3xl font-bold text-[var(--hub-secondary)] font-mono tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs font-semibold text-[var(--hub-text)]">{loc(item.label, lang)}</div>
                {item.helper && (
                  <div className="text-[11px] text-[var(--hub-text-muted)] font-mono">{item.helper}</div>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "steps": {
      const c = block.content as PageBlockSteps;
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-5`}>
          {(c.sectionTitle || c.sectionSubtitle) && (
            <div className="space-y-1">
              {c.sectionTitle && loc(c.sectionTitle, lang) && (
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--hub-text)]">
                  {loc(c.sectionTitle, lang)}
                </h2>
              )}
              {c.sectionSubtitle && loc(c.sectionSubtitle, lang) && (
                <p className="text-sm text-[var(--hub-text-muted)]">{loc(c.sectionSubtitle, lang)}</p>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {c.items.map((item, idx) => (
              <div key={item.id} className="rounded-xl border border-[var(--hub-border)] hub-surface p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--hub-secondary)]">
                  <span className="font-bold">{item.stepNumber || String(idx + 1).padStart(2, "0")}</span>
                  {item.tag && <span className="text-[var(--hub-text-muted)]">{item.tag}</span>}
                </div>
                <h3 className="text-sm font-bold text-[var(--hub-text)]">{loc(item.title, lang)}</h3>
                <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed">
                  {loc(item.description, lang)}
                </p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "testimonials": {
      const c = block.content as PageBlockTestimonials;
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-5`}>
          {c.sectionTitle && loc(c.sectionTitle, lang) && (
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--hub-text)]">
              {loc(c.sectionTitle, lang)}
            </h2>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {c.items.map((item) => (
              <blockquote
                key={item.id}
                className="rounded-xl border border-[var(--hub-border)] hub-surface p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <Quote className="w-4 h-4 text-[var(--hub-secondary)] opacity-70" />
                  <p className="text-sm text-[var(--hub-text)] leading-relaxed">
                    "{loc(item.quote, lang)}"
                  </p>
                </div>
                <footer className="text-xs text-[var(--hub-text-muted)] pt-2 border-t border-[var(--hub-border)]">
                  <span className="font-semibold text-[var(--hub-text)]">{item.author}</span>
                  {item.role && <span> · {item.role}</span>}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      );
    }

    case "faq": {
      const c = block.content as PageBlockFaq;
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-4`}>
          {c.sectionTitle && loc(c.sectionTitle, lang) && (
            <h2 className="font-display text-xl font-bold tracking-tight text-[var(--hub-text)]">
              {loc(c.sectionTitle, lang)}
            </h2>
          )}
          <div className="divide-y divide-[var(--hub-border)] rounded-xl border border-[var(--hub-border)] hub-surface overflow-hidden">
            {c.items.map((item) => (
              <FaqItemView key={item.id} item={item} lang={lang} />
            ))}
          </div>
        </section>
      );
    }

    case "cta": {
      const c = block.content as PageBlockCta;
      const surfaceClass =
        block.style?.surface && block.style.surface !== "default"
          ? wrapperClass
          : `${wrapperClass} rounded-2xl border border-[var(--hub-border)] hub-subtle p-8`;
      return (
        <section id={anchorId} style={inlineStyle} className={`${surfaceClass} text-center space-y-4`}>
          <h2 className="font-display text-2xl font-bold text-[var(--hub-text)]">{loc(c.title, lang)}</h2>
          {c.subtitle && loc(c.subtitle, lang) && (
            <p className="text-sm text-[var(--hub-text-muted)] max-w-xl mx-auto leading-relaxed">
              {loc(c.subtitle, lang)}
            </p>
          )}
          <div className="pt-1">
            <a
              href={isPreview ? undefined : safeUrl(c.buttonHref) || c.buttonHref || "#"}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] hover:opacity-90 font-semibold text-sm transition-opacity whitespace-nowrap"
            >
              <span>{loc(c.buttonText, lang)}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </a>
          </div>
        </section>
      );
    }

    case "media": {
      const c = block.content as PageBlockMedia;
      const surfaceClass =
        block.style?.surface && block.style.surface !== "default"
          ? wrapperClass
          : `${wrapperClass} rounded-2xl border border-[var(--hub-border)] hub-surface p-5 sm:p-6`;
      return (
        <section id={anchorId} style={inlineStyle} className={`${surfaceClass} space-y-3`}>
          {c.mediaType === "code" && c.codeSnippet ? (
            <pre dir="ltr" className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto">
              <code>{c.codeSnippet}</code>
            </pre>
          ) : c.mediaType === "video" && c.url ? (
            <div className="aspect-video rounded-xl overflow-hidden border border-[var(--hub-border)] bg-black">
              <video src={safeMediaUrl(c.url) || c.url} controls className="w-full h-full object-contain" />
            </div>
          ) : c.url ? (
            <ResilientBlockImage src={c.url} alt={c.caption ? loc(c.caption, lang) : "Media"} />
          ) : null}
          {c.caption && loc(c.caption, lang) && (
            <p className="text-xs text-[var(--hub-text-muted)] text-center">
              {loc(c.caption, lang)}
            </p>
          )}
        </section>
      );
    }

    case "survey_embed": {
      const c = block.content as PageBlockSurveyEmbed;
      return (
        <div id={anchorId} style={inlineStyle} className={wrapperClass}>
          <EmbeddedSurveyBlock
            surveyId={c.surveyFormId}
            title={c.embedTitle}
            description={c.embedDescription}
            lang={lang}
            isPreview={isPreview}
          />
        </div>
      );
    }

    case "divider": {
      const c = block.content as PageBlockDivider;
      if (c.variant === "space") {
        return <div id={anchorId} className="h-6" aria-hidden="true" />;
      }
      if (c.variant === "labeled" && c.label && loc(c.label, lang)) {
        return (
          <div id={anchorId} className={`${wrapperClass} flex items-center gap-4`}>
            <div className="h-px flex-1 bg-[var(--hub-border)]" />
            <span className="text-xs font-mono text-[var(--hub-text-muted)] whitespace-nowrap">
              {loc(c.label, lang)}
            </span>
            <div className="h-px flex-1 bg-[var(--hub-border)]" />
          </div>
        );
      }
      return <hr id={anchorId} className="border-[var(--hub-border)] my-2" />;
    }

    case "columns": {
      const c = block.content as PageBlockColumns;
      const cols = c.columnsCount === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-4`}>
          {c.sectionTitle && loc(c.sectionTitle, lang) && (
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              {loc(c.sectionTitle, lang)}
            </h2>
          )}
          <div className={`grid grid-cols-1 ${cols} gap-4`}>
            {(c.panes || []).map((pane) => (
              <div
                key={pane.id}
                className="rounded-xl border border-[var(--hub-border)] hub-surface p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <h3 className="text-base font-bold">{loc(pane.title, lang)}</h3>
                  <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed whitespace-pre-line">
                    {loc(pane.body, lang)}
                  </p>
                </div>
                {pane.ctaText && loc(pane.ctaText, lang) && (
                  <a
                    href={isPreview ? undefined : safeUrl(pane.ctaHref) || pane.ctaHref || "#"}
                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hub-secondary)] hover:underline pt-1"
                  >
                    <span>{loc(pane.ctaText, lang)}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "pricing": {
      const c = block.content as PageBlockPricing;
      const pricingGridCols = isPreview
        ? "grid-cols-1"
        : (c.tiers?.length || 0) === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-6`}>
          {(c.sectionTitle || c.sectionSubtitle) && (
            <div className="space-y-1">
              {c.sectionTitle && loc(c.sectionTitle, lang) && (
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {loc(c.sectionTitle, lang)}
                </h2>
              )}
              {c.sectionSubtitle && loc(c.sectionSubtitle, lang) && (
                <p className="text-sm text-[var(--hub-text-muted)]">{loc(c.sectionSubtitle, lang)}</p>
              )}
            </div>
          )}
          <div className={`grid ${pricingGridCols} gap-4`}>
            {(c.tiers || []).map((tier) => {
              const featLines = loc(tier.features, lang)
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean);
              return (
                <div
                  key={tier.id}
                  className={`min-w-0 rounded-2xl border p-5 sm:p-6 space-y-4 flex flex-col justify-between ${
                    tier.highlighted
                      ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/5"
                      : "border-[var(--hub-border)] hub-surface"
                  }`}
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <h3 className="font-display text-base sm:text-lg font-bold break-words">{loc(tier.name, lang)}</h3>
                      {tier.highlighted && (
                        <span className="text-[11px] font-mono font-semibold text-[var(--hub-secondary)] shrink-0">
                          {L("Recommended", "موصى به", lang)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
                      <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
                        {tier.price}
                      </span>
                      {tier.period && loc(tier.period, lang) && (
                        <span className="text-xs text-[var(--hub-text-muted)] whitespace-nowrap">/ {loc(tier.period, lang)}</span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--hub-text-muted)] leading-relaxed">
                      {loc(tier.description, lang)}
                    </p>
                    {featLines.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-[var(--hub-border)] text-xs">
                        {featLines.map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {tier.ctaText && loc(tier.ctaText, lang) && (
                    <a
                      href={isPreview ? undefined : safeUrl(tier.ctaHref) || tier.ctaHref || buildSectionRouteHref("contact")}
                      onClick={isPreview ? (e) => e.preventDefault() : undefined}
                      className={`w-full text-center px-4 py-2 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 ${
                        tier.highlighted
                          ? "bg-[var(--hub-primary)] text-[var(--hub-bg)]"
                          : "border border-[var(--hub-border)] hover:border-[var(--hub-secondary)]"
                      }`}
                    >
                      {loc(tier.ctaText, lang)}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case "tabs": {
      const c = block.content as PageBlockTabs;
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-4`}>
          <TabsBlockView content={c} lang={lang} />
        </section>
      );
    }

    case "progress": {
      const c = block.content as PageBlockProgress;
      return (
        <section id={anchorId} style={inlineStyle} className={`${wrapperClass} space-y-4`}>
          {c.sectionTitle && loc(c.sectionTitle, lang) && (
            <h2 className="font-display text-xl font-bold tracking-tight">
              {loc(c.sectionTitle, lang)}
            </h2>
          )}
          <div className="space-y-3">
            {(c.items || []).map((item) => {
              const pct = Math.max(0, Math.min(100, Number(item.percentage) || 0));
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold">{loc(item.label, lang)}</span>
                    <span className="font-mono tabular-nums text-[var(--hub-text-muted)]">
                      {item.note ? `${item.note} · ` : ""}
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--hub-subtle)] border border-[var(--hub-border)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--hub-secondary)] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case "banner": {
      const c = block.content as PageBlockBanner;
      const toneClass =
        c.tone === "success"
          ? "border-emerald-500/40 bg-emerald-500/5"
          : c.tone === "warning"
          ? "border-amber-500/40 bg-amber-500/5"
          : c.tone === "info"
          ? "border-[var(--hub-secondary)]/40 bg-[var(--hub-surface)]"
          : "border-[var(--hub-secondary)]/40 bg-[var(--hub-secondary)]/5";
      return (
        <section
          id={anchorId}
          style={inlineStyle}
          className={`${wrapperClass} rounded-2xl border ${toneClass} p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4`}
        >
          <div className="space-y-1 min-w-0 flex-1">
            {c.badge && loc(c.badge, lang) && (
              <div className="text-[11px] font-mono font-semibold text-[var(--hub-secondary)]">
                {loc(c.badge, lang)}
              </div>
            )}
            <h3 className="font-display text-lg font-bold">{loc(c.title, lang)}</h3>
            <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed">
              {loc(c.body, lang)}
            </p>
          </div>
          {c.actionText && loc(c.actionText, lang) && (
            <a
              href={isPreview ? undefined : safeUrl(c.actionHref) || c.actionHref || buildSectionRouteHref("contact")}
              onClick={isPreview ? (e) => e.preventDefault() : undefined}
              className="px-4 py-2 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-xs font-semibold hover:opacity-90 shrink-0 whitespace-nowrap"
            >
              {loc(c.actionText, lang)}
            </a>
          )}
        </section>
      );
    }

    default:
      return null;
  }
};

const TabsBlockView: React.FC<{ content: PageBlockTabs; lang: Lang }> = ({ content, lang }) => {
  const tabs = content.tabs || [];
  const [activeId, setActiveId] = useState(tabs[0]?.id || "");
  const active = tabs.find((t) => t.id === activeId) || tabs[0];

  return (
    <div className="space-y-4">
      {content.sectionTitle && loc(content.sectionTitle, lang) && (
        <h2 className="font-display text-xl font-bold tracking-tight">
          {loc(content.sectionTitle, lang)}
        </h2>
      )}
      {tabs.length > 0 && (
        <>
          <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--hub-border)] hub-subtle p-1">
            {tabs.map((tab) => {
              const selected = tab.id === active?.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    selected
                      ? "bg-[var(--hub-bg)] text-[var(--hub-secondary)] shadow-xs"
                      : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                  }`}
                >
                  {loc(tab.label, lang)}
                </button>
              );
            })}
          </div>
          {active && (
            <div role="tabpanel" className="rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] p-5 space-y-2">
              <h3 className="font-display text-base font-bold">{loc(active.heading, lang)}</h3>
              <p className="text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed whitespace-pre-line">
                {loc(active.body, lang)}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const ResilientBlockImage: React.FC<{ src?: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  const resolved = safeMediaUrl(src) || (src && src.startsWith("/") ? src : "");

  if (!resolved || failed) {
    return (
      <div className="aspect-video w-full rounded-xl border border-[var(--hub-border)] hub-subtle flex flex-col items-center justify-center p-6 text-center gap-2">
        <ImageIcon className="w-6 h-6 text-[var(--hub-text-muted)] opacity-60" />
        <span className="text-xs text-[var(--hub-text-muted)] truncate max-w-full">{alt || "Visual preview"}</span>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-[var(--hub-border)] bg-[var(--hub-subtle)]">
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full object-cover max-h-80"
      />
    </div>
  );
};

const FaqItemView: React.FC<{ item: any; lang: Lang }> = ({ item, lang }) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full p-4 flex items-center justify-between text-start gap-4 hover:bg-[var(--hub-subtle)] transition-colors cursor-pointer"
      >
        <span className="text-sm font-semibold text-[var(--hub-text)]">{loc(item.question, lang)}</span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--hub-text-muted)] shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <div className="px-4 pb-4 text-xs sm:text-sm text-[var(--hub-text-muted)] leading-relaxed">
          {loc(item.answer, lang)}
        </div>
      )}
    </div>
  );
};

const EmbeddedSurveyBlock: React.FC<{
  surveyId: string;
  title?: any;
  description?: any;
  lang: Lang;
  isPreview?: boolean;
}> = ({ surveyId, title, description, lang, isPreview }) => {
  const form = useMemo(() => getSurveyFormByIdOrSlug(surveyId), [surveyId]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!form) {
    return (
      <div className="rounded-2xl border border-[var(--hub-border)] hub-surface p-6 text-center text-xs text-[var(--hub-text-muted)]">
        {L("Embedded survey form unavailable.", "الاستبيان المضمن غير متاح حالياً.", lang)}
      </div>
    );
  }

  const handleSubmit = async () => {
    if (isPreview) return;
    setError(null);
    const res = submitSurveyResponse({ formId: form.id, answers });
    if (!res.ok) {
      setError(res.error || "Submission failed");
      throw new Error(res.error || "Failed");
    }
    setSubmitted(true);
  };

  const renderInlineField = (f: SurveyFormField) => {
    const val = answers[f.id];
    if (f.type === "textarea") {
      return (
        <textarea
          rows={3}
          placeholder={f.placeholder || ""}
          value={val || ""}
          onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
          className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
        />
      );
    }
    if (f.type === "select") {
      return (
        <select
          value={val || ""}
          onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
          className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
        >
          <option value="">{L("— Select an option —", "— اختر خياراً —", lang)}</option>
          {(f.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }
    if (f.type === "radio") {
      return (
        <div className="flex flex-wrap gap-2">
          {(f.options || []).map((opt) => (
            <label key={opt} className="inline-flex items-center gap-1.5 text-xs cursor-pointer px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)]">
              <input
                type="radio"
                name={`embed-${f.id}`}
                checked={val === opt}
                onChange={() => setAnswers({ ...answers, [f.id]: opt })}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      );
    }
    if (f.type === "checkbox") {
      const arr: string[] = Array.isArray(val) ? val : [];
      return (
        <div className="flex flex-wrap gap-2">
          {(f.options || []).map((opt) => (
            <label key={opt} className="inline-flex items-center gap-1.5 text-xs cursor-pointer px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)]">
              <input
                type="checkbox"
                checked={arr.includes(opt)}
                onChange={() => {
                  const next = arr.includes(opt) ? arr.filter((x) => x !== opt) : [...arr, opt];
                  setAnswers({ ...answers, [f.id]: next });
                }}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      );
    }
    if (f.type === "rating") {
      const ratingVal = typeof val === "number" ? val : 0;
      return (
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setAnswers({ ...answers, [f.id]: star })}
              aria-label={`${star} stars`}
              className={`p-1.5 rounded-lg border ${ratingVal >= star ? "border-amber-500 text-amber-500" : "border-[var(--hub-border)] text-[var(--hub-text-muted)]"}`}
            >
              <Star className={`w-4 h-4 ${ratingVal >= star ? "fill-amber-500" : ""}`} />
            </button>
          ))}
        </div>
      );
    }
    if (f.type === "scale") {
      return (
        <div className="flex flex-wrap gap-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setAnswers({ ...answers, [f.id]: num })}
              className={`w-7 h-7 rounded text-xs font-mono border ${
                val === num ? "bg-[var(--hub-secondary)] text-white border-[var(--hub-secondary)]" : "border-[var(--hub-border)]"
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      );
    }
    if (f.type === "boolean") {
      return (
        <button
          type="button"
          onClick={() => setAnswers({ ...answers, [f.id]: !val })}
          className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
            val ? "border-emerald-500 bg-emerald-500/10 text-emerald-600" : "border-[var(--hub-border)]"
          }`}
        >
          {val ? L("Yes", "نعم", lang) : L("No", "لا", lang)}
        </button>
      );
    }

    return (
      <input
        type={f.type === "email" ? "email" : f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
        placeholder={f.placeholder || ""}
        value={val || ""}
        onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
        className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
      />
    );
  };

  return (
    <div id="survey_section" className="rounded-2xl border border-[var(--hub-border)] hub-surface p-6 sm:p-8 space-y-5">
      <div className="space-y-1.5 border-b border-[var(--hub-border)] pb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono font-semibold text-[var(--hub-secondary)]">
            {L("Survey Form", "استبيان", lang)} · id?{form.id}
          </span>
          <a
            href={isPreview ? undefined : `#id?${form.id}`}
            onClick={isPreview ? (e) => e.preventDefault() : undefined}
            className="text-xs text-[var(--hub-text-muted)] hover:text-[var(--hub-secondary)] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{L("Open Fullscreen", "فتح بكامل الشاشة", lang)}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <h3 className="text-lg font-bold text-[var(--hub-text)]">
          {title && loc(title, lang) ? loc(title, lang) : loc(form.title, lang)}
        </h3>
        <p className="text-xs text-[var(--hub-text-muted)]">
          {description && loc(description, lang) ? loc(description, lang) : loc(form.description, lang)}
        </p>
      </div>

      {submitted ? (
        <div className="py-6 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm font-semibold">{L("Response recorded cleanly!", "تم تسجيل استجابتك بنجاح!", lang)}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {form.fields.map((f) => (
            <div key={f.id} className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--hub-text)] block">
                {loc(f.label, lang)}
                {f.required && <span className="text-red-500 ms-1">*</span>}
              </label>
              {renderInlineField(f)}
            </div>
          ))}
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="pt-2 flex justify-end">
            <ActionButton
              type="button"
              variant="primary"
              onClick={handleSubmit}
              loadingText={L("Submitting...", "جاري الإرسال...", lang)}
            >
              {L("Submit Response", "إرسال الاستجابة", lang)}
            </ActionButton>
          </div>
        </div>
      )}
    </div>
  );
};
