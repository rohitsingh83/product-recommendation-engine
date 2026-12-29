import { memo, useMemo } from "react";
import type { Hnsw } from "../../lib/types";

const W = 900;
const GAP = 40;
const SLANT = 130;
const PLANE = W - SLANT - 20;
const DEEP = 190;

type Layer = Hnsw["layers"][number];
type Spot = [number, number];

const top = (i: number) => 14 + i * (DEEP + GAP);
const project = (x: number, y: number, i: number): Spot => [10 + (1 - y) * SLANT + (0.02 + x * 0.96) * PLANE, top(i) + (0.05 + y * 0.9) * DEEP];
const line = ([x1, y1]: Spot, [x2, y2]: Spot) => `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;

const Plane = memo(function Plane({ layer, index }: { layer: Layer; index: number }) {
  const spots = layer.nodes.map((n) => project(n.x, n.y, index));
  const y = top(index);
  return (
    <g>
      <path d={`M${10 + SLANT} ${y}H${W - 10}L${W - 10 - SLANT} ${y + DEEP}H10Z`} className="plane" />
      <path d={layer.edges.map(([a, b]) => line(spots[a], spots[b])).join("")} className={layer.level ? "links" : "links many"} />
      {spots.map(([x, y2], i) => <circle key={i} cx={x} cy={y2} r={index === 0 ? 5 : 3.6} className="node" />)}
    </g>
  );
});

/** The layers, stacked with the emptiest on top, and the walk so far drawn over them. */
export function Layers({ map, at }: { map: Hnsw; at: number }) {
  const where = useMemo(() => {
    const spots = new Map<string, Spot>();
    map.layers.forEach((l, i) => l.nodes.forEach((n) => spots.set(`${l.level} ${n.id}`, project(n.x, n.y, i))));
    return spots;
  }, [map]);
  const step = map.steps[at];
  const spot = (level: number, id: string) => where.get(`${level} ${id}`);
  const walked = map.steps.slice(0, at + 1);
  const here = spot(step.level, step.at);
  const bottom = map.layers.at(-1)!;
  const goal = spot(bottom.level, map.target.id);

  const path = walked.slice(1).map((s, i) => {
    const from = spot(walked[i].level, walked[i].at);
    const land = spot(s.level, walked[i].at);
    const to = spot(s.level, s.at);
    if (!from || !to) return "";
    return s.level !== walked[i].level && land ? line(from, land) + line(land, to) : line(from, to);
  }).join("");
  const seen = new Set(walked.slice(0, -1).flatMap((s) => [s.at, ...s.looked_at].map((id) => `${s.level} ${id}`)));

  return (
    <svg className="layers" viewBox={`0 0 ${W} ${top(map.layers.length) - GAP + 14}`} role="img" aria-label={`Map of ${map.layers.length} layers. The text beside it describes each step.`}>
      {map.layers.map((l, i) => <Plane key={l.level} layer={l} index={i} />)}
      {[...seen].map((key) => { const s = where.get(key); return s && <circle key={key} cx={s[0]} cy={s[1]} r="5" className="node seen" />; })}
      <path d={path} className="walked" />
      {here && step.looked_at.map((id) => { const s = spot(step.level, id); return s && <path key={id} d={line(here, s)} className="looking" />; })}
      {step.looked_at.map((id) => { const s = spot(step.level, id); return s && <circle key={id} cx={s[0]} cy={s[1]} r="6.5" className="node look" />; })}
      {goal && <circle cx={goal[0]} cy={goal[1]} r="13" className="goal" />}
      {here && <circle cx={here[0]} cy={here[1]} r="9" className="node here" />}
    </svg>
  );
}
