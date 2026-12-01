import { doc, getDoc, setDoc, collection, getDocs } from "firebase/firestore";
import { firestoreDb } from "./firebaseClient";

const HUB_DATASETS_COLLECTION = "hub_datasets";

export function sanitizeDatasetKey(path: string): string {
  return path.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 100);
}

export async function fetchDatasetFromFirestore<T>(datasetPath: string): Promise<T | null> {
  try {
    const docKey = sanitizeDatasetKey(datasetPath);
    const snap = await getDoc(doc(firestoreDb, HUB_DATASETS_COLLECTION, docKey));
    if (snap.exists()) {
      const data = snap.data();
      if (data && "payload" in data) {
        return data.payload as T;
      }
    }
  } catch {
    // Ignore offline or restricted errors
  }
  return null;
}

export async function saveDatasetToFirestore(datasetPath: string, payload: unknown): Promise<void> {
  try {
    const docKey = sanitizeDatasetKey(datasetPath);
    await setDoc(doc(firestoreDb, HUB_DATASETS_COLLECTION, docKey), {
      datasetPath,
      payload,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Ignore offline or restricted errors
  }
}

export async function fetchAllDatasetsFromFirestore(): Promise<Record<string, unknown>> {
  const result: Record<string, unknown> = {};
  try {
    const snap = await getDocs(collection(firestoreDb, HUB_DATASETS_COLLECTION));
    for (const d of snap.docs) {
      const data = d.data();
      if (data && typeof data.datasetPath === "string" && data.payload !== undefined) {
        result[data.datasetPath] = data.payload;
      }
    }
  } catch {
    // Ignore
  }
  return result;
}
