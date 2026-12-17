import type {
  ArticleRecord,
  JournalIssueRecord,
  Lang,
  PdfDesignFormat,
  PdfFontChoice,
  PdfMarginPreset,
  PdfPageSize,
} from "../types/hub";
import { savePublishedDataset } from "../services/dataService";
import { calculateReadingTimeMinutes } from "./analytics";
import { resolveArticlePublicationId, resolveIssuePublicationId } from "./hubSections";
import { loc } from "./i18n";
import { parseMarkdownBlocks, tokenizeInlineMarkdown } from "./markdown";

export interface PdfArticleSection {
  title: string;
  subtitle?: string;
  byline?: string;
  publicationId?: string;
  abstractText?: string;
  markdownContent: string;
  tags?: string[];
}

export interface PdfDocumentInput {
  kicker: string;
  publicationId?: string;
  title: string;
  subtitle?: string;
  metadataLine: string;
  editorialNote?: string;
  sections: PdfArticleSection[];
  footerCredit?: string;
}

export const PDF_FORMATS_STORAGE_KEY = "abdo_hub_pdf_studio_formats_v1";
export const PDF_FORMATS_DATASET_PATH = "./data/settings/pdf-formats.json";

export const READY_PDF_FORMATS: PdfDesignFormat[] = [
  {
    id: "tech-monograph",
    name: { en: "TEK Engineering Monograph", ar: "إصدار TEK الهندسي" },
    description: {
      en: "Precision A4 layout with boxed cobalt header, sans-serif headings, and Publication ID stamp.",
      ar: "تنسيق A4 هندسي دقيق مع ترويسة زرقاء وعناوين واضحة وختم رقم النشر.",
    },
    pageSize: "A4",
    margins: "balanced",
    fontFamily: "helvetica",
    fontScale: 1,
    accentHex: "#2563eb",
    headerStyle: "boxed-banner",
    coverLayout: "monograph",
    showPublicationId: true,
    showRunningHeader: true,
    showWatermark: false,
    watermarkText: "TEK EDITION",
    footerCredit: "ABDO Digital Hub — TEK Monograph",
    isPreset: true,
  },
  {
    id: "letra-chapbook",
    name: { en: "LETRA Literary Chapbook", ar: "كُتيّب LETRA الأدبي" },
    description: {
      en: "Classic serif typography, generous literary margins, and warm ink accents for poetry and fiction.",
      ar: "خطوط كلاسيكية أنيقة وهوامش أدبية واسعة ولمسات حبر دافئة للشعر والرواية والقصة.",
    },
    pageSize: "A4",
    margins: "wide",
    fontFamily: "times",
    fontScale: 1.08,
    accentHex: "#b45309",
    headerStyle: "editorial-rule",
    coverLayout: "classic",
    showPublicationId: true,
    showRunningHeader: true,
    showWatermark: false,
    watermarkText: "LETRA EDITION",
    footerCredit: "ABDO Digital Hub — LETRA Literary Press",
    isPreset: true,
  },
  {
    id: "crea-lookbook",
    name: { en: "CREA Visual Lookbook", ar: "كتالوج CREA البصري" },
    description: {
      en: "US Letter gallery format tuned for photography notes, design case studies, and curations.",
      ar: "تنسيق US Letter مخصص لملاحظات التصوير الفوتوغرافي ودراسات التصميم الإبداعي.",
    },
    pageSize: "Letter",
    margins: "balanced",
    fontFamily: "helvetica",
    fontScale: 1.02,
    accentHex: "#0f766e",
    headerStyle: "boxed-banner",
    coverLayout: "gallery",
    showPublicationId: true,
    showRunningHeader: true,
    showWatermark: true,
    watermarkText: "CREA ARCHIVE",
    footerCredit: "ABDO Digital Hub — CREA Visual Studio",
    isPreset: true,
  },
  {
    id: "genr-digest",
    name: { en: "GENR Executive Digest", ar: "ملخص GENR العام" },
    description: {
      en: "Compact A4 monospace-accented briefing format optimized for high-density reading.",
      ar: "تنسيق A4 مضغوط بحاشية أحادية العرض للقراءة المكثفة والمنشورات العامة.",
    },
    pageSize: "A4",
    margins: "compact",
    fontFamily: "courier",
    fontScale: 0.94,
    accentHex: "#334155",
    headerStyle: "minimal-mono",
    coverLayout: "classic",
    showPublicationId: true,
    showRunningHeader: true,
    showWatermark: false,
    watermarkText: "GENR DIGEST",
    footerCredit: "ABDO Digital Hub — GENR Edition",
    isPreset: true,
  },
];

