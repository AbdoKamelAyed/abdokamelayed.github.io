import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Camera,
  Code2,
  Compass,
  GitBranch,
  Globe,
  Layers,
  Maximize2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type {
  ArticleRecord,
  HubCuratedSection,
  HubDatasets,
  Lang,
  MediaAssetRecord,
} from "../types/hub";
import {
  classifyArticleSection,
  classifyArticleSubGenre,
  classifyKnowledgeSection,
  classifyMediaSection,
  classifyMediaSubGenre,
  classifyProjectSection,
  HUB_CURATED_SECTION_ORDER,
  HUB_CURATED_SECTIONS,
  inferLiteratureLanguage,
  resolveArticlePublicationId,
  resolveMediaPublicationId,
} from "../utils/hubSections";
import { safeMediaUrl } from "../utils/analytics";
import { formatDate, L, loc, t } from "../utils/i18n";
import {
  buildSectionRouteHref,
  getCanonicalShortHrefForArticle,
} from "../utils/shortUrlEngine";
import { ArticleCard, ProjectCard } from "../components/Cards";
import { useIndexedDbObjectUrl } from "../hooks/useIndexedDbObjectUrl";

const CreaSlideImage: React.FC<{
  asset: MediaAssetRecord;
  alt: string;
  filterCss?: string;
  className?: string;
}> = ({ asset, alt, filterCss, className = "w-full h-full object-cover" }) => {
  const { resolvedUrl } = useIndexedDbObjectUrl(asset.url);
  const src = resolvedUrl || safeMediaUrl(asset.url);
  if (!src) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[var(--hub-surface)] text-xs text-[var(--hub-text-muted)]">
        {alt}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      style={filterCss ? { filter: filterCss } : undefined}
      className={className}
    />
  );
};

