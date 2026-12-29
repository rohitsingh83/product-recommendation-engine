import { useState } from "react";
import { count, date } from "../lib/format";
import { useWidth } from "./useWidth";

const HEIGHT = 150;
const BASE = 122;

/** Bars of units sold, one per month. */
export function MonthChart({ months }: { months: { month: string; sold: number }[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number>();
  if (!months.length) return <p>No monthly sales are recorded.</p>;
  const most = Math.max(1, ...months.map((m) => m.sold));
  const peak = months.findIndex((m) => m.sold === most);
  const step = width / months.length;
  const bar = Math.max(2, Math.min(24, step - 3));
  const focus = at ?? peak;
  const label = `${date(months[focus].month)}: ${count(months[focus].sold)}`;
  const x = Math.min(Math.max(step * (focus + 0.5), 46), width - 46);
  return (
    <div ref={ref} className="chart" onPointerLeave={() => setAt(undefined)}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={`Sales by month from ${date(months[0].month)} to ${date(months.at(-1)!.month)}. The best month was ${date(months[peak].month)} with ${count(most)} sold.`}>
          {months.map((m, i) => {
            const h = (m.sold / most) * (BASE - 24);
            return (
              <g key={m.month} onPointerEnter={() => setAt(i)}>
                <rect x={i * step} y={0} width={step} height={BASE} fill="transparent" />
                <rect x={i * step + (step - bar) / 2} y={BASE - h} width={bar} height={Math.max(h, 1)} rx={Math.min(3, h / 2)} className={i === focus ? "bar lit" : "bar"} />
              </g>
            );
          })}
          <line x1={0} x2={width} y1={BASE} y2={BASE} className="axis" />
          <text x={x} y={Math.max(12, BASE - (months[focus].sold / most) * (BASE - 24) - 7)} textAnchor="middle" className="strong">{label}</text>
          <text x={0} y={HEIGHT - 8}>{date(months[0].month)}</text>
          <text x={width} y={HEIGHT - 8} textAnchor="end">{date(months.at(-1)!.month)}</text>
        </svg>
      )}
    </div>
  );
}
