import React from "react";
import type { Lang } from "../types/hub";
import type { HubRoute } from "../utils/breadcrumbs";
import { L } from "../utils/i18n";
import { resolveSkeletonVariant } from "../utils/skeletons";
import { LoadingSpinner } from "./LoadingSpinner";

export const PageSkeleton: React.FC<{ route: HubRoute; lang: Lang }> = ({ route, lang }) => {
  const variant = resolveSkeletonVariant(route);

  return (
    <div
      data-testid="page-skeleton"
      data-skeleton-variant={variant}
      className="w-full max-w-5xl mx-auto py-8 px-4 space-y-6"
    >
      <div className="space-y-3">
        <div className="h-3.5 w-32 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)] border border-[var(--hub-border)]" />
        <div className="h-8 w-3/4 max-w-md rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)] border border-[var(--hub-border)]" />
        <div className="h-4 w-full max-w-xl rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-16 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
              <div className="h-3.5 w-12 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
            </div>
            <div className="space-y-2">
              <div className="h-5 w-4/5 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
              <div className="h-4 w-full rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
              <div className="h-4 w-2/3 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
            </div>
            <div className="pt-2 flex items-center justify-between border-t border-[var(--hub-border)]">
              <div className="h-3 w-20 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
              <div className="h-3 w-16 rounded-[var(--hub-control-radius)] bg-[var(--hub-surface)]" />
            </div>
          </div>
        ))}
      </div>

      <div className="pt-8 flex justify-center">
        <LoadingSpinner
          lang={lang}
          size="md"
          label={L("Loading section...", "جارٍ تحميل القسم...", lang)}
        />
      </div>
    </div>
  );
};

export const InitialAppShellSkeleton: React.FC<{ route: HubRoute; lang: Lang }> = ({
  route,
  lang,
}) => (
  <div className="min-h-screen flex flex-col hub-canvas text-[var(--hub-text)]">
    <header className="sticky top-0 z-40 border-b border-[var(--hub-border)] bg-[var(--hub-bg)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <span className="font-display text-lg font-bold tracking-tight text-[var(--hub-text)]">
          ABDO
        </span>
        <LoadingSpinner
          lang={lang}
          size="sm"
          inline
          label={L("Syncing...", "جارٍ المزامنة...", lang)}
        />
      </div>
    </header>

    <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <PageSkeleton route={route} lang={lang} />
    </main>
  </div>
);
