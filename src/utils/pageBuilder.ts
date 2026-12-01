import type { LocalizedText } from "../types/hub";

export type PageBlockKind =
  | "hero"
  | "text"
  | "split"
  | "features"
  | "stats"
  | "steps"
  | "testimonials"
  | "faq"
  | "cta"
  | "media"
  | "survey_embed"
  | "divider"
  | "columns"
  | "pricing"
  | "tabs"
  | "progress"
  | "banner";

export interface PageBlockStyle {
  containerWidth?: "narrow" | "default" | "wide";
  surface?: "default" | "card" | "subtle" | "accent";
  padding?: "compact" | "normal" | "spacious";
  align?: "start" | "center";
  anchorId?: string;
  backgroundType?: "default" | "solid" | "gradient";
  backgroundColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
  textColor?: string;
  paddingTop?: number;
  paddingBottom?: number;
  paddingX?: number;
  marginTop?: number;
  marginBottom?: number;
  borderWidth?: number;
  borderRadius?: "none" | "md" | "xl" | "2xl";
  shadow?: "none" | "sm" | "md" | "lg";
  entranceAnimation?: "none" | "fade-up" | "zoom-in";
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
  cssId?: string;
  customClass?: string;
}

export interface PageBlockHero {
  headline: LocalizedText;
  subtitle: LocalizedText;
  badge?: LocalizedText;
  layout?: "centered" | "editorial";
  primaryButtonText?: LocalizedText;
  primaryButtonHref?: string;
  secondaryButtonText?: LocalizedText;
  secondaryButtonHref?: string;
}

export interface PageBlockText {
  body: LocalizedText;
  lead?: LocalizedText;
}

export interface PageBlockSplit {
  heading: LocalizedText;
  body: LocalizedText;
  badge?: LocalizedText;
  imageUrl?: string;
  imagePosition?: "left" | "right";
  ctaText?: LocalizedText;
  ctaHref?: string;
}

export interface PageBlockFeatureItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  iconName?: string;
  badge?: string;
}

export interface PageBlockFeatures {
  sectionTitle?: LocalizedText;
  sectionSubtitle?: LocalizedText;
  items: PageBlockFeatureItem[];
  columns?: 2 | 3 | 4;
}

export interface PageBlockSurveyEmbed {
  surveyFormId: string;
  embedTitle?: LocalizedText;
  embedDescription?: LocalizedText;
}

export interface PageBlockStatItem {
  id: string;
  value: string;
  label: LocalizedText;
  helper?: string;
}

export interface PageBlockStats {
  sectionTitle?: LocalizedText;
  items: PageBlockStatItem[];
}

export interface PageBlockStepItem {
  id: string;
  stepNumber?: string;
  title: LocalizedText;
  description: LocalizedText;
  tag?: string;
}

export interface PageBlockSteps {
  sectionTitle?: LocalizedText;
  sectionSubtitle?: LocalizedText;
  items: PageBlockStepItem[];
}

export interface PageBlockTestimonialItem {
  id: string;
  quote: LocalizedText;
  author: string;
  role?: string;
}

export interface PageBlockTestimonials {
  sectionTitle?: LocalizedText;
  items: PageBlockTestimonialItem[];
}

export interface PageBlockFaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
}

export interface PageBlockFaq {
  sectionTitle?: LocalizedText;
  items: PageBlockFaqItem[];
}

export interface PageBlockCta {
  title: LocalizedText;
  subtitle?: LocalizedText;
  buttonText: LocalizedText;
  buttonHref: string;
}

export interface PageBlockMedia {
  mediaType: "image" | "code" | "video";
  url?: string;
  caption?: LocalizedText;
  codeLanguage?: string;
  codeSnippet?: string;
}

export interface PageBlockDivider {
  variant: "line" | "space" | "labeled";
  label?: LocalizedText;
}

export interface PageBlockColumnPane {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  ctaText?: LocalizedText;
  ctaHref?: string;
}

export interface PageBlockColumns {
  sectionTitle?: LocalizedText;
  columnsCount: 2 | 3;
  panes: PageBlockColumnPane[];
}

export interface PageBlockPricingTier {
  id: string;
  name: LocalizedText;
  price: string;
  period?: LocalizedText;
  description: LocalizedText;
  features: LocalizedText;
  ctaText?: LocalizedText;
  ctaHref?: string;
  highlighted?: boolean;
}

export interface PageBlockPricing {
  sectionTitle?: LocalizedText;
  sectionSubtitle?: LocalizedText;
  tiers: PageBlockPricingTier[];
}

export interface PageBlockTabItem {
  id: string;
  label: LocalizedText;
  heading: LocalizedText;
  body: LocalizedText;
}

export interface PageBlockTabs {
  sectionTitle?: LocalizedText;
  tabs: PageBlockTabItem[];
}

export interface PageBlockProgressItem {
  id: string;
  label: LocalizedText;
  percentage: number;
  note?: string;
}

export interface PageBlockProgress {
  sectionTitle?: LocalizedText;
  items: PageBlockProgressItem[];
}

