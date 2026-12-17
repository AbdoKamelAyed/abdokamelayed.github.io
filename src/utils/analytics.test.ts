import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSearchIndex,
  calculateArticleScrollProgress,
  calculateReadingTimeMinutes,
  calculateScrollProgressState,
  countWords,
  extractArticleSummary,
  filterAndSortProjects,
  filterAndSortRepos,
  formatBytesCompact,
  getRelatedArticles,
  safeMediaUrl,
  safeUrl,
  searchDocuments,
  slugify,
  summarizeMonthlyContributions,
  validateCollectionSchema,
} from "./analytics";
import {
  constantTimeEqual,
  createAccountAfterGithubLogin,
  createGithubTokenAdminSession,
  evaluatePassphraseStrength,
  getActiveAdminSession,
  hashPassphrase,
  hashPassphrasePbkdf2,
  isAdminUsernameAvailable,
  registerAdminAccount,
  resetAdminCredential,
  validateAdminUsername,
  verifyAdminLogin,
} from "./adminAuth";
import {
  canAccessAdminModule,
  getDefaultModulesForRole,
  resolveEffectiveModules,
} from "./adminPermissions";
import {
  buildAdminRouteHref,
  buildCustomPageRouteHref,
  buildSurveyRouteHref,
  parseAppRoute,
  toLegacyRoute,
} from "./router";
import {
  buildSurveyAnalyticsSummary,
  exportSurveySubmissionsCsv,
  generateSampleSurveySubmissions,
  getSurveyFormByIdOrSlug,
  listSurveyForms,
  listSurveySubmissions,
  saveSurveyForm,
  submitSurveyResponse,
} from "./surveyForms";
import {
  applyBlockVisualStyle,
  copyBlockVisualStyle,
  createBlockHistory,
  createEmptyBlock,
  createPageFromTemplate,
  duplicatePageBlock,
  getCustomPageByIdOrSlug,
  getExistingPageByUniqueId,
  getExistingPageConfig,
  getHomePageLayoutSettings,
  insertBlockAtIndex,
  listCustomPages,
  pushBlockHistory,
  redoBlockHistory,
  reorderBlocksByDrag,
  saveCustomPage,
  saveExistingPageConfig,
  saveHomePageLayoutSettings,
  undoBlockHistory,
} from "./pageBuilder";
import {
  calculateIssueStats,
  getIsoWeekKey,
  getPeriodKeyForCadence,
  selectArticlesForIssue,
} from "./issues";
import { generatePdfBytes } from "./pdfMaker";
import {
  analyzeSeoAudit,
  applyPageSeoMetadata,
  buildGeneratedSvgFaviconDataUrl,
  buildStructuredDataJsonLd,
  evaluateAgenticAiReadiness,
  generateLlmsFullTxt,
  generateLlmsTxt,
  generateRobotsTxt,
  generateSitemapXml,
  inferFaviconMimeType,
  resolveArticleBestImageCandidate,
} from "./seoEngine";
import {
  analyzeTitleStrength,
  generateSeoSuggestions,
  mergeSuggestedKeywords,
  suggestArticleSeoMeta,
} from "./seoDataset";
import { extractTableOfContents, parseMarkdownBlocks, tokenizeInlineMarkdown } from "./markdown";
import {
  applyDesignThemeToDocument,
  BACKGROUND_PATTERN_OPTIONS,
  DEFAULT_DESIGN_THEME_ID,
  DESIGN_THEMES,
  getDesignThemeById,
  getPairedPolarityThemeId,
} from "./designThemes";
import {
  applyArticleFontScale,
  canStepFontScale,
  DEFAULT_FONT_SCALE,
  FONT_SCALES,
  getFontScaleDefinition,
  getFontScaleLabel,
  getNextFontScale,
  normalizeFontScale,
  stepFontScale,
} from "./typography";
import { buildBreadcrumbs } from "./breadcrumbs";
import { resolveSkeletonVariant } from "./skeletons";
import { normalizeCodeLanguage, tokenizeCode, tokenizeCodeLine } from "./codeHighlight";
import {
  computeAdminChartMetrics,
  computePositionSectionMetrics,
  computeRoleDashboardMetrics,
} from "./adminAnalytics";
import {
  authenticateGitHubTokenForAdmin,
  base64ToUtf8,
  buildGitHubRawUrl,
  createGitHubRelease,
  generateReleaseChangelog,
  readGitHubRepoFile,
  resolveGitHubSyncTargetFromSettings,
  sanitizeRepoStoragePath,
  splitRepoPath,
  uploadFileToGitHubRepo,
  utf8ToBase64,
  validateGitHubRepoTarget,
  verifyGitHubTokenConnection,
  writeTextFileToGitHubRepo,
} from "../services/githubStorageService";
import {
  clearEncryptedTokenVault,
  encryptAndSaveTokenVault,
  encryptGitHubToken,
  getEncryptedTokenVaultEnvelope,
  maskGitHubToken,
  purgeLegacyPlaintextGitHubTokens,
  TOKEN_VAULT_PBKDF2_ITERATIONS,
  unlockTokenVault,
  validateGitHubTokenFormat,
} from "./tokenVault";
import {
  computeSettingsSnapshotFingerprint,
  formatAutoSaveStatusCopy,
  shouldTriggerAutoSave,
  type SettingsAutoSaveSnapshotInput,
} from "./settingsAutoSave";
import {
  buildPlatformConnectionSummary,
  getPlatformHealthToneClasses,
  type PlatformConnectionInput,
} from "./platformConnectionStatus";
import {
  applySnapshotToDatasets,
  buildVersionsTimeline,
  clearWorkspaceSnapshots,
  createWorkspaceSnapshot,
  deleteWorkspaceSnapshot,
  filterVersionsTimeline,
  listWorkspaceSnapshots,
  saveWorkspaceSnapshot,
  suggestNextVersionTag,
  summarizeSnapshotDiff,
} from "./versionTimeline";
import { mapDatasetPathToRepoPath } from "../services/dataService";
import {
  buildDriveMultipartBody,
  formatDriveFilesQuery,
  mapDriveFileToMediaAsset,
} from "./googleDriveHelpers";
import {
  createInitialNetworkState,
  getNetworkNoticeCopy,
  reduceNetworkStatus,
} from "./networkStatus";
import {
  buildJournalPrintCoverMeta,
  buildKnowledgeArchiveCoverMeta,
  buildKnowledgePrintCoverMeta,
  formatReadingTimeLabel,
} from "./printMetadata";
import {
  buildGitHubHeatmapModel,
  computeIntensityThresholds,
  quantizeActivityLevel,
} from "./githubHeatmap";
import {
  createEmptyVisitStore,
  detectVisitorBrowser,
  exportVisitsCsv,
  extractTrafficSource,
  getAdminVisitAnalytics,
  getArticleViewCount,
  getPublicVisitInsights,
  mergeVisitEventsIntoStore,
  recordVisitEvent,
} from "./visitInsights";
import {
  buildSectionRouteHref,
  buildShortIdHref,
  CANONICAL_SECTION_SHORT_IDS,
  createShortUrlVersion,
  deleteShortUrlVersion,
  deterministicShortId,
  resolveShortUrlToken,
  setActiveShortUrlVersion,
  syncShortUrlDatasets,
} from "./shortUrlEngine";
import {
  buildSocialShareLinks,
  resolveAbsoluteShareUrl,
  resolveLinkPreviewImage,
} from "./socialShare";
import { buildWorkingNowItems } from "./workingNow";
import {
  buildSandboxedJsRunnerDoc,
  buildSandboxedPreviewDoc,
  evaluateJsonSnippet,
  getCodeRunnerMode,
  isRunnableCodeLanguage,
  stripBasicTypeScriptTypes,
} from "./codeRunner";
import {
  buildMediaUploadStatusSnapshot,
  countMediaAssetsByService,
  getMediaServiceToneClasses,
} from "./mediaUploadStatus";
import type { ArticleRecord, GitHubActivity, GitHubCommit, GitHubContributions, GitHubRepo, HubDatasets, KnowledgeEntry, MediaAssetRecord, ProjectRecord } from "../types/hub";

test("safeUrl allows safe schemes and blocks javascript/data URIs", () => {
  assert.equal(safeUrl("https://github.com/AbdoKamelAyed"), "https://github.com/AbdoKamelAyed");
  assert.equal(safeUrl("mailto:abdo@example.com"), "mailto:abdo@example.com");
  assert.equal(safeUrl("#/projects/demo"), "#/projects/demo");
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("data:text/html,<script>alert(1)</script>"), "");
});

test("slugify creates clean URL slugs", () => {
  assert.equal(slugify("ABDO — Personal Digital Hub"), "abdo-personal-digital-hub");
});

test("filterAndSortProjects filters by category/status/query and sorts featured first", () => {
  const sample: ProjectRecord[] = [
    {
      id: "p1",
      slug: "p1",
      name: { en: "Alpha Tool", ar: "ألفا" },
      shortDescription: { en: "CLI helper", ar: "أداة" },
      fullDescription: { en: "", ar: "" },
      category: "software-tools",
      status: "Beta",
      featured: false,
      sortOrder: 2,
      techStack: ["TypeScript"],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-02-01T00:00:00Z",
      source: "manual",
    },
    {
      id: "p2",
      slug: "p2",
      name: { en: "Beta Hub", ar: "بيتا" },
      shortDescription: { en: "Web platform", ar: "منصة" },
      fullDescription: { en: "", ar: "" },
      category: "web-applications",
      status: "Active",
      featured: true,
      sortOrder: 1,
      techStack: ["React"],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-15T00:00:00Z",
      source: "manual",
    },
  ];

  const allFeatured = filterAndSortProjects(sample, { query: "", category: "all", status: "all", sort: "featured", lang: "en" });
  assert.equal(allFeatured[0].id, "p2");

  const filtered = filterAndSortProjects(sample, { query: "TypeScript", category: "software-tools", status: "Beta", sort: "name", lang: "en" });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, "p1");
});

test("filterAndSortRepos handles active/archived/forks and star sorting", () => {
  const repos: GitHubRepo[] = [
    {
      id: "r1",
      name: "archived-lib",
      fullName: "AbdoKamelAyed/archived-lib",
      description: "Old lib",
      primaryLanguage: "JavaScript",
      languages: { JavaScript: 500 },
      stars: 10,
      forks: 2,
      openIssues: 0,
      sizeKb: 40,
      defaultBranch: "main",
      license: "MIT",
      topics: [],
      url: "https://github.com/AbdoKamelAyed/archived-lib",
      homepage: null,
      isArchived: true,
      isFork: false,
      isFeatured: false,
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-05-01T00:00:00Z",
      pushedAt: "2024-05-01T00:00:00Z",
      status: "archived",
      source: "github",
    },
    {
      id: "r2",
      name: "active-app",
      fullName: "AbdoKamelAyed/active-app",
      description: "Active TypeScript app",
      primaryLanguage: "TypeScript",
      languages: { TypeScript: 2000 },
      stars: 25,
      forks: 5,
      openIssues: 1,
      sizeKb: 120,
      defaultBranch: "main",
      license: "MIT",
      topics: ["web"],
      url: "https://github.com/AbdoKamelAyed/active-app",
      homepage: null,
      isArchived: false,
      isFork: false,
      isFeatured: true,
      createdAt: "2025-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      pushedAt: "2026-01-01T00:00:00Z",
      status: "active",
      source: "github",
    },
  ];

  const activeOnly = filterAndSortRepos(repos, { query: "", language: "all", state: "active", sort: "stars" });
  assert.equal(activeOnly.length, 1);
  assert.equal(activeOnly[0].name, "active-app");
});

test("summarizeMonthlyContributions aggregates calendar weeks cleanly", () => {
  const contrib: GitHubContributions = {
    id: "c",
    note: "",
    available: true,
    unavailableReason: null,
    totals: null,
    streaks: { currentStreak: 2, longestStreak: 2, mostActiveDay: null, weeklyTotals: [] },
    calendar: {
      totalContributions: 7,
      weeks: [
        {
          contributionDays: [
            { date: "2026-10-01", contributionCount: 3, weekday: 4 },
            { date: "2026-10-02", contributionCount: 2, weekday: 5 },
            { date: "2026-11-01", contributionCount: 2, weekday: 0 },
          ],
        },
      ],
    },
    createdAt: "",
    updatedAt: "",
    status: "synced",
    source: "graphql",
  };
  const monthly = summarizeMonthlyContributions(contrib);
  assert.deepEqual(monthly, [
    { month: "2026-11", count: 2 },
    { month: "2026-10", count: 5 },
  ]);
});

test("validateCollectionSchema catches missing fields and duplicate IDs", () => {
  const res = validateCollectionSchema({
    items: [
      { id: "dup", createdAt: "2026-01-01", updatedAt: "2026-01-01", status: "active", source: "manual" },
      { id: "dup", createdAt: "2026-01-01", updatedAt: "2026-01-01", status: "active", source: "" },
    ],
  });
  assert.equal(res.valid, false);
  assert.equal(res.errors.length, 2);
});

test("searchDocuments filters by category and query", () => {
  const hits = [
    { type: "project" as const, id: "1", title: "Suefco Portal", subtitle: "Industrial", meta: "React", route: "#/projects/1" },
    { type: "article" as const, id: "2", title: "GitHub Sync", subtitle: "Actions", meta: "CI", route: "#/journal/2" },
  ];
  assert.equal(searchDocuments(hits, "Suefco", "all").length, 1);
  assert.equal(searchDocuments(hits, "Suefco", "article").length, 0);
  assert.equal(formatBytesCompact(2048), "2.0 KB");
});

test("countWords and calculateReadingTimeMinutes compute reading time at 200 WPM", () => {
  assert.equal(countWords(""), 0);
  assert.equal(countWords("   hello   world \n\n test "), 3);
  assert.equal(calculateReadingTimeMinutes(""), 1);
  assert.equal(calculateReadingTimeMinutes(Array(200).fill("word").join(" ")), 1);
  assert.equal(calculateReadingTimeMinutes(Array(201).fill("word").join(" ")), 2);
  assert.equal(calculateReadingTimeMinutes(Array(650).fill("كلمة").join(" ")), 4);
});

test("calculateArticleScrollProgress and calculateScrollProgressState map scroll position and scrollability", () => {
  assert.equal(calculateArticleScrollProgress(0, 1500, 900, 1800), 0);
  assert.equal(calculateArticleScrollProgress(300, 1500, 900, 1800), 50);
  assert.equal(calculateArticleScrollProgress(600, 1500, 900, 1800), 100);
  assert.equal(calculateArticleScrollProgress(900, 1500, 900, 1800), 100);
  assert.equal(calculateArticleScrollProgress(0, 700, 900, 900), 0);

  assert.deepEqual(calculateScrollProgressState(0, 700, 900, 900), {
    progress: 0,
    scrollable: false,
  });
  assert.deepEqual(calculateScrollProgressState(450, 2400, 900, 2600), {
    progress: 30,
    scrollable: true,
  });
});

test("getRelatedArticles suggests up to 3 articles sharing tags or categories ranked by overlap", () => {
  const makeArt = (
    id: string,
    type: string,
    categories: string[],
    tags: string[],
    publishedAt: string
  ): ArticleRecord => ({
    id,
    slug: id,
    type,
    title: { en: id, ar: id },
    subtitle: { en: "", ar: "" },
    content: { en: "word ".repeat(50), ar: "كلمة ".repeat(50) },
    publishedAt,
    categories,
    tags,
    readingTimeMinutes: 1,
    featured: false,
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: "2026-11-25T00:00:00Z",
    status: "published",
    source: "manual",
  });

  const base = makeArt("base", "development-logs", ["development-logs"], ["architecture", "github-actions"], "2026-11-25");
  const list = [
    base,
    makeArt("a1", "technical-notes", ["technical-notes"], ["architecture", "github-actions"], "2026-11-20"),
    makeArt("a2", "development-logs", ["development-logs"], ["typescript"], "2026-11-24"),
    makeArt("a3", "articles", ["articles"], ["architecture"], "2026-11-22"),
    makeArt("a4", "development-logs", ["development-logs"], ["github-actions", "ci"], "2026-11-23"),
    makeArt("unrelated", "tutorials", ["tutorials"], ["css"], "2026-11-25"),
  ];

  const related = getRelatedArticles(base, list, 3);
  assert.equal(related.length, 3);
  assert.deepEqual(related.map((r) => r.id), ["a1", "a4", "a3"]);
  assert.equal(related.some((r) => r.id === "base" || r.id === "unrelated"), false);
});

test("parseMarkdownBlocks parses headings, lists, quotes, code fences, images, embeds, and inline tokens", () => {
  const md = "## Architecture\n\n[[embed:asset-code-pipeline|Pipeline Script]]\n\n![System diagram](/assets/diagram.png)\n\n> Clean separation.\n\n- Item **one**\n- Item [two](https://abdokamelayed.github.io)\n\n```ts\nconst x = 1;\n```";
  const blocks = parseMarkdownBlocks(md);
  assert.deepEqual(blocks.map((b) => b.type), ["h2", "embed", "img", "blockquote", "ul", "code"]);
  assert.deepEqual(blocks[1], { type: "embed", assetId: "asset-code-pipeline", caption: "Pipeline Script" });
  const tokens = tokenizeInlineMarkdown("Hello **bold** and `code`");
  assert.equal(tokens.length, 4);
  assert.equal(tokens[1].type, "bold");
  assert.equal(tokens[3].type, "code");
});

test("PBKDF2-SHA-256 hashing, passphrase strength check, and constantTimeEqual work reliably", async () => {
  const h1 = await hashPassphrase("secret-pass", "salt123");
  const h2 = await hashPassphrase("secret-pass", "salt123");
  assert.equal(h1.length, 64);
  assert.equal(constantTimeEqual(h1, h2), true);
  assert.equal(constantTimeEqual(h1, "short"), false);

  const p1 = await hashPassphrasePbkdf2("StrongPass!2026", "salthex123", 1000);
  const p2 = await hashPassphrasePbkdf2("StrongPass!2026", "salthex123", 1000);
  const p3 = await hashPassphrasePbkdf2("Different!2026", "salthex123", 1000);
  assert.equal(p1.length, 64);
  assert.equal(p1, p2);
  assert.notEqual(p1, p3);

  assert.equal(evaluatePassphraseStrength("short").valid, false);
  assert.equal(evaluatePassphraseStrength("AbdoHub#2026").valid, true);
});

