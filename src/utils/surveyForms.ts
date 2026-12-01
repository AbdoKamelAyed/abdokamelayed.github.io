import type { Lang, LocalizedText } from "../types/hub";
import { loc } from "./i18n";

export type SurveyFieldType =
  | "text"
  | "textarea"
  | "email"
  | "number"
  | "phone"
  | "radio"
  | "checkbox"
  | "select"
  | "rating"
  | "scale"
  | "date"
  | "boolean";

export interface SurveyFormField {
  id: string;
  type: SurveyFieldType;
  label: LocalizedText;
  placeholder?: string;
  description?: LocalizedText;
  required?: boolean;
  options?: string[]; // for radio, checkbox, select
  min?: number; // for rating (e.g. 1-5) or scale (e.g. 1-10) or number
  max?: number;
}

export interface SurveyFormRecord {
  id: string; // Unique id e.g. "1234"
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  fields: SurveyFormField[];
  submitButtonText?: LocalizedText;
  successMessage?: LocalizedText;
  status: "active" | "closed" | "draft";
  collectAnonymous?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SurveySubmissionRecord {
  id: string;
  formId: string;
  answers: Record<string, string | number | boolean | string[]>;
  submittedAt: string;
}

const STORAGE_FORMS_KEY = "abdo_hub_survey_forms_v1";
const STORAGE_SUBMISSIONS_KEY = "abdo_hub_survey_submissions_v1";

const memoryStore = new Map<string, string>();

function safeGetItem(key: string): string | null {
  try {
    if (typeof localStorage !== "undefined") {
      const val = localStorage.getItem(key);
      if (val !== null) return val;
    }
  } catch {
    // Ignore restricted storage
  }
  return memoryStore.get(key) || null;
}

function safeSetItem(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore restricted storage
  }
}

export const DEFAULT_SEED_SURVEY_FORMS: SurveyFormRecord[] = [
  {
    id: "1234",
    slug: "community-feedback",
    title: {
      en: "Digital Hub Feedback & Project Inquiry",
      ar: "استبيان آراء الزوار واستفسارات المشاريع",
    },
    description: {
      en: "We would love to hear your feedback on the hub architecture, technical notes, or discuss potential engineering collaborations.",
      ar: "يسعدنا معرفة رأيك في معمارية المنصة والملاحظات التقنية أو بحث سبل التعاون الهندسي المشترك.",
    },
    submitButtonText: {
      en: "Submit Response",
      ar: "إرسال الاستجابة",
    },
    successMessage: {
      en: "Thank you! Your feedback has been recorded successfully.",
      ar: "شكراً لك! تم استلام وتسجيل استجابتك بنجاح.",
    },
    status: "active",
    collectAnonymous: true,
    createdAt: "2026-11-28T12:00:00Z",
    updatedAt: "2026-11-29T10:00:00Z",
    fields: [
      {
        id: "f_name",
        type: "text",
        label: { en: "Your Full Name or Handle", ar: "اسمك الكامل أو المعرف" },
        placeholder: "Abdo Kamel / @handle",
        required: false,
      },
      {
        id: "f_email",
        type: "email",
        label: { en: "Email Address", ar: "البريد الإلكتروني" },
        placeholder: "name@example.com",
        required: true,
      },
      {
        id: "f_role",
        type: "select",
        label: { en: "Your Primary Role", ar: "دورك المهني الأساسي" },
        options: ["Software Engineer", "Systems Architect", "Designer / UI Engineer", "Founder / Tech Lead", "Student / Researcher", "Other"],
        required: true,
      },
      {
        id: "f_interest",
        type: "checkbox",
        label: { en: "Topics you are most interested in", ar: "الموضوعات الأكثر اهتماماً بها" },
        options: ["Zero-Backend Systems", "GitHub API & CI/CD", "TypeScript & React", "Media Storage & Sync", "Performance & SEO"],
        required: false,
      },
      {
        id: "f_rating",
        type: "rating",
        label: { en: "How would you rate your experience with this Hub?", ar: "كيف تقيّم تجربتك مع هذه المنصة؟" },
        min: 1,
        max: 5,
        required: true,
      },
      {
        id: "f_recommend",
        type: "scale",
        label: { en: "Likelihood to recommend to other engineers (1 = Unlikely, 10 = Highly likely)", ar: "مدى ترشيحك للمنصة لمهندسين آخرين (1 = غير مرجح، 10 = مرجح جداً)" },
        min: 1,
        max: 10,
        required: false,
      },
      {
        id: "f_feedback",
        type: "textarea",
        label: { en: "Suggestions, Comments, or Collaboration Proposal", ar: "ملاحظاتك، مقترحاتك، أو طلب تعاون" },
        placeholder: "Write your thoughts or specific project inquiry here...",
        required: true,
      },
      {
        id: "f_followup",
        type: "boolean",
        label: { en: "May we follow up with you regarding your message?", ar: "هل توافق على التواصل معك بخصوص رسالتك؟" },
        required: false,
      },
    ],
  },
];

