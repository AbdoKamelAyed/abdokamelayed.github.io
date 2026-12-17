import React, { useMemo, useState } from "react";
import { Check, Copy, Play, WrapText } from "lucide-react";
import type { Lang } from "../types/hub";
import { tokenizeCode, type CodeTokenType } from "../utils/codeHighlight";
import {
  executeCodeSnippet,
  isRunnableCodeLanguage,
  type CodeRunResult,
} from "../utils/codeRunner";
import { L } from "../utils/i18n";
import { ActionButton } from "./ActionButton";
import { CodeRunConsole } from "./CodeRunConsole";

const TOKEN_CLASSES: Record<CodeTokenType, string> = {
  comment: "text-slate-400 italic",
  string: "text-emerald-300",
  keyword: "text-fuchsia-300 font-semibold",
  number: "text-amber-300",
  type: "text-sky-300",
  function: "text-blue-300",
  property: "text-cyan-300",
  operator: "text-slate-300",
  punctuation: "text-slate-400",
  plain: "text-slate-100",
};

export const HighlightedCodeLines: React.FC<{
  code: string;
  language?: string;
  wrapLines?: boolean;
  showLineNumbers?: boolean;
}> = ({ code, language, wrapLines = false, showLineNumbers = true }) => {
  const { lines } = useMemo(() => tokenizeCode(code, language), [code, language]);

  return (
    <div className="p-4 space-y-0.5 min-w-full font-mono text-xs sm:text-sm leading-relaxed">
      {lines.map((tokens, idx) => (
        <div
          key={idx}
          className={
            showLineNumbers
              ? "grid grid-cols-[2.5rem_1fr] gap-3"
              : "block"
          }
        >
          {showLineNumbers && (
            <span className="text-slate-500 select-none text-end tabular-nums">
              {idx + 1}
            </span>
          )}
          <span className={wrapLines ? "whitespace-pre-wrap break-all" : "whitespace-pre"}>
            {tokens.length === 0 ? (
              " "
            ) : (
              tokens.map((tok, tIdx) => (
                <span key={tIdx} className={TOKEN_CLASSES[tok.type]} data-token={tok.type}>
                  {tok.value}
                </span>
              ))
            )}
          </span>
        </div>
      ))}
    </div>
  );
};

export const HighlightedCodeBlock: React.FC<{
  code: string;
  language?: string;
  lang?: Lang;
}> = ({ code, language, lang = "en" }) => {
  const [copied, setCopied] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<CodeRunResult | null>(null);
  const { normalizedLanguage } = useMemo(
    () => tokenizeCode(code, language),
    [code, language]
  );

  const canRun = isRunnableCodeLanguage(normalizedLanguage);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const [res] = await Promise.all([
        executeCodeSnippet({ code, language: normalizedLanguage }),
        new Promise((r) => window.setTimeout(r, 220)),
      ]);
      setRunResult(res);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div
      data-testid="highlighted-code-block"
      data-code-lang={normalizedLanguage}
      dir="ltr"
      className="my-5 rounded-[var(--hub-card-radius)] border border-[#2C2C2A] bg-[#141413] text-[#F2EFE9] overflow-hidden"
    >
      <div className="px-4 py-2 bg-[#1A1A19] border-b border-[#2C2C2A] flex items-center justify-between gap-3 text-xs print:hidden">
        <span className="font-mono text-[#A1A5A1] lowercase tracking-wide">{normalizedLanguage}</span>
        <div className="flex items-center gap-1.5">
          {canRun && (
            <ActionButton
              type="button"
              data-testid="code-run-btn"
              variant="terminal-primary"
              size="xs"
              loading={running}
              loadingText={L("Running...", "جارٍ التشغيل...", lang)}
              icon={<Play className="w-3 h-3 fill-current" />}
              onClick={handleRun}
            >
              {L("Run", "تشغيل", lang)}
            </ActionButton>
          )}
          <ActionButton
            type="button"
            variant="terminal"
            size="xs"
            onClick={() => setWrapLines((prev) => !prev)}
            aria-pressed={wrapLines}
            icon={<WrapText className="w-3.5 h-3.5" />}
          >
            {L("Wrap", "التفاف", lang)}
          </ActionButton>
          <ActionButton
            type="button"
            variant="terminal"
            size="xs"
            onClick={handleCopy}
            icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {copied ? L("Copied", "تم النسخ", lang) : L("Copy", "نسخ", lang)}
          </ActionButton>
        </div>
      </div>

      <div className="overflow-x-auto">
        <HighlightedCodeLines
          code={code}
          language={normalizedLanguage}
          wrapLines={wrapLines}
          showLineNumbers
        />
      </div>

      <CodeRunConsole
        result={runResult}
        running={running}
        lang={lang}
        onClear={() => setRunResult(null)}
      />
    </div>
  );
};

