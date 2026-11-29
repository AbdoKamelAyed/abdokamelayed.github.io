import type { LocalizedText } from "../types/hub";

export type PageBlockKind =
  | "hero"
  | "text"
  | "features"
  | "survey_embed"
  | "stats"
  | "faq"
  | "cta"
  | "media";

export interface PageBlockHero {
  headline: LocalizedText;
  subtitle: LocalizedText;
  badge?: LocalizedText;
  primaryButtonText?: LocalizedText;
  primaryButtonHref?: string;
  secondaryButtonText?: LocalizedText;
  secondaryButtonHref?: string;
}

export interface PageBlockText {
  body: LocalizedText;
  lead?: LocalizedText;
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
  items: PageBlockStatItem[];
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

export interface PageBlock {
  id: string;
  kind: PageBlockKind;
  visible?: boolean;
  content:
    | PageBlockHero
    | PageBlockText
    | PageBlockFeatures
    | PageBlockSurveyEmbed
    | PageBlockStats
    | PageBlockFaq
    | PageBlockCta
    | PageBlockMedia;
}

export interface HomePageLayoutSettings {
  customHeroHeadline?: LocalizedText;
  customHeroSubtitle?: LocalizedText;
  customLocationBadge?: string;
  showBioCard: boolean;
  showFeaturedProjects: boolean;
  showLatestArticles: boolean;
  showWorkingNow: boolean;
  showGitHubActivity: boolean;
  showExploreCtas: boolean;
  sectionOrder: string[]; // e.g. ["hero", "articles", "working_now", "projects", "github", "bio"]
  additionalBlocks?: PageBlock[];
}

export interface CustomPageRecord {
  id: string; // Unique ID e.g. "1234" or "landing-page"
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  isSystemPage?: boolean;
  blocks: PageBlock[];
  status: "published" | "draft";
  updatedAt: string;
  createdAt: string;
}

const STORAGE_HOME_PAGE_KEY = "abdo_hub_home_page_config_v1";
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
          primaryButtonText: { en: "Start Survey Below", ar: "بدء الاستبيان أدناه" },
          primaryButtonHref: "#survey_section",
          secondaryButtonText: { en: "Explore Projects", ar: "استعراض المشاريع" },
          secondaryButtonHref: "#/projects",
        } as PageBlockHero,
      },
      {
        id: "b_features_1234",
        kind: "features",
        visible: true,
        content: {
          sectionTitle: { en: "Core Engineering Tenets", ar: "الركائز الهندسية الأساسية" },
          sectionSubtitle: { en: "Key capabilities across web systems and industrial infrastructure", ar: "أهم القدرات عبر أنظمة الويب والبنية التحتية" },
          columns: 3,
          items: [
            {
              id: "f1",
              title: { en: "Zero-Backend Autonomy", ar: "استقلالية تامة بدون خوادم" },
              description: { en: "Static hosting on GitHub Pages with encrypted in-browser data layers and REST sync.", ar: "استضافة كاملة على GitHub Pages مع طبقات بيانات مشفرة وتزامن حي." },
              badge: "Architecture",
            },
            {
              id: "f2",
              title: { en: "Strict Schema Gates", ar: "بوابات تحقق صارمة للمخططات" },
              description: { en: "Deterministic JSON schema validation and PBKDF2 cryptography safeguarding admin controls.", ar: "تحقق دقيق من مخططات JSON وتشفير PBKDF2 لحماية صلاحيات الإدارة." },
              badge: "Security",
            },
            {
              id: "f3",
              title: { en: "Real-Time Telemetry", ar: "مراقبة واتصال حي بالمنصات" },
              description: { en: "Continuous health checking across IndexedDB, GitHub API, and Google Drive.", ar: "فحص دوري مستمر لجاهزية IndexedDB وGitHub وGoogle Drive." },
              badge: "Resilience",
            },
          ],
        } as PageBlockFeatures,
      },
      {
        id: "b_survey_1234",
        kind: "survey_embed",
        visible: true,
        content: {
          surveyFormId: "1234",
          embedTitle: { en: "Direct Feedback & Project Inquiry Survey", ar: "استبيان الآراء والاستفسار المباشر" },
          embedDescription: { en: "Fill out the fields below to submit a response directly into the workspace vault.", ar: "أدخل البيانات أدناه لتسجيل استجابتك مباشرة في مساحة الإدارة." },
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
    id: cleanId || String(Date.now()).slice(-4),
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
