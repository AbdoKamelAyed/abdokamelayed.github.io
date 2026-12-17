import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyArticleSection,
  classifyArticleSubGenre,
  classifyKnowledgeSection,
  classifyMediaSection,
  classifyMediaSubGenre,
  classifyProjectSection,
  generatePublicationId,
  HUB_CURATED_SECTION_ORDER,
  HUB_CURATED_SECTIONS,
  inferLiteratureLanguage,
  isValidPublicationId,
  resolveArticlePublicationId,
  resolveIssuePublicationId,
  resolveMediaPublicationId,
} from "./hubSections";
import {
  estimatePdfLayout,
  generatePdfBytes,
  hexToPdfRgb,
  loadSavedPdfFormats,
  READY_PDF_FORMATS,
  resolveMarginPt,
  resolvePageDimensions,
} from "./pdfMaker";
import { buildBreadcrumbs } from "./breadcrumbs";
import { parseAppRoute } from "./router";
import { resolveSkeletonVariant } from "./skeletons";
import type { ArticleRecord, HubDatasets, JournalIssueRecord, MediaAssetRecord } from "../types/hub";

function makeArticle(overrides: Partial<ArticleRecord> = {}): ArticleRecord {
  return {
    id: "art-sample",
    slug: "sample-article",
    type: "articles",
    title: { en: "Sample Title", ar: "عنوان تجريبي" },
    subtitle: { en: "Sample subtitle", ar: "وصف" },
    content: { en: "Detailed engineering body content.", ar: "محتوى تجريبي" },
    publishedAt: "2026-12-01",
    categories: ["articles"],
    tags: [],
    readingTimeMinutes: 2,
    featured: false,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    status: "published",
    source: "manual",
    ...overrides,
  };
}

test("Curated domain sections TEK, LETRA, CREA, GENR resolve taxonomy, sub-genres, and heuristics", () => {
  assert.deepEqual(HUB_CURATED_SECTION_ORDER, ["tek", "letra", "crea", "genr"]);
  assert.equal(HUB_CURATED_SECTIONS.tek.shortId, "1011");
  assert.equal(HUB_CURATED_SECTIONS.letra.shortId, "1012");
  assert.equal(HUB_CURATED_SECTIONS.crea.shortId, "1013");
  assert.equal(HUB_CURATED_SECTIONS.genr.shortId, "1014");

  const physicsArt = makeArticle({
    title: { en: "Lagrangian Symmetries and Noether Invariance", ar: "تناظرات لاغرانج" },
    tags: ["physics", "mechanics"],
  });
  assert.equal(classifyArticleSubGenre(physicsArt), "physics");
  assert.equal(classifyArticleSection(physicsArt), "tek");

  const mathArt = makeArticle({
    title: { en: "Spectral Eigen Decomposition in Covariance Graphs", ar: "التحليل الذاتي" },
    tags: ["mathematics", "linear-algebra"],
  });
  assert.equal(classifyArticleSubGenre(mathArt), "math");
  assert.equal(classifyArticleSection(mathArt), "tek");

  const githubArt = makeArticle({
    title: { en: "GitHub Actions Deterministic Builds", ar: "تزامن جيت هب" },
    tags: ["github", "ci"],
  });
  assert.equal(classifyArticleSubGenre(githubArt), "github");
  assert.equal(classifyArticleSection(githubArt), "tek");

  const poemArt = makeArticle({
    title: { en: "Letters of Silent Light", ar: "رسائلُ الضَّوءِ الصَّامِت" },
    tags: ["poetry", "poem"],
  });
  assert.equal(classifyArticleSubGenre(poemArt), "poem");
  assert.equal(classifyArticleSection(poemArt), "letra");

  const novelArt = makeArticle({
    title: { en: "The Glass Observatory — Chapter IV", ar: "المرصد الزجاجي" },
    tags: ["novel", "fiction"],
  });
  assert.equal(classifyArticleSubGenre(novelArt), "novel");
  assert.equal(classifyArticleSection(novelArt), "letra");

  const storyArt = makeArticle({
    title: { en: "The Clockmaker on the Nile", ar: "ساعاتيّ النيل" },
    tags: ["story", "short-story"],
  });
  assert.equal(classifyArticleSubGenre(storyArt), "story");
  assert.equal(classifyArticleSection(storyArt), "letra");

  const creaArt = makeArticle({
    title: { en: "Studio Light Photography Study", ar: "دراسة تصوير" },
    tags: ["photography"],
  });
  assert.equal(classifyArticleSubGenre(creaArt), "photography");
  assert.equal(classifyArticleSection(creaArt), "crea");

  const genrArt = makeArticle({
    title: { en: "Weekend Field Reflections", ar: "تأملات أسبوعية" },
    tags: ["reflection", "notes"],
  });
  assert.equal(classifyArticleSubGenre(genrArt), "general");
  assert.equal(classifyArticleSection(genrArt), "genr");

  // Explicit override takes precedence
  const forcedCrea = makeArticle({ hubSection: "crea", subGenre: "design", tags: ["math"] });
  assert.equal(classifyArticleSection(forcedCrea), "crea");
  assert.equal(classifyArticleSubGenre(forcedCrea), "design");
});