export interface PdfFormatsState {
  formats: PdfDesignFormat[];
  activeFormatId: string;
}

export function loadSavedPdfFormats(): PdfFormatsState {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(PDF_FORMATS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PdfFormatsState>;
        if (Array.isArray(parsed.formats) && parsed.formats.length > 0) {
          const mergedCustom = parsed.formats.filter(
            (f) => f && f.id && !READY_PDF_FORMATS.some((p) => p.id === f.id)
          );
          const all = [...READY_PDF_FORMATS, ...mergedCustom];
          const activeId =
            parsed.activeFormatId && all.some((f) => f.id === parsed.activeFormatId)
              ? parsed.activeFormatId
              : READY_PDF_FORMATS[0].id;
          return { formats: all, activeFormatId: activeId };
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    formats: [...READY_PDF_FORMATS],
    activeFormatId: READY_PDF_FORMATS[0].id,
  };
}

export function savePdfStudioFormats(formats: PdfDesignFormat[], activeFormatId: string): void {
  const dedupedCustom = formats.filter((f) => f && f.id && !READY_PDF_FORMATS.some((p) => p.id === f.id));
  const payload: PdfFormatsState & { id: string; updatedAt: string; status: string; source: string; createdAt: string } = {
    id: "pdf-studio-formats",
    formats: [...READY_PDF_FORMATS, ...dedupedCustom],
    activeFormatId,
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: new Date().toISOString(),
    status: "active",
    source: "pdf-studio",
  };
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(PDF_FORMATS_STORAGE_KEY, JSON.stringify({ formats: payload.formats, activeFormatId }));
    }
  } catch {
    // Ignore quota errors
  }
  savePublishedDataset(PDF_FORMATS_DATASET_PATH, payload);
}

interface PdfLine {
  text: string;
  font: "F1" | "F2" | "F3" | "F4" | "F5" | "F6";
  size: number;
  leading: number;
  indent: number;
  colorRgb?: [number, number, number];
  ruleBelow?: boolean;
  pageBreakBefore?: boolean;
}