test("extractArticleSummary prefers abstract property and falls back to stripped first paragraph", () => {
  const withAbstract = extractArticleSummary(
    {
      abstract: { en: "Concise **dataset** abstract.", ar: "ملخص **بيانات**." },
      content: { en: "Body paragraph here.", ar: "فقرة." },
    },
    "en"
  );
  assert.deepEqual(withAbstract, { text: "Concise dataset abstract.", source: "abstract" });

  const fromFirstPara = extractArticleSummary(
    {
      content: {
        en: "## Heading\n\n[[embed:asset-pdf-brief]]\n\nFirst **key** insight from [the docs](https://example.com) with `code`.\n\nSecond paragraph.",
        ar: "الفقرة الأولى هنا.",
      },
    },
    "en"
  );
  assert.deepEqual(fromFirstPara, {
    text: "First key insight from the docs with code.",
    source: "excerpt",
  });
});

test("extractTableOfContents extracts H2/H3 headings with deduplicated anchor IDs", () => {
  const md = [
    "## **System** Overview",
    "",
    "Some prose.",
    "",
    "### Data Pipeline",
    "",
    "```bash",
    "## Not a heading inside code fence",
    "```",
    "",
    "### Data Pipeline",
  ].join("\n");

  const toc = extractTableOfContents(md);
  assert.deepEqual(toc, [
    { id: "system-overview", level: 2, title: "System Overview" },
    { id: "data-pipeline", level: 3, title: "Data Pipeline" },
    { id: "data-pipeline-2", level: 3, title: "Data Pipeline" },
  ]);
});

test("Journal Issues logic buckets Weekly/Monthly/Annual periods and filters by topic or manual list", () => {
  assert.equal(getIsoWeekKey("2026-11-25"), "2026-W48");
  assert.equal(getPeriodKeyForCadence("2026-11-25", "monthly"), "2026-11");
  assert.equal(getPeriodKeyForCadence("2026-11-25", "annual"), "2026");

  const arts: ArticleRecord[] = [
    {
      id: "a1",
      slug: "a1",
      type: "development-logs",
      title: { en: "One", ar: "١" },
      subtitle: { en: "", ar: "" },
      content: { en: "word ".repeat(220), ar: "كلمة" },
      publishedAt: "2026-11-25",
      categories: ["development-logs"],
      tags: ["architecture", "ci"],
      readingTimeMinutes: 2,
      featured: false,
      createdAt: "",
      updatedAt: "",
      status: "published",
      source: "manual",
    },
    {
      id: "a2",
      slug: "a2",
      type: "articles",
      title: { en: "Two", ar: "٢" },
      subtitle: { en: "", ar: "" },
      content: { en: "word ".repeat(50), ar: "كلمة" },
      publishedAt: "2026-10-12",
      categories: ["articles"],
      tags: ["css"],
      readingTimeMinutes: 1,
      featured: false,
      createdAt: "",
      updatedAt: "",
      status: "published",
      source: "manual",
    },
  ];

  const monthly = selectArticlesForIssue(arts, { cadence: "monthly", selectionMode: "period", periodKey: "2026-11" });
  assert.deepEqual(monthly.map((a) => a.id), ["a1"]);

  const byTopic = selectArticlesForIssue(arts, { cadence: "annual", selectionMode: "topic", periodKey: "2026", topics: ["architecture"] });
  assert.deepEqual(byTopic.map((a) => a.id), ["a1"]);

  const stats = calculateIssueStats(arts, "en");
  assert.equal(stats.articleCount, 2);
  assert.equal(stats.totalWords, 270);
  assert.equal(stats.totalReadingMinutes, 3);
});

test("PDF Maker generates valid PDF 1.4 binary bytes and SEO Engine emits XML sitemap", () => {
  const bytes = generatePdfBytes({
    kicker: "ABDO HUB | EDITION 01",
    title: "Zero-Backend Engineering Monograph",
    subtitle: "Technical brief",
    metadataLine: "By Abdo Kamel | 2026-11-25",
    editorialNote: "Foreword paragraph summarizing this edition.",
    sections: [
      {
        title: "Chapter One",
        markdownContent: "## Section\n\nParagraph text with `inline` code.\n\n- Bullet one\n- Bullet two",
        tags: ["architecture"],
      },
    ],
  });
  const text = new TextDecoder().decode(bytes);
  assert.equal(text.startsWith("%PDF-1.4"), true);
  assert.equal(text.includes("%%EOF"), true);
  assert.equal(text.includes("Zero-Backend Engineering Monograph"), true);

  const mockData = {
    website: {
      id: "w",
      siteName: "ABDO — Personal Digital Hub & Intelligence",
      shortTitle: "ABDO",
      domain: "https://abdokamelayed.github.io",
      defaultLanguage: "en",
      supportedLanguages: ["en", "ar"],
      defaultTheme: "light",
      defaultGlassMode: false,
      primaryAccent: "#0f172a",
      secondaryAccent: "#2563eb",
      seoDescription: { en: "Comprehensive developer portfolio and technical journal by Abdo Kamel covering software systems.", ar: "موقع ووصف تعريفي كامل باللغة العربية لتوثيق المشاريع والمقالات الهندسية." },
      createdAt: "",
      updatedAt: "2026-11-25",
      status: "active",
      source: "test",
      version: "1.0.0",
    },
    profileSettings: {
      id: "p",
      fullName: { en: "Abdo Kamel", ar: "عبدو كامل" },
      githubUsername: "AbdoKamelAyed",
      avatarUrl: "/src/assets/images/author_abdo_portrait_1795606693025.jpg",
      headline: { en: "Software Architect", ar: "مهندس" },
      shortBio: { en: "Bio", ar: "نبذة" },
      mission: { en: "", ar: "" },
      careerDirection: { en: "", ar: "" },
      technicalInterests: [],
      selectedAchievements: [],
      contact: { email: "", github: "", linkedin: "", website: "", otherLinks: [] },
      createdAt: "",
      updatedAt: "2026-11-25",
      status: "active",
      source: "test",
    },
    projects: [],
    articles: [],
    issues: [],
  } as unknown as HubDatasets;

  const audit = analyzeSeoAudit(mockData, "en");
  assert.equal(audit.some((c) => c.id === "seo-canonical" && c.status === "pass"), true);
  const xml = generateSitemapXml(mockData);
  assert.equal(xml.includes("<urlset"), true);
  assert.equal(generateRobotsTxt(mockData.website.domain).includes("Sitemap: https://abdokamelayed.github.io/sitemap.xml"), true);
});

test("15 Design Directions registry provides unique, valid, contrast-paired themes", () => {
  assert.ok(DESIGN_THEMES.length >= 15);
  const ids = new Set(DESIGN_THEMES.map((t) => t.id));
  const orders = new Set(DESIGN_THEMES.map((t) => t.order));
  assert.equal(ids.size, DESIGN_THEMES.length);
  assert.equal(orders.size, DESIGN_THEMES.length);

  const hexPattern = /^#[0-9a-f]{6}$/i;
  for (const theme of DESIGN_THEMES) {
    assert.ok(theme.name.en && theme.name.ar);
    assert.ok(theme.directionGuide.en.length > 20 && theme.directionGuide.ar.length > 15);
    assert.ok(hexPattern.test(theme.tokens.bg));
    assert.ok(hexPattern.test(theme.tokens.surfaceElevated));
    assert.ok(hexPattern.test(theme.tokens.text));
    assert.ok(hexPattern.test(theme.tokens.secondary));

    const opposite = theme.polarity === "dark" ? "light" : "dark";
    const paired = getDesignThemeById(getPairedPolarityThemeId(theme.id, opposite));
    assert.equal(paired.polarity, opposite);
  }

  assert.equal(getDesignThemeById("non-existent-id").id, DEFAULT_DESIGN_THEME_ID);
});

test("Font scale helpers normalize inputs and cycle small -> medium -> large -> small", () => {
  assert.equal(normalizeFontScale(null), DEFAULT_FONT_SCALE);
  assert.equal(normalizeFontScale("invalid"), "medium");
  assert.equal(normalizeFontScale("small"), "small");
  assert.equal(normalizeFontScale("large"), "large");

  assert.equal(getNextFontScale("small"), "medium");
  assert.equal(getNextFontScale("medium"), "large");
  assert.equal(getNextFontScale("large"), "small");

  assert.equal(FONT_SCALES.small.rootFontSizePx < FONT_SCALES.medium.rootFontSizePx, true);
  assert.equal(FONT_SCALES.medium.rootFontSizePx < FONT_SCALES.large.rootFontSizePx, true);
  assert.equal(getFontScaleDefinition("large").rootFontSizePx, 18);
  assert.equal(getFontScaleLabel("small", "en"), "Small");
  assert.equal(getFontScaleLabel("large", "ar"), "كبير");
});

test("buildSearchIndex and searchDocuments rank title hits first and support multi-word queries across articles, projects, knowledge, and issues", () => {
  const sampleHub = {
    projects: [
      {
        id: "proj-portal",
        slug: "suefco-portal",
        name: { en: "Architecture Hub Portal", ar: "بوابة" },
        shortDescription: { en: "Modular frontend system", ar: "نظام" },
        fullDescription: { en: "Detailed portal implementation notes", ar: "تفاصيل" },
        category: "web-applications",
        status: "Active",
        featured: true,
        sortOrder: 1,
        techStack: ["TypeScript", "React"],
        createdAt: "",
        updatedAt: "",
        source: "manual",
      },
    ],
    articles: [
      {
        id: "art-body",
        slug: "deploy-log",
        type: "development-logs",
        title: { en: "Deployment Notes", ar: "ملاحظات" },
        subtitle: { en: "Static releases", ar: "إصدارات" },
        abstract: { en: "Notes on zero-backend pages deployment.", ar: "ملخص" },
        content: { en: "We use a clean architecture pattern for pages.", ar: "محتوى" },
        publishedAt: "2026-11-25",
        categories: ["development-logs"],
        tags: ["ci"],
        readingTimeMinutes: 2,
        featured: false,
        createdAt: "",
        updatedAt: "",
        status: "published",
        source: "manual",
      },
      {
        id: "art-title",
        slug: "architecture-manifesto",
        type: "articles",
        title: { en: "System Architecture Guide", ar: "دليل المعمارية" },
        subtitle: { en: "Zero-backend pages", ar: "صفحات" },
        content: { en: "Deep dive into modular static hubs.", ar: "شرح" },
        publishedAt: "2026-11-24",
        categories: ["articles"],
        tags: ["architecture"],
        readingTimeMinutes: 3,
        featured: true,
        createdAt: "",
        updatedAt: "",
        status: "published",
        source: "manual",
      },
    ],
    knowledge: [
      {
        id: "know-1",
        title: { en: "Incremental Simplicity", ar: "البساطة التدريجية" },
        summary: { en: "Design systems with clear boundaries and architecture.", ar: "ملخص" },
        category: "systems-engineering",
        entryType: "principle",
        tags: ["architecture", "design"],
        sourceAttribution: "Internal Handbook",
        createdAt: "",
        updatedAt: "",
        status: "active",
        source: "manual",
      },
    ],
    issues: [
      {
        id: "iss-1",
        slug: "edition-01",
        issueNumber: "ISSUE #01",
        title: { en: "November Architecture Digest", ar: "نشرة" },
        subtitle: { en: "Monthly compilation", ar: "تجميع" },
        cadence: "monthly",
        selectionMode: "period",
        periodKey: "2026-11",
        articleIds: ["art-title"],
        topics: ["architecture"],
        editorialNote: { en: "Curated monthly readings.", ar: "قراءات" },
        publishedAt: "2026-11-25",
        createdAt: "",
        updatedAt: "",
        status: "published",
        source: "manual",
      },
    ],
    github: { repositories: [] },
    experience: { items: [] },
  } as unknown as HubDatasets;

  const index = buildSearchIndex(sampleHub, "en");
  assert.equal(index.length, 5);

  // Title match ("System Architecture Guide") must outrank body-only match ("Deployment Notes")
  const archHits = searchDocuments(index, "architecture", "all");
  assert.equal(archHits.length, 5);
  assert.equal(archHits[0].title.includes("Architecture"), true);
  assert.equal(archHits[archHits.length - 1].id, "art-body");

  // Multi-word AND query matching across abstract/subtitle & body
  const multiWord = searchDocuments(index, "zero-backend pages", "article");
  assert.equal(multiWord.length, 2);
  assert.equal(multiWord[0].id, "art-title");

  // Category filtering works for knowledge & issues
  const knowHits = searchDocuments(index, "simplicity", "knowledge");
  assert.equal(knowHits.length, 1);
  assert.equal(knowHits[0].route.startsWith("#id?"), true);

  const issueHits = searchDocuments(index, "november", "issue");
  assert.equal(issueHits.length, 1);
  assert.equal(issueHits[0].route.startsWith("#id?"), true);
});

test("buildBreadcrumbs builds dynamic bilingual hierarchy trails for sections, projects, articles, and journal issues", () => {
  const hub = {
    projects: [
      {
        id: "p1",
        slug: "abdo-hub",
        name: { en: "ABDO Hub", ar: "منصة عبدو" },
      },
    ],
    articles: [
      {
        id: "a1",
        slug: "zero-backend-pages",
        title: { en: "Zero-Backend Architecture", ar: "معمارية بدون خادم" },
      },
    ],
    issues: [
      {
        id: "i1",
        slug: "week-48",
        issueNumber: "ED. 03",
        title: { en: "Modular Systems Digest", ar: "نشرة الأنظمة" },
      },
    ],
  } as unknown as HubDatasets;

  // Home omits breadcrumb trail
  assert.deepEqual(buildBreadcrumbs({ section: "home" }, hub, "en"), []);

  // Top-level section
  assert.deepEqual(buildBreadcrumbs({ section: "projects" }, hub, "en"), [
    { id: "home", label: "Home", href: "#id?1000", current: false },
    { id: "projects", label: "Projects", href: "#id?1004", current: true },
  ]);

  // Project detail resolves localized title
  assert.deepEqual(buildBreadcrumbs({ section: "projects", param: "abdo-hub" }, hub, "en"), [
    { id: "home", label: "Home", href: "#id?1000", current: false },
    { id: "projects", label: "Projects", href: "#id?1004", current: false },
    {
      id: "project-abdo-hub",
      label: "ABDO Hub",
      href: buildShortIdHref(deterministicShortId("project:p1")),
      current: true,
    },
  ]);

  // Article detail
  assert.deepEqual(buildBreadcrumbs({ section: "journal", param: "zero-backend-pages" }, hub, "en"), [
    { id: "home", label: "Home", href: "#id?1000", current: false },
    { id: "journal", label: "Journal", href: "#id?1005", current: false },
    {
      id: "article-zero-backend-pages",
      label: "Zero-Backend Architecture",
      href: buildShortIdHref(deterministicShortId("article:a1")),
      current: true,
    },
  ]);

  // Journal Issues index & nested Issue Edition in Arabic (RTL)
  assert.deepEqual(buildBreadcrumbs({ section: "journal", param: "issues" }, hub, "ar"), [
    { id: "home", label: "الرئيسية", href: "#id?1000", current: false },
    { id: "journal", label: "المدونة", href: "#id?1005", current: false },
    { id: "journal-issues", label: "الأعداد والإصدارات", href: "#id?1010", current: true },
  ]);

  assert.deepEqual(buildBreadcrumbs({ section: "journal", param: "issues", subParam: "week-48" }, hub, "ar"), [
    { id: "home", label: "الرئيسية", href: "#id?1000", current: false },
    { id: "journal", label: "المدونة", href: "#id?1005", current: false },
    { id: "journal-issues", label: "الأعداد والإصدارات", href: "#id?1010", current: false },
    {
      id: "issue-week-48",
      label: "ED. 03 — نشرة الأنظمة",
      href: buildShortIdHref(deterministicShortId("issue:i1")),
      current: true,
    },
  ]);

  // Unknown or malformed encoded param falls back cleanly without throwing
  const fallback = buildBreadcrumbs({ section: "journal", param: "%E0%A4%A" }, hub, "en");
  assert.equal(fallback.length, 3);
  assert.equal(fallback[2].label, "%E0%A4%A");
  assert.equal(fallback[2].current, true);
});

test("resolveSkeletonVariant maps every route and sub-route to a dedicated section skeleton", () => {
  assert.equal(resolveSkeletonVariant({ section: "home" }), "home");
  assert.equal(resolveSkeletonVariant({ section: "projects" }), "projects-grid");
  assert.equal(resolveSkeletonVariant({ section: "projects", param: "abdo-hub" }), "project-detail");
  assert.equal(resolveSkeletonVariant({ section: "journal" }), "journal-list");
  assert.equal(resolveSkeletonVariant({ section: "journal", param: "zero-backend" }), "article-detail");
  assert.equal(resolveSkeletonVariant({ section: "journal", param: "issues" }), "journal-issues");
  assert.equal(resolveSkeletonVariant({ section: "journal", param: "issues", subParam: "week-48" }), "issue-detail");
  assert.equal(resolveSkeletonVariant({ section: "github" }), "github");
  assert.equal(resolveSkeletonVariant({ section: "work" }), "work");
  assert.equal(resolveSkeletonVariant({ section: "knowledge" }), "knowledge");
  assert.equal(resolveSkeletonVariant({ section: "about" }), "about");
  assert.equal(resolveSkeletonVariant({ section: "contact" }), "contact");
  assert.equal(resolveSkeletonVariant({ section: "admin" }), "admin");
});

test("stepFontScale and canStepFontScale clamp cleanly at small and large bounds", () => {
  assert.equal(stepFontScale("small", -1), "small");
  assert.equal(stepFontScale("small", 1), "medium");
  assert.equal(stepFontScale("medium", 1), "large");
  assert.equal(stepFontScale("large", 1), "large");
  assert.equal(stepFontScale("large", -1), "medium");

  assert.equal(canStepFontScale("small", -1), false);
  assert.equal(canStepFontScale("small", 1), true);
  assert.equal(canStepFontScale("medium", -1), true);
  assert.equal(canStepFontScale("medium", 1), true);
  assert.equal(canStepFontScale("large", 1), false);
  assert.equal(canStepFontScale("large", -1), true);
});

