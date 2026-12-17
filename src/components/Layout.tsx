import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  ChevronDown,
  Clock,
  Cpu,
  Feather,
  FolderKanban,
  GitBranch,
  Globe,
  Home,
  Layers,
  Mail,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
} from "lucide-react";
import type { HubDatasets, Lang } from "../types/hub";
import type { HubRouteSection } from "../utils/breadcrumbs";
import { PUBLIC_ROUTE_DEFS } from "../utils/router";
import { buildSectionRouteHref } from "../utils/shortUrlEngine";
import { L, t } from "../utils/i18n";
import { BreadcrumbNav } from "./BreadcrumbNav";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { NetworkStatusToast } from "./NetworkStatusToast";

export type RouteSection = HubRouteSection;

interface LayoutProps {
  section: RouteSection;
  param?: string | null;
  subParam?: string | null;
  lang: Lang;
  theme: "light" | "dark";
  data: HubDatasets;
  onToggleLang: () => void;
  onSetTheme: (nextTheme: "light" | "dark") => void;
  children: React.ReactNode;
}

const NAV_ITEMS = PUBLIC_ROUTE_DEFS.filter((r) => r.showInHeader).map((r) => ({
  id: r.id,
  href: r.href,
  key: r.i18nKey,
}));

const SECONDARY_NAV_ITEMS = PUBLIC_ROUTE_DEFS.filter((r) => !r.showInHeader).map((r) => ({
  id: r.id,
  href: r.href,
  key: r.i18nKey,
}));

const SECTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home,
  tek: Cpu,
  letra: Feather,
  crea: Camera,
  genr: Layers,
  projects: FolderKanban,
  journal: BookOpen,
  github: GitBranch,
  knowledge: Cpu,
  about: User,
  contact: Mail,
  now: Clock,
  privacy: ShieldCheck,
};