export function hexToPdfRgb(hex: string | undefined): [number, number, number] {
  const fallback: [number, number, number] = [0.15, 0.39, 0.92];
  if (!hex || typeof hex !== "string") return fallback;
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function resolvePageDimensions(pageSize: PdfPageSize): { width: number; height: number } {
  return pageSize === "Letter" ? { width: 612, height: 792 } : { width: 595.28, height: 841.89 };
}

export function resolveMarginPt(margins: PdfMarginPreset): number {
  if (margins === "compact") return 38;
  if (margins === "wide") return 68;
  return 52;
}

function getBodyFont(choice: PdfFontChoice): "F1" | "F3" | "F4" {
  if (choice === "times") return "F4";
  if (choice === "courier") return "F3";
  return "F1";
}

function getBoldFont(choice: PdfFontChoice): "F2" | "F5" | "F6" {
  if (choice === "times") return "F5";
  if (choice === "courier") return "F6";
  return "F2";
}

function toPdfAscii(input: string): string {
  // PDF standard Type1 fonts expect 8-bit WinAnsi; normalize typography & keep ASCII clean.
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00B7/g, " | ")
    .replace(/\r?\n/g, " ");
  let out = "";
  for (const ch of normalized) {
    const code = ch.charCodeAt(0);
    if (code >= 32 && code <= 126) {
      out += ch;
    } else if (code >= 160 && code <= 255) {
      out += ch;
    } else {
      out += " ";
    }
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

function escapePdfLiteral(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars: number): string[] {
  const clean = toPdfAscii(text);
  if (!clean) return [];
  const safeMax = Math.max(24, Math.floor(maxChars));
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word.length > safeMax ? word.slice(0, safeMax) : word;
    } else if (current.length + 1 + word.length <= safeMax) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word.length > safeMax ? word.slice(0, safeMax) : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function stripInline(raw: string): string {
  return tokenizeInlineMarkdown(raw)
    .map((t) => t.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildPdfLines(doc: PdfDocumentInput, format: PdfDesignFormat): PdfLine[] {
  const lines: PdfLine[] = [];
  const accent = hexToPdfRgb(format.accentHex);
  const bodyFont = getBodyFont(format.fontFamily);
  const boldFont = getBoldFont(format.fontFamily);
  const scale = Number.isFinite(format.fontScale) && format.fontScale > 0.6 && format.fontScale < 1.5 ? format.fontScale : 1;
  const widthFactor = format.margins === "wide" ? 0.84 : format.margins === "compact" ? 1.12 : 1;
  const maxBodyChars = Math.round((86 * widthFactor) / scale);

  if (format.headerStyle === "boxed-banner") {
    lines.push({ text: " ", font: bodyFont, size: 12, leading: 26, indent: 0 });
  }

  const kickerParts = [doc.kicker];
  if (format.showPublicationId && doc.publicationId) {
    kickerParts.push(`ID: ${doc.publicationId}`);
  }
  const combinedKicker = kickerParts.filter(Boolean).join(" | ");
  if (combinedKicker) {
    lines.push({
      text: toPdfAscii(combinedKicker.toUpperCase()),
      font: boldFont,
      size: 9 * scale,
      leading: 14 * scale,
      indent: 0,
      colorRgb: accent,
    });
  }

  for (const w of wrapLine(doc.title, Math.round(54 * widthFactor / scale))) {
    lines.push({
      text: w,
      font: boldFont,
      size: 20 * scale,
      leading: 25 * scale,
      indent: 0,
      colorRgb: [0.06, 0.09, 0.16],
    });
  }

  if (doc.subtitle) {
    for (const w of wrapLine(doc.subtitle, Math.round(78 * widthFactor / scale))) {
      lines.push({
        text: w,
        font: bodyFont,
        size: 11.5 * scale,
        leading: 16 * scale,
        indent: 0,
        colorRgb: [0.28, 0.33, 0.41],
      });
    }
  }

  if (doc.metadataLine) {
    lines.push({
      text: toPdfAscii(doc.metadataLine),
      font: "F3",
      size: 9 * scale,
      leading: 16 * scale,
      indent: 0,
      colorRgb: [0.39, 0.45, 0.54],
      ruleBelow: true,
    });
  }

  if (doc.editorialNote) {
    lines.push({ text: " ", font: bodyFont, size: 8, leading: 8, indent: 0 });
    lines.push({
      text: "EDITORIAL FOREWORD",
      font: boldFont,
      size: 9.5 * scale,
      leading: 14 * scale,
      indent: 0,
      colorRgb: accent,
    });
    for (const w of wrapLine(doc.editorialNote, maxBodyChars)) {
      lines.push({
        text: w,
        font: bodyFont,
        size: 10.5 * scale,
        leading: 15 * scale,
        indent: 0,
        colorRgb: [0.15, 0.2, 0.28],
      });
    }
    lines.push({ text: " ", font: bodyFont, size: 8, leading: 10, indent: 0, ruleBelow: true });
  }

  if (doc.sections.length > 1) {
    lines.push({ text: " ", font: bodyFont, size: 8, leading: 10, indent: 0 });
    lines.push({
      text: "CONTENTS IN THIS EDITION",
      font: boldFont,
      size: 10 * scale,
      leading: 16 * scale,
      indent: 0,
      colorRgb: [0.06, 0.09, 0.16],
    });
    doc.sections.forEach((sec, idx) => {
      const pubSuffix = format.showPublicationId && sec.publicationId ? ` [${sec.publicationId}]` : "";
      for (const w of wrapLine(`${String(idx + 1).padStart(2, "0")}. ${sec.title}${pubSuffix}`, maxBodyChars - 4)) {
        lines.push({
          text: w,
          font: bodyFont,
          size: 10 * scale,
          leading: 14 * scale,
          indent: 10,
          colorRgb: [0.2, 0.25, 0.33],
        });
      }
    });
  }

  doc.sections.forEach((sec, secIdx) => {
    if (secIdx > 0 || doc.sections.length > 1) {
      lines.push({ text: " ", font: bodyFont, size: 8, leading: 12, indent: 0, pageBreakBefore: secIdx > 0 });
    }
    if (doc.sections.length > 1) {
      const chapLabel =
        format.showPublicationId && sec.publicationId
          ? `CHAPTER ${String(secIdx + 1).padStart(2, "0")} | ${sec.publicationId}`
          : `CHAPTER ${String(secIdx + 1).padStart(2, "0")}`;
      lines.push({
        text: toPdfAscii(chapLabel),
        font: boldFont,
        size: 8.5 * scale,
        leading: 13 * scale,
        indent: 0,
        colorRgb: accent,
      });
      for (const w of wrapLine(sec.title, Math.round(60 * widthFactor / scale))) {
        lines.push({
          text: w,
          font: boldFont,
          size: 16 * scale,
          leading: 21 * scale,
          indent: 0,
          colorRgb: [0.06, 0.09, 0.16],
        });
      }
      if (sec.subtitle) {
        for (const w of wrapLine(sec.subtitle, maxBodyChars - 4)) {
          lines.push({
            text: w,
            font: bodyFont,
            size: 10.5 * scale,
            leading: 15 * scale,
            indent: 0,
            colorRgb: [0.35, 0.4, 0.48],
          });
        }
      }
      if (sec.byline) {
        lines.push({
          text: toPdfAscii(sec.byline),
          font: "F3",
          size: 8.5 * scale,
          leading: 15 * scale,
          indent: 0,
          colorRgb: [0.42, 0.47, 0.56],
          ruleBelow: true,
        });
      }
    }

    if (sec.abstractText) {
      lines.push({ text: " ", font: bodyFont, size: 8, leading: 8, indent: 0 });
      lines.push({
        text: "KEY SUMMARY",
        font: boldFont,
        size: 9 * scale,
        leading: 14 * scale,
        indent: 8,
        colorRgb: accent,
      });
      for (const w of wrapLine(sec.abstractText, maxBodyChars - 4)) {
        lines.push({
          text: w,
          font: bodyFont,
          size: 10 * scale,
          leading: 14.5 * scale,
          indent: 8,
          colorRgb: [0.2, 0.25, 0.33],
        });
      }
    }

    const blocks = parseMarkdownBlocks(sec.markdownContent || "");
    for (const block of blocks) {
      if (block.type === "h2") {
        lines.push({ text: " ", font: bodyFont, size: 6, leading: 8, indent: 0 });
        for (const w of wrapLine(stripInline(block.text), Math.round(66 * widthFactor / scale))) {
          lines.push({
            text: w,
            font: boldFont,
            size: 13.5 * scale,
            leading: 18 * scale,
            indent: 0,
            colorRgb: [0.06, 0.09, 0.16],
          });
        }
      } else if (block.type === "h3") {
        lines.push({ text: " ", font: bodyFont, size: 5, leading: 6, indent: 0 });
        for (const w of wrapLine(stripInline(block.text), Math.round(72 * widthFactor / scale))) {
          lines.push({
            text: w,
            font: boldFont,
            size: 11.5 * scale,
            leading: 16 * scale,
            indent: 0,
            colorRgb: [0.12, 0.16, 0.23],
          });
        }
      } else if (block.type === "blockquote") {
        lines.push({ text: " ", font: bodyFont, size: 4, leading: 4, indent: 0 });
        for (const w of wrapLine(`" ${stripInline(block.text)} "`, maxBodyChars - 8)) {
          lines.push({
            text: w,
            font: bodyFont,
            size: 10.5 * scale,
            leading: 15 * scale,
            indent: 14,
            colorRgb: [0.28, 0.33, 0.41],
          });
        }
      } else if (block.type === "ul") {
        for (const item of block.items) {
          const wrapped = wrapLine(`* ${stripInline(item)}`, maxBodyChars - 4);
          wrapped.forEach((w, idx) => {
            lines.push({
              text: idx === 0 ? w : `  ${w}`,
              font: bodyFont,
              size: 10.5 * scale,
              leading: 15 * scale,
              indent: 10,
              colorRgb: [0.1, 0.14, 0.21],
            });
          });
        }
      } else if (block.type === "code") {
        lines.push({ text: " ", font: "F3", size: 4, leading: 5, indent: 0 });
        const rawCodeLines = block.code.split("\n");
        for (const codeRow of rawCodeLines) {
          const cleanRow = toPdfAscii(codeRow) || " ";
          const maxCodeLen = Math.max(48, maxBodyChars - 10);
          const chunks =
            cleanRow.length > maxCodeLen
              ? cleanRow.match(new RegExp(`.{1,${maxCodeLen}}`, "g")) || [cleanRow]
              : [cleanRow];
          for (const chunk of chunks) {
            lines.push({
              text: chunk,
              font: "F3",
              size: 8.5 * scale,
              leading: 12 * scale,
              indent: 12,
              colorRgb: [0.12, 0.16, 0.23],
            });
          }
        }
        lines.push({ text: " ", font: "F3", size: 4, leading: 5, indent: 0 });
      } else if (block.type === "embed") {
        lines.push({
          text: toPdfAscii(`[Embedded Media Asset: ${block.assetId}${block.caption ? ` - ${block.caption}` : ""}]`),
          font: "F3",
          size: 9 * scale,
          leading: 15 * scale,
          indent: 8,
          colorRgb: accent,
        });
      } else if (block.type === "img") {
        lines.push({
          text: toPdfAscii(`[Figure: ${block.alt || block.src}]`),
          font: "F3",
          size: 9 * scale,
          leading: 14 * scale,
          indent: 8,
          colorRgb: [0.39, 0.45, 0.54],
        });
      } else if (block.type === "math") {
        lines.push({ text: " ", font: "F3", size: 4, leading: 5, indent: 0 });
        for (const w of wrapLine(toPdfAscii(block.tex), Math.max(44, maxBodyChars - 10))) {
          lines.push({
            text: w,
            font: "F3",
            size: 9.5 * scale,
            leading: 14 * scale,
            indent: 14,
            colorRgb: accent,
          });
        }
        lines.push({ text: " ", font: "F3", size: 4, leading: 5, indent: 0 });
      } else if (block.type === "poetry") {
        lines.push({ text: " ", font: bodyFont, size: 4, leading: 5, indent: 0 });
        for (const verse of block.text.split("\n")) {
          const clean = stripInline(verse);
          for (const w of wrapLine(clean || " ", Math.max(40, maxBodyChars - 14))) {
            lines.push({
              text: w,
              font: bodyFont,
              size: 10.5 * scale,
              leading: 16 * scale,
              indent: 18,
              colorRgb: [0.1, 0.14, 0.21],
            });
          }
        }
        lines.push({ text: " ", font: bodyFont, size: 4, leading: 5, indent: 0 });
      } else {
        lines.push({ text: " ", font: bodyFont, size: 4, leading: 5, indent: 0 });
        for (const w of wrapLine(stripInline(block.text), maxBodyChars)) {
          lines.push({
            text: w,
            font: bodyFont,
            size: 10.5 * scale,
            leading: 15.5 * scale,
            indent: 0,
            colorRgb: [0.1, 0.14, 0.21],
          });
        }
      }
    }

    if (sec.tags && sec.tags.length > 0) {
      lines.push({ text: " ", font: bodyFont, size: 4, leading: 6, indent: 0 });
      lines.push({
        text: toPdfAscii(`Tags: ${sec.tags.map((t) => `#${t}`).join(" ")}`),
        font: "F3",
        size: 8.5 * scale,
        leading: 14 * scale,
        indent: 0,
        colorRgb: [0.39, 0.45, 0.54],
      });
    }
  });

  return lines;
}

export interface PdfLayoutEstimation {
  pageWidthPt: number;
  pageHeightPt: number;
  marginXPt: number;
  totalPages: number;
  lineCount: number;
  accentRgb: [number, number, number];
}

export function estimatePdfLayout(
  doc: PdfDocumentInput,
  format: PdfDesignFormat = READY_PDF_FORMATS[0]
): PdfLayoutEstimation {
  const { width: PAGE_W, height: PAGE_H } = resolvePageDimensions(format.pageSize);
  const MARGIN_X = resolveMarginPt(format.margins);
  const TOP_Y = PAGE_H - 56;
  const BOTTOM_Y = 58;
  const lines = buildPdfLines(doc, format);

  let pages = 1;
  let hasLinesOnPage = false;
  let y = TOP_Y;

  for (const line of lines) {
    if (line.pageBreakBefore && hasLinesOnPage) {
      pages += 1;
      hasLinesOnPage = false;
      y = TOP_Y;
    }
    if (y - line.leading < BOTTOM_Y && hasLinesOnPage) {
      pages += 1;
      hasLinesOnPage = false;
      y = TOP_Y;
    }
    hasLinesOnPage = true;
    y -= line.leading;
    if (line.ruleBelow) y -= 6;
  }

  return {
    pageWidthPt: PAGE_W,
    pageHeightPt: PAGE_H,
    marginXPt: MARGIN_X,
    totalPages: pages,
    lineCount: lines.length,
    accentRgb: hexToPdfRgb(format.accentHex),
  };
}

export function generatePdfBytes(
  doc: PdfDocumentInput,
  format: PdfDesignFormat = READY_PDF_FORMATS[0]
): Uint8Array {
  const { width: PAGE_W, height: PAGE_H } = resolvePageDimensions(format.pageSize);
  const MARGIN_X = resolveMarginPt(format.margins);
  const TOP_Y = PAGE_H - 56;
  const BOTTOM_Y = 58;
  const accent = hexToPdfRgb(format.accentHex);

  const lines = buildPdfLines(doc, format);
  const pageStreams: string[] = [];
  let currentCmds: string[] = [];
  let y = TOP_Y;

  const pushPage = () => {
    pageStreams.push(currentCmds.join("\n"));
    currentCmds = [];
    y = TOP_Y;
  };

  for (const line of lines) {
    if (line.pageBreakBefore && currentCmds.length > 0) {
      pushPage();
    }
    if (y - line.leading < BOTTOM_Y && currentCmds.length > 0) {
      pushPage();
    }
    const [r, g, b] = line.colorRgb || [0.08, 0.1, 0.15];
    const x = MARGIN_X + line.indent;
    const escaped = escapePdfLiteral(line.text || " ");
    currentCmds.push(
      `BT /${line.font} ${line.size.toFixed(1)} Tf ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escaped}) Tj ET`
    );
    y -= line.leading;
    if (line.ruleBelow) {
      currentCmds.push(
        `${accent[0].toFixed(2)} ${accent[1].toFixed(2)} ${accent[2].toFixed(2)} RG 0.8 w ${MARGIN_X.toFixed(2)} ${(y + 3).toFixed(2)} m ${(PAGE_W - MARGIN_X).toFixed(2)} ${(y + 3).toFixed(2)} l S`
      );
      y -= 6;
    }
  }

  if (currentCmds.length > 0 || pageStreams.length === 0) {
    pushPage();
  }

  const totalPages = pageStreams.length;
  const footerBase = format.footerCredit || doc.footerCredit || doc.kicker || "ABDO Personal Digital Hub";
  const footerText = toPdfAscii(
    format.showPublicationId && doc.publicationId ? `${footerBase} | ${doc.publicationId}` : footerBase
  );
  const runningHeaderText = toPdfAscii(
    format.showPublicationId && doc.publicationId ? `${doc.title} | ${doc.publicationId}` : doc.title
  ).slice(0, 72);

  const stampedStreams = pageStreams.map((stream, idx) => {
    const extras: string[] = [];
    if (idx === 0 && format.headerStyle === "boxed-banner") {
      extras.push(
        `${accent[0].toFixed(2)} ${accent[1].toFixed(2)} ${accent[2].toFixed(2)} rg ${MARGIN_X.toFixed(2)} ${(PAGE_H - 42).toFixed(2)} ${(PAGE_W - MARGIN_X * 2).toFixed(2)} 10 re f`
      );
    }
    if (idx > 0 && format.showRunningHeader) {
      extras.push(
        `BT /F3 7.5 Tf 0.45 0.50 0.58 rg ${MARGIN_X.toFixed(2)} ${(PAGE_H - 28).toFixed(2)} Td (${escapePdfLiteral(runningHeaderText)}) Tj ET`,
        `0.85 0.88 0.92 RG 0.4 w ${MARGIN_X.toFixed(2)} ${(PAGE_H - 34).toFixed(2)} m ${(PAGE_W - MARGIN_X).toFixed(2)} ${(PAGE_H - 34).toFixed(2)} l S`
      );
    }
    if (format.showWatermark && (format.watermarkText || doc.publicationId)) {
      const wm = toPdfAscii(format.watermarkText || doc.publicationId || "ARCHIVED");
      extras.push(
        `BT /F2 22 Tf 0.90 0.92 0.95 rg ${(PAGE_W * 0.34).toFixed(2)} ${(PAGE_H * 0.48).toFixed(2)} Td (${escapePdfLiteral(wm)}) Tj ET`
      );
    }
    extras.push(
      `0.85 0.88 0.92 RG 0.5 w ${MARGIN_X} 42 m ${PAGE_W - MARGIN_X} 42 l S`,
      `BT /F3 8 Tf 0.45 0.50 0.58 rg ${MARGIN_X} 29 Td (${escapePdfLiteral(footerText)}) Tj ET`,
      `BT /F3 8 Tf 0.45 0.50 0.58 rg ${(PAGE_W - MARGIN_X - 58).toFixed(2)} 29 Td (Page ${idx + 1} / ${totalPages}) Tj ET`
    );
    return `${extras.slice(0, idx === 0 && format.headerStyle === "boxed-banner" ? 1 : 0).join("\n")}\n${stream}\n${extras.join("\n")}`;
  });

  // PDF objects:
  // 1 = Catalog, 2 = Pages, 3 = F1 Helvetica, 4 = F2 Helvetica-Bold, 5 = F3 Courier,
  // 6 = F4 Times-Roman, 7 = F5 Times-Bold, 8 = F6 Courier-Bold
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  let nextId = 9;
  const contentObjIds: number[] = [];

  for (let i = 0; i < stampedStreams.length; i += 1) {
    const contentId = nextId++;
    const pageId = nextId++;
    contentObjIds.push(contentId);
    pageObjNums.push(pageId);
  }

  objects[1] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNums.length} >>\nendobj\n`;
  objects[3] = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n";
  objects[4] = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n";
  objects[5] = "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n";
  objects[6] = "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>\nendobj\n";
  objects[7] = "7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>\nendobj\n";
  objects[8] = "8 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>\nendobj\n";

  const encoder = new TextEncoder();
  for (let i = 0; i < stampedStreams.length; i += 1) {
    const cId = contentObjIds[i];
    const pId = pageObjNums[i];
    const streamBody = stampedStreams[i];
    const streamBytes = encoder.encode(streamBody).byteLength;
    objects[cId] = `${cId} 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamBody}\nendstream\nendobj\n`;
    objects[pId] = `${pId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R /F5 7 0 R /F6 8 0 R >> >> /Contents ${cId} 0 R >>\nendobj\n`;
  }

  let pdfStr = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let id = 1; id < nextId; id += 1) {
    offsets[id] = encoder.encode(pdfStr).byteLength;
    pdfStr += objects[id];
  }

  const xrefStart = encoder.encode(pdfStr).byteLength;
  pdfStr += `xref\n0 ${nextId}\n0000000000 65535 f \n`;
  for (let id = 1; id < nextId; id += 1) {
    pdfStr += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdfStr += `trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return encoder.encode(pdfStr);
}

export function triggerPdfDownload(filename: string, bytes: Uint8Array): void {
  const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildArticlePdfInput(
  article: ArticleRecord,
  lang: Lang,
  siteName: string,
  abstractText?: string
): PdfDocumentInput {
  const content = loc(article.content, lang);
  const readMin = calculateReadingTimeMinutes(content);
  const author = article.author || "Abdo Kamel";
  const publicationId = resolveArticlePublicationId(article);
  return {
    kicker: `${siteName} | ${article.type}`,
    publicationId,
    title: loc(article.title, lang),
    subtitle: loc(article.subtitle, lang),
    metadataLine: `By ${author} ${article.authorHandle || ""} | ${publicationId} | Published ${article.publishedAt} | ${readMin} min read`,
    sections: [
      {
        title: loc(article.title, lang),
        publicationId,
        abstractText,
        markdownContent: content,
        tags: article.tags,
      },
    ],
    footerCredit: `${siteName} - Article PDF`,
  };
}

export function buildIssuePdfInput(
  issue: JournalIssueRecord,
  articles: ArticleRecord[],
  lang: Lang,
  siteName: string
): PdfDocumentInput {
  const issuePubId = resolveIssuePublicationId(issue);
  const sections: PdfArticleSection[] = articles.map((art) => {
    const content = loc(art.content, lang);
    const readMin = calculateReadingTimeMinutes(content);
    const artPubId = resolveArticlePublicationId(art);
    return {
      title: loc(art.title, lang),
      subtitle: loc(art.subtitle, lang),
      publicationId: artPubId,
      byline: `${art.author || "Abdo Kamel"} | ${artPubId} | ${art.publishedAt} | ${readMin} min read`,
      abstractText: art.abstract ? loc(art.abstract, lang) : undefined,
      markdownContent: content,
      tags: art.tags,
    };
  });

  return {
    kicker: `${siteName} | ${issue.issueNumber} | ${issue.cadence.toUpperCase()} ISSUE`,
    publicationId: issuePubId,
    title: loc(issue.title, lang),
    subtitle: loc(issue.subtitle, lang),
    metadataLine: `${issuePubId} | Period: ${issue.periodKey} | Published: ${issue.publishedAt} | Articles: ${articles.length}`,
    editorialNote: loc(issue.editorialNote, lang) || undefined,
    sections,
    footerCredit: `${siteName} - ${issue.issueNumber}`,
  };
}
