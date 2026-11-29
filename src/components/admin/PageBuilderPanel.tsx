import React, { useState, useMemo } from "react";
import type { Lang } from "../../types/hub";
import { loc, L } from "../../utils/i18n";
import {
  getHomePageLayoutSettings,
  saveHomePageLayoutSettings,
  listCustomPages,
  saveCustomPage,
  deleteCustomPage,
  type HomePageLayoutSettings,
  type CustomPageRecord,
  type PageBlock,
  type PageBlockKind,
  type PageBlockHero,
  type PageBlockText,
  type PageBlockFeatures,
  type PageBlockSurveyEmbed,
  type PageBlockStats,
  type PageBlockFaq,
  type PageBlockCta,
  type PageBlockMedia,
} from "../../utils/pageBuilder";
import { listSurveyForms } from "../../utils/surveyForms";
import { ActionButton } from "../ActionButton";
import {
  Layout,
  Home,
  FilePlus,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Sparkles,
  HelpCircle,
  Code,
  Image as ImageIcon,
  CheckCircle2,
} from "lucide-react";

interface PageBuilderPanelProps {
  lang: Lang;
  onAudit: (action: string, detail?: string) => void;
}

const ensureLocObj = (t: any): { en: string; ar: string } => {
  if (typeof t === "object" && t !== null) {
    return { en: t.en || "", ar: t.ar || "" };
  }
  return { en: String(t || ""), ar: "" };
};