test("inferLiteratureLanguage distinguishes Arabic, English, and Bilingual works", () => {
  assert.equal(
    inferLiteratureLanguage({
      title: { en: "Silence", ar: "صمت القصيدة" },
      content: { en: "English verse line about stars and twilight.", ar: "سطور شعرية عربية عن النجوم والغسق." },
      tags: [],
    }),
    "bilingual"
  );
  assert.equal(
    inferLiteratureLanguage({
      title: { en: "", ar: "قصيدة الفجر" },
      content: { en: "", ar: "نكتب الشعر العربي الأصيل على ضفاف النيل." },
      tags: [],
    }),
    "ar"
  );
  assert.equal(
    inferLiteratureLanguage({
      title: { en: "Midnight Watch", ar: "Midnight Watch" },
      content: { en: "A pure English short story.", ar: "A pure English short story." },
      tags: [],
    }),
    "en"
  );
});

test("Media, Project, Knowledge classification and Publication ID generation produce stable valid codes", () => {
  const photoAsset: MediaAssetRecord = {
    id: "asset-photo-1",
    title: { en: "Monochrome Desk Frame", ar: "إطار مكتب" },
    mediaType: "image",
    mimeType: "image/jpeg",
    url: "/assets/desk.jpg",
    storageMode: "url",
    tags: ["photography"],
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    status: "published",
    source: "manual",
  };
  assert.equal(classifyMediaSubGenre(photoAsset), "photography");
  assert.equal(classifyMediaSection(photoAsset), "crea");
  const mediaPubId = resolveMediaPublicationId(photoAsset);
  assert.equal(isValidPublicationId(mediaPubId), true);
  assert.equal(mediaPubId.startsWith("PUB-CREA-2026-"), true);

  assert.equal(
    classifyProjectSection({
      category: "web-applications",
      techStack: ["TypeScript", "React"],
      name: { en: "Portfolio", ar: "موقع" },
    }),
    "tek"
  );
  assert.equal(
    classifyKnowledgeSection({
      category: "physics",
      tags: ["mechanics"],
      title: { en: "Action Principle", ar: "مبدأ الفعل" },
    }),
    "tek"
  );

  const generated = generatePublicationId({
    section: "letra",
    entityKind: "article",
    entityId: "art-poem-01",
    shortId: "17907",
    publishedAt: "2026-11-28",
  });
  assert.equal(generated, "PUB-LETRA-2026-17907");
  assert.equal(isValidPublicationId(generated), true);

  const explicitArt = makeArticle({ publicationId: "PUB-TEK-2026-17905" });
  assert.equal(resolveArticlePublicationId(explicitArt), "PUB-TEK-2026-17905");

  const issueSample = {
    id: "iss-1",
    hubSection: "tek",
    publishedAt: "2026-12-02",
  } as JournalIssueRecord;
  assert.equal(isValidPublicationId(resolveIssuePublicationId(issueSample)), true);
});