export interface PageBlockBanner {
  tone: "info" | "success" | "warning" | "accent";
  badge?: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  actionText?: LocalizedText;
  actionHref?: string;
}

export interface PageBlock {
  id: string;
  kind: PageBlockKind;
  visible?: boolean;
  style?: PageBlockStyle;
  content:
    | PageBlockHero
    | PageBlockText
    | PageBlockSplit
    | PageBlockFeatures
    | PageBlockSurveyEmbed
    | PageBlockStats
    | PageBlockSteps
    | PageBlockTestimonials
    | PageBlockFaq
    | PageBlockCta
    | PageBlockMedia
    | PageBlockDivider
    | PageBlockColumns
    | PageBlockPricing
    | PageBlockTabs
    | PageBlockProgress
    | PageBlockBanner;
}

export interface HomePageLayoutSettings {
  uniqueId?: string;
  customHeroHeadline?: LocalizedText;
  customHeroSubtitle?: LocalizedText;
  customLocationBadge?: string;
  primaryCtaText?: LocalizedText;
  primaryCtaHref?: string;
  showBioCard: boolean;
  showFeaturedProjects: boolean;
  showLatestArticles: boolean;
  showWorkingNow: boolean;
  showGitHubActivity: boolean;
  showExploreCtas: boolean;
  sectionOrder: string[]; // e.g. ["hero", "articles", "working_now", "projects", "github", "bio"]
  additionalBlocks?: PageBlock[];
}

export type ExistingPageId =
  | "about"
  | "now"
  | "contact"
  | "projects"
  | "journal"
  | "knowledge"
  | "privacy"
  | "work";

export interface ExistingPageConfig {
  pageId: ExistingPageId;
  uniqueId: string; // e.g. "1001" or "13456"
  customTitle?: LocalizedText;
  customSubtitle?: LocalizedText;
  customBadge?: LocalizedText;
  blocksPosition?: "top" | "bottom";
  additionalBlocks: PageBlock[];
  updatedAt: string;
}

export interface CustomPageRecord {
  id: string; // Unique ID e.g. "1234" or "13456"
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  ogImage?: string;
  isSystemPage?: boolean;
  blocks: PageBlock[];
  status: "published" | "draft";
  updatedAt: string;
  createdAt: string;
}

export type PageTemplateId =
  | "blank"
  | "consulting-portal"
  | "product-launch"
  | "case-study"
  | "link-hub";

export interface PageTemplateDefinition {
  id: PageTemplateId;
  name: LocalizedText;
  description: LocalizedText;
}

export const PAGE_TEMPLATES: PageTemplateDefinition[] = [
  {
    id: "consulting-portal",
    name: { en: "Consulting & Inquiry Portal", ar: "بوابة استشارات واستبيان" },
    description: {
      en: "Hero banner, 3-column capability grid, process steps, and embedded inquiry survey.",
      ar: "ترويسة رئيسية، شبكة قدرات من 3 أعمدة، خطوات العمل، واستبيان مضمن.",
    },
  },
  {
    id: "product-launch",
    name: { en: "Product / Project Launch", ar: "إطلاق منتج أو مشروع" },
    description: {
      en: "Hero with dual CTAs, KPI metrics strip, split spotlight, FAQ, and CTA banner.",
      ar: "ترويسة بأزرار مزدوجة، شريط إحصائيات، قسم ثنائي، أسئلة شائعة، ودعوة للإجراء.",
    },
  },
  {
    id: "case-study",
    name: { en: "Technical Case Study", ar: "دراسة حالة هندسية" },
    description: {
      en: "Editorial header, architecture overview prose, code block, timeline steps, and outcomes.",
      ar: "مقدمة تحليلية، نص معماري، كتلة برمجية، خطوات التنفيذ، والنتائج.",
    },
  },
  {
    id: "link-hub",
    name: { en: "Minimal Bio & Quick Links", ar: "ملف تعريفي وروابط سريعة" },
    description: {
      en: "Compact centered hero, highlight features, testimonials, and contact CTA.",
      ar: "مقدمة مركزة، أبرز النقاط، اقتباسات، وزر تواصل مباشر.",
    },
  },
  {
    id: "blank",
    name: { en: "Blank Canvas", ar: "صفحة فارغة" },
    description: {
      en: "Start from a clean canvas with a single hero section and build block by block.",
      ar: "ابدأ من صفحة نظيفة بترويسة واحدة وأضف المكونات بحرية.",
    },
  },
];

const STORAGE_HOME_PAGE_KEY = "abdo_hub_home_page_config_v1";
const STORAGE_EXISTING_PAGES_KEY = "abdo_hub_existing_pages_config_v1";
const STORAGE_CUSTOM_PAGES_KEY = "abdo_hub_custom_pages_v1";

const memoryStore = new Map<string, string>();

function safeGetItem(key: string): string | null {
  try {
    if (typeof localStorage !== "undefined") {
      const val = localStorage.getItem(key);
      if (val !== null) return val;
    }
  } catch {
    // Ignore restricted storage
  }
  return memoryStore.get(key) || null;
}

function safeSetItem(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore restricted storage
  }
}

