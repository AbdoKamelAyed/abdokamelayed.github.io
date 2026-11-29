import React, { useMemo, useState } from "react";
import type { Lang } from "../types/hub";
import { loc, L } from "../utils/i18n";
import {
  getCustomPageByIdOrSlug,
  type PageBlock,
  type PageBlockHero,
  type PageBlockText,
  type PageBlockFeatures,
  type PageBlockSurveyEmbed,
  type PageBlockStats,
  type PageBlockFaq,
  type PageBlockCta,
  type PageBlockMedia,
} from "../utils/pageBuilder";
import { getSurveyFormByIdOrSlug, submitSurveyResponse } from "../utils/surveyForms";
import { ActionButton } from "../components/ActionButton";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  AlertCircle,
  ChevronDown,
  Sparkles,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";

interface PublicCustomPageViewProps {
  pageId: string;
  lang: Lang;
}

export const PublicCustomPageView: React.FC<PublicCustomPageViewProps> = ({ pageId, lang }) => {
  const page = useMemo(() => getCustomPageByIdOrSlug(pageId), [pageId]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaq, setOpenFaq] = useState<Record<string, boolean>>({});

  const directUrl = useMemo(() => {
    if (typeof window === "undefined") return `#(id?${pageId})`;
    return `${window.location.origin}${window.location.pathname}#(id?${pageId})`;
  }, [pageId]);

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(directUrl).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      });
    }
  };

  const toggleFaq = (id: string) => {
    setOpenFaq((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!page) {
    return (
      <main className="min-h-screen py-16 px-4 flex flex-col items-center justify-center">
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
              href="#/"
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
    <div className="min-h-screen py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Top Bar with ID */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--hub-text-muted)]">
          <a
            href="#/"
            className="inline-flex items-center gap-1 hover:text-[var(--hub-accent)] transition-colors"
          >
            {lang === "ar" ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {L("Home", "الرئيسية", lang)}
          </a>
          <div className="flex items-center gap-2 font-mono">
            <span className="px-2 py-0.5 rounded bg-[var(--hub-subtle)] border border-[var(--hub-border)]">
              (id?{page.id})
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              title="Copy direct page link"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)] transition-colors"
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
        <div className="space-y-12">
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

interface RenderCustomPageBlockProps {
  block: PageBlock;
  lang: Lang;
}

export const RenderCustomPageBlock: React.FC<RenderCustomPageBlockProps> = ({ block, lang }) => {
  switch (block.kind) {
    case "hero": {
      const c = block.content as PageBlockHero;
      return (
        <section className="text-center space-y-4 py-8">
          {c.badge && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hub-accent)]/10 text-[var(--hub-accent)] border border-[var(--hub-accent)]/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loc(c.badge, lang)}</span>
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--hub-text)] max-w-2xl mx-auto leading-tight">
            {loc(c.headline, lang)}
          </h1>
          <p className="text-base sm:text-lg text-[var(--hub-text-muted)] max-w-2xl mx-auto leading-relaxed">
            {loc(c.subtitle, lang)}
          </p>
          {(c.primaryButtonText || c.secondaryButtonText) && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {c.primaryButtonText && (
                <a
                  href={c.primaryButtonHref || "#"}
                  className="px-5 py-2.5 rounded-lg bg-[var(--hub-accent)] text-white hover:opacity-90 font-semibold text-sm transition-all shadow-sm"
                >
                  {loc(c.primaryButtonText, lang)}
                </a>
              )}
              {c.secondaryButtonText && (
                <a
                  href={c.secondaryButtonHref || "#"}
                  className="px-5 py-2.5 rounded-lg border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)] font-semibold text-sm transition-all"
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
      return (
        <section className="hub-card p-6 sm:p-8 space-y-4">
          {c.lead && (
            <p className="text-lg font-medium text-[var(--hub-text)] leading-relaxed border-l-2 border-[var(--hub-accent)] pl-4">
              {loc(c.lead, lang)}
            </p>
          )}
          <div className="text-sm text-[var(--hub-text-muted)] leading-relaxed whitespace-pre-line">
            {loc(c.body, lang)}
          </div>
        </section>
      );
    }

    case "features": {
      const c = block.content as PageBlockFeatures;
      const cols = c.columns === 2 ? "sm:grid-cols-2" : c.columns === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 md:grid-cols-3";
      return (
        <section className="space-y-6">
          {(c.sectionTitle || c.sectionSubtitle) && (
            <div className="space-y-1 text-center">
              {c.sectionTitle && (
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--hub-text)]">
                  {loc(c.sectionTitle, lang)}
                </h2>
              )}
              {c.sectionSubtitle && (
                <p className="text-xs sm:text-sm text-[var(--hub-text-muted)]">
                  {loc(c.sectionSubtitle, lang)}
                </p>
              )}
            </div>
          )}
          <div className={`grid grid-cols-1 ${cols} gap-4`}>
            {c.items.map((item) => (
              <div key={item.id} className="hub-card p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--hub-text)]">{loc(item.title, lang)}</h3>
                  {item.badge && (
                    <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-[var(--hub-subtle)] border border-[var(--hub-border)]">
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--hub-text-muted)] leading-relaxed">
                  {loc(item.description, lang)}
                </p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "stats": {
      const c = block.content as PageBlockStats;
      return (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {c.items.map((item) => (
            <div key={item.id} className="hub-card p-4 text-center space-y-1">
              <div className="text-2xl sm:text-3xl font-extrabold text-[var(--hub-accent)] font-mono">
                {item.value}
              </div>
              <div className="text-xs font-medium text-[var(--hub-text)]">{loc(item.label, lang)}</div>
              {item.helper && (
                <div className="text-[10px] text-[var(--hub-text-muted)] font-mono">{item.helper}</div>
              )}
            </div>
          ))}
        </section>
      );
    }

    case "faq": {
      const c = block.content as PageBlockFaq;
      return (
        <section className="space-y-4">
          {c.sectionTitle && (
            <h2 className="text-xl font-bold tracking-tight text-[var(--hub-text)]">
              {loc(c.sectionTitle, lang)}
            </h2>
          )}
          <div className="space-y-2">
            {c.items.map((item) => (
              <FaqItemView key={item.id} item={item} lang={lang} />
            ))}
          </div>
        </section>
      );
    }

    case "cta": {
      const c = block.content as PageBlockCta;
      return (
        <section className="hub-card p-8 text-center space-y-4 bg-gradient-to-b from-[var(--hub-accent)]/5 to-transparent border-[var(--hub-accent)]/20">
          <h2 className="text-2xl font-bold text-[var(--hub-text)]">{loc(c.title, lang)}</h2>
          {c.subtitle && (
            <p className="text-sm text-[var(--hub-text-muted)] max-w-xl mx-auto leading-relaxed">
              {loc(c.subtitle, lang)}
            </p>
          )}
          <div className="pt-2">
            <a
              href={c.buttonHref}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[var(--hub-accent)] text-white hover:opacity-90 font-semibold text-sm transition-all shadow-sm"
            >
              <span>{loc(c.buttonText, lang)}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>
      );
    }

    case "media": {
      const c = block.content as PageBlockMedia;
      return (
        <section className="hub-card p-6 space-y-3">
          {c.mediaType === "code" && c.codeSnippet ? (
            <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto">
              <code>{c.codeSnippet}</code>
            </pre>
          ) : c.url ? (
            <div className="rounded-lg overflow-hidden border border-[var(--hub-border)]">
              <img src={c.url} alt="Media" className="w-full object-cover max-h-96" />
            </div>
          ) : null}
          {c.caption && (
            <p className="text-xs text-[var(--hub-text-muted)] text-center italic">
              {loc(c.caption, lang)}
            </p>
          )}
        </section>
      );
    }

    case "survey_embed": {
      const c = block.content as PageBlockSurveyEmbed;
      return <EmbeddedSurveyBlock surveyId={c.surveyFormId} title={c.embedTitle} description={c.embedDescription} lang={lang} />;
    }

    default:
      return null;
  }
};

const FaqItemView: React.FC<{ item: any; lang: Lang }> = ({ item, lang }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="hub-card rounded-lg overflow-hidden border border-[var(--hub-border)]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full p-4 flex items-center justify-between text-start gap-4 hover:bg-[var(--hub-subtle)] transition-colors"
      >
        <span className="text-sm font-semibold text-[var(--hub-text)]">{loc(item.question, lang)}</span>
        <ChevronDown className={`w-4 h-4 text-[var(--hub-text-muted)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="p-4 pt-0 text-xs text-[var(--hub-text-muted)] leading-relaxed border-t border-[var(--hub-border)]/50 mt-1">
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
}> = ({ surveyId, title, description, lang }) => {
  const form = useMemo(() => getSurveyFormByIdOrSlug(surveyId), [surveyId]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!form) {
    return (
      <div className="hub-card p-6 text-center text-xs text-[var(--hub-text-muted)]">
        {L("Embedded survey form unavailable.", "الاستبيان المضمن غير متاح حالياً.", lang)}
      </div>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    const res = submitSurveyResponse({ formId: form.id, answers });
    if (!res.ok) {
      setError(res.error || "Submission failed");
      throw new Error(res.error || "Failed");
    }
    setSubmitted(true);
  };

  return (
    <div id="survey_section" className="hub-card p-6 sm:p-8 space-y-5 border-[var(--hub-accent)]/30">
      <div className="space-y-1.5 border-b border-[var(--hub-border)] pb-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hub-accent)]">
            {L("Embedded Survey", "استبيان مضمن", lang)}
          </span>
          <a
            href={`#(id?${form.id})`}
            className="text-xs text-[var(--hub-text-muted)] hover:text-[var(--hub-accent)] inline-flex items-center gap-1"
          >
            <span>{L("Open Fullscreen", "فتح بكامل الشاشة", lang)}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <h3 className="text-lg font-bold text-[var(--hub-text)]">
          {title ? loc(title, lang) : loc(form.title, lang)}
        </h3>
        <p className="text-xs text-[var(--hub-text-muted)]">
          {description ? loc(description, lang) : loc(form.description, lang)}
        </p>
      </div>

      {submitted ? (
        <div className="py-6 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm font-semibold">{L("Response recorded cleanly!", "تم تسجيل استجابتك بنجاح!", lang)}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {form.fields.slice(0, 4).map((f) => (
            <div key={f.id} className="space-y-1">
              <label className="text-xs font-medium text-[var(--hub-text)]">{loc(f.label, lang)}</label>
              <input
                type="text"
                placeholder={f.placeholder || ""}
                value={answers[f.id] || ""}
                onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              />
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
