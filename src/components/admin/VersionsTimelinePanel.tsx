import React, { useMemo, useState } from "react";
import {
  BookmarkCheck,
  BookMarked,
  Check,
  ExternalLink,
  GitCommitHorizontal,
  History,
  Plus,
  Rocket,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { HubDatasets, Lang } from "../../types/hub";
import { saveLocalDraft, savePublishedDataset, updateDatasetCache } from "../../services/dataService";
import {
  createGitHubRelease,
  generateReleaseChangelog,
  resolveGitHubSyncTargetFromSettings,
} from "../../services/githubStorageService";
import type { AdminAuditEntry } from "../../utils/adminAuth";
import { formatDateTime, L } from "../../utils/i18n";
import {
  applySnapshotToDatasets,
  buildVersionsTimeline,
  createWorkspaceSnapshot,
  deleteWorkspaceSnapshot,
  filterVersionsTimeline,
  listWorkspaceSnapshots,
  saveWorkspaceSnapshot,
  suggestNextVersionTag,
  summarizeSnapshotDiff,
  type VersionTimelineEntry,
  type VersionTimelineSource,
  type WorkspaceVersionSnapshot,
} from "../../utils/versionTimeline";

function sourceBadgeMeta(source: VersionTimelineSource, lang: Lang): {
  label: string;
  badgeClass: string;
  nodeClass: string;
} {
  switch (source) {
    case "snapshot":
      return {
        label: L("Checkpoint", "نقطة حفظ", lang),
        badgeClass:
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        nodeClass:
          "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      };
    case "github_commit":
      return {
        label: L("GitHub Commit", "التزام GitHub", lang),
        badgeClass:
          "border-[var(--hub-secondary)]/45 bg-[var(--hub-secondary)]/10 text-[var(--hub-secondary)]",
        nodeClass:
          "border-[var(--hub-secondary)] bg-[var(--hub-surface-elevated)] text-[var(--hub-secondary)]",
      };
    case "release":
      return {
        label: L("Release", "إصدار منشور", lang),
        badgeClass: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
        nodeClass:
          "border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
      };
    case "audit":
    default:
      return {
        label: L("Admin Action", "إجراء إداري", lang),
        badgeClass:
          "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)]",
        nodeClass:
          "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)]",
      };
  }
}

function renderSourceIcon(source: VersionTimelineSource) {
  switch (source) {
    case "snapshot":
      return <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />;
    case "github_commit":
      return <GitCommitHorizontal className="w-3.5 h-3.5" aria-hidden="true" />;
    case "release":
      return <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />;
    case "audit":
    default:
      return <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />;
  }
}

export const VersionsTimelinePanel: React.FC<{
  data: HubDatasets;
  lang: Lang;
  adminUsername: string;
  auditLog: AdminAuditEntry[];
  githubToken?: string;
  onOpenGithubTab?: () => void;
  onUpdateData: (updater: (prev: HubDatasets) => HubDatasets) => void;
  onApplyWebsiteTheme: (website: HubDatasets["website"]) => void;
  onAudit: (action: string, target: string) => void;
  onNotify: (msg: string) => void;
}> = ({
  data,
  lang,
  adminUsername,
  auditLog,
  githubToken,
  onOpenGithubTab,
  onUpdateData,
  onApplyWebsiteTheme,
  onAudit,
  onNotify,
}) => {
  const [snapshots, setSnapshots] = useState<WorkspaceVersionSnapshot[]>(() =>
    listWorkspaceSnapshots()
  );
  const [versionTagInput, setVersionTagInput] = useState<string>(() =>
    suggestNextVersionTag(data.website.version)
  );
  const [noteInput, setNoteInput] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | VersionTimelineSource>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedDiffId, setExpandedDiffId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [publishingTagId, setPublishingTagId] = useState<string | null>(null);

  const syncTarget = useMemo(
    () =>
      resolveGitHubSyncTargetFromSettings({
        storageOwner: data.githubSyncSettings.storageOwner,
        username: data.githubSyncSettings.username,
        profileUsername: data.profileSettings.githubUsername,
        storageRepo: data.githubSyncSettings.storageRepo,
        storageBranch: data.githubSyncSettings.storageBranch,
      }),
    [data.githubSyncSettings, data.profileSettings.githubUsername]
  );

  const handlePublishTagToGitHub = async (tag: string, titleNote: string, keyId: string) => {
    if (!githubToken?.trim()) {
      onNotify(
        L(
          "Unlock your GitHub Token Vault in the GitHub Sync module first to publish releases.",
          "افتح خزنة رمز GitHub من قسم المزامنة أولاً لنشر الإصدار.",
          lang
        )
      );
      onOpenGithubTab?.();
      return;
    }
    setPublishingTagId(keyId);
    try {
      const release = await createGitHubRelease({
        token: githubToken.trim(),
        owner: syncTarget.owner,
        repo: syncTarget.repo,
        tagName: tag,
        name: titleNote ? `${tag} — ${titleNote}` : tag,
        body: generateReleaseChangelog(data, tag),
        targetCommitish: syncTarget.branch,
      });
      onAudit("Published GitHub Release", `${syncTarget.owner}/${syncTarget.repo}@${release.tagName}`);
      onNotify(
        L(
          `Published GitHub release ${release.tagName} to ${syncTarget.owner}/${syncTarget.repo}.`,
          `تم نشر الإصدار ${release.tagName} على ${syncTarget.owner}/${syncTarget.repo}.`,
          lang
        )
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to publish GitHub release.");
    } finally {
      setPublishingTagId(null);
    }
  };

  const allEntries = useMemo(
    () => buildVersionsTimeline({ data, snapshots, auditLog, lang }),
    [data, snapshots, auditLog, lang]
  );

  const filteredEntries = useMemo(
    () => filterVersionsTimeline(allEntries, { sourceFilter, query: searchQuery }),
    [allEntries, sourceFilter, searchQuery]
  );

  const counts = useMemo(() => {
    const map: Record<"all" | VersionTimelineSource, number> = {
      all: allEntries.length,
      snapshot: 0,
      github_commit: 0,
      release: 0,
      audit: 0,
    };
    for (const item of allEntries) {
      map[item.source] += 1;
    }
    return map;
  }, [allEntries]);

  const handleCreateCheckpoint = (e: React.FormEvent) => {
    e.preventDefault();
    const tag =
      versionTagInput.trim() || suggestNextVersionTag(data.website.version);
    const label =
      noteInput.trim() ||
      L("Manual workspace checkpoint", "نقطة حفظ يدوية لمساحة العمل", lang);

    const snapshot = createWorkspaceSnapshot(data, {
      versionTag: tag,
      label,
      actor: adminUsername,
      trigger: "manual",
    });

    const nextSnapshots = saveWorkspaceSnapshot(snapshot, {
      allowDuplicateFingerprint: true,
    });
    setSnapshots(nextSnapshots);
    setNoteInput("");
    setVersionTagInput(suggestNextVersionTag(tag));
    onAudit("Saved Version Checkpoint", `${tag} — ${label}`);
    onNotify(
      L(
        `Saved workspace checkpoint ${tag}.`,
        `تم حفظ نقطة الإصدار ${tag}.`,
        lang
      )
    );
  };

  const handleRestoreSnapshot = (snap: WorkspaceVersionSnapshot) => {
    // Save a quick safety backup of the pre-restore state first
    const safetyBackup = createWorkspaceSnapshot(data, {
      versionTag: `pre-${snap.versionTag}`,
      label: L(
        `Auto-backup before restoring ${snap.versionTag}`,
        `نسخة احتياطية قبل استعادة ${snap.versionTag}`,
        lang
      ),
      actor: adminUsername,
      trigger: "restore",
    });
    saveWorkspaceSnapshot(safetyBackup);

    const nowIso = new Date().toISOString();
    const nextWebsite = { ...snap.payload.website, updatedAt: nowIso };
    const nextProfile = { ...snap.payload.profileSettings, updatedAt: nowIso };

    saveLocalDraft("./data/settings/website.json", nextWebsite);
    saveLocalDraft("./data/settings/profile.json", nextProfile);
    savePublishedDataset("./data/settings/website.json", nextWebsite);
    savePublishedDataset("./data/settings/profile.json", nextProfile);
    updateDatasetCache("./data/settings/website.json", nextWebsite);
    updateDatasetCache("./data/settings/profile.json", nextProfile);

    saveLocalDraft("./data/settings/github-sync.json", snap.payload.githubSyncSettings);
    saveLocalDraft("./data/projects/projects.json", {
      id: "projects-collection",
      items: snap.payload.projects,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: nowIso,
      status: "active",
      source: "version-restore",
    });
    saveLocalDraft("./data/journal/articles.json", {
      id: "journal-articles-collection",
      items: snap.payload.articles,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: nowIso,
      status: "active",
      source: "version-restore",
    });
    saveLocalDraft("./data/journal/issues.json", {
      id: "journal-issues-collection",
      items: snap.payload.issues,
      createdAt: "2026-11-25T00:00:00Z",
      updatedAt: nowIso,
      status: "active",
      source: "version-restore",
    });

    onUpdateData((prev) => applySnapshotToDatasets(prev, snap));
    onApplyWebsiteTheme(nextWebsite);
    setSnapshots(listWorkspaceSnapshots());
    setConfirmRestoreId(null);
    onAudit("Restored Version", `${snap.versionTag} — ${snap.label}`);
    onNotify(
      L(
        `Restored workspace to ${snap.versionTag} (${snap.label}). A safety checkpoint was kept.`,
        `تمت استعادة مساحة العمل إلى ${snap.versionTag} مع الاحتفاظ بنسخة أمان.`,
        lang
      )
    );
  };

  const handleDeleteSnapshot = (snapId: string) => {
    const next = deleteWorkspaceSnapshot(snapId);
    setSnapshots(next);
    if (expandedDiffId === snapId) setExpandedDiffId(null);
    if (confirmRestoreId === snapId) setConfirmRestoreId(null);
  };

  const filterButtons: { id: "all" | VersionTimelineSource; label: string }[] = [
    { id: "all", label: L("All Events", "كل الأحداث", lang) },
    { id: "snapshot", label: L("Checkpoints", "نقاط الحفظ", lang) },
    { id: "github_commit", label: L("Commits", "الالتزامات", lang) },
    { id: "release", label: L("Releases", "الإصدارات", lang) },
    { id: "audit", label: L("Admin Actions", "إجراءات الإدارة", lang) },
  ];

  return (
    <div data-testid="versions-timeline-panel" className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">
            {L("Current Release Tag", "رقم الإصدار الحالي", lang)}
          </div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
            v{(data.website.version || "1.0.0").replace(/^v/i, "")}
          </div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5 truncate">
            {data.website.designThemeId || "swiss-studio"}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">
            {L("Saved Checkpoints", "نقاط الحفظ المحفوظة", lang)}
          </div>
          <div
            data-testid="versions-checkpoint-count"
            className="mt-1 text-2xl font-bold font-mono tabular-nums"
          >
            {snapshots.length}
          </div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5">
            {L("1-click local restore", "استعادة بنقرة واحدة", lang)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">
            {L("GitHub Commits", "التزامات GitHub", lang)}
          </div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
            {data.github.commits.length}
          </div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5">
            {data.github.syncMeta.syncStatus}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hub-border)] hub-surface p-4">
          <div className="text-xs text-[var(--hub-text-muted)]">
            {L("Published Releases", "الإصدارات المنشورة", lang)}
          </div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
            {counts.release}
          </div>
          <div className="text-[11px] text-[var(--hub-text-muted)] mt-0.5">
            {L("Issues, articles & GitHub", "الأعداد والمقالات وGitHub", lang)}
          </div>
        </div>
      </div>

      {/* Create New Version Checkpoint */}
      <form
        onSubmit={handleCreateCheckpoint}
        className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-base sm:text-lg font-semibold inline-flex items-center gap-2">
              <History className="w-4 h-4 text-[var(--hub-secondary)]" aria-hidden="true" />
              <span>{L("Create Version Checkpoint", "إنشاء نقطة حفظ للإصدار", lang)}</span>
            </h2>
            <p className="text-xs text-[var(--hub-text-muted)]">
              {L(
                "Capture a restorable snapshot of current site settings, theme, projects, articles, and issues before making major changes.",
                "التقط نسخة قابلة للاستعادة من إعدادات الموقع والسمة والمشاريع والمقالات والأعداد قبل التعديلات الكبيرة.",
                lang
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-3 items-end">
          <div>
            <label
              htmlFor="version-tag-input"
              className="block text-xs font-semibold text-[var(--hub-text-muted)] mb-1"
            >
              {L("Version Tag", "وسم الإصدار", lang)}
            </label>
            <input
              id="version-tag-input"
              data-testid="version-tag-input"
              type="text"
              value={versionTagInput}
              onChange={(e) => setVersionTagInput(e.target.value)}
              placeholder="v1.0.1"
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="version-note-input"
              className="block text-xs font-semibold text-[var(--hub-text-muted)] mb-1"
            >
              {L("Checkpoint Note", "ملاحظة نقطة الحفظ", lang)}
            </label>
            <input
              id="version-note-input"
              data-testid="version-note-input"
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={L(
                "e.g. Before updating homepage theme & SEO keywords",
                "مثال: قبل تحديث سمة الصفحة الرئيسية وكلمات SEO",
                lang
              )}
              className="w-full px-3 py-2 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              data-testid="create-version-snapshot-btn"
              className="h-10 px-4 rounded-lg bg-[var(--hub-primary)] text-[var(--hub-bg)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{L("Save Version Snapshot", "حفظ نقطة الإصدار", lang)}</span>
            </button>
            <button
              type="button"
              data-testid="versions-publish-github-release-btn"
              disabled={publishingTagId === "top-form"}
              onClick={() =>
                handlePublishTagToGitHub(
                  versionTagInput.trim() || suggestNextVersionTag(data.website.version),
                  noteInput.trim() || "Hub Release",
                  "top-form"
                )
              }
              className="h-10 px-3.5 rounded-lg border border-[var(--hub-border)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[var(--hub-secondary)] text-[var(--hub-secondary)] cursor-pointer whitespace-nowrap"
            >
              <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {publishingTagId === "top-form"
                  ? L("Publishing...", "جارٍ النشر...", lang)
                  : L("Push Release to GitHub", "نشر إلى GitHub", lang)}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Filter Toolbar & Timeline Feed */}
      <section className="rounded-[var(--hub-card-radius)] border border-[var(--hub-border)] hub-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={L("Filter timeline by source", "تصفية الخط الزمني حسب المصدر", lang)}>
            {filterButtons.map((btn) => {
              const active = sourceFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`versions-filter-${btn.id}`}
                  onClick={() => setSourceFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? "bg-[var(--hub-primary)] text-[var(--hub-bg)] border-transparent"
                      : "border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text-muted)] hover:text-[var(--hub-text)]"
                  }`}
                >
                  <span>{btn.label}</span>
                  <span className="font-mono text-[11px] opacity-80">({counts[btn.id]})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-3.5 h-3.5 text-[var(--hub-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="versions-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={L("Filter versions, commits, actors...", "تصفية الإصدارات والالتزامات...", lang)}
              aria-label={L("Filter versions timeline", "بحث في الخط الزمني للإصدارات", lang)}
              className="w-full ps-8 pe-3 py-1.5 rounded-lg border border-[var(--hub-border)] bg-[var(--hub-bg)] text-xs"
            />
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--hub-border)] bg-[var(--hub-bg)] p-8 text-center text-sm text-[var(--hub-text-muted)]">
            {L(
              "No timeline entries match the current filter.",
              "لا توجد عناصر تطابق عامل التصفية الحالي.",
              lang
            )}
          </div>
        ) : (
          <ol
            data-testid="versions-timeline-list"
            className="relative border-s-2 border-[var(--hub-border)] ms-4 ps-6 space-y-4"
          >
            {filteredEntries.map((entry: VersionTimelineEntry) => {
              const meta = sourceBadgeMeta(entry.source, lang);
              const snap = entry.snapshot;
              const isDiffOpen = snap ? expandedDiffId === snap.id : false;
              const isConfirmingRestore = snap ? confirmRestoreId === snap.id : false;
              const diffs = snap && isDiffOpen ? summarizeSnapshotDiff(snap, data, lang) : [];

              return (
                <li
                  key={entry.id}
                  data-testid="version-timeline-item"
                  data-version-source={entry.source}
                  className="relative rounded-xl border border-[var(--hub-border)] bg-[var(--hub-bg)] p-4 space-y-2.5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -start-[37px] top-4 w-6 h-6 rounded-full border-2 flex items-center justify-center ${meta.nodeClass}`}
                  >
                    {renderSourceIcon(entry.source)}
                  </span>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold inline-flex items-center gap-1 ${meta.badgeClass}`}
                      >
                        <span>{meta.label}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-md border border-[var(--hub-border)] text-[11px] font-mono font-semibold text-[var(--hub-text)]">
                        {entry.tag}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--hub-text-muted)]">
                        {entry.actor}
                      </span>
                    </div>

                    <time
                      dateTime={entry.timestamp}
                      className="text-[11px] font-mono tabular-nums text-[var(--hub-text-muted)]"
                    >
                      {formatDateTime(entry.timestamp, lang)}
                    </time>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[var(--hub-text)] break-words">
                      {entry.title}
                    </h3>
                    <p className="text-xs text-[var(--hub-text-muted)] break-words">
                      {entry.subtitle}
                    </p>
                  </div>

                  {snap && (
                    <div className="pt-2 border-t border-[var(--hub-border)] space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            data-testid="compare-snapshot-btn"
                            onClick={() =>
                              setExpandedDiffId((prev) => (prev === snap.id ? null : snap.id))
                            }
                            className="px-2.5 py-1 rounded-lg border border-[var(--hub-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {isDiffOpen
                                ? L("Hide Diff", "إخفاء الفروق", lang)
                                : L("Compare with Current", "مقارنة بالحالي", lang)}
                            </span>
                          </button>

                          {!isConfirmingRestore ? (
                            <button
                              type="button"
                              data-testid="restore-snapshot-btn"
                              onClick={() => setConfirmRestoreId(snap.id)}
                              className="px-2.5 py-1 rounded-lg border border-emerald-500/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 hover:bg-emerald-500/10 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              <span>{L("Restore Version", "استعادة الإصدار", lang)}</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                data-testid="confirm-restore-snapshot-btn"
                                onClick={() => handleRestoreSnapshot(snap)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" aria-hidden="true" />
                                <span>{L("Confirm Restore", "تأكيد الاستعادة", lang)}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreId(null)}
                                className="px-2.5 py-1 rounded-lg border border-[var(--hub-border)] text-xs cursor-pointer"
                              >
                                {L("Cancel", "إلغاء", lang)}
                              </button>
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={publishingTagId === snap.id}
                            onClick={() => handlePublishTagToGitHub(snap.versionTag, snap.label, snap.id)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--hub-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--hub-secondary)] text-[var(--hub-secondary)] cursor-pointer"
                          >
                            <Rocket className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {publishingTagId === snap.id
                                ? L("Publishing...", "جارٍ النشر...", lang)
                                : L("Push to GitHub Releases", "نشر إلى GitHub", lang)}
                            </span>
                          </button>
                        </div>

                        <button
                          type="button"
                          data-testid="delete-snapshot-btn"
                          onClick={() => handleDeleteSnapshot(snap.id)}
                          aria-label={L(`Delete checkpoint ${snap.versionTag}`, `حذف نقطة الحفظ ${snap.versionTag}`, lang)}
                          className="px-2 py-1 rounded-lg border border-red-500/30 text-xs text-red-600 dark:text-red-400 inline-flex items-center gap-1 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>{L("Delete", "حذف", lang)}</span>
                        </button>
                      </div>

                      {isDiffOpen && (
                        <ul
                          data-testid="snapshot-diff-list"
                          className="rounded-lg border border-[var(--hub-border)] hub-subtle px-3 py-2.5 space-y-1 text-xs font-mono"
                        >
                          {diffs.map((line, i) => (
                            <li key={i} className="text-[var(--hub-text-muted)]">
                              • {line}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {(entry.externalHref || entry.href) && (
                    <div className="pt-1.5">
                      {entry.externalHref ? (
                        <a
                          href={entry.externalHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[var(--hub-secondary)] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{L("Open on GitHub", "عرض على GitHub", lang)}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : entry.href ? (
                        <a
                          href={entry.href}
                          className="text-xs font-semibold text-[var(--hub-secondary)] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{L("View Published Item", "عرض العنصر المنشور", lang)}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
};