export const DEFAULT_HOME_PAGE_SETTINGS: HomePageLayoutSettings = {
  uniqueId: "1000",
  customHeroHeadline: {
    en: "Software Engineer & Industrial Automation Systems Architect",
    ar: "مهندس برمجيات ومعماري أنظمة أتمتة صناعية",
  },
  customHeroSubtitle: {
    en: "Building modular zero-backend web apps, engineering automation pipelines, and high-performance technical systems.",
    ar: "بناء تطبيقات ويب معيارية بدون خادم، خطوط أتمتة هندسية، وأنظمة تقنية عالية الأداء.",
  },
  customLocationBadge: "Egypt · Suefco",
  showBioCard: true,
  showFeaturedProjects: true,
  showLatestArticles: true,
  showWorkingNow: true,
  showGitHubActivity: true,
  showExploreCtas: true,
  sectionOrder: ["hero", "articles", "working_now", "projects", "github"],
  additionalBlocks: [],
};

export const DEFAULT_EXISTING_PAGE_CONFIGS: ExistingPageConfig[] = [
  {
    pageId: "about",
    uniqueId: "1001",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-29T10:00:00Z",
  },
  {
    pageId: "now",
    uniqueId: "1002",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-29T10:00:00Z",
  },
  {
    pageId: "contact",
    uniqueId: "1003",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-29T10:00:00Z",
  },
  {
    pageId: "projects",
    uniqueId: "1004",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-29T10:00:00Z",
  },
  {
    pageId: "journal",
    uniqueId: "1005",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-29T10:00:00Z",
  },
  {
    pageId: "knowledge",
    uniqueId: "1006",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-29T10:00:00Z",
  },
  {
    pageId: "privacy",
    uniqueId: "1007",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-30T00:00:00Z",
  },
  {
    pageId: "work",
    uniqueId: "1008",
    blocksPosition: "bottom",
    additionalBlocks: [],
    updatedAt: "2026-11-30T00:00:00Z",
  },
];

export const DEFAULT_SEED_CUSTOM_PAGES: CustomPageRecord[] = [
  {
    id: "1234",
    slug: "engineering-inquiry-1234",
    title: {
      en: "Engineering Inquiries & Feedback Portal",
      ar: "بوابة الاستفسارات الهندسية والملاحظات",
    },
    description: {
      en: "A dedicated modular portal for architecture inquiries, consulting requests, and community survey feedback.",
      ar: "بوابة معيارية مخصصة للاستفسارات المعمارية وطلبات الاستشارة واستبيانات المجتمع التقني.",
    },
    status: "published",
    createdAt: "2026-11-28T12:00:00Z",
    updatedAt: "2026-11-29T10:00:00Z",
    blocks: [
      {
        id: "b_hero_1234",
        kind: "hero",
        visible: true,
        style: { containerWidth: "default", surface: "default", padding: "normal", align: "center" },
        content: {
          badge: { en: "Portal ID: 1234", ar: "معرف الصفحة: 1234" },
          headline: {
            en: "Modular Engineering Portal & Inquiries",
            ar: "بوابة الهندسة المعيارية والاستفسارات",
          },
          subtitle: {
            en: "Connect directly regarding zero-backend architectures, GitHub integrations, or complete the quick inquiry survey below.",
            ar: "تواصل مباشرة بشأن المعماريات الخالية من الخوادم وتكاملات GitHub، أو أكمل استبيان الاستفسار أدناه.",
          },
          layout: "centered",
          primaryButtonText: { en: "Start Survey Below", ar: "بدء الاستبيان أدناه" },
          primaryButtonHref: "#survey_section",
          secondaryButtonText: { en: "Explore Projects", ar: "استعراض المشاريع" },
          secondaryButtonHref: "#(id?1004)",
        } as PageBlockHero,
      },
      {
        id: "b_features_1234",
        kind: "features",
        visible: true,
        style: { containerWidth: "default", surface: "default", padding: "normal" },
        content: {
          sectionTitle: { en: "Core Engineering Tenets", ar: "الركائز الهندسية الأساسية" },
          sectionSubtitle: {
            en: "Key capabilities across web systems and industrial infrastructure",
            ar: "أهم القدرات عبر أنظمة الويب والبنية التحتية",
          },
          columns: 3,
          items: [
            {
              id: "f1",
              title: { en: "Zero-Backend Autonomy", ar: "استقلالية تامة بدون خوادم" },
              description: {
                en: "Static hosting on GitHub Pages with encrypted in-browser data layers and REST sync.",
                ar: "استضافة كاملة على GitHub Pages مع طبقات بيانات مشفرة وتزامن حي.",
              },
              badge: "Architecture",
            },
            {
              id: "f2",
              title: { en: "Strict Schema Gates", ar: "بوابات تحقق صارمة للمخططات" },
              description: {
                en: "Deterministic JSON schema validation and PBKDF2 cryptography safeguarding admin controls.",
                ar: "تحقق دقيق من مخططات JSON وتشفير PBKDF2 لحماية صلاحيات الإدارة.",
              },
              badge: "Security",
            },
            {
              id: "f3",
              title: { en: "Real-Time Telemetry", ar: "مراقبة واتصال حي بالمنصات" },
              description: {
                en: "Continuous health checking across IndexedDB, GitHub API, and Google Drive.",
                ar: "فحص دوري مستمر لجاهزية IndexedDB وGitHub وGoogle Drive.",
              },
              badge: "Resilience",
            },
          ],
        } as PageBlockFeatures,
      },
      {
        id: "b_survey_1234",
        kind: "survey_embed",
        visible: true,
        style: { containerWidth: "narrow", surface: "card", padding: "normal" },
        content: {
          surveyFormId: "1234",
          embedTitle: { en: "Direct Feedback & Project Inquiry Survey", ar: "استبيان الآراء والاستفسار المباشر" },
          embedDescription: {
            en: "Fill out the fields below to submit a response directly into the workspace vault.",
            ar: "أدخل البيانات أدناه لتسجيل استجابتك مباشرة في مساحة الإدارة.",
          },
        } as PageBlockSurveyEmbed,
      },
    ],
  },
];

