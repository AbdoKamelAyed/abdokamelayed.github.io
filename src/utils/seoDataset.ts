import type { ArticleRecord, HubDatasets, Lang } from "../types/hub";
import { loc } from "./i18n";

export const SEO_BENCHMARKS = {
  title: {
    minChars: 30,
    maxChars: 60,
    idealChars: 54,
    maxPixelWidth: 580,
  },
  description: {
    minChars: 110,
    maxChars: 160,
    idealChars: 148,
  },
  ogImage: {
    width: 1200,
    height: 630,
    aspectRatio: "1.91:1",
  },
  aiCrawlers: [
    "OAI-SearchBot",
    "GPTBot",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
  ],
} as const;

export interface CollectiveEntityCluster {
  id: string;
  domain: string;
  domainAr: string;
  knowsAbout: string[];
  keywordsEn: string[];
  keywordsAr: string[];
  titleAngles: string[];
  descriptionAnglesEn: string[];
  descriptionAnglesAr: string[];
}

export const COLLECTIVE_SEO_DATASET: CollectiveEntityCluster[] = [
  {
    id: "software-architecture",
    domain: "Software Engineering & Web Systems",
    domainAr: "هندسة البرمجيات وبناء الأنظمة",
    knowsAbout: [
      "Software Engineering",
      "TypeScript",
      "React Architecture",
      "Zero-Backend Static Web Applications",
      "Client-Side Cryptography",
      "Bilingual RTL/LTR Interfaces",
    ],
    keywordsEn: [
      "software engineer",
      "typescript systems",
      "react architecture",
      "zero-backend web app",
      "static site platform",
      "developer portfolio",
    ],
    keywordsAr: [
      "مهندس برمجيات",
      "تطوير أنظمة الويب",
      "تايب سكريبت ورياكت",
      "منصة رقمية متكاملة",
      "أرشيف مشاريع برمجية",
    ],
    titleAngles: [
      "{author} — {role} | {shortTitle} Digital Hub",
      "{shortTitle} · {author} — Software Systems & GitHub Archive",
      "{author} | Engineering Portfolio, Journal & GitHub Intelligence",
    ],
    descriptionAnglesEn: [
      "Explore {author}'s {projectCount}+ software engineering builds, live GitHub intelligence, {articleCount}+ technical essays, and structured knowledge guides.",
      "{author} builds resilient TypeScript systems, automation tools, and bilingual web platforms. Browse case studies, open-source code, and technical notes.",
    ],
    descriptionAnglesAr: [
      "استكشف منصة {author} الرقمية: أكثر من {projectCount} مشروعاً هندسياً، أرشيف GitHub المباشر، {articleCount} مقالاً تقنياً، وقاعدة معرفة منظمة.",
      "بورتفوليو {author} لمهندس برمجيات متخصص في TypeScript والأنظمة المستقلة: دراسات حالة، مشاريع مفتوحة المصدر، ومفكرة تقنية ثنائية اللغة.",
    ],
  },
  {
    id: "automation-industrial",
    domain: "Industrial Automation & Reliability",
    domainAr: "الأتمتة الصناعية وموثوقية الأنظمة",
    knowsAbout: [
      "Industrial Automation",
      "Control Systems Engineering",
      "Telemetry & Diagnostics",
      "Resilient Static Architecture",
      "Fault-Tolerant Client Storage",
    ],
    keywordsEn: [
      "automation engineering",
      "control systems",
      "technical diagnostics",
      "offline-first systems",
      "resilient architecture",
    ],
    keywordsAr: [
      "الأتمتة والتحكم الصناعي",
      "أنظمة التشخيص التقنية",
      "هندسة الموثوقية",
      "أنظمة مستقلة بدون خادم",
    ],
    titleAngles: [
      "{author} — Automation, Control Systems & Software Hub",
      "{shortTitle} — {author} | Systems Engineering & Technical Archive",
    ],
    descriptionAnglesEn: [
      "Engineering portfolio of {author}: control logic, software automation, field diagnostics, and live open-source repositories built for reliability.",
    ],
    descriptionAnglesAr: [
      "ملف الأعمال والخبرة الهندسية لـ {author} في الأتمتة الصناعية، أنظمة التحكم، والبرمجيات الموثوقة مع مستودعات GitHub الحية.",
    ],
  },
  {
    id: "agentic-discovery",
    domain: "Editorial Knowledge & AI-Ready Publishing",
    domainAr: "النشر المعرفي وفهرسة الوكلاء الذكيين",
    knowsAbout: [
      "Technical Writing",
      "Semantic Web & Schema.org",
      "Agentic AI Discovery",
      "llms.txt Specification",
      "Knowledge Base Curation",
    ],
    keywordsEn: [
      "technical journal",
      "engineering knowledge base",
      "ai agent discoverable",
      "llms.txt documentation",
      "schema.org portfolio",
    ],
    keywordsAr: [
      "المجلة التقنية",
      "قاعدة المعرفة الهندسية",
      "البيانات المهيكلة",
      "ملفات فهرسة الذكاء الاصطناعي",
    ],
    titleAngles: [
      "{author} — Engineering Journal, Knowledge Base & Code Hub",
      "{shortTitle} — Digital Hub, Technical Writing & Open-Source Portfolio",
    ],
    descriptionAnglesEn: [
      "Machine-readable software portfolio and engineering publication by {author}, featuring live project metadata, architectural essays, and verified GitHub releases.",
    ],
    descriptionAnglesAr: [
      "منصة معرفية وهندسية متوافقة مع محركات البحث ووكلاء الذكاء الاصطناعي لـ {author}، تضم مقالات معمقة ومشاريع موثقة.",
    ],
  },
];

