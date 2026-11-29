import React from "react";
import { AlertCircle, CheckCircle2, Terminal, X } from "lucide-react";
import type { Lang } from "../types/hub";
import type { CodeRunResult } from "../utils/codeRunner";
import { L } from "../utils/i18n";

export const CodeRunConsole: React.FC<{
  result: CodeRunResult | null;
  running: boolean;
  lang?: Lang;
  onClear: () => void;
}> = ({ result, running, lang = "en", onClear }) => {
  if (!running && !result) return null;

  return (
    <div
      data-testid="code-run-output"
      data-run-state={running ? "running" : result?.ok ? "ok" : "error"}
      dir="ltr"
      className="border-t border-slate-800 bg-slate-900/95 text-slate-100 text-xs font-mono print:hidden"
    >
      <div className="px-4 py-2 border-b border-slate-800/80 flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {running ? (
            <span className="text-blue-300 font-semibold">
              {L("Executing in isolated sandbox...", "جارٍ التنفيذ في بيئة معزولة...", lang)}
            </span>
          ) : result?.ok ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{L("Executed", "تم التنفيذ", lang)}</span>
              <span className="text-slate-400 font-normal tabular-nums">
                · {result.durationMs}ms
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{L("Execution Error", "خطأ أثناء التنفيذ", lang)}</span>
              {result && (
                <span className="text-slate-400 font-normal tabular-nums">
                  · {result.durationMs}ms
                </span>
              )}
            </span>
          )}
        </div>

        {!running && (
          <button
            type="button"
            onClick={onClear}
            data-testid="code-run-clear-btn"
            aria-label={L("Clear output", "مسح المخرجات", lang)}
            className="px-2 py-0.5 rounded border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>{L("Clear", "مسح", lang)}</span>
          </button>
        )}
      </div>

      {!running && result && (
        <div className="p-4 space-y-2.5 max-h-80 overflow-y-auto">
          {result.previewHtml && (
            <iframe
              title={L("Sandboxed code preview", "معاينة الكود المعزولة", lang)}
              sandbox={result.mode === "svg" ? "" : "allow-scripts"}
              srcDoc={result.previewHtml}
              className="w-full h-56 rounded-lg border border-slate-700 bg-white"
            />
          )}

          {result.logs.length > 0 && (
            <div className="space-y-1">
              {result.logs.map((entry, idx) => (
                <div
                  key={idx}
                  className={`whitespace-pre-wrap break-words leading-relaxed px-2 py-1 rounded ${
                    entry.level === "error"
                      ? "bg-red-500/10 text-red-300"
                      : entry.level === "warn"
                      ? "bg-amber-500/10 text-amber-300"
                      : entry.level === "info"
                      ? "text-sky-300"
                      : "text-slate-200"
                  }`}
                >
                  {entry.text}
                </div>
              ))}
            </div>
          )}

          {result.returnValue !== undefined && (
            <div className="pt-1 border-t border-slate-800/80 text-emerald-300 whitespace-pre-wrap break-words">
              <span className="text-slate-500 select-none me-2">&rarr;</span>
              {result.returnValue}
            </div>
          )}

          {result.error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-300 whitespace-pre-wrap break-words">
              {result.error}
            </div>
          )}

          {result.ok &&
            !result.previewHtml &&
            result.logs.length === 0 &&
            result.returnValue === undefined && (
              <div className="text-slate-400 italic">
                {L(
                  "Completed with no console output.",
                  "اكتمل التنفيذ بدون مخرجات نصية.",
                  lang
                )}
              </div>
            )}
        </div>
      )}
    </div>
  );
};
