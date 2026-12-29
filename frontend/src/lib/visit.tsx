import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { call, message, useDebounced } from "./api";
import type { Item, Recommendation, Shopper, ShopEvent } from "./types";

type Visit = {
  shopper: Shopper | null;
  events: ShopEvent[];
  /** every product touched in this visit, so it can be drawn again */
  seen: Record<string, Item>;
  basket: Item[];
  variety: number;
  explore: number;
};

const FRESH: Visit = { shopper: null, events: [], seen: {}, basket: [], variety: 0.3, explore: 0.1 };
const KEY = "pasand-visit";
const SHOWN = "pasand-shown";
const MOST_SHOWN = 1200;

function read<T>(key: string, otherwise: T): T {
  try {
    const saved = sessionStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : otherwise;
  } catch {
    return otherwise;
  }
}

function write(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: the visit lasts until reload */ }
}

function useVisitState() {
  const [visit, setVisit] = useState<Visit>(() => ({ ...FRESH, ...read<Partial<Visit>>(KEY, {}) }));
  const shown = useRef<string[]>(read(SHOWN, []));
  const lastWall = useRef<Recommendation | undefined>(undefined);
  useEffect(() => write(KEY, visit), [visit]);

  const forget = useCallback(() => {
    shown.current = [];
    write(SHOWN, []);
  }, []);

  const actions = useMemo(() => {
    const record = (event: ShopEvent["event"], items: Item[]) => (v: Visit): Visit => ({
      ...v,
      events: [...v.events, ...items.map((i) => ({ item: i.id, event }))],
      seen: { ...v.seen, ...Object.fromEntries(items.map((i) => [i.id, i])) },
    });
    return {
      choose(shopper: Shopper | null) {
        forget();
        setVisit((v) => ({ ...FRESH, variety: v.variety, explore: v.explore, shopper }));
      },
      reset() {
        forget();
        setVisit(FRESH);
      },
      view(item: Item) {
        setVisit((v) => {
          const last = v.events.at(-1);
          return last?.item === item.id ? v : record("view", [item])(v);
        });
      },
      add(items: Item[]) {
        setVisit((v) => {
          const fresh = items.filter((i) => !v.basket.some((b) => b.id === i.id));
          return fresh.length ? { ...record("cart", fresh)(v), basket: [...v.basket, ...fresh] } : v;
        });
      },
      remove: (id: string) => setVisit((v) => ({ ...v, basket: v.basket.filter((b) => b.id !== id) })),
      buy(items: Item[]) {
        const bought = new Set(items.map((i) => i.id));
        setVisit((v) => ({ ...record("purchase", items)(v), basket: v.basket.filter((b) => !bought.has(b.id)) }));
      },
      tune: (change: { variety?: number; explore?: number }) => setVisit((v) => ({ ...v, ...change })),
      noteShown(ids: string[]) {
        shown.current = [...shown.current, ...ids].slice(-MOST_SHOWN);
        write(SHOWN, shown.current);
      },
    };
  }, [forget]);

  return useMemo(() => ({ ...visit, ...actions, shown, lastWall }), [visit, actions]);
}

const Context = createContext<ReturnType<typeof useVisitState> | null>(null);

export const VisitProvider = ({ children }: { children: ReactNode }) => (
  <Context.Provider value={useVisitState()}>{children}</Context.Provider>
);

export function useVisit() {
  const visit = useContext(Context);
  if (!visit) throw new Error("useVisit needs a VisitProvider");
  return visit;
}

/** Recommendations for the visit as it stands. The last answer stays on screen while a new one loads. */
export function useRecommendations(place: "home" | "basket", k: number) {
  const { shopper, events, basket, variety, explore, shown, lastWall, noteShown } = useVisit();
  const shopperId = shopper?.id;
  const basketIds = place === "basket" ? basket.map((b) => b.id).join(" ") : "";
  const settledVariety = useDebounced(variety, 250);
  const settledExplore = useDebounced(explore, 250);
  const [data, setData] = useState(place === "home" ? lastWall.current : undefined);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (place === "basket" && !basketIds) return;
    const abort = new AbortController();
    setLoading(true);
    const body = {
      ...(shopperId ? { shopper: shopperId } : {}),
      events, shown: shown.current, basket: basketIds ? basketIds.split(" ") : [], place, k,
      explore: settledExplore, variety: settledVariety,
    };
    call<Recommendation>("recommend", body, abort.signal).then(
      (answer) => {
        noteShown(answer.items.map((i) => i.id));
        if (place === "home") lastWall.current = answer;
        setData(answer);
        setError("");
        setLoading(false);
      },
      (e) => {
        if (abort.signal.aborted) return;
        setError(message(e));
        setLoading(false);
      },
    );
    return () => abort.abort();
  }, [place, k, shopperId, events, basketIds, settledVariety, settledExplore, attempt, noteShown, shown, lastWall]);

  return { data, error, loading, retry: () => setAttempt((n) => n + 1) };
}