test("Short URLs #id?1011..#id?1014 parse into tek, letra, crea, genr routes with breadcrumbs and skeletons", () => {
  assert.deepEqual(parseAppRoute("#id?1011"), { kind: "tek", path: "#id?1011" });
  assert.deepEqual(parseAppRoute("#id?1012"), { kind: "letra", path: "#id?1012" });
  assert.deepEqual(parseAppRoute("#id?1013"), { kind: "crea", path: "#id?1013" });
  assert.deepEqual(parseAppRoute("#id?1014"), { kind: "genr", path: "#id?1014" });
  assert.deepEqual(parseAppRoute("#/tek"), { kind: "tek", path: "#id?1011" });

  const mockHub = { projects: [], articles: [], issues: [] } as unknown as HubDatasets;
  const tekCrumbs = buildBreadcrumbs({ section: "tek" }, mockHub, "en");
  assert.equal(tekCrumbs[1]?.id, "tek");
  assert.equal(tekCrumbs[1]?.href, "#id?1011");

  assert.equal(resolveSkeletonVariant({ section: "tek" }), "github");
  assert.equal(resolveSkeletonVariant({ section: "letra" }), "journal-list");
  assert.equal(resolveSkeletonVariant({ section: "crea" }), "projects-grid");
  assert.equal(resolveSkeletonVariant({ section: "genr" }), "home");
});

test("PDF Engine Maker supports ready formats, Letter vs A4 geometry, layout estimation, and Publication ID stamping", () => {
  assert.equal(READY_PDF_FORMATS.length >= 4, true);
  const loaded = loadSavedPdfFormats();
  assert.equal(loaded.formats.length >= 4, true);
  assert.deepEqual(resolvePageDimensions("A4"), { width: 595.28, height: 841.89 });
  assert.deepEqual(resolvePageDimensions("Letter"), { width: 612, height: 792 });
  assert.equal(resolveMarginPt("compact"), 38);
  assert.equal(resolveMarginPt("balanced"), 52);
  assert.equal(resolveMarginPt("wide"), 68);
  assert.equal(hexToPdfRgb("#2563eb")[2] > 0.8, true);

  const lookbookFormat = READY_PDF_FORMATS.find((f) => f.id === "crea-lookbook")!;
  const docInput = {
    kicker: "ABDO HUB | CREA",
    publicationId: "PUB-CREA-2026-40101",
    title: "Visual Lookbook Test",
    subtitle: "Architectural lighting studies",
    metadataLine: "By Abdo Kamel | PUB-CREA-2026-40101 | 2026-12-01",
    sections: [
      {
        title: "Plate 01",
        publicationId: "PUB-CREA-2026-40101",
        markdownContent: "## Lighting Ratio\n\nSoft key diffusion across matte textures.",
      },
    ],
  };

  const est = estimatePdfLayout(docInput, lookbookFormat);
  assert.equal(est.pageWidthPt, 612);
  assert.equal(est.pageHeightPt, 792);
  assert.equal(est.totalPages >= 1, true);

  const bytes = generatePdfBytes(docInput, lookbookFormat);
  const pdfText = new TextDecoder().decode(bytes);
  assert.equal(pdfText.startsWith("%PDF-1.4"), true);
  assert.equal(pdfText.includes("MediaBox [0 0 612 792]"), true);
  assert.equal(pdfText.includes("PUB-CREA-2026-40101"), true);
  assert.equal(pdfText.includes("CREA ARCHIVE"), true);
  assert.equal(pdfText.includes("%%EOF"), true);
});
