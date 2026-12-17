import React from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import type { ArticleRecord, GitHubRepo, Lang, ProjectRecord } from "../types/hub";
import { calculateReadingTimeMinutes, safeUrl } from "../utils/analytics";
import { classifyArticleSection, resolveArticlePublicationId } from "../utils/hubSections";
import { formatDate, L, loc, t } from "../utils/i18n";
import { getCanonicalShortHrefForArticle, getCanonicalShortHrefForProject } from "../utils/shortUrlEngine";

export const ProjectCard: React.FC<{
  project: ProjectRecord;
  linkedRepo?: GitHubRepo;
  lang: Lang;
}> = ({ project, linkedRepo, lang }) => {
  const href = getCanonicalShortHrefForProject(project);
  const cover = safeUrl(project.screenshots?.[0]);

  return (
    <article className="min-w-0 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hover:border-[var(--hub-text-muted)] bg-[var(--hub-surface-elevated)] overflow-hidden flex flex-col justify-between transition-colors duration-150">
      {cover ? (
        <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--hub-surface)] border-b border-[var(--hub-border)]">
          <img
            src={cover}
            alt={loc(project.name, lang)}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
      ) : null}

      <div className="p-5 sm:p-6 min-w-0 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--hub-text-muted)]">
            <span className="font-semibold text-[var(--hub-secondary)]">{project.status}</span>
            <span aria-hidden="true">·</span>
            <span className="break-words">{project.category}</span>
            {project.featured && (
              <>
                <span aria-hidden="true">·</span>
                <span>{L("Featured", "مميز", lang)}</span>
              </>
            )}
          </div>

          <h3 className="font-display text-lg sm:text-xl font-bold leading-snug break-words [overflow-wrap:anywhere] text-[var(--hub-text)]">
            <a href={href} className="hover:text-[var(--hub-secondary)] transition-colors">
              {loc(project.name, lang)}
            </a>
          </h3>

          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed line-clamp-3 break-words">
            {loc(project.shortDescription, lang)}
          </p>
        </div>

        <div className="space-y-3 pt-3.5 border-t border-[var(--hub-border)] min-w-0">
          {project.techStack.length > 0 && (
            <div className="text-[11px] text-[var(--hub-text-muted)] font-mono break-words [overflow-wrap:anywhere]">
              {project.techStack.slice(0, 5).join(" · ")}
            </div>
          )}

          {linkedRepo && (
            <div className="text-xs text-[var(--hub-text-muted)] font-mono tabular-nums">
              GitHub: {linkedRepo.stars} {L("stars", "نجمة", lang)} · {linkedRepo.forks} {L("forks", "تفرع", lang)} · {linkedRepo.primaryLanguage || t("common.na", lang)}
            </div>
          )}

          <div>
            <a
              href={href}
              className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline underline-offset-4"
            >
              <span>{t("common.readMore", lang)}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};

export const ArticleCard: React.FC<{
  article: ArticleRecord;
  lang: Lang;
}> = ({ article, lang }) => {
  const href = getCanonicalShortHrefForArticle(article);
  const cover = safeUrl(article.coverImage);
  const readingMinutes = calculateReadingTimeMinutes(loc(article.content, lang));
  const sectionCode = classifyArticleSection(article).toUpperCase();
  const isLiterary = sectionCode === "LETRA";
  const publicationId = resolveArticlePublicationId(article);

  return (
    <article className="min-w-0 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hover:border-[var(--hub-text-muted)] bg-[var(--hub-surface-elevated)] overflow-hidden flex flex-col justify-between transition-colors duration-150">
      {cover ? (
        <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--hub-surface)] border-b border-[var(--hub-border)]">
          <img
            src={cover}
            alt={loc(article.title, lang)}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
      ) : null}

      <div className="p-5 sm:p-6 min-w-0 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--hub-text-muted)]">
            <span className="font-semibold uppercase tracking-wider text-[var(--hub-secondary)]">{sectionCode}</span>
            <span aria-hidden="true">·</span>
            <span className="uppercase">{article.subGenre || article.type}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatDate(article.publishedAt, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[var(--hub-secondary)]" />
              <span>{readingMinutes} {L("min", "د", lang)}</span>
            </span>
          </div>

          <h3
            className={`${isLiterary ? "font-literary" : "font-display"} text-lg sm:text-xl font-bold leading-snug break-words [overflow-wrap:anywhere] text-[var(--hub-text)]`}
          >
            <a href={href} className="hover:text-[var(--hub-secondary)] transition-colors">
              {loc(article.title, lang)}
            </a>
          </h3>

          <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed line-clamp-3 break-words">
            {loc(article.subtitle, lang)}
          </p>
        </div>

        <div className="pt-3.5 border-t border-[var(--hub-border)] flex items-center justify-between gap-3 min-w-0">
          <span
            dir="ltr"
            data-testid="card-publication-id"
            className="text-[11px] font-mono tabular-nums text-[var(--hub-text-muted)] truncate min-w-0 flex-1"
            title={publicationId}
          >
            {publicationId}
          </span>
          <a
            href={href}
            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider font-semibold text-[var(--hub-secondary)] hover:underline underline-offset-4 shrink-0"
          >
            <span>{t("common.readMore", lang)}</span>
          </a>
        </div>
      </div>
    </article>
  );
};