test("tokenizeCode highlights keywords, strings, numbers, multi-line block comments, Python comments, and JSON property keys", () => {
  assert.equal(normalizeCodeLanguage("tsx"), "typescript");
  assert.equal(normalizeCodeLanguage("sh"), "bash");

  const tsResult = tokenizeCode('/* header\n   note */\nconst total: number = 42;\nreturn "ok";', "ts");
  assert.equal(tsResult.normalizedLanguage, "typescript");
  assert.equal(tsResult.lines.length, 4);
  assert.equal(tsResult.lines[0][0].type, "comment");
  assert.equal(tsResult.lines[1][0].type, "comment");
  assert.equal(tsResult.lines[2].some((t) => t.type === "keyword" && t.value === "const"), true);
  assert.equal(tsResult.lines[2].some((t) => t.type === "type" && t.value === "number"), true);
  assert.equal(tsResult.lines[2].some((t) => t.type === "number" && t.value === "42"), true);
  assert.equal(tsResult.lines[3].some((t) => t.type === "string" && t.value === '"ok"'), true);

  const pyTokens = tokenizeCodeLine("def sync(): # comment", "python");
  assert.equal(pyTokens.some((t) => t.type === "keyword" && t.value === "def"), true);
  assert.equal(pyTokens.some((t) => t.type === "function" && t.value === "sync"), true);
  assert.equal(pyTokens.some((t) => t.type === "comment" && t.value === "# comment"), true);

  const jsonTokens = tokenizeCodeLine('  "siteName": "ABDO Hub"', "json");
  assert.equal(jsonTokens.some((t) => t.type === "property" && t.value === '"siteName"'), true);
  assert.equal(jsonTokens.some((t) => t.type === "string" && t.value === '"ABDO Hub"'), true);
});

test("computeAdminChartMetrics aggregates timeline, media mix, top repos, and publish health", () => {
  const sample = {
    allArticlesRaw: [
      { id: "a1", publishedAt: "2026-10-12", createdAt: "2026-10-12", status: "published" },
      { id: "a2", publishedAt: "2026-11-05", createdAt: "2026-11-05", status: "draft" },
    ],
    projects: [
      { id: "p1", createdAt: "2026-11-01", updatedAt: "2026-11-10", status: "Active" },
    ],
    allIssuesRaw: [
      { id: "i1", publishedAt: "2026-11-20", createdAt: "2026-11-20", status: "published" },
    ],
    allKnowledgeRaw: [
      { id: "k1", createdAt: "2026-11-22", updatedAt: "2026-11-22", status: "published" },
    ],
    mediaAssets: [
      { id: "m1", mediaType: "pdf", sizeBytes: 1000 },
      { id: "m2", mediaType: "code", sizeBytes: 500 },
    ],
    github: {
      repositories: [
        { id: "r1", name: "alpha", stars: 15, forks: 2, sizeKb: 100, primaryLanguage: "TypeScript" },
        { id: "r2", name: "beta", stars: 3, forks: 1, sizeKb: 40, primaryLanguage: "Python" },
      ],
    },
  } as unknown as HubDatasets;

  const metrics = computeAdminChartMetrics(sample);
  assert.equal(metrics.timeline.length, 2);
  assert.equal(metrics.timeline[1].month, "2026-11");
  assert.equal(metrics.timeline[1].total, 4);

  const pdfBucket = metrics.mediaMix.find((b) => b.type === "pdf");
  assert.equal(pdfBucket?.count, 1);
  assert.equal(pdfBucket?.sharePercent, 50);

  assert.equal(metrics.topRepos[0].name, "alpha");
  assert.equal(metrics.publishHealth.find((p) => p.label === "Articles")?.published, 1);
  assert.equal(metrics.publishHealth.find((p) => p.label === "Articles")?.draft, 1);
});

test("GitHub storage path sanitizer and repo validator reject traversal and build valid raw URLs", () => {
  assert.equal(validateGitHubRepoTarget({ owner: "AbdoKamelAyed", repo: "hub-assets", branch: "main" }).valid, true);
  assert.equal(validateGitHubRepoTarget({ owner: "bad/owner", repo: "hub", branch: "main" }).valid, false);
  assert.equal(validateGitHubRepoTarget({ owner: "Abdo", repo: "hub", branch: "feat/../bad" }).valid, false);

  assert.equal(sanitizeRepoStoragePath("/media/guides/", "diagram v1.png"), "media/guides/diagram v1.png");
  assert.equal(sanitizeRepoStoragePath("media/../secrets", "key.txt"), null);
  assert.equal(sanitizeRepoStoragePath("media\\bad", "a.png"), null);

  assert.equal(
    buildGitHubRawUrl("AbdoKamelAyed", "hub", "main", "media/hello world.png"),
    "https://raw.githubusercontent.com/AbdoKamelAyed/hub/main/media/hello%20world.png"
  );
});

test("networkStatus state machine transitions cleanly across offline, dismiss, online, and auto-clear", () => {
  const initialOnline = createInitialNetworkState(true);
  assert.deepEqual(initialOnline, { isOnline: true, notice: "none", dismissed: false });

  // Staying online when already online does not show a reconnected banner
  const stillOnline = reduceNetworkStatus(initialOnline, "online");
  assert.equal(stillOnline.notice, "none");

  // Going offline shows offline banner even if previously dismissed
  const wentOffline = reduceNetworkStatus(initialOnline, "offline");
  assert.deepEqual(wentOffline, { isOnline: false, notice: "offline", dismissed: false });

  const dismissedOffline = reduceNetworkStatus(wentOffline, "dismiss");
  assert.equal(dismissedOffline.dismissed, true);

  // Going offline again resets dismissed flag
  const offlineAgain = reduceNetworkStatus(dismissedOffline, "offline");
  assert.equal(offlineAgain.dismissed, false);

  // Coming back online from offline surfaces reconnected notice until auto-cleared
  const reconnected = reduceNetworkStatus(dismissedOffline, "online");
  assert.deepEqual(reconnected, { isOnline: true, notice: "reconnected", dismissed: false });

  // Duplicate browser "online" event does not prematurely clear reconnected banner
  const reconnectedTwice = reduceNetworkStatus(reconnected, "online");
  assert.deepEqual(reconnectedTwice, { isOnline: true, notice: "reconnected", dismissed: false });

  const cleared = reduceNetworkStatus(reconnectedTwice, "auto-clear");
  assert.deepEqual(cleared, { isOnline: true, notice: "none", dismissed: false });

  assert.equal(getNetworkNoticeCopy("offline", "en")?.title, "Connection lost");
  assert.equal(getNetworkNoticeCopy("reconnected", "ar")?.title, "تمت استعادة الاتصال");
  assert.equal(getNetworkNoticeCopy("none", "en"), null);
});

test("printMetadata builders format Journal and Knowledge cover page title, date, and reading time", () => {
  const sampleArticle = {
    id: "art-1",
    slug: "test-article",
    type: "articles",
    title: { en: "Print Architecture", ar: "معمارية الطباعة" },
    subtitle: { en: "Clean stylesheets", ar: "أنماط نظيفة" },
    content: { en: "word ".repeat(450), ar: "كلمة ".repeat(250) },
    publishedAt: "2026-11-26",
    categories: ["articles"],
    tags: ["css", "print"],
    readingTimeMinutes: 3,
    featured: true,
    createdAt: "2026-11-26",
    updatedAt: "2026-11-26",
    status: "published",
    source: "manual",
  } as ArticleRecord;

  const journalCover = buildJournalPrintCoverMeta({
    article: sampleArticle,
    siteName: "ABDO Hub",
    authorName: "Abdo Kamel",
    authorHandle: "@AbdoKamelAyed",
    formattedDate: "Nov 26, 2026",
    summaryText: "A concise abstract.",
    lang: "en",
  });
  assert.equal(journalCover.title, "Print Architecture");
  assert.equal(journalCover.dateLabel, "Nov 26, 2026");
  assert.equal(journalCover.readingTimeMinutes, 3);
  assert.equal(journalCover.readingTimeLabel, "3 min read");
  assert.equal(journalCover.authorLabel, "Abdo Kamel (@AbdoKamelAyed)");

  const sampleKnowledge = {
    id: "know-1",
    title: { en: "Zero-Allocation Parsers", ar: "محللات بدون تخصيص" },
    summary: { en: "word ".repeat(220), ar: "ملخص ".repeat(220) },
    category: "systems",
    entryType: "verified-reference",
    tags: ["performance"],
    sourceAttribution: "Engineering Notes",
    createdAt: "2026-11-20",
    updatedAt: "2026-11-25",
    status: "published",
    source: "manual",
  } as KnowledgeEntry;

  const knowledgeCover = buildKnowledgePrintCoverMeta({
    entry: sampleKnowledge,
    siteName: "ABDO Hub",
    formattedDate: "Nov 25, 2026",
    lang: "en",
  });
  assert.equal(knowledgeCover.title, "Zero-Allocation Parsers");
  assert.equal(knowledgeCover.dateLabel, "Nov 25, 2026");
  assert.equal(knowledgeCover.readingTimeMinutes, 2);
  assert.equal(knowledgeCover.readingTimeLabel, "2 min read");

  const archiveCover = buildKnowledgeArchiveCoverMeta({
    entries: [sampleKnowledge],
    siteName: "ABDO Hub",
    formattedDate: "Nov 26, 2026",
    lang: "ar",
  });
  assert.equal(archiveCover.readingTimeMinutes, 2);
  assert.equal(formatReadingTimeLabel(2, "ar"), "2 دقيقة قراءة");
});

test("Google Drive multipart builder, query escaping, and MediaAssetRecord mapper work reliably", () => {
  assert.equal(formatDriveFilesQuery(), "trashed = false");
  assert.equal(formatDriveFilesQuery("abdo's file"), "trashed = false and name contains 'abdo\\'s file'");

  const bytes = new TextEncoder().encode("hello-drive");
  const { bodyBytes, contentTypeHeader } = buildDriveMultipartBody({
    fileName: "report.pdf",
    mimeType: "application/pdf",
    fileBytes: bytes,
    boundary: "test_boundary",
  });
  assert.equal(contentTypeHeader, "multipart/related; boundary=test_boundary");
  const textBody = new TextDecoder().decode(bodyBytes);
  assert.equal(textBody.includes('"name":"report.pdf"'), true);
  assert.equal(textBody.includes("hello-drive"), true);

  const asset = mapDriveFileToMediaAsset({
    driveFile: {
      id: "drv123456",
      name: "diagram.png",
      mimeType: "image/png",
      size: "4096",
      webViewLink: "https://drive.google.com/file/d/drv123456/view",
      modifiedTime: "2026-11-28T00:00:00Z",
    },
    captionOverride: "System chart",
  });
  assert.equal(asset.mediaType, "image");
  assert.equal(asset.source, "google-drive");
  assert.equal(asset.url, "https://drive.google.com/file/d/drv123456/view");
  assert.equal(asset.sizeBytes, 4096);
});

test("GitHub dataset path mapping, splitRepoPath, and UTF-8 base64 round-trip cleanly", () => {
  assert.equal(mapDatasetPathToRepoPath("./data/projects/projects.json"), "public/data/projects/projects.json");
  assert.equal(mapDatasetPathToRepoPath("public/data/settings/website.json"), "public/data/settings/website.json");
  assert.deepEqual(splitRepoPath("public/data/projects/projects.json"), {
    folder: "public/data/projects",
    fileName: "projects.json",
  });

  const sampleJson = JSON.stringify({ title: "منصة عبدو — ABDO Hub" });
  assert.equal(base64ToUtf8(utf8ToBase64(sampleJson)), sampleJson);
});

test("Central router parses public, nested, admin workspace, and not-found routes cleanly", () => {
  assert.deepEqual(parseAppRoute(""), { kind: "home", path: "#id?1000" });
  assert.deepEqual(parseAppRoute("#/projects/abdo%20hub"), {
    kind: "project-detail",
    slugOrId: "abdo hub",
    path: "#/projects/abdo%20hub",
  });
  assert.deepEqual(parseAppRoute("#/journal/issues/issue-01"), {
    kind: "issue-detail",
    slugOrId: "issue-01",
    path: "#/journal/issues/issue-01",
  });
  assert.deepEqual(parseAppRoute("#/admin"), {
    kind: "admin",
    adminSection: "overview",
    path: "#/admin",
  });
  assert.deepEqual(parseAppRoute("#/admin/access"), {
    kind: "admin",
    adminSection: "access",
    path: "#/admin/access",
  });
  assert.equal(buildAdminRouteHref("github"), "#/admin/github");
  assert.equal(buildAdminRouteHref("overview"), "#/admin");

  const unknownTop = parseAppRoute("#/unknown-section");
  assert.equal(unknownTop.kind, "not-found");
  assert.equal(toLegacyRoute(unknownTop).section, "not-found");

  const unknownAdmin = parseAppRoute("#/admin/bogus");
  assert.equal(unknownAdmin.kind, "admin");
  if (unknownAdmin.kind === "admin") {
    assert.equal(unknownAdmin.adminSection, "overview");
    assert.equal(unknownAdmin.invalidSubSection, "bogus");
  }
});

test("Admin workspace permissions enforce Owner-only modules and custom per-administrator overrides", () => {
  const ownerMods = getDefaultModulesForRole("Owner");
  assert.equal(ownerMods.includes("access"), true);
  assert.equal(ownerMods.includes("settings"), true);

  const authorMods = getDefaultModulesForRole("Author");
  assert.deepEqual(authorMods, ["overview", "editor", "media", "knowledge"]);
  assert.equal(canAccessAdminModule({ role: "Author" }, "access"), false);
  assert.equal(canAccessAdminModule({ role: "Author" }, "settings"), false);
  assert.equal(canAccessAdminModule({ role: "Author" }, "editor"), true);

  // Custom override grants an Author access to Projects, while ownerOnly "access" stays blocked
  const customAuthor = {
    role: "Author" as const,
    allowedModules: ["editor" as const, "projects" as const, "access" as const],
  };
  const resolved = resolveEffectiveModules(customAuthor);
  assert.equal(resolved.includes("overview"), true);
  assert.equal(resolved.includes("projects"), true);
  assert.equal(resolved.includes("access"), false);
  assert.equal(canAccessAdminModule(customAuthor, "projects"), true);
  assert.equal(canAccessAdminModule(customAuthor, "access"), false);
});

test("registerAdminAccount disables public registration after Owner bootstrap unless authorizedByOwner is set", async () => {
  const mem = new Map<string, string>();
  const origLocal = (globalThis as Record<string, unknown>).localStorage;
  const origSession = (globalThis as Record<string, unknown>).sessionStorage;
  const makeStore = () => ({
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
  });
  (globalThis as Record<string, unknown>).localStorage = makeStore();
  (globalThis as Record<string, unknown>).sessionStorage = makeStore();

  try {
    resetAdminCredential();
    // First-time setup always provisions an Owner even if another role is passed
    const ownerRes = await registerAdminAccount({
      username: "root.owner",
      passphrase: "OwnerPass#2026",
      role: "Author",
    });
    assert.equal(ownerRes.ok, true);
    assert.equal(ownerRes.account?.role, "Owner");

    // Subsequent unauthenticated registration without authorizedByOwner is blocked
    const publicAttempt = await registerAdminAccount({
      username: "stranger",
      passphrase: "StrangerPass#2026",
      role: "Owner",
    });
    assert.equal(publicAttempt.ok, false);
    assert.equal(Boolean(publicAttempt.error?.includes("Public administrator registration is disabled")), true);

    // Owner-authorized provisioning succeeds
    const ownerGranted = await registerAdminAccount({
      username: "jane.author",
      passphrase: "AuthorPass#2026",
      role: "Author",
      authorizedByOwner: true,
    });
    assert.equal(ownerGranted.ok, true);
    assert.equal(ownerGranted.account?.role, "Author");
  } finally {
    (globalThis as Record<string, unknown>).localStorage = origLocal;
    (globalThis as Record<string, unknown>).sessionStorage = origSession;
  }
});

test("computeRoleDashboardMetrics and computePositionSectionMetrics produce tailored metrics for every position", () => {
  const sample = {
    website: {
      id: "w",
      siteName: "ABDO Hub",
      shortTitle: "ABDO",
      domain: "https://abdokamelayed.github.io",
      defaultLanguage: "en",
      supportedLanguages: ["en", "ar"],
      defaultTheme: "light",
      defaultGlassMode: false,
      primaryAccent: "#0f172a",
      secondaryAccent: "#2563eb",
      seoDescription: { en: "Detailed engineering hub description for verification testing.", ar: "وصف كامل باللغة العربية لاختبار التحقق." },
      ogImage: "/img.jpg",
      createdAt: "",
      updatedAt: "2026-11-28",
      status: "active",
      source: "test",
      version: "1.0.0",
    },
    profileSettings: {
      id: "p",
      fullName: { en: "Abdo Kamel", ar: "عبدو كامل" },
      githubUsername: "AbdoKamelAyed",
      avatarUrl: "/avatar.jpg",
      headline: { en: "Engineer", ar: "مهندس" },
      shortBio: { en: "Bio", ar: "نبذة" },
      mission: { en: "", ar: "" },
      careerDirection: { en: "", ar: "" },
      technicalInterests: [],
      selectedAchievements: [],
      contact: { email: "a@example.com", github: "", linkedin: "", website: "", otherLinks: [] },
      createdAt: "",
      updatedAt: "2026-11-28",
      status: "active",
      source: "test",
    },
    allArticlesRaw: [
      {
        id: "a1",
        slug: "a1",
        type: "articles",
        title: { en: "Systems Guide", ar: "دليل الأنظمة" },
        subtitle: { en: "", ar: "" },
        content: { en: "word ".repeat(300), ar: "كلمة ".repeat(200) },
        publishedAt: "2026-11-20",
        categories: ["articles"],
        tags: ["architecture", "systems"],
        readingTimeMinutes: 2,
        featured: true,
        createdAt: "2026-11-20",
        updatedAt: "2026-11-20",
        status: "published",
        source: "manual",
      },
    ],
    articles: [],
    projects: [
      {
        id: "p1",
        slug: "p1",
        name: { en: "Hub", ar: "منصة" },
        shortDescription: { en: "App", ar: "تطبيق" },
        fullDescription: { en: "", ar: "" },
        category: "web-applications",
        status: "Active",
        featured: true,
        sortOrder: 1,
        techStack: ["TypeScript", "React"],
        createdAt: "2026-11-01",
        updatedAt: "2026-11-10",
        source: "manual",
      },
    ],
    allIssuesRaw: [
      {
        id: "i1",
        slug: "iss-1",
        issueNumber: "ED. 01",
        title: { en: "Nov Issue", ar: "عدد نوفمبر" },
        subtitle: { en: "", ar: "" },
        cadence: "monthly",
        selectionMode: "manual",
        periodKey: "2026-11",
        articleIds: ["a1"],
        topics: ["architecture"],
        editorialNote: { en: "Note", ar: "ملاحظة" },
        publishedAt: "2026-11-25",
        createdAt: "2026-11-25",
        updatedAt: "2026-11-25",
        status: "published",
        source: "manual",
      },
    ],
    issues: [],
    allKnowledgeRaw: [
      {
        id: "k1",
        title: { en: "Zero Trust", ar: "انعدام الثقة" },
        summary: { en: "Security note", ar: "ملاحظة أمان" },
        category: "security",
        entryType: "personal-note",
        tags: ["security"],
        sourceAttribution: "Self",
        createdAt: "2026-11-22",
        updatedAt: "2026-11-22",
        status: "published",
        source: "manual",
      },
    ],
    experience: { items: [{ id: "e1", kind: "Professional" }] },
    mediaAssets: [
      { id: "m1", mediaType: "pdf", sizeBytes: 2048, url: "https://drive.google.com/file/d/1/view", source: "google-drive" },
      { id: "m2", mediaType: "image", sizeBytes: 1024, url: "https://raw.githubusercontent.com/a/b/main/x.png", source: "github-repo" },
    ],
    github: {
      repositories: [{ id: "r1", name: "hub", stars: 10, forks: 2, sizeKb: 120, primaryLanguage: "TypeScript" }],
      languages: { languages: [{ id: "l1", language: "TypeScript", percentage: 85 }] },
      contributions: { calendar: { weeks: [{ contributionDays: [{ date: "2026-11-01", contributionCount: 4 }] }] } },
      commits: [],
    },
  } as unknown as HubDatasets;

  const accounts = [
    { id: "u1", username: "owner", displayName: "Owner", role: "Owner" as const, salt: "s", hash: "h", iterations: 1, algorithm: "PBKDF2-SHA-256" as const, createdAt: "", updatedAt: "" },
    { id: "u2", username: "author", displayName: "Author", role: "Author" as const, salt: "s", hash: "h", iterations: 1, algorithm: "PBKDF2-SHA-256" as const, createdAt: "", updatedAt: "" },
  ];

  const roleMetrics = computeRoleDashboardMetrics(sample, "Author", "en", accounts, []);
  assert.equal(roleMetrics.articleDepths[0].words, 300);
  assert.equal(roleMetrics.topTopics[0].topic, "architecture");
  assert.equal(roleMetrics.roleDistribution.find((r) => r.role === "Owner")?.count, 1);

  const bundle = computePositionSectionMetrics(sample, "en", accounts, []);
  assert.equal(bundle.editor.bilingualCount, 1);
  assert.equal(bundle.media.storageMix.find((s) => s.id === "drive")?.count, 1);
  assert.equal(bundle.media.storageMix.find((s) => s.id === "github")?.count, 1);
  assert.equal(bundle.issues.editionBars[0].articleCount, 1);
  assert.equal(bundle.projects.statusCounts[0].status, "Active");
  assert.equal(bundle.knowledge.personalCount, 1);
  assert.equal(bundle.github.monthlyActivity[0].count, 4);
  assert.equal(bundle.settings.seoCounts.total > 0, true);
  assert.equal(bundle.access.operatorCoverage.length, 2);
});

