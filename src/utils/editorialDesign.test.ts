import test from "node:test";
import assert from "node:assert/strict";
import { renderLatexToHtml } from "./mathRenderer";
import { parseMarkdownBlocks, tokenizeInlineMarkdown } from "./markdown";
import { DEFAULT_DESIGN_THEME_ID, DESIGN_THEMES, getDesignThemeById } from "./designThemes";
import { extractArticleSummary } from "./analytics";

test("renderLatexToHtml renders valid inline and display math to KaTeX HTML", () => {
  const inlineRes = renderLatexToHtml("E = mc^2", false);
  assert.equal(inlineRes.ok, true);
  assert.match(inlineRes.html, /class="katex"/);
  assert.doesNotMatch(inlineRes.html, /katex-display/);

  const blockRes = renderLatexToHtml("\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}", true);
  assert.equal(blockRes.ok, true);
  assert.match(blockRes.html, /katex-display/);
});

test("renderLatexToHtml handles empty and invalid TeX safely without throwing", () => {
  const emptyRes = renderLatexToHtml("   ", false);
  assert.equal(emptyRes.ok, true);
  assert.equal(emptyRes.html, "");

  const badRes = renderLatexToHtml("\\unknowncommand{1}", true);
  assert.equal(badRes.ok, false);
  assert.ok(badRes.html.length > 0);
});

test("parseMarkdownBlocks extracts $$ math blocks and ```poetry stanzas", () => {
  const sample = [
    "## Theorem",
    "",
    "$$",
    "a^2 + b^2 = c^2",
    "$$",
    "",
    "```poetry",
    "أَلا يا ضَوءُ فِي الصَّمتِ المُقِيمِ",
    "تَرَتَّلْ فَوْقَ أَوْراقِ الحَكِيمِ",
    "```",
    "",
    "Inline $x_i \\in \\mathbb{R}$ here.",
  ].join("\n");

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0]?.type, "h2");
  assert.equal(blocks[1]?.type, "math");
  if (blocks[1]?.type === "math") {
    assert.equal(blocks[1].tex, "a^2 + b^2 = c^2");
  }
  assert.equal(blocks[2]?.type, "poetry");
  if (blocks[2]?.type === "poetry") {
    assert.match(blocks[2].text, /أَلا يا ضَوءُ/);
  }
  assert.equal(blocks[3]?.type, "p");
  if (blocks[3]?.type === "p") {
    const tokens = tokenizeInlineMarkdown(blocks[3].text);
    const mathTok = tokens.find((t) => t.type === "math");
    assert.ok(mathTok);
    assert.equal(mathTok.text, "x_i \\in \\mathbb{R}");
  }
});

test("Abdo Editorial default light and dark themes expose required palette tokens", () => {
  assert.equal(DEFAULT_DESIGN_THEME_ID, "abdo-editorial");
  const light = getDesignThemeById("abdo-editorial");
  const dark = DESIGN_THEMES.find((t) => t.id === "abdo-editorial-dark");

  assert.equal(light.tokens.bg, "#F5F3EE");
  assert.equal(light.tokens.primary, "#171717");
  assert.equal(light.tokens.secondary, "#A64B38");
  assert.equal(light.geometry.cardRadius, "2px");

  assert.ok(dark);
  assert.equal(dark.polarity, "dark");
  assert.equal(dark.tokens.bg, "#111111");
  assert.equal(dark.geometry.cardRadius, "2px");
});

test("extractArticleSummary converts inline LaTeX commands into readable Unicode symbols", () => {
  const summary = extractArticleSummary(
    {
      content: {
        en: "When a linear operator $A$ acts on $\\mathbf{v}$, it scales by $\\lambda$: $A\\mathbf{v} = \\lambda\\mathbf{v}$.",
        ar: "عندما يؤثر المؤثر $A$ على $\\mathbf{v}$ بقيمة $\\lambda$.",
      },
    },
    "en"
  );
  assert.ok(summary);
  assert.equal(summary.text, "When a linear operator A acts on v, it scales by λ: Av = λv.");
  assert.doesNotMatch(summary.text, /\\mathbf|\\lambda/);
});
