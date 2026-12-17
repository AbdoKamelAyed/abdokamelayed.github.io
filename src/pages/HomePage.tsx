import React, { useMemo } from "react";
import { ArrowRight, ArrowUpRight, Compass, Eye } from "lucide-react";
import type { HubDatasets, Lang } from "../types/hub";
import { safeUrl } from "../utils/analytics";
import {
  classifyArticleSection,
  classifyMediaSection,
  HUB_CURATED_SECTION_ORDER,
  HUB_CURATED_SECTIONS,
} from "../utils/hubSections";
import { formatDate, L, loc, t } from "../utils/i18n";
import { getPublicVisitInsights, type VisitInsightsStore } from "../utils/visitInsights";
import { buildWorkingNowItems } from "../utils/workingNow";
import { getHomePageLayoutSettings } from "../utils/pageBuilder";
import { buildSectionRouteHref } from "../utils/shortUrlEngine";
import { RenderCustomPageBlock } from "./PublicCustomPageView";
import { AuthorAvatar } from "../components/AuthorProfileCard";
import { ArticleCard, ProjectCard } from "../components/Cards";

export const HomePage: React.FC<{
  data: HubDatasets;
  lang: Lang;
  visitStore: VisitInsightsStore;
}> = ({ data, lang, visitStore }) => {
  const homeSettings = useMemo(() => getHomePageLayoutSettings(), []);
  const p = data.profileSettings;
  const gh = data.github;
  const repoMap = new Map(gh.repositories.map((r) => [r.name.toLowerCase(), r]));
  const featured = data.projects.filter((pr) => pr.featured).slice(0, 3);
  const recentActivity = gh.activity.slice(0, 6);
  const latestArticles = [...data.articles]
    .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""))
    .slice(0, 3);

  const workingNowItems = useMemo(() => buildWorkingNowItems(data, lang, 3), [data, lang]);
  const publicInsights = useMemo(
    () => getPublicVisitInsights(visitStore, data.articles, lang),
    [visitStore, data.articles, lang]
  );

  const heroHeadline =
    (homeSettings.customHeroHeadline && loc(homeSettings.customHeroHeadline, lang)) ||
    `${loc(p.fullName, lang)} — ${loc(p.headline, lang)}`;
  const heroSubtitle =
    (homeSettings.customHeroSubtitle && loc(homeSettings.customHeroSubtitle, lang)) ||
    loc(p.shortBio, lang);
  const heroLocation =
    homeSettings.customLocationBadge ||
    gh.profile.location ||
    loc(p.location, lang) ||
    L("Egypt", "مصر", lang);

  const heroMetaParts = useMemo(() => {
    const raw = [heroLocation, gh.profile.company || "Suefco"]
      .flatMap((s) => String(s || "").split(/[·•|]+/))
      .map((s) => s.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    return raw.filter((token) => {
      const key = token.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [heroLocation, gh.profile.company]);

  const valOrNA = (v: number | null | undefined) =>
    v === null || v === undefined ? t("common.na", lang) : String(v);

  return (
    <div className="space-y-16">
      {/* Asymmetric Editorial Broadsheet Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end border-b border-[var(--hub-border)] pb-10 pt-2">
        <div className="lg:col-span-8 min-w-0 flex flex-col justify-between gap-6">
          <div className="space-y-4 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <AuthorAvatar src={p.avatarUrl} name={loc(p.fullName, lang)} sizeClass="w-12 h-12" />
              <p className="text-xs font-mono tracking-wide text-[var(--hub-text-muted)] flex flex-wrap items-center gap-2 min-w-0 break-words">
                <span dir="ltr" className="text-[var(--hub-secondary)] font-semibold">
                  @{p.githubUsername || "AbdoKamelAyed"}
                </span>
                {heroMetaParts.map((part) => (
                  <React.Fragment key={part}>
                    <span aria-hidden="true">·</span>
                    <span>{part}</span>
                  </React.Fragment>
                ))}
              </p>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] break-words [overflow-wrap:anywhere] text-[var(--hub-text)]">
              {heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-[var(--hub-text-muted)] max-w-2xl leading-relaxed break-words">
              {heroSubtitle}
            </p>
          </div>

          {homeSettings.showExploreCtas !== false && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={
                  (homeSettings.primaryCtaHref &&
                    (safeUrl(homeSettings.primaryCtaHref) ||
                      (homeSettings.primaryCtaHref.startsWith("#") ? homeSettings.primaryCtaHref : ""))) ||
                  buildSectionRouteHref("projects")
                }
                className="px-5 py-2.5 rounded-[var(--hub-control-radius)] text-sm font-semibold bg-[var(--hub-primary)] text-[var(--hub-bg)] hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                {(homeSettings.primaryCtaText && loc(homeSettings.primaryCtaText, lang)) ||
                  L("Explore Projects", "استعراض المشاريع", lang)}
              </a>
              <a
                href={buildSectionRouteHref("journal")}
                className="px-5 py-2.5 rounded-[var(--hub-control-radius)] text-sm font-semibold border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)] transition-colors whitespace-nowrap"
              >
                {t("journal.title", lang)}
              </a>
              <a
                href={buildSectionRouteHref("now")}
                className="px-5 py-2.5 rounded-[var(--hub-control-radius)] text-sm font-semibold border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)] transition-colors whitespace-nowrap"
              >
                {t("nav.now", lang)}
              </a>
            </div>
          )}
        </div>

        {/* Colophon Index Aside */}
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-s border-[var(--hub-border)] pt-6 lg:pt-0 lg:ps-8 space-y-3">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--hub-secondary)] font-semibold">
            {L("Editorial Index", "فهرس الإصدار", lang)}
          </div>
          <p className="font-literary text-sm leading-relaxed text-[var(--hub-text-muted)]">
            {L(
              "A multidisciplinary personal journal uniting software systems, mathematics, physics, Arabic & English literature, and visual frames.",
              "مجلّة رقمية شخصية تجمع بين هندسة البرمجيات، الرياضيات والفيزياء، الأدب العربي والإنجليزي، والتوثيق البصري.",
              lang
            )}
          </p>
          <div className="pt-2 border-t border-[var(--hub-border)] grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums text-[var(--hub-text-muted)]">
            <span>{data.articles.length} {L("Entries", "مقالاً", lang)}</span>
            <span>{data.projects.length} {L("Projects", "مشروعاً", lang)}</span>
            <span>{data.issues.length} {L("Editions", "أعداد", lang)}</span>
            <span>{gh.repositories.length} {L("Repos", "مستودعاً", lang)}</span>
          </div>
        </aside>
      </section>

      {/* Domain Portals: TEK, LETRA, CREA, GENR */}
      <section aria-labelledby="home-domain-portals-heading" data-testid="home-domain-portals" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hub-border)] pb-3">
          <h2 id="home-domain-portals-heading" className="font-display text-xl sm:text-2xl font-bold">
            {L("Domain Portals", "بوابات الأقسام المتخصصة", lang)}
          </h2>
          <span className="text-xs font-mono tracking-wider text-[var(--hub-text-muted)]">TEK · LETRA · CREA · GENR</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HUB_CURATED_SECTION_ORDER.map((secKey) => {
            const secMeta = HUB_CURATED_SECTIONS[secKey];
            const itemCount =
              data.articles.filter((a) => classifyArticleSection(a) === secKey).length +
              (secKey === "crea"
                ? data.mediaAssets.filter((m) => m.mediaType === "image" && classifyMediaSection(m) === "crea").length
                : 0);
            return (
              <a
                key={secKey}
                href={buildSectionRouteHref(secKey)}
                data-testid={`home-portal-${secKey}`}
                className="group rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5 flex flex-col justify-between gap-3 transition-colors duration-150 hover:border-[var(--hub-secondary)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="font-bold text-[var(--hub-secondary)] tracking-wider">{secMeta.code}</span>
                    <span className="text-[var(--hub-text-muted)] tabular-nums">
                      {itemCount} {L("items", "عنصر", lang)}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold group-hover:text-[var(--hub-secondary)] transition-colors">
                    {secMeta.tagline[lang]}
                  </h3>
                  <p className="text-xs text-[var(--hub-text-muted)] line-clamp-2 leading-relaxed">
                    {secMeta.description[lang]}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-[var(--hub-border)] flex items-center justify-between text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)]">
                  <span>{L(`Explore ${secMeta.code}`, `استعراض ${secMeta.code}`, lang)}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Dynamic Section Ordering */}
      {homeSettings.sectionOrder.map((secKey) => {
        if (secKey === "articles" && homeSettings.showLatestArticles !== false) {
          return (
            <section
              key="sec-articles"
              aria-labelledby="home-journal-heading"
              data-testid="home-latest-articles-section"
              className="space-y-5"
            >
              <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hub-border)] pb-3">
                <h2 id="home-journal-heading" className="font-display text-xl sm:text-2xl font-bold">
                  {t("home.latestJournal", lang)}
                </h2>
                <a href={buildSectionRouteHref("journal")} className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline">
                  {t("common.viewAll", lang)}
                </a>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {latestArticles.length > 0 ? (
                  latestArticles.map((art) => <ArticleCard key={art.id} article={art} lang={lang} />)
                ) : (
                  <p className="text-sm text-[var(--hub-text-muted)]">{t("common.empty", lang)}</p>
                )}
              </div>
            </section>
          );
        }

        if (secKey === "working_now" && homeSettings.showWorkingNow !== false) {
          return (
            <section
              key="sec-working-now"
              aria-labelledby="home-working-now-heading"
              data-testid="home-working-now-section"
              className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hub-border)] pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--hub-secondary)]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>{buildSectionRouteHref("now")}</span>
                  </div>
                  <h2 id="home-working-now-heading" className="font-display text-xl sm:text-2xl font-bold">
                    {t("home.workingNow", lang)}
                  </h2>
                  <p className="text-sm text-[var(--hub-text-muted)]">
                    {t("home.workingNowSubtitle", lang)}
                  </p>
                </div>
                <a
                  href={buildSectionRouteHref("now")}
                  data-testid="home-working-now-page-link"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--hub-control-radius)] bg-[var(--hub-primary)] text-[var(--hub-bg)] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>{L("Open Full Now Page", "عرض صفحة ما أعمل عليه الآن", lang)}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </a>
              </div>

              {workingNowItems.length === 0 ? (
                <p className="text-sm text-[var(--hub-text-muted)]">{t("common.empty", lang)}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {workingNowItems.map((item) => (
                    <article
                      key={item.id}
                      className="min-w-0 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
                          <span className="font-semibold text-[var(--hub-secondary)]">{item.status}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.focusArea}</span>
                        </div>
                        <h3 className="font-display text-base font-bold leading-snug break-words">
                          <a href={item.href} className="hover:text-[var(--hub-secondary)] transition-colors">
                            {item.title}
                          </a>
                        </h3>
                        <p className="text-sm text-[var(--hub-text-muted)] line-clamp-3 break-words">
                          {item.summary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[var(--hub-border)] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-[var(--hub-text-muted)] truncate">
                          {item.tags.slice(0, 3).join(" · ")}
                        </span>
                        <a
                          href={item.href}
                          className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline shrink-0"
                        >
                          <span>{t("common.readMore", lang)}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (secKey === "projects" && homeSettings.showFeaturedProjects !== false) {
          return (
            <section key="sec-projects" aria-labelledby="home-projects-heading" className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hub-border)] pb-3">
                <h2 id="home-projects-heading" className="font-display text-xl sm:text-2xl font-bold">
                  {t("home.featuredProjects", lang)}
                </h2>
                <a href={buildSectionRouteHref("projects")} className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline">
                  {t("common.viewAll", lang)}
                </a>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featured.length > 0 ? (
                  featured.map((pr) => (
                    <ProjectCard
                      key={pr.id}
                      project={pr}
                      linkedRepo={pr.githubRepoSlug ? repoMap.get(pr.githubRepoSlug.toLowerCase()) : undefined}
                      lang={lang}
                    />
                  ))
                ) : (
                  <p className="text-sm text-[var(--hub-text-muted)]">{t("common.empty", lang)}</p>
                )}
              </div>
            </section>
          );
        }

        if (secKey === "github" && homeSettings.showGitHubActivity !== false) {
          return (
            <React.Fragment key="sec-github">
              {/* GitHub KPI Strip */}
              <section aria-labelledby="home-stats-heading" className="space-y-4">
                <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hub-border)] pb-3">
                  <h2 id="home-stats-heading" className="font-display text-xl sm:text-2xl font-bold">
                    {t("home.githubStats", lang)}
                  </h2>
                  <a href={buildSectionRouteHref("github")} className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline">
                    {t("common.viewAll", lang)}
                  </a>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5">
                    <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Public Repositories", "المستودعات العامة", lang)}</div>
                    <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[var(--hub-text)]">
                      {valOrNA(gh.statistics.totalPublicRepositories)}
                    </div>
                  </div>
                  <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5">
                    <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Stars Received", "إجمالي النجوم", lang)}</div>
                    <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[var(--hub-text)]">
                      {valOrNA(gh.statistics.totalStarsReceived)}
                    </div>
                  </div>
                  <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5">
                    <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Total Forks", "إجمالي التفرعات", lang)}</div>
                    <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[var(--hub-text)]">
                      {valOrNA(gh.statistics.totalForks)}
                    </div>
                  </div>
                  <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5">
                    <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Active / Archived", "النشطة / المؤرشفة", lang)}</div>
                    <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[var(--hub-text)]">
                      {valOrNA(gh.statistics.activeRepositoryCount)} / {valOrNA(gh.statistics.archivedRepositoryCount)}
                    </div>
                  </div>
                </div>
              </section>

              {/* Recent GitHub Activity & Interests */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div
                  data-testid="home-recent-github-card"
                  className="lg:col-span-7 min-w-0 overflow-hidden rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hub-border)] pb-3">
                    <h2 className="font-display text-xl font-bold min-w-0">{t("home.recentGithub", lang)}</h2>
                    <a href={buildSectionRouteHref("github")} className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline shrink-0">
                      {t("common.viewAll", lang)}
                    </a>
                  </div>
                  {recentActivity.length === 0 ? (
                    <p className="text-sm text-[var(--hub-text-muted)]">{t("common.empty", lang)}</p>
                  ) : (
                    <ul className="divide-y divide-[var(--hub-border)] min-w-0">
                      {recentActivity.map((ev) => {
                        const url = safeUrl(ev.url);
                        return (
                          <li key={ev.id} className="py-3 min-w-0">
                            <div className="w-full min-w-0">
                              {url ? (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-medium hover:text-[var(--hub-secondary)] transition-colors flex w-full max-w-full min-w-0 items-start justify-between gap-2"
                                >
                                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                                    {ev.summary}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 mt-1" />
                                </a>
                              ) : (
                                <span className="text-sm font-medium block break-words [overflow-wrap:anywhere]">
                                  {ev.summary}
                                </span>
                              )}
                              <div className="text-xs font-mono text-[var(--hub-text-muted)] mt-0.5 break-words">
                                {ev.type} · {formatDate(ev.createdAt, lang)}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {homeSettings.showBioCard !== false && (
                  <div className="lg:col-span-5 min-w-0 overflow-hidden rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5 sm:p-6 space-y-5">
                    <h2 className="font-display text-xl font-bold border-b border-[var(--hub-border)] pb-3">{t("home.interests", lang)}</h2>
                    <div className="min-w-0">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)] mb-2">
                        {L("Technical Focus", "الاهتمامات التقنية", lang)}
                      </h3>
                      <p className="text-sm text-[var(--hub-text)] leading-relaxed break-words">
                        {p.technicalInterests.length > 0 ? p.technicalInterests.join(" · ") : t("common.empty", lang)}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[var(--hub-border)]">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)] mb-2">
                        {L("Selected Achievements", "أبرز الإنجازات", lang)}
                      </h3>
                      {p.selectedAchievements.length > 0 ? (
                        <ul className="space-y-2 text-sm text-[var(--hub-text-muted)] list-disc ps-5">
                          {p.selectedAchievements.map((ach, i) => (
                            <li key={i}>{loc(ach, lang)}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-[var(--hub-text-muted)]">{t("common.empty", lang)}</p>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </React.Fragment>
          );
        }

        return null;
      })}

      {/* Additional Page Builder Blocks for Home Page */}
      {homeSettings.additionalBlocks && homeSettings.additionalBlocks.length > 0 && (
        <div className="space-y-12 pt-4">
          {homeSettings.additionalBlocks
            .filter((b) => b.visible !== false)
            .map((b) => (
              <RenderCustomPageBlock key={b.id} block={b} lang={lang} />
            ))}
        </div>
      )}

      {/* Visitor Insights Strip */}
      <section
        aria-labelledby="home-public-insights-heading"
        data-testid="home-public-visit-insights"
        className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--hub-border)] pb-3">
          <h2
            id="home-public-insights-heading"
            className="font-display text-lg font-bold inline-flex items-center gap-2"
          >
            <Eye className="w-4 h-4 text-[var(--hub-secondary)]" />
            <span>{L("Hub Visitor Insights", "إحصائيات الزوار العامة", lang)}</span>
          </h2>
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
            {L("Reader overview", "ملخص تفاعل الزوار", lang)}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Total Hub Visits", "إجمالي الزيارات", lang)}</div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">{publicInsights.totalVisits}</div>
          </div>
          <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Reader Sessions", "الجلسات النشطة", lang)}</div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">{publicInsights.uniqueVisitors}</div>
          </div>
          <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Today's Visits", "زيارات اليوم", lang)}</div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">{publicInsights.todayVisits}</div>
          </div>
          <div className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-4 min-w-0">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">{L("Trending Read", "الأكثر قراءة", lang)}</div>
            {publicInsights.topArticle ? (
              <a
                href={publicInsights.topArticle.href}
                className="mt-1.5 block text-sm font-semibold text-[var(--hub-secondary)] hover:underline truncate"
              >
                {publicInsights.topArticle.title} ({publicInsights.topArticle.views})
              </a>
            ) : (
              <div className="mt-1.5 text-sm font-semibold truncate">
                {publicInsights.topSection ? publicInsights.topSection.label : t("nav.home", lang)}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