export function listSurveyForms(): SurveyFormRecord[] {
  try {
    const raw = safeGetItem(STORAGE_FORMS_KEY);
    if (!raw) {
      safeSetItem(STORAGE_FORMS_KEY, JSON.stringify(DEFAULT_SEED_SURVEY_FORMS));
      return DEFAULT_SEED_SURVEY_FORMS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SEED_SURVEY_FORMS;
  } catch {
    return DEFAULT_SEED_SURVEY_FORMS;
  }
}

import { saveDatasetToFirestore } from "../services/hubSyncService";

export function saveSurveyForm(form: SurveyFormRecord): SurveyFormRecord[] {
  const current = listSurveyForms();
  const cleanId = (form.id || "").trim();
  const idx = current.findIndex((f) => f.id === cleanId || (form.slug && f.slug === form.slug));
  const updated = {
    ...form,
    id: cleanId || String(Date.now()).slice(-4),
    updatedAt: new Date().toISOString(),
  };

  let next: SurveyFormRecord[];
  if (idx >= 0) {
    next = [...current];
    next[idx] = updated;
  } else {
    next = [updated, ...current];
  }

  safeSetItem(STORAGE_FORMS_KEY, JSON.stringify(next));
  void saveDatasetToFirestore(STORAGE_FORMS_KEY, next);
  return next;
}

export function deleteSurveyForm(formId: string): SurveyFormRecord[] {
  const current = listSurveyForms();
  const next = current.filter((f) => f.id !== formId && f.slug !== formId);
  safeSetItem(STORAGE_FORMS_KEY, JSON.stringify(next));
  void saveDatasetToFirestore(STORAGE_FORMS_KEY, next);
  return next;
}

export function getSurveyFormByIdOrSlug(idOrSlug: string): SurveyFormRecord | null {
  const clean = (idOrSlug || "").trim().toLowerCase();
  if (!clean) return null;
  const forms = listSurveyForms();
  return (
    forms.find(
      (f) =>
        f.id.toLowerCase() === clean ||
        f.slug.toLowerCase() === clean ||
        `id?${f.id.toLowerCase()}` === clean ||
        `(id?${f.id.toLowerCase()})` === clean
    ) || null
  );
}

export function listSurveySubmissions(formId?: string): SurveySubmissionRecord[] {
  try {
    const raw = safeGetItem(STORAGE_SUBMISSIONS_KEY);
    if (!raw) return [];
    const all: SurveySubmissionRecord[] = JSON.parse(raw);
    if (!Array.isArray(all)) return [];
    if (formId) {
      return all.filter((s) => s.formId === formId);
    }
    return all;
  } catch {
    return [];
  }
}

export function submitSurveyResponse(params: {
  formId: string;
  answers: Record<string, string | number | boolean | string[]>;
}): { ok: boolean; submission?: SurveySubmissionRecord; error?: string } {
  try {
    const form = getSurveyFormByIdOrSlug(params.formId);
    if (!form) {
      return { ok: false, error: "Survey form not found" };
    }
    if (form.status === "closed") {
      return { ok: false, error: "This survey is currently closed to new responses." };
    }

    const submission: SurveySubmissionRecord = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      formId: form.id,
      answers: params.answers,
      submittedAt: new Date().toISOString(),
    };

    const current = listSurveySubmissions();
    const next = [submission, ...current];
    safeSetItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(next));
    return { ok: true, submission };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to record submission" };
  }
}

export function deleteSurveySubmission(submissionId: string): void {
  const current = listSurveySubmissions();
  const next = current.filter((s) => s.id !== submissionId);
  safeSetItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(next));
}

