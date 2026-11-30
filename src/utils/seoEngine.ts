import type { HubDatasets, Lang } from "../types/hub";
import { loc } from "./i18n";
import { safeMediaUrl, safeUrl } from "./analytics";
import { resolveLinkPreviewImage } from "./socialShare";
import { listSurveyForms, getSurveyFormByIdOrSlug } from "./surveyForms";
import {
  listCustomPages,
  getCustomPageByIdOrSlug,
  getExistingPageConfig,
  type ExistingPageId,
  type PageBlock,
  type PageBlockFaq,
} from "./pageBuilder";
import {
  SEO_BENCHMARKS,
  analyzeTitleStrength,
  getCollectiveKnowsAbout,
} from "./seoDataset";

export interface SeoAuditItem {
  id: string;
  category: "technical" | "content" | "social" | "schema" | "agentic";
  title: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  fixHint: string;
}

export interface AgenticReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface AgenticReadinessReport {
  score: number;
  maxScore: number;
  checks: AgenticReadinessCheck[];
}

export function evaluateAgenticAiReadiness(
  data: HubDatasets,
  lang: Lang
): AgenticReadinessReport {
  const domain = (data.website.domain || "").trim();
  const descEn =
    typeof data.website.seoDescription === "string"
      ? data.website.seoDescription
      : data.website.seoDescription.en || "";
  const knowsAbout = getCollectiveKnowsAbout(data);
  const customPages = listCustomPages().filter((p) => p.status === "published");
  const hasRichContent = data.projects.length > 0 && data.articles.length > 0;
  const hasKeywords = (data.website.seoKeywords || []).length >= 3;
  const titleReport = analyzeTitleStrength(data.website.siteName || "", lang);

  const checks: AgenticReadinessCheck[] = [
    {
      id: "agent-llms-index",
      label: lang === "ar" ? "فهرس llms.txt القياسي للوكلاء" : "Standard llms.txt & llms-full.txt Index",
      passed: Boolean(domain.startsWith("https://") && descEn.trim().length >= 60),
      detail: `${domain || "https://..."}/llms.txt`,
    },
    {
      id: "agent-crawler-allow",
      label: lang === "ar" ? "سماح robots.txt لروبوتات البحث والذكاء" : "AI Crawler Rules in robots.txt",
      passed: domain.startsWith("https://"),
      detail: SEO_BENCHMARKS.aiCrawlers.slice(0, 4).join(", "),
    },
    {
      id: "agent-schema-graph",
      label: lang === "ar" ? "مخطط Schema.org @graph (Person + WebSite + Speakable)" : "Rich Schema.org @graph + SpeakableSpecification",
      passed: Boolean(loc(data.profileSettings.fullName, lang) && knowsAbout.length >= 4),
      detail: `${knowsAbout.length} knowsAbout entities mapped`,
    },
    {
      id: "agent-title-serp",
      label: lang === "ar" ? "عنوان <title> مثالي للبحث (~580px)" : "SERP-Calibrated <title> (30–60 chars)",
      passed: titleReport.status === "optimal",
      detail: `${titleReport.charCount} chars · ~${titleReport.estimatedPixelWidth}px`,
    },
    {
      id: "agent-content-depth",
      label: lang === "ar" ? "سياق مشاريع ومقالات وكلمات مفتاحية غنية" : "Rich Catalog, Keywords & Custom Portals",
      passed: hasRichContent && hasKeywords,
      detail: `${data.projects.length} projects · ${data.articles.length} articles · ${customPages.length} custom portals`,
    },
  ];

  const score = checks.filter((c) => c.passed).length;
  return {
    score,
    maxScore: checks.length,
    checks,
  };
}

