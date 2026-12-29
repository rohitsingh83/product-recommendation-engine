import { useEffect, useMemo, useState } from "react";
import { Drawing } from "../../drawing/Drawing";
import { useApi } from "../../lib/api";
import { count, plural } from "../../lib/format";
import type { Hnsw, Item } from "../../lib/types";
import { useLabItem } from "../../lib/useDefaults";
import { ItemRow } from "../../parts/ItemCard";
import { ItemSearch } from "../../parts/ItemSearch";
import { Loading, Problem } from "../../parts/Status";
import { Layers } from "./Layers";

export function Neighbours() {
  const { item, pick, error: noItem, retry: again } = useLabItem();
  const { data, error, retry } = useApi<Hnsw>(item ? `lab/hnsw?item=${encodeURIComponent(item.id)}` : null);
  const problem = noItem ?? error;
  return (
    <>
      <h2>How to find similar products fast</h2>
      <p>
        To find products like this one, the shop could compare it with every product. In a very large shop that is slow. Instead, products are linked
        to their neighbours in layers, like motorways above streets. The search starts on the top layer, takes the link that gets
        closest, and drops down a layer when no link is better.
      </p>
      {item && <Target item={item} pick={pick} />}
      {problem && <Problem text={problem} retry={noItem ? again : retry} />}
      {!data && !problem && <Loading what="the map" />}
      {data && <Walk key={data.target.id} map={data} />}
    </>
  );
}

const Target = ({ item, pick }: { item: Item; pick: (item: Item) => void }) => (
  <div className="lab-pick">
    <Drawing item={item} decorative />
    <p>Looking for products like <strong>{item.title}</strong></p>
    <ItemSearch label="Choose another product" placeholder="Try clock or heart" onPick={pick} />
  </div>
);

function Walk({ map }: { map: Hnsw }) {
  const last = map.steps.length - 1;
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const titles = useMemo(() => new Map(map.layers.flatMap((l) => l.nodes.map((n) => [n.id, n.title] as const))), [map]);
  useEffect(() => {
    if (!playing) return;
    if (at >= last) return setPlaying(false);
    const t = setTimeout(() => setAt(at + 1), 900);
    return () => clearTimeout(t);
  }, [playing, at, last]);

  const step = map.steps[at];
  if (!step) return <p>The search had no steps to show. Choose another product.</p>;
  const done = at === last;
  const checked = done ? map.compared : Math.min(map.compared, new Set(map.steps.slice(0, at + 1).flatMap((s) => [s.at, ...s.looked_at])).size);
  const name = (id: string) => titles.get(id) ?? map.found.find((f) => f.id === id)?.title ?? `product ${id}`;
  const go = (n: number) => { setPlaying(false); setAt(Math.min(last, Math.max(0, n))); };
  const layer = map.layers.findIndex((l) => l.level === step.level);

  return (
    <div className="walk">
      <div className="walk-map">
        <Layers map={map} at={at} />
        <ul className="key">
          <li><i className="key-here" />Standing here</li>
          <li><i className="key-look" />Being compared</li>
          <li><i className="key-seen" />Compared before</li>
          <li><i className="key-goal" />The product</li>
        </ul>
      </div>
      <div className="walk-side">
        <div className="walk-buttons">
          <button className="button" onClick={() => { if (done) setAt(0); setPlaying(!playing); }}>{playing ? "Pause" : done ? "Play again" : "Play"}</button>
          <button className="button quiet" disabled={at === 0} onClick={() => go(at - 1)}>Back</button>
          <button className="button quiet" disabled={done} onClick={() => go(at + 1)}>Next</button>
        </div>
        <label className="slider">
          <span className="slider-label">Step {at + 1} of {map.steps.length}</span>
          <input type="range" min={0} max={last} value={at} onChange={(e) => go(Number(e.target.value))} />
        </label>
        <div className="walk-text" aria-live={playing ? "off" : "polite"}>
          <p><strong>{layer === 0 ? "Top layer" : layer === map.layers.length - 1 ? "Bottom layer, every product" : `Layer ${layer + 1} from the top`}</strong></p>
          <p>Standing at {name(step.at)}. {step.looked_at.length ? `Comparing ${plural(step.looked_at.length, "linked product")}.` : "Nothing new to compare from here."}</p>
          <p>Closest so far: {name(step.best)}.</p>
        </div>
        <p className="walk-count"><strong>{count(checked)}</strong> of {count(map.total)} products compared</p>
        <div className="meter" aria-hidden="true"><i style={{ width: `${Math.min(100, (checked / map.total) * 100)}%` }} /></div>
        {done && (
          <>
            <h3>Found</h3>
            <ul className="rows tight">{map.found.map((f) => <li key={f.id}><ItemRow item={f} /></li>)}</ul>
          </>
        )}
      </div>
    </div>
  );
}
