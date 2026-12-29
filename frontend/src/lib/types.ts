export type Item = {
  id: string; title: string; price: number; kind: string; pattern: string; colours: string[]; sold: number;
};
export type Reason = {
  type: "together" | "similar" | "taste" | "trending" | "explore" | "popular"; seed?: Item; text: string;
};
export type Pick = Item & { score: number; reason: Reason; sources: string[]; explored: boolean; rank_before: number };
export type Trace = {
  sources: { name: string; found: number; kept: number }[];
  merged: number; ranked: number; set_aside: number;
  ms: { find: number; rank: number; arrange: number };
};
export type Recommendation = { items: Pick[]; trace: Trace };
export type ShopEvent = { item: string; event: "view" | "cart" | "purchase" };
export type Info = { shoppers: number; items: number; orders: number; lines: number; from: string; to: string };
export type Shopper = {
  id: string; country: string; orders: number; spent: number; first: string; last: string; likes: string[]; favourites: Item[];
};
export type ShopperDetail = Shopper & { history: { date: string; total: number; items: Item[]; more: number }[] };
export type Letter = { subject: string; seed: Item; seed_date: string; items: Pick[] };
export type ItemDetail = {
  item: Item; buyers: number; months: { month: string; sold: number }[]; similar: Pick[];
  together: { item: Item; orders: number; share: number; lift: number }[];
  bundle: { items: Item[]; orders: number; lift: number } | null;
};
export type NewItem = { item: Item; similar: Item[]; shoppers: { shopper: Shopper; score: number; because: Item }[] };
export type Hnsw = {
  layers: { level: number; nodes: { id: string; title: string; x: number; y: number }[]; edges: [number, number][] }[];
  steps: { level: number; at: string; looked_at: string[]; best: string }[];
  found: Item[]; target: Item; compared: number; total: number;
};
export type Bandit = {
  checkpoints: number[];
  runs: number;
  policies: { name: "greedy" | "epsilon" | "thompson"; clicks: number[]; shown: number[][] }[];
  best: number[];
};
export type Tree = { features: { name: string; label: string; value: number; effect: number }[]; base: number; score: number };
export type Method = {
  name: string; label: string; ours: boolean; recall: number; ndcg: number; map: number; precision: number;
  hit: number; coverage: number; variety: number;
};
export type Results = {
  window: { from: string; to: string }; shoppers: number; k: number; methods: Method[];
  ann: { ef: number; recall: number; us: number; compared: number }[]; exact_us: number;
  basket: { shoppers: number; methods: Method[] };
  cold: { shoppers: number; methods: Method[] };
  items: number;
  latency: { p50: number; p95: number };
};
