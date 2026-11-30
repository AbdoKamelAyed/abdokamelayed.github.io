import React, { useState, useMemo } from "react";
import type { Lang } from "../../types/hub";
import { loc, L } from "../../utils/i18n";
import {
  listSurveyForms,
  saveSurveyForm,
  deleteSurveyForm,
  listSurveySubmissions,
  deleteSurveySubmission,
  exportSurveySubmissionsCsv,
  buildSurveyAnalyticsSummary,
  generateSampleSurveySubmissions,
  type SurveyFormField,
  type SurveyFormRecord,
  type SurveyFieldType,
} from "../../utils/surveyForms";
import { ActionButton } from "../ActionButton";
import {
  FileText,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Download,
  BarChart3,
  TrendingUp,
  PieChart,
  Sparkles,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

interface SurveyFormsCreatorPanelProps {
  lang: Lang;
  onAudit: (action: string, detail?: string) => void;
}

const ensureLocObj = (t: any): { en: string; ar: string } => {
  if (typeof t === "object" && t !== null) {
    return { en: t.en || "", ar: t.ar || "" };
  }
  return { en: String(t || ""), ar: "" };
};

const FIELD_TYPES: { type: SurveyFieldType; label: string; icon: string }[] = [
  { type: "text", label: "Single-line Text", icon: "Aa" },
  { type: "textarea", label: "Multi-line Text", icon: "¶" },
  { type: "email", label: "Email Address", icon: "@" },
  { type: "number", label: "Number", icon: "#" },
  { type: "phone", label: "Phone Number", icon: "☎" },
  { type: "select", label: "Dropdown Select", icon: "▾" },
  { type: "radio", label: "Radio Choice", icon: "◉" },
  { type: "checkbox", label: "Checkboxes", icon: "☑" },
  { type: "rating", label: "Star Rating (1–5)", icon: "★" },
  { type: "scale", label: "Linear Scale (1–10)", icon: "1-10" },
  { type: "date", label: "Date Picker", icon: "📅" },
  { type: "boolean", label: "Yes / No Toggle", icon: "✓" },
];

export const SurveyFormsCreatorPanel: React.FC<SurveyFormsCreatorPanelProps> = ({ lang, onAudit }) => {
  const [forms, setForms] = useState<SurveyFormRecord[]>(() => listSurveyForms());
  const [selectedFormId, setSelectedFormId] = useState<string>(() => forms[0]?.id || "1234");
  const [activeTab, setActiveTab] = useState<"fields" | "settings" | "responses" | "analytics">("fields");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [submissionsRev, setSubmissionsRev] = useState(0);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const selectedForm = useMemo(
    () => forms.find((f) => f.id === selectedFormId) || forms[0] || null,
    [forms, selectedFormId]
  );

  const submissions = useMemo(
    () => (selectedForm ? listSurveySubmissions(selectedForm.id) : []),
    [selectedForm, submissionsRev]
  );

  const analyticsSummary = useMemo(
    () => (selectedForm ? buildSurveyAnalyticsSummary(selectedForm, submissions) : null),
    [selectedForm, submissions]
  );

  const handleCopyLink = (formId: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const link = `${origin}${path}#(id?${formId})`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(link).then(() => {
        setCopiedId(formId);
        setTimeout(() => setCopiedId(null), 2000);
      });
    }
  };

  const handleCreateNewForm = () => {
    const newId = String(Date.now()).slice(-4);
    const newForm: SurveyFormRecord = {
      id: newId,
      slug: `survey-${newId}`,
      title: {
        en: `Feedback Survey #${newId}`,
        ar: `استبيان ملاحظات #${newId}`,
      },
      description: {
        en: "Please answer the questions below to help us enhance our systems.",
        ar: "يرجى الإجابة على الأسئلة أدناه لمساعدتنا في تطوير الأنظمة.",
      },
      status: "active",
      collectAnonymous: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      fields: [
        {
          id: `f_${Date.now()}_1`,
          type: "text",
          label: { en: "Your Full Name", ar: "الاسم الكامل" },
          placeholder: "Name or handle",
          required: false,
        },
        {
          id: `f_${Date.now()}_2`,
          type: "email",
          label: { en: "Email Address", ar: "البريد الإلكتروني" },
          placeholder: "email@example.com",
          required: true,
        },
        {
          id: `f_${Date.now()}_3`,
          type: "rating",
          label: { en: "Overall Experience", ar: "التقييم العام" },
          min: 1,
          max: 5,
          required: true,
        },
        {
          id: `f_${Date.now()}_4`,
          type: "textarea",
          label: { en: "Comments or Suggestions", ar: "ملاحظات أو مقترحات" },
          placeholder: "Your feedback...",
          required: false,
        },
      ],
    };

    const next = saveSurveyForm(newForm);
    setForms(next);
    setSelectedFormId(newId);
    onAudit("Created Survey Form", `ID: ${newId}`);
  };

  const handleDeleteForm = (formId: string) => {
    if (forms.length <= 1) {
      setFormNotice(L("At least one active survey form must remain.", "يجب الإبقاء على نموذج استبيان واحد على الأقل.", lang));
      return;
    }
    setFormNotice(null);
    const next = deleteSurveyForm(formId);
    setForms(next);
    if (selectedFormId === formId) {
      setSelectedFormId(next[0]?.id || "");
    }
    onAudit("Deleted Survey Form", `ID: ${formId}`);
  };

  const handleUpdateForm = (updated: SurveyFormRecord) => {
    const next = saveSurveyForm(updated);
    setForms(next);
  };

  const handleAddField = (type: SurveyFieldType) => {
    if (!selectedForm) return;
    const newFieldId = `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    let defaultLabelEn = "Untitled Question";
    let defaultLabelAr = "سؤال جديد";
    let options: string[] | undefined = undefined;
    let min: number | undefined = undefined;
    let max: number | undefined = undefined;

    switch (type) {
      case "text":
        defaultLabelEn = "Short Answer";
        defaultLabelAr = "إجابة قصيرة";
        break;
      case "textarea":
        defaultLabelEn = "Detailed Feedback";
        defaultLabelAr = "ملاحظات تفصيلية";
        break;
      case "email":
        defaultLabelEn = "Your Email";
        defaultLabelAr = "بريدك الإلكتروني";
        break;
      case "number":
        defaultLabelEn = "Quantity / Value";
        defaultLabelAr = "العدد أو القيمة";
        break;
      case "phone":
        defaultLabelEn = "Contact Phone";
        defaultLabelAr = "رقم الهاتف";
        break;
      case "radio":
        defaultLabelEn = "Single Selection";
        defaultLabelAr = "اختيار فردي";
        options = ["Option A", "Option B", "Option C"];
        break;
      case "checkbox":
        defaultLabelEn = "Select All That Apply";
        defaultLabelAr = "حدد كافة الخيارات المنطبقة";
        options = ["Option 1", "Option 2", "Option 3"];
        break;
      case "select":
        defaultLabelEn = "Category / Role";
        defaultLabelAr = "التصنيف أو الدور";
        options = ["Engineering", "Product", "Operations", "Other"];
        break;
      case "rating":
        defaultLabelEn = "Satisfaction Rating";
        defaultLabelAr = "مستوى الرضا";
        min = 1;
        max = 5;
        break;
      case "scale":
        defaultLabelEn = "Recommendation Score (1-10)";
        defaultLabelAr = "معدل الترشيح (1-10)";
        min = 1;
        max = 10;
        break;
      case "date":
        defaultLabelEn = "Preferred Date";
        defaultLabelAr = "التاريخ المفضل";
        break;
      case "boolean":
        defaultLabelEn = "Agreement / Consent";
        defaultLabelAr = "الموافقة والشروط";
        break;
    }

    const newField: SurveyFormField = {
      id: newFieldId,
      type,
      label: { en: defaultLabelEn, ar: defaultLabelAr },
      required: false,
      options,
      min,
      max,
    };

    handleUpdateForm({
      ...selectedForm,
      fields: [...selectedForm.fields, newField],
    });
  };

  const handleUpdateField = (fieldId: string, patch: Partial<SurveyFormField>) => {
    if (!selectedForm) return;
    const nextFields = selectedForm.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f));
    handleUpdateForm({ ...selectedForm, fields: nextFields });
  };

  const handleRemoveField = (fieldId: string) => {
    if (!selectedForm) return;
    const nextFields = selectedForm.fields.filter((f) => f.id !== fieldId);
    handleUpdateForm({ ...selectedForm, fields: nextFields });
  };

  const handleMoveField = (index: number, direction: "up" | "down") => {
    if (!selectedForm) return;
    const fields = [...selectedForm.fields];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= fields.length) return;
    const temp = fields[index];
    fields[index] = fields[targetIdx];
    fields[targetIdx] = temp;
    handleUpdateForm({ ...selectedForm, fields });
  };

  const handleExportCsv = () => {
    if (!selectedForm) return;
    const csv = exportSurveySubmissionsCsv(selectedForm, submissions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `survey_${selectedForm.id}_responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onAudit("Exported Survey Submissions CSV", `Form: ${selectedForm.id}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Overview */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hub-border)] pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FileText className="w-5 h-5 text-[var(--hub-accent)]" />
            <span>{L("Survey Forms Creator", "منشئ الاستبيانات والنماذج", lang)}</span>
          </h2>
          <p className="text-xs text-[var(--hub-text-muted)] mt-1">
            {L(
              "Build minimal survey pages with unique IDs (e.g. id?1234), variety of fields, and secure client-side storage.",
              "أنشئ استبيانات خفيفة بمعرفات فريدة (مثل id?1234) مع تشكيلة من الحقول وتخزين آمن في المتصفح.",
              lang
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateNewForm}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--hub-accent)] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>{L("Create New Survey", "إنشاء استبيان جديد", lang)}</span>
        </button>
      </div>

      {formNotice && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2"
        >
          <span>{formNotice}</span>
          <button
            type="button"
            onClick={() => setFormNotice(null)}
            className="text-xs underline cursor-pointer"
          >
            {L("Dismiss", "إغلاق", lang)}
          </button>
        </div>
      )}

      {/* Form Selector Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {forms.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSelectedFormId(f.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
              selectedFormId === f.id
                ? "bg-[var(--hub-accent)] text-white border-[var(--hub-accent)]"
                : "border-[var(--hub-border)] hover:bg-[var(--hub-subtle)]"
            }`}
          >
            <span className="font-mono font-bold">id?{f.id}</span>
            <span className="max-w-[140px] truncate">{loc(f.title, lang)}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded ${
                selectedFormId === f.id
                  ? "bg-white/20 text-white"
                  : "bg-[var(--hub-subtle)] text-[var(--hub-text-muted)]"
              }`}
            >
              {f.fields.length}
            </span>
          </button>
        ))}
      </div>

      {selectedForm && (
        <div className="hub-card p-6 space-y-6">
          {/* Header of Selected Form */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hub-border)] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-[var(--hub-accent)]/10 text-[var(--hub-accent)] border border-[var(--hub-accent)]/20">
                  (id?{selectedForm.id})
                </span>
                <span className="text-xs text-[var(--hub-text-muted)] font-mono">
                  #{selectedForm.slug}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                    selectedForm.status === "active"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-600"
                  }`}
                >
                  {selectedForm.status}
                </span>
              </div>
              <h3 className="text-lg font-bold">{loc(selectedForm.title, lang)}</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyLink(selectedForm.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)]"
                title="Copy direct survey link: #(id?1234)"
              >
                {copiedId === selectedForm.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">{L("Copied!", "تم النسخ!", lang)}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{L("Copy ID Link", "نسخ الرابط", lang)}</span>
                  </>
                )}
              </button>
              <a
                href={`#(id?${selectedForm.id})`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--hub-subtle)] border border-[var(--hub-border)] text-xs font-medium hover:text-[var(--hub-accent)]"
              >
                <span>{L("Test Public Form", "معاينة الاستبيان", lang)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                data-testid="survey-export-csv-btn"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--hub-accent)]/10 text-[var(--hub-accent)] border border-[var(--hub-accent)]/20 text-xs font-semibold hover:opacity-90 whitespace-nowrap cursor-pointer"
                title="Export all survey responses to CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{L("Export CSV", "تصدير CSV", lang)}</span>
              </button>

              {forms.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteForm(selectedForm.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                  title="Delete survey form"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Sub-tabs: Fields | Settings | Responses | Analytics */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hub-border)]">
            <button
              type="button"
              onClick={() => setActiveTab("fields")}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "fields"
                  ? "border-[var(--hub-accent)] text-[var(--hub-accent)]"
                  : "border-transparent text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
              }`}
            >
              {L(`Fields (${selectedForm.fields.length})`, `الحقول (${selectedForm.fields.length})`, lang)}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "settings"
                  ? "border-[var(--hub-accent)] text-[var(--hub-accent)]"
                  : "border-transparent text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
              }`}
            >
              {L("Survey Settings & ID", "إعدادات الاستبيان والمعرف", lang)}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("responses")}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "responses"
                  ? "border-[var(--hub-accent)] text-[var(--hub-accent)]"
                  : "border-transparent text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
              }`}
            >
              {L(`Responses (${submissions.length})`, `الاستجابات (${submissions.length})`, lang)}
            </button>
            <button
              type="button"
              data-testid="survey-tab-analytics"
              onClick={() => setActiveTab("analytics")}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === "analytics"
                  ? "border-[var(--hub-accent)] text-[var(--hub-accent)]"
                  : "border-transparent text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{L("Graphical Summary", "الملخص البياني", lang)}</span>
            </button>
          </div>

          {/* TAB 1: FIELDS BUILDER */}
          {activeTab === "fields" && (
            <div className="space-y-6">
              {/* Add Field Palette */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--hub-text-muted)]">
                  {L("Add Field Type:", "إضافة نوع حقل:", lang)}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FIELD_TYPES.map((ft) => (
                    <button
                      key={ft.type}
                      type="button"
                      onClick={() => handleAddField(ft.type)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs hover:bg-[var(--hub-subtle)] hover:border-[var(--hub-accent)] transition-all"
                    >
                      <span className="font-mono text-[10px] text-[var(--hub-accent)]">{ft.icon}</span>
                      <span>{ft.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fields List */}
              <div className="space-y-3">
                {selectedForm.fields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="p-4 rounded-xl border border-[var(--hub-border)] hub-subtle space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--hub-text-muted)]">
                          #{idx + 1}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-[var(--hub-accent)]/10 text-[var(--hub-accent)] font-semibold uppercase">
                          {field.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveField(idx, "up")}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)] disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveField(idx, "down")}
                          disabled={idx === selectedForm.fields.length - 1}
                          className="p-1 rounded hover:bg-[var(--hub-bg)] text-[var(--hub-text-muted)] disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveField(field.id)}
                          className="p-1 rounded hover:bg-red-500/10 text-red-500 ms-2"
                          title="Remove field"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">
                          {L("Label (English)", "عنوان الحقل (بالإنجليزية)", lang)}
                        </label>
                        <input
                          type="text"
                          value={ensureLocObj(field.label).en}
                          onChange={(e) =>
                            handleUpdateField(field.id, {
                              label: { ...ensureLocObj(field.label), en: e.target.value },
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[var(--hub-text-muted)] block mb-1">
                          {L("Label (Arabic)", "عنوان الحقل (بالعربية)", lang)}
                        </label>
                        <input
                          type="text"
                          dir="rtl"
                          value={ensureLocObj(field.label).ar}
                          onChange={(e) =>
                            handleUpdateField(field.id, {
                              label: { ...ensureLocObj(field.label), ar: e.target.value },
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!field.required}
                          onChange={(e) => handleUpdateField(field.id, { required: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-[var(--hub-accent)]"
                        />
                        <span>{L("Required field", "حقل إلزامي", lang)}</span>
                      </label>

                      {["text", "textarea", "email", "phone"].includes(field.type) && (
                        <div className="flex-1 min-w-[200px]">
                          <input
                            type="text"
                            placeholder="Placeholder text..."
                            value={field.placeholder || ""}
                            onChange={(e) => handleUpdateField(field.id, { placeholder: e.target.value })}
                            className="w-full px-2 py-1 text-xs rounded border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                          />
                        </div>
                      )}
                    </div>

                    {/* Options for radio / checkbox / select */}
                    {["radio", "checkbox", "select"].includes(field.type) && (
                      <div className="pt-2 border-t border-[var(--hub-border)] space-y-1">
                        <label className="text-[11px] text-[var(--hub-text-muted)] block">
                          {L("Options (comma-separated)", "الخيارات (مفصولة بفواصل)", lang)}
                        </label>
                        <input
                          type="text"
                          value={(field.options || []).join(", ")}
                          onChange={(e) =>
                            handleUpdateField(field.id, {
                              options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: SETTINGS & UNIQUE ID */}
          {activeTab === "settings" && (
            <div className="space-y-4 max-w-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Unique Page ID (e.g. 1234)", "المعرف الفريد (مثل 1234)", lang)}
                  </label>
                  <input
                    type="text"
                    value={selectedForm.id}
                    onChange={(e) =>
                      handleUpdateForm({ ...selectedForm, id: e.target.value.trim() })
                    }
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                  <span className="text-[10px] text-[var(--hub-text-muted)] mt-1 block">
                    {L("Direct URL structure: #(id?", "بنية الرابط المباشر: #(id?", lang)}
                    {selectedForm.id})
                  </span>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("URL Slug", "الاسم اللطيف (Slug)", lang)}
                  </label>
                  <input
                    type="text"
                    value={selectedForm.slug}
                    onChange={(e) =>
                      handleUpdateForm({ ...selectedForm, slug: e.target.value.trim() })
                    }
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Survey Title (EN / AR)", "عنوان الاستبيان", lang)}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ensureLocObj(selectedForm.title).en}
                    onChange={(e) =>
                      handleUpdateForm({
                        ...selectedForm,
                        title: { ...ensureLocObj(selectedForm.title), en: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                    placeholder="English title"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={ensureLocObj(selectedForm.title).ar}
                    onChange={(e) =>
                      handleUpdateForm({
                        ...selectedForm,
                        title: { ...ensureLocObj(selectedForm.title), ar: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                    placeholder="العنوان بالعربية"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                  {L("Description", "الوصف التوضيحي", lang)}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <textarea
                    rows={2}
                    value={ensureLocObj(selectedForm.description).en}
                    onChange={(e) =>
                      handleUpdateForm({
                        ...selectedForm,
                        description: { ...ensureLocObj(selectedForm.description), en: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    value={ensureLocObj(selectedForm.description).ar}
                    onChange={(e) =>
                      handleUpdateForm({
                        ...selectedForm,
                        description: { ...ensureLocObj(selectedForm.description), ar: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-xs font-semibold text-[var(--hub-text-muted)] block mb-1">
                    {L("Survey Status", "حالة الاستبيان", lang)}
                  </label>
                  <select
                    value={selectedForm.status}
                    onChange={(e) =>
                      handleUpdateForm({
                        ...selectedForm,
                        status: e.target.value as "active" | "closed" | "draft",
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)]"
                  >
                    <option value="active">Active (Open for responses)</option>
                    <option value="closed">Closed (Submissions disabled)</option>
                    <option value="draft">Draft (Admin only)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: RESPONSES */}
          {activeTab === "responses" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--hub-text-muted)] font-mono">
                  {L(`Total Submissions: ${submissions.length}`, `إجمالي الاستجابات: ${submissions.length}`, lang)}
                </span>
                {submissions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold hover:bg-[var(--hub-subtle)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{L("Export to CSV", "تصدير إلى CSV", lang)}</span>
                  </button>
                )}
              </div>

              {submissions.length === 0 ? (
                <div className="p-8 text-center hub-subtle rounded-xl border border-[var(--hub-border)] text-xs text-[var(--hub-text-muted)]">
                  {L("No responses recorded yet for this survey.", "لم تسجل أي استجابات بعد لهذا الاستبيان.", lang)}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[var(--hub-border)]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--hub-subtle)] border-b border-[var(--hub-border)] text-[var(--hub-text-muted)] font-mono">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Submitted At</th>
                        {selectedForm.fields.slice(0, 4).map((f) => (
                          <th key={f.id} className="p-3 truncate max-w-[150px]">
                            {loc(f.label, lang)}
                          </th>
                        ))}
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hub-border)] bg-[var(--hub-bg)]">
                      {submissions.map((sub, i) => (
                        <tr key={sub.id} className="hover:bg-[var(--hub-subtle)]/50">
                          <td className="p-3 font-mono">{i + 1}</td>
                          <td className="p-3 text-[11px] text-[var(--hub-text-muted)]">
                            {new Date(sub.submittedAt).toLocaleString()}
                          </td>
                          {selectedForm.fields.slice(0, 4).map((f) => {
                            const val = sub.answers[f.id];
                            const display = Array.isArray(val)
                              ? val.join(", ")
                              : val !== undefined
                              ? String(val)
                              : "-";
                            return (
                              <td key={f.id} className="p-3 truncate max-w-[150px]">
                                {display}
                              </td>
                            );
                          })}
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                deleteSurveySubmission(sub.id);
                                onAudit("Deleted Survey Submission", `ID: ${sub.id}`);
                                setSubmissionsRev((r) => r + 1);
                              }}
                              className="text-red-500 hover:text-red-700 p-1"
                              title="Delete response"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: GRAPHICAL SUMMARY & ANALYTICS */}
          {activeTab === "analytics" && analyticsSummary && (
            <div data-testid="survey-analytics-section" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-[var(--hub-accent)]" />
                    <span>{L("Graphical Response Summary", "الملخص البياني للاستجابات", lang)}</span>
                  </h4>
                  <p className="text-xs text-[var(--hub-text-muted)] mt-0.5">
                    {L(
                      "Submission trends over time and question-level distribution charts.",
                      "اتجاه الإرسال بمرور الوقت وتوزيع الإجابات لكل سؤال.",
                      lang
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="survey-generate-demo-btn"
                    onClick={() => {
                      generateSampleSurveySubmissions(selectedForm);
                      setSubmissionsRev((r) => r + 1);
                      onAudit("Seeded Sample Survey Responses", `Form: ${selectedForm.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-medium hover:bg-[var(--hub-subtle)] whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[var(--hub-accent)]" />
                    <span>{L("Seed 6 Sample Responses", "توليد 6 استجابات تجريبية", lang)}</span>
                  </button>
                  {submissions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold hover:bg-[var(--hub-subtle)] whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{L("Export CSV", "تصدير CSV", lang)}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* KPI Overview Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4">
                  <div className="text-xs text-[var(--hub-text-muted)]">{L("Total Responses", "إجمالي الاستجابات", lang)}</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
                    {analyticsSummary.totalResponses}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4">
                  <div className="text-xs text-[var(--hub-text-muted)]">{L("Avg. Field Completion", "متوسط إكمال الحقول", lang)}</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
                    {analyticsSummary.avgCompletionRate}%
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4">
                  <div className="text-xs text-[var(--hub-text-muted)]">{L("Active Days", "أيام الاستقبال", lang)}</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
                    {analyticsSummary.timeline.length}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--hub-border)] hub-subtle p-4">
                  <div className="text-xs text-[var(--hub-text-muted)]">{L("Latest Submission", "أحدث استجابة", lang)}</div>
                  <div className="mt-1 text-xs font-mono font-semibold truncate">
                    {analyticsSummary.latestSubmittedAt
                      ? new Date(analyticsSummary.latestSubmittedAt).toLocaleDateString()
                      : L("None yet", "لا يوجد", lang)}
                  </div>
                </div>
              </div>

              {analyticsSummary.totalResponses === 0 ? (
                <div className="p-8 text-center hub-subtle rounded-xl border border-[var(--hub-border)] space-y-3">
                  <BarChart3 className="w-8 h-8 text-[var(--hub-text-muted)] mx-auto opacity-60" />
                  <p className="text-xs text-[var(--hub-text-muted)] max-w-md mx-auto">
                    {L(
                      "No responses have been submitted yet. Share #(id?" +
                        selectedForm.id +
                        ") or seed sample responses to inspect the charts.",
                      "لا توجد استجابات بعد. شارك الرابط أو ولّد استجابات تجريبية لمعاينة الرسوم البيانية.",
                      lang
                    )}
                  </p>
                </div>
              ) : (
                <>
                  {/* Submission Frequency Over Time SVG Bar Chart */}
                  <div className="rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--hub-text-muted)] flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-[var(--hub-accent)]" />
                        <span>{L("Submission Frequency Over Time", "معدل الاستجابات عبر الزمن", lang)}</span>
                      </h5>
                      <span className="text-[11px] font-mono text-[var(--hub-text-muted)] tabular-nums">
                        {analyticsSummary.timeline.length} {L("days tracked", "أيام مسجلة", lang)}
                      </span>
                    </div>

                    <div data-testid="survey-timeline-chart" className="w-full overflow-x-auto">
                      {(() => {
                        const pts = analyticsSummary.timeline;
                        const maxVal = Math.max(1, ...pts.map((p) => p.count));
                        const chartW = Math.max(460, pts.length * 64);
                        const chartH = 170;
                        const padLeft = 32;
                        const padBottom = 28;
                        const padTop = 20;
                        const plotW = chartW - padLeft - 16;
                        const plotH = chartH - padTop - padBottom;
                        const barSlot = plotW / Math.max(1, pts.length);
                        const barW = Math.min(36, Math.max(16, barSlot * 0.56));

                        return (
                          <svg
                            viewBox={`0 0 ${chartW} ${chartH}`}
                            className="w-full max-w-3xl h-44"
                            role="img"
                            aria-label="Submission frequency over time bar chart"
                          >
                            {[0, 0.5, 1].map((frac) => {
                              const y = padTop + plotH * (1 - frac);
                              const tickVal = Math.round(maxVal * frac);
                              return (
                                <g key={frac}>
                                  <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={chartW - 12}
                                    y2={y}
                                    stroke="currentColor"
                                    strokeOpacity={0.12}
                                    strokeDasharray="3 3"
                                  />
                                  <text
                                    x={padLeft - 6}
                                    y={y + 3}
                                    textAnchor="end"
                                    className="fill-[var(--hub-text-muted)] text-[10px] font-mono"
                                  >
                                    {tickVal}
                                  </text>
                                </g>
                              );
                            })}
                            {pts.map((pt, idx) => {
                              const h = (pt.count / maxVal) * plotH;
                              const x = padLeft + idx * barSlot + (barSlot - barW) / 2;
                              const y = padTop + plotH - h;
                              return (
                                <g key={pt.date}>
                                  <rect
                                    x={x}
                                    y={y}
                                    width={barW}
                                    height={Math.max(3, h)}
                                    rx={4}
                                    className="fill-[var(--hub-secondary)]"
                                  />
                                  <text
                                    x={x + barW / 2}
                                    y={y - 5}
                                    textAnchor="middle"
                                    className="fill-[var(--hub-text)] text-[10px] font-mono font-semibold"
                                  >
                                    {pt.count}
                                  </text>
                                  <text
                                    x={x + barW / 2}
                                    y={chartH - 8}
                                    textAnchor="middle"
                                    className="fill-[var(--hub-text-muted)] text-[10px] font-mono"
                                  >
                                    {pt.label}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Per-Question Answer Breakdown Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analyticsSummary.questionBreakdowns.map((q, qIdx) => (
                      <div
                        key={q.fieldId}
                        className="rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2 border-b border-[var(--hub-border)] pb-2.5">
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                              Q{qIdx + 1} · {q.fieldType}
                            </span>
                            <h6 className="text-sm font-semibold text-[var(--hub-text)] break-words">
                              {loc(q.label, lang)}
                            </h6>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[var(--hub-text-muted)] shrink-0">
                            {q.answeredCount}/{analyticsSummary.totalResponses} ({q.responseRate}%)
                          </span>
                        </div>

                        {q.kind === "choice" && q.options && (
                          <div className="space-y-2.5">
                            {q.options.map((opt) => (
                              <div key={opt.value} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="truncate font-medium">{opt.value}</span>
                                  <span className="font-mono tabular-nums text-[var(--hub-text-muted)] shrink-0">
                                    {opt.count} ({opt.percentage}%)
                                  </span>
                                </div>
                                <div className="h-2 rounded-full bg-[var(--hub-subtle)] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[var(--hub-secondary)] transition-all duration-300"
                                    style={{ width: `${Math.min(100, opt.percentage)}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {q.kind === "numeric" && q.numericStats && (
                          <div className="space-y-3">
                            <div className="grid grid-cols-3 gap-2 text-center rounded-lg hub-subtle p-2.5 border border-[var(--hub-border)]">
                              <div>
                                <div className="text-[10px] text-[var(--hub-text-muted)]">{L("Average", "المتوسط", lang)}</div>
                                <div className="text-sm font-bold font-mono tabular-nums text-[var(--hub-secondary)]">
                                  {q.numericStats.avg}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] text-[var(--hub-text-muted)]">{L("Min", "الأدنى", lang)}</div>
                                <div className="text-sm font-bold font-mono tabular-nums">{q.numericStats.min}</div>
                              </div>
                              <div>
                                <div className="text-[10px] text-[var(--hub-text-muted)]">{L("Max", "الأعلى", lang)}</div>
                                <div className="text-sm font-bold font-mono tabular-nums">{q.numericStats.max}</div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              {q.numericStats.distribution.map((bucket) => (
                                <div key={bucket.bucket} className="flex items-center gap-2 text-xs">
                                  <span className="w-8 font-mono text-[var(--hub-text-muted)] shrink-0">
                                    {bucket.bucket}
                                  </span>
                                  <div className="flex-1 h-2 rounded-full bg-[var(--hub-subtle)] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[var(--hub-secondary)]"
                                      style={{ width: `${bucket.percentage}%` }}
                                    />
                                  </div>
                                  <span className="w-16 text-end font-mono tabular-nums text-[11px] text-[var(--hub-text-muted)] shrink-0">
                                    {bucket.count} ({bucket.percentage}%)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {q.kind === "text" && (
                          <div className="space-y-1.5">
                            {q.sampleAnswers && q.sampleAnswers.length > 0 ? (
                              <ul className="space-y-1.5 text-xs text-[var(--hub-text-muted)]">
                                {q.sampleAnswers.map((ans, aIdx) => (
                                  <li
                                    key={aIdx}
                                    className="p-2 rounded-lg hub-subtle border border-[var(--hub-border)] break-words"
                                  >
                                    "{ans}"
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-xs text-[var(--hub-text-muted)]">
                                {L("No text answers yet.", "لا توجد إجابات نصية بعد.", lang)}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
