import { saveDatasetToFirestore, fetchDatasetFromFirestore } from "./hubSyncService";

export interface DatasetSyncItem {
  id: string;
  path: string;
  nameEn: string;
  nameAr: string;
  category: "settings" | "content" | "media" | "forms";
  itemCount: number;
  status: "synced" | "local_only" | "uploading" | "error";
  lastSyncedAt?: string;
  error?: string;
}

export const MONITORED_DATASETS = [
  { path: "./data/settings/website.json", nameEn: "Website Settings", nameAr: "إعدادات الموقع", category: "settings" as const },
  { path: "./data/settings/profile.json", nameEn: "Profile & Bio", nameAr: "الملف الشخصي والسيرة", category: "settings" as const },
  { path: "./data/settings/github-sync.json", nameEn: "GitHub Sync Settings", nameAr: "إعدادات مزامنة GitHub", category: "settings" as const },
  { path: "./data/journal/articles.json", nameEn: "Journal Articles", nameAr: "مقالات المدونة", category: "content" as const },
  { path: "./data/journal/issues.json", nameEn: "Journal Issues & PDFs", nameAr: "أعداد المدونة وملفات PDF", category: "content" as const },
  { path: "./data/projects/projects.json", nameEn: "Projects & Portfolio", nameAr: "المشاريع والأعمال", category: "content" as const },
  { path: "./data/knowledge/entries.json", nameEn: "Knowledge Base", nameAr: "قاعدة المعرفة", category: "content" as const },
  { path: "./data/experience/experience.json", nameEn: "Experience & CV", nameAr: "الخبرات والسيرة الذاتية", category: "content" as const },
  { path: "./data/library/assets.json", nameEn: "Media Assets Library", nameAr: "مكتبة الوسائط", category: "media" as const },
  { path: "custom_pages", nameEn: "Custom Pages", nameAr: "الصفحات المخصصة", category: "content" as const },
  { path: "survey_forms", nameEn: "Survey Forms", nameAr: "استمارات الاستطلاع", category: "forms" as const },
];

export async function checkAllDatasetsSyncStatus(
  getLocalPayload: (path: string) => unknown
): Promise<DatasetSyncItem[]> {
  const results: DatasetSyncItem[] = [];

  for (const meta of MONITORED_DATASETS) {
    let payload: unknown = null;
    let itemCount = 0;
    try {
      payload = getLocalPayload(meta.path);
      if (Array.isArray(payload)) {
        itemCount = payload.length;
      } else if (payload && typeof payload === "object") {
        if ("items" in payload && Array.isArray((payload as any).items)) {
          itemCount = (payload as any).items.length;
        } else if ("articles" in payload && Array.isArray((payload as any).articles)) {
          itemCount = (payload as any).articles.length;
        } else if ("issues" in payload && Array.isArray((payload as any).issues)) {
          itemCount = (payload as any).issues.length;
        } else {
          itemCount = Object.keys(payload).length;
        }
      }
    } catch {
      // ignore
    }

    // Check Firestore
    let cloudPayload: unknown = null;
    let isSynced = false;
    try {
      cloudPayload = await fetchDatasetFromFirestore(meta.path);
      if (cloudPayload !== null && cloudPayload !== undefined) {
        isSynced = true;
      }
    } catch {
      // ignore
    }

    results.push({
      id: meta.path,
      path: meta.path,
      nameEn: meta.nameEn,
      nameAr: meta.nameAr,
      category: meta.category,
      itemCount,
      status: isSynced ? "synced" : "local_only",
    });
  }

  return results;
}

export async function uploadDatasetToCloud(
  path: string,
  payload: unknown,
  onProgress?: (pct: number) => void
): Promise<void> {
  onProgress?.(30);
  await saveDatasetToFirestore(path, payload);
  onProgress?.(100);
}