export interface TitleStrengthReport {
  charCount: number;
  estimatedPixelWidth: number;
  score: number; // 0..100
  status: "optimal" | "short" | "long";
  feedback: string;
}

export function estimateSerpTitlePixels(title: string): number {
  let px = 0;
  for (const ch of title) {
    if (/[A-ZMW@]/.test(ch)) px += 12;
    else if (/[a-z0-9]/.test(ch)) px += 9.5;
    else if (/[\u0600-\u06FF]/.test(ch)) px += 9;
    else if (/\s/.test(ch)) px += 4.5;
    else px += 8;
  }
  return Math.round(px);
}

export function analyzeTitleStrength(title: string, lang: Lang): TitleStrengthReport {
  const clean = title.trim();
  const charCount = clean.length;
  const estimatedPixelWidth = estimateSerpTitlePixels(clean);

  if (!clean) {
    return {
      charCount: 0,
      estimatedPixelWidth: 0,
      score: 0,
      status: "short",
      feedback: lang === "ar" ? "العنوان فارغ — أضف اسماً ووصفاً واضحاً." : "Title is empty — add brand and core specialty.",
    };
  }

  if (charCount < SEO_BENCHMARKS.title.minChars) {
    const ratio = Math.max(25, Math.round((charCount / SEO_BENCHMARKS.title.minChars) * 70));
    return {
      charCount,
      estimatedPixelWidth,
      score: ratio,
      status: "short",
      feedback:
        lang === "ar"
          ? `قصير (${charCount} حرفاً) — يفضل بين 30 و60 حرفاً لتحسين الظهور.`
          : `Too short (${charCount} chars) — target 30–60 chars to include role & specialty.`,
    };
  }

  if (charCount > SEO_BENCHMARKS.title.maxChars || estimatedPixelWidth > SEO_BENCHMARKS.title.maxPixelWidth) {
    return {
      charCount,
      estimatedPixelWidth,
      score: 68,
      status: "long",
      feedback:
        lang === "ar"
          ? `طويل (${charCount} حرفاً / ~${estimatedPixelWidth}px) — قد يُقتطع في نتائج البحث.`
          : `Long (${charCount} chars / ~${estimatedPixelWidth}px) — may truncate at ~580px in SERP.`,
    };
  }

  const distance = Math.abs(charCount - SEO_BENCHMARKS.title.idealChars);
  const score = Math.max(82, Math.min(100, 100 - distance * 2));
  return {
    charCount,
    estimatedPixelWidth,
    score,
    status: "optimal",
    feedback:
      lang === "ar"
        ? `ممتاز (${charCount} حرفاً · ~${estimatedPixelWidth}px) — يظهر بالكامل دون اقتطاع.`
        : `Optimal SERP fit (${charCount} chars · ~${estimatedPixelWidth}px) — zero truncation.`,
  };
}

