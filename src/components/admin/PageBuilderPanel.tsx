import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Lang, LocalizedText } from "../../types/hub";
import { L, loc } from "../../utils/i18n";
import { buildSectionRouteHref } from "../../utils/shortUrlEngine";
import {
  PAGE_TEMPLATES,
  applyBlockVisualStyle,
  copyBlockVisualStyle,
  createBlockHistory,
  createEmptyBlock,
  createPageFromTemplate,
  deleteCustomPage,
  duplicatePageBlock,
  getHomePageLayoutSettings,
  insertBlockAtIndex,
  listCustomPages,
  listExistingPageConfigs,
  pushBlockHistory,
  redoBlockHistory,
  reorderBlocksByDrag,
  saveCustomPage,
  saveExistingPageConfig,
  saveHomePageLayoutSettings,
  undoBlockHistory,
  type BlockHistoryState,
  type CustomPageRecord,
  type ExistingPageConfig,
  type ExistingPageId,
  type HomePageLayoutSettings,
  type PageBlock,
  type PageBlockKind,
  type PageBlockStyle,
  type PageTemplateId,
} from "../../utils/pageBuilder";
import { listSurveyForms } from "../../utils/surveyForms";
import { RenderCustomPageBlock } from "../../pages/PublicCustomPageView";
import { PageBlockInspector } from "./PageBlockInspector";
import { ActionButton } from "../ActionButton";
import {
  Layout,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Monitor,
  Tablet,
  Smartphone,
  Columns3,
  Maximize2,
  Download,
  Upload,
  CheckCircle2,
  Layers,
  Settings2,
  Sparkles,
  Undo2,
  Redo2,
  Search,
  GripVertical,
  Paintbrush,
  ClipboardPaste,
} from "lucide-react";

interface PageBuilderPanelProps {
  lang: Lang;
  onAudit: (action: string, detail?: string) => void;
}

type StudioTarget =
  | { type: "home" }
  | { type: "existing"; pageId: ExistingPageId }
  | { type: "custom"; id: string };

const EXISTING_PAGE_META: { id: ExistingPageId; label: LocalizedText; route: string }[] = [
  { id: "about", label: { en: "About & Bio", ar: "عن المهندس" }, route: buildSectionRouteHref("about") },
  { id: "work", label: { en: "Work & Experience", ar: "الخبرات والأعمال" }, route: buildSectionRouteHref("work") },
  { id: "now", label: { en: "Working Now", ar: "ما أعمل عليه الآن" }, route: buildSectionRouteHref("now") },
  { id: "contact", label: { en: "Contact", ar: "التواصل" }, route: buildSectionRouteHref("contact") },
  { id: "projects", label: { en: "Projects Index", ar: "المشاريع" }, route: buildSectionRouteHref("projects") },
  { id: "journal", label: { en: "Journal Index", ar: "المدونة" }, route: buildSectionRouteHref("journal") },
  { id: "knowledge", label: { en: "Knowledge Archive", ar: "المعرفة" }, route: buildSectionRouteHref("knowledge") },
  { id: "privacy", label: { en: "Privacy Policy", ar: "سياسة الخصوصية" }, route: buildSectionRouteHref("privacy") },
];

const BLOCK_CATALOG: {
  group: LocalizedText;
  items: { kind: PageBlockKind; label: LocalizedText; desc: LocalizedText }[];
}[] = [
  {
    group: { en: "Structure & Narrative", ar: "الهيكل والنصوص" },
    items: [
      { kind: "hero", label: { en: "Hero Banner", ar: "ترويسة رئيسية" }, desc: { en: "Headline, subtitle & dual CTAs", ar: "عنوان رئيسي وأزرار" } },
      { kind: "columns", label: { en: "Multi-Column Grid", ar: "أعمدة مرنة" }, desc: { en: "2 or 3 side-by-side panes", ar: "٢ أو ٣ أعمدة متجاورة" } },
      { kind: "split", label: { en: "Split Media + Copy", ar: "قسم ثنائي (صورة ونص)" }, desc: { en: "Editorial narrative paired with visual", ar: "نص مع صورة جانبية" } },
      { kind: "text", label: { en: "Rich Editorial Text", ar: "نص تحريري" }, desc: { en: "Structured lead & body prose", ar: "مقال أو فقرة تفصيلية" } },
      { kind: "divider", label: { en: "Section Divider", ar: "فاصل أقسام" }, desc: { en: "Labeled rule or spacing", ar: "فاصل أفقي أو مسافة" } },
    ],
  },
  {
    group: { en: "Data, Proof & Workflow", ar: "البيانات والخطوات" },
    items: [
      { kind: "features", label: { en: "Feature Grid", ar: "شبكة المزايا" }, desc: { en: "2, 3, or 4-column cards", ar: "بطاقات من 2 إلى 4 أعمدة" } },
      { kind: "stats", label: { en: "KPI Metrics Strip", ar: "شريط الإحصائيات" }, desc: { en: "Key numbers & tabular counters", ar: "أرقام ومؤشرات قياس" } },
      { kind: "progress", label: { en: "Progress & Skill Bars", ar: "أشرطة التقدم والمهارات" }, desc: { en: "Percentage bars with proficiency", ar: "مؤشرات تقدم بنسبة مئوية" } },
      { kind: "steps", label: { en: "Process Steps", ar: "خطوات العمل" }, desc: { en: "Numbered workflow timeline", ar: "مراحل التنفيذ المرقمة" } },
      { kind: "tabs", label: { en: "Interactive Tabs", ar: "تبويبات تفاعلية" }, desc: { en: "Multi-panel tabbed content", ar: "لوحات محتوى متعددة التبويب" } },
      { kind: "testimonials", label: { en: "Testimonials", ar: "الشهادات والاقتباسات" }, desc: { en: "Quotes with author attribution", ar: "آراء المتعاونين" } },
      { kind: "faq", label: { en: "FAQ Accordion", ar: "الأسئلة الشائعة" }, desc: { en: "Expandable question cards", ar: "أسئلة وأجوبة تفاعلية" } },
    ],
  },
  {
    group: { en: "Conversion, Media & Interactive", ar: "التحويل والوسائط والتفاعل" },
    items: [
      { kind: "pricing", label: { en: "Pricing & Service Tiers", ar: "باقات الخدمات والأسعار" }, desc: { en: "Highlighted comparison cards", ar: "بطاقات مقارنة الباقات" } },
      { kind: "banner", label: { en: "Announcement Banner", ar: "شريط إعلان بارز" }, desc: { en: "Accent/info callout strip", ar: "تنبيه ملون مع زر إجراء" } },
      { kind: "survey_embed", label: { en: "Survey Form Embed", ar: "استبيان مضمن" }, desc: { en: "Embed any form (e.g. id?1234)", ar: "تضمين أي استبيان مباشر" } },
      { kind: "media", label: { en: "Image / Video / Code", ar: "صورة أو فيديو أو كود" }, desc: { en: "Visual asset or code snippet", ar: "وسائط أو مقتطف برمجي" } },
      { kind: "cta", label: { en: "Call-to-Action Banner", ar: "دعوة للإجراء" }, desc: { en: "Focused conversion banner", ar: "بانر تحويل مباشر" } },
    ],
  },
];