test("buildGitHubHeatmapModel merges GraphQL calendar days with sampled commits, computes D3 quantile thresholds, and aggregates weekday rhythm", () => {
  const thresholds = computeIntensityThresholds([1, 2, 4, 8, 20, 47]);
  assert.equal(quantizeActivityLevel(0, thresholds), 0);
  assert.equal(quantizeActivityLevel(1, thresholds), 1);
  assert.equal(quantizeActivityLevel(47, thresholds), 4);

  const contributions: GitHubContributions = {
    id: "c",
    note: "",
    available: true,
    unavailableReason: null,
    totals: {
      totalContributions: 55,
      totalCommitContributions: 55,
      totalIssueContributions: 0,
      totalPullRequestContributions: 0,
      totalPullRequestReviewContributions: 0,
    },
    streaks: { currentStreak: 2, longestStreak: 4, mostActiveDay: null, weeklyTotals: [] },
    calendar: {
      totalContributions: 55,
      weeks: [
        {
          contributionDays: [
            { date: "2026-11-15", weekday: 0, contributionCount: 0 },
            { date: "2026-11-16", weekday: 1, contributionCount: 8 },
            { date: "2026-11-17", weekday: 2, contributionCount: 47 },
          ],
        },
      ],
    },
    createdAt: "",
    updatedAt: "",
    status: "synced",
    source: "graphql",
  };

  const commits: GitHubCommit[] = [
    {
      id: "c1",
      sha: "abcdef123456",
      shortSha: "abcdef1",
      repo: "abdo",
      repoUrl: "https://github.com/AbdoKamelAyed/abdo",
      message: "feat: build heatmap",
      authorName: "Abdo",
      authorLogin: "AbdoKamelAyed",
      url: "https://github.com/AbdoKamelAyed/abdo/commit/abcdef123456",
      createdAt: "2026-11-17T08:24:49Z",
      updatedAt: "2026-11-17T08:24:49Z",
      status: "recorded",
      source: "github-rest-repos",
    },
  ];

  const activity: GitHubActivity[] = [
    {
      id: "ev1",
      type: "PushEvent",
      repo: "AbdoKamelAyed/abdo",
      summary: "Pushed updates",
      url: "https://github.com/AbdoKamelAyed/abdo",
      createdAt: "2026-11-17T08:24:51Z",
      updatedAt: "2026-11-17T08:24:51Z",
      status: "public",
      source: "github-rest-events",
    },
  ];

  const combined = buildGitHubHeatmapModel({
    contributions,
    commits,
    activity,
    mode: "combined",
    lang: "en",
  });
  assert.equal(combined.sourceKind, "graphql-calendar");
  assert.equal(combined.totalCount, 55);
  assert.equal(combined.activeDaysCount, 2);
  assert.equal(combined.peakDay?.date, "2026-11-17");
  assert.equal(combined.peakDay?.commits.length, 1);
  assert.equal(combined.peakDay?.pushCount, 1);
  assert.equal(combined.mostActiveWeekday?.weekday, 2);

  // Commits-only mode isolates sampled commits & pushes
  const commitsMode = buildGitHubHeatmapModel({
    contributions,
    commits,
    activity,
    mode: "commits",
    lang: "en",
  });
  assert.equal(commitsMode.totalCount, 1);
  assert.equal(commitsMode.activeDaysCount, 1);

  // Fallback mode generates a clean multi-week calendar grid when GraphQL calendar is unavailable
  const fallback = buildGitHubHeatmapModel({
    contributions: { ...contributions, available: false, calendar: null },
    commits,
    activity,
    mode: "combined",
    lang: "ar",
    fallbackWeeks: 10,
  });
  assert.equal(fallback.sourceKind, "commits-fallback");
  assert.equal(fallback.weeks.length, 10);
  assert.equal(fallback.totalDaysCount, 70);
  assert.equal(fallback.peakDay?.date, "2026-11-17");
});

test("visitInsights separates admin traffic, dedupes bursts, computes public vs admin analytics, and exports CSV", () => {
  let store = createEmptyVisitStore();

  // Admin & not-found routes must never enter visitor telemetry
  store = recordVisitEvent(store, {
    path: "#/admin/visits",
    section: "admin",
    title: "Admin Workspace",
    timestamp: "2026-11-28T10:00:00Z",
    sessionId: "s-admin",
  });
  store = recordVisitEvent(store, {
    path: "#/missing",
    section: "not-found",
    title: "404",
    timestamp: "2026-11-28T10:00:05Z",
    sessionId: "s-404",
  });
  assert.equal(store.totalVisits, 0);

  // Public Home visit
  store = recordVisitEvent(store, {
    path: "#/",
    section: "home",
    title: "Home",
    timestamp: "2026-11-28T10:01:00Z",
    device: "desktop",
    lang: "en",
    referrerHost: "github.com",
    sessionId: "s1",
  });
  // Immediate duplicate mount within 2s is ignored
  store = recordVisitEvent(store, {
    path: "#/",
    section: "home",
    title: "Home",
    timestamp: "2026-11-28T10:01:01Z",
    device: "desktop",
    lang: "en",
    referrerHost: "github.com",
    sessionId: "s1",
  });
  assert.equal(store.totalVisits, 1);

  // Article & Project visits
  store = recordVisitEvent(store, {
    path: "#/journal/edge-architecture",
    section: "article-detail",
    targetId: "edge-architecture",
    title: "Edge Architecture",
    timestamp: "2026-11-28T10:05:00Z",
    device: "mobile",
    lang: "ar",
    referrerHost: "linkedin.com",
    sessionId: "s2",
  });
  store = recordVisitEvent(store, {
    path: "#/projects/hub-core",
    section: "project-detail",
    targetId: "hub-core",
    title: "Hub Core",
    timestamp: "2026-11-28T10:06:00Z",
    device: "mobile",
    lang: "en",
    referrerHost: "direct",
    sessionId: "s2",
  });

  assert.equal(store.totalVisits, 3);
  assert.equal(getArticleViewCount(store, "edge-architecture"), 1);

  const sampleArticles = [
    { id: "a1", slug: "edge-architecture", title: { en: "Edge Architecture", ar: "معمارية الطرفية" } },
  ] as unknown as ArticleRecord[];
  const sampleProjects = [
    { id: "p1", slug: "hub-core", name: { en: "Hub Core", ar: "نواة المنصة" } },
  ] as unknown as ProjectRecord[];

  const pub = getPublicVisitInsights(store, sampleArticles, "en", "2026-11-28");
  assert.equal(pub.totalVisits, 3);
  assert.equal(pub.uniqueVisitors, 2);
  assert.equal(pub.todayVisits, 3);
  assert.equal(pub.topArticle?.title, "Edge Architecture");
  assert.equal(pub.topArticle?.views, 1);

  const admin = getAdminVisitAnalytics(store, sampleArticles, sampleProjects, "en", 7, "2026-11-28");
  assert.equal(admin.totalVisits, 3);
  assert.equal(admin.uniqueSessions, 2);
  assert.equal(admin.dailyTrend.length, 7);
  assert.equal(admin.dailyTrend[6].count, 3);
  assert.equal(admin.topArticles[0].views, 1);
  assert.equal(admin.topProjects[0].title, "Hub Core");
  assert.equal(admin.deviceSplit.find((d) => d.device === "mobile")?.count, 2);
  assert.equal(admin.languageSplit.find((l) => l.lang === "ar")?.count, 1);

  const csv = exportVisitsCsv(store);
  assert.equal(csv.includes("edge-architecture"), true);
  assert.equal(csv.includes("timestamp,section,path"), true);
});

test("socialShare resolves canonical URLs, absolute OG preview images, and multi-platform share intents", () => {
  assert.equal(resolveAbsoluteShareUrl("https://abdokamelayed.github.io/", "#/"), "https://abdokamelayed.github.io/");
  assert.equal(
    resolveAbsoluteShareUrl("https://abdokamelayed.github.io", "#/journal/systems-design"),
    "https://abdokamelayed.github.io/#/journal/systems-design"
  );

  const fallbackImg = resolveLinkPreviewImage("", "", "https://abdokamelayed.github.io/");
  assert.equal(fallbackImg.absoluteUrl, "https://abdokamelayed.github.io/og-cover.jpg");
  assert.equal(fallbackImg.displaySrc, "/og-cover.jpg");

  const relImg = resolveLinkPreviewImage("./assets/cover.png", null, "https://abdokamelayed.github.io");
  assert.equal(relImg.absoluteUrl, "https://abdokamelayed.github.io/assets/cover.png");
  assert.equal(relImg.displaySrc, "/assets/cover.png");

  const remoteImg = resolveLinkPreviewImage("https://cdn.example.com/pic.jpg", "/og-cover.jpg", "https://abdokamelayed.github.io");
  assert.equal(remoteImg.absoluteUrl, "https://cdn.example.com/pic.jpg");

  const links = buildSocialShareLinks({
    url: "https://abdokamelayed.github.io/#/journal/test",
    title: "Architecture Digest",
    summary: "Deep dive on static hubs.",
    tags: ["architecture", "static-web"],
  });
  assert.equal(links.length, 6);
  assert.equal(links.some((l) => l.id === "x" && l.href.includes("twitter.com/intent/tweet")), true);
  assert.equal(links.some((l) => l.id === "linkedin" && l.href.includes("linkedin.com/sharing")), true);
  assert.equal(links.some((l) => l.id === "whatsapp" && l.href.includes("wa.me")), true);
  assert.equal(links.some((l) => l.id === "telegram" && l.href.includes("t.me/share/url")), true);
  assert.equal(links.some((l) => l.id === "facebook" && l.href.includes("facebook.com/sharer")), true);
  assert.equal(links.some((l) => l.id === "email" && l.href.startsWith("mailto:?subject=")), true);
});

test("buildWorkingNowItems prioritizes custom focus items, active projects, current roles, and active repos without duplicates", () => {
  const sample = {
    website: {
      updatedAt: "2026-11-28",
      nowItems: [
        {
          id: "now-custom-1",
          title: { en: "Hub v2", ar: "المنصة 2" },
          summary: { en: "Shipping now hub.", ar: "إطلاق التحديث." },
          status: { en: "Active", ar: "نشط" },
          focusArea: { en: "Platform", ar: "المنصة" },
          tags: ["React", "TypeScript"],
        },
      ],
    },
    projects: [
      {
        id: "p1",
        slug: "hub-v2",
        name: { en: "Hub v2", ar: "المنصة 2" },
        shortDescription: { en: "Duplicate title project", ar: "مكرر" },
        category: "web",
        status: "Active",
        sortOrder: 1,
        techStack: ["React"],
        updatedAt: "2026-11-25",
      },
      {
        id: "p2",
        slug: "edge-cli",
        name: { en: "Edge CLI", ar: "أداة الطرفية" },
        shortDescription: { en: "Fast builder CLI", ar: "أداة بناء سريعة" },
        category: "cli",
        status: "In Development",
        sortOrder: 2,
        techStack: ["Node", "TypeScript"],
        githubRepoSlug: "edge-cli",
        updatedAt: "2026-11-26",
      },
    ],
    experience: {
      items: [
        {
          id: "e1",
          role: { en: "Systems Engineer", ar: "مهندس أنظمة" },
          organization: { en: "Independent", ar: "مستقل" },
          kind: "Engineering",
          period: "2025 – Present",
          status: "active",
          summary: { en: "Building local-first tools.", ar: "بناء أدوات محلية." },
          skills: ["TS", "D3"],
          updatedAt: "2026-11-20",
        },
      ],
    },
    github: {
      repositories: [
        {
          id: "r1",
          name: "edge-cli",
          fullName: "AbdoKamelAyed/edge-cli",
          description: "Already linked to p2",
          primaryLanguage: "TypeScript",
          isArchived: false,
          isFork: false,
          pushedAt: "2026-11-27T00:00:00Z",
          updatedAt: "2026-11-27T00:00:00Z",
          topics: ["cli"],
        },
        {
          id: "r2",
          name: "astro-notes",
          fullName: "AbdoKamelAyed/astro-notes",
          description: "Static knowledge notes",
          primaryLanguage: "Markdown",
          isArchived: false,
          isFork: false,
          pushedAt: "2026-11-26T00:00:00Z",
          updatedAt: "2026-11-26T00:00:00Z",
          topics: ["docs"],
        },
      ],
    },
  } as unknown as HubDatasets;

  const items = buildWorkingNowItems(sample, "en");
  assert.equal(items[0].kind, "focus");
  assert.equal(items[0].title, "Hub v2");
  assert.equal(items.some((i) => i.title === "Edge CLI" && i.kind === "project"), true);
  assert.equal(items.some((i) => i.kind === "role" && i.title.includes("Systems Engineer")), true);
  assert.equal(items.some((i) => i.title === "edge-cli" && i.kind === "repository"), false);
  assert.equal(items.some((i) => i.title === "astro-notes" && i.kind === "repository"), true);
  assert.equal(buildWorkingNowItems(sample, "en", 2).length, 2);

  assert.deepEqual(parseAppRoute("#/now"), { kind: "now", path: "#id?1002" });
  assert.equal(toLegacyRoute({ kind: "now", path: "#id?1002" }).section, "now");
});

test("applyArticleFontScale scopes typography CSS variable without mutating root html fontSize", () => {
  const props = new Map<string, string>();
  const attrs = new Map<string, string>();
  const origDoc = (globalThis as Record<string, unknown>).document;
  let rootFontSizeRemoved = false;

  (globalThis as Record<string, unknown>).document = {
    documentElement: {
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      style: {
        fontSize: "20px",
        removeProperty: (k: string) => {
          if (k === "font-size") rootFontSizeRemoved = true;
        },
        setProperty: (k: string, v: string) => props.set(k, v),
      },
    },
  };

  try {
    const def = applyArticleFontScale("large");
    assert.equal(def.rootFontSizePx, 18);
    assert.equal(rootFontSizeRemoved, true);
    assert.equal(props.get("--hub-article-font-size"), "18px");
    assert.equal(attrs.get("data-article-font-scale"), "large");
  } finally {
    (globalThis as Record<string, unknown>).document = origDoc;
  }
});

test("seoEngine generates sitemap with #/now and injects absolute og:image & twitter:image metadata", () => {
  const metas = new Map<string, string>();
  const links = new Map<string, string>();
  let scriptElRef: Record<string, unknown> | null = null;
  const origDoc = (globalThis as Record<string, unknown>).document;

  interface MockEl {
    tagName: string;
    attributes: Record<string, string>;
    textContent: string;
    setAttribute(k: string, v: string): void;
    remove(): void;
    [key: string]: unknown;
  }

  const makeEl = (tag: string): MockEl => {
    const el: MockEl = {
      tagName: tag,
      attributes: {} as Record<string, string>,
      textContent: "",
      setAttribute(k: string, v: string) {
        this.attributes[k] = v;
        if (tag === "meta") {
          const key = this.attributes.name || this.attributes.property;
          if (key && k === "content") metas.set(key, v);
        }
        if (tag === "link" && this.attributes.rel && k === "href") {
          links.set(this.attributes.rel, v);
        }
      },
      remove() {},
    };
    return el;
  };

  const head = {
    appendChild(node: Record<string, unknown>) {
      if (node.tagName === "script") {
        scriptElRef = node;
      }
      if (node.tagName === "meta") {
        const a = node.attributes as Record<string, string>;
        const key = a.name || a.property;
        if (key && a.content !== undefined) metas.set(key, a.content);
      }
      if (node.tagName === "link") {
        const a = node.attributes as Record<string, string>;
        if (a.rel && a.href !== undefined) links.set(a.rel, a.href);
      }
    },
  };

  const canonicalMock: MockEl = makeEl("link");
  canonicalMock.setAttribute("rel", "canonical");

  (globalThis as Record<string, unknown>).document = {
    title: "",
    head,
    querySelector: (selector: string) =>
      selector === 'link[rel="canonical"]' ? canonicalMock : null,
    getElementById: () => null,
    createElement: (tag: string) => makeEl(tag),
  };

  try {
    const sample = {
      website: {
        siteName: "ABDO Hub",
        shortTitle: "ABDO",
        domain: "https://abdokamelayed.github.io",
        ogImage: "/og-cover.jpg",
        seoDescription: { en: "Personal digital hub", ar: "المنصة الشخصية" },
        updatedAt: "2026-11-28",
      },
      profileSettings: {
        fullName: { en: "Abdo Kamel", ar: "عبدو كامل" },
        githubUsername: "AbdoKamelAyed",
        avatarUrl: "/avatar.jpg",
        shortBio: { en: "Engineer", ar: "مهندس" },
        contact: { github: "", linkedin: "" },
      },
      articles: [],
      projects: [],
      issues: [],
      knowledge: [],
    } as unknown as HubDatasets;

    const xml = generateSitemapXml(sample);
    assert.equal(xml.includes("https://abdokamelayed.github.io/#id?1002"), true);

    applyPageSeoMetadata(sample, { section: "now", param: null, subParam: null }, "en");
    assert.equal(metas.get("og:image"), "https://abdokamelayed.github.io/og-cover.jpg");
    assert.equal(metas.get("twitter:image"), "https://abdokamelayed.github.io/og-cover.jpg");
    assert.equal(metas.get("og:url"), "https://abdokamelayed.github.io/#id?1002");
    assert.equal(links.get("canonical"), "https://abdokamelayed.github.io/#id?1002");
    const finalLd = String(scriptElRef ? (scriptElRef as { textContent?: string }).textContent || "" : "");
    assert.equal(finalLd.includes("https://abdokamelayed.github.io/og-cover.jpg"), true);
  } finally {
    (globalThis as Record<string, unknown>).document = origDoc;
  }
});

