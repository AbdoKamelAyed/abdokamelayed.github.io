import React, { useState, useMemo } from "react";
import type { Lang } from "../types/hub";
import { loc, L } from "../utils/i18n";
import {
  getSurveyFormByIdOrSlug,
  submitSurveyResponse,
  type SurveyFormField,
} from "../utils/surveyForms";
import { buildSectionRouteHref } from "../utils/shortUrlEngine";
import { ActionButton } from "../components/ActionButton";
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Star,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Share2,
} from "lucide-react";

interface PublicSurveyPageProps {
  formId: string;
  lang: Lang;
}

export const PublicSurveyPage: React.FC<PublicSurveyPageProps> = ({ formId, lang }) => {
  const form = useMemo(() => getSurveyFormByIdOrSlug(formId), [formId]);

  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const directUrl = useMemo(() => {
    if (typeof window === "undefined") return `#(id?${formId})`;
    return `${window.location.origin}${window.location.pathname}#(id?${formId})`;
  }, [formId]);

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(directUrl).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      });
    }
  };

  const handleValueChange = (fieldId: string, val: any) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: val }));
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const handleToggleCheckbox = (fieldId: string, option: string) => {
    const current: string[] = Array.isArray(answers[fieldId]) ? answers[fieldId] : [];
    const next = current.includes(option)
      ? current.filter((x) => x !== option)
      : [...current, option];
    handleValueChange(fieldId, next);
  };

  const completedCount = useMemo(() => {
    if (!form) return 0;
    return form.fields.filter((f) => {
      const val = answers[f.id];
      if (val === undefined || val === null || val === "") return false;
      if (Array.isArray(val) && val.length === 0) return false;
      return true;
    }).length;
  }, [form, answers]);

  const progressPercent = form && form.fields.length > 0
    ? Math.round((completedCount / form.fields.length) * 100)
    : 0;

  const handleSubmit = async () => {
    if (!form) return;
    setSubmitError(null);

    // Validate required fields
    const newErrors: Record<string, string> = {};
    form.fields.forEach((f) => {
      if (f.required) {
        const val = answers[f.id];
        if (val === undefined || val === null || val === "") {
          newErrors[f.id] = L("This field is required", "هذا الحقل مطلوب", lang);
        } else if (Array.isArray(val) && val.length === 0) {
          newErrors[f.id] = L("Please select at least one option", "يرجى تحديد خيار واحد على الأقل", lang);
        } else if (f.type === "email" && typeof val === "string" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          newErrors[f.id] = L("Please enter a valid email address", "يرجى إدخال بريد إلكتروني صحيح", lang);
        }
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      // scroll to first error
      const firstFieldId = Object.keys(newErrors)[0];
      const el = document.getElementById(`field-${firstFieldId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      throw new Error(L("Please complete all required fields.", "يرجى تعبئة كافة الحقول المطلوبة.", lang));
    }

    const res = submitSurveyResponse({ formId: form.id, answers });
    if (!res.ok) {
      setSubmitError(res.error || "Submission failed");
      throw new Error(res.error || "Failed");
    }

    setSubmissionId(res.submission?.id || null);
    setSubmitted(true);
  };

  const handleResetForm = () => {
    setAnswers({});
    setErrors({});
    setSubmitted(false);
    setSubmissionId(null);
    setSubmitError(null);
  };

  if (!form) {
    return (
      <main className="min-h-screen py-16 px-4 flex flex-col items-center justify-center">
        <div className="max-w-md w-full hub-card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">
            {L("Survey Form Not Found", "الاستبيان غير موجود", lang)}
          </h1>
          <p className="text-sm text-[var(--hub-text-muted)]">
            {L(
              `No survey was found matching ID or slug "${formId}".`,
              `لم يتم العثور على استبيان بالمعرف أو الرابط "${formId}".`,
              lang
            )}
          </p>
          <div className="pt-2">
            <a
              href={buildSectionRouteHref("home")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-[var(--hub-accent)] text-white hover:opacity-90"
            >
              {L("Return to Home", "العودة للرئيسية", lang)}
            </a>
          </div>
        </div>
      </main>
    );
  }

  const renderFieldInput = (field: SurveyFormField) => {
    const val = answers[field.id];
    const hasError = !!errors[field.id];

    switch (field.type) {
      case "text":
        return (
          <input
            type="text"
            id={`field-${field.id}`}
            value={val || ""}
            placeholder={field.placeholder || ""}
            onChange={(e) => handleValueChange(field.id, e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          />
        );

      case "email":
        return (
          <input
            type="email"
            id={`field-${field.id}`}
            value={val || ""}
            placeholder={field.placeholder || "name@example.com"}
            onChange={(e) => handleValueChange(field.id, e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          />
        );

      case "number":
        return (
          <input
            type="number"
            id={`field-${field.id}`}
            value={val !== undefined ? val : ""}
            min={field.min}
            max={field.max}
            placeholder={field.placeholder || "0"}
            onChange={(e) => handleValueChange(field.id, e.target.value === "" ? "" : Number(e.target.value))}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          />
        );

      case "phone":
        return (
          <input
            type="tel"
            id={`field-${field.id}`}
            value={val || ""}
            placeholder={field.placeholder || "+20 100 000 0000"}
            onChange={(e) => handleValueChange(field.id, e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          />
        );

      case "textarea":
        return (
          <textarea
            id={`field-${field.id}`}
            rows={4}
            value={val || ""}
            placeholder={field.placeholder || ""}
            onChange={(e) => handleValueChange(field.id, e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          />
        );

      case "date":
        return (
          <input
            type="date"
            id={`field-${field.id}`}
            value={val || ""}
            onChange={(e) => handleValueChange(field.id, e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          />
        );

      case "select":
        return (
          <select
            id={`field-${field.id}`}
            value={val || ""}
            onChange={(e) => handleValueChange(field.id, e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[var(--hub-bg)] text-[var(--hub-text)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--hub-accent)]/30 ${
              hasError ? "border-red-500 focus:border-red-500" : "border-[var(--hub-border)]"
            }`}
          >
            <option value="">{L("— Select an option —", "— اختر خياراً —", lang)}</option>
            {(field.options || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );

      case "radio":
        return (
          <div className="space-y-2 pt-1">
            {(field.options || []).map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-2.5 text-sm cursor-pointer p-2 rounded-lg hover:bg-[var(--hub-subtle)] border border-transparent transition-colors"
              >
                <input
                  type="radio"
                  name={`field-${field.id}`}
                  value={opt}
                  checked={val === opt}
                  onChange={() => handleValueChange(field.id, opt)}
                  className="w-4 h-4 text-[var(--hub-accent)] focus:ring-[var(--hub-accent)]"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        );

      case "checkbox": {
        const selectedList: string[] = Array.isArray(val) ? val : [];
        return (
          <div className="space-y-2 pt-1">
            {(field.options || []).map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-2.5 text-sm cursor-pointer p-2 rounded-lg hover:bg-[var(--hub-subtle)] border border-transparent transition-colors"
              >
                <input
                  type="checkbox"
                  value={opt}
                  checked={selectedList.includes(opt)}
                  onChange={() => handleToggleCheckbox(field.id, opt)}
                  className="w-4 h-4 rounded text-[var(--hub-accent)] focus:ring-[var(--hub-accent)]"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        );
      }

      case "rating": {
        const ratingVal = typeof val === "number" ? val : 0;
        return (
          <div className="flex items-center gap-2 pt-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => handleValueChange(field.id, star)}
                className={`p-2 rounded-lg border transition-all ${
                  ratingVal >= star
                    ? "bg-amber-500/10 border-amber-500 text-amber-500 scale-105"
                    : "border-[var(--hub-border)] text-[var(--hub-text-muted)] hover:border-amber-400"
                }`}
                aria-label={`${star} star`}
              >
                <Star className={`w-5 h-5 ${ratingVal >= star ? "fill-amber-500" : ""}`} />
              </button>
            ))}
            <span className="text-xs font-mono text-[var(--hub-text-muted)] ms-2 tabular-nums">
              {ratingVal > 0 ? `${ratingVal} / 5` : L("Unrated", "غير مقيّم", lang)}
            </span>
          </div>
        );
      }

      case "scale": {
        const minScale = field.min || 1;
        const maxScale = field.max || 10;
        const scaleCount = maxScale - minScale + 1;
        const scaleNumbers = Array.from({ length: scaleCount }, (_, i) => minScale + i);
        return (
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {scaleNumbers.map((num) => (
                <button
                  type="button"
                  key={num}
                  onClick={() => handleValueChange(field.id, num)}
                  className={`min-w-[36px] h-9 px-2 text-xs font-semibold rounded-lg border transition-all ${
                    val === num
                      ? "bg-[var(--hub-accent)] text-white border-[var(--hub-accent)] shadow-sm"
                      : "border-[var(--hub-border)] text-[var(--hub-text)] hover:bg-[var(--hub-subtle)]"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-[var(--hub-text-muted)] px-1">
              <span>{L("1 = Unlikely", "1 = غير مرجح", lang)}</span>
              <span>{L("10 = Extremely likely", "10 = مرجح جداً", lang)}</span>
            </div>
          </div>
        );
      }

      case "boolean":
        return (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleValueChange(field.id, !val)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                val
                  ? "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                  : "border-[var(--hub-border)] text-[var(--hub-text-muted)] hover:bg-[var(--hub-subtle)]"
              }`}
            >
              <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${val ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-400"}`}>
                {val && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span>{val ? L("Yes / Agreed", "نعم / موافق", lang) : L("No / Declined", "لا / غير موافق", lang)}</span>
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header & Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--hub-text-muted)]">
          <a
            href={buildSectionRouteHref("home")}
            className="inline-flex items-center gap-1 hover:text-[var(--hub-accent)] transition-colors"
          >
            {lang === "ar" ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {L("Home", "الرئيسية", lang)}
          </a>
          <div className="flex items-center gap-3 font-mono">
            <span>id?{form.id}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleCopyLink}
              title="Copy direct survey link"
              className="inline-flex items-center gap-1 hover:text-[var(--hub-text)] transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">{L("Copied", "تم النسخ", lang)}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{L("Copy ID Link", "نسخ الرابط", lang)}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Survey Card */}
        <div className="hub-card p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="space-y-2 border-b border-[var(--hub-border)] pb-5">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="font-semibold text-[var(--hub-secondary)]">
                {L("Survey Form", "استبيان", lang)}
              </span>
              {form.status === "closed" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {L("Closed", "مغلق", lang)}
                  </span>
                </>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--hub-text)]">
              {loc(form.title, lang)}
            </h1>
            <p className="text-sm text-[var(--hub-text-muted)] leading-relaxed">
              {loc(form.description, lang)}
            </p>

            {/* Progress Bar */}
            {!submitted && form.fields.length > 0 && (
              <div className="pt-3 space-y-1.5">
                <div className="flex justify-between text-xs text-[var(--hub-text-muted)]">
                  <span>
                    {L(
                      `${completedCount} of ${form.fields.length} questions answered`,
                      `تمت الإجابة على ${completedCount} من أصل ${form.fields.length} حقل`,
                      lang
                    )}
                  </span>
                  <span className="font-mono">{progressPercent}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--hub-subtle)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--hub-accent)] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submission Success State */}
          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-bold text-[var(--hub-text)]">
                {form.successMessage
                  ? loc(form.successMessage, lang)
                  : L("Thank you! Your response has been recorded.", "شكراً لك! تم استلام وتسجيل استجابتك بنجاح.", lang)}
              </h2>
              {submissionId && (
                <p className="text-xs font-mono text-[var(--hub-text-muted)]">
                  {L("Confirmation ID:", "معرف التأكيد:", lang)} {submissionId}
                </p>
              )}
              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-4 py-2 rounded-lg border border-[var(--hub-border)] hover:bg-[var(--hub-subtle)] text-xs font-semibold"
                >
                  {L("Submit Another Response", "إرسال استجابة أخرى", lang)}
                </button>
                <a
                  href={buildSectionRouteHref("home")}
                  className="px-4 py-2 rounded-lg bg-[var(--hub-accent)] text-white hover:opacity-90 text-xs font-semibold"
                >
                  {L("Back to Home", "العودة للرئيسية", lang)}
                </a>
              </div>
            </div>
          ) : (
            /* Fields Form */
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit().catch(() => {});
              }}
              className="space-y-6"
            >
              {form.fields.map((field, idx) => (
                <div
                  key={field.id}
                  id={`field-${field.id}`}
                  className="space-y-1.5 pt-1"
                >
                  <label className="block text-sm font-medium text-[var(--hub-text)]">
                    <span className="font-mono text-xs text-[var(--hub-text-muted)] me-1.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    {loc(field.label, lang)}
                    {field.required && (
                      <span className="text-red-500 ms-1" title="Required">
                        *
                      </span>
                    )}
                  </label>

                  {field.description && (
                    <p className="text-xs text-[var(--hub-text-muted)]">
                      {loc(field.description, lang)}
                    </p>
                  )}

                  {renderFieldInput(field)}

                  {errors[field.id] && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors[field.id]}
                    </p>
                  )}
                </div>
              ))}

              {submitError && (
                <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-4 border-t border-[var(--hub-border)] flex items-center justify-between gap-4">
                <span className="text-xs text-[var(--hub-text-muted)]">
                  {form.collectAnonymous !== false
                    ? L("Responses are stored securely in browser vault.", "يتم حفظ الاستجابات بأمان في مخزن المتصفح.", lang)
                    : ""}
                </span>
                <ActionButton
                  type="button"
                  variant="primary"
                  onClick={handleSubmit}
                  loadingText={L("Submitting...", "جاري الإرسال...", lang)}
                >
                  {form.submitButtonText ? loc(form.submitButtonText, lang) : L("Submit Response", "إرسال الاستجابة", lang)}
                </ActionButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