const ensureLocObj = (t: unknown): { en: string; ar: string } => {
  if (typeof t === "object" && t !== null) {
    const obj = t as { en?: string; ar?: string };
    return { en: obj.en || "", ar: obj.ar || "" };
  }
  return { en: String(t || ""), ar: "" };
};

export const PageBuilderPanel: React.FC<PageBuilderPanelProps> = ({ lang, onAudit }) => {
  const [target, setTarget] = useState<StudioTarget>({ type: "home" });
  const [homeSettings, setHomeSettings] = useState<HomePageLayoutSettings>(() =>
    getHomePageLayoutSettings()
  );
  const [existingConfigs, setExistingConfigs] = useState<ExistingPageConfig[]>(() =>
    listExistingPageConfigs()
  );
  const [customPages, setCustomPages] = useState<CustomPageRecord[]>(() => listCustomPages());

  const [selectedBlockId, setSelectedBlockId] = useState<string | "root">("root");
  const [studioMode, setStudioMode] = useState<"split" | "preview">("split");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [leftTab, setLeftTab] = useState<"navigator" | "widgets">("widgets");
  const [blockSearch, setBlockSearch] = useState("");
  const [showAddBlockDrawer, setShowAddBlockDrawer] = useState(false);
  const [showNewPageDrawer, setShowNewPageDrawer] = useState(false);
  const [newPageTemplate, setNewPageTemplate] = useState<PageTemplateId>("consulting-portal");
  const [newPageCustomId, setNewPageCustomId] = useState(() => String(Date.now()).slice(-5));
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedStyle, setCopiedStyle] = useState<PageBlockStyle | null>(null);
  const [dragState, setDragState] = useState<{ kind: "block"; index: number } | { kind: "new"; widget: PageBlockKind } | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const availableSurveys = useMemo(() => listSurveyForms(), []);
  const defaultSurveyId = availableSurveys[0]?.id || "1234";

  const activeExistingConfig = useMemo(() => {
    if (target.type !== "existing") return null;
    return existingConfigs.find((c) => c.pageId === target.pageId) || existingConfigs[0];
  }, [target, existingConfigs]);

  const activeCustomPage = useMemo(() => {
    if (target.type !== "custom") return null;
    return customPages.find((p) => p.id === target.id) || customPages[0] || null;
  }, [target, customPages]);

  const activeBlocks: PageBlock[] = useMemo(() => {
    if (target.type === "home") return homeSettings.additionalBlocks || [];
    if (target.type === "existing") return activeExistingConfig?.additionalBlocks || [];
    return activeCustomPage?.blocks || [];
  }, [target, homeSettings, activeExistingConfig, activeCustomPage]);

  const activeUniqueId = useMemo(() => {
    if (target.type === "home") return homeSettings.uniqueId || "1000";
    if (target.type === "existing") return activeExistingConfig?.uniqueId || "1001";
    return activeCustomPage?.id || "1234";
  }, [target, homeSettings, activeExistingConfig, activeCustomPage]);

  const activePublicHref = useMemo(() => `#(id?${activeUniqueId})`, [activeUniqueId]);

  const selectedBlock = useMemo(() => {
    if (selectedBlockId === "root") return null;
    return activeBlocks.find((b) => b.id === selectedBlockId) || null;
  }, [selectedBlockId, activeBlocks]);

  const flashSaved = (msg: string) => {
    setSaveBanner(msg);
    setTimeout(() => setSaveBanner(null), 2400);
  };

  const commitRawBlocks = (nextBlocks: PageBlock[], auditNote?: string) => {
    if (target.type === "home") {
      const next = { ...homeSettings, additionalBlocks: nextBlocks };
      setHomeSettings(next);
      saveHomePageLayoutSettings(next);
    } else if (target.type === "existing" && activeExistingConfig) {
      const nextList = saveExistingPageConfig({
        ...activeExistingConfig,
        additionalBlocks: nextBlocks,
      });
      setExistingConfigs(nextList);
    } else if (target.type === "custom" && activeCustomPage) {
      const nextPages = saveCustomPage({
        ...activeCustomPage,
        blocks: nextBlocks,
      });
      setCustomPages(nextPages);
    }
    if (auditNote) onAudit(auditNote, `id?${activeUniqueId}`);
  };

  const [history, setHistory] = useState<BlockHistoryState>(() =>
    createBlockHistory(activeBlocks)
  );
  const targetKey =
    target.type === "home"
      ? "home"
      : target.type === "existing"
      ? `existing:${target.pageId}`
      : `custom:${target.id}`;

  useEffect(() => {
    setHistory(createBlockHistory(activeBlocks));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey]);

  const commitBlocksForTarget = (nextBlocks: PageBlock[], auditNote?: string) => {
    setHistory((prev) => pushBlockHistory(prev, nextBlocks));
    commitRawBlocks(nextBlocks, auditNote);
  };

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const nextHist = undoBlockHistory(prev);
      commitRawBlocks(nextHist.present);
      flashSaved(L("Undid last block edit", "تم التراجع عن آخر تعديل", lang));
      return nextHist;
    });
  };

  const handleRedo = () => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const nextHist = redoBlockHistory(prev);
      commitRawBlocks(nextHist.present);
      flashSaved(L("Redid block edit", "تمت الإعادة", lang));
      return nextHist;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, lang]);

  const handleAddBlock = (kind: PageBlockKind, atIndex?: number) => {
    const newBlock = createEmptyBlock(kind, defaultSurveyId);
    const next =
      typeof atIndex === "number"
        ? insertBlockAtIndex(activeBlocks, newBlock, atIndex)
        : [...activeBlocks, newBlock];
    commitBlocksForTarget(next, `Added ${kind} block`);
    setSelectedBlockId(newBlock.id);
    setShowAddBlockDrawer(false);
    flashSaved(L("Block added cleanly", "تمت إضافة المكون", lang));
  };

  const handleDuplicateBlock = (block: PageBlock) => {
    const cloned = duplicatePageBlock(block);
    const idx = activeBlocks.findIndex((b) => b.id === block.id);
    const next = [...activeBlocks];
    next.splice(idx + 1, 0, cloned);
    commitBlocksForTarget(next, `Duplicated ${block.kind} block`);
    setSelectedBlockId(cloned.id);
  };

  const handleMoveBlock = (index: number, dir: "up" | "down") => {
    const targetIdx = dir === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= activeBlocks.length) return;
    commitBlocksForTarget(reorderBlocksByDrag(activeBlocks, index, targetIdx));
  };

  const handleToggleBlockVisibility = (blockId: string) => {
    const next = activeBlocks.map((b) =>
      b.id === blockId ? { ...b, visible: b.visible === false ? true : false } : b
    );
    commitBlocksForTarget(next);
  };

  const handleRemoveBlock = (blockId: string) => {
    const next = activeBlocks.filter((b) => b.id !== blockId);
    commitBlocksForTarget(next, "Removed page block");
    if (selectedBlockId === blockId) setSelectedBlockId("root");
  };

  const handleUpdateBlock = (updatedBlock: PageBlock) => {
    const next = activeBlocks.map((b) => (b.id === updatedBlock.id ? updatedBlock : b));
    commitBlocksForTarget(next);
  };

  const handleCopyBlockStyle = (block: PageBlock) => {
    setCopiedStyle(copyBlockVisualStyle(block));
    flashSaved(L("Style copied — ready to paste", "تم نسخ المظهر", lang));
  };

  const handlePasteBlockStyle = (block: PageBlock) => {
    if (!copiedStyle) return;
    const styled = applyBlockVisualStyle(block, copiedStyle);
    handleUpdateBlock(styled);
    flashSaved(L("Visual style pasted", "تم لصق المظهر", lang));
  };

  const handleDropAt = (targetIdx: number) => {
    if (!dragState) return;
    if (dragState.kind === "new") {
      handleAddBlock(dragState.widget, targetIdx);
    } else if (dragState.kind === "block") {
      const clampedTarget =
        dragState.index < targetIdx ? Math.max(0, targetIdx - 1) : Math.min(activeBlocks.length - 1, targetIdx);
      if (dragState.index !== clampedTarget) {
        commitBlocksForTarget(reorderBlocksByDrag(activeBlocks, dragState.index, clampedTarget));
      }
    }
    setDragState(null);
    setDropTargetIndex(null);
  };

  const handleCreateFromTemplate = () => {
    const cleanId = newPageCustomId.trim() || String(Date.now()).slice(-5);
    const created = createPageFromTemplate(newPageTemplate, cleanId, defaultSurveyId);
    const next = saveCustomPage(created);
    setCustomPages(next);
    setTarget({ type: "custom", id: created.id });
    setSelectedBlockId("root");
    setShowNewPageDrawer(false);
    setNewPageCustomId(String(Date.now() + 17).slice(-5));
    onAudit("Created Page from Template", `${newPageTemplate} (id?${created.id})`);
    flashSaved(L(`Created page #(id?${created.id})`, `تم إنشاء الصفحة #(id?${created.id})`, lang));
  };

  const handleDeleteCustomPage = (pageId: string) => {
    if (customPages.length <= 1) return;
    const next = deleteCustomPage(pageId);
    setCustomPages(next);
    setTarget({ type: "custom", id: next[0]?.id || "1234" });
    setSelectedBlockId("root");
    onAudit("Deleted Custom Page", `id?${pageId}`);
  };

  const handleCopyIdLink = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const pathname = typeof window !== "undefined" ? window.location.pathname : "";
    const full = `${origin}${pathname}${activePublicHref}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(full).then(() => {
        setCopiedId(activeUniqueId);
        setTimeout(() => setCopiedId(null), 2000);
      });
    }
  };

  const handleExportJson = () => {
    const payload =
      target.type === "home"
        ? { type: "home", data: homeSettings }
        : target.type === "existing"
        ? { type: "existing", data: activeExistingConfig }
        : { type: "custom", data: activeCustomPage };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `page-id-${activeUniqueId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedPage: CustomPageRecord | null =
        parsed?.type === "custom" && parsed?.data?.blocks
          ? parsed.data
          : parsed?.blocks
          ? parsed
          : null;
      if (importedPage) {
        const clean: CustomPageRecord = {
          ...importedPage,
          id: String(importedPage.id || Date.now()).trim(),
          slug: importedPage.slug || `imported-${Date.now()}`,
          title: ensureLocObj(importedPage.title),
          description: ensureLocObj(importedPage.description),
          status: importedPage.status === "draft" ? "draft" : "published",
          createdAt: importedPage.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const next = saveCustomPage(clean);
        setCustomPages(next);
        setTarget({ type: "custom", id: clean.id });
        setSelectedBlockId("root");
        flashSaved(L(`Imported #(id?${clean.id})`, `تم استيراد #(id?${clean.id})`, lang));
      }
    } catch {
      // Ignore invalid JSON file
    }
    e.target.value = "";
  };

  const handleSaveCurrentTarget = async () => {
    if (target.type === "home") {
      saveHomePageLayoutSettings(homeSettings);
    } else if (target.type === "existing" && activeExistingConfig) {
      setExistingConfigs(saveExistingPageConfig(activeExistingConfig));
    } else if (target.type === "custom" && activeCustomPage) {
      setCustomPages(saveCustomPage(activeCustomPage));
    }
    onAudit("Saved Page Studio Changes", `id?${activeUniqueId}`);
    flashSaved(L(`Saved #(id?${activeUniqueId})`, `تم حفظ #(id?${activeUniqueId})`, lang));
  };

  const handleMoveHomeBuiltInSection = (index: number, dir: "up" | "down") => {
    const order = [...homeSettings.sectionOrder];
    const targetIdx = dir === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    const tmp = order[index];
    order[index] = order[targetIdx];
    order[targetIdx] = tmp;
    const next = { ...homeSettings, sectionOrder: order };
    setHomeSettings(next);
    saveHomePageLayoutSettings(next);
  };

  const viewportWidthClass =
    viewport === "mobile"
      ? "max-w-[390px] mx-auto"
      : viewport === "tablet"
      ? "max-w-[768px] mx-auto"
      : "w-full";

  return (
    <div className="space-y-4" data-testid="visual-page-studio">
      {/* TOP STUDIO TOOLBAR */}
      <div className="hub-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Layout className="w-5 h-5 text-[var(--hub-secondary)]" />
              <h2 className="text-base sm:text-lg font-bold whitespace-nowrap">
                {L("Visual Page Studio", "استوديو الصفحات المرئي", lang)}
              </h2>
            </div>

            {/* Unified Page Target Dropdown */}
            <select
              aria-label={L("Select page to edit", "اختر الصفحة للتعديل", lang)}
              data-testid="studio-page-selector"
              value={
                target.type === "home"
                  ? "existing:home"
                  : target.type === "existing"
                  ? `existing:${target.pageId}`
                  : `custom:${target.id}`
              }
              onChange={(e) => {
                const v = e.target.value;
                setSelectedBlockId("root");
                if (v === "existing:home") {
                  setTarget({ type: "home" });
                } else if (v.startsWith("existing:")) {
                  setTarget({ type: "existing", pageId: v.replace("existing:", "") as ExistingPageId });
                } else if (v.startsWith("custom:")) {
                  setTarget({ type: "custom", id: v.replace("custom:", "") });
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs font-semibold min-w-[240px]"
            >
              <optgroup label={L("Existing Site Pages (Editable + Unique IDs)", "صفحات الموقع الحالية", lang)}>
                <option value="existing:home">
                  Home Page — id?{homeSettings.uniqueId || "1000"}
                </option>
                {EXISTING_PAGE_META.map((m) => {
                  const cfg = existingConfigs.find((c) => c.pageId === m.id);
                  return (
                    <option key={m.id} value={`existing:${m.id}`}>
                      {loc(m.label, lang)} — id?{cfg?.uniqueId || "1001"}
                    </option>
                  );
                })}
              </optgroup>
              <optgroup label={L("Custom Modular Pages", "الصفحات المعيارية المخصصة", lang)}>
                {customPages.map((cp) => (
                  <option key={cp.id} value={`custom:${cp.id}`}>
                    id?{cp.id} — {loc(cp.title, lang)} ({cp.blocks.length} blocks)
                  </option>
                ))}
              </optgroup>
            </select>

            <span className="text-xs font-mono text-[var(--hub-secondary)] font-semibold whitespace-nowrap">
              {activePublicHref}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Elementor Undo / Redo */}
            <div className="inline-flex items-center rounded-lg border border-[var(--hub-border)] p-0.5 hub-subtle">
              <button
                type="button"
                data-testid="studio-undo-btn"
                onClick={handleUndo}
                disabled={history.past.length === 0}
                title={L("Undo (Ctrl+Z)", "تراجع", lang)}
                aria-label={L("Undo", "تراجع", lang)}
                className="p-1.5 rounded cursor-pointer disabled:opacity-35 hover:bg-[var(--hub-bg)]"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="studio-redo-btn"
                onClick={handleRedo}
                disabled={history.future.length === 0}
                title={L("Redo (Ctrl+Shift+Z)", "إعادة", lang)}
                aria-label={L("Redo", "إعادة", lang)}
                className="p-1.5 rounded cursor-pointer disabled:opacity-35 hover:bg-[var(--hub-bg)]"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Viewport Width Switcher */}
            <div className="inline-flex items-center rounded-lg border border-[var(--hub-border)] p-0.5 hub-subtle">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                title="Desktop Preview"
                className={`p-1.5 rounded cursor-pointer ${
                  viewport === "desktop" ? "bg-[var(--hub-bg)] text-[var(--hub-accent)]" : "text-[var(--hub-text-muted)]"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport("tablet")}
                title="Tablet Preview (768px)"
                className={`p-1.5 rounded cursor-pointer ${
                  viewport === "tablet" ? "bg-[var(--hub-bg)] text-[var(--hub-accent)]" : "text-[var(--hub-text-muted)]"
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                title="Mobile Preview (390px)"
                className={`p-1.5 rounded cursor-pointer ${
                  viewport === "mobile" ? "bg-[var(--hub-bg)] text-[var(--hub-accent)]" : "text-[var(--hub-text-muted)]"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStudioMode((m) => (m === "split" ? "preview" : "split"))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)] whitespace-nowrap cursor-pointer"
            >
              {studioMode === "split" ? <Maximize2 className="w-3.5 h-3.5" /> : <Columns3 className="w-3.5 h-3.5" />}
              <span>
                {studioMode === "split"
                  ? L("Full Preview", "معاينة كاملة", lang)
                  : L("Split Studio", "وضع الاستوديو", lang)}
              </span>
            </button>

            <button
              type="button"
              data-testid="studio-new-page-btn"
              onClick={() => setShowNewPageDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-xs font-semibold hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{L("New Page", "صفحة جديدة", lang)}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyIdLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)] whitespace-nowrap cursor-pointer"
            >
              {copiedId === activeUniqueId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === activeUniqueId ? L("Copied", "تم النسخ", lang) : L("Copy ID URL", "نسخ الرابط", lang)}</span>
            </button>

            <a
              href={activePublicHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:text-[var(--hub-secondary)] whitespace-nowrap"
            >
              <span>{L("Open Live", "فتح مباشر", lang)}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={handleExportJson}
              title={L("Export page JSON", "تصدير JSON", lang)}
              className="p-1.5 rounded-lg border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              title={L("Import page JSON", "استيراد JSON", lang)}
              className="p-1.5 rounded-lg border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>

            <ActionButton
              type="button"
              variant="primary"
              size="sm"
              onClick={handleSaveCurrentTarget}
              loadingText={L("Saving...", "حفظ...", lang)}
            >
              {L("Save Page", "حفظ الصفحة", lang)}
            </ActionButton>
          </div>
        </div>

        {saveBanner && (
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{saveBanner}</span>
          </div>
        )}

        {/* NEW PAGE TEMPLATE PICKER DRAWER */}
        {showNewPageDrawer && (
          <div
            data-testid="studio-template-drawer"
            className="pt-3 border-t border-[var(--hub-border)] space-y-3"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--hub-text-muted)]">
                  {L("Create New Modular Page from Template", "إنشاء صفحة معيارية من قالب احترافي", lang)}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] whitespace-nowrap">
                  {L("Unique ID:", "المعرف الفريد:", lang)}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  data-testid="new-page-unique-id-input"
                  value={newPageCustomId}
                  onChange={(e) => setNewPageCustomId(e.target.value.replace(/\s+/g, ""))}
                  placeholder="13456"
                  className="w-28 px-2.5 py-1 text-xs font-mono font-bold rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                />
                <ActionButton type="button" variant="primary" size="sm" onClick={handleCreateFromTemplate}>
                  {L("Create #(id?" + (newPageCustomId || "13456") + ")", "إنشاء الصفحة", lang)}
                </ActionButton>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {PAGE_TEMPLATES.map((tpl) => {
                const active = newPageTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setNewPageTemplate(tpl.id)}
                    className={`text-start p-3 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      active
                        ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10"
                        : "border-[var(--hub-border)] hub-subtle hover:border-[var(--hub-secondary)]/60"
                    }`}
                  >
                    <div className="text-xs font-bold">{loc(tpl.name, lang)}</div>
                    <p className="text-[11px] text-[var(--hub-text-muted)] leading-snug">
                      {loc(tpl.description, lang)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3-PANE WORKSPACE */}
      <div
        className={
          studioMode === "split"
            ? "grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_350px] gap-4 items-start"
            : "space-y-4"
        }
      >
        {/* LEFT PANE: ELEMENTOR WIDGETS & NAVIGATOR DOCK */}
        {studioMode === "split" && (
          <aside className="hub-card p-3.5 space-y-3" data-testid="studio-outline-pane">
            {/* 2-Tab Elementor Left Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[var(--hub-border)] hub-subtle">
              <button
                type="button"
                data-testid="studio-left-tab-widgets"
                onClick={() => setLeftTab("widgets")}
                className={`px-2 py-1.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  leftTab === "widgets"
                    ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-xs"
                    : "text-[var(--hub-text-muted)]"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{L("Widgets", "الأدوات", lang)}</span>
              </button>
              <button
                type="button"
                data-testid="studio-left-tab-navigator"
                onClick={() => setLeftTab("navigator")}
                className={`px-2 py-1.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  leftTab === "navigator"
                    ? "bg-[var(--hub-bg)] text-[var(--hub-accent)] shadow-xs"
                    : "text-[var(--hub-text-muted)]"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{L("Navigator", "الهيكل", lang)}</span>
              </button>
            </div>

            {leftTab === "widgets" ? (
              <div className="space-y-3" data-testid="studio-widgets-drawer">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--hub-text-muted)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={blockSearch}
                    onChange={(e) => setBlockSearch(e.target.value)}
                    placeholder={L("Search 17 widgets...", "ابحث بين ١٧ أداة...", lang)}
                    aria-label={L("Search widgets", "البحث في الأدوات", lang)}
                    className="w-full ps-8 pe-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
                <p className="text-[10px] text-[var(--hub-text-muted)] leading-snug">
                  {L("Click or drag any widget onto the canvas.", "انقر أو اسحب أي أداة إلى لوحة التصميم.", lang)}
                </p>

                <div className="space-y-3 max-h-[60vh] overflow-y-auto pe-1">
                  {BLOCK_CATALOG.map((grp) => {
                    const q = blockSearch.trim().toLowerCase();
                    const filtered = q
                      ? grp.items.filter(
                          (item) =>
                            item.kind.toLowerCase().includes(q) ||
                            ensureLocObj(item.label).en.toLowerCase().includes(q) ||
                            ensureLocObj(item.label).ar.toLowerCase().includes(q) ||
                            ensureLocObj(item.desc).en.toLowerCase().includes(q)
                        )
                      : grp.items;
                    if (filtered.length === 0) return null;
                    return (
                      <div key={ensureLocObj(grp.group).en} className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--hub-text-muted)]">
                          {loc(grp.group, lang)}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {filtered.map((item) => (
                            <button
                              key={item.kind}
                              type="button"
                              draggable
                              data-testid={`add-block-${item.kind}`}
                              onDragStart={() => setDragState({ kind: "new", widget: item.kind })}
                              onDragEnd={() => {
                                setDragState(null);
                                setDropTargetIndex(null);
                              }}
                              onClick={() => handleAddBlock(item.kind)}
                              className="text-start p-2 rounded-lg border border-[var(--hub-border)] hub-subtle hover:border-[var(--hub-secondary)] transition-colors cursor-grab active:cursor-grabbing space-y-0.5"
                            >
                              <div className="text-[11px] font-bold leading-tight">+ {loc(item.label, lang)}</div>
                              <div className="text-[10px] text-[var(--hub-text-muted)] leading-tight line-clamp-2">
                                {loc(item.desc, lang)}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--hub-text-muted)]">
                    {L("Layers Navigator", "شجرة المكونات", lang)}
                  </span>
                  <button
                    type="button"
                    data-testid="studio-add-block-toggle"
                    onClick={() => setLeftTab("widgets")}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--hub-secondary)] text-white text-[11px] font-semibold hover:opacity-90 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{L("Add Block", "إضافة مكون", lang)}</span>
                  </button>
                </div>

                {/* Root Page Settings Row */}
                <button
                  type="button"
                  onClick={() => setSelectedBlockId("root")}
                  className={`w-full text-start px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                    selectedBlockId === "root"
                      ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10 text-[var(--hub-secondary)]"
                      : "border-[var(--hub-border)] hub-subtle"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Settings2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{L("Page Root & ID", "إعدادات الصفحة والمعرف", lang)}</span>
                  </span>
                  <span className="font-mono text-[11px] opacity-80 shrink-0">id?{activeUniqueId}</span>
                </button>

                {/* Built-in Home Sections if editing Home */}
                {target.type === "home" && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--hub-border)]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--hub-text-muted)] px-1">
                      {L("Built-in Home Sections", "الأقسام الافتراضية للرئيسية", lang)}
                    </div>
                    {homeSettings.sectionOrder.map((sec, idx) => {
                      const toggleKey =
                        sec === "articles"
                          ? "showLatestArticles"
                          : sec === "working_now"
                          ? "showWorkingNow"
                          : sec === "projects"
                          ? "showFeaturedProjects"
                          : sec === "github"
                          ? "showGitHubActivity"
                          : null;
                      const isVisible =
                        toggleKey === null ? true : homeSettings[toggleKey] !== false;
                      return (
                        <div
                          key={sec}
                          className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs"
                        >
                          <span className="font-mono text-[11px] font-semibold truncate">{sec}</span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {toggleKey && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = { ...homeSettings, [toggleKey]: !isVisible };
                                  setHomeSettings(next);
                                  saveHomePageLayoutSettings(next);
                                }}
                                className="p-1 rounded hover:bg-[var(--hub-subtle)] cursor-pointer"
                                title="Toggle visibility"
                              >
                                {isVisible ? (
                                  <Eye className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <EyeOff className="w-3 h-3 text-amber-500" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleMoveHomeBuiltInSection(idx, "up")}
                              disabled={idx === 0}
                              aria-label={L(`Move ${sec} up`, `نقل ${sec} للأعلى`, lang)}
                              className="p-1 rounded hover:bg-[var(--hub-subtle)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveHomeBuiltInSection(idx, "down")}
                              disabled={idx === homeSettings.sectionOrder.length - 1}
                              aria-label={L(`Move ${sec} down`, `نقل ${sec} للأسفل`, lang)}
                              className="p-1 rounded hover:bg-[var(--hub-subtle)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Modular Blocks Stack */}
                <div className="space-y-1.5 pt-2 border-t border-[var(--hub-border)]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--hub-text-muted)] px-1">
                    {target.type === "custom"
                      ? L(`Page Blocks (${activeBlocks.length})`, `مكونات الصفحة (${activeBlocks.length})`, lang)
                      : L(`Added Modular Blocks (${activeBlocks.length})`, `المكونات المضافة (${activeBlocks.length})`, lang)}
                  </div>

                  {activeBlocks.length === 0 ? (
                    <p className="text-[11px] text-[var(--hub-text-muted)] px-1 py-2">
                      {L("No modular blocks added yet. Switch to Widgets tab.", "لا توجد مكونات مضافة بعد.", lang)}
                    </p>
                  ) : (
                    activeBlocks.map((b, idx) => {
                      const isActive = selectedBlockId === b.id;
                      return (
                        <div
                          key={b.id}
                          draggable
                          onDragStart={() => setDragState({ kind: "block", index: idx })}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDropAt(idx);
                          }}
                          onClick={() => setSelectedBlockId(b.id)}
                          className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer space-y-1.5 ${
                            isActive
                              ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10"
                              : "border-[var(--hub-border)] hover:bg-[var(--hub-subtle)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[11px] truncate inline-flex items-center gap-1">
                              <GripVertical className="w-3 h-3 opacity-50 shrink-0" />
                              <span>{idx + 1}. {b.kind}</span>
                            </span>
                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleBlockVisibility(b.id)}
                                title={L("Toggle visibility", "إظهار/إخفاء", lang)}
                                className="p-1 rounded hover:bg-[var(--hub-bg)] cursor-pointer"
                              >
                                {b.visible === false ? (
                                  <EyeOff className="w-3 h-3 text-amber-500" />
                                ) : (
                                  <Eye className="w-3 h-3 text-emerald-500" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(idx, "up")}
                                disabled={idx === 0}
                                className="p-1 rounded hover:bg-[var(--hub-bg)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(idx, "down")}
                                disabled={idx === activeBlocks.length - 1}
                                className="p-1 rounded hover:bg-[var(--hub-bg)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateBlock(b)}
                                title={L("Duplicate block", "تكرار المكون", lang)}
                                className="p-1 rounded hover:bg-[var(--hub-bg)] cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveBlock(b.id)}
                                title={L("Remove block", "حذف المكون", lang)}
                                className="p-1 rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </aside>
        )}

        {/* CENTER PANE: LIVE INTERACTIVE CANVAS + BLOCK DRAWER */}
        <section className="space-y-4 min-w-0" data-testid="studio-canvas-pane">
          {showAddBlockDrawer && (
            <div className="hub-card p-4 space-y-3" data-testid="studio-block-catalog">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--hub-text-muted)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--hub-secondary)]" />
                  <span>{L("Insert Elementor Section Block (17 Widgets)", "إدراج أداة معيارية (١٧ أداة)", lang)}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddBlockDrawer(false)}
                  className="text-xs text-[var(--hub-text-muted)] hover:underline cursor-pointer"
                >
                  {L("Close", "إغلاق", lang)}
                </button>
              </div>
              <div className="space-y-3">
                {BLOCK_CATALOG.map((grp) => (
                  <div key={ensureLocObj(grp.group).en} className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[var(--hub-text-muted)]">
                      {loc(grp.group, lang)}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {grp.items.map((item) => (
                        <button
                          key={item.kind}
                          type="button"
                          onClick={() => handleAddBlock(item.kind)}
                          className="text-start p-2.5 rounded-lg border border-[var(--hub-border)] hub-subtle hover:border-[var(--hub-secondary)] transition-colors cursor-pointer space-y-0.5"
                        >
                          <div className="text-xs font-bold">+ {loc(item.label, lang)}</div>
                          <div className="text-[10px] text-[var(--hub-text-muted)] leading-tight">
                            {loc(item.desc, lang)}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`${viewportWidthClass} rounded-2xl border border-[var(--hub-border)] bg-[var(--hub-bg)] p-4 sm:p-6 space-y-6 transition-all`}>
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--hub-text-muted)] border-b border-[var(--hub-border)] pb-2">
              <span>
                {L("Live Canvas Preview", "معاينة حية للصفحة", lang)} · {viewport.toUpperCase()}
              </span>
              <span>{activePublicHref}</span>
            </div>

            {/* Summary Header Strip for Home / Existing Pages */}
            {target.type === "home" && (
              <div
                onClick={() => setSelectedBlockId("root")}
                className={`rounded-xl border p-5 space-y-2 cursor-pointer transition-colors ${
                  selectedBlockId === "root"
                    ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/5"
                    : "border-[var(--hub-border)] hub-subtle"
                }`}
              >
                <div className="text-xs font-mono text-[var(--hub-secondary)]">
                  {homeSettings.customLocationBadge || "Egypt · Suefco"} · id?{homeSettings.uniqueId || "1000"}
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold">
                  {loc(homeSettings.customHeroHeadline, lang)}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--hub-text-muted)]">
                  {loc(homeSettings.customHeroSubtitle, lang)}
                </p>
                <div className="text-[11px] font-mono text-[var(--hub-text-muted)] pt-1">
                  {L("Active Home Order:", "ترتيب الأقسام:", lang)} {homeSettings.sectionOrder.join(" → ")}
                </div>
              </div>
            )}

            {target.type === "existing" && activeExistingConfig && (
              <div
                onClick={() => setSelectedBlockId("root")}
                className={`rounded-xl border p-5 space-y-1.5 cursor-pointer transition-colors ${
                  selectedBlockId === "root"
                    ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/5"
                    : "border-[var(--hub-border)] hub-subtle"
                }`}
              >
                <div className="text-xs font-mono text-[var(--hub-secondary)]">
                  {(activeExistingConfig.customBadge && loc(activeExistingConfig.customBadge, lang)) ||
                    `Existing Page: #/${activeExistingConfig.pageId} · id?${activeExistingConfig.uniqueId}`}
                </div>
                <h3 className="font-display text-xl font-bold">
                  {(activeExistingConfig.customTitle && loc(activeExistingConfig.customTitle, lang)) ||
                    loc(EXISTING_PAGE_META.find((m) => m.id === activeExistingConfig.pageId)?.label, lang)}
                </h3>
                {activeExistingConfig.customSubtitle && loc(activeExistingConfig.customSubtitle, lang) && (
                  <p className="text-xs text-[var(--hub-text-muted)]">
                    {loc(activeExistingConfig.customSubtitle, lang)}
                  </p>
                )}
                <div className="text-[11px] font-mono text-[var(--hub-text-muted)] pt-1">
                  {L("Added blocks placement:", "موضع المكونات المضافة:", lang)}{" "}
                  {activeExistingConfig.blocksPosition || "bottom"}
                </div>
              </div>
            )}

            {/* Render Interactive Modular Blocks with Drag-Drop & Floating Elementor Actions */}
            {activeBlocks.length === 0 ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetIndex(0);
                }}
                onDragLeave={() => setDropTargetIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropAt(0);
                }}
                className={`rounded-xl border border-dashed p-8 text-center space-y-2 transition-colors ${
                  dropTargetIndex === 0
                    ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10"
                    : "border-[var(--hub-border)]"
                }`}
              >
                <p className="text-xs text-[var(--hub-text-muted)]">
                  {L(
                    "Drop any Elementor widget here or click below to insert your first section.",
                    "اسحب أي أداة إلى هنا أو انقر لإضافة أول مكون.",
                    lang
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLeftTab("widgets");
                    setShowAddBlockDrawer(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--hub-secondary)] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{L("Add First Block", "إضافة أول مكون", lang)}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeBlocks.map((b, idx) => {
                  const isActive = selectedBlockId === b.id;
                  return (
                    <React.Fragment key={b.id}>
                      {/* Compact Dropzone Separator */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDropTargetIndex(idx);
                        }}
                        onDragLeave={() => setDropTargetIndex(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropAt(idx);
                        }}
                        className={`rounded-lg transition-all flex items-center justify-center ${
                          dropTargetIndex === idx
                            ? "h-10 border-2 border-dashed border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10 text-[var(--hub-secondary)] text-[11px] font-semibold"
                            : "h-2 hover:h-6 group"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setShowAddBlockDrawer(true)}
                          className={`${
                            dropTargetIndex === idx ? "inline-flex" : "hidden group-hover:inline-flex"
                          } items-center gap-1 px-2.5 py-0.5 rounded bg-[var(--hub-secondary)] text-white text-[10px] font-semibold cursor-pointer`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>{L("Insert Block Here", "إدراج مكون هنا", lang)}</span>
                        </button>
                      </div>

                      <div
                        draggable
                        onDragStart={() => setDragState({ kind: "block", index: idx })}
                        onDragEnd={() => {
                          setDragState(null);
                          setDropTargetIndex(null);
                        }}
                        onClick={() => setSelectedBlockId(b.id)}
                        className={`relative group rounded-xl border p-2 transition-all cursor-pointer ${
                          isActive
                            ? "border-[var(--hub-secondary)] ring-2 ring-[var(--hub-secondary)]/20"
                            : "border-transparent hover:border-[var(--hub-border)]"
                        } ${b.visible === false ? "opacity-45" : ""}`}
                      >
                        {/* Floating Elementor Block Quick Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--hub-text-muted)] px-2 pb-1.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--hub-text)]">
                            <GripVertical className="w-3.5 h-3.5 opacity-60 cursor-grab" />
                            <span>
                              #{idx + 1} · {b.kind} {b.visible === false ? "(hidden)" : ""}
                            </span>
                          </span>
                          <div
                            className="inline-flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleMoveBlock(idx, "up")}
                              disabled={idx === 0}
                              title={L("Move up", "للأعلى", lang)}
                              className="p-1 rounded hover:bg-[var(--hub-subtle)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveBlock(idx, "down")}
                              disabled={idx === activeBlocks.length - 1}
                              title={L("Move down", "للأسفل", lang)}
                              className="p-1 rounded hover:bg-[var(--hub-subtle)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyBlockStyle(b)}
                              title={L("Copy Style", "نسخ المظهر", lang)}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-[var(--hub-subtle)] cursor-pointer"
                            >
                              <Paintbrush className="w-3 h-3" />
                              <span className="hidden sm:inline">{L("Copy Style", "نسخ", lang)}</span>
                            </button>
                            {copiedStyle && (
                              <button
                                type="button"
                                onClick={() => handlePasteBlockStyle(b)}
                                title={L("Paste Style", "لصق المظهر", lang)}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[var(--hub-secondary)] hover:bg-[var(--hub-subtle)] cursor-pointer"
                              >
                                <ClipboardPaste className="w-3 h-3" />
                                <span className="hidden sm:inline">{L("Paste", "لصق", lang)}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDuplicateBlock(b)}
                              title={L("Duplicate", "تكرار", lang)}
                              className="p-1 rounded hover:bg-[var(--hub-subtle)] cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleBlockVisibility(b.id)}
                              title={L("Toggle visibility", "إظهار/إخفاء", lang)}
                              className="p-1 rounded hover:bg-[var(--hub-subtle)] cursor-pointer"
                            >
                              {b.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveBlock(b.id)}
                              title={L("Delete block", "حذف", lang)}
                              className="p-1 rounded text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <RenderCustomPageBlock block={b} lang={lang} isPreview />
                      </div>
                    </React.Fragment>
                  );
                })}

                {/* Bottom Dropzone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropTargetIndex(activeBlocks.length);
                  }}
                  onDragLeave={() => setDropTargetIndex(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropAt(activeBlocks.length);
                  }}
                  className={`rounded-xl border border-dashed py-3 text-center transition-colors ${
                    dropTargetIndex === activeBlocks.length
                      ? "border-[var(--hub-secondary)] bg-[var(--hub-secondary)]/10 text-[var(--hub-secondary)]"
                      : "border-[var(--hub-border)] text-[var(--hub-text-muted)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setShowAddBlockDrawer(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[var(--hub-secondary)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{L("Add Block or Drop Widget Here", "إضافة أو إسقاط أداة هنا", lang)}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANE: CONTEXTUAL INSPECTOR */}
        {studioMode === "split" && (
          <aside className="hub-card p-4 space-y-4" data-testid="studio-inspector-pane">
            {selectedBlock ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--hub-border)] pb-2.5">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--hub-secondary)] font-bold">
                      {selectedBlock.kind} block
                    </div>
                    <div className="text-xs font-bold">{L("Block Inspector", "خصائص المكون", lang)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBlockId("root")}
                    className="text-[11px] font-semibold text-[var(--hub-text-muted)] hover:text-[var(--hub-text)] cursor-pointer"
                  >
                    {L("← Page Root", "← إعدادات الصفحة", lang)}
                  </button>
                </div>

                <PageBlockInspector
                  block={selectedBlock}
                  surveys={availableSurveys}
                  lang={lang}
                  onChangeBlock={handleUpdateBlock}
                />
              </div>
            ) : (
              <div className="space-y-4" data-testid="studio-root-inspector">
                <div className="border-b border-[var(--hub-border)] pb-2.5">
                  <div className="text-[10px] font-mono uppercase text-[var(--hub-secondary)] font-bold">
                    {target.type === "custom"
                      ? "Custom Modular Page"
                      : target.type === "home"
                      ? "Home Page"
                      : `Existing Page (${target.pageId})`}
                  </div>
                  <div className="text-xs font-bold">
                    {L("Page Root Settings & Unique ID", "إعدادات الصفحة والمعرف الفريد", lang)}
                  </div>
                </div>

                {target.type === "home" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Unique ID (accessible via #(id?...))", "المعرف الفريد", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={homeSettings.uniqueId || "1000"}
                        onChange={(e) => {
                          const next = { ...homeSettings, uniqueId: e.target.value.replace(/\s+/g, "") };
                          setHomeSettings(next);
                          saveHomePageLayoutSettings(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Hero Headline (EN / AR)", "عنوان البداية", lang)}
                      </label>
                      <div className="space-y-1.5">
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
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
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
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Hero Subtitle (EN / AR)", "المقدمة التوضيحية", lang)}
                      </label>
                      <div className="space-y-1.5">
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
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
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
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Location Metadata", "شارة الموقع", lang)}
                      </label>
                      <input
                        type="text"
                        value={homeSettings.customLocationBadge || ""}
                        onChange={(e) =>
                          setHomeSettings({ ...homeSettings, customLocationBadge: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Primary CTA Label (EN)", "زر الرئيسية الرئيسي", lang)}
                      </label>
                      <input
                        type="text"
                        value={ensureLocObj(homeSettings.primaryCtaText).en}
                        onChange={(e) =>
                          setHomeSettings({
                            ...homeSettings,
                            primaryCtaText: {
                              ...ensureLocObj(homeSettings.primaryCtaText),
                              en: e.target.value,
                            },
                          })
                        }
                        placeholder="Explore Projects"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Primary CTA Link", "رابط الزر الرئيسي", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={homeSettings.primaryCtaHref || buildSectionRouteHref("projects")}
                        onChange={(e) =>
                          setHomeSettings({ ...homeSettings, primaryCtaHref: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={homeSettings.showExploreCtas !== false}
                        onChange={(e) =>
                          setHomeSettings({ ...homeSettings, showExploreCtas: e.target.checked })
                        }
                      />
                      <span>{L("Show Hero CTA Buttons", "إظهار أزرار المقدمة", lang)}</span>
                    </label>
                  </div>
                )}

                {target.type === "existing" && activeExistingConfig && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Unique ID (accessible via #(id?...))", "المعرف الفريد", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={activeExistingConfig.uniqueId}
                        onChange={(e) => {
                          const next = saveExistingPageConfig({
                            ...activeExistingConfig,
                            uniqueId: e.target.value.replace(/\s+/g, ""),
                          });
                          setExistingConfigs(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Additional Blocks Placement", "موضع المكونات المضافة", lang)}
                      </label>
                      <select
                        value={activeExistingConfig.blocksPosition || "bottom"}
                        onChange={(e) => {
                          const next = saveExistingPageConfig({
                            ...activeExistingConfig,
                            blocksPosition: e.target.value as "top" | "bottom",
                          });
                          setExistingConfigs(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      >
                        <option value="top">{L("Top (Below Page Header)", "أعلى الصفحة", lang)}</option>
                        <option value="bottom">{L("Bottom (After Core Content)", "أسفل الصفحة", lang)}</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Header Badge Override (optional)", "شارة مخصصة", lang)}
                      </label>
                      <input
                        type="text"
                        value={ensureLocObj(activeExistingConfig.customBadge).en}
                        onChange={(e) => {
                          const next = saveExistingPageConfig({
                            ...activeExistingConfig,
                            customBadge: {
                              ...ensureLocObj(activeExistingConfig.customBadge),
                              en: e.target.value,
                            },
                          });
                          setExistingConfigs(next);
                        }}
                        placeholder="Leave blank for default"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Title Override (EN / AR)", "تخصيص العنوان", lang)}
                      </label>
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={ensureLocObj(activeExistingConfig.customTitle).en}
                          onChange={(e) => {
                            const next = saveExistingPageConfig({
                              ...activeExistingConfig,
                              customTitle: {
                                ...ensureLocObj(activeExistingConfig.customTitle),
                                en: e.target.value,
                              },
                            });
                            setExistingConfigs(next);
                          }}
                          placeholder="Custom English Title..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          dir="rtl"
                          value={ensureLocObj(activeExistingConfig.customTitle).ar}
                          onChange={(e) => {
                            const next = saveExistingPageConfig({
                              ...activeExistingConfig,
                              customTitle: {
                                ...ensureLocObj(activeExistingConfig.customTitle),
                                ar: e.target.value,
                              },
                            });
                            setExistingConfigs(next);
                          }}
                          placeholder="عنوان مخصص بالعربية..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Subtitle Override (EN / AR)", "تخصيص الوصف", lang)}
                      </label>
                      <div className="space-y-1.5">
                        <textarea
                          rows={2}
                          value={ensureLocObj(activeExistingConfig.customSubtitle).en}
                          onChange={(e) => {
                            const next = saveExistingPageConfig({
                              ...activeExistingConfig,
                              customSubtitle: {
                                ...ensureLocObj(activeExistingConfig.customSubtitle),
                                en: e.target.value,
                              },
                            });
                            setExistingConfigs(next);
                          }}
                          placeholder="Custom English subtitle..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={ensureLocObj(activeExistingConfig.customSubtitle).ar}
                          onChange={(e) => {
                            const next = saveExistingPageConfig({
                              ...activeExistingConfig,
                              customSubtitle: {
                                ...ensureLocObj(activeExistingConfig.customSubtitle),
                                ar: e.target.value,
                              },
                            });
                            setExistingConfigs(next);
                          }}
                          placeholder="وصف مخصص بالعربية..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {target.type === "custom" && activeCustomPage && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Unique ID (e.g. 13456)", "المعرف الفريد", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={activeCustomPage.id}
                        onChange={(e) => {
                          const nextId = e.target.value.replace(/\s+/g, "");
                          const next = saveCustomPage({ ...activeCustomPage, id: nextId });
                          setCustomPages(next);
                          if (nextId) setTarget({ type: "custom", id: nextId });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("URL Slug", "الاسم اللطيف", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={activeCustomPage.slug}
                        onChange={(e) =>
                          setCustomPages(saveCustomPage({ ...activeCustomPage, slug: e.target.value.trim() }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Page Title (EN / AR)", "عنوان الصفحة", lang)}
                      </label>
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={ensureLocObj(activeCustomPage.title).en}
                          onChange={(e) =>
                            setCustomPages(
                              saveCustomPage({
                                ...activeCustomPage,
                                title: { ...ensureLocObj(activeCustomPage.title), en: e.target.value },
                              })
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <input
                          type="text"
                          dir="rtl"
                          value={ensureLocObj(activeCustomPage.title).ar}
                          onChange={(e) =>
                            setCustomPages(
                              saveCustomPage({
                                ...activeCustomPage,
                                title: { ...ensureLocObj(activeCustomPage.title), ar: e.target.value },
                              })
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("SEO Meta Description (EN / AR)", "الوصف التعريفي", lang)}
                      </label>
                      <div className="space-y-1.5">
                        <textarea
                          rows={2}
                          value={ensureLocObj(activeCustomPage.description).en}
                          onChange={(e) =>
                            setCustomPages(
                              saveCustomPage({
                                ...activeCustomPage,
                                description: {
                                  ...ensureLocObj(activeCustomPage.description),
                                  en: e.target.value,
                                },
                              })
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={ensureLocObj(activeCustomPage.description).ar}
                          onChange={(e) =>
                            setCustomPages(
                              saveCustomPage({
                                ...activeCustomPage,
                                description: {
                                  ...ensureLocObj(activeCustomPage.description),
                                  ar: e.target.value,
                                },
                              })
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[var(--hub-text-muted)] block mb-1">
                        {L("Page OpenGraph Image URL (optional)", "صورة المشاركة للصفحة", lang)}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={activeCustomPage.ogImage || ""}
                        onChange={(e) =>
                          setCustomPages(saveCustomPage({ ...activeCustomPage, ogImage: e.target.value }))
                        }
                        placeholder="/og-cover.jpg"
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <select
                        value={activeCustomPage.status}
                        onChange={(e) =>
                          setCustomPages(
                            saveCustomPage({
                              ...activeCustomPage,
                              status: e.target.value as "published" | "draft",
                            })
                          )
                        }
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                      >
                        <option value="published">{L("Published", "منشور", lang)}</option>
                        <option value="draft">{L("Draft", "مسودة", lang)}</option>
                      </select>

                      {customPages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomPage(activeCustomPage.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-600 text-xs font-semibold hover:bg-red-500/10 cursor-pointer"
                        >
                          {L("Delete Page", "حذف الصفحة", lang)}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
