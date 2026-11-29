import { normalizeCodeLanguage } from "./codeHighlight";

export type CodeRunnerMode = "js" | "ts" | "html" | "css" | "svg" | "json";

export interface CodeLogEntry {
  level: "log" | "info" | "warn" | "error";
  text: string;
}

export interface CodeRunResult {
  ok: boolean;
  mode: CodeRunnerMode;
  logs: CodeLogEntry[];
  returnValue?: string;
  previewHtml?: string;
  jsonSummary?: string;
  durationMs: number;
  timedOut?: boolean;
  error?: string;
}

export function getCodeRunnerMode(language?: string): CodeRunnerMode | null {
  const norm = normalizeCodeLanguage(language);
  const raw = (language || "").trim().toLowerCase();
  if (raw === "svg") return "svg";
  if (norm === "javascript") return "js";
  if (norm === "typescript") return "ts";
  if (norm === "html") return "html";
  if (norm === "css") return "css";
  if (norm === "json") return "json";
  return null;
}

export function isRunnableCodeLanguage(language?: string): boolean {
  return getCodeRunnerMode(language) !== null;
}

export function stripBasicTypeScriptTypes(source: string): string {
  // Remove top-level interface/type declarations and export keywords safely for browser sandbox runs
  let out = source
    .replace(/^\s*import\s+[\s\S]*?;?\s*$/gm, "")
    .replace(/^\s*export\s+(?:type|interface)\s+[A-Za-z0-9_$]+[\s\S]*?\}\s*$/gm, "")
    .replace(/^\s*(?:type|interface)\s+[A-Za-z0-9_$]+\s*(?:<[^>]*>)?\s*=\s*[^;]+;\s*$/gm, "")
    .replace(/^\s*(?:type|interface)\s+[A-Za-z0-9_$]+\s*(?:<[^>]*>)?\s*\{[\s\S]*?\}\s*$/gm, "")
    .replace(/\bexport\s+(?=const|let|var|async|function|class)/g, "")
    .replace(/\b(const|let|var)\s+([A-Za-z0-9_$]+)\s*:\s*[^=;\n]+(?==)/g, "$1 $2 ")
    .replace(/\)\s*:\s*[A-Za-z0-9_$<>\[\]|&\s{}.,'"?]+(?=\s*\{|\s*=>)/g, ")")
    .replace(/([A-Za-z0-9_$]+)\s*\??\s*:\s*(?:string|number|boolean|unknown|any|void|never|object|Record<[^>]+>|Array<[^>]+>|[A-Za-z0-9_$]+(?:\[\])?)(?=\s*[,)=])/g, "$1")
    .replace(/\s+as\s+(?:const|[A-Za-z0-9_$<>\[\]|&\s]+)/g, "");

  return out;
}

export function evaluateJsonSnippet(code: string): CodeRunResult {
  const started = performance.now();
  try {
    const parsed = JSON.parse(code);
    const pretty = JSON.stringify(parsed, null, 2);
    const summary = Array.isArray(parsed)
      ? `Valid JSON Array (${parsed.length} item${parsed.length === 1 ? "" : "s"})`
      : parsed !== null && typeof parsed === "object"
      ? `Valid JSON Object (${Object.keys(parsed as Record<string, unknown>).length} keys)`
      : `Valid JSON ${typeof parsed}`;
    return {
      ok: true,
      mode: "json",
      logs: [{ level: "info", text: summary }, { level: "log", text: pretty }],
      jsonSummary: summary,
      durationMs: Math.max(0.1, Number((performance.now() - started).toFixed(2))),
    };
  } catch (err) {
    return {
      ok: false,
      mode: "json",
      logs: [],
      error: err instanceof Error ? err.message : "Invalid JSON syntax",
      durationMs: Math.max(0.1, Number((performance.now() - started).toFixed(2))),
    };
  }
}

