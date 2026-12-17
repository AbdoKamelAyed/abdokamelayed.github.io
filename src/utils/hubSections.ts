import type {
  ArticleRecord,
  HubCuratedSection,
  HubSubGenre,
  JournalIssueRecord,
  KnowledgeEntry,
  Lang,
  MediaAssetRecord,
  ProjectRecord,
} from "../types/hub";
import { deterministicShortId } from "./shortUrlEngine";

export interface CuratedSectionMeta {
  id: HubCuratedSection;
  code: "TEK" | "LETRA" | "CREA" | "GENR";
  shortId: string;
  title: { en: string; ar: string };
  tagline: { en: string; ar: string };
  description: { en: string; ar: string };
  subGenres: {
    id: HubSubGenre;
    en: string;
    ar: string;
  }[];
}

export const HUB_CURATED_SECTIONS: Record<HubCuratedSection, CuratedSectionMeta> = {
  tek: {
    id: "tek",
    code: "TEK",
    shortId: "1011",
    title: { en: "TEK — Tech, Math, Physics & GitHub", ar: "TEK — التقنية والرياضيات والفيزياء وGitHub" },
    tagline: { en: "Systems, Code, Theorems & Telemetry", ar: "الأنظمة والبرمجيات والنظريات والقياس" },
    description: {
      en: "Live GitHub repository intelligence, software engineering monographs, mathematics notes, and physics explorations.",
      ar: "حالة ومقاييس GitHub المباشرة، دراسات هندسة البرمجيات، ملاحظات الرياضيات، وأبحاث الفيزياء.",
    },
    subGenres: [
      { id: "github", en: "GitHub Status", ar: "حالة GitHub" },
      { id: "tech", en: "Technology", ar: "التقنية والبرمجة" },
      { id: "math", en: "Mathematics", ar: "الرياضيات" },
      { id: "physics", en: "Physics", ar: "الفيزياء" },
    ],
  },
  letra: {
    id: "letra",
    code: "LETRA",
    shortId: "1012",
    title: { en: "LETRA — Arabic & English Literature", ar: "LETRA — الأدب العربي والإنجليزي" },
    tagline: { en: "Poems, Novels & Short Stories", ar: "القصائد والروايات والقصص القصيرة" },
    description: {
      en: "Bilingual creative writing across English and Arabic poetry, serialized novels, and literary short fiction.",
      ar: "كتابات أدبية ثنائية اللغة تشمل القصائد العربية والإنجليزية، فصول الروايات، والقصص القصيرة.",
    },
    subGenres: [
      { id: "poem", en: "Poems", ar: "قصائد" },
      { id: "novel", en: "Novels", ar: "روايات" },
      { id: "story", en: "Stories", ar: "قصص" },
    ],
  },
  crea: {
    id: "crea",
    code: "CREA",
    shortId: "1013",
    title: { en: "CREA — Photography, Photos & Designs", ar: "CREA — التصوير والصور والتصاميم" },
    tagline: { en: "Visual Frames, Lenses & Graphic Direction", ar: "اللقطات الفوتوغرافية والأعمال البصرية والتصاميم" },
    description: {
      en: "Curated photography galleries, visual studies, and graphic design showcases with interactive frame inspection sliders.",
      ar: "معارض التصوير الفوتوغرافي، الدراسات البصرية، والتصاميم الإبداعية مع شرائح مقارنة وعرض تفاعلية.",
    },
    subGenres: [
      { id: "photography", en: "Photography", ar: "تصوير فوتوغرافي" },
      { id: "photo", en: "Photos", ar: "صور مختارة" },
      { id: "design", en: "Designs", ar: "تصاميم" },
    ],
  },
  genr: {
    id: "genr",
    code: "GENR",
    shortId: "1014",
    title: { en: "GENR — General Archive & Essays", ar: "GENR — القسم العام والمقالات المتنوعة" },
    tagline: { en: "General Reflections, Logs & Open Notes", ar: "تأملات عامة، يوميات، ومنشورات مفتوحة" },
    description: {
      en: "General essays, miscellaneous logs, cross-domain notes, and standalone archive publications.",
      ar: "المقالات العامة، السجلات المتنوعة، والمنشورات التي لا تتبع تصنيفاً متخصصاً آخر.",
    },
    subGenres: [{ id: "general", en: "General", ar: "عام" }],
  },
};