test("uploadFileToGitHubRepo retries once on 409 Conflict with fresh SHA and surfaces clear 403 error", async () => {
  const target = resolveGitHubSyncTargetFromSettings({
    storageOwner: "",
    username: "AbdoKamelAyed",
    storageRepo: "",
    storageBranch: "",
  });
  assert.deepEqual(target, {
    owner: "AbdoKamelAyed",
    repo: "AbdoKamelAyed.github.io",
    branch: "main",
  });

  let getCount = 0;
  let putCount = 0;
  const putShas: (string | undefined)[] = [];

  const mockFetch = (async (_url: string, init?: RequestInit) => {
    const method = (init?.method || "GET").toUpperCase();
    if (method === "GET") {
      getCount += 1;
      const sha = getCount === 1 ? "stale-sha-1" : "fresh-sha-2";
      return new Response(JSON.stringify({ sha }), { status: 200 });
    }
    putCount += 1;
    const body = JSON.parse(String(init?.body || "{}")) as { sha?: string };
    putShas.push(body.sha);
    if (putCount === 1) {
      return new Response(JSON.stringify({ message: "does not match" }), { status: 409 });
    }
    return new Response(
      JSON.stringify({
        content: {
          path: "public/data/journal/articles.json",
          sha: "committed-sha-3",
          html_url: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io/blob/main/public/data/journal/articles.json",
          download_url: "https://raw.githubusercontent.com/AbdoKamelAyed/abdokamelayed.github.io/main/public/data/journal/articles.json",
        },
      }),
      { status: 200 }
    );
  }) as unknown as typeof fetch;

  const res = await uploadFileToGitHubRepo({
    token: "ghp_test",
    owner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    branch: "main",
    folder: "public/data/journal",
    fileName: "articles.json",
    contentBase64: utf8ToBase64('{"items":[]}'),
    allowOverwrite: true,
    fetchImpl: mockFetch,
  });

  assert.equal(getCount, 2);
  assert.equal(putCount, 2);
  assert.deepEqual(putShas, ["stale-sha-1", "fresh-sha-2"]);
  assert.equal(res.sha, "committed-sha-3");

  const forbiddenFetch = (async (_url: string, init?: RequestInit) => {
    const method = (init?.method || "GET").toUpperCase();
    if (method === "GET") return new Response("", { status: 404 });
    return new Response(JSON.stringify({ message: "Resource not accessible by personal access token" }), { status: 403 });
  }) as unknown as typeof fetch;

  await assert.rejects(
    () =>
      uploadFileToGitHubRepo({
        token: "ghp_bad",
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        branch: "main",
        folder: "public/data/journal",
        fileName: "articles.json",
        contentBase64: utf8ToBase64('{"items":[]}'),
        allowOverwrite: true,
        fetchImpl: forbiddenFetch,
      }),
    /Contents: Read & write/
  );
});

test("BACKGROUND_PATTERN_OPTIONS and applyDesignThemeToDocument apply custom admin canvasPattern overrides", () => {
  assert.equal(BACKGROUND_PATTERN_OPTIONS.length, 7);
  const patternIds = BACKGROUND_PATTERN_OPTIONS.map((p) => p.id);
  assert.ok(patternIds.includes("blueprint-grid"));
  assert.ok(patternIds.includes("mesh-gradient"));
  assert.ok(patternIds.includes("cyber-circuit"));
  assert.ok(patternIds.includes("none"));

  const origDoc = (globalThis as Record<string, unknown>).document;
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  (globalThis as Record<string, unknown>).document = {
    documentElement: {
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      style: { setProperty: (k: string, v: string) => props.set(k, v) },
      classList: { toggle: () => false },
    },
  };
  try {
    applyDesignThemeToDocument("swiss-studio", { customPattern: "cyber-circuit" });
    assert.equal(attrs.get("data-theme-pattern"), "cyber-circuit");
    applyDesignThemeToDocument("swiss-studio", { customPattern: "none" });
    assert.equal(attrs.get("data-theme-pattern"), "none");
  } finally {
    (globalThis as Record<string, unknown>).document = origDoc;
  }
});

test("tokenVault encrypts GitHub PAT with AES-GCM-256 + PBKDF2, purges plaintext, and unlocks only with matching passphrase", async () => {
  const origLocal = (globalThis as Record<string, unknown>).localStorage;
  const origSession = (globalThis as Record<string, unknown>).sessionStorage;

  const makeMockStorage = () => {
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
      setItem: (k: string, v: string) => {
        map.set(k, String(v));
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
      clear: () => map.clear(),
    };
  };

  const mockLocal = makeMockStorage();
  const mockSession = makeMockStorage();
  mockLocal.setItem("abdo_hub_github_pat", "ghp_legacy_plaintext_secret_0001");
  mockSession.setItem("abdo_hub_github_pat", "ghp_legacy_plaintext_secret_0001");

  (globalThis as Record<string, unknown>).localStorage = mockLocal;
  (globalThis as Record<string, unknown>).sessionStorage = mockSession;

  try {
    const samplePat = "github_pat_11ABCDefGhIjKlMnOpQrStUvWxYz_0987654321";
    assert.equal(validateGitHubTokenFormat(samplePat).valid, true);
    assert.equal(validateGitHubTokenFormat(samplePat).tokenType, "fine-grained");
    assert.equal(validateGitHubTokenFormat("short").valid, false);
    assert.equal(maskGitHubToken(samplePat), "github_pat_••••4321");

    const envPreview = await encryptGitHubToken({
      token: samplePat,
      passphrase: "VaultStrongPassphrase!99",
      owner: "AbdoKamelAyed",
      repo: "abdokamelayed.github.io",
      branch: "main",
    });
    assert.equal(envPreview.algorithm, "AES-GCM-256");
    assert.equal(envPreview.kdf, "PBKDF2-SHA-256");
    assert.equal(envPreview.iterations, TOKEN_VAULT_PBKDF2_ITERATIONS);
    assert.ok(!envPreview.ciphertext.includes(samplePat));

    const meta = await encryptAndSaveTokenVault({
      token: samplePat,
      passphrase: "VaultStrongPassphrase!99",
      owner: "AbdoKamelAyed",
      repo: "abdokamelayed.github.io",
      branch: "main",
    });
    assert.equal(meta.fingerprint, "github_pat_••••4321");

    // Legacy plaintext keys must have been purged
    assert.equal(mockLocal.getItem("abdo_hub_github_pat"), null);
    assert.equal(mockSession.getItem("abdo_hub_github_pat"), null);

    // Stored envelope must never leak the plaintext PAT
    const storedRaw = mockLocal.getItem("abdo_hub_encrypted_pat_v1") || "";
    assert.ok(storedRaw.length > 40);
    assert.equal(storedRaw.includes(samplePat), false);
    assert.ok(getEncryptedTokenVaultEnvelope());

    // Wrong passphrase fails cleanly
    const wrongUnlock = await unlockTokenVault("WrongPassphrase123");
    assert.equal(wrongUnlock.ok, false);
    assert.equal(wrongUnlock.token, undefined);

    // Correct passphrase decrypts back to the exact PAT
    const okUnlock = await unlockTokenVault("VaultStrongPassphrase!99");
    assert.equal(okUnlock.ok, true);
    assert.equal(okUnlock.token, samplePat);

    // Clearing vault removes ciphertext & legacy plaintext
    mockSession.setItem("abdo_hub_github_pat", "ghp_stale");
    purgeLegacyPlaintextGitHubTokens();
    assert.equal(mockSession.getItem("abdo_hub_github_pat"), null);
    clearEncryptedTokenVault();
    assert.equal(getEncryptedTokenVaultEnvelope(), null);
  } finally {
    (globalThis as Record<string, unknown>).localStorage = origLocal;
    (globalThis as Record<string, unknown>).sessionStorage = origSession;
  }
});