export function getCollectiveKnowsAbout(data: HubDatasets): string[] {
  const set = new Set<string>();
  for (const cluster of COLLECTIVE_SEO_DATASET) {
    for (const k of cluster.knowsAbout) set.add(k);
  }
  for (const kw of data.website.seoKeywords || []) {
    if (kw.trim()) set.add(kw.trim());
  }
  for (const interest of data.profileSettings.technicalInterests || []) {
    if (interest.trim()) set.add(interest.trim());
  }
  for (const proj of data.projects || []) {
    for (const tech of proj.techStack || []) {
      if (tech.trim()) set.add(tech.trim());
    }
  }
  return Array.from(set).slice(0, 24);
}

export interface SeoTitleSuggestion {
  id: string;
  clusterLabel: string;
  value: string;
  charCount: number;
  pixelWidth: number;
  rationale: string;
}

export interface SeoDescriptionSuggestion {
  id: string;
  lang: Lang;
  clusterLabel: string;
  value: string;
  charCount: number;
  rationale: string;
}

export interface SeoKeywordClusterSuggestion {
  id: string;
  label: string;
  keywords: string[];
}

export interface CollectiveSeoSuggestionBundle {
  titles: SeoTitleSuggestion[];
  descriptionsEn: SeoDescriptionSuggestion[];
  descriptionsAr: SeoDescriptionSuggestion[];
  keywordClusters: SeoKeywordClusterSuggestion[];
  titleReport: TitleStrengthReport;
}

function interpolateSeoTemplate(template: string, data: HubDatasets): string {
  const author =
    (typeof data.profileSettings.fullName === "string"
      ? data.profileSettings.fullName
      : data.profileSettings.fullName.en) || "Abdo Kamel";
  const shortTitle = (data.website.shortTitle || "ABDO").trim();
  const roleFull =
    (typeof data.profileSettings.roleTitle === "string"
      ? data.profileSettings.roleTitle
      : data.profileSettings.roleTitle?.en) || "Software Engineer";
  const shortRole = roleFull.split("&")[0].trim() || "Software Engineer";

  return template
    .replace(/\{author\}/g, author)
    .replace(/\{shortTitle\}/g, shortTitle)
    .replace(/\{role\}/g, shortRole)
    .replace(/\{projectCount\}/g, String(Math.max(1, data.projects.length)))
    .replace(/\{articleCount\}/g, String(Math.max(1, data.articles.length)));
}

function fitSerpLength(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > maxLen * 0.65 ? sliced.slice(0, lastSpace) : sliced).trim();
}