export function getHomePageLayoutSettings(): HomePageLayoutSettings {
  try {
    const raw = safeGetItem(STORAGE_HOME_PAGE_KEY);
    if (!raw) return DEFAULT_HOME_PAGE_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_HOME_PAGE_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_HOME_PAGE_SETTINGS;
  }
}

export function saveHomePageLayoutSettings(settings: HomePageLayoutSettings): HomePageLayoutSettings {
  safeSetItem(STORAGE_HOME_PAGE_KEY, JSON.stringify(settings));
  return settings;
}

export function listExistingPageConfigs(): ExistingPageConfig[] {
  try {
    const raw = safeGetItem(STORAGE_EXISTING_PAGES_KEY);
    if (!raw) return DEFAULT_EXISTING_PAGE_CONFIGS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_EXISTING_PAGE_CONFIGS;
    return DEFAULT_EXISTING_PAGE_CONFIGS.map((def) => {
      const found = parsed.find((x: ExistingPageConfig) => x.pageId === def.pageId);
      return found ? { ...def, ...found } : def;
    });
  } catch {
    return DEFAULT_EXISTING_PAGE_CONFIGS;
  }
}

export function getExistingPageConfig(pageId: ExistingPageId): ExistingPageConfig {
  const all = listExistingPageConfigs();
  return all.find((p) => p.pageId === pageId) || DEFAULT_EXISTING_PAGE_CONFIGS[0];
}

export function saveExistingPageConfig(config: ExistingPageConfig): ExistingPageConfig[] {
  const current = listExistingPageConfigs();
  const updated: ExistingPageConfig = {
    ...config,
    uniqueId: (config.uniqueId || "").trim() || "1001",
    updatedAt: new Date().toISOString(),
  };
  const next = current.map((item) => (item.pageId === updated.pageId ? updated : item));
  safeSetItem(STORAGE_EXISTING_PAGES_KEY, JSON.stringify(next));
  return next;
}

export function getExistingPageByUniqueId(idOrSlug: string): ExistingPageId | "home" | null {
  const clean = (idOrSlug || "").trim().toLowerCase().replace(/^\(id\?/, "").replace(/\)$/, "").replace(/^id\?/, "");
  if (!clean) return null;

  const homeSettings = getHomePageLayoutSettings();
  if ((homeSettings.uniqueId || "1000").toLowerCase() === clean) {
    return "home";
  }

  const existing = listExistingPageConfigs();
  const match = existing.find((p) => p.uniqueId.toLowerCase() === clean);
  return match ? match.pageId : null;
}

