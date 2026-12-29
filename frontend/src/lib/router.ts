import { useSyncExternalStore } from "react";

const subscribe = (f: () => void) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};

/** "#/lab/try" becomes ["lab", "try"]. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return hash.replace(/^#\/?/, "").split("/").filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
}

export const itemLink = (id: string) => `#/item/${encodeURIComponent(id)}`;