function buildCssFilter(adj?: MediaAssetRecord["photoAdjustments"]): string {
  if (!adj) return "brightness(104%) contrast(108%) saturate(106%)";
  const b = adj.brightness ?? 100;
  const c = adj.contrast ?? 100;
  const s = adj.saturate ?? 100;
  const w = adj.warmth ?? 0;
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%) sepia(${Math.max(0, w)}%)`;
}

export const CuratedSectionPage: React.FC<{
  section: HubCuratedSection;
  data: HubDatasets;
  lang: Lang;
}> = ({ section, data, lang }) => {
  const meta = HUB_CURATED_SECTIONS[section];

  // Sub-filters per domain
  const [tekFilter, setTekFilter] = useState<"all" | "github" | "tech" | "math" | "physics">("all");
  const [letraLangFilter, setLetraLangFilter] = useState<"all" | "ar" | "en">("all");
  const [letraGenreFilter, setLetraGenreFilter] = useState<"all" | "poem" | "novel" | "story">("all");
  const [creaFilter, setCreaFilter] = useState<"all" | "photography" | "photo" | "design">("all");

  // CREA showcase slider + comparison split state
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [compareSplit, setCompareSplit] = useState(54);
  const [lightboxItem, setLightboxItem] = useState<{ asset: MediaAssetRecord; title: string } | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setActiveSlideIndex(0);
    setLightboxItem(null);
  }, [section, creaFilter]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxItem(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lastTriggerRef.current?.focus();
    };
  }, [lightboxItem]);

  // Bucket items across all four sections for switcher counts
  const sectionCounts = useMemo(() => {
    const counts: Record<HubCuratedSection, number> = { tek: 0, letra: 0, crea: 0, genr: 0 };
    for (const a of data.articles) {
      counts[classifyArticleSection(a)] += 1;
    }
    for (const m of data.mediaAssets) {
      if (m.mediaType === "image") {
        counts[classifyMediaSection(m)] += 1;
      }
    }
    return counts;
  }, [data.articles, data.mediaAssets]);

  const sectionArticles = useMemo(() => {
    return data.articles
      .filter((a) => classifyArticleSection(a) === section)
      .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  }, [data.articles, section]);

  const filteredTekArticles = useMemo(() => {
    if (section !== "tek") return [];
    if (tekFilter === "all") return sectionArticles;
    return sectionArticles.filter((a) => classifyArticleSubGenre(a) === tekFilter);
  }, [section, sectionArticles, tekFilter]);

  const filteredTekProjects = useMemo(() => {
    if (section !== "tek") return [];
    return data.projects.filter((p) => classifyProjectSection(p) === "tek");
  }, [section, data.projects]);

  const filteredTekKnowledge = useMemo(() => {
    if (section !== "tek") return [];
    const base = data.knowledge.filter((k) => classifyKnowledgeSection(k) === "tek");
    if (tekFilter === "all" || tekFilter === "github") return base;
    return base.filter((k) => {
      const text = `${k.category} ${loc(k.title, "en")} ${k.tags.join(" ")}`.toLowerCase();
      if (tekFilter === "math") return text.includes("math") || text.includes("algebra");
      if (tekFilter === "physics") return text.includes("physics") || text.includes("quantum");
      return true;
    });
  }, [section, data.knowledge, tekFilter]);

  const filteredLetraArticles = useMemo(() => {
    if (section !== "letra") return [];
    return sectionArticles.filter((a) => {
      const sub = classifyArticleSubGenre(a);
      if (letraGenreFilter !== "all" && sub !== letraGenreFilter) return false;
      if (letraLangFilter !== "all") {
        const litLang = inferLiteratureLanguage(a);
        if (litLang !== "bilingual" && litLang !== letraLangFilter) return false;
      }
      return true;
    });
  }, [section, sectionArticles, letraGenreFilter, letraLangFilter]);

  const creaImages = useMemo(() => {
    if (section !== "crea") return [];
    return data.mediaAssets.filter((m) => {
      if (m.mediaType !== "image") return false;
      if (classifyMediaSection(m) !== "crea") return false;
      if (creaFilter === "all") return true;
      return classifyMediaSubGenre(m) === creaFilter;
    });
  }, [section, data.mediaAssets, creaFilter]);

  const safeSlideIdx = creaImages.length > 0 ? Math.min(activeSlideIndex, creaImages.length - 1) : 0;
  const currentSlide = creaImages[safeSlideIdx] || null;

  const genrKnowledge = useMemo(() => {
    if (section !== "genr") return [];
    return data.knowledge.filter((k) => classifyKnowledgeSection(k) === "genr");
  }, [section, data.knowledge]);

  const gh = data.github;
  const repoMap = useMemo(
    () => new Map(gh.repositories.map((r) => [r.name.toLowerCase(), r])),
    [gh.repositories]
  );

  return (
    <div className="space-y-10" data-testid={`curated-section-${section}`}>
      {/* Cross-Section Switcher Strip */}
      <nav
        aria-label={L("Curated Domain Sections", "الأقسام المصنفة", lang)}
        className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hub-border)] pb-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          {HUB_CURATED_SECTION_ORDER.map((secKey) => {
            const secMeta = HUB_CURATED_SECTIONS[secKey];
            const active = secKey === section;
            return (
              <a
                key={secKey}
                href={buildSectionRouteHref(secKey)}
                data-testid={`curated-tab-${secKey}`}
                className={`px-3.5 py-2 rounded-[var(--hub-control-radius)] border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                  active
                    ? "border-[var(--hub-primary)] bg-[var(--hub-primary)] text-[var(--hub-bg)]"
                    : "border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] hover:border-[var(--hub-secondary)]"
                }`}
              >
                <span className="font-mono tracking-wide">{secMeta.code}</span>
                <span className="font-mono text-[11px] opacity-75 tabular-nums">
                  ({sectionCounts[secKey]})
                </span>
              </a>
            );
          })}
        </div>

        <span className="text-xs font-mono text-[var(--hub-text-muted)] tabular-nums">
          #id?{meta.shortId}
        </span>
      </nav>

      {/* Section Header */}
      <header className="max-w-3xl space-y-2.5 border-b border-[var(--hub-border)] pb-6">
        <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-secondary)] font-semibold">
          {meta.code} · {meta.tagline[lang]}
        </div>
        <h1 className={`${section === "letra" ? "font-literary" : "font-display"} text-3xl sm:text-4xl font-bold tracking-tight text-[var(--hub-text)]`}>
          {meta.title[lang]}
        </h1>
        <p className="text-base text-[var(--hub-text-muted)] leading-relaxed">
          {meta.description[lang]}
        </p>
      </header>

      {/* ============================ TEK SECTION ============================ */}
      {section === "tek" && (
        <div className="space-y-10">
          {/* Sub-topic Filter Bar */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={L("TEK Topics", "فروع TEK", lang)}>
            {(
              [
                ["all", L("All TEK", "الكل", lang)],
                ["github", L("GitHub Status", "حالة GitHub", lang)],
                ["tech", L("Technology", "التقنية", lang)],
                ["math", L("Mathematics", "الرياضيات", lang)],
                ["physics", L("Physics", "الفيزياء", lang)],
              ] as ["all" | "github" | "tech" | "math" | "physics", string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tekFilter === key}
                data-testid={`tek-filter-${key}`}
                onClick={() => setTekFilter(key)}
                className={`px-3.5 py-1.5 rounded-[var(--hub-control-radius)] text-xs font-semibold border transition-colors cursor-pointer ${
                  tekFilter === key
                    ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)] text-[#FBF9F5]"
                    : "border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] hover:border-[var(--hub-text-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Live GitHub Status Panel */}
          {(tekFilter === "all" || tekFilter === "github") && (
            <section
              data-testid="tek-github-status-card"
              aria-labelledby="tek-github-heading"
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hub-border)] pb-4">
                <div className="space-y-1">
                  <h2 id="tek-github-heading" className="font-display text-xl font-bold inline-flex items-center gap-2">
                    <GitBranch className="w-5 h-5 text-[var(--hub-secondary)]" />
                    <span>{L("Live GitHub Status & Repository Telemetry", "حالة GitHub المباشرة والمستودعات", lang)}</span>
                  </h2>
                  <p className="text-xs font-mono text-[var(--hub-text-muted)]">
                    <span dir="ltr">@{gh.profile.username || "AbdoKamelAyed"}</span>
                    {" · "}
                    {L("Last synced", "آخر تحديث", lang)}: {formatDate(gh.syncMeta.lastSuccessfulSync || gh.profile.updatedAt, lang)}
                  </p>
                </div>
                <a
                  href={buildSectionRouteHref("github")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] text-xs font-semibold hover:border-[var(--hub-secondary)] transition-colors"
                >
                  <span>{L("Full GitHub Analytics", "تحليلات GitHub الكاملة", lang)}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] p-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Public Repositories", "المستودعات العامة", lang)}</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
                    {gh.statistics.totalPublicRepositories ?? gh.repositories.length}
                  </div>
                </div>
                <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] p-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Total Stars", "إجمالي النجوم", lang)}</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
                    {gh.statistics.totalStarsReceived ?? 0}
                  </div>
                </div>
                <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] p-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Total Forks", "التفرعات", lang)}</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
                    {gh.statistics.totalForks ?? 0}
                  </div>
                </div>
                <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] p-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Top Language", "اللغة الأبرز", lang)}</div>
                  <div className="mt-1.5 text-lg font-bold font-mono truncate">
                    {gh.languages.languages[0]?.language || "TypeScript"}
                  </div>
                </div>
              </div>

              {gh.activity.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {gh.activity.slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] px-4 py-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{ev.summary}</div>
                        <div className="text-[11px] font-mono text-[var(--hub-text-muted)] mt-0.5">
                          {ev.type} · {formatDate(ev.createdAt, lang)}
                        </div>
                      </div>
                      {ev.url && (
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={ev.summary}
                          className="p-1 text-[var(--hub-secondary)] shrink-0"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TEK Monographs & Articles */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-3 border-b border-[var(--hub-border)] pb-2.5">
              <h2 className="font-display text-xl font-semibold">
                {L("Tech, Math & Physics Publications", "منشورات التقنية والرياضيات والفيزياء", lang)} ({filteredTekArticles.length})
              </h2>
            </div>
            {filteredTekArticles.length === 0 ? (
              <p className="text-sm text-[var(--hub-text-muted)]">
                {L("No TEK publications match this filter yet.", "لا توجد منشورات مطابقة لهذا التخصص بعد.", lang)}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTekArticles.map((art) => (
                  <ArticleCard key={art.id} article={art} lang={lang} />
                ))}
              </div>
            )}
          </section>

          {/* TEK Systems / Projects */}
          {(tekFilter === "all" || tekFilter === "tech" || tekFilter === "github") && filteredTekProjects.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-3 border-b border-[var(--hub-border)] pb-2.5">
                <h2 className="font-display text-xl font-semibold">
                  {L("Engineering Projects", "المشاريع الهندسية", lang)} ({filteredTekProjects.length})
                </h2>
                <a href={buildSectionRouteHref("projects")} className="text-xs font-semibold text-[var(--hub-secondary)] hover:underline">
                  {t("common.viewAll", lang)}
                </a>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTekProjects.slice(0, 6).map((pr) => (
                  <ProjectCard
                    key={pr.id}
                    project={pr}
                    linkedRepo={pr.githubRepoSlug ? repoMap.get(pr.githubRepoSlug.toLowerCase()) : undefined}
                    lang={lang}
                  />
                ))}
              </div>
            </section>
          )}

          {/* TEK Knowledge Notes */}
          {filteredTekKnowledge.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold border-b border-[var(--hub-border)] pb-2.5">
                {L("Technical Field Notes", "ملاحظات المعرفة الهندسية", lang)} ({filteredTekKnowledge.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTekKnowledge.map((entry) => (
                  <article key={entry.id} className="rounded-2xl border border-[var(--hub-border)] hub-surface p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--hub-text-muted)]">
                      <span className="text-[var(--hub-secondary)] font-semibold">{entry.category}</span>
                      <span>{formatDate(entry.updatedAt, lang)}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold">{loc(entry.title, lang)}</h3>
                    <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">{loc(entry.summary, lang)}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ============================ LETRA SECTION ============================ */}
      {section === "letra" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--hub-border)] hub-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-[var(--hub-text-muted)] inline-flex items-center gap-1.5 me-1">
                <BookOpen className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
                <span>{L("Form", "الشكل الأدبي", lang)}:</span>
              </span>
              {(
                [
                  ["all", L("All Forms", "الكل", lang)],
                  ["poem", L("Poems", "قصائد", lang)],
                  ["novel", L("Novels", "روايات", lang)],
                  ["story", L("Stories", "قصص", lang)],
                ] as ["all" | "poem" | "novel" | "story", string][]
              ).map(([gKey, gLabel]) => (
                <button
                  key={gKey}
                  type="button"
                  data-testid={`letra-genre-${gKey}`}
                  onClick={() => setLetraGenreFilter(gKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    letraGenreFilter === gKey
                      ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)] text-white"
                      : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                  }`}
                >
                  {gLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-[var(--hub-text-muted)] inline-flex items-center gap-1.5 me-1">
                <Globe className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
                <span>{L("Language", "اللغة", lang)}:</span>
              </span>
              {(
                [
                  ["all", L("AR + EN", "العربية والإنجليزية", lang)],
                  ["ar", L("Arabic / العربية", "العربية", lang)],
                  ["en", L("English", "English", lang)],
                ] as ["all" | "ar" | "en", string][]
              ).map(([lKey, lLabel]) => (
                <button
                  key={lKey}
                  type="button"
                  data-testid={`letra-lang-${lKey}`}
                  onClick={() => setLetraLangFilter(lKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    letraLangFilter === lKey
                      ? "border-[var(--hub-primary)] bg-[var(--hub-primary)] text-[var(--hub-bg)]"
                      : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                  }`}
                >
                  {lLabel}
                </button>
              ))}
            </div>
          </div>

          {filteredLetraArticles.length === 0 ? (
            <div className="rounded-2xl border border-[var(--hub-border)] hub-surface p-10 text-center space-y-2">
              <p className="text-sm text-[var(--hub-text-muted)]">
                {L("No literary pieces match these filters yet.", "لا توجد نصوص أدبية مطابقة لهذا الاختيار بعد.", lang)}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLetraArticles.map((art) => (
                <ArticleCard key={art.id} article={art} lang={lang} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================ CREA SECTION ============================ */}
      {section === "crea" && (
        <div className="space-y-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["all", L("All CREA", "جميع الأعمال", lang)],
                  ["photography", L("Photography", "تصوير فوتوغرافي", lang)],
                  ["photo", L("Photos", "صور", lang)],
                  ["design", L("Designs", "تصاميم", lang)],
                ] as ["all" | "photography" | "photo" | "design", string][]
              ).map(([cKey, cLabel]) => (
                <button
                  key={cKey}
                  type="button"
                  data-testid={`crea-filter-${cKey}`}
                  onClick={() => setCreaFilter(cKey)}
                  className={`px-3.5 py-1.5 rounded-[var(--hub-control-radius)] text-xs font-semibold border transition-colors cursor-pointer ${
                    creaFilter === cKey
                      ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)] text-[#FBF9F5]"
                      : "border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                  }`}
                >
                  {cLabel}
                </button>
              ))}
            </div>

            <a
              href="#/admin/media"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] text-xs font-semibold hover:border-[var(--hub-secondary)] transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
              <span>{L("Open Photography Studio", "فتح استوديو التصوير والرفع", lang)}</span>
            </a>
          </div>

          {/* Interactive CREA Showcase Slider + Comparison Split */}
          {currentSlide && (
            <section
              data-testid="crea-showcase-slider"
              aria-label={L("Creative Photography Showcase", "معرض التصوير التفاعلي", lang)}
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Visual Frame with Compositor Fade & Comparison Split */}
                <div className="lg:col-span-8 relative bg-[#111111] aspect-[16/10] overflow-hidden select-none">
                  {/* Graded / Enhanced Layer (Base) */}
                  <div
                    key={`graded-${currentSlide.id}`}
                    className="absolute inset-0 transition-opacity duration-300 ease-out"
                  >
                    <CreaSlideImage
                      asset={currentSlide}
                      alt={loc(currentSlide.title, lang)}
                      filterCss={buildCssFilter(currentSlide.photoAdjustments)}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Original Unedited Layer Clipped via Percentage */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                  >
                    <CreaSlideImage
                      asset={currentSlide}
                      alt={`${loc(currentSlide.title, lang)} (Original)`}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Split Handle Line */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-0.5 bg-[#F5F3EE]/90 pointer-events-none"
                    style={{ left: `${compareSplit}%` }}
                  />

                  <div className="absolute top-3 start-3 px-2.5 py-1 rounded-[var(--hub-control-radius)] bg-[#171717]/85 text-[#F5F3EE] text-[11px] font-mono">
                    {L("Original", "الأصل", lang)}
                  </div>
                  <div className="absolute top-3 end-3 px-2.5 py-1 rounded-[var(--hub-control-radius)] bg-[#171717]/85 text-[#F5F3EE] text-[11px] font-mono">
                    {L("Graded", "معالجة اللون", lang)}
                  </div>

                  {/* Slide Prev / Next Buttons */}
                  {creaImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        data-testid="crea-slider-prev"
                        aria-label={L("Previous frame", "الإطار السابق", lang)}
                        onClick={() =>
                          setActiveSlideIndex((prev) => (prev - 1 + creaImages.length) % creaImages.length)
                        }
                        className="absolute start-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#171717]/80 text-[#F5F3EE] border border-white/15 inline-flex items-center justify-center hover:bg-[#171717] transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                      </button>
                      <button
                        type="button"
                        data-testid="crea-slider-next"
                        aria-label={L("Next frame", "الإطار التالي", lang)}
                        onClick={() => setActiveSlideIndex((prev) => (prev + 1) % creaImages.length)}
                        className="absolute end-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#171717]/80 text-[#F5F3EE] border border-white/15 inline-flex items-center justify-center hover:bg-[#171717] transition-colors cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </button>
                    </>
                  )}
                </div>

                {/* Metadata & Comparison Slider Controls */}
                <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--hub-text-muted)]">
                      <span className="text-[var(--hub-secondary)] font-semibold uppercase">
                        {classifyMediaSubGenre(currentSlide)}
                      </span>
                      <span dir="ltr" data-testid="crea-active-publication-id" className="tabular-nums">
                        {resolveMediaPublicationId(currentSlide)}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-bold leading-snug">
                      {loc(currentSlide.title, lang)}
                    </h2>

                    {currentSlide.caption && (
                      <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
                        {loc(currentSlide.caption, lang)}
                      </p>
                    )}

                    {currentSlide.exifSummary && (
                      <div className="text-xs font-mono text-[var(--hub-text-muted)] pt-1">
                        {currentSlide.exifSummary}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 pt-4 border-t border-[var(--hub-border)]">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono text-[var(--hub-text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
                          <span>{L("Comparison Split", "مقارنة الأصل / المعالجة", lang)}</span>
                        </span>
                        <span className="tabular-nums">{compareSplit}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={compareSplit}
                        onChange={(e) => setCompareSplit(Number(e.target.value))}
                        aria-label={L("Before and after comparison slider", "شريط مقارنة الصورة", lang)}
                        data-testid="crea-comparison-slider"
                        className="w-full accent-[var(--hub-secondary)] cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {creaImages.map((img, i) => (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setActiveSlideIndex(i)}
                            aria-label={L(`View slide ${i + 1}`, `عرض الشريحة ${i + 1}`, lang)}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              i === safeSlideIdx ? "w-6 bg-[var(--hub-secondary)]" : "w-2 bg-[var(--hub-border)]"
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          lastTriggerRef.current = document.activeElement as HTMLElement | null;
                          setLightboxItem({ asset: currentSlide, title: loc(currentSlide.title, lang) });
                        }}
                        className="px-3 py-1.5 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>{L("Inspect Frame", "عرض مكبر", lang)}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* CREA Thumbnail Gallery Grid */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold border-b border-[var(--hub-border)] pb-2.5">
              {L("Photography & Visual Frames", "معرض الصور والتصاميم", lang)} ({creaImages.length})
            </h2>
            {creaImages.length === 0 ? (
              <p className="text-sm text-[var(--hub-text-muted)]">
                {L("No CREA frames registered for this filter yet.", "لا توجد صور أو تصاميم في هذا الفرع بعد.", lang)}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {creaImages.map((imgAsset, idx) => (
                  <article
                    key={imgAsset.id}
                    className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hover:border-[var(--hub-text-muted)] bg-[var(--hub-surface-elevated)] overflow-hidden flex flex-col justify-between transition-colors duration-150"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSlideIndex(idx);
                        lastTriggerRef.current = document.activeElement as HTMLElement | null;
                        setLightboxItem({ asset: imgAsset, title: loc(imgAsset.title, lang) });
                      }}
                      aria-label={loc(imgAsset.title, lang)}
                      className="aspect-[4/3] w-full overflow-hidden bg-[var(--hub-surface)] border-b border-[var(--hub-border)] cursor-zoom-in block"
                    >
                      <CreaSlideImage
                        asset={imgAsset}
                        alt={loc(imgAsset.title, lang)}
                        filterCss={buildCssFilter(imgAsset.photoAdjustments)}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--hub-text-muted)]">
                        <span className="text-[var(--hub-secondary)] font-semibold uppercase">
                          {classifyMediaSubGenre(imgAsset)}
                        </span>
                        <span dir="ltr" className="tabular-nums">{resolveMediaPublicationId(imgAsset)}</span>
                      </div>
                      <h3 className="font-display text-base font-bold">{loc(imgAsset.title, lang)}</h3>
                      {imgAsset.caption && (
                        <p className="text-xs text-[var(--hub-text-muted)] line-clamp-2">
                          {loc(imgAsset.caption, lang)}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* CREA Articles / Monographs */}
          {sectionArticles.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold border-b border-[var(--hub-border)] pb-2.5">
                {L("Creative Notes & Design Studies", "مقالات ودراسات التصوير والتصميم", lang)} ({sectionArticles.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sectionArticles.map((art) => (
                  <ArticleCard key={art.id} article={art} lang={lang} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ============================ GENR SECTION ============================ */}
      {section === "genr" && (
        <div className="space-y-10">
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-3 border-b border-[var(--hub-border)] pb-2.5">
              <h2 className="font-display text-xl font-semibold inline-flex items-center gap-2">
                <Layers className="w-5 h-5 text-[var(--hub-secondary)]" />
                <span>{L("General Publications & Essays", "المنشورات العامة والمتنوعة", lang)} ({sectionArticles.length})</span>
              </h2>
              <a href={buildSectionRouteHref("journal")} className="text-xs font-semibold text-[var(--hub-secondary)] hover:underline">
                {L("Open Full Journal", "فتح المدونة الكاملة", lang)}
              </a>
            </div>
            {sectionArticles.length === 0 ? (
              <p className="text-sm text-[var(--hub-text-muted)]">
                {L("No general archive articles yet.", "لا توجد منشورات عامة حالياً.", lang)}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sectionArticles.map((art) => (
                  <ArticleCard key={art.id} article={art} lang={lang} />
                ))}
              </div>
            )}
          </section>

          {genrKnowledge.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold border-b border-[var(--hub-border)] pb-2.5">
                {L("General Knowledge Notes", "ملاحظات معرفية عامة", lang)} ({genrKnowledge.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {genrKnowledge.map((k) => (
                  <article key={k.id} className="rounded-2xl border border-[var(--hub-border)] hub-surface p-5 space-y-2">
                    <div className="text-xs font-mono text-[var(--hub-secondary)]">{k.category}</div>
                    <h3 className="font-display text-base font-semibold">{loc(k.title, lang)}</h3>
                    <p className="text-sm text-[var(--hub-text-muted)]">{loc(k.summary, lang)}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Fullscreen Lightbox for CREA Frames */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          data-testid="crea-lightbox"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxItem(null);
          }}
          className="fixed inset-0 z-50 bg-[#0D0D0C]/95 flex flex-col items-center justify-center p-4 sm:p-8"
        >
          <div className="w-full max-w-6xl flex items-center justify-between gap-4 pb-3 text-[#F5F3EE]">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{lightboxItem.title}</div>
              <div className="text-[11px] font-mono text-[#A1A5A1]">
                {resolveMediaPublicationId(lightboxItem.asset)}
                {lightboxItem.asset.exifSummary ? ` · ${lightboxItem.asset.exifSummary}` : ""}
              </div>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => setLightboxItem(null)}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-[var(--hub-control-radius)] border border-white/25 bg-white/10 text-white text-xs font-semibold hover:bg-white/20 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
              <span>{L("Close", "إغلاق", lang)}</span>
            </button>
          </div>
          <div className="flex-1 w-full max-w-6xl min-h-0 flex items-center justify-center">
            <CreaSlideImage
              asset={lightboxItem.asset}
              alt={lightboxItem.title}
              filterCss={buildCssFilter(lightboxItem.asset.photoAdjustments)}
              className="max-w-full max-h-[82vh] w-auto h-auto object-contain rounded-[var(--hub-card-radius)] border border-white/15"
            />
          </div>
        </div>
      )}
    </div>
  );
};