export function generateSeoSuggestions(
  data: HubDatasets,
  lang: Lang
): CollectiveSeoSuggestionBundle {
  const titles: SeoTitleSuggestion[] = [];
  const descriptionsEn: SeoDescriptionSuggestion[] = [];
  const descriptionsAr: SeoDescriptionSuggestion[] = [];
  const keywordClusters: SeoKeywordClusterSuggestion[] = [];

  const liveTopics = Array.from(
    new Set(
      [
        ...(data.profileSettings.technicalInterests || []),
        ...data.projects.flatMap((p) => p.techStack || []),
        ...data.articles.flatMap((a) => a.tags || []),
      ]
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 8);

  if (liveTopics.length > 0) {
    keywordClusters.push({
      id: "cluster-live-stack",
      label: lang === "ar" ? "كلمات مستخلصة من مشاريعك ومقالاتك" : "Live Stack & Topic Signals",
      keywords: liveTopics,
    });
  }

  for (const cluster of COLLECTIVE_SEO_DATASET) {
    const label = lang === "ar" ? cluster.domainAr : cluster.domain;

    cluster.titleAngles.forEach((tpl, idx) => {
      const value = fitSerpLength(interpolateSeoTemplate(tpl, data), 60);
      titles.push({
        id: `${cluster.id}-t-${idx}`,
        clusterLabel: label,
        value,
        charCount: value.length,
        pixelWidth: estimateSerpTitlePixels(value),
        rationale:
          lang === "ar"
            ? "صيغة عنوان متوازنة بين الاسم الشخصي والتخصص (30–60 حرفاً)."
            : "Balanced brand + specialty format tuned for 30–60 char SERP visibility.",
      });
    });

    cluster.descriptionAnglesEn.forEach((tpl, idx) => {
      const value = fitSerpLength(interpolateSeoTemplate(tpl, data), 158);
      descriptionsEn.push({
        id: `${cluster.id}-den-${idx}`,
        lang: "en",
        clusterLabel: label,
        value,
        charCount: value.length,
        rationale:
          lang === "ar"
            ? "وصف إنجليزي غني بالأدلة والكميات لزيادة نسبة النقر (110–160 حرفاً)."
            : "High-CTR English meta description anchored with live project/article proof.",
      });
    });

    cluster.descriptionAnglesAr.forEach((tpl, idx) => {
      const value = fitSerpLength(interpolateSeoTemplate(tpl, data), 158);
      descriptionsAr.push({
        id: `${cluster.id}-dar-${idx}`,
        lang: "ar",
        clusterLabel: label,
        value,
        charCount: value.length,
        rationale:
          lang === "ar"
            ? "وصف عربي احترافي متوافق مع معايير العرض العربية في البحث."
            : "Natural Arabic snippet optimized for regional search intent.",
      });
    });

    keywordClusters.push({
      id: `cluster-${cluster.id}`,
      label,
      keywords: lang === "ar" ? [...cluster.keywordsAr, ...cluster.keywordsEn.slice(0, 3)] : cluster.keywordsEn,
    });
  }

  return {
    titles: titles.slice(0, 5),
    descriptionsEn: descriptionsEn.slice(0, 4),
    descriptionsAr: descriptionsAr.slice(0, 4),
    keywordClusters,
    titleReport: analyzeTitleStrength(data.website.siteName || "", lang),
  };
}

export function suggestArticleSeoMeta(
  article: Pick<ArticleRecord, "title" | "subtitle" | "tags" | "type" | "categories">,
  data: HubDatasets,
  lang: Lang
): { seoTitle: string; seoDescription: string; keywords: string[] } {
  const artTitle = loc(article.title, lang) || loc(article.title, "en");
  const artSubtitle = loc(article.subtitle, lang) || loc(article.subtitle, "en");
  const shortBrand = (data.website.shortTitle || "ABDO").trim();
  const primaryCategory = article.categories?.[0] || article.type || "engineering";
  const seoTitle = fitSerpLength(`${artTitle} — ${shortBrand}`, 60);

  const fallbackSummary =
    artSubtitle ||
    `${artTitle}: ${primaryCategory} deep dive covering ${(article.tags || []).slice(0, 3).join(", ") || "engineering systems"}.`;
  const seoDescription = fitSerpLength(fallbackSummary, 156);
  const keywords = Array.from(
    new Set([...(article.tags || []), primaryCategory, shortBrand].filter(Boolean))
  ).slice(0, 8);

  return { seoTitle, seoDescription, keywords };
}

export function mergeSuggestedKeywords(currentInput: string, added: string[]): string {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of [...currentInput.split(","), ...added]) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result.join(", ");
}