export function analyzeSeoAudit(data: HubDatasets, lang: Lang): SeoAuditItem[] {
  const siteTitle = (data.website.siteName || "").trim();
  const titleReport = analyzeTitleStrength(siteTitle, lang);
  const descEn =
    typeof data.website.seoDescription === "string"
      ? data.website.seoDescription
      : data.website.seoDescription.en || "";
  const descAr =
    typeof data.website.seoDescription === "string"
      ? data.website.seoDescription
      : data.website.seoDescription.ar || "";
  const domain = (data.website.domain || "").trim();
  const avatar = safeMediaUrl(data.website.ogImage || data.profileSettings.avatarUrl);
  const keywordsCount = (data.website.seoKeywords || []).length;

  const missingArticleSeo = data.articles.filter(
    (a) => !(a.seo?.description && a.seo.description.trim().length >= 50)
  );
  const missingCovers = data.articles.filter((a) => !safeUrl(a.coverImage));
  const missingAuthor = !data.profileSettings.avatarUrl || !loc(data.profileSettings.fullName, lang);
  const agentic = evaluateAgenticAiReadiness(data, lang);

  const items: SeoAuditItem[] = [
    {
      id: "seo-site-title",
      category: "technical",
      title: lang === "ar" ? "طول عنوان الموقع (<title>)" : "Site Title Length & SERP Pixel Fit (<title>)",
      status: titleReport.status === "optimal" ? "pass" : siteTitle ? "warn" : "fail",
      detail: `${titleReport.charCount} chars · ~${titleReport.estimatedPixelWidth}px (recommended 30–60 chars)`,
      fixHint: titleReport.feedback,
    },
    {
      id: "seo-desc-en",
      category: "content",
      title: lang === "ar" ? "الوصف التعريفي الإنجليزي" : "Primary Meta Description (EN)",
      status: descEn.length >= 110 && descEn.length <= 165 ? "pass" : descEn.length >= 60 ? "warn" : "fail",
      detail: `${descEn.trim().length} chars (optimal 110–160)`,
      fixHint:
        lang === "ar"
          ? "اكتب ملخصاً جذاباً بين 110 و160 حرفاً لمنع الاقتطاع في نتائج البحث."
          : "Write a clear summary between 110 and 160 characters to avoid snippet truncation.",
    },
    {
      id: "seo-desc-ar",
      category: "content",
      title: lang === "ar" ? "الوصف التعريفي العربي" : "Bilingual Meta Description (AR)",
      status: descAr.trim().length >= 80 ? "pass" : descAr.trim().length > 0 ? "warn" : "fail",
      detail: `${descAr.trim().length} chars`,
      fixHint:
        lang === "ar"
          ? "أضف وصفاً عربياً كاملاً لدعم الزوار ومشاركة الروابط بالعربية."
          : "Provide dedicated Arabic meta description for bilingual discoverability.",
    },
    {
      id: "seo-keywords",
      category: "content",
      title: lang === "ar" ? "مجموعة الكلمات المفتاحية والدلالية" : "Semantic Keyword Cluster Coverage",
      status: keywordsCount >= 4 ? "pass" : keywordsCount > 0 ? "warn" : "fail",
      detail: `${keywordsCount} keywords configured`,
      fixHint:
        lang === "ar"
          ? "أضف 4 إلى 8 كلمات مفتاحية مركزة من مجموعة البيانات الذكية لرفع الدقة الدلالية."
          : "Apply 4–8 topic keywords from the Collective Dataset to align search & AI topical authority.",
    },
    {
      id: "seo-canonical",
      category: "technical",
      title: lang === "ar" ? "النطاق الأساسي والرابط المعتمد" : "Canonical HTTPS Domain",
      status: domain.startsWith("https://") ? "pass" : "fail",
      detail: domain || "Missing domain",
      fixHint:
        lang === "ar"
          ? "عيّن رابط HTTPS صريح لبناء canonical و sitemap.xml و llms.txt."
          : "Configure an explicit HTTPS canonical base URL for canonical links, sitemap.xml & llms.txt.",
    },
    {
      id: "seo-og-image",
      category: "social",
      title: lang === "ar" ? "صورة المشاركة الاجتماعية وهوية الكاتب" : "OpenGraph Image & Author Portrait",
      status: avatar ? "pass" : "warn",
      detail: avatar ? avatar : "No og:image or author portrait configured",
      fixHint:
        lang === "ar"
          ? "عيّن صورة غلاف افتراضية 1200×630 أو صورة للكاتب لبطاقات Twitter/LinkedIn."
          : "Set a 1200×630 default OG share card image and author portrait for rich social cards.",
    },
    {
      id: "seo-articles-meta",
      category: "content",
      title: lang === "ar" ? "بيانات SEO للمقالات المنشورة" : "Published Articles SEO Coverage",
      status: missingArticleSeo.length === 0 && missingCovers.length === 0 ? "pass" : "warn",
      detail: `${data.articles.length - missingArticleSeo.length}/${data.articles.length} with meta descriptions · ${data.articles.length - missingCovers.length}/${data.articles.length} with covers`,
      fixHint:
        missingArticleSeo.length > 0
          ? `Add >=50 char SEO description to: ${missingArticleSeo.map((a) => a.slug).join(", ")}`
          : "All published articles have descriptive SEO summaries and cover images.",
    },
    {
      id: "seo-schema-jsonld",
      category: "schema",
      title: lang === "ar" ? "البيانات المهيكلة Schema.org JSON-LD @graph" : "Schema.org @graph & Speakable Markup",
      status: !missingAuthor && domain.startsWith("https://") ? "pass" : "warn",
      detail: "Person + WebSite (SearchAction) + WebPage + BlogPosting + PrivacyPolicy + FAQPage",
      fixHint:
        lang === "ar"
          ? "يتم حقن مخطط @graph مع SpeakableSpecification ديناميكياً لكل مسار."
          : "Routes inject live @graph Person, WebSite SearchAction, Speakable, and entity schemas.",
    },
    {
      id: "seo-agentic-ai",
      category: "agentic",
      title: lang === "ar" ? "جاهزية الوكلاء الذكيين (Agentic AI & llms.txt)" : "Agentic AI Discovery (llms.txt + AI Bots)",
      status: agentic.score >= 4 ? "pass" : agentic.score >= 2 ? "warn" : "fail",
      detail: `${agentic.score}/${agentic.maxScore} agentic checks passing`,
      fixHint:
        lang === "ar"
          ? "تأكد من توليد ودفع llms.txt و llms-full.txt و robots.txt لفهرسة وكلاء الذكاء الاصطناعي."
          : "Generate and push llms.txt, llms-full.txt, and AI-friendly robots.txt for OpenAI/Anthropic/Perplexity agents.",
    },
  ];

  return items;
}

