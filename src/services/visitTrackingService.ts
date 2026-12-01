import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { firestoreDb, handleFirestoreError, OperationType } from "./firebaseClient";
import {
  loadVisitStore,
  mergeVisitEventsIntoStore,
  saveVisitStore,
  type VisitEventRecord,
  type VisitInsightsStore,
  type VisitorBrowserType,
  type VisitorDeviceType,
} from "../utils/visitInsights";
import type { Lang } from "../types/hub";

const VISIT_EVENTS_COLLECTION = "visit_events";
const BROADCAST_CHANNEL_NAME = "abdo_hub_cross_browser_visits_v1";
const MIN_TELEMETRY_TIMESTAMP = Timestamp.fromDate(new Date("2020-01-01T00:00:00Z"));

function buildRecentVisitsQuery(maxItems = 250) {
  return query(
    collection(firestoreDb, VISIT_EVENTS_COLLECTION),
    where("createdAt", ">", MIN_TELEMETRY_TIMESTAMP),
    orderBy("createdAt", "desc"),
    limit(Math.min(250, Math.max(1, maxItems)))
  );
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  return cleaned || `vis-${Date.now().toString(36)}`;
}

function buildFirestoreVisitPayload(event: VisitEventRecord) {
  const cleanId = sanitizeId(event.id);
  const cleanSession = sanitizeId(event.sessionId);
  const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(event.dateKey)
    ? event.dateKey
    : new Date().toISOString().slice(0, 10);

  const payload: Record<string, unknown> = {
    id: cleanId,
    path: (event.path || "#(id?1000)").slice(0, 200),
    section: (event.section || "home").slice(0, 40),
    title: (event.title || event.path || "Visit").slice(0, 200),
    timestamp: (event.timestamp || new Date().toISOString()).slice(0, 40),
    dateKey,
    device: (["mobile", "tablet", "desktop"].includes(event.device)
      ? event.device
      : "desktop") as VisitorDeviceType,
    browser: (["Chrome", "Firefox", "Safari", "Edge", "Opera", "Other"].includes(event.browser)
      ? event.browser
      : "Other") as VisitorBrowserType,
    referrerHost: (event.referrerHost || "direct").slice(0, 160),
    lang: (event.lang === "ar" ? "ar" : "en") as Lang,
    sessionId: cleanSession,
    createdAt: serverTimestamp(),
  };

  if (event.targetId) {
    payload.targetId = event.targetId.slice(0, 120);
  }
  if (event.referrerUrl) {
    payload.referrerUrl = event.referrerUrl.slice(0, 320);
  }
  if (event.utmSource) {
    payload.utmSource = event.utmSource.slice(0, 80);
  }

  return { docId: cleanId, payload };
}

function mapDocToVisitEvent(raw: Record<string, unknown>, fallbackId: string): VisitEventRecord | null {
  if (typeof raw.section !== "string" || typeof raw.dateKey !== "string") return null;
  const timestamp =
    typeof raw.timestamp === "string" && raw.timestamp.length >= 10
      ? raw.timestamp
      : new Date().toISOString();
  return {
    id: typeof raw.id === "string" ? raw.id : fallbackId,
    path: typeof raw.path === "string" ? raw.path : "#(id?1000)",
    section: raw.section,
    targetId: typeof raw.targetId === "string" ? raw.targetId : undefined,
    title: typeof raw.title === "string" ? raw.title : raw.section,
    timestamp,
    dateKey: raw.dateKey,
    device:
      raw.device === "mobile" || raw.device === "tablet" || raw.device === "desktop"
        ? raw.device
        : "desktop",
    browser:
      raw.browser === "Chrome" ||
      raw.browser === "Firefox" ||
      raw.browser === "Safari" ||
      raw.browser === "Edge" ||
      raw.browser === "Opera" ||
      raw.browser === "Other"
        ? raw.browser
        : "Other",
    referrerHost: typeof raw.referrerHost === "string" ? raw.referrerHost : "direct",
    referrerUrl: typeof raw.referrerUrl === "string" ? raw.referrerUrl : undefined,
    utmSource: typeof raw.utmSource === "string" ? raw.utmSource : undefined,
    lang: raw.lang === "ar" ? "ar" : "en",
    sessionId: typeof raw.sessionId === "string" ? raw.sessionId : "anon",
  };
}

