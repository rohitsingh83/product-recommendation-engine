import type { PointerEvent } from "react";
import { useWidth } from "./useWidth";

export type Series = { name: string; values: number[]; className: string };
type Props = {
  label: string; x: number[]; series: Series[]; at: number; onMove: (index: number) => void;
  xName: string; yName: string; format: (n: number) => string;
};

const HEIGHT = 300;
const EDGE = { left: 52, right: 26, top: 26, bottom: 44 };

export function ticks(most: number, wanted = 4) {
  const rough = most / wanted || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  return Array.from({ length: Math.floor(most / step + 1e-9) + 1 }, (_, i) => i * step);
}

/** Lines that share an x axis. The parent owns the marked position. */
export function LineChart({ label, x, series, at, onMove, xName, yName, format }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const mostX = x.at(-1) ?? 1;
  const mostY = Math.max(1, ...series.flatMap((s) => s.values));
  const px = (v: number) => EDGE.left + (v / mostX) * (width - EDGE.left - EDGE.right);
  const py = (v: number) => HEIGHT - EDGE.bottom - (v / mostY) * (HEIGHT - EDGE.top - EDGE.bottom);
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const left = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let near = 0;
    x.forEach((v, i) => { if (Math.abs(px(v) - left) < Math.abs(px(x[near]) - left)) near = i; });
    onMove(near);
  };
  return (
    <div ref={ref} className="chart">
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={label} onPointerMove={move}>
          <text x={0} y={12}>{yName}</text>
          {ticks(mostY).map((t) => (
            <g key={t}>
              <line x1={EDGE.left} x2={width - EDGE.right} y1={py(t)} y2={py(t)} className={t ? "grid" : "axis"} />
              <text x={EDGE.left - 8} y={py(t) + 5} textAnchor="end">{format(t)}</text>
            </g>
          ))}
          {ticks(mostX, width < 500 ? 3 : 5).map((t) => <text key={t} x={px(t)} y={HEIGHT - 24} textAnchor="middle">{format(t)}</text>)}
          <text x={width - EDGE.right} y={HEIGHT - 5} textAnchor="end">{xName}</text>
          <line x1={px(x[at])} x2={px(x[at])} y1={EDGE.top} y2={HEIGHT - EDGE.bottom} className="cursor" />
          {series.map((s) => (
            <g key={s.name} className={s.className}>
              <path d={`M${px(0)} ${py(0)}` + s.values.map((v, i) => `L${px(x[i]).toFixed(1)} ${py(v).toFixed(1)}`).join("")} className="line" />
              <circle cx={px(x[at])} cy={py(s.values[at])} r="5" className="dot" />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