export function listCustomPages(): CustomPageRecord[] {
  try {
    const raw = safeGetItem(STORAGE_CUSTOM_PAGES_KEY);
    if (!raw) {
      safeSetItem(STORAGE_CUSTOM_PAGES_KEY, JSON.stringify(DEFAULT_SEED_CUSTOM_PAGES));
      return DEFAULT_SEED_CUSTOM_PAGES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SEED_CUSTOM_PAGES;
  } catch {
    return DEFAULT_SEED_CUSTOM_PAGES;
  }
}

export function saveCustomPage(page: CustomPageRecord): CustomPageRecord[] {
  const current = listCustomPages();
  const cleanId = (page.id || "").trim();
  const idx = current.findIndex((p) => p.id === cleanId || (page.slug && p.slug === page.slug));
  const updated: CustomPageRecord = {
    ...page,
    id: cleanId || String(Date.now()).slice(-5),
    updatedAt: new Date().toISOString(),
  };

  let next: CustomPageRecord[];
  if (idx >= 0) {
    next = [...current];
    next[idx] = updated;
  } else {
    next = [updated, ...current];
  }

  safeSetItem(STORAGE_CUSTOM_PAGES_KEY, JSON.stringify(next));
  return next;
}

export function deleteCustomPage(pageId: string): CustomPageRecord[] {
  const current = listCustomPages();
  const next = current.filter((p) => p.id !== pageId && p.slug !== pageId);
  safeSetItem(STORAGE_CUSTOM_PAGES_KEY, JSON.stringify(next));
  return next;
}

export function getCustomPageByIdOrSlug(idOrSlug: string): CustomPageRecord | null {
  const clean = (idOrSlug || "").trim().toLowerCase();
  if (!clean) return null;
  const pages = listCustomPages();
  return (
    pages.find(
      (p) =>
        p.id.toLowerCase() === clean ||
        p.slug.toLowerCase() === clean ||
        `id?${p.id.toLowerCase()}` === clean ||
        `(id?${p.id.toLowerCase()})` === clean
    ) || null
  );
}

export function createEmptyBlock(kind: PageBlockKind, defaultSurveyId = "1234"): PageBlock {
  const id = `b_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const defaultStyle: PageBlockStyle = {
    containerWidth: "default",
    surface: "default",
    padding: "normal",
    align: "start",
  };

  switch (kind) {
    case "hero":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, align: "center" },
        content: {
          badge: { en: "Section Spotlight", ar: "قسم مميز" },
          headline: { en: "Modular Section Headline", ar: "عنوان القسم المعياري" },
          subtitle: {
            en: "Clear value proposition and technical summary tailored for visitors.",
            ar: "عرض واضح للقيمة والملخص التقني المصمم للزوار.",
          },
          layout: "centered",
          primaryButtonText: { en: "Explore Work", ar: "استعراض الأعمال" },
          primaryButtonHref: "#(id?1004)",
          secondaryButtonText: { en: "Get in Touch", ar: "تواصل معي" },
          secondaryButtonHref: "#(id?1003)",
        } as PageBlockHero,
      };

    case "text":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, surface: "card" },
        content: {
          lead: { en: "Architectural Overview & Engineering Principles", ar: "نظرة معمارية ومبادئ هندسية" },
          body: {
            en: "Designed for high resilience, deterministic schemas, and autonomous static publishing.",
            ar: "مصمم لتحقيق أعلى درجات الاستقرار والموثوقية والنشر المستقل.",
          },
        } as PageBlockText,
      };

    case "split":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, surface: "card" },
        content: {
          badge: { en: "Deep Dive", ar: "نظرة متعمقة" },
          heading: { en: "Automated Pipeline & Visual Telemetry", ar: "خطوط الأتمتة والمراقبة المرئية" },
          body: {
            en: "Combine rich editorial prose with high-clarity visual diagrams, live benchmarks, or architecture screenshots.",
            ar: "اجمع بين النصوص التحريرية الدقيقة والرسوم التوضيحية أو لقطات المعمارية.",
          },
          imageUrl: "/og-cover.jpg",
          imagePosition: "right",
          ctaText: { en: "Read Case Study", ar: "اقرأ دراسة الحالة" },
          ctaHref: "#(id?1005)",
        } as PageBlockSplit,
      };

    case "features":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          sectionTitle: { en: "Core Platform Capabilities", ar: "القدرات الأساسية للمنصة" },
          sectionSubtitle: {
            en: "Modular building blocks engineered for reliability and speed.",
            ar: "مكونات معيارية مصممة للاعتمادية والسرعة.",
          },
          columns: 3,
          items: [
            {
              id: `f_${Date.now()}_1`,
              title: { en: "Zero-Backend", ar: "بدون خادم" },
              description: { en: "Pure client-side orchestration with GitHub sync.", ar: "تنسيق كامل في المتصفح مع مزامنة GitHub." },
              badge: "Core",
            },
            {
              id: `f_${Date.now()}_2`,
              title: { en: "Encrypted Vault", ar: "خزنة مشفرة" },
              description: { en: "PBKDF2 & AES-GCM-256 token protection.", ar: "حماية المفاتيح بتشفير PBKDF2 و AES-GCM." },
              badge: "Security",
            },
            {
              id: `f_${Date.now()}_3`,
              title: { en: "Bilingual RTL/LTR", ar: "دعم ثنائي اللغة" },
              description: { en: "Full English and Arabic editorial fidelity.", ar: "دعم متكامل للعربية والإنجليزية." },
              badge: "UX",
            },
          ],
        } as PageBlockFeatures,
      };

    case "stats":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          sectionTitle: { en: "Key Engineering Metrics", ar: "مؤشرات الأداء الهندسية" },
          items: [
            { id: `s_${Date.now()}_1`, value: "99.9%", label: { en: "Availability", ar: "الجاهزية" }, helper: "Static Edge" },
            { id: `s_${Date.now()}_2`, value: "< 50ms", label: { en: "Route Parse", ar: "سرعة التوجيه" }, helper: "Client SPA" },
            { id: `s_${Date.now()}_3`, value: "100%", label: { en: "Schema Safe", ar: "توافق المخطط" }, helper: "Strict TS" },
            { id: `s_${Date.now()}_4`, value: "12+", label: { en: "Block & Field Types", ar: "أنواع المكونات" }, helper: "Modular Studio" },
          ],
        } as PageBlockStats,
      };

    case "steps":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          sectionTitle: { en: "Execution Workflow", ar: "مسار التنفيذ" },
          sectionSubtitle: { en: "From architecture specification to verified deployment.", ar: "من توصيف المعمارية إلى النشر المتحقق منه." },
          items: [
            {
              id: `st_${Date.now()}_1`,
              stepNumber: "01",
              title: { en: "Architecture & Schema Design", ar: "تصميم المعمارية والمخطط" },
              description: { en: "Define typed contracts, storage layers, and edge constraints.", ar: "تحديد العقود البرمجية وطبقات التخزين." },
              tag: "Phase 1",
            },
            {
              id: `st_${Date.now()}_2`,
              stepNumber: "02",
              title: { en: "Modular Implementation", ar: "البناء المعياري" },
              description: { en: "Assemble focused components with deterministic unit tests.", ar: "بناء المكونات مع اختبارات وحدة حتمية." },
              tag: "Phase 2",
            },
            {
              id: `st_${Date.now()}_3`,
              stepNumber: "03",
              title: { en: "Verification & Release", ar: "التحقق والنشر" },
              description: { en: "Commit verified snapshots directly to GitHub Pages.", ar: "اعتماد النسخ ونشرها مباشرة." },
              tag: "Phase 3",
            },
          ],
        } as PageBlockSteps,
      };

    case "testimonials":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          sectionTitle: { en: "Engineering Endorsements", ar: "آراء وشهادات هندسية" },
          items: [
            {
              id: `t_${Date.now()}_1`,
              quote: {
                en: "The modular zero-backend workflow reduced deployment overhead while keeping full editorial control.",
                ar: "ساهم سير العمل المعياري في تقليل تعقيد النشر مع الحفاظ على تحكم تحريري كامل.",
              },
              author: "Tariq Mansour",
              role: "Systems Architect, Industrial Automation",
            },
            {
              id: `t_${Date.now()}_2`,
              quote: {
                en: "Clean bilingual RTL/LTR execution and instant client-side search across technical archives.",
                ar: "تنفيذ متقن للغتين العربية والإنجليزية وبحث فوري عبر الأرشيف التقني.",
              },
              author: "Nadia El-Sayed",
              role: "Staff Frontend Engineer",
            },
          ],
        } as PageBlockTestimonials,
      };

    case "faq":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, containerWidth: "narrow" },
        content: {
          sectionTitle: { en: "Frequently Asked Questions", ar: "الأسئلة الشائعة" },
          items: [
            {
              id: `q_${Date.now()}_1`,
              question: { en: "How does the zero-backend architecture work?", ar: "كيف تعمل المعمارية بدون خادم؟" },
              answer: {
                en: "Data is stored safely in client-side IndexedDB and synced directly to GitHub REST API.",
                ar: "يتم حفظ البيانات بأمان في المتصفح وتزامنها مع GitHub API.",
              },
            },
            {
              id: `q_${Date.now()}_2`,
              question: { en: "How do unique page IDs like id?13456 work?", ar: "كيف تعمل الروابط بالمعرفات الفريدة مثل id?13456؟" },
              answer: {
                en: "Every custom page, existing page, and survey has a customizable unique ID accessible directly via #(id?13456).",
                ar: "كل صفحة مخصصة أو قائمة أو استبيان يمتلك معرفاً فريداً يمكن فتحه مباشرة عبر #(id?13456).",
              },
            },
          ],
        } as PageBlockFaq,
      };

    case "cta":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, surface: "accent", align: "center" },
        content: {
          title: { en: "Ready to Collaborate?", ar: "هل أنت مستعد للتعاون التقني؟" },
          subtitle: {
            en: "Get in touch or review my latest engineering journals.",
            ar: "تواصل معي أو اطلع على أحدث المقالات الهندسية.",
          },
          buttonText: { en: "Explore Projects", ar: "استعراض المشاريع" },
          buttonHref: "#(id?1004)",
        } as PageBlockCta,
      };

    case "media":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, surface: "card" },
        content: {
          mediaType: "code",
          codeLanguage: "typescript",
          codeSnippet: `export function resolvePageUrl(id: string) {\n  return \`#(id?\${id})\`;\n}`,
          caption: { en: "Sample TypeScript implementation", ar: "نموذج كود TypeScript" },
        } as PageBlockMedia,
      };

    case "survey_embed":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, containerWidth: "narrow", surface: "card" },
        content: {
          surveyFormId: defaultSurveyId,
          embedTitle: { en: "Direct Feedback Form", ar: "نموذج الملاحظات المباشر" },
          embedDescription: { en: "Complete this survey directly.", ar: "أكمل هذا الاستبيان مباشرة." },
        } as PageBlockSurveyEmbed,
      };

    case "divider":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, padding: "compact" },
        content: {
          variant: "labeled",
          label: { en: "Section Break", ar: "فاصل قسم" },
        } as PageBlockDivider,
      };

    case "columns":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          sectionTitle: { en: "Multi-Column Layout", ar: "تخطيط متعدد الأعمدة" },
          columnsCount: 2,
          panes: [
            {
              id: `col_${Date.now()}_1`,
              title: { en: "System Architecture", ar: "معمارية النظام" },
              body: {
                en: "Modular static rendering paired with local encrypted persistence.",
                ar: "عرض ساكن معياري مع تخزين محلي مشفر.",
              },
              ctaText: { en: "View Projects", ar: "عرض المشاريع" },
              ctaHref: "#(id?1004)",
            },
            {
              id: `col_${Date.now()}_2`,
              title: { en: "GitHub Sync & Releases", ar: "مزامنة GitHub والإصدارات" },
              body: {
                en: "Direct REST commits and automated semantic release notes.",
                ar: "تعديلات مباشرة مع توليد تلقائي لملاحظات الإصدار.",
              },
              ctaText: { en: "GitHub Hub", ar: "بيانات GitHub" },
              ctaHref: "#(id?1009)",
            },
          ],
        } as PageBlockColumns,
      };

    case "pricing":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          sectionTitle: { en: "Engagement Tiers", ar: "باقات التعاون والخدمات" },
          sectionSubtitle: {
            en: "Flexible collaboration models for technical builds and audits.",
            ar: "خيارات مرنة للتعاون الهندسي والاستشارات.",
          },
          tiers: [
            {
              id: `pr_${Date.now()}_1`,
              name: { en: "Architecture Audit", ar: "مراجعة معمارية" },
              price: "$490",
              period: { en: "one-time", ar: "مرة واحدة" },
              description: { en: "Deep review of frontend/API bottlenecks and SEO.", ar: "فحص شامل للأداء وSEO والبنية." },
              features: {
                en: "Codebase audit\nPerformance report\nSEO & Schema checklist",
                ar: "فحص الكود\nتقرير الأداء\nقائمة تحسين محركات البحث",
              },
              ctaText: { en: "Request Audit", ar: "طلب مراجعة" },
              ctaHref: "#(id?1003)",
            },
            {
              id: `pr_${Date.now()}_2`,
              name: { en: "Full System Build", ar: "بناء نظام متكامل" },
              price: "$1,850",
              period: { en: "milestone", ar: "لكل مرحلة" },
              description: { en: "End-to-end delivery with TypeScript & CI/CD.", ar: "تسليم متكامل مع TypeScript والنشر." },
              features: {
                en: "Custom UI & RTL support\nGitHub automation\nFull test suite",
                ar: "واجهة مخصصة ودعم العربية\nأتمتة GitHub\nاختبارات كاملة",
              },
              ctaText: { en: "Start Project", ar: "ابدأ مشروعك" },
              ctaHref: "#(id?1003)",
              highlighted: true,
            },
          ],
        } as PageBlockPricing,
      };

    case "tabs":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, surface: "card" },
        content: {
          sectionTitle: { en: "Interactive Technical Tabs", ar: "تبويبات تقنية تفاعلية" },
          tabs: [
            {
              id: `tb_${Date.now()}_1`,
              label: { en: "Overview", ar: "نظرة عامة" },
              heading: { en: "Client-First Orchestration", ar: "تنسيق أولي من المتصفح" },
              body: {
                en: "Runs seamlessly as a static bundle with resilient local storage and optional repository sync.",
                ar: "يعمل بسلاسة كتطبيق ساكن مع تخزين محلي ومزامنة اختيارية.",
              },
            },
            {
              id: `tb_${Date.now()}_2`,
              label: { en: "Security", ar: "الأمان" },
              heading: { en: "AES-GCM-256 & PBKDF2 Vault", ar: "تشفير AES-GCM-256" },
              body: {
                en: "Sensitive credentials never persist as plaintext and unlock strictly inside runtime memory.",
                ar: "لا تُحفظ الرموز الحساسة أبداً كنص صريح ويتم فكها في الذاكرة فقط.",
              },
            },
          ],
        } as PageBlockTabs,
      };

    case "progress":
      return {
        id,
        kind,
        visible: true,
        style: { ...defaultStyle, surface: "card" },
        content: {
          sectionTitle: { en: "Core Stack Proficiency", ar: "إتقان المهارات والتقنيات" },
          items: [
            { id: `pg_${Date.now()}_1`, label: { en: "TypeScript & React Architecture", ar: "هندسة TypeScript و React" }, percentage: 95, note: "Production Systems" },
            { id: `pg_${Date.now()}_2`, label: { en: "Automation & Control Engineering", ar: "الأتمتة وهندسة التحكم" }, percentage: 90, note: "PLC & Telemetry" },
            { id: `pg_${Date.now()}_3`, label: { en: "Technical SEO & Agentic AI", ar: "تحسين البحث وفهرسة AI" }, percentage: 92, note: "Schema & llms.txt" },
          ],
        } as PageBlockProgress,
      };

    case "banner":
      return {
        id,
        kind,
        visible: true,
        style: defaultStyle,
        content: {
          tone: "accent",
          badge: { en: "Announcement", ar: "إعلان مهم" },
          title: { en: "Open for Q4 Engineering & Automation Commissions", ar: "متاح لاستشارات ومشاريع الهندسة والأتمتة" },
          body: {
            en: "Available for system architecture reviews, React tooling, and bilingual digital platforms.",
            ar: "متاح لمراجعة المعمارية، بناء أدوات React، وتطوير المنصات ثنائية اللغة.",
          },
          actionText: { en: "Get in Touch", ar: "تواصل الآن" },
          actionHref: "#(id?1003)",
        } as PageBlockBanner,
      };
  }
}

