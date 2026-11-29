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
  return next;
}

export function deleteSurveyForm(formId: string): SurveyFormRecord[] {
  const current = listSurveyForms();
  const next = current.filter((f) => f.id !== formId && f.slug !== formId);
  safeSetItem(STORAGE_FORMS_KEY, JSON.stringify(next));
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
  const headers = ["Submission ID", "Submitted At", ...form.fields.map((f) => loc(f.label, "en"))];
  const rows = submissions.map((sub) => {
    const values = [
      sub.id,
      sub.submittedAt,
      ...form.fields.map((f) => {
        const ans = sub.answers[f.id];
        if (ans === undefined || ans === null) return "";
        if (Array.isArray(ans)) return `"${ans.join(", ").replace(/"/g, '""')}"`;
        if (typeof ans === "string") return `"${ans.replace(/"/g, '""')}"`;
        return String(ans);
      }),
    ];
    return values.join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}
