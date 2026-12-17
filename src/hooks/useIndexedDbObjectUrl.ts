import { useEffect, useState } from "react";
import { resolveMediaObjectUrl } from "../services/mediaLibraryService";

export function useIndexedDbObjectUrl(url?: string | null): { resolvedUrl: string | null } {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!url || !url.startsWith("idb://")) {
      setResolvedUrl(null);
      return;
    }
    const assetId = url.slice("idb://".length);
    resolveMediaObjectUrl(assetId)
      .then((objUrl) => {
        if (!cancelled) {
          setResolvedUrl(objUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedUrl(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  return { resolvedUrl };
}