export function generateLlmsTxt(data: HubDatasets, lang: Lang = "en"): string {
  const base = (data.website.domain || "https://abdokamelayed.github.io").replace(/\/+$/, "");
  const siteName = data.website.siteName || "ABDO — Personal Digital Hub";
  const ownerName = loc(data.profileSettings.fullName, lang) || "Abdo Kamel";
  const roleTitle = loc(data.profileSettings.roleTitle, lang) || "Software Engineer & Systems Builder";
  const summary = loc(data.website.seoDescription, lang) || loc(data.profileSettings.shortBio, lang);
  const knowsAbout = getCollectiveKnowsAbout(data);
  const customPages = listCustomPages().filter((p) => p.status === "published");
  const surveys = listSurveyForms().filter((s) => s.status === "active");

  const lines: string[] = [
    `# ${siteName}`,
    "",
    `> ${summary}`,
    "",
    `Canonical Site: ${base}/`,
    `Full Context Index: ${base}/llms-full.txt`,
    `XML Sitemap: ${base}/sitemap.xml`,
    `Primary Maintainer: ${ownerName} (${roleTitle})`,
    ...(data.profileSettings.contact.email ? [`Contact Email: ${data.profileSettings.contact.email}`] : []),
    ...(knowsAbout.length > 0 ? [`Core Domains: ${knowsAbout.slice(0, 12).join(", ")}`] : []),
    "",
    "## Primary Sections",
    `- [Home & Portfolio Overview](${base}/): Featured builds, editorial highlights, and developer profile.`,
    `- [Projects Archive](${base}/#/projects): Interactive repository showcase with engineering stacks and live deployments.`,
    `- [GitHub Intelligence](${base}/#/github): Live repository metrics, languages, and release momentum.`,
    `- [Experience & Skills](${base}/#/work): Career timeline, domain expertise, and research areas.`,
    `- [Now Focus](${base}/#/now): Active engineering priorities and current builds.`,
    `- [Engineering Journal](${base}/#/journal): Technical essays, architecture notes, and curated issues.`,
    `- [Knowledge Base](${base}/#/knowledge): Structured architecture patterns, tools, and field references.`,
    `- [About](${base}/#/about): Biography, principles, and background.`,
    `- [Contact](${base}/#/contact): Direct communication channels and collaboration inquiry.`,
    `- [Privacy & Data Policy](${base}/#/privacy): Local-first storage, AES-GCM-256 vault security, and telemetry transparency.`,
    "",
  ];

  if (data.projects.length > 0) {
    lines.push("## Featured Projects");
    for (const p of data.projects.slice(0, 12)) {
      const name = loc(p.name, lang);
      const desc = loc(p.shortDescription, lang);
      const stack = p.techStack.length > 0 ? ` [${p.techStack.slice(0, 5).join(", ")}]` : "";
      lines.push(`- [${name}](${base}/#/projects/${encodeURIComponent(p.slug || p.id)}): ${desc}${stack}`);
    }
    lines.push("");
  }

  if (data.articles.length > 0) {
    lines.push("## Editorial Journal & Case Studies");
    for (const a of data.articles.slice(0, 15)) {
      const title = loc(a.title, lang);
      const sub = a.seo?.description || loc(a.subtitle, lang);
      lines.push(`- [${title}](${base}/#/journal/${encodeURIComponent(a.slug || a.id)}): ${sub}`);
    }
    lines.push("");
  }

  if (customPages.length > 0) {
    lines.push("## Interactive Custom Pages");
    for (const cp of customPages) {
      lines.push(
        `- [${loc(cp.title, lang)}](${base}/#(id?${encodeURIComponent(cp.id)})): ${loc(cp.description, lang) || "Custom digital portal page."}`
      );
    }
    lines.push("");
  }

  if (surveys.length > 0) {
    lines.push("## Active Survey & Intake Forms");
    for (const sf of surveys) {
      lines.push(
        `- [${loc(sf.title, lang)}](${base}/#(id?${encodeURIComponent(sf.id)})): ${loc(sf.description, lang) || "Interactive intake form."}`
      );
    }
    lines.push("");
  }

  lines.push("## Agent Usage & Citation Policy");
  lines.push(
    `- Search engines and AI answer engines (${SEO_BENCHMARKS.aiCrawlers.join(", ")}) are permitted to index public pages, articles, projects, and custom portals.`
  );
  lines.push(`- Private administrative routes (${base}/#/admin) are disallowed and require local session credentials.`);

  return `${lines.join("\n").trim()}\n`;
}