export function buildSandboxedPreviewDoc(code: string, mode: "html" | "css" | "svg"): string {
  if (mode === "css") {
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
<style>
  body { font-family: system-ui, sans-serif; padding: 16px; margin: 0; color: #0f172a; background: #ffffff; }
  .preview-card { padding: 14px; border: 1px solid #cbd5e1; border-radius: 10px; }
  ${code}
</style>
</head>
<body>
  <div class="preview-card card box container">
    <h3 class="title heading">CSS Preview</h3>
    <p class="text subtitle">Styled preview element rendered inside an isolated sandbox.</p>
    <button class="btn button" type="button">Sample Action</button>
  </div>
</body>
</html>`;
  }

  if (mode === "svg") {
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
<style>
  body { margin: 0; padding: 16px; display: flex; align-items: center; justify-content: center; min-height: 120px; background: #ffffff; }
  svg { max-width: 100%; max-height: 280px; }
</style>
</head>
<body>${code}</body>
</html>`;
  }

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:;" />
<style>body { font-family: system-ui, sans-serif; padding: 16px; margin: 0; color: #0f172a; background: #ffffff; }</style>
</head>
<body>${code}</body>
</html>`;
}

export function buildSandboxedJsRunnerDoc(jsCode: string, runId: string): string {
  const serializedCode = JSON.stringify(jsCode);
  const serializedRunId = JSON.stringify(runId);

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval';" />
</head>
<body>
<script>
(async function() {
  const runId = ${serializedRunId};
  const code = ${serializedCode};
  const logs = [];
  const formatVal = (v) => {
    if (typeof v === "string") return v;
    if (typeof v === "undefined") return "undefined";
    if (v === null) return "null";
    if (typeof v === "function") return "[Function " + (v.name || "anonymous") + "]";
    if (v instanceof Error) return v.name + ": " + v.message;
    try {
      return JSON.stringify(v, null, 2);
    } catch {
      return String(v);
    }
  };
  const pushLog = (level, args) => {
    logs.push({ level, text: Array.from(args).map(formatVal).join(" ") });
  };
  console.log = (...a) => pushLog("log", a);
  console.info = (...a) => pushLog("info", a);
  console.warn = (...a) => pushLog("warn", a);
  console.error = (...a) => pushLog("error", a);
  console.table = (...a) => pushLog("info", a);

  const started = performance.now();
  try {
    const AsyncFn = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFn(code);
    const result = await fn();
    const durationMs = Math.max(0.1, Number((performance.now() - started).toFixed(2)));
    window.parent.postMessage({
      type: "hub-code-run-result",
      runId,
      ok: true,
      logs,
      returnValue: result !== undefined ? formatVal(result) : undefined,
      durationMs,
    }, "*");
  } catch (err) {
    const durationMs = Math.max(0.1, Number((performance.now() - started).toFixed(2)));
    window.parent.postMessage({
      type: "hub-code-run-result",
      runId,
      ok: false,
      logs,
      error: err && err.message ? err.name + ": " + err.message : String(err),
      durationMs,
    }, "*");
  }
})();
</script>
</body>
</html>`;
}

export async function executeCodeSnippet(params: {
  code: string;
  language?: string;
  timeoutMs?: number;
}): Promise<CodeRunResult> {
  const mode = getCodeRunnerMode(params.language);
  if (!mode) {
    return {
      ok: false,
      mode: "js",
      logs: [],
      durationMs: 0,
      error: `In-browser execution is not available for "${params.language || "plaintext"}".`,
    };
  }

  if (mode === "json") {
    return evaluateJsonSnippet(params.code);
  }

  if (mode === "html" || mode === "css" || mode === "svg") {
    return {
      ok: true,
      mode,
      logs: [
        {
          level: "info",
          text:
            mode === "html"
              ? "Rendered HTML preview inside an isolated sandbox."
              : mode === "css"
              ? "Rendered CSS preview inside an isolated sandbox."
              : "Rendered SVG graphic inside an isolated sandbox.",
        },
      ],
      previewHtml: buildSandboxedPreviewDoc(params.code, mode),
      durationMs: 1.2,
    };
  }

  if (typeof document === "undefined" || typeof window === "undefined") {
    return {
      ok: false,
      mode,
      logs: [],
      durationMs: 0,
      error: "Sandboxed runner requires a browser environment.",
    };
  }

  const executableJs =
    mode === "ts" ? stripBasicTypeScriptTypes(params.code) : params.code;
  const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const timeoutMs = params.timeoutMs || 2500;
  const startedAt = performance.now();

  return new Promise<CodeRunResult>((resolve) => {
    const iframe = document.createElement("iframe");
    // Strictly omit allow-same-origin so executed code runs in an opaque origin with zero parent/storage access
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.display = "none";

    let settled = false;
    const cleanup = () => {
      window.removeEventListener("message", handleMessage);
      window.clearTimeout(timer);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (settled) return;
      if (event.source !== iframe.contentWindow) return;
      const payload = event.data as
        | {
            type?: string;
            runId?: string;
            ok?: boolean;
            logs?: CodeLogEntry[];
            returnValue?: string;
            error?: string;
            durationMs?: number;
          }
        | undefined;

      if (!payload || payload.type !== "hub-code-run-result" || payload.runId !== runId) {
        return;
      }

      settled = true;
      cleanup();
      resolve({
        ok: Boolean(payload.ok),
        mode,
        logs: Array.isArray(payload.logs) ? payload.logs : [],
        returnValue: payload.returnValue,
        error: payload.error,
        durationMs:
          typeof payload.durationMs === "number"
            ? payload.durationMs
            : Number((performance.now() - startedAt).toFixed(2)),
      });
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        mode,
        logs: [],
        timedOut: true,
        error: `Execution timed out after ${timeoutMs}ms (infinite loop protection).`,
        durationMs: timeoutMs,
      });
    }, timeoutMs);

    window.addEventListener("message", handleMessage);
    iframe.srcdoc = buildSandboxedJsRunnerDoc(executableJs, runId);
    document.body.appendChild(iframe);
  });
}