export function duplicatePageBlock(block: PageBlock): PageBlock {
  const cloned = JSON.parse(JSON.stringify(block)) as PageBlock;
  cloned.id = `b_${block.kind}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  return cloned;
}

export interface BlockHistoryState {
  past: PageBlock[][];
  present: PageBlock[];
  future: PageBlock[][];
}

export function createBlockHistory(initial: PageBlock[]): BlockHistoryState {
  return {
    past: [],
    present: JSON.parse(JSON.stringify(initial)) as PageBlock[],
    future: [],
  };
}

export function pushBlockHistory(
  history: BlockHistoryState,
  nextBlocks: PageBlock[],
  maxDepth = 30
): BlockHistoryState {
  const clonedNext = JSON.parse(JSON.stringify(nextBlocks)) as PageBlock[];
  return {
    past: [...history.past.slice(-(maxDepth - 1)), history.present],
    present: clonedNext,
    future: [],
  };
}

export function undoBlockHistory(history: BlockHistoryState): BlockHistoryState {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoBlockHistory(history: BlockHistoryState): BlockHistoryState {
  if (history.future.length === 0) return history;
  const [next, ...restFuture] = history.future;
  return {
    past: [...history.past, history.present],
    present: next,
    future: restFuture,
  };
}

export function copyBlockVisualStyle(block: PageBlock): PageBlockStyle {
  const st = block.style ? { ...block.style } : {};
  delete st.anchorId;
  delete st.cssId;
  return JSON.parse(JSON.stringify(st)) as PageBlockStyle;
}

export function applyBlockVisualStyle(
  block: PageBlock,
  copiedStyle: PageBlockStyle
): PageBlock {
  return {
    ...block,
    style: {
      ...copiedStyle,
      anchorId: block.style?.anchorId,
      cssId: block.style?.cssId,
    },
  };
}

export function reorderBlocksByDrag(
  blocks: PageBlock[],
  sourceIndex: number,
  targetIndex: number
): PageBlock[] {
  if (
    sourceIndex < 0 ||
    targetIndex < 0 ||
    sourceIndex >= blocks.length ||
    targetIndex >= blocks.length ||
    sourceIndex === targetIndex
  ) {
    return blocks;
  }
  const next = [...blocks];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function insertBlockAtIndex(
  blocks: PageBlock[],
  newBlock: PageBlock,
  index: number
): PageBlock[] {
  const safeIdx = Math.max(0, Math.min(blocks.length, index));
  const next = [...blocks];
  next.splice(safeIdx, 0, newBlock);
  return next;
}

export function createPageFromTemplate(
  templateId: PageTemplateId,
  newId: string,
  defaultSurveyId = "1234"
): CustomPageRecord {
  const now = new Date().toISOString();
  let blocks: PageBlock[] = [];
  let title = { en: `Modular Page #${newId}`, ar: `صفحة معيارية #${newId}` };
  let description = {
    en: "Custom modular page built in the visual Page Studio.",
    ar: "صفحة معيارية مخصصة مبنية في استوديو الصفحات.",
  };

  switch (templateId) {
    case "consulting-portal":
      title = { en: `Consulting Portal #${newId}`, ar: `بوابة الاستشارات #${newId}` };
      blocks = [
        createEmptyBlock("hero", defaultSurveyId),
        createEmptyBlock("features", defaultSurveyId),
        createEmptyBlock("steps", defaultSurveyId),
        createEmptyBlock("survey_embed", defaultSurveyId),
      ];
      break;
    case "product-launch":
      title = { en: `Product Launch #${newId}`, ar: `إطلاق المشروع #${newId}` };
      blocks = [
        createEmptyBlock("hero", defaultSurveyId),
        createEmptyBlock("stats", defaultSurveyId),
        createEmptyBlock("split", defaultSurveyId),
        createEmptyBlock("faq", defaultSurveyId),
        createEmptyBlock("cta", defaultSurveyId),
      ];
      break;
    case "case-study":
      title = { en: `Technical Case Study #${newId}`, ar: `دراسة حالة هندسية #${newId}` };
      blocks = [
        createEmptyBlock("hero", defaultSurveyId),
        createEmptyBlock("text", defaultSurveyId),
        createEmptyBlock("media", defaultSurveyId),
        createEmptyBlock("steps", defaultSurveyId),
        createEmptyBlock("stats", defaultSurveyId),
      ];
      break;
    case "link-hub":
      title = { en: `Quick Hub & Links #${newId}`, ar: `الروابط السريعة #${newId}` };
      blocks = [
        createEmptyBlock("hero", defaultSurveyId),
        createEmptyBlock("features", defaultSurveyId),
        createEmptyBlock("testimonials", defaultSurveyId),
        createEmptyBlock("cta", defaultSurveyId),
      ];
      break;
    case "blank":
    default:
      blocks = [createEmptyBlock("hero", defaultSurveyId)];
      break;
  }

  return {
    id: newId,
    slug: `page-${newId}`,
    title,
    description,
    status: "published",
    createdAt: now,
    updatedAt: now,
    blocks,
  };
}