export function generateLlmsFullTxt(data: HubDatasets, lang: Lang = "en"): string {
  const base = (data.website.domain || "https://abdokamelayed.github.io").replace(/\/+$/, "");
  const indexPart = generateLlmsTxt(data, lang);
  const lines: string[] = [
    indexPart.trimEnd(),
    "",
    "---",
    "",
    "## Detailed Knowledge & Technical Context",
    "",
  ];

  const bio = loc(data.profileSettings.shortBio, lang);
  const mission = loc(data.profileSettings.mission, lang);
  if (bio || mission) {
    lines.push("### Maintainer Bio & Mission");
    if (bio) lines.push(bio);
    if (mission) lines.push(`Mission: ${mission}`);
    lines.push("");
  }

  if (data.projects.length > 0) {
    lines.push("### Complete Project Catalog");
    for (const p of data.projects) {
      lines.push(`#### ${loc(p.name, lang)} (${p.status} · ${p.category})`);
      lines.push(`URL: ${base}/#/projects/${encodeURIComponent(p.slug || p.id)}`);
      if (p.githubRepoUrl) lines.push(`Repository: ${p.githubRepoUrl}`);
      if (p.liveDemoUrl) lines.push(`Live Demo: ${p.liveDemoUrl}`);
      lines.push(`Stack: ${p.techStack.join(", ") || "N/A"}`);
      lines.push(loc(p.fullDescription, lang) || loc(p.shortDescription, lang));
      lines.push("");
    }
  }

  if (data.articles.length > 0) {
    lines.push("### Article Abstracts & Tags");
    for (const a of data.articles) {
      lines.push(`#### ${loc(a.title, lang)} (${a.publishedAt.slice(0, 10)})`);
      lines.push(`URL: ${base}/#/journal/${encodeURIComponent(a.slug || a.id)}`);
      lines.push(`Category: ${a.categories?.[0] || a.type} · Reading Time: ${a.readingTimeMinutes} min · Tags: ${a.tags.join(", ")}`);
      lines.push(a.seo?.description || loc(a.subtitle, lang));
      lines.push("");
    }
  }

  if (data.knowledge.length > 0) {
    lines.push("### Knowledge Notes");
    for (const k of data.knowledge.slice(0, 20)) {
      lines.push(`- **${loc(k.title, lang)}** (${k.category}): ${loc(k.summary, lang)}`);
    }
    lines.push("");
  }

  return `${lines.join("\n").trim()}\n`;
}

export function generateSitemapXml(data: HubDatasets): string {
  const base = (data.website.domain || "https://abdokamelayed.github.io").replace(/\/+$/, "");
  const fallbackDate = (data.website.updatedAt || new Date().toISOString()).slice(0, 10);
  const seen = new Set<string>();
  const urls: { locUrl: string; lastmod: string; priority: string }[] = [];

  const pushUrl = (locUrl: string, lastmod: string, priority: string) => {
    if (seen.has(locUrl)) return;
    seen.add(locUrl);
    urls.push({ locUrl, lastmod: lastmod || fallbackDate, priority });
  };

  pushUrl(`${base}/`, fallbackDate, "1.0");
  pushUrl(`${base}/#/now`, fallbackDate, "0.9");
  pushUrl(`${base}/#/projects`, fallbackDate, "0.9");
  pushUrl(`${base}/#/github`, fallbackDate, "0.85");
  pushUrl(`${base}/#/work`, fallbackDate, "0.85");
  pushUrl(`${base}/#/journal`, fallbackDate, "0.9");
  pushUrl(`${base}/#/knowledge`, fallbackDate, "0.85");
  pushUrl(`${base}/#/about`, (data.profileSettings.updatedAt || fallbackDate).slice(0, 10), "0.8");
  pushUrl(`${base}/#/contact`, fallbackDate, "0.75");
  pushUrl(`${base}/#/privacy`, fallbackDate, "0.65");

  for (const p of data.projects) {
    pushUrl(
      `${base}/#/projects/${encodeURIComponent(p.slug || p.id)}`,
      (p.updatedAt || p.createdAt || fallbackDate).slice(0, 10),
      "0.8"
    );
  }
  for (const a of data.articles) {
    pushUrl(
      `${base}/#/journal/${encodeURIComponent(a.slug || a.id)}`,
      (a.updatedAt || a.publishedAt || fallbackDate).slice(0, 10),
      a.featured ? "0.9" : "0.75"
    );
  }
  for (const issue of data.issues) {
    pushUrl(
      `${base}/#/journal/issues/${encodeURIComponent(issue.slug || issue.id)}`,
      (issue.updatedAt || issue.publishedAt || fallbackDate).slice(0, 10),
      "0.85"
    );
  }
  for (const cp of listCustomPages()) {
    if (cp.status !== "published") continue;
    pushUrl(
      `${base}/#(id?${encodeURIComponent(cp.id)})`,
      (cp.updatedAt || cp.createdAt || fallbackDate).slice(0, 10),
      "0.7"
    );
  }
  for (const sf of listSurveyForms()) {
    if (sf.status !== "active") continue;
    pushUrl(
      `${base}/#(id?${encodeURIComponent(sf.id)})`,
      (sf.updatedAt || sf.createdAt || fallbackDate).slice(0, 10),
      "0.6"
    );
  }

  const escapeXml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const body = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.locUrl)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function generateRobotsTxt(domain: string): string {
  const base = (domain || "https://abdokamelayed.github.io").replace(/\/+$/, "");
  const lines = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /#/admin",
    "",
    "# Search & Agentic AI Discovery Crawlers",
    "User-agent: Googlebot",
    "Allow: /",
    "Disallow: /#/admin",
    "",
    "User-agent: Bingbot",
    "Allow: /",
    "Disallow: /#/admin",
    "",
    ...SEO_BENCHMARKS.aiCrawlers.flatMap((bot) => [
      `User-agent: ${bot}`,
      "Allow: /",
      "Allow: /llms.txt",
      "Allow: /llms-full.txt",
      "Disallow: /#/admin",
      "",
    ]),
    `Sitemap: ${base}/sitemap.xml`,
    `# Agentic AI Index: ${base}/llms.txt`,
    `# Full AI Context: ${base}/llms-full.txt`,
  ];
  return `${lines.join("\n")}\n`;
}

