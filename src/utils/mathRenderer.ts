import katex from "katex";

export interface LatexRenderResult {
  html: string;
  ok: boolean;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderLatexToHtml(tex: string, displayMode: boolean): LatexRenderResult {
  const cleaned = tex.trim();
  if (!cleaned) {
    return { html: "", ok: true };
  }
  try {
    const html = katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "htmlAndMathml",
    });
    const hasErrorNode = html.includes("katex-error") || html.includes("#cc0000");
    return { html, ok: !hasErrorNode };
  } catch {
    return {
      html: `<code class="font-mono text-xs">${escapeHtml(cleaned)}</code>`,
      ok: false,
    };
  }
}
