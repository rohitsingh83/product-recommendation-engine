import { useState } from "react";
import { useApi } from "./api";
import type { Item, Shopper } from "./types";
import { useVisit } from "./visit";

/** The product the Lab starts with: the last one opened, or else the first mug in the shop. */
export function useLabItem() {
  const { events, seen } = useVisit();
  const last = events.at(-1);
  const [picked, pick] = useState<Item | undefined>(last && seen[last.item]);
  const { data, error, retry } = useApi<Item[]>(picked ? null : "search?q=mug&limit=1");
  return { item: picked ?? data?.[0], pick, error, retry };
}

export function useLabShopper() {
  const { shopper } = useVisit();
  const [picked, pick] = useState<Shopper | null>(shopper);
  const { data, error, retry } = useApi<Shopper[]>(picked ? null : "shoppers");
  return { shopper: picked ?? data?.[0], pick, error, retry };
}