export function broadcastVisitEventLocally(event: VisitEventRecord): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    ch.postMessage({ type: "visit_event", event });
    ch.close();
  } catch {
    // Ignore restricted channel errors
  }
}

export async function publishVisitEventToFirestore(event: VisitEventRecord): Promise<void> {
  if (typeof window === "undefined") return;
  broadcastVisitEventLocally(event);

  const { docId, payload } = buildFirestoreVisitPayload(event);
  const path = `${VISIT_EVENTS_COLLECTION}/${docId}`;
  try {
    await setDoc(doc(firestoreDb, VISIT_EVENTS_COLLECTION, docId), payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/permission|insufficient/i.test(message)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    // Offline / network transient errors stay silently buffered in localStorage
  }
}

export async function fetchCrossBrowserVisitsSnapshot(): Promise<VisitInsightsStore> {
  const localCurrent = loadVisitStore();
  if (typeof window === "undefined") return localCurrent;

  const q = buildRecentVisitsQuery(250);
  try {
    const snap = await getDocs(q);
    const remoteEvents: VisitEventRecord[] = [];
    snap.forEach((docSnap) => {
      const mapped = mapDocToVisitEvent(docSnap.data() as Record<string, unknown>, docSnap.id);
      if (mapped) remoteEvents.push(mapped);
    });
    const merged = mergeVisitEventsIntoStore(localCurrent, remoteEvents);
    saveVisitStore(merged);
    return merged;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/permission|insufficient/i.test(message)) {
      handleFirestoreError(error, OperationType.LIST, VISIT_EVENTS_COLLECTION);
    }
    return localCurrent;
  }
}

export function subscribeToCrossBrowserVisits(
  onStoreUpdated: (store: VisitInsightsStore) => void,
  onStatusChange?: (status: "synced" | "connecting" | "offline") => void
): () => void {
  if (typeof window === "undefined") return () => {};
  onStatusChange?.("connecting");

  let unsubFirestore: Unsubscribe = () => {};
  try {
    const q = buildRecentVisitsQuery(250);
    unsubFirestore = onSnapshot(
      q,
      (snap) => {
        const remoteEvents: VisitEventRecord[] = [];
        snap.forEach((docSnap) => {
          const mapped = mapDocToVisitEvent(docSnap.data() as Record<string, unknown>, docSnap.id);
          if (mapped) remoteEvents.push(mapped);
        });
        const merged = mergeVisitEventsIntoStore(loadVisitStore(), remoteEvents);
        saveVisitStore(merged);
        onStatusChange?.("synced");
        onStoreUpdated(merged);
      },
      (error) => {
        const message = error instanceof Error ? error.message : String(error);
        if (/permission|insufficient/i.test(message)) {
          handleFirestoreError(error, OperationType.GET, VISIT_EVENTS_COLLECTION);
        }
        onStatusChange?.("offline");
      }
    );
  } catch {
    onStatusChange?.("offline");
  }

  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      ch.onmessage = (msg) => {
        const data = msg?.data as { type?: string; event?: VisitEventRecord } | undefined;
        if (data?.type === "visit_event" && data.event) {
          const merged = mergeVisitEventsIntoStore(loadVisitStore(), [data.event]);
          saveVisitStore(merged);
          onStoreUpdated(merged);
        }
      };
    } catch {
      ch = null;
    }
  }

  return () => {
    unsubFirestore();
    ch?.close();
  };
}

export async function clearRemoteVisitsIfAuthorized(): Promise<number> {
  if (typeof window === "undefined") return 0;
  try {
    const q = buildRecentVisitsQuery(100);
    const snap = await getDocs(q);
    let deleted = 0;
    for (const d of snap.docs) {
      await deleteDoc(doc(firestoreDb, VISIT_EVENTS_COLLECTION, d.id));
      deleted += 1;
    }
    return deleted;
  } catch {
    // Non-Firebase-signed admin clears local cutoff cleanly without crashing
    return 0;
  }
}