export function exportSurveySubmissionsCsv(form: SurveyFormRecord, submissions: SurveySubmissionRecord[]): string {
  const escapeCsvCell = (raw: string): string => `"${raw.replace(/"/g, '""')}"`;
  const headers = ["Submission ID", "Submitted At", ...form.fields.map((f) => escapeCsvCell(loc(f.label, "en")))];
  const rows = submissions.map((sub) => {
    const values = [
      escapeCsvCell(sub.id),
      escapeCsvCell(sub.submittedAt),
      ...form.fields.map((f) => {
        const ans = sub.answers[f.id];
        if (ans === undefined || ans === null) return "";
        if (Array.isArray(ans)) return escapeCsvCell(ans.join(", "));
        if (typeof ans === "string") return escapeCsvCell(ans);
        return String(ans);
      }),
    ];
    return values.join(",");
  });

  return `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
}

export interface SurveyTimelinePoint {
  date: string; // YYYY-MM-DD
  label: string;
  count: number;
}

export interface SurveyOptionBreakdownItem {
  value: string;
  count: number;
  percentage: number;
}

export interface SurveyNumericSummary {
  avg: number;
  min: number;
  max: number;
  distribution: { bucket: string; count: number; percentage: number }[];
}

export interface SurveyQuestionAnalytics {
  fieldId: string;
  fieldType: SurveyFieldType;
  label: LocalizedText;
  answeredCount: number;
  responseRate: number;
  kind: "choice" | "numeric" | "text";
  options?: SurveyOptionBreakdownItem[];
  numericStats?: SurveyNumericSummary;
  sampleAnswers?: string[];
}

export interface SurveyAnalyticsSummary {
  formId: string;
  totalResponses: number;
  avgCompletionRate: number;
  latestSubmittedAt: string | null;
  timeline: SurveyTimelinePoint[];
  questionBreakdowns: SurveyQuestionAnalytics[];
}

function isAnswerPresent(val: unknown): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

export function buildSurveyAnalyticsSummary(
  form: SurveyFormRecord,
  submissions: SurveySubmissionRecord[]
): SurveyAnalyticsSummary {
  const totalResponses = submissions.length;
  const fieldCount = Math.max(1, form.fields.length);

  let completionSum = 0;
  let latestSubmittedAt: string | null = null;
  const dayCounts = new Map<string, number>();

  for (const sub of submissions) {
    const answeredInSub = form.fields.filter((f) => isAnswerPresent(sub.answers[f.id])).length;
    completionSum += (answeredInSub / fieldCount) * 100;

    if (!latestSubmittedAt || sub.submittedAt > latestSubmittedAt) {
      latestSubmittedAt = sub.submittedAt;
    }

    const dayKey = (sub.submittedAt || "").slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
      dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1);
    }
  }

  const timeline: SurveyTimelinePoint[] = Array.from(dayCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date,
      label: date.slice(5), // MM-DD
      count,
    }));

  const questionBreakdowns: SurveyQuestionAnalytics[] = form.fields.map((field) => {
    const values = submissions
      .map((s) => s.answers[field.id])
      .filter((v) => isAnswerPresent(v));
    const answeredCount = values.length;
    const responseRate = totalResponses > 0 ? Math.round((answeredCount / totalResponses) * 100) : 0;

    if (field.type === "select" || field.type === "radio" || field.type === "checkbox" || field.type === "boolean") {
      const counts = new Map<string, number>();
      if (field.type === "boolean") {
        counts.set("Yes", 0);
        counts.set("No", 0);
      } else {
        for (const opt of field.options || []) {
          counts.set(opt, 0);
        }
      }

      for (const v of values) {
        if (field.type === "boolean") {
          const key = v === true || String(v).toLowerCase() === "true" || String(v).toLowerCase() === "yes" ? "Yes" : "No";
          counts.set(key, (counts.get(key) || 0) + 1);
        } else if (Array.isArray(v)) {
          for (const item of v) {
            const k = String(item);
            counts.set(k, (counts.get(k) || 0) + 1);
          }
        } else {
          const k = String(v);
          counts.set(k, (counts.get(k) || 0) + 1);
        }
      }

      const denom = field.type === "checkbox" ? Math.max(1, answeredCount) : Math.max(1, answeredCount);
      const options: SurveyOptionBreakdownItem[] = Array.from(counts.entries()).map(([value, count]) => ({
        value,
        count,
        percentage: answeredCount > 0 ? Math.round((count / denom) * 100) : 0,
      }));

      return {
        fieldId: field.id,
        fieldType: field.type,
        label: field.label,
        answeredCount,
        responseRate,
        kind: "choice",
        options,
      };
    }

    if (field.type === "rating" || field.type === "scale" || field.type === "number") {
      const nums = values.map((v) => Number(v)).filter((n) => Number.isFinite(n));
      const minBound = field.type === "rating" ? 1 : field.type === "scale" ? (field.min || 1) : Math.min(...(nums.length ? nums : [0]));
      const maxBound = field.type === "rating" ? 5 : field.type === "scale" ? (field.max || 10) : Math.max(...(nums.length ? nums : [0]));
      const avg = nums.length > 0 ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : 0;

      const distribution: { bucket: string; count: number; percentage: number }[] = [];
      if (field.type === "rating" || field.type === "scale") {
        for (let b = minBound; b <= maxBound; b += 1) {
          const c = nums.filter((n) => n === b).length;
          distribution.push({
            bucket: String(b),
            count: c,
            percentage: nums.length > 0 ? Math.round((c / nums.length) * 100) : 0,
          });
        }
      } else {
        const freq = new Map<string, number>();
        for (const n of nums) {
          const k = String(n);
          freq.set(k, (freq.get(k) || 0) + 1);
        }
        for (const [bucket, count] of freq.entries()) {
          distribution.push({
            bucket,
            count,
            percentage: nums.length > 0 ? Math.round((count / nums.length) * 100) : 0,
          });
        }
      }

      return {
        fieldId: field.id,
        fieldType: field.type,
        label: field.label,
        answeredCount,
        responseRate,
        kind: "numeric",
        numericStats: {
          avg,
          min: nums.length ? Math.min(...nums) : 0,
          max: nums.length ? Math.max(...nums) : 0,
          distribution,
        },
      };
    }

    const sampleAnswers = values.slice(0, 5).map((v) => String(v));
    return {
      fieldId: field.id,
      fieldType: field.type,
      label: field.label,
      answeredCount,
      responseRate,
      kind: "text",
      sampleAnswers,
    };
  });

  return {
    formId: form.id,
    totalResponses,
    avgCompletionRate: totalResponses > 0 ? Math.round(completionSum / totalResponses) : 0,
    latestSubmittedAt,
    timeline,
    questionBreakdowns,
  };
}

export function generateSampleSurveySubmissions(form: SurveyFormRecord): SurveySubmissionRecord[] {
  const now = Date.now();
  const dayMs = 86_400_000;
  const sampleDates = [
    new Date(now - 5 * dayMs).toISOString(),
    new Date(now - 4 * dayMs).toISOString(),
    new Date(now - 2 * dayMs).toISOString(),
    new Date(now - 2 * dayMs + 3600_000).toISOString(),
    new Date(now - 1 * dayMs).toISOString(),
    new Date(now - 1800_000).toISOString(),
  ];

  const created: SurveySubmissionRecord[] = sampleDates.map((iso, idx) => {
    const answers: Record<string, string | number | boolean | string[]> = {};
    for (const f of form.fields) {
      if (f.type === "text") answers[f.id] = ["Omar Hassan", "Sara Ali", "Karim Nabil", "Lina Tariq", "Youssef Adel", "Nour Mansour"][idx % 6];
      else if (f.type === "email") answers[f.id] = `engineer${idx + 1}@example.com`;
      else if (f.type === "phone") answers[f.id] = `+20 100 000 00${idx + 10}`;
      else if (f.type === "date") answers[f.id] = iso.slice(0, 10);
      else if (f.type === "number") answers[f.id] = (idx + 1) * 2;
      else if (f.type === "rating") answers[f.id] = [5, 4, 5, 5, 3, 4][idx % 6];
      else if (f.type === "scale") answers[f.id] = [9, 8, 10, 9, 7, 10][idx % 6];
      else if (f.type === "boolean") answers[f.id] = idx % 4 !== 3;
      else if (f.type === "select" || f.type === "radio") {
        const opts = f.options && f.options.length > 0 ? f.options : ["Option A", "Option B"];
        answers[f.id] = opts[(idx === 0 || idx === 2 || idx === 5 ? 0 : idx) % opts.length];
      } else if (f.type === "checkbox") {
        const opts = f.options && f.options.length > 0 ? f.options : ["Option 1", "Option 2"];
        answers[f.id] = opts.filter((_, oIdx) => (idx + oIdx) % 2 === 0).slice(0, 3);
      } else if (f.type === "textarea") {
        answers[f.id] = [
          "Very clean zero-backend architecture and fast load times.",
          "Love the bilingual layout and modular page builder.",
          "Great GitHub analytics visualizations!",
          "Direct survey URLs with id?1234 are super easy to share.",
          "Helpful technical articles and clean typography.",
          "Smooth experience on both desktop and mobile.",
        ][idx % 6];
      }
    }
    return {
      id: `sub_demo_${Date.now()}_${idx}`,
      formId: form.id,
      answers,
      submittedAt: iso,
    };
  });

  const current = listSurveySubmissions();
  const next = [...created.reverse(), ...current];
  safeSetItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(next));
  return next.filter((s) => s.formId === form.id);
}