export const PageBuilderPanel: React.FC<PageBuilderPanelProps> = ({ lang, onAudit }) => {
  const [activeSection, setActiveSection] = useState<"home" | "pages">("home");

  // Home Page Settings State
  const [homeSettings, setHomeSettings] = useState<HomePageLayoutSettings>(() =>
    getHomePageLayoutSettings()
  );
  const [homeSaveSuccess, setHomeSaveSuccess] = useState(false);

  // Custom Pages State
  const [customPages, setCustomPages] = useState<CustomPageRecord[]>(() => listCustomPages());
  const [selectedPageId, setSelectedPageId] = useState<string>(
    () => customPages[0]?.id || "1234"
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPage = useMemo(
    () => customPages.find((p) => p.id === selectedPageId) || customPages[0] || null,
    [customPages, selectedPageId]
  );

  const availableSurveys = useMemo(() => listSurveyForms(), []);

  const handleCopyLink = (pageId: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const link = `${origin}${path}#(id?${pageId})`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(link).then(() => {
        setCopiedId(pageId);
        setTimeout(() => setCopiedId(null), 2000);
      });
    }
  };

  const handleSaveHome = async () => {
    saveHomePageLayoutSettings(homeSettings);
    onAudit("Saved Home Page Layout Settings");
    setHomeSaveSuccess(true);
    setTimeout(() => setHomeSaveSuccess(false), 2500);
  };

  const handleMoveHomeSection = (index: number, direction: "up" | "down") => {
    const order = [...homeSettings.sectionOrder];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    const temp = order[index];
    order[index] = order[targetIdx];
    order[targetIdx] = temp;
    const next = { ...homeSettings, sectionOrder: order };
    setHomeSettings(next);
    saveHomePageLayoutSettings(next);
  };

  const handleAddHomeBlock = (kind: PageBlockKind) => {
    const newBlock = createEmptyBlock(kind, availableSurveys[0]?.id || "1234");
    const nextBlocks = [...(homeSettings.additionalBlocks || []), newBlock];
    const next = { ...homeSettings, additionalBlocks: nextBlocks };
    setHomeSettings(next);
    saveHomePageLayoutSettings(next);
    onAudit("Added Modular Block to Home Page", kind);
  };

  const handleRemoveHomeBlock = (blockId: string) => {
    const nextBlocks = (homeSettings.additionalBlocks || []).filter((b) => b.id !== blockId);
    const next = { ...homeSettings, additionalBlocks: nextBlocks };
    setHomeSettings(next);
    saveHomePageLayoutSettings(next);
  };

  // Custom Pages Handlers
  const handleCreateNewPage = () => {
    const newId = String(Date.now()).slice(-4);
    const newPage: CustomPageRecord = {
      id: newId,
      slug: `page-${newId}`,
      title: {
        en: `Modular Project Page #${newId}`,
        ar: `صفحة معيارية للمشاريع #${newId}`,
      },
      description: {
        en: "Custom modular landing page built with zero-backend components.",
        ar: "صفحة معيارية مخصصة مبنية بمكونات بدون خادم.",
      },
      status: "published",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      blocks: [
        {
          id: `b_hero_${newId}`,
          kind: "hero",
          visible: true,
          content: {
            badge: { en: `Page ID: ${newId}`, ar: `معرف الصفحة: ${newId}` },
            headline: { en: "Engineering Architecture & Review", ar: "المعمارية الهندسية والمراجعة" },
            subtitle: {
              en: "A focused modular overview with live telemetry and embedded feedback survey.",
              ar: "نظرة عامة معيارية مع مراقبة حية واستبيان ملاحظات مضمن.",
            },
            primaryButtonText: { en: "Start Now", ar: "ابدأ الآن" },
            primaryButtonHref: "#survey_section",
          } as PageBlockHero,
        },
      ],
    };

    const next = saveCustomPage(newPage);
    setCustomPages(next);
    setSelectedPageId(newId);
    onAudit("Created Custom Modular Page", `ID: ${newId}`);
  };

  const handleDeletePage = (pageId: string) => {
    if (customPages.length <= 1) {
      alert("At least one custom page must remain.");
      return;
    }
    const next = deleteCustomPage(pageId);
    setCustomPages(next);
    if (selectedPageId === pageId) {
      setSelectedPageId(next[0]?.id || "");
    }
    onAudit("Deleted Custom Page", `ID: ${pageId}`);
  };

  const handleUpdateSelectedPage = (updated: CustomPageRecord) => {
    const next = saveCustomPage(updated);
    setCustomPages(next);
  };

  const handleAddPageBlock = (kind: PageBlockKind) => {
    if (!selectedPage) return;
    const newBlock = createEmptyBlock(kind, availableSurveys[0]?.id || "1234");
    handleUpdateSelectedPage({
      ...selectedPage,
      blocks: [...selectedPage.blocks, newBlock],
    });
    onAudit("Added Block to Custom Page", `${selectedPage.id} - ${kind}`);
  };

  const handleRemovePageBlock = (blockId: string) => {
    if (!selectedPage) return;
    handleUpdateSelectedPage({
      ...selectedPage,
      blocks: selectedPage.blocks.filter((b) => b.id !== blockId),
    });
  };

  const handleToggleBlockVisibility = (blockId: string) => {
    if (!selectedPage) return;
    handleUpdateSelectedPage({
      ...selectedPage,
      blocks: selectedPage.blocks.map((b) =>
        b.id === blockId ? { ...b, visible: b.visible === false ? true : false } : b
      ),
    });
  };

  const handleMovePageBlock = (index: number, direction: "up" | "down") => {
    if (!selectedPage) return;
    const blocks = [...selectedPage.blocks];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    const temp = blocks[index];
    blocks[index] = blocks[targetIdx];
    blocks[targetIdx] = temp;
    handleUpdateSelectedPage({ ...selectedPage, blocks });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hub-border)] pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Layout className="w-5 h-5 text-[var(--hub-accent)]" />
            <span>{L("Page Builder & Site Layout", "منشئ الصفحات وتخطيط الموقع", lang)}</span>
          </h2>
          <p className="text-xs text-[var(--hub-text-muted)] mt-1">
            {L(
              "Edit existing pages like the Home Page, or create standalone modular pages with unique IDs (e.g. id?1234).",
              "عدّل الصفحات الحالية مثل الصفحة الرئيسية، أو أنشئ صفحات معيارية جديدة بمعرفات فريدة (مثل id?1234).",
              lang
            )}
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-2 bg-[var(--hub-subtle)] p-1 rounded-lg border border-[var(--hub-border)]">
          <button
            type="button"
            onClick={() => setActiveSection("home")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSection === "home"
                ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-sm"
                : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>{L("Edit Home Page", "تعديل الرئيسية", lang)}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection("pages")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSection === "pages"
                ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-sm"
                : "text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
            }`}
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>{L("Custom Modular Pages", "الصفحات المعيارية", lang)}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: EDIT HOME PAGE */}
      {activeSection === "home" && (
        <div className="space-y-6">
          {/* Hero Section Customizer */}
          <div className="hub-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--hub-border)] pb-3">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--hub-accent)]" />
                <span>{L("Home Page Hero Headline & Subtitle", "عنوان ومقدمة الرئيسية", lang)}</span>
              </h3>
              <a
                href="#/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[var(--hub-text-muted)] hover:text-[var(--hub-accent)] flex items-center gap-1"
              >
                <span>{L("View Home Page", "معاينة الرئيسية", lang)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="space-y-4 max-w-2xl">
              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Custom Hero Headline (English)", "عنوان البداية المخصص (إنجليزي)", lang)}
                </label>
                <input
                  type="text"
                  value={ensureLocObj(homeSettings.customHeroHeadline).en}
                  onChange={(e) =>
                    setHomeSettings({
                      ...homeSettings,
                      customHeroHeadline: {
                        ...ensureLocObj(homeSettings.customHeroHeadline),
                        en: e.target.value,
                      },
                    })
                  }
                  placeholder="Software Engineer & Industrial Automation Architect..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Custom Hero Headline (Arabic)", "عنوان البداية المخصص (عربي)", lang)}
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={ensureLocObj(homeSettings.customHeroHeadline).ar}
                  onChange={(e) =>
                    setHomeSettings({
                      ...homeSettings,
                      customHeroHeadline: {
                        ...ensureLocObj(homeSettings.customHeroHeadline),
                        ar: e.target.value,
                      },
                    })
                  }
                  placeholder="مهندس برمجيات ومعماري أنظمة أتمتة..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Location Badge", "شارة الموقع الجغرافي", lang)}
                  </label>
                  <input
                    type="text"
                    value={homeSettings.customLocationBadge || ""}
                    onChange={(e) =>
                      setHomeSettings({ ...homeSettings, customLocationBadge: e.target.value })
                    }
                    placeholder="Egypt · Suefco"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Custom Hero Subtitle (English / Arabic)", "المقدمة التوضيحية", lang)}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <textarea
                    rows={2}
                    value={ensureLocObj(homeSettings.customHeroSubtitle).en}
                    onChange={(e) =>
                      setHomeSettings({
                        ...homeSettings,
                        customHeroSubtitle: {
                          ...ensureLocObj(homeSettings.customHeroSubtitle),
                          en: e.target.value,
                        },
                      })
                    }
                    placeholder="English subtitle..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={ensureLocObj(homeSettings.customHeroSubtitle).ar}
                    onChange={(e) =>
                      setHomeSettings({
                        ...homeSettings,
                        customHeroSubtitle: {
                          ...ensureLocObj(homeSettings.customHeroSubtitle),
                          ar: e.target.value,
                        },
                      })
                    }
                    placeholder="المقدمة التوضيحية بالعربية..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section Visibility & Ordering */}
          <div className="hub-card p-6 space-y-4">
            <h3 className="text-base font-bold flex items-center gap-2 border-b border-[var(--hub-border)] pb-3">
              <Layout className="w-4 h-4 text-[var(--hub-accent)]" />
              <span>{L("Home Page Section Ordering & Toggles", "ترتيب الأقسام والتفعيل في الرئيسية", lang)}</span>
            </h3>

            {/* Visibility Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[var(--hub-border)] hub-subtle cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={homeSettings.showLatestArticles !== false}
                  onChange={(e) => {
                    const next = { ...homeSettings, showLatestArticles: e.target.checked };
                    setHomeSettings(next);
                    saveHomePageLayoutSettings(next);
                  }}
                  className="w-4 h-4 rounded text-[var(--hub-accent)]"
                />
                <span className="font-semibold">{L("Latest Journal Articles", "أحدث المقالات", lang)}</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[var(--hub-border)] hub-subtle cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={homeSettings.showWorkingNow !== false}
                  onChange={(e) => {
                    const next = { ...homeSettings, showWorkingNow: e.target.checked };
                    setHomeSettings(next);
                    saveHomePageLayoutSettings(next);
                  }}
                  className="w-4 h-4 rounded text-[var(--hub-accent)]"
                />
                <span className="font-semibold">{L("What I'm Working On Now", "ما أعمل عليه الآن", lang)}</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[var(--hub-border)] hub-subtle cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={homeSettings.showFeaturedProjects !== false}
                  onChange={(e) => {
                    const next = { ...homeSettings, showFeaturedProjects: e.target.checked };
                    setHomeSettings(next);
                    saveHomePageLayoutSettings(next);
                  }}
                  className="w-4 h-4 rounded text-[var(--hub-accent)]"
                />
                <span className="font-semibold">{L("Featured Projects Grid", "المشاريع المميزة", lang)}</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[var(--hub-border)] hub-subtle cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={homeSettings.showGitHubActivity !== false}
                  onChange={(e) => {
                    const next = { ...homeSettings, showGitHubActivity: e.target.checked };
                    setHomeSettings(next);
                    saveHomePageLayoutSettings(next);
                  }}
                  className="w-4 h-4 rounded text-[var(--hub-accent)]"
                />
                <span className="font-semibold">{L("GitHub Stats & Activity", "إحصائيات ونشاط GitHub", lang)}</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[var(--hub-border)] hub-subtle cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={homeSettings.showBioCard !== false}
                  onChange={(e) => {
                    const next = { ...homeSettings, showBioCard: e.target.checked };
                    setHomeSettings(next);
                    saveHomePageLayoutSettings(next);
                  }}
                  className="w-4 h-4 rounded text-[var(--hub-accent)]"
                />
                <span className="font-semibold">{L("Technical Focus & Achievements", "الاهتمامات والإنجازات", lang)}</span>
              </label>
            </div>

            {/* Re-ordering List */}
            <div className="pt-2 space-y-2">
              <span className="text-xs font-semibold text-[var(--hub-text-muted)]">
                {L("Reorder Sections on Home Page:", "إعادة ترتيب أقسام الصفحة الرئيسية:", lang)}
              </span>
              <div className="space-y-2 max-w-md">
                {homeSettings.sectionOrder.map((sec, idx) => (
                  <div
                    key={sec}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle text-xs"
                  >
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-[var(--hub-text-muted)]">#{idx + 1}</span>
                      <span className="font-bold">{sec}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveHomeSection(idx, "up")}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveHomeSection(idx, "down")}
                        disabled={idx === homeSettings.sectionOrder.length - 1}
                        className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Additional Modular Blocks for Home */}
            <div className="pt-4 border-t border-[var(--hub-border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--hub-text-muted)]">
                  {L("Additional Blocks on Home Page:", "مكونات إضافية في الصفحة الرئيسية:", lang)}
                </span>
                <div className="flex flex-wrap gap-1">
                  {(["features", "survey_embed", "stats", "faq", "cta", "text"] as PageBlockKind[]).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => handleAddHomeBlock(kind)}
                      className="px-2 py-1 text-[11px] rounded border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)]"
                    >
                      + {kind}
                    </button>
                  ))}
                </div>
              </div>

              {(homeSettings.additionalBlocks || []).length > 0 && (
                <div className="space-y-2">
                  {(homeSettings.additionalBlocks || []).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-[var(--hub-border)] hub-subtle text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[var(--hub-accent)] font-bold">{b.kind}</span>
                        <span className="text-[var(--hub-text-muted)]">{b.id}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveHomeBlock(b.id)}
                        className="p-1 text-red-500 hover:bg-red-500/10 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Save Button */}
            <div className="pt-4 border-t border-[var(--hub-border)] flex items-center justify-between">
              {homeSaveSuccess && (
                <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  {L("Home page layout saved cleanly!", "تم حفظ تخطيط الرئيسية بنجاح!", lang)}
                </span>
              )}
              <div className="ml-auto">
                <ActionButton
                  type="button"
                  variant="primary"
                  onClick={handleSaveHome}
                  loadingText={L("Saving...", "جاري الحفظ...", lang)}
                >
                  {L("Save Home Settings", "حفظ إعدادات الرئيسية", lang)}
                </ActionButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: CUSTOM MODULAR PAGES (UNIQUE IDs) */}
      {activeSection === "pages" && (
        <div className="space-y-6">
          {/* Custom Pages Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {customPages.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => setSelectedPageId(cp.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                    selectedPageId === cp.id
                      ? "bg-[var(--hub-accent)] text-white border-[var(--hub-accent)]"
                      : "border-[var(--hub-border)] hover:bg-[var(--hub-subtle)]"
                  }`}
                >
                  <span className="font-mono font-bold">id?{cp.id}</span>
                  <span className="max-w-[140px] truncate">{loc(cp.title, lang)}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCreateNewPage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--hub-accent)] text-white text-xs font-semibold hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              <span>{L("New Modular Page", "صفحة معيارية جديدة", lang)}</span>
            </button>
          </div>

          {selectedPage && (
            <div className="hub-card p-6 space-y-6">
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hub-border)] pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-[var(--hub-accent)]/10 text-[var(--hub-accent)] border border-[var(--hub-accent)]/20">
                      (id?{selectedPage.id})
                    </span>
                    <span className="text-xs text-[var(--hub-text-muted)] font-mono">
                      #{selectedPage.slug}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded font-semibold uppercase bg-emerald-500/10 text-emerald-600">
                      {selectedPage.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold">{loc(selectedPage.title, lang)}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(selectedPage.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)]"
                    title="Copy direct link: #(id?1234)"
                  >
                    {copiedId === selectedPage.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">{L("Copied!", "تم النسخ!", lang)}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{L("Copy ID Link", "نسخ الرابط", lang)}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`#(id?${selectedPage.id})`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--hub-subtle)] border border-[var(--hub-border)] text-xs font-medium hover:text-[var(--hub-accent)]"
                  >
                    <span>{L("Open Public Page", "معاينة الصفحة", lang)}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  {customPages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeletePage(selectedPage.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                      title="Delete page"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Page Metadata (Unique ID, Slug, Titles) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-[var(--hub-border)] pb-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Unique Page ID (e.g. 1234)", "المعرف الفريد (مثل 1234)", lang)}
                  </label>
                  <input
                    type="text"
                    value={selectedPage.id}
                    onChange={(e) =>
                      handleUpdateSelectedPage({ ...selectedPage, id: e.target.value.trim() })
                    }
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                  <span className="text-[10px] text-[var(--hub-text-muted)] mt-1 block">
                    {L("Accessed via: #(id?", "يتم الوصول عبر: #(id?", lang)}
                    {selectedPage.id})
                  </span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Page Title (EN)", "عنوان الصفحة (إنجليزي)", lang)}
                  </label>
                  <input
                    type="text"
                    value={ensureLocObj(selectedPage.title).en}
                    onChange={(e) =>
                      handleUpdateSelectedPage({
                        ...selectedPage,
                        title: { ...ensureLocObj(selectedPage.title), en: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Page Title (AR)", "عنوان الصفحة (عربي)", lang)}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={ensureLocObj(selectedPage.title).ar}
                    onChange={(e) =>
                      handleUpdateSelectedPage({
                        ...selectedPage,
                        title: { ...ensureLocObj(selectedPage.title), ar: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </div>

              {/* Block Palette */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--hub-text-muted)]">
                  {L("Add Modular Block to Page:", "إضافة مكون معياري للصفحة:", lang)}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { kind: "hero", label: "Hero Banner" },
                      { kind: "features", label: "Features Grid" },
                      { kind: "survey_embed", label: "Survey Form Embed" },
                      { kind: "stats", label: "Stats Counters" },
                      { kind: "faq", label: "FAQ Accordion" },
                      { kind: "cta", label: "CTA Banner" },
                      { kind: "text", label: "Rich Text" },
                      { kind: "media", label: "Code / Media" },
                    ] as { kind: PageBlockKind; label: string }[]
                  ).map((b) => (
                    <button
                      key={b.kind}
                      type="button"
                      onClick={() => handleAddPageBlock(b.kind)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs hover:bg-[var(--hub-subtle)] hover:border-[var(--hub-accent)] transition-all"
                    >
                      + {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Blocks Editor List */}
              <div className="space-y-4">
                {selectedPage.blocks.map((block, idx) => (
                  <div
                    key={block.id}
                    className="p-4 rounded-xl border border-[var(--hub-border)] hub-subtle space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--hub-text-muted)]">
                          #{idx + 1}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-[var(--hub-accent)]/10 text-[var(--hub-accent)] font-bold uppercase">
                          {block.kind}
                        </span>
                        <span className="text-xs font-mono text-[var(--hub-text-muted)]">
                          {block.id}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleBlockVisibility(block.id)}
                          className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)]"
                          title="Toggle visibility"
                        >
                          {block.visible === false ? (
                            <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-emerald-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePageBlock(idx, "up")}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePageBlock(idx, "down")}
                          disabled={idx === selectedPage.blocks.length - 1}
                          className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePageBlock(block.id)}
                          className="p-1 rounded hover:bg-red-500/10 text-red-500 ml-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Block-specific field editor */}
                    <BlockContentEditor
                      block={block}
                      surveys={availableSurveys}
                      lang={lang}
                      onChange={(content) => {
                        const nextBlocks = selectedPage.blocks.map((b) =>
                          b.id === block.id ? { ...b, content } : b
                        );
                        handleUpdateSelectedPage({ ...selectedPage, blocks: nextBlocks });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function createEmptyBlock(kind: PageBlockKind, defaultSurveyId: string): PageBlock {
  const id = `b_${kind}_${Date.now()}`;
  switch (kind) {
    case "hero":
      return {
        id,
        kind,
        visible: true,
        content: {
          headline: { en: "Dynamic Section Headline", ar: "عنوان القسم الديناميكي" },
          subtitle: { en: "Explaining key engineering details.", ar: "توضيح التفاصيل الهندسية." },
          primaryButtonText: { en: "Learn More", ar: "المزيد" },
          primaryButtonHref: "#",
        } as PageBlockHero,
      };

    case "features":
      return {
        id,
        kind,
        visible: true,
        content: {
          sectionTitle: { en: "Core Platform Features", ar: "أهم مميزات المنصة" },
          columns: 3,
          items: [
            {
              id: "f1",
              title: { en: "Zero-Backend", ar: "بدون خادم" },
              description: { en: "Pure client-side orchestration.", ar: "تنسيق متكامل في جانب العميل." },
            },
            {
              id: "f2",
              title: { en: "Encrypted PBKDF2", ar: "تشفير PBKDF2" },
              description: { en: "Safe client credential hashing.", ar: "تشفير آمن لبيانات الاعتماد." },
            },
            {
              id: "f3",
              title: { en: "REST Synchronization", ar: "تزامن REST" },
              description: { en: "Direct GitHub API commits.", ar: "حفظ مباشر إلى GitHub API." },
            },
          ],
        } as PageBlockFeatures,
      };

    case "survey_embed":
      return {
        id,
        kind,
        visible: true,
        content: {
          surveyFormId: defaultSurveyId,
          embedTitle: { en: "Direct Feedback Form", ar: "نموذج الملاحظات المباشر" },
          embedDescription: { en: "Complete this survey directly.", ar: "أكمل هذا الاستبيان مباشرة." },
        } as PageBlockSurveyEmbed,
      };

    case "stats":
      return {
        id,
        kind,
        visible: true,
        content: {
          items: [
            { id: "s1", value: "99.9%", label: { en: "Uptime", ar: "الجاهزية" }, helper: "Client SPA" },
            { id: "s2", value: "0ms", label: { en: "Backend Latency", ar: "زمن استجابة الخادم" }, helper: "IndexedDB" },
            { id: "s3", value: "100%", label: { en: "Schema Compliant", ar: "مطابقة المخطط" }, helper: "JSON Schema" },
            { id: "s4", value: "12+", label: { en: "Field Types", ar: "أنواع الحقول" }, helper: "Survey Engine" },
          ],
        } as PageBlockStats,
      };

    case "faq":
      return {
        id,
        kind,
        visible: true,
        content: {
          sectionTitle: { en: "Frequently Asked Questions", ar: "الأسئلة الشائعة" },
          items: [
            {
              id: "q1",
              question: { en: "How does the zero-backend architecture work?", ar: "كيف تعمل المعمارية بدون خادم؟" },
              answer: { en: "Data is stored safely in client-side IndexedDB and synced directly to GitHub REST API.", ar: "يتم حفظ البيانات بأمان في المتصفح وتزامنها مع GitHub API." },
            },
          ],
        } as PageBlockFaq,
      };

    case "cta":
      return {
        id,
        kind,
        visible: true,
        content: {
          title: { en: "Ready to Collaborate?", ar: "هل أنت مستعد للتعاون التقني؟" },
          subtitle: { en: "Get in touch or review my latest engineering journals.", ar: "تواصل معي أو اطلع على أحدث المقالات الهندسية." },
          buttonText: { en: "Explore Projects", ar: "استعراض المشاريع" },
          buttonHref: "#/projects",
        } as PageBlockCta,
      };

    case "text":
      return {
        id,
        kind,
        visible: true,
        content: {
          lead: { en: "Architectural Overview & Engineering Principles", ar: "نظرة معمارية ومبادئ هندسية" },
          body: {
            en: "Designed for high resilience, privacy, and full autonomy on GitHub Pages.",
            ar: "مصمم لتحقيق أعلى درجات الاستقرار والخصوصية والاستقلالية التامة على GitHub Pages.",
          },
        } as PageBlockText,
      };

    case "media":
      return {
        id,
        kind,
        visible: true,
        content: {
          mediaType: "code",
          codeLanguage: "typescript",
          codeSnippet: `// High-performance client-side routing\nexport function resolveRoute(id: string) {\n  return \`#(id?\${id})\`;\n}`,
          caption: { en: "Sample TypeScript implementation", ar: "نموذج كود TypeScript" },
        } as PageBlockMedia,
      };
  }
}

const BlockContentEditor: React.FC<{
  block: PageBlock;
  surveys: any[];
  lang: Lang;
  onChange: (content: any) => void;
}> = ({ block, surveys, lang, onChange }) => {
  switch (block.kind) {
    case "hero": {
      const c = block.content as PageBlockHero;
      return (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Headline (EN)</label>
              <input
                type="text"
                value={ensureLocObj(c.headline).en}
                onChange={(e) => onChange({ ...c, headline: { ...ensureLocObj(c.headline), en: e.target.value } })}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Headline (AR)</label>
              <input
                type="text"
                dir="rtl"
                value={ensureLocObj(c.headline).ar}
                onChange={(e) => onChange({ ...c, headline: { ...ensureLocObj(c.headline), ar: e.target.value } })}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Subtitle (EN)</label>
              <input
                type="text"
                value={ensureLocObj(c.subtitle).en}
                onChange={(e) => onChange({ ...c, subtitle: { ...ensureLocObj(c.subtitle), en: e.target.value } })}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Button Link Href</label>
              <input
                type="text"
                value={c.primaryButtonHref || ""}
                onChange={(e) => onChange({ ...c, primaryButtonHref: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
              />
            </div>
          </div>
        </div>
      );
    }

    case "survey_embed": {
      const c = block.content as PageBlockSurveyEmbed;
      return (
        <div className="space-y-3 pt-1">
          <div>
            <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">
              {L("Select Survey Form to Embed", "اختر الاستبيان المطلوب تضمينه", lang)}
            </label>
            <select
              value={c.surveyFormId}
              onChange={(e) => onChange({ ...c, surveyFormId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            >
              {surveys.map((s) => (
                <option key={s.id} value={s.id}>
                  (id?{s.id}) — {loc(s.title, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>
      );
    }

    case "cta": {
      const c = block.content as PageBlockCta;
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">CTA Title</label>
            <input
              type="text"
              value={ensureLocObj(c.title).en}
              onChange={(e) => onChange({ ...c, title: { ...ensureLocObj(c.title), en: e.target.value } })}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Button Text</label>
            <input
              type="text"
              value={ensureLocObj(c.buttonText).en}
              onChange={(e) => onChange({ ...c, buttonText: { ...ensureLocObj(c.buttonText), en: e.target.value } })}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Button Link Href</label>
            <input
              type="text"
              value={c.buttonHref}
              onChange={(e) => onChange({ ...c, buttonHref: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>
        </div>
      );
    }

    case "media": {
      const c = block.content as PageBlockMedia;
      return (
        <div className="space-y-3 pt-1">
          <div>
            <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Code Snippet</label>
            <textarea
              rows={3}
              value={c.codeSnippet || ""}
              onChange={(e) => onChange({ ...c, codeSnippet: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>
        </div>
      );
    }

    case "text": {
      const c = block.content as PageBlockText;
      return (
        <div className="space-y-3 pt-1">
          <div>
            <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">Text Body</label>
            <textarea
              rows={3}
              value={ensureLocObj(c.body).en}
              onChange={(e) => onChange({ ...c, body: { ...ensureLocObj(c.body), en: e.target.value } })}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
            />
          </div>
        </div>
      );
    }

    default:
      return null;
  }
};
