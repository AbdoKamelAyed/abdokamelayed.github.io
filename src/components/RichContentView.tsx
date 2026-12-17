import React from "react";
import type { Lang, MediaAssetRecord } from "../types/hub";
import { safeUrl } from "../utils/analytics";
import { L } from "../utils/i18n";
import { parseMarkdownBlocks, tokenizeInlineMarkdown } from "../utils/markdown";
import { renderLatexToHtml } from "../utils/mathRenderer";
import { HighlightedCodeBlock } from "./HighlightedCodeBlock";
import { CustomMediaViewer } from "./media/CustomMediaViewer";

const InlineRuns: React.FC<{ text: string }> = ({ text }) => {
  const tokens = tokenizeInlineMarkdown(text);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.type === "bold") return <strong key={i} className="font-semibold text-[var(--hub-text)]">{tok.text}</strong>;
        if (tok.type === "italic") return <em key={i} className="italic">{tok.text}</em>;
        if (tok.type === "math") {
          const { html } = renderLatexToHtml(tok.text, false);
          return (
            <span
              key={i}
              dir="ltr"
              className="editorial-katex-inline px-0.5 text-[var(--hub-text)]"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        if (tok.type === "code") {
          return (
            <code
              key={i}
              className="px-1.5 py-0.5 rounded-[var(--hub-card-radius)] bg-[var(--hub-surface)] border border-[var(--hub-border)] text-[var(--hub-text)] font-mono text-[0.86em]"
            >
              {tok.text}
            </code>
          );
        }
        if (tok.type === "link") {
          const clean = safeUrl(tok.href);
          if (!clean) return <span key={i}>{tok.text}</span>;
          return (
            <a
              key={i}
              href={clean}
              target={clean.startsWith("http") ? "_blank" : undefined}
              rel={clean.startsWith("http") ? "noopener noreferrer" : undefined}
              className="text-[var(--hub-secondary)] underline decoration-[var(--hub-secondary)]/50 underline-offset-4 hover:decoration-[var(--hub-secondary)] transition-colors"
            >
              {tok.text}
            </a>
          );
        }
        return <React.Fragment key={i}>{tok.text}</React.Fragment>;
      })}
    </>
  );
};

export const RichContentView: React.FC<{
  content: string;
  mediaAssets?: MediaAssetRecord[];
  lang?: Lang;
  literary?: boolean;
  onImageClick?: (src: string, alt: string) => void;
}> = ({ content, mediaAssets = [], lang = "en", literary = false, onImageClick }) => {
  const blocks = parseMarkdownBlocks(content);
  const assetMap = new Map(mediaAssets.map((a) => [a.id, a]));

  return (
    <div
      data-testid="article-rich-content"
      data-literary={literary ? "true" : undefined}
      style={{
        fontSize: "var(--hub-article-font-size, 16px)",
        lineHeight: lang === "ar" ? 1.9 : 1.78,
      }}
      className={`space-y-6 text-[var(--hub-text)] ${literary ? "font-literary" : ""}`}
    >
      {blocks.map((block, idx) => {
        if (block.type === "h2") {
          return (
            <h2
              key={idx}
              id={block.id}
              className="scroll-mt-24 font-display text-[1.48em] font-bold tracking-tight pt-4 pb-1 border-b border-[var(--hub-border)] leading-snug text-[var(--hub-text)]"
            >
              <InlineRuns text={block.text} />
            </h2>
          );
        }
        if (block.type === "h3") {
          return (
            <h3
              key={idx}
              id={block.id}
              className="scroll-mt-24 font-display text-[1.22em] font-semibold tracking-tight pt-2 leading-snug text-[var(--hub-text)]"
            >
              <InlineRuns text={block.text} />
            </h3>
          );
        }
        if (block.type === "blockquote") {
          return (
            <blockquote
              key={idx}
              className="ps-5 py-1 border-s-2 border-[var(--hub-secondary)] italic font-literary text-[1.03em] text-[var(--hub-text-muted)]"
            >
              <InlineRuns text={block.text} />
            </blockquote>
          );
        }
        if (block.type === "math") {
          const { html } = renderLatexToHtml(block.tex, true);
          return (
            <div
              key={idx}
              data-testid="editorial-math-block"
              dir="ltr"
              className="editorial-katex-block my-5 py-3 px-4 rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)] text-[var(--hub-text)]"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        if (block.type === "poetry") {
          const stanzas = block.text.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
          return (
            <div
              key={idx}
              data-testid="editorial-poetry-stanza"
              dir="auto"
              className="editorial-poetry-stanza my-6 ps-5 sm:ps-7 py-2 border-s-2 border-[var(--hub-secondary)] space-y-4 text-[var(--hub-text)]"
            >
              {stanzas.map((stanza, sIdx) => (
                <p key={sIdx} className="whitespace-pre-line font-literary text-[1.08em] leading-[2.05]">
                  {stanza}
                </p>
              ))}
            </div>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={idx} className="list-disc ps-6 space-y-2">
              {block.items.map((item, j) => (
                <li key={j}>
                  <InlineRuns text={item} />
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "code") {
          return (
            <HighlightedCodeBlock
              key={idx}
              code={block.code}
              language={block.lang}
              lang={lang}
            />
          );
        }
        if (block.type === "embed") {
          const asset = assetMap.get(block.assetId);
          if (!asset) {
            return (
              <div
                key={idx}
                className="rounded-[var(--hub-card-radius)] border border-dashed border-[var(--hub-border)] p-4 text-xs font-mono text-[var(--hub-text-muted)]"
              >
                {L("Embedded media asset not found:", "لم يتم العثور على العنصر المضمن:", lang)} {block.assetId}
              </div>
            );
          }
          return (
            <CustomMediaViewer
              key={`${asset.id}-${idx}`}
              asset={asset}
              lang={lang}
              captionOverride={block.caption}
              onImageExpand={onImageClick}
            />
          );
        }
        if (block.type === "img") {
          const cleanSrc = safeUrl(block.src);
          if (!cleanSrc) return null;
          const imgEl = (
            <img
              src={cleanSrc}
              alt={block.alt || "Article illustration"}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full max-h-[560px] object-contain bg-[var(--hub-surface)]"
            />
          );
          return (
            <figure key={idx} className="space-y-2 my-6">
              <div className="overflow-hidden rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] bg-[var(--hub-surface)]">
                {onImageClick ? (
                  <button
                    type="button"
                    onClick={() => onImageClick(cleanSrc, block.alt)}
                    aria-label={`View ${block.alt || "article image"} full screen`}
                    className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[var(--hub-secondary)]"
                  >
                    {imgEl}
                  </button>
                ) : (
                  imgEl
                )}
              </div>
              {block.alt && (
                <figcaption className="text-xs font-mono tracking-wide text-[var(--hub-text-muted)] text-center">
                  {block.alt}
                </figcaption>
              )}
            </figure>
          );
        }
        return (
          <p key={idx} className={literary ? "text-[1.06em]" : undefined}>
            <InlineRuns text={block.text} />
          </p>
        );
      })}
    </div>
  );
};