test("verifyGitHubTokenConnection, readGitHubRepoFile, and writeTextFileToGitHubRepo handle GitHub API responses and path checks", async () => {
  const verifiedFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/user")) {
      return new Response(JSON.stringify({ login: "AbdoKamelAyed", avatar_url: "https://example.com/a.png" }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "x-oauth-scopes": "repo, workflow",
          "x-ratelimit-remaining": "4990",
        },
      });
    }
    return new Response(
      JSON.stringify({
        full_name: "AbdoKamelAyed/abdokamelayed.github.io",
        default_branch: "main",
        permissions: { pull: true, push: true, admin: true },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  const conn = await verifyGitHubTokenConnection({
    token: "github_pat_valid_example_1234567890",
    owner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    fetchImpl: verifiedFetch,
  });
  assert.equal(conn.ok, true);
  assert.equal(conn.username, "AbdoKamelAyed");
  assert.equal(conn.canRead, true);
  assert.equal(conn.canWrite, true);
  assert.deepEqual(conn.scopes, ["repo", "workflow"]);

  const unauthorizedFetch: typeof fetch = async () =>
    new Response(JSON.stringify({ message: "Bad credentials" }), { status: 401 });
  const badConn = await verifyGitHubTokenConnection({
    token: "github_pat_expired_example_1234567890",
    owner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    fetchImpl: unauthorizedFetch,
  });
  assert.equal(badConn.ok, false);
  assert.match(badConn.error || "", /401/);

  // Reject path traversal when reading files
  await assert.rejects(
    () =>
      readGitHubRepoFile({
        token: "ghp_valid_test_token_1234567890",
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        branch: "main",
        path: "../../etc/passwd",
        fetchImpl: verifiedFetch,
      }),
    /Invalid repository file path/
  );

  // Read & write UTF-8 text file
  let committedPayload: Record<string, unknown> | null = null;
  const rwFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = (init?.method || "GET").toUpperCase();
    if (method === "GET" && url.includes("/contents/docs/hello.md")) {
      return new Response(
        JSON.stringify({
          type: "file",
          name: "hello.md",
          path: "docs/hello.md",
          sha: "sha-hello-1",
          size: 14,
          content: utf8ToBase64("# Hello Hub\n"),
          html_url: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io/blob/main/docs/hello.md",
          download_url: "https://raw.githubusercontent.com/AbdoKamelAyed/abdokamelayed.github.io/main/docs/hello.md",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (method === "PUT" && url.includes("/contents/docs/hello.md")) {
      committedPayload = JSON.parse(String(init?.body || "{}")) as Record<string, unknown>;
      return new Response(
        JSON.stringify({
          content: {
            path: "docs/hello.md",
            sha: "sha-hello-2",
            html_url: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io/blob/main/docs/hello.md",
            download_url: "https://raw.githubusercontent.com/AbdoKamelAyed/abdokamelayed.github.io/main/docs/hello.md",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response("Not found", { status: 404 });
  };

  const readFile = await readGitHubRepoFile({
    token: "ghp_valid_test_token_1234567890",
    owner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    branch: "main",
    path: "docs/hello.md",
    fetchImpl: rwFetch,
  });
  assert.equal(readFile.isBinary, false);
  assert.equal(readFile.textContent, "# Hello Hub\n");
  assert.equal(readFile.sha, "sha-hello-1");

  const writeRes = await writeTextFileToGitHubRepo({
    token: "ghp_valid_test_token_1234567890",
    owner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    branch: "main",
    path: "docs/hello.md",
    content: "# Updated Hub\n",
    commitMessage: "Update hello.md",
    fetchImpl: rwFetch,
  });
  assert.equal(writeRes.path, "docs/hello.md");
  assert.equal(writeRes.sha, "sha-hello-2");
  assert.equal(committedPayload?.["sha"], "sha-hello-1");
  assert.equal(base64ToUtf8(String(committedPayload?.["content"] || "")), "# Updated Hub\n");
});

test("settingsAutoSave detects configuration changes and formats idle, pending, saving, saved, paused, and error status", () => {
  const baseInput: SettingsAutoSaveSnapshotInput = {
    siteName: "ABDO Hub",
    shortTitle: "ABDO",
    domain: "https://abdokamelayed.github.io",
    version: "1.0.0",
    defaultAuthor: "Abdo Kamel",
    defaultLanguage: "en",
    designThemeId: "swiss-studio",
    canvasPattern: "blueprint-grid",
    defaultTheme: "light",
    defaultGlassMode: false,
    defaultFontScale: "medium",
    showBreadcrumbs: true,
    showReadingProgress: true,
    enableGlobalSearch: true,
    primaryAccent: "#0f172a",
    secondaryAccent: "#2563eb",
    seoEn: "Engineering portfolio",
    seoAr: "معرض أعمال",
    ogImage: "/assets/og.jpg",
    twitterHandle: "@abdo",
    seoKeywordsInput: "systems, react",
    fullNameEn: "Abdo Kamel",
    fullNameAr: "عبدو كامل",
    githubUsername: "AbdoKamelAyed",
    avatarUrl: "/assets/avatar.jpg",
    roleTitleEn: "Software Engineer",
    roleTitleAr: "مهندس برمجيات",
    locationEn: "Egypt",
    headlineEn: "Building Systems",
    headlineAr: "بناء الأنظمة",
    bioEn: "Short bio",
    bioAr: "نبذة",
    missionEn: "Mission",
    interestsInput: "Systems, Web",
    email: "abdo@example.com",
    linkedin: "https://linkedin.com/in/abdo",
    websiteUrl: "https://abdokamelayed.github.io",
    otherLinks: [{ label: "Docs", url: "https://docs.example.com" }],
  };

  const fp1 = computeSettingsSnapshotFingerprint(baseInput);
  const fp2 = computeSettingsSnapshotFingerprint({ ...baseInput });
  const fpChanged = computeSettingsSnapshotFingerprint({ ...baseInput, siteName: "ABDO Studio" });

  assert.equal(fp1, fp2);
  assert.notEqual(fp1, fpChanged);

  assert.equal(
    shouldTriggerAutoSave({ autoSaveEnabled: true, currentFingerprint: fp1, lastSavedFingerprint: fp1 }),
    false
  );
  assert.equal(
    shouldTriggerAutoSave({ autoSaveEnabled: true, currentFingerprint: fpChanged, lastSavedFingerprint: fp1 }),
    true
  );
  assert.equal(
    shouldTriggerAutoSave({ autoSaveEnabled: false, currentFingerprint: fpChanged, lastSavedFingerprint: fp1 }),
    false
  );

  const idleCopy = formatAutoSaveStatusCopy({
    status: "idle",
    autoSaveEnabled: true,
    hasUnsavedChanges: false,
    lastSavedAt: null,
    lang: "en",
  });
  assert.equal(idleCopy.tone, "neutral");
  assert.match(idleCopy.label, /Auto-save ready/i);

  const pendingCopy = formatAutoSaveStatusCopy({
    status: "pending",
    autoSaveEnabled: true,
    hasUnsavedChanges: true,
    lastSavedAt: null,
    lang: "en",
  });
  assert.equal(pendingCopy.tone, "pending");
  assert.match(pendingCopy.label, /Unsaved changes/i);

  const savingCopy = formatAutoSaveStatusCopy({
    status: "saving",
    autoSaveEnabled: true,
    hasUnsavedChanges: true,
    lastSavedAt: null,
    lang: "en",
  });
  assert.equal(savingCopy.tone, "saving");
  assert.match(savingCopy.label, /Saving changes/i);

  const savedCopy = formatAutoSaveStatusCopy({
    status: "saved",
    autoSaveEnabled: true,
    hasUnsavedChanges: false,
    lastSavedAt: "2026-11-29T09:20:00.000Z",
    lang: "en",
  });
  assert.equal(savedCopy.tone, "saved");
  assert.match(savedCopy.label, /All changes auto-saved/i);

  const pausedCopy = formatAutoSaveStatusCopy({
    status: "pending",
    autoSaveEnabled: false,
    hasUnsavedChanges: true,
    lastSavedAt: null,
    lang: "en",
  });
  assert.equal(pausedCopy.tone, "pending");
  assert.match(pausedCopy.label, /paused/i);

  const errCopy = formatAutoSaveStatusCopy({
    status: "error",
    autoSaveEnabled: true,
    hasUnsavedChanges: true,
    lastSavedAt: null,
    errorMessage: "Quota exceeded",
    lang: "en",
  });
  assert.equal(errCopy.tone, "error");
  assert.equal(errCopy.ariaLive, "assertive");
  assert.match(errCopy.label, /Quota exceeded/);
});

test("buildPlatformConnectionSummary accurately reflects online/offline, encrypted vault, GitHub verification, and Drive status", () => {
  const baseInput: PlatformConnectionInput = {
    isOnline: true,
    swState: "active",
    localDraftCount: 0,
    githubToken: "",
    githubConnection: null,
    githubVaultMeta: null,
    githubSyncMeta: {
      id: "sync-meta-1",
      username: "AbdoKamelAyed",
      lastSuccessfulSync: "2026-11-28T12:00:00Z",
      syncStatus: "success",
      errorCount: 0,
      errors: [],
    },
    githubUsername: "AbdoKamelAyed",
    storageOwner: "AbdoKamelAyed",
    storageRepo: "abdokamelayed.github.io",
    liveCheck: null,
    googleDriveConnected: false,
    googleDriveEmail: null,
  };

  // 1. Online baseline: Network + Public Sync connected, Repo Not Configured, Drive Signed Out
  const baseline = buildPlatformConnectionSummary(baseInput, "en");
  assert.equal(baseline.connectedCount, 2);
  assert.equal(baseline.totalCount, 4);
  assert.equal(baseline.overallHealth, "partial");
  assert.equal(baseline.services.find((s) => s.id === "network_cache")?.health, "connected");
  assert.equal(baseline.services.find((s) => s.id === "github_repo")?.health, "disconnected");
  assert.equal(baseline.services.find((s) => s.id === "google_drive")?.health, "disconnected");

  // 2. Offline mode overrides overall health and preserves offline cache status
  const offlineSummary = buildPlatformConnectionSummary(
    { ...baseInput, isOnline: false, localDraftCount: 3 },
    "en"
  );
  assert.equal(offlineSummary.overallHealth, "offline");
  assert.equal(offlineSummary.services.every((s) => s.health === "offline"), true);
  assert.match(offlineSummary.services[0].detail, /3 local draft/);

  // 3. Encrypted PAT vault locked state
  const lockedSummary = buildPlatformConnectionSummary(
    {
      ...baseInput,
      githubVaultMeta: {
        algorithm: "AES-GCM-256",
        kdf: "PBKDF2-SHA-256",
        iterations: 150000,
        fingerprint: "fp-abc123",
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        branch: "main",
        savedAt: "2026-11-28T10:00:00Z",
      },
    },
    "en"
  );
  assert.equal(lockedSummary.services.find((s) => s.id === "github_repo")?.health, "locked");
  assert.match(lockedSummary.overallLabel, /Vault Locked/i);

  // 4. All 4 platforms connected cleanly
  const allConnected = buildPlatformConnectionSummary(
    {
      ...baseInput,
      githubToken: "ghp_valid_token_1234567890",
      githubConnection: {
        ok: true,
        username: "AbdoKamelAyed",
        repoFullName: "AbdoKamelAyed/abdokamelayed.github.io",
        defaultBranch: "main",
        canRead: true,
        canWrite: true,
        isAdmin: true,
        scopes: ["repo"],
        rateLimitRemaining: 4990,
        verifiedAt: "2026-11-29T09:00:00Z",
      },
      liveCheck: {
        checkedAt: "2026-11-29T09:00:00Z",
        githubApiOk: true,
        githubApiMessage: "GitHub API reachable",
        swState: "active",
      },
      googleDriveConnected: true,
      googleDriveEmail: "abdokamel200514@gmail.com",
    },
    "en"
  );
  assert.equal(allConnected.overallHealth, "connected");
  assert.equal(allConnected.connectedCount, 4);
  assert.equal(allConnected.overallLabel, "All Platforms Connected");
  assert.equal(getPlatformHealthToneClasses("connected").dot, "bg-emerald-500");

  // 5. GitHub auth error state & Arabic localization
  const errorAr = buildPlatformConnectionSummary(
    {
      ...baseInput,
      githubToken: "ghp_bad_token_1234567890",
      githubConnection: {
        ok: false,
        username: "",
        repoFullName: "AbdoKamelAyed/abdokamelayed.github.io",
        defaultBranch: "main",
        canRead: false,
        canWrite: false,
        isAdmin: false,
        scopes: [],
        verifiedAt: "2026-11-29T09:00:00Z",
        error: "Bad credentials",
      },
    },
    "ar"
  );
  assert.equal(errorAr.overallHealth, "error");
  assert.equal(errorAr.services.find((s) => s.id === "github_repo")?.health, "error");
  assert.equal(errorAr.overallLabel, "يتطلب مراجعة");
});

test("versionTimeline creates checkpoints, deduplicates identical saves, diffs changes, merges timeline sources, and restores datasets", () => {
  const mem = new Map<string, string>();
  const origLocal = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
  };

  try {
    clearWorkspaceSnapshots();
    assert.equal(suggestNextVersionTag("1.0.0"), "v1.0.1");
    assert.equal(suggestNextVersionTag("v2.3.9"), "v2.3.10");

    const baseData = {
      website: {
        id: "w",
        siteName: "ABDO Hub",
        shortTitle: "ABDO",
        domain: "https://abdokamelayed.github.io",
        defaultLanguage: "en" as const,
        supportedLanguages: ["en", "ar"] as ("en" | "ar")[],
        designThemeId: "swiss-studio",
        canvasPattern: "blueprint-grid" as const,
        defaultTheme: "light" as const,
        defaultGlassMode: false,
        primaryAccent: "#0f172a",
        secondaryAccent: "#2563eb",
        seoDescription: { en: "Desc", ar: "وصف" },
        createdAt: "2026-11-25",
        updatedAt: "2026-11-28",
        status: "active",
        source: "test",
        version: "1.0.0",
      },
      profileSettings: {
        id: "p",
        fullName: { en: "Abdo Kamel", ar: "عبدو" },
        githubUsername: "AbdoKamelAyed",
        headline: { en: "Engineer", ar: "مهندس" },
        shortBio: { en: "Bio", ar: "نبذة" },
        mission: { en: "", ar: "" },
        careerDirection: { en: "", ar: "" },
        technicalInterests: [],
        selectedAchievements: [],
        contact: { email: "", github: "", linkedin: "", website: "", otherLinks: [] },
        createdAt: "",
        updatedAt: "2026-11-28",
        status: "active",
        source: "test",
      },
      githubSyncSettings: {
        id: "gs",
        username: "AbdoKamelAyed",
        schedule: "daily",
        excludedRepos: [],
        featuredRepos: [],
        includeForksInLanguageStats: false,
        createdAt: "",
        updatedAt: "2026-11-28",
        status: "active",
        source: "test",
      },
      github: {
        profile: {} as HubDatasets["github"]["profile"],
        repositories: [],
        contributions: { streaks: { currentStreak: null, longestStreak: null, mostActiveDay: null, weeklyTotals: [] }, calendar: null, id: "c", createdAt: "", updatedAt: "", status: "active", source: "gh" },
        activity: [],
        commits: [
          {
            id: "c1",
            sha: "abcdef1234567",
            shortSha: "abcdef1",
            repo: "abdokamelayed.github.io",
            repoUrl: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io",
            message: "feat: add versions timeline",
            authorName: "Abdo Kamel",
            authorLogin: "AbdoKamelAyed",
            url: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io/commit/abcdef1",
            createdAt: "2026-11-28T18:00:00Z",
            updatedAt: "2026-11-28T18:00:00Z",
            status: "active",
            source: "github",
          },
        ],
        languages: { disclaimer: "", totalBytes: 0, languages: [] },
        statistics: {} as HubDatasets["github"]["statistics"],
        releases: [
          {
            id: "r1",
            repo: "abdokamelayed.github.io",
            tagName: "v1.0.0",
            name: "Initial Hub Release",
            prerelease: false,
            url: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io/releases/tag/v1.0.0",
            createdAt: "2026-11-27T12:00:00Z",
            updatedAt: "2026-11-27T12:00:00Z",
            status: "active",
            source: "github",
          },
        ],
        syncMeta: { id: "sm", username: "AbdoKamelAyed", syncStatus: "success", lastSuccessfulSync: "2026-11-28T18:00:00Z", errorCount: 0, errors: [] },
      },
      projects: [],
      projectCategories: [],
      experience: { id: "e", items: [], skills: [], knowledgeAreas: [], researchInterests: [], caseStudies: [], professionalDevelopment: [], createdAt: "", updatedAt: "", status: "active", source: "test" },
      articles: [],
      allArticlesRaw: [],
      journalCategories: [],
      issues: [],
      allIssuesRaw: [],
      mediaAssets: [],
      knowledge: [],
      allKnowledgeRaw: [],
      knowledgeCategories: [],
    } as unknown as HubDatasets;

    const snap1 = createWorkspaceSnapshot(baseData, {
      versionTag: "v1.0.0",
      label: "Baseline Release",
      actor: "AbdoKamelAyed",
      trigger: "manual",
      createdAt: "2026-11-29T08:00:00Z",
    });
    saveWorkspaceSnapshot(snap1);
    // Duplicate identical fingerprint & trigger should be deduplicated
    saveWorkspaceSnapshot({ ...snap1, id: "ver-dup" });
    assert.equal(listWorkspaceSnapshots().length, 1);

    // Mutate data, compute diff, then restore snap1
    const modifiedData: HubDatasets = {
      ...baseData,
      website: { ...baseData.website, siteName: "ABDO Studio v2", designThemeId: "obsidian-terminal" },
    };
    const diffs = summarizeSnapshotDiff(snap1, modifiedData, "en");
    assert.equal(diffs.some((d) => d.includes("ABDO Studio v2")), true);
    assert.equal(diffs.some((d) => d.includes("obsidian-terminal")), true);

    const restored = applySnapshotToDatasets(modifiedData, snap1);
    assert.equal(restored.website.siteName, "ABDO Hub");
    assert.equal(restored.website.designThemeId, "swiss-studio");

    // Merge snapshots, GitHub commits, releases, and audit events chronologically
    const timeline = buildVersionsTimeline({
      data: modifiedData,
      snapshots: listWorkspaceSnapshots(),
      auditLog: [
        {
          id: "aud-1",
          action: "Updated Site Settings",
          target: "ABDO Studio v2",
          actor: "AbdoKamelAyed",
          timestamp: "2026-11-29T09:00:00Z",
        },
      ],
      lang: "en",
    });

    assert.equal(timeline.length, 4);
    assert.equal(timeline[0].source, "audit");
    assert.equal(timeline[1].source, "snapshot");
    assert.equal(timeline[2].source, "github_commit");
    assert.equal(timeline[3].source, "release");

    assert.equal(filterVersionsTimeline(timeline, { sourceFilter: "github_commit" }).length, 1);
    assert.equal(filterVersionsTimeline(timeline, { sourceFilter: "all", query: "Baseline" }).length, 1);

    const afterDelete = deleteWorkspaceSnapshot(snap1.id);
    assert.equal(afterDelete.length, 0);
  } finally {
    (globalThis as Record<string, unknown>).localStorage = origLocal;
  }
});

test("authenticateGitHubTokenForAdmin verifies workspace owner and push collaborators while blocking unrelated GitHub users", async () => {
  const makeMockFetch = (userPayload: Record<string, unknown>, repoStatus: number, repoPayload: Record<string, unknown>) => {
    return (async (input: string | URL) => {
      const url = String(input);
      if (url === "https://api.github.com/user") {
        return new Response(JSON.stringify(userPayload), {
          status: 200,
          headers: { "Content-Type": "application/json", "x-oauth-scopes": "repo" },
        });
      }
      return new Response(JSON.stringify(repoPayload), {
        status: repoStatus,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
  };

  // Owner authenticates as Owner
  const ownerRes = await authenticateGitHubTokenForAdmin({
    token: "github_pat_owner_valid_123456",
    expectedOwner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    fetchImpl: makeMockFetch(
      { login: "AbdoKamelAyed", name: "Abdo Kamel", avatar_url: "https://example.com/a.png" },
      200,
      { full_name: "AbdoKamelAyed/abdokamelayed.github.io", default_branch: "main", permissions: { pull: true, push: true, admin: true } }
    ),
  });
  assert.equal(ownerRes.ok, true);
  assert.equal(ownerRes.role, "Owner");
  assert.equal(ownerRes.githubLogin, "AbdoKamelAyed");
  assert.equal(ownerRes.connection?.canWrite, true);

  // Collaborator with push access authenticates as Managing Editor
  const collabRes = await authenticateGitHubTokenForAdmin({
    token: "github_pat_collab_valid_123456",
    expectedOwner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    fetchImpl: makeMockFetch(
      { login: "trusted.editor", name: "Trusted Editor" },
      200,
      { full_name: "AbdoKamelAyed/abdokamelayed.github.io", default_branch: "main", permissions: { pull: true, push: true, admin: false } }
    ),
  });
  assert.equal(collabRes.ok, true);
  assert.equal(collabRes.role, "Managing Editor");

  // Unrelated third-party GitHub user with read-only public repo access is rejected
  const strangerRes = await authenticateGitHubTokenForAdmin({
    token: "github_pat_stranger_12345678",
    expectedOwner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    fetchImpl: makeMockFetch(
      { login: "random.stranger" },
      200,
      { full_name: "AbdoKamelAyed/abdokamelayed.github.io", default_branch: "main", permissions: { pull: true, push: false, admin: false } }
    ),
  });
  assert.equal(strangerRes.ok, false);
  assert.equal(Boolean(strangerRes.error?.includes("push/admin permissions")), true);

  // Short/invalid format rejected without network calls
  const badFmt = await authenticateGitHubTokenForAdmin({
    token: "short",
    expectedOwner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
  });
  assert.equal(badFmt.ok, false);
});

test("GitHub token login enforces unique username and strong PBKDF2 password creation post-login", async () => {
  const memLocal = new Map<string, string>();
  const memSession = new Map<string, string>();
  const origLocal = (globalThis as Record<string, unknown>).localStorage;
  const origSession = (globalThis as Record<string, unknown>).sessionStorage;
  const wrap = (map: Map<string, string>) => ({
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  });
  (globalThis as Record<string, unknown>).localStorage = wrap(memLocal);
  (globalThis as Record<string, unknown>).sessionStorage = wrap(memSession);

  try {
    resetAdminCredential();
    // Seed an existing account to test case-insensitive uniqueness
    const seeded = await registerAdminAccount({
      username: "existing.owner",
      passphrase: "ExistingPass#2026",
      role: "Owner",
    });
    assert.equal(seeded.ok, true);

    assert.equal(isAdminUsernameAvailable("existing.owner"), false);
    assert.equal(isAdminUsernameAvailable("EXISTING.OWNER"), false);
    assert.equal(isAdminUsernameAvailable("unique.admin"), true);
    assert.equal(validateAdminUsername("has space").valid, false);

    // Unauthenticated call is blocked
    const spoofAttempt = await createAccountAfterGithubLogin({
      sessionToken: "fake-token",
      username: "unique.admin",
      passphrase: "StrongPass#2026",
    });
    assert.equal(spoofAttempt.ok, false);

    // Start GitHub token admin session
    const ghSession = createGithubTokenAdminSession({
      githubLogin: "AbdoKamelAyed",
      displayName: "Abdo Kamel",
      role: "Owner",
    });
    assert.equal(ghSession.authMethod, "github-token");
    assert.equal(ghSession.requiresCredentialSetup, true);

    // Reject duplicate username
    const dupRes = await createAccountAfterGithubLogin({
      sessionToken: ghSession.sessionToken,
      username: "EXISTING.OWNER",
      passphrase: "StrongPass#2026",
    });
    assert.equal(dupRes.ok, false);
    assert.equal(Boolean(dupRes.error?.includes("already taken")), true);

    // Reject weak password
    const weakRes = await createAccountAfterGithubLogin({
      sessionToken: ghSession.sessionToken,
      username: "unique.admin",
      passphrase: "123",
    });
    assert.equal(weakRes.ok, false);

    // Create unique user & strong password after GitHub login
    const created = await createAccountAfterGithubLogin({
      sessionToken: ghSession.sessionToken,
      username: "unique.admin",
      displayName: "Unique Admin",
      passphrase: "NewUniquePass#2026",
    });
    assert.equal(created.ok, true);
    assert.equal(created.account?.username, "unique.admin");
    assert.equal(created.account?.algorithm, "PBKDF2-SHA-256");
    assert.equal(created.session?.requiresCredentialSetup, false);
    assert.equal(getActiveAdminSession()?.username, "unique.admin");

    // Verify new credentials can sign in normally afterward
    const loginCheck = await verifyAdminLogin("unique.admin", "NewUniquePass#2026");
    assert.equal(loginCheck.ok, true);
    assert.equal(loginCheck.session?.username, "unique.admin");
  } finally {
    (globalThis as Record<string, unknown>).localStorage = origLocal;
    (globalThis as Record<string, unknown>).sessionStorage = origSession;
  }
});

test("codeRunner detects runnable languages, strips basic TypeScript types, validates JSON, and builds strict CSP sandbox docs", () => {
  assert.equal(getCodeRunnerMode("tsx"), "ts");
  assert.equal(getCodeRunnerMode("javascript"), "js");
  assert.equal(getCodeRunnerMode("svg"), "svg");
  assert.equal(getCodeRunnerMode("html"), "html");
  assert.equal(getCodeRunnerMode("css"), "css");
  assert.equal(getCodeRunnerMode("json"), "json");
  assert.equal(getCodeRunnerMode("bash"), null);
  assert.equal(isRunnableCodeLanguage("ts"), true);
  assert.equal(isRunnableCodeLanguage("python"), false);

  const tsSnippet = `
    interface User { name: string; score: number; }
    export const greet = (name: string, score: number): string => {
      const label: string = name as string;
      return label + ":" + score;
    };
  `;
  const stripped = stripBasicTypeScriptTypes(tsSnippet);
  assert.equal(stripped.includes("interface User"), false);
  assert.equal(stripped.includes("export const"), false);
  assert.equal(stripped.includes("as string"), false);
  assert.equal(stripped.includes("return label + \":\" + score"), true);

  const validJson = evaluateJsonSnippet('{"service":"github","ok":true}');
  assert.equal(validJson.ok, true);
  assert.equal(validJson.jsonSummary, "Valid JSON Object (2 keys)");

  const invalidJson = evaluateJsonSnippet("{bad json}");
  assert.equal(invalidJson.ok, false);
  assert.equal(Boolean(invalidJson.error), true);

  const jsDoc = buildSandboxedJsRunnerDoc('console.log("hi"); return 42;', "run-test-1");
  assert.equal(jsDoc.includes("default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval';"), true);
  assert.equal(jsDoc.includes("hub-code-run-result"), true);
  assert.equal(jsDoc.includes("run-test-1"), true);

  const cssDoc = buildSandboxedPreviewDoc(".card { border: 2px solid #2563eb; }", "css");
  assert.equal(cssDoc.includes("default-src 'none'; style-src 'unsafe-inline';"), true);
  assert.equal(cssDoc.includes(".card { border: 2px solid #2563eb; }"), true);
});

test("mediaUploadStatus summarizes service readiness, asset counts, and active upload jobs per service", () => {
  const sampleAssets = [
    { id: "m1", source: "manual" },
    { id: "m2", source: "github-storage" },
    { id: "m3", source: "github-storage" },
    { id: "m4", source: "google-drive" },
  ] as unknown as MediaAssetRecord[];

  assert.deepEqual(countMediaAssetsByService(sampleAssets), {
    local: 1,
    github: 2,
    drive: 1,
  });

  // All connected & one active GitHub upload job
  const activeSnap = buildMediaUploadStatusSnapshot(
    {
      isOnline: true,
      indexedDbAvailable: true,
      mediaAssets: sampleAssets,
      githubToken: "github_pat_valid_token_1234",
      githubConnection: {
        ok: true,
        username: "AbdoKamelAyed",
        repoFullName: "AbdoKamelAyed/abdokamelayed.github.io",
        defaultBranch: "main",
        canRead: true,
        canWrite: true,
        isAdmin: true,
        scopes: ["repo"],
        verifiedAt: "2026-11-29T00:00:00Z",
      },
      githubVaultMeta: null,
      githubTarget: {
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        branch: "main",
        folder: "media",
      },
      driveConnected: true,
      driveEmail: "abdo@example.com",
      driveProbeOk: true,
      checking: false,
      autoCheckEnabled: true,
      intervalSeconds: 15,
      nextCheckInSeconds: 12,
      lastCheckedAt: "2026-11-29T00:00:00Z",
      jobs: {
        github: { active: true, fileName: "architecture.png", completedCount: 0, totalCount: 1 },
      },
    },
    "en"
  );

  assert.equal(activeSnap.readyServicesCount, 3);
  assert.equal(activeSnap.activeUploadCount, 1);
  assert.equal(activeSnap.services.find((s) => s.id === "local")?.health, "ready");
  assert.equal(activeSnap.services.find((s) => s.id === "github")?.health, "uploading");
  assert.equal(activeSnap.services.find((s) => s.id === "github")?.uploadCount, 2);
  assert.equal(activeSnap.services.find((s) => s.id === "drive")?.health, "ready");
  assert.equal(activeSnap.services.find((s) => s.id === "drive")?.uploadCount, 1);

  // Offline state keeps Local ready while pausing GitHub & Google Drive
  const offlineSnap = buildMediaUploadStatusSnapshot(
    {
      isOnline: false,
      indexedDbAvailable: true,
      mediaAssets: sampleAssets,
      githubToken: "",
      githubConnection: null,
      githubVaultMeta: null,
      githubTarget: {
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        branch: "main",
        folder: "media",
      },
      driveConnected: false,
      checking: false,
      autoCheckEnabled: true,
      intervalSeconds: 15,
      nextCheckInSeconds: 15,
      jobs: {},
    },
    "en"
  );
  assert.equal(offlineSnap.services.find((s) => s.id === "local")?.health, "ready");
  assert.equal(offlineSnap.services.find((s) => s.id === "github")?.health, "offline");
  assert.equal(offlineSnap.services.find((s) => s.id === "drive")?.health, "offline");
  assert.equal(offlineSnap.readyServicesCount, 1);

  // Read-only GitHub token & expired Google Drive session surface actionable error states
  const degradedSnap = buildMediaUploadStatusSnapshot(
    {
      isOnline: true,
      indexedDbAvailable: true,
      mediaAssets: sampleAssets,
      githubToken: "github_pat_readonly_token_123",
      githubConnection: {
        ok: true,
        username: "reader",
        repoFullName: "AbdoKamelAyed/abdokamelayed.github.io",
        defaultBranch: "main",
        canRead: true,
        canWrite: false,
        isAdmin: false,
        scopes: [],
        verifiedAt: "2026-11-29T00:00:00Z",
      },
      githubVaultMeta: null,
      githubTarget: {
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        branch: "main",
        folder: "media",
      },
      driveConnected: true,
      driveProbeOk: false,
      driveProbeError: "Session expired",
      checking: false,
      autoCheckEnabled: false,
      intervalSeconds: 15,
      nextCheckInSeconds: 0,
      jobs: {},
    },
    "en"
  );
  assert.equal(degradedSnap.services.find((s) => s.id === "github")?.health, "error");
  assert.equal(degradedSnap.services.find((s) => s.id === "github")?.canUpload, false);
  assert.equal(degradedSnap.services.find((s) => s.id === "drive")?.health, "error");
  assert.equal(Boolean(getMediaServiceToneClasses("uploading").badge.includes("blue")), true);
});

test("survey forms: lists seed forms and finds by unique id or (id?1234) structure", () => {
  const forms = listSurveyForms();
  assert.ok(forms.length > 0, "should have default seed forms");

  const byId = getSurveyFormByIdOrSlug("1234");
  assert.ok(byId, "should resolve seed survey by id 1234");
  assert.equal(byId?.id, "1234");

  const byFormatted = getSurveyFormByIdOrSlug("(id?1234)");
  assert.ok(byFormatted, "should resolve survey by (id?1234)");

  const byBare = getSurveyFormByIdOrSlug("id?1234");
  assert.ok(byBare, "should resolve survey by id?1234");
});

test("survey forms: submission recording and CSV export", () => {
  const res = submitSurveyResponse({
    formId: "1234",
    answers: {
      f_email: "test@example.com",
      f_rating: 5,
      f_feedback: "Great zero-backend architecture",
    },
  });
  assert.equal(res.ok, true);
  assert.ok(res.submission?.id);

  const subs = listSurveySubmissions("1234");
  assert.ok(subs.length > 0);

  const form = getSurveyFormByIdOrSlug("1234");
  assert.ok(form);
  const csv = exportSurveySubmissionsCsv(form!, subs);
  assert.ok(csv.includes("Submission ID"));
  assert.ok(csv.includes("test@example.com"));
});

test("page builder: home page settings and section ordering", () => {
  const settings = getHomePageLayoutSettings();
  assert.ok(Array.isArray(settings.sectionOrder));
  assert.ok(settings.sectionOrder.includes("articles"));

  const updated = saveHomePageLayoutSettings({
    ...settings,
    customLocationBadge: "Egypt · Industrial Hub",
    sectionOrder: ["github", "articles", "projects", "working_now"],
  });
  assert.equal(updated.customLocationBadge, "Egypt · Industrial Hub");
  assert.equal(updated.sectionOrder[0], "github");
});

test("page builder: custom pages list and lookup by unique id", () => {
  const pages = listCustomPages();
  assert.ok(pages.length > 0);

  const p1 = getCustomPageByIdOrSlug("1234");
  assert.ok(p1, "seed custom page 1234 should exist");

  const byParen = getCustomPageByIdOrSlug("(id?1234)");
  assert.ok(byParen, "should match (id?1234)");

  const newP = saveCustomPage({
    id: "portal-test",
    slug: "portal-test",
    title: { en: "Test Portal", ar: "بوابة اختبار" },
    description: { en: "Testing custom pages", ar: "اختبار" },
    status: "published",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    blocks: [],
  });
  assert.ok(newP.find((x) => x.id === "portal-test"));
});

test("router: parses id?1234, legacy #(id?1234), and unique id queries correctly", () => {
  assert.equal(buildSurveyRouteHref("1234"), "#id?1234");
  assert.equal(buildCustomPageRouteHref("9999"), "#id?9999");

  const routeParen = parseAppRoute("#(id?1234)");
  assert.ok(routeParen.kind === "survey" || routeParen.kind === "custom-page");
  assert.equal(routeParen.path, "#id?1234");

  const routeBare = parseAppRoute("#id?1234");
  assert.ok(routeBare.kind === "survey" || routeBare.kind === "custom-page");
  assert.equal(routeBare.path, "#id?1234");

  const routeForms = parseAppRoute("#/forms?id=1234");
  assert.equal(routeForms.kind, "survey");
  if (routeForms.kind === "survey") {
    assert.equal(routeForms.formId, "1234");
  }

  const routeCustom = parseAppRoute("#/page?id=1234");
  assert.equal(routeCustom.kind, "custom-page");
  if (routeCustom.kind === "custom-page") {
    assert.equal(routeCustom.pageId, "1234");
  }

  const routeArbitraryId = parseAppRoute("#id?13456");
  assert.ok(routeArbitraryId.kind === "survey" || routeArbitraryId.kind === "custom-page");
});

test("survey analytics: aggregates timeline, choice percentages, numeric stats, and CSV escaping", () => {
  const form = {
    id: "7788",
    slug: "arch-check",
    title: { en: "Architecture Check", ar: "فحص المعمارية" },
    description: { en: "Quick check", ar: "فحص" },
    status: "active" as const,
    allowMultiple: true,
    createdAt: "2026-11-20T10:00:00Z",
    updatedAt: "2026-11-20T10:00:00Z",
    fields: [
      { id: "q_role", type: "select" as const, label: { en: "Role", ar: "الدور" }, required: true, options: ["Frontend", "Backend"] },
      { id: "q_rating", type: "rating" as const, label: { en: "Score", ar: "التقييم" }, required: true },
      { id: "q_notes", type: "textarea" as const, label: { en: "Notes", ar: "ملاحظات" }, required: false },
    ],
  };

  const subs = [
    {
      id: "s1",
      formId: "7788",
      submittedAt: "2026-11-21T08:00:00Z",
      answers: { q_role: "Frontend", q_rating: 5, q_notes: 'Great "zero-backend", fast' } as Record<string, string | number | boolean | string[]>,
    },
    {
      id: "s2",
      formId: "7788",
      submittedAt: "2026-11-21T14:00:00Z",
      answers: { q_role: "Frontend", q_rating: 3 } as Record<string, string | number | boolean | string[]>,
    },
    {
      id: "s3",
      formId: "7788",
      submittedAt: "2026-11-22T09:00:00Z",
      answers: { q_role: "Backend", q_rating: 4, q_notes: "Clean UI" } as Record<string, string | number | boolean | string[]>,
    },
  ];

  const summary = buildSurveyAnalyticsSummary(form, subs);
  assert.equal(summary.totalResponses, 3);
  assert.equal(summary.timeline.length, 2);
  assert.deepEqual(summary.timeline[0], { date: "2026-11-21", label: "11-21", count: 2 });
  assert.deepEqual(summary.timeline[1], { date: "2026-11-22", label: "11-22", count: 1 });

  const roleQ = summary.questionBreakdowns.find((q) => q.fieldId === "q_role");
  assert.equal(roleQ?.kind, "choice");
  assert.equal(roleQ?.options?.find((o) => o.value === "Frontend")?.count, 2);
  assert.equal(roleQ?.options?.find((o) => o.value === "Frontend")?.percentage, 67);

  const ratingQ = summary.questionBreakdowns.find((q) => q.fieldId === "q_rating");
  assert.equal(ratingQ?.kind, "numeric");
  assert.equal(ratingQ?.numericStats?.avg, 4);
  assert.equal(ratingQ?.numericStats?.min, 3);
  assert.equal(ratingQ?.numericStats?.max, 5);

  const csv = exportSurveySubmissionsCsv(form, subs);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"Great ""zero-backend"", fast"'));

  const seeded = generateSampleSurveySubmissions(form);
  assert.equal(seeded.length, 6);
});

test("favicon & og:image helpers: SVG favicon data URIs, MIME detection, and uploaded image previews", () => {
  const svgFavicon = buildGeneratedSvgFaviconDataUrl({
    letter: "AK",
    bg: "#0f172a",
    fg: "#ffffff",
    accent: "#2563eb",
    shape: "rounded",
  });
  assert.ok(svgFavicon.startsWith("data:image/svg+xml,"));
  assert.equal(safeMediaUrl(svgFavicon), svgFavicon);
  assert.equal(inferFaviconMimeType(svgFavicon), "image/svg+xml");
  assert.equal(inferFaviconMimeType("/favicon.ico"), "image/x-icon");
  assert.equal(inferFaviconMimeType("data:image/png;base64,AAA"), "image/png");

  const uploadedOg = resolveLinkPreviewImage(
    "data:image/png;base64,iVBORw0KGgo=",
    "/og-cover.jpg",
    "https://abdokamelayed.github.io"
  );
  assert.equal(uploadedOg.displaySrc, "data:image/png;base64,iVBORw0KGgo=");
  assert.equal(uploadedOg.absoluteUrl, "https://abdokamelayed.github.io/og-cover.jpg");
});

test("page studio & existing page unique IDs: resolves #id?1001, #id?13456, templates, and block duplication", () => {
  assert.equal(getExistingPageByUniqueId("1001"), "about");
  assert.equal(getExistingPageByUniqueId("1000"), "home");

  const aboutCfg = getExistingPageConfig("about");
  saveExistingPageConfig({
    ...aboutCfg,
    uniqueId: "1001",
    customTitle: { en: "About Custom Title", ar: "عنوان مخصص" },
  });
  const savedTitle = getExistingPageConfig("about").customTitle;
  assert.equal(typeof savedTitle === "object" && savedTitle !== null ? savedTitle.en : savedTitle, "About Custom Title");

  const routeAbout = parseAppRoute("#id?1001");
  assert.equal(routeAbout.kind, "about");

  const tplPage = createPageFromTemplate("consulting-portal", "13456", "1234");
  assert.equal(tplPage.id, "13456");
  assert.ok(tplPage.blocks.length >= 4);
  saveCustomPage(tplPage);

  const routeCustom13456 = parseAppRoute("#id?13456");
  assert.equal(routeCustom13456.kind, "custom-page");
  if (routeCustom13456.kind === "custom-page") {
    assert.equal(routeCustom13456.pageId, "13456");
  }

  const orig = tplPage.blocks[0];
  const dup = duplicatePageBlock(orig);
  assert.notEqual(dup.id, orig.id);
  assert.equal(dup.kind, orig.kind);
});

test("router & existing pages: resolves #/privacy, #id?1007, and #id?1008", () => {
  assert.equal(parseAppRoute("#/privacy").kind, "privacy");
  assert.equal(parseAppRoute("#id?1007").kind, "privacy");
  assert.equal(parseAppRoute("#id?1008").kind, "work");
  assert.equal(getExistingPageByUniqueId("1007"), "privacy");
  assert.equal(getExistingPageByUniqueId("1008"), "work");
});

test("seoDataset & Agentic SEO engine: evaluates titles, suggests meta/keywords, builds llms.txt, AI robots.txt, and @graph Schema.org", () => {
  const optimal = analyzeTitleStrength("Abdo Kamel — Software Engineer | ABDO Digital Hub", "en");
  assert.equal(optimal.status, "optimal");
  assert.ok(optimal.score >= 82);

  const tooShort = analyzeTitleStrength("ABDO", "en");
  assert.equal(tooShort.status, "short");

  const mockData = {
    website: {
      id: "w",
      siteName: "Abdo Kamel — Software Engineer | ABDO Digital Hub",
      shortTitle: "ABDO",
      domain: "https://abdokamelayed.github.io",
      defaultLanguage: "en",
      supportedLanguages: ["en", "ar"],
      defaultTheme: "light",
      defaultGlassMode: false,
      primaryAccent: "#0f172a",
      secondaryAccent: "#2563eb",
      seoKeywords: ["software engineer", "typescript systems", "zero-backend web app", "automation engineering"],
      seoDescription: {
        en: "Explore Abdo Kamel's engineering builds, live GitHub repositories, technical essays, and structured knowledge guides.",
        ar: "استكشف منصة عبدو كامل الرقمية للمشاريع الهندسية والمقالات التقنية وأرشيف GitHub المباشر.",
      },
      createdAt: "",
      updatedAt: "2026-11-30",
      status: "active",
      source: "test",
      version: "1.0.0",
    },
    profileSettings: {
      id: "p",
      fullName: { en: "Abdo Kamel", ar: "عبدو كامل" },
      roleTitle: { en: "Software Engineer & Systems Builder", ar: "مهندس برمجيات" },
      githubUsername: "AbdoKamelAyed",
      avatarUrl: "/avatar.jpg",
      shortBio: { en: "Builds resilient static systems.", ar: "يبني أنظمة ويب مرنة." },
      mission: { en: "Ship clean tools.", ar: "بناء أدوات نظيفة." },
      careerDirection: { en: "", ar: "" },
      technicalInterests: ["TypeScript", "Automation"],
      selectedAchievements: [],
      contact: { email: "abdo@example.com", github: "https://github.com/AbdoKamelAyed", linkedin: "", website: "", otherLinks: [] },
      createdAt: "",
      updatedAt: "2026-11-30",
      status: "active",
      source: "test",
    },
    projects: [
      {
        id: "p1",
        slug: "abdo-hub",
        name: { en: "ABDO Hub", ar: "منصة عبدو" },
        shortDescription: { en: "Personal Digital Hub", ar: "منصة شخصية" },
        fullDescription: { en: "Zero-backend architecture.", ar: "معمارية بدون خادم." },
        category: "web-applications",
        status: "Active",
        featured: true,
        sortOrder: 1,
        techStack: ["TypeScript", "React"],
        createdAt: "",
        updatedAt: "2026-11-30",
        source: "manual",
      },
    ],
    articles: [
      {
        id: "a1",
        slug: "zero-backend-seo",
        type: "articles",
        category: "architecture",
        title: { en: "Zero-Backend SEO Systems", ar: "أنظمة SEO بدون خادم" },
        subtitle: { en: "Static sites engineered for search & AI agents", ar: "مواقع ساكنة مهيأة للبحث" },
        content: { en: "Content", ar: "محتوى" },
        publishedAt: "2026-11-30",
        categories: ["articles"],
        tags: ["seo", "llms-txt"],
        readingTimeMinutes: 3,
        featured: true,
        createdAt: "",
        updatedAt: "2026-11-30",
        status: "published",
        source: "manual",
      },
    ],
    knowledge: [],
    issues: [],
  } as unknown as HubDatasets;

  const suggestions = generateSeoSuggestions(mockData, "en");
  assert.ok(suggestions.titles.length >= 3);
  assert.ok(suggestions.descriptionsEn.length >= 2);
  assert.ok(suggestions.descriptionsAr.length >= 2);
  assert.ok(suggestions.keywordClusters.length >= 3);

  const merged = mergeSuggestedKeywords("React, TypeScript", ["typescript", "Agentic AI"]);
  assert.equal(merged, "React, TypeScript, Agentic AI");

  const artMeta = suggestArticleSeoMeta(mockData.articles[0], mockData, "en");
  assert.ok(artMeta.seoTitle.includes("ABDO"));
  assert.ok(artMeta.keywords.includes("seo"));

  const readiness = evaluateAgenticAiReadiness(mockData, "en");
  assert.equal(readiness.score, readiness.maxScore);

  const llms = generateLlmsTxt(mockData, "en");
  assert.ok(llms.includes("llms-full.txt"));
  assert.ok(llms.includes("#id?1007"));
  assert.ok(llms.includes("OAI-SearchBot"));

  const llmsFull = generateLlmsFullTxt(mockData, "en");
  assert.ok(llmsFull.includes("### Complete Project Catalog"));
  assert.ok(llmsFull.includes("ABDO Hub"));

  const robots = generateRobotsTxt("https://abdokamelayed.github.io");
  assert.ok(robots.includes("User-agent: GPTBot"));
  assert.ok(robots.includes("User-agent: ClaudeBot"));
  assert.ok(robots.includes("User-agent: PerplexityBot"));

  const sitemap = generateSitemapXml(mockData);
  assert.ok(sitemap.includes("#id?1007"));
  assert.ok(sitemap.includes("#id?1008"));

  const ld = buildStructuredDataJsonLd(mockData, { section: "privacy" }, "en") as {
    "@graph": Array<Record<string, unknown>>;
  };
  assert.ok(Array.isArray(ld["@graph"]));
  const person = ld["@graph"].find((n) => n["@type"] === "Person");
  assert.ok(Array.isArray(person?.knowsAbout) && (person.knowsAbout as string[]).length >= 4);
  const webSite = ld["@graph"].find((n) => n["@type"] === "WebSite");
  assert.ok(webSite?.potentialAction);
  const webPage = ld["@graph"].find((n) => n["@type"] === "PrivacyPolicy");
  assert.ok(webPage?.speakable);
});

test("Elementor Page Builder: creates 5 new widget types, tracks Undo/Redo history, copies/pastes styles, and reorders by drag", () => {
  const cols = createEmptyBlock("columns");
  const pricing = createEmptyBlock("pricing");
  const tabs = createEmptyBlock("tabs");
  const progress = createEmptyBlock("progress");
  const banner = createEmptyBlock("banner");

  assert.equal(cols.kind, "columns");
  assert.equal(pricing.kind, "pricing");
  assert.equal(tabs.kind, "tabs");
  assert.equal(progress.kind, "progress");
  assert.equal(banner.kind, "banner");

  // Undo / Redo history stack
  const h0 = createBlockHistory([cols]);
  const h1 = pushBlockHistory(h0, [cols, pricing]);
  assert.equal(h1.past.length, 1);
  assert.equal(h1.present.length, 2);

  const undone = undoBlockHistory(h1);
  assert.equal(undone.present.length, 1);
  assert.equal(undone.future.length, 1);

  const redone = redoBlockHistory(undone);
  assert.equal(redone.present.length, 2);

  // Copy & Paste visual style preserves target anchorId
  const styledSource = {
    ...cols,
    style: {
      containerWidth: "wide" as const,
      backgroundType: "gradient" as const,
      gradientFrom: "#111827",
      gradientTo: "#1d4ed8",
      anchorId: "source-anchor",
    },
  };
  const copied = copyBlockVisualStyle(styledSource);
  assert.equal(copied.anchorId, undefined);
  const targetBlock = { ...pricing, style: { anchorId: "pricing-anchor" } };
  const pasted = applyBlockVisualStyle(targetBlock, copied);
  assert.equal(pasted.style?.backgroundType, "gradient");
  assert.equal(pasted.style?.anchorId, "pricing-anchor");

  // Drag reorder & insert at index
  const reordered = reorderBlocksByDrag([cols, pricing, tabs], 0, 2);
  assert.deepEqual(reordered.map((b) => b.id), [pricing.id, tabs.id, cols.id]);

  const inserted = insertBlockAtIndex([cols, tabs], banner, 1);
  assert.deepEqual(inserted.map((b) => b.id), [cols.id, banner.id, tabs.id]);
});

test("GitHub Releases publisher: generates markdown changelog, validates inputs, and posts to Releases REST API", async () => {
  const changelog = generateReleaseChangelog(
    {
      website: { siteName: "ABDO Hub", designThemeId: "blueprint" },
      projects: [{ id: "p1", name: { en: "Core Hub", ar: "" }, category: "web" }],
      articles: [{ id: "a1", title: { en: "Release Dispatch", ar: "" }, publishedAt: "2026-11-30" }],
      issues: [],
    } as unknown as HubDatasets,
    "v2.4.0"
  );
  assert.ok(changelog.includes("## Release v2.4.0"));
  assert.ok(changelog.includes("Core Hub"));

  await assert.rejects(
    () =>
      createGitHubRelease({
        token: "",
        owner: "AbdoKamelAyed",
        repo: "abdokamelayed.github.io",
        tagName: "v1.0.0",
      }),
    /Token is required/i
  );

  let capturedUrl = "";
  let capturedMethod = "";
  let capturedBody = "";
  const mockFetch = (async (url: string, init?: RequestInit) => {
    capturedUrl = url;
    capturedMethod = init?.method || "GET";
    capturedBody = String(init?.body || "");
    return new Response(
      JSON.stringify({
        id: 901,
        tag_name: "v2.4.0",
        name: "v2.4.0 — SEO & Builder",
        body: "Notes",
        draft: false,
        prerelease: false,
        target_commitish: "main",
        html_url: "https://github.com/AbdoKamelAyed/abdokamelayed.github.io/releases/tag/v2.4.0",
        published_at: "2026-11-30T00:00:00Z",
        created_at: "2026-11-30T00:00:00Z",
        author: { login: "AbdoKamelAyed" },
      }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  }) as unknown as typeof fetch;

  const created = await createGitHubRelease({
    token: "ghp_test1234567890",
    owner: "AbdoKamelAyed",
    repo: "abdokamelayed.github.io",
    tagName: "v2.4.0",
    name: "v2.4.0 — SEO & Builder",
    body: changelog,
    fetchImpl: mockFetch,
  });

  assert.equal(
    capturedUrl,
    "https://api.github.com/repos/AbdoKamelAyed/abdokamelayed.github.io/releases"
  );
  assert.equal(capturedMethod, "POST");
  assert.ok(capturedBody.includes('"tag_name":"v2.4.0"'));
  assert.equal(created.id, 901);
  assert.equal(created.tagName, "v2.4.0");
  assert.equal(created.authorLogin, "AbdoKamelAyed");
});

test("Cross-browser & external-site visit tracking detects browsers, preserves external referrers, and merges Firefox/Chrome events without dropping concurrent sessions", () => {
  assert.equal(
    detectVisitorBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0"),
    "Firefox"
  );
  assert.equal(
    detectVisitorBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"),
    "Chrome"
  );
  assert.equal(
    detectVisitorBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"),
    "Edge"
  );
  assert.equal(
    detectVisitorBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 Version/17.6 Safari/605.1.15"),
    "Safari"
  );

  const fromRefUrl = extractTrafficSource({
    referrer: "",
    currentHost: "abdokamelayed.github.io",
    pageUrl: "https://abdokamelayed.github.io/?ref=reddit.com#id?17899",
  });
  assert.equal(fromRefUrl.referrerHost, "reddit.com");

  const fromHashParam = extractTrafficSource({
    referrer: "",
    currentHost: "abdokamelayed.github.io",
    pageUrl: "https://abdokamelayed.github.io/#id?17899?utm_source=linkedin.com",
  });
  assert.equal(fromHashParam.referrerHost, "linkedin.com");

  const fromDocRef = extractTrafficSource({
    referrer: "https://news.ycombinator.com/item?id=1234",
    currentHost: "abdokamelayed.github.io",
    pageUrl: "https://abdokamelayed.github.io/#id?17899",
  });
  assert.equal(fromDocRef.referrerHost, "news.ycombinator.com");

  // Simultaneous Chrome and Firefox visits within <2s must BOTH be recorded because sessionId differs
  let chromeStore = createEmptyVisitStore();
  chromeStore = recordVisitEvent(chromeStore, {
    id: "ev-chrome-1",
    path: "#id?17899",
    section: "article-detail",
    targetId: "17899",
    title: "Architecture Article",
    timestamp: "2026-12-01T10:00:00.000Z",
    browser: "Chrome",
    device: "desktop",
    referrerHost: "github.com",
    sessionId: "sess-chrome",
  });

  // Same-session double mount within 2s is ignored
  const afterDup = recordVisitEvent(chromeStore, {
    id: "ev-chrome-dup",
    path: "#id?17899",
    section: "article-detail",
    targetId: "17899",
    title: "Architecture Article",
    timestamp: "2026-12-01T10:00:00.900Z",
    browser: "Chrome",
    device: "desktop",
    referrerHost: "github.com",
    sessionId: "sess-chrome",
  });
  assert.equal(afterDup.totalVisits, 1);

  // Merge an external Firefox visit event recorded at the exact same second
  const merged = mergeVisitEventsIntoStore(afterDup, [
    {
      id: "ev-firefox-1",
      path: "#id?17899",
      section: "article-detail",
      targetId: "17899",
      title: "Architecture Article",
      timestamp: "2026-12-01T10:00:00.500Z",
      dateKey: "2026-12-01",
      browser: "Firefox",
      device: "desktop",
      referrerHost: "reddit.com",
      lang: "en",
      sessionId: "sess-firefox",
    },
  ]);

  assert.equal(merged.totalVisits, 2);
  assert.equal(merged.browserCounts.Chrome, 1);
  assert.equal(merged.browserCounts.Firefox, 1);
  assert.equal(merged.referrerCounts["reddit.com"], 1);
  assert.equal(getArticleViewCount(merged, "art-architecture-digital-hub", "a1", "17899"), 2);

  // Idempotent re-merge must not double count
  const remerged = mergeVisitEventsIntoStore(merged, merged.recentEvents);
  assert.equal(remerged.totalVisits, 2);
});

test("Article og:image uses article cover or embedded image (never default /og-cover.jpg or idb://) and strips static 1200x630 dims", () => {
  const embeddedArt = {
    coverImage: "idb://asset-local-only",
    content: {
      en: "Intro paragraph\n\n[[embed:asset-img-1]]\n\nRest of guide.",
      ar: "",
    },
  };
  const assets = [
    {
      id: "asset-img-1",
      title: { en: "Diagram", ar: "مخطط" },
      mediaType: "image",
      url: "/assets/article-diagram.png",
      createdAt: "2026-12-01",
    },
  ] as unknown as MediaAssetRecord[];
  assert.equal(
    resolveArticleBestImageCandidate(embeddedArt, assets, "/og-cover.jpg"),
    "/assets/article-diagram.png"
  );

  const mdArt = {
    coverImage: "",
    content: {
      en: "Overview ![Architecture](https://cdn.example.com/arch-hero.webp \"Hero\") text",
      ar: "",
    },
  };
  assert.equal(
    resolveArticleBestImageCandidate(mdArt, [], "/og-cover.jpg"),
    "https://cdn.example.com/arch-hero.webp"
  );

  // idb:// passed into resolveLinkPreviewImage must fall back cleanly instead of https://domain/idb://...
  const safePreview = resolveLinkPreviewImage("idb://stale", "/assets/cover.png", "https://abdokamelayed.github.io");
  assert.equal(safePreview.absoluteUrl, "https://abdokamelayed.github.io/assets/cover.png");

  // Full applyPageSeoMetadata check on article #id?17899
  const metas = new Map<string, string>();
  const removed = new Set<string>();
  const origDoc = (globalThis as Record<string, unknown>).document;

  const makeMeta = (key: string, val: string) => {
    metas.set(key, val);
    return {
      attributes: { property: key, content: val } as Record<string, string>,
      setAttribute(k: string, v: string) {
        this.attributes[k] = v;
        if (k === "content") metas.set(this.attributes.name || this.attributes.property, v);
      },
      remove() {
        removed.add(key);
        metas.delete(key);
      },
    };
  };

  const widthEl = makeMeta("og:image:width", "1200");
  const heightEl = makeMeta("og:image:height", "630");
  const headNodes: unknown[] = [];

  (globalThis as Record<string, unknown>).document = {
    title: "",
    head: { appendChild: (n: unknown) => headNodes.push(n) },
    querySelector: (selector: string) => {
      if (selector === 'meta[property="og:image:width"]') return widthEl;
      if (selector === 'meta[property="og:image:height"]') return heightEl;
      return null;
    },
    getElementById: () => null,
    createElement: (tag: string) => ({
      tagName: tag,
      attributes: {} as Record<string, string>,
      textContent: "",
      setAttribute(k: string, v: string) {
        this.attributes[k] = v;
        if (tag === "meta" && k === "content") {
          metas.set(this.attributes.name || this.attributes.property, v);
        }
      },
      remove() {},
    }),
  };

  try {
    const sample = {
      website: {
        siteName: "ABDO Hub",
        domain: "https://abdokamelayed.github.io",
        ogImage: "/og-cover.jpg",
        seoDescription: { en: "Hub description", ar: "وصف" },
        seoKeywords: ["software"],
        updatedAt: "2026-12-01",
      },
      profileSettings: {
        fullName: { en: "Abdo Kamel", ar: "عبدو" },
        avatarUrl: "/avatar.jpg",
        shortBio: { en: "Engineer", ar: "مهندس" },
        contact: { github: "", linkedin: "" },
      },
      articles: [
        {
          id: "art-architecture-digital-hub",
          slug: "architecture-of-static-first-personal-digital-hub",
          shortId: "17899",
          title: { en: "Architecture of a Personal Digital Hub", ar: "معمارية المنصة" },
          subtitle: { en: "Zero-backend publishing architecture.", ar: "معمارية النشر" },
          content: { en: "Deep dive guide.", ar: "دليل" },
          coverImage: "/assets/article-17899-cover.jpg",
          publishedAt: "2026-12-01",
          updatedAt: "2026-12-01",
          categories: ["architecture"],
          tags: ["static"],
          readingTimeMinutes: 5,
          featured: true,
          status: "published",
          source: "manual",
        },
      ],
      projects: [],
      issues: [],
      knowledge: [],
      mediaAssets: [],
    } as unknown as HubDatasets;

    applyPageSeoMetadata(sample, { section: "journal", param: "17899" }, "en");
    assert.equal(
      metas.get("og:image"),
      "https://abdokamelayed.github.io/assets/article-17899-cover.jpg"
    );
    assert.equal(
      metas.get("twitter:image"),
      "https://abdokamelayed.github.io/assets/article-17899-cover.jpg"
    );
    assert.equal(metas.get("og:url"), "https://abdokamelayed.github.io/#id?17899");
    assert.equal(removed.has("og:image:width"), true);
    assert.equal(removed.has("og:image:height"), true);
  } finally {
    (globalThis as Record<string, unknown>).document = origDoc;
  }
});

test("Site-wide #id?<shortId> routing and Short URL Version Engine resolve ?id=17899, #id?17899, legacy #(id?17899), and versioned short aliases", () => {
  const sampleData = {
    articles: [
      {
        id: "art-1",
        slug: "architecture-guide",
        shortId: "17899",
        title: { en: "Architecture Guide", ar: "دليل" },
      },
    ],
    projects: [
      {
        id: "proj-1",
        slug: "hub-core",
        shortId: "20001",
        name: { en: "Hub Core", ar: "النواة" },
      },
    ],
    issues: [],
    knowledge: [],
  } as unknown as Partial<HubDatasets>;

  const records = syncShortUrlDatasets(sampleData);
  const articleRec = records.find((r) => r.entityId === "art-1");
  assert.ok(articleRec);
  assert.equal(articleRec.canonicalCode, "17899");
  assert.ok(articleRec.versions.some((v) => v.versionTag === "v2"));

  // Create custom v3 ultra-short alias and switch active version
  const updated = createShortUrlVersion({
    targetKey: articleRec.targetKey,
    customCode: "arch1",
    activate: true,
  });
  assert.ok(updated);
  assert.equal(updated.activeVersion, "v3");
  assert.equal(resolveShortUrlToken("arch1", sampleData)?.shortId, "17899");
  assert.equal(resolveShortUrlToken("?id=17899", sampleData)?.entityId, "art-1");

  // Duplicate code across different entity is rejected
  const sectionRec = records.find((r) => r.entityId === "projects");
  assert.ok(sectionRec);
  assert.equal(
    createShortUrlVersion({ targetKey: sectionRec.targetKey, customCode: "arch1" }),
    null
  );

  // Switch active version back to v1 and remove v3
  const backV1 = setActiveShortUrlVersion(articleRec.targetKey, "v1");
  assert.equal(backV1?.activeVersion, "v1");
  const afterDel = deleteShortUrlVersion(articleRec.targetKey, "v3");
  assert.equal(afterDel?.versions.some((v) => v.versionTag === "v3"), false);

  // Router formats: #id?17899, ?id=17899, #id?1004, and legacy #(id?17899)
  assert.equal(CANONICAL_SECTION_SHORT_IDS.projects, "1004");
  assert.equal(buildSectionRouteHref("projects"), "#id?1004");
  assert.equal(resolveAbsoluteShareUrl("https://abdokamelayed.github.io/", "#id?17899"), "https://abdokamelayed.github.io/#id?17899");

  assert.deepEqual(parseAppRoute("#id?1004"), { kind: "projects", path: "#id?1004" });
  const rShort = parseAppRoute("#id?17899", "");
  assert.deepEqual(rShort, { kind: "article-detail", slugOrId: "17899", path: "#id?17899" });

  const rLegacyParen = parseAppRoute("#(id?17899)", "");
  assert.deepEqual(rLegacyParen, { kind: "article-detail", slugOrId: "17899", path: "#id?17899" });

  const rQuery = parseAppRoute("", "?id=17899");
  assert.deepEqual(rQuery, { kind: "article-detail", slugOrId: "17899", path: "#id?17899" });

  const rBare = parseAppRoute("#id?20001", "");
  assert.deepEqual(rBare, { kind: "project-detail", slugOrId: "20001", path: "#id?20001" });
});

test("GitHub Pages sub-repository isolation: NavigationRoute allowlist never intercepts /<repo>/ paths", () => {
  const allowlist = [
    /^\/(?:\?.*)?$/,
    /^\/index\.html(?:\?.*)?$/,
    /^\/id(?:\?.*)?$/,
  ];
  const matchesFallback = (pathnameAndSearch: string) =>
    allowlist.some((re) => re.test(pathnameAndSearch));

  // Main hub root URLs MUST match
  assert.equal(matchesFallback("/"), true);
  assert.equal(matchesFallback("/?id=17899"), true);
  assert.equal(matchesFallback("/?utm_source=github.com"), true);
  assert.equal(matchesFallback("/index.html"), true);
  assert.equal(matchesFallback("/id?17899"), true);

  // Deployed sub-repos under abdokamelayed.github.io/<repo>/ MUST NEVER match
  assert.equal(matchesFallback("/Textfzication/"), false);
  assert.equal(matchesFallback("/Textfzication"), false);
  assert.equal(matchesFallback("/abdo/"), false);
  assert.equal(matchesFallback("/Site/index.html"), false);
  assert.equal(matchesFallback("/sensor-dashboard/subpage?v=2"), false);
});