export const HUB_CURATED_SECTION_ORDER: HubCuratedSection[] = ["tek", "letra", "crea", "genr"];

export function getCuratedSectionLabel(section: HubCuratedSection, lang: Lang): string {
  return HUB_CURATED_SECTIONS[section]?.title[lang] || section.toUpperCase();
}

export function getSubGenresForSection(section: HubCuratedSection): CuratedSectionMeta["subGenres"] {
  return HUB_CURATED_SECTIONS[section]?.subGenres || HUB_CURATED_SECTIONS.genr.subGenres;
}

const TEK_KEYWORDS = [
  "github",
  "tech",
  "typescript",
  "react",
  "software",
  "architecture",
  "pipeline",
  "ci",
  "devops",
  "system",
  "algorithm",
  "code",
  "engineering",
  "math",
  "mathematics",
  "calculus",
  "algebra",
  "theorem",
  "physics",
  "quantum",
  "mechanics",
  "relativity",
  "thermodynamics",
  "technical-notes",
  "development-logs",
];

const MATH_KEYWORDS = ["math", "mathematics", "algebra", "calculus", "geometry", "theorem", "eigen", "matrix", "رياضيات"];
const PHYSICS_KEYWORDS = ["physics", "quantum", "mechanics", "lagrangian", "relativity", "optics", "electromagnetism", "فيزياء"];
const GITHUB_KEYWORDS = ["github", "git", "actions", "pages", "repository", "graphql", "rest"];

const LETRA_POEM_KEYWORDS = ["poem", "poetry", "verse", "قصيدة", "شعر", "ديوان"];
const LETRA_NOVEL_KEYWORDS = ["novel", "chapter", "fiction-book", "رواية", "فصل"];
const LETRA_STORY_KEYWORDS = ["story", "stories", "short-story", "narrative", "tale", "قصة", "حكاية"];

const CREA_PHOTO_KEYWORDS = ["photography", "photo", "camera", "lens", "portrait", "landscape", "gallery", "تصوير", "صورة"];
const CREA_DESIGN_KEYWORDS = ["design", "ui", "ux", "graphic", "poster", "typography", "branding", "artwork", "تصميم", "بصري"];