function extractFaqEntitiesFromBlocks(blocks: PageBlock[] | undefined | null, lang: Lang): Record<string, unknown> | null {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;
  const faqItems: { q: string; a: string }[] = [];
  for (const blk of blocks) {
    if (blk.kind === "faq") {
      const content = blk.content as PageBlockFaq;
      for (const item of content.items || []) {
        const q = loc(item.question, lang);
        const a = loc(item.answer, lang);
        if (q && a) faqItems.push({ q, a });
      }
    }
  }
  if (faqItems.length === 0) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faqItems.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: it.a,
      },
    })),
  };
}

export function buildStructuredDataJsonLd(
  data: HubDatasets,
  route: { section: string; param?: string | null; subParam?: string | null },
  lang: Lang
): Record<string, unknown> {
  const base = (data.website.domain || "https://abdokamelayed.github.io").replace(/\/+$/, "");
  const siteTitle = data.website.siteName || "ABDO — Personal Digital Hub";
  const personName = loc(data.profileSettings.fullName, lang) || "Abdo Kamel";
  const roleTitle = loc(data.profileSettings.roleTitle, lang) || "Software Engineer";
  const knowsAbout = getCollectiveKnowsAbout(data);
  const defaultPreview = resolveLinkPreviewImage(
    data.website.ogImage,
    data.profileSettings.avatarUrl,
    base
  ).absoluteUrl;

  const personId = `${base}/#person`;
  const websiteId = `${base}/#website`;

  const personNode: Record<string, unknown> = {
    "@type": "Person",
    "@id": personId,
    name: personName,
    alternateName: data.profileSettings.githubUsername || "AbdoKamelAyed",
    jobTitle: roleTitle,
    description: loc(data.website.seoDescription, lang),
    image: defaultPreview,
    url: `${base}/`,
    knowsAbout,
    sameAs: [
      data.profileSettings.contact.github,
      data.profileSettings.contact.linkedin,
      data.profileSettings.contact.website,
      ...(data.profileSettings.contact.otherLinks || []).map((l) => l.url),
    ].filter(Boolean),
  };

  const websiteNode: Record<string, unknown> = {
    "@type": "WebSite",
    "@id": websiteId,
    url: `${base}/`,
    name: siteTitle,
    description: loc(data.website.seoDescription, lang),
    inLanguage: lang === "ar" ? "ar" : "en",
    publisher: { "@id": personId },
    potentialAction: {
      "@type": "SearchAction",
      target: `${base}/#/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const graph: Record<string, unknown>[] = [personNode, websiteNode];
  let pageUrl = `${base}/`;
  let pageName = siteTitle;
  let pageDescription = loc(data.website.seoDescription, lang);
  let pageType: string = route.section === "home" ? "ProfilePage" : "WebPage";

  const breadcrumbs: { name: string; item: string }[] = [
    { name: lang === "ar" ? "الرئيسية" : "Home", item: `${base}/` },
  ];

  if (route.section === "journal" && route.param === "issues" && route.subParam) {
    const issue = data.issues.find(
      (x) => x.slug === decodeURIComponent(route.subParam!) || x.id === route.subParam
    );
    if (issue) {
      pageUrl = `${base}/#/journal/issues/${encodeURIComponent(issue.slug)}`;
      pageName = loc(issue.title, lang);
      pageDescription = loc(issue.subtitle, lang) || pageDescription;
      breadcrumbs.push({ name: "Journal", item: `${base}/#/journal` });
      breadcrumbs.push({ name: pageName, item: pageUrl });
      graph.push({
        "@type": "PublicationIssue",
        name: pageName,
        issueNumber: issue.issueNumber,
        datePublished: issue.publishedAt,
        description: pageDescription,
        image: resolveLinkPreviewImage(issue.coverImage, data.website.ogImage, base).absoluteUrl,
        url: pageUrl,
        author: { "@id": personId },
      });
    }
  } else if (route.section === "journal" && route.param) {
    const art = data.articles.find(
      (x) => x.slug === decodeURIComponent(route.param!) || x.id === route.param
    );
    if (art) {
      pageUrl = `${base}/#/journal/${encodeURIComponent(art.slug)}`;
      pageName = loc(art.title, lang);
      pageDescription = art.seo?.description || loc(art.subtitle, lang) || pageDescription;
      breadcrumbs.push({ name: "Journal", item: `${base}/#/journal` });
      breadcrumbs.push({ name: pageName, item: pageUrl });
      graph.push({
        "@type": "BlogPosting",
        headline: pageName,
        description: pageDescription,
        datePublished: art.publishedAt,
        dateModified: art.updatedAt,
        image: resolveLinkPreviewImage(art.coverImage, data.website.ogImage, base).absoluteUrl,
        keywords: art.tags.join(", "),
        author: {
          "@type": "Person",
          name: art.author || personName,
          image: resolveLinkPreviewImage(art.authorAvatar, data.profileSettings.avatarUrl, base).absoluteUrl,
        },
        publisher: { "@id": personId },
        mainEntityOfPage: pageUrl,
        url: pageUrl,
      });
    }
  } else if (route.section === "projects" && route.param) {
    const proj = data.projects.find(
      (x) => x.slug === decodeURIComponent(route.param!) || x.id === route.param
    );
    if (proj) {
      pageUrl = `${base}/#/projects/${encodeURIComponent(proj.slug)}`;
      pageName = loc(proj.name, lang);
      pageDescription = loc(proj.shortDescription, lang) || pageDescription;
      breadcrumbs.push({ name: "Projects", item: `${base}/#/projects` });
      breadcrumbs.push({ name: pageName, item: pageUrl });
      graph.push({
        "@type": "SoftwareSourceCode",
        name: pageName,
        description: pageDescription,
        codeRepository: proj.githubRepoUrl || undefined,
        programmingLanguage: proj.techStack,
        author: { "@id": personId },
        url: pageUrl,
      });
    }
  } else if (route.section === "privacy") {
    pageType = "PrivacyPolicy";
    pageUrl = `${base}/#/privacy`;
    pageName = lang === "ar" ? "سياسة الخصوصية وحماية البيانات" : "Privacy & Data Policy";
    pageDescription =
      lang === "ar"
        ? "سياسة الخصوصية وتخزين البيانات محلياً وتشفير الرموز داخل متصفحك بدون تتبع خارجي."
        : "Transparent client-side privacy, AES-GCM-256 vault security, and local analytics controls.";
    breadcrumbs.push({ name: pageName, item: pageUrl });
    const faqNode = extractFaqEntitiesFromBlocks(getExistingPageConfig("privacy").additionalBlocks, lang);
    if (faqNode) graph.push(faqNode);
  } else if (route.section === "contact") {
    pageType = "ContactPage";
    pageUrl = `${base}/#/contact`;
    pageName = lang === "ar" ? "تواصل معي" : "Contact";
    breadcrumbs.push({ name: pageName, item: pageUrl });
  } else if (route.section === "custom-page" && route.param) {
    const customPage = getCustomPageByIdOrSlug(route.param);
    if (customPage) {
      pageUrl = `${base}/#(id?${encodeURIComponent(customPage.id)})`;
      pageName = loc(customPage.title, lang);
      pageDescription = loc(customPage.description, lang) || pageDescription;
      breadcrumbs.push({ name: pageName, item: pageUrl });
      const faqNode = extractFaqEntitiesFromBlocks(customPage.blocks, lang);
      if (faqNode) graph.push(faqNode);
    }
  } else if (route.section !== "home") {
    pageUrl = `${base}/#/${route.section}`;
    const existingIds: ExistingPageId[] = ["about", "now", "contact", "projects", "journal", "knowledge", "privacy", "work"];
    if (existingIds.includes(route.section as ExistingPageId)) {
      const cfg = getExistingPageConfig(route.section as ExistingPageId);
      const faqNode = extractFaqEntitiesFromBlocks(cfg.additionalBlocks, lang);
      if (faqNode) graph.push(faqNode);
    }
    if (route.section === "projects" || route.section === "journal" || route.section === "knowledge") {
      pageType = "CollectionPage";
    }
    breadcrumbs.push({ name: route.section.toUpperCase(), item: pageUrl });
  }

  graph.push({
    "@type": pageType,
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: pageName,
    description: pageDescription,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    inLanguage: lang === "ar" ? "ar" : "en",
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "header p", "article h2"],
    },
  });

  if (breadcrumbs.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((b, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: b.name,
        item: b.item,
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function applyPageSeoMetadata(
  data: HubDatasets,
  route: { section: string; param?: string | null; subParam?: string | null },
  lang: Lang
): void {
  if (typeof document === "undefined") return;
  const baseTitle = data.website.siteName || "ABDO — Personal Digital Hub";
  const baseDomain = (data.website.domain || window.location.origin).replace(/\/+$/, "");
  let pageTitle = baseTitle;
  let description = loc(data.website.seoDescription, lang);
  let ogType = "website";
  let rawImageCandidate: string | undefined = data.website.ogImage || data.profileSettings.avatarUrl;
  let canonical = `${baseDomain}/`;
  let keywordsList: string[] = [...(data.website.seoKeywords || [])];
  let robotsDirective = "index, follow, max-image-preview:large, max-snippet:-1";

  if (route.section === "projects" && route.param) {
    const p = data.projects.find((x) => x.slug === decodeURIComponent(route.param!) || x.id === route.param);
    if (p) {
      pageTitle = `${loc(p.name, lang)} — ${baseTitle}`;
      description = loc(p.shortDescription, lang) || description;
      canonical = `${baseDomain}/#/projects/${encodeURIComponent(p.slug || p.id)}`;
      if (p.screenshots?.[0]) rawImageCandidate = p.screenshots[0];
      keywordsList = Array.from(new Set([...keywordsList, ...p.techStack, p.category]));
    }
  } else if (route.section === "journal" && route.param === "issues" && route.subParam) {
    const issue = data.issues.find(
      (x) => x.slug === decodeURIComponent(route.subParam!) || x.id === route.subParam
    );
    if (issue) {
      pageTitle = `${loc(issue.title, lang)} — ${baseTitle}`;
      description = loc(issue.subtitle, lang) || description;
      ogType = "article";
      if (issue.coverImage) rawImageCandidate = issue.coverImage;
      canonical = `${baseDomain}/#/journal/issues/${encodeURIComponent(issue.slug || issue.id)}`;
    }
  } else if (route.section === "journal" && route.param) {
    const a = data.articles.find((x) => x.slug === decodeURIComponent(route.param!) || x.id === route.param);
    if (a) {
      pageTitle = `${loc(a.title, lang)} — ${baseTitle}`;
      description = a.seo?.description || loc(a.subtitle, lang) || description;
      ogType = "article";
      if (a.coverImage) rawImageCandidate = a.coverImage;
      canonical = `${baseDomain}/#/journal/${encodeURIComponent(a.slug || a.id)}`;
      keywordsList = Array.from(new Set([...(a.seo?.keywords || []), ...a.tags, ...keywordsList]));
    }
  } else if (route.section === "now") {
    pageTitle = `${lang === "ar" ? "ما أعمل عليه الآن" : "What I'm Working On Now"} — ${baseTitle}`;
    description =
      lang === "ar"
        ? "المشاريع النشطة، الأعمال الحالية، وتطورات المستودعات البرمجية لعبدو كامل."
        : "Active software builds, current engineering focus, and live repository momentum of Abdo Kamel.";
    canonical = `${baseDomain}/#/now`;
  } else if (route.section === "privacy") {
    const customTitle = loc(getExistingPageConfig("privacy").customTitle, lang);
    pageTitle = `${customTitle || (lang === "ar" ? "سياسة الخصوصية والبيانات" : "Privacy & Data Policy")} — ${baseTitle}`;
    description =
      lang === "ar"
        ? "تخزين محلي داخل المتصفح، تشفير AES-GCM-256 للرموز، وتوضيح كامل حول التعامل مع البيانات بدون تتبع."
        : "Local-first storage, AES-GCM-256 vault security, and transparent client-side privacy policy.";
    canonical = `${baseDomain}/#/privacy`;
  } else if (route.section === "survey" && route.param) {
    const form = getSurveyFormByIdOrSlug(route.param);
    if (form) {
      pageTitle = `${loc(form.title, lang)} — ${baseTitle}`;
      description = loc(form.description, lang) || description;
      canonical = `${baseDomain}/#(id?${encodeURIComponent(form.id)})`;
    } else {
      pageTitle = `Survey — ${baseTitle}`;
      canonical = `${baseDomain}/#(id?${encodeURIComponent(route.param)})`;
    }
  } else if (route.section === "custom-page" && route.param) {
    const page = getCustomPageByIdOrSlug(route.param);
    if (page) {
      pageTitle = `${loc(page.title, lang)} — ${baseTitle}`;
      description = loc(page.description, lang) || description;
      if (page.ogImage) rawImageCandidate = page.ogImage;
      canonical = `${baseDomain}/#(id?${encodeURIComponent(page.id)})`;
    } else {
      pageTitle = `Page — ${baseTitle}`;
      canonical = `${baseDomain}/#(id?${encodeURIComponent(route.param)})`;
    }
  } else if (route.section === "admin") {
    robotsDirective = "noindex, nofollow";
    const sub = route.param && route.param !== "overview" ? `/${route.param}` : "";
    pageTitle = sub
      ? `${route.param!.toUpperCase()} — Admin Workspace — ${baseTitle}`
      : `Admin Workspace — ${baseTitle}`;
    canonical = `${baseDomain}/#/admin${sub}`;
  } else if (route.section === "not-found") {
    robotsDirective = "noindex, nofollow";
    pageTitle = `Page Not Found — ${baseTitle}`;
    canonical = `${baseDomain}/`;
  } else if (route.section !== "home") {
    const existingIds: ExistingPageId[] = [
      "about",
      "now",
      "contact",
      "projects",
      "journal",
      "knowledge",
      "privacy",
      "work",
    ];
    const customTitle = existingIds.includes(route.section as ExistingPageId)
      ? loc(getExistingPageConfig(route.section as ExistingPageId).customTitle, lang)
      : "";
    pageTitle = `${customTitle || route.section.toUpperCase()} — ${baseTitle}`;
    canonical = `${baseDomain}/#/${route.section}`;
  }

  const ogImage = resolveLinkPreviewImage(
    rawImageCandidate,
    data.website.ogImage || data.profileSettings.avatarUrl,
    baseDomain
  ).absoluteUrl;

  document.title = pageTitle;
  applyFaviconToDocument(data.website.faviconUrl);

  const upsertMeta = (attr: "name" | "property", key: string, value: string) => {
    if (!value) return;
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", value);
  };

  upsertMeta("name", "description", description);
  if (keywordsList.length > 0) {
    upsertMeta("name", "keywords", keywordsList.slice(0, 14).join(", "));
  }
  upsertMeta("name", "robots", robotsDirective);
  upsertMeta("property", "og:type", ogType);
  upsertMeta("property", "og:title", pageTitle);
  upsertMeta("property", "og:description", description);
  upsertMeta("property", "og:url", canonical);
  upsertMeta("property", "og:image", ogImage);
  upsertMeta("property", "og:image:alt", pageTitle);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", pageTitle);
  upsertMeta("name", "twitter:description", description);
  upsertMeta("name", "twitter:image", ogImage);

  const canonicalEl = document.querySelector('link[rel="canonical"]');
  if (canonicalEl) canonicalEl.setAttribute("href", canonical);

  let llmsAltEl = document.querySelector('link[rel="alternate"][title="LLMs.txt Agentic Index"]') as HTMLLinkElement | null;
  if (!llmsAltEl) {
    llmsAltEl = document.createElement("link");
    llmsAltEl.rel = "alternate";
    llmsAltEl.type = "text/plain";
    llmsAltEl.title = "LLMs.txt Agentic Index";
    document.head.appendChild(llmsAltEl);
  }
  llmsAltEl.href = `${baseDomain}/llms.txt`;

  const ld = buildStructuredDataJsonLd(data, route, lang);
  let scriptEl = document.getElementById("structured-data");
  if (!scriptEl) {
    scriptEl = document.createElement("script");
    scriptEl.id = "structured-data";
    scriptEl.setAttribute("type", "application/ld+json");
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = JSON.stringify(ld, null, 2);
}

export function buildGeneratedSvgFaviconDataUrl(options: {
  letter: string;
  bg: string;
  fg: string;
  accent?: string;
  shape: "rounded" | "circle" | "square";
}): string {
  const safeChar = (options.letter || "A").trim().slice(0, 2).replace(/[<>&"']/g, "") || "A";
  const bg = /^#[0-9a-fA-F]{3,8}$/.test(options.bg) ? options.bg : "#0f172a";
  const fg = /^#[0-9a-fA-F]{3,8}$/.test(options.fg) ? options.fg : "#ffffff";
  const accent = options.accent && /^#[0-9a-fA-F]{3,8}$/.test(options.accent) ? options.accent : "#2563eb";
  const rx = options.shape === "circle" ? "32" : options.shape === "rounded" ? "14" : "2";
  const fontSize = safeChar.length > 1 ? "26" : "34";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="${rx}" fill="${bg}"/><circle cx="50" cy="14" r="5" fill="${accent}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}" fill="${fg}">${safeChar}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function inferFaviconMimeType(href: string): string {
  const lower = href.trim().toLowerCase();
  if (lower.startsWith("data:image/svg+xml") || lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.startsWith("data:image/png") || lower.endsWith(".png")) return "image/png";
  if (lower.startsWith("data:image/webp") || lower.endsWith(".webp")) return "image/webp";
  if (lower.startsWith("data:image/x-icon") || lower.endsWith(".ico")) return "image/x-icon";
  return "image/png";
}

export function applyFaviconToDocument(faviconUrl?: string): void {
  if (typeof document === "undefined") return;
  const candidate = (faviconUrl || "").trim();
  const safeHref = candidate ? safeMediaUrl(candidate) || (candidate.startsWith("/") ? candidate : "") : "";
  const resolvedHref = safeHref || "/favicon.svg";
  const mime = inferFaviconMimeType(resolvedHref);

  const upsertLink = (rel: string) => {
    let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.type = mime;
    link.href = resolvedHref;
  };

  upsertLink("icon");
  upsertLink("shortcut icon");
  upsertLink("apple-touch-icon");
}
