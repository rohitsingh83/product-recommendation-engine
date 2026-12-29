import { useState } from "react";
import { count, percent } from "../lib/format";
import type { Results } from "../lib/types";
import { useWidth } from "./useWidth";

const HEIGHT = 300;
const EDGE = { left: 56, right: 22, top: 30, bottom: 46 };
const NICE = [1, 2, 5].flatMap((m) => [0, 1, 2, 3, 4, 5, 6].map((p) => m * 10 ** p)).sort((a, b) => a - b);

/** Share of true neighbours found against the work done, on a log scale. */
export function SpeedChart({ points, all }: { points: Results["ann"]; all: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState(Math.floor(points.length / 2));
  if (!points.length) return <p>No speed test is recorded.</p>;
  const work = [...points.map((p) => p.compared), all];
  const from = Math.log(Math.min(...work) * 0.8);
  const to = Math.log(Math.max(...work) * 1.25);
  const low = Math.min(0.9, Math.floor(Math.min(...points.map((p) => p.recall)) * 10) / 10);
  const px = (n: number) => EDGE.left + ((Math.log(n) - from) / (to - from)) * (width - EDGE.left - EDGE.right);
  const py = (r: number) => HEIGHT - EDGE.bottom - ((r - low) / (1 - low)) * (HEIGHT - EDGE.top - EDGE.bottom);
  const marks = NICE.filter((n) => Math.log(n) > from && Math.log(n) < to).filter((_, i, all) => all.length < 6 || width > 600 || i % 2 === 0);
  const point = points[at];
  return (
    <div className="speed">
      <div ref={ref} className="chart">
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label="Accuracy rises as the search compares more products. The table below has the numbers.">
            <text x={0} y={14}>True neighbours found</text>
            {[0, 0.5, 1].map((t) => low + t * (1 - low)).map((r) => (
              <g key={r}><line x1={EDGE.left} x2={width - EDGE.right} y1={py(r)} y2={py(r)} className="grid" /><text x={EDGE.left - 8} y={py(r) + 5} textAnchor="end">{percent(r)}</text></g>
            ))}
            {marks.map((m) => <text key={m} x={px(m)} y={HEIGHT - 26} textAnchor="middle">{count(m)}</text>)}
            <text x={width - EDGE.right} y={HEIGHT - 6} textAnchor="end">Products compared per search</text>
            <line x1={px(all)} x2={px(all)} y1={EDGE.top} y2={HEIGHT - EDGE.bottom} className="cursor" />
            <text x={px(all) - 8} y={HEIGHT - EDGE.bottom - 10} textAnchor="end">Compare with every product</text>
            <g className="line-greedy">
              <path className="line" d={"M" + points.map((p) => `${px(p.compared)} ${py(p.recall)}`).join("L")} />
              {points.map((p, i) => (
                <g key={p.ef} onPointerEnter={() => setAt(i)}>
                  <circle cx={px(p.compared)} cy={py(p.recall)} r="18" fill="transparent" />
                  <circle cx={px(p.compared)} cy={py(p.recall)} r={i === at ? 8 : 5} className="dot" />
                </g>
              ))}
            </g>
          </svg>
        )}
      </div>
      <p>The large point: {percent(point.recall, 1)} found in {count(point.us)} microseconds, by comparing {plural(point.compared)}.</p>
      <details>
        <summary>All the points</summary>
        <div className="table-wrap">
          <table className="numbers">
            <thead><tr><th scope="col">Search width</th><th scope="col">Found</th><th scope="col">Microseconds</th><th scope="col">Compared</th></tr></thead>
            <tbody>{points.map((p, i) => <tr key={p.ef} onPointerEnter={() => setAt(i)}><th scope="row">{p.ef}</th><td>{percent(p.recall, 1)}</td><td>{count(p.us)}</td><td>{count(p.compared)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

const plural = (n: number) => `${count(n)} products`;