export const Layout: React.FC<LayoutProps> = ({
  section,
  param = null,
  subParam = null,
  lang,
  theme,
  data,
  onToggleLang,
  onSetTheme,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const searchEnabled = data.website.enableGlobalSearch !== false;
  const breadcrumbsEnabled = data.website.showBreadcrumbs !== false;

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [section]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [moreOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (searchEnabled && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (searchEnabled && e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const isEditable = Boolean(
          target &&
            (target.tagName === "INPUT" ||
              target.tagName === "TEXTAREA" ||
              target.tagName === "SELECT" ||
              target.isContentEditable)
        );
        if (!isEditable) {
          e.preventDefault();
          setSearchOpen(true);
        }
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchEnabled]);

  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <div className="min-h-screen flex flex-col hub-canvas text-[var(--hub-text)] transition-colors duration-150">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--hub-control-radius)] focus:bg-[var(--hub-primary)] focus:text-[var(--hub-bg)]"
      >
        {L("Skip to content", "انتقل إلى المحتوى", lang)}
      </a>

      <header className="focus-reading-hide sticky top-0 z-40 border-b border-[var(--hub-border)] bg-[var(--hub-bg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-5">
          <a
            href={buildSectionRouteHref("home")}
            className="inline-flex items-baseline gap-2.5 whitespace-nowrap shrink-0 text-[var(--hub-text)] hover:opacity-80 transition-opacity"
          >
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight">
              {data.website.shortTitle || "ABDO"}
            </span>
            <span className="hidden xl:inline font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--hub-text-muted)]">
              {L("JOURNAL & ARCHIVE", "المجلّة والأرشيف", lang)}
            </span>
          </a>

          <nav
            aria-label={L("Primary Navigation", "التنقل الرئيسي", lang)}
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                    active
                      ? "border-[var(--hub-secondary)] text-[var(--hub-text)] font-semibold"
                      : "border-transparent text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                  }`}
                >
                  {t(item.key, lang)}
                </a>
              );
            })}

            <div ref={moreMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMoreOpen((p) => !p)}
                aria-expanded={moreOpen}
                className={`whitespace-nowrap shrink-0 py-1 inline-flex items-center gap-1 border-b-2 transition-colors duration-150 cursor-pointer ${
                  SECONDARY_NAV_ITEMS.some((s) => s.id === section)
                    ? "border-[var(--hub-secondary)] text-[var(--hub-text)] font-semibold"
                    : "border-transparent text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                }`}
              >
                <span>{L("Index", "الفهرس", lang)}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {moreOpen && (
                <div className="absolute start-0 top-full mt-2 w-52 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] p-1.5 z-50 space-y-0.5">
                  {SECONDARY_NAV_ITEMS.map((sec) => {
                    const IconComp = SECTION_ICONS[sec.id] || Layers;
                    const active = section === sec.id;
                    return (
                      <a
                        key={sec.id}
                        href={sec.href}
                        onClick={() => setMoreOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-[var(--hub-control-radius)] text-xs font-medium transition-colors ${
                          active
                            ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] font-semibold"
                            : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] hover:bg-[var(--hub-surface)]"
                        }`}
                      >
                        <IconComp className="w-3.5 h-3.5 shrink-0" />
                        <span>{t(sec.key, lang)}</span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            {searchEnabled && (
              <button
                type="button"
                data-testid="open-search-btn"
                onClick={() => setSearchOpen(true)}
                aria-label={t("search.title", lang)}
                className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-xs font-medium text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] hover:border-[var(--hub-secondary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{L("Search", "بحث", lang)}</span>
                <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] text-[10px] font-mono text-[var(--hub-text-muted)]">
                  Ctrl K
                </kbd>
              </button>
            )}

            <button
              type="button"
              data-testid="header-theme-switcher"
              onClick={() => onSetTheme(nextTheme)}
              aria-pressed={theme === "dark"}
              aria-label={
                theme === "dark"
                  ? L("Switch to light theme", "التبديل إلى الوضع الفاتح", lang)
                  : L("Switch to dark theme", "التبديل إلى الوضع الداكن", lang)
              }
              title={
                theme === "dark"
                  ? L("Light Mode", "الوضع الفاتح", lang)
                  : L("Dark Mode", "الوضع الداكن", lang)
              }
              className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-xs font-medium text-[var(--hub-text)] hover:border-[var(--hub-secondary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5 text-[var(--hub-secondary)]" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[var(--hub-text-muted)]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {theme === "dark" ? L("Paper", "ورقي", lang) : L("Dark", "داكن", lang)}
              </span>
            </button>

            <button
              type="button"
              data-testid="header-lang-switcher"
              onClick={onToggleLang}
              aria-label={
                lang === "ar"
                  ? "Switch language to English"
                  : "تبديل اللغة إلى العربية"
              }
              className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-xs font-semibold text-[var(--hub-text)] hover:border-[var(--hub-secondary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--hub-secondary)]" aria-hidden="true" />
              <span className="sm:hidden font-mono">{lang === "ar" ? "EN" : "AR"}</span>
              <span className="hidden sm:inline">{lang === "ar" ? "English" : "العربية"}</span>
            </button>

            <button
              type="button"
              data-testid="mobile-menu-toggle-btn"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label={L("Toggle navigation menu", "فتح قائمة التنقل", lang)}
              aria-expanded={mobileOpen}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[var(--hub-control-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)] transition-colors cursor-pointer shrink-0"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          data-testid="mobile-navigation-drawer"
          onClick={() => setMobileOpen(false)}
          className="focus-reading-hide lg:hidden fixed inset-0 top-16 z-50 px-4 pt-3 pb-8 bg-black/70 overflow-y-auto"
        >
          <nav
            aria-label={L("Mobile Navigation", "التنقل على الجوال", lang)}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md mx-auto rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text)] p-4 space-y-3"
          >
            <div className="px-1 py-1 text-xs font-mono uppercase tracking-wider text-[var(--hub-text-muted)] border-b border-[var(--hub-border)] pb-2 flex items-center justify-between">
              <span className="font-semibold text-[var(--hub-text)]">{L("Index & Sections", "الفهرس والأقسام", lang)}</span>
              <span className="tabular-nums">
                {PUBLIC_ROUTE_DEFS.length} {L("sections", "أقسام", lang)}
              </span>
            </div>

            <div className="space-y-1">
              {PUBLIC_ROUTE_DEFS.map((item) => {
                const IconComponent = SECTION_ICONS[item.id] || Home;
                const isActive = section === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[var(--hub-control-radius)] text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] font-semibold"
                        : "text-[var(--hub-text)] hover:bg-[var(--hub-surface)]"
                    }`}
                  >
                    <IconComponent
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[var(--hub-bg)]" : "text-[var(--hub-secondary)]"
                      }`}
                    />
                    <span>{t(item.i18nKey, lang)}</span>
                  </a>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      <main id="main-content" className="flex-1 max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {breadcrumbsEnabled && (
          <div className="focus-reading-hide">
            <BreadcrumbNav
              section={section}
              param={param}
              subParam={subParam}
              data={data}
              lang={lang}
            />
          </div>
        )}
        {children}
      </main>

      <footer className="focus-reading-hide border-t border-[var(--hub-border)] bg-[var(--hub-surface)] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-[var(--hub-text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-[var(--hub-text)]">
              {data.website.siteName || "ABDO — Personal Digital Journal"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{L("Abdo Kamel", "عبدو كامل", lang)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a href={buildSectionRouteHref("tek")} className="hover:text-[var(--hub-text)] font-mono">TEK</a>
            <a href={buildSectionRouteHref("letra")} className="hover:text-[var(--hub-text)] font-mono">LETRA</a>
            <a href={buildSectionRouteHref("crea")} className="hover:text-[var(--hub-text)] font-mono">CREA</a>
            <a href={buildSectionRouteHref("genr")} className="hover:text-[var(--hub-text)] font-mono">GENR</a>
            <a href={buildSectionRouteHref("projects")} className="hover:text-[var(--hub-text)]">{t("nav.projects", lang)}</a>
            <a href={buildSectionRouteHref("journal")} className="hover:text-[var(--hub-text)]">{t("nav.journal", lang)}</a>
            <a href={buildSectionRouteHref("github")} className="hover:text-[var(--hub-text)]">{t("nav.github", lang)}</a>
            <a href={buildSectionRouteHref("about")} className="hover:text-[var(--hub-text)]">{t("nav.about", lang)}</a>
            <a href={buildSectionRouteHref("contact")} className="hover:text-[var(--hub-text)]">{t("nav.contact", lang)}</a>
            <a href={buildSectionRouteHref("privacy")} className="hover:text-[var(--hub-text)]">{t("nav.privacy", lang)}</a>
          </div>
        </div>
      </footer>

      {searchEnabled && (
        <GlobalSearchModal
          open={searchOpen}
          lang={lang}
          data={data}
          onClose={() => setSearchOpen(false)}
        />
      )}

      <NetworkStatusToast lang={lang} />
    </div>
  );
};