function buildSearchBag(parts: (string | undefined | null)[]): string {
  return parts
    .filter((p): p is string => Boolean(p && typeof p === "string"))
    .join(" ")
    .toLowerCase();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasAnyKeyword(bag: string, list: string[]): boolean {
  return list.some((kw) => {
    const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(kw)}($|[^\\p{L}\\p{N}])`, "iu");
    return pattern.test(bag);
  });
}

export function classifyArticleSubGenre(article: Pick<ArticleRecord, "hubSection" | "subGenre" | "type" | "categories" | "tags" | "slug" | "title">): HubSubGenre {
  if (article.subGenre) {
    return article.subGenre as HubSubGenre;
  }
  const bag = buildSearchBag([
    article.type,
    article.slug,
    typeof article.title === "string" ? article.title : `${article.title?.en || ""} ${article.title?.ar || ""}`,
    ...(article.categories || []),
    ...(article.tags || []),
  ]);

  if (hasAnyKeyword(bag, LETRA_POEM_KEYWORDS)) return "poem";
  if (hasAnyKeyword(bag, LETRA_NOVEL_KEYWORDS)) return "novel";
  if (hasAnyKeyword(bag, LETRA_STORY_KEYWORDS)) return "story";
  if (hasAnyKeyword(bag, CREA_PHOTO_KEYWORDS)) return "photography";
  if (hasAnyKeyword(bag, CREA_DESIGN_KEYWORDS)) return "design";
  if (hasAnyKeyword(bag, PHYSICS_KEYWORDS)) return "physics";
  if (hasAnyKeyword(bag, MATH_KEYWORDS)) return "math";
  if (hasAnyKeyword(bag, GITHUB_KEYWORDS)) return "github";
  if (hasAnyKeyword(bag, TEK_KEYWORDS)) return "tech";
  return "general";
}

export function classifyArticleSection(
  article: Pick<ArticleRecord, "hubSection" | "subGenre" | "type" | "categories" | "tags" | "slug" | "title">
): HubCuratedSection {
  if (article.hubSection && ["tek", "letra", "crea", "genr"].includes(article.hubSection)) {
    return article.hubSection;
  }
  const sub = classifyArticleSubGenre(article);
  if (sub === "poem" || sub === "novel" || sub === "story") return "letra";
  if (sub === "photography" || sub === "photo" || sub === "design") return "crea";
  if (sub === "github" || sub === "tech" || sub === "math" || sub === "physics") return "tek";
  return "genr";
}

export function inferLiteratureLanguage(
  article: Pick<ArticleRecord, "literatureLang" | "title" | "content" | "tags">
): "en" | "ar" | "bilingual" {
  if (article.literatureLang) return article.literatureLang;
  const enContent = typeof article.content === "string" ? article.content : article.content?.en || "";
  const arContent = typeof article.content === "string" ? "" : article.content?.ar || "";
  const enTitle = typeof article.title === "string" ? article.title : article.title?.en || "";
  const arTitle = typeof article.title === "string" ? "" : article.title?.ar || "";
  const hasArabicChars = /[\u0600-\u06FF]{4,}/.test(`${arTitle} ${arContent}`);
  const hasLatinChars = /[A-Za-z]{4,}/.test(`${enTitle} ${enContent}`);
  if (hasArabicChars && hasLatinChars && enContent !== arContent) return "bilingual";
  if (hasArabicChars) return "ar";
  return "en";
}

export function classifyMediaSubGenre(
  asset: Pick<MediaAssetRecord, "hubSection" | "subGenre" | "mediaType" | "tags" | "title" | "fileName">
): HubSubGenre {
  if (asset.subGenre) return asset.subGenre as HubSubGenre;
  const bag = buildSearchBag([
    asset.fileName,
    typeof asset.title === "string" ? asset.title : `${asset.title?.en || ""} ${asset.title?.ar || ""}`,
    ...(asset.tags || []),
  ]);
  if (hasAnyKeyword(bag, CREA_DESIGN_KEYWORDS)) return "design";
  if (asset.mediaType === "image" || hasAnyKeyword(bag, CREA_PHOTO_KEYWORDS)) return "photography";
  if (asset.mediaType === "code" || hasAnyKeyword(bag, TEK_KEYWORDS)) return "tech";
  return "general";
}

export function classifyMediaSection(
  asset: Pick<MediaAssetRecord, "hubSection" | "subGenre" | "mediaType" | "tags" | "title" | "fileName">
): HubCuratedSection {
  if (asset.hubSection && ["tek", "letra", "crea", "genr"].includes(asset.hubSection)) {
    return asset.hubSection;
  }
  const sub = classifyMediaSubGenre(asset);
  if (sub === "photography" || sub === "photo" || sub === "design") return "crea";
  if (sub === "github" || sub === "tech" || sub === "math" || sub === "physics") return "tek";
  if (sub === "poem" || sub === "novel" || sub === "story") return "letra";
  return "genr";
}

export function classifyProjectSection(
  project: Pick<ProjectRecord, "hubSection" | "category" | "techStack" | "name">
): HubCuratedSection {
  if (project.hubSection && ["tek", "letra", "crea", "genr"].includes(project.hubSection)) {
    return project.hubSection;
  }
  const bag = buildSearchBag([
    project.category,
    typeof project.name === "string" ? project.name : `${project.name?.en || ""} ${project.name?.ar || ""}`,
    ...(project.techStack || []),
  ]);
  if (hasAnyKeyword(bag, CREA_DESIGN_KEYWORDS) || hasAnyKeyword(bag, CREA_PHOTO_KEYWORDS)) return "crea";
  if (hasAnyKeyword(bag, TEK_KEYWORDS) || (project.techStack || []).length > 0) return "tek";
  return "genr";
}

export function classifyKnowledgeSection(
  entry: Pick<KnowledgeEntry, "hubSection" | "subGenre" | "category" | "tags" | "title">
): HubCuratedSection {
  if (entry.hubSection && ["tek", "letra", "crea", "genr"].includes(entry.hubSection)) {
    return entry.hubSection;
  }
  const bag = buildSearchBag([
    entry.category,
    typeof entry.title === "string" ? entry.title : `${entry.title?.en || ""} ${entry.title?.ar || ""}`,
    ...(entry.tags || []),
  ]);
  if (hasAnyKeyword(bag, LETRA_POEM_KEYWORDS) || hasAnyKeyword(bag, LETRA_NOVEL_KEYWORDS) || hasAnyKeyword(bag, LETRA_STORY_KEYWORDS)) {
    return "letra";
  }
  if (hasAnyKeyword(bag, CREA_PHOTO_KEYWORDS) || hasAnyKeyword(bag, CREA_DESIGN_KEYWORDS)) {
    return "crea";
  }
  if (hasAnyKeyword(bag, TEK_KEYWORDS) || hasAnyKeyword(bag, MATH_KEYWORDS) || hasAnyKeyword(bag, PHYSICS_KEYWORDS)) {
    return "tek";
  }
  return "genr";
}

export function generatePublicationId(params: {
  section?: HubCuratedSection;
  entityKind: "article" | "issue" | "media" | "project" | "knowledge";
  entityId: string;
  shortId?: string;
  publishedAt?: string;
}): string {
  const sec = (params.section || "genr").toUpperCase();
  const dateStr = (params.publishedAt || "").trim();
  const yearMatch = dateStr.match(/^(\d{4})/);
  const year = yearMatch?.[1] || String(new Date().getFullYear());
  const code =
    params.shortId && /^\d{3,6}$/.test(params.shortId.trim())
      ? params.shortId.trim()
      : deterministicShortId(`${params.entityKind}:${params.entityId}`);
  return `PUB-${sec}-${year}-${code}`;
}

export function resolveArticlePublicationId(article: Pick<ArticleRecord, "id" | "shortId" | "publicationId" | "hubSection" | "subGenre" | "type" | "categories" | "tags" | "slug" | "title" | "publishedAt">): string {
  if (article.publicationId && article.publicationId.trim()) {
    return article.publicationId.trim();
  }
  return generatePublicationId({
    section: classifyArticleSection(article),
    entityKind: "article",
    entityId: article.id,
    shortId: article.shortId,
    publishedAt: article.publishedAt,
  });
}

export function resolveIssuePublicationId(issue: Pick<JournalIssueRecord, "id" | "shortId" | "publicationId" | "hubSection" | "publishedAt">): string {
  if (issue.publicationId && issue.publicationId.trim()) {
    return issue.publicationId.trim();
  }
  return generatePublicationId({
    section: issue.hubSection || "tek",
    entityKind: "issue",
    entityId: issue.id,
    shortId: issue.shortId,
    publishedAt: issue.publishedAt,
  });
}

export function resolveMediaPublicationId(asset: Pick<MediaAssetRecord, "id" | "shortId" | "publicationId" | "hubSection" | "subGenre" | "mediaType" | "tags" | "title" | "fileName" | "createdAt">): string {
  if (asset.publicationId && asset.publicationId.trim()) {
    return asset.publicationId.trim();
  }
  return generatePublicationId({
    section: classifyMediaSection(asset),
    entityKind: "media",
    entityId: asset.id,
    shortId: asset.shortId,
    publishedAt: asset.createdAt,
  });
}

export function isValidPublicationId(value: string): boolean {
  return /^PUB-[A-Z0-9]{2,8}-\d{4}-[A-Za-z0-9_-]{3,12}$/.test(value.trim());
}
