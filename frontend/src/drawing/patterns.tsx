import type { ReactNode } from "react";
import { CREAM, INK } from "./palette";

type Tile = { size: [number, number]; art: ReactNode; turn?: number; ground?: string };

const HEART = "M0 5C-7 0-6-5-3-5Q-1-5 0-3Q1-5 3-5C6-5 7 0 0 5Z";
const STAR = "M0-6L1.7-2H6L2.7.8L3.9 5L0 2.5L-3.9 5L-2.7.8L-6-2H-1.7Z";
const at = (x: number, y: number, s = 1, r = 0) => `translate(${x} ${y}) rotate(${r}) scale(${s})`;

const Bloom = ({ x, y, s = 1, petal, eye }: { x: number; y: number; s?: number; petal: string; eye: string }) => (
  <g transform={at(x, y, s)}>
    {[0, 72, 144, 216, 288].map((r) => <circle key={r} r="2.7" cy="-3.3" fill={petal} transform={`rotate(${r})`} />)}
    <circle r="1.9" fill={eye} />
  </g>
);

function unionJack(): Tile {
  return {
    size: [56, 36],
    ground: "#2F4F94",
    art: (
      <>
        <path d="M0 0L56 36M56 0L0 36" stroke={CREAM} strokeWidth="8" />
        <path d="M0 0L56 36M56 0L0 36" stroke="#D93A3A" strokeWidth="3" />
        <path d="M28 0V36M0 18H56" stroke={CREAM} strokeWidth="13" />
        <path d="M28 0V36M0 18H56" stroke="#D93A3A" strokeWidth="7" />
      </>
    ),
  };
}

/** a = ground colour, b = figure colour, tint = pale version of the ground */
function tile(name: string, a: string, b: string, tint: string): Tile | null {
  switch (name) {
    case "spots":
      return { size: [13, 13], art: <><circle cx="3.2" cy="3.2" r="2.3" fill={b} /><circle cx="9.7" cy="9.7" r="2.3" fill={b} /></> };
    case "bigspots":
      return { size: [24, 24], art: <><circle cx="6" cy="6" r="5" fill={b} /><circle cx="18" cy="18" r="5" fill={b} /></> };
    case "stripes":
      return { size: [14, 14], art: <rect width="6.5" height="14" fill={b} /> };
    case "flowers":
      return { size: [26, 26], art: <><Bloom x={7} y={7} petal={b} eye="#F2B632" /><Bloom x={20} y={20} s={0.8} petal={b} eye="#F2B632" /><path d="M18 5q3-3 6 0q-3 3-6 0M3 20q3-3 6 0q-3 3-6 0" fill="#4F8F5D" /></> };
    case "hearts":
      return { size: [20, 20], art: <><path d={HEART} transform={at(5.5, 5.5, 0.8)} fill={b} /><path d={HEART} transform={at(15.5, 15.5, 0.8)} fill={b} /></> };
    case "stars":
      return { size: [22, 22], art: <><path d={STAR} transform={at(6, 6, 0.8)} fill={b} /><path d={STAR} transform={at(17, 17, 0.6)} fill={b} /></> };
    case "check":
      return { size: [15, 15], art: <g fill={b} opacity=".6"><rect width="7.5" height="15" /><rect width="15" height="7.5" /></g> };
    case "flag":
      return unionJack();
    case "leopard":
      return {
        size: [26, 24],
        ground: "#E8B565",
        art: (
          <g stroke="#4A2F22" strokeWidth="2.6" fill="#B97A3A" strokeLinecap="round">
            <path d="M4 7q0-4 4-4M11 5q1 4-3 5" /><path d="M17 16q-1-4 3-5M24 14q1 5-4 5" /><path d="M5 18q3-2 4 1M18 4q3-1 3 1" />
          </g>
        ),
      };
    case "skulls":
      return {
        size: [26, 26],
        art: [[7, 7], [20, 20]].map(([x, y]) => (
          <g key={x} transform={at(x, y)}>
            <path d="M-5-1C-5-7 5-7 5-1Q5 1.5 3 2.5V5H-3V2.5Q-5 1.5-5-1Z" fill={b} />
            <path d="M-2.2-1h.1M2.2-1h.1" stroke={a === b ? INK : a} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        )),
      };
    case "birds":
      return {
        size: [30, 26],
        art: [[8, 8, 1], [22, 20, -1]].map(([x, y, f]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${f} 1)`}>
            <path d="M-7-3L-3 0Q-3-4 1-4Q3-7 5-4L7-3L5-2Q5 4 0 4Q-4 4-7-3Z" fill={b} />
            <path d="M-1-1Q1 2 3-1" stroke={a} strokeWidth="1" fill="none" />
          </g>
        )),
      };
    case "strawberries":
      return {
        size: [26, 26],
        ground: a === "#D93A3A" ? CREAM : a,
        art: [[7, 7], [20, 20]].map(([x, y]) => (
          <g key={x} transform={at(x, y)}>
            <path d="M0 6C-6 2-5-3-2.5-3H2.5C5-3 6 2 0 6Z" fill="#DE3F45" />
            <path d="M-3.5-3.5L0-1.5L3.5-3.5L0-5.5Z" fill="#4F8F5D" />
            <path d="M-1.5 1h.1M1.5 0h.1M0 3h.1" stroke={CREAM} strokeWidth="1.1" strokeLinecap="round" />
          </g>
        )),
      };
    case "apples":
      return {
        size: [26, 26],
        ground: a === "#D93A3A" ? CREAM : a,
        art: [[7, 8, "#DE3F45"], [20, 21, "#7DB454"]].map(([x, y, c]) => (
          <g key={x} transform={at(+x, +y)}>
            <path d="M0-3C-7-6-7 5-2 5.5Q0 4.7 2 5.5C7 5 7-6 0-3Z" fill={String(c)} />
            <path d="M0-3Q0-6 2-7" stroke={INK} strokeWidth="1.2" fill="none" />
          </g>
        )),
      };
    case "paisley":
      return {
        size: [28, 28],
        art: [[8, 8, 0], [22, 22, 180]].map(([x, y, r]) => (
          <g key={x} transform={at(x, y, 1, r)}>
            <path d="M4-7C-8-6-8 6 0 6C6 6 6-1 2-2Q1-5 4-7Z" fill={b} />
            <circle cx="-.5" cy="2" r="2" fill={a} />
          </g>
        )),
      };
    case "lace":
      return { size: [16, 16], art: <g fill="none" stroke={b} strokeWidth="1.3"><circle cx="8" cy="8" r="5.5" /><circle cx="0" cy="0" r="3" /><circle cx="16" cy="0" r="3" /><circle cx="0" cy="16" r="3" /><circle cx="16" cy="16" r="3" /><circle cx="8" cy="8" r="1.5" fill={b} /></g> };
    case "letters":
      return {
        size: [30, 30],
        art: (
          <g fill={b} fontFamily="'Yatra One', serif" fontSize="14" stroke="none">
            <text x="2" y="13">A</text><text x="17" y="13">b</text><text x="3" y="28">c</text><text x="16" y="28">D</text>
          </g>
        ),
      };
    case "woodland":
      return {
        size: [30, 30],
        ground: tint,
        art: (
          <>
            <path d="M2 9C2 1 14 1 14 9Z" fill="#D93A3A" /><path d="M6 9H10V14H6Z" fill={CREAM} stroke="#A06A45" strokeWidth=".8" />
            <path d="M5 6h.1M9.5 5h.1" stroke={CREAM} strokeWidth="2" strokeLinecap="round" />
            <path d="M23 13L17 27H29Z" fill="#4F8F5D" /><path d="M23 27V30" stroke="#A06A45" strokeWidth="2.5" />
            <path d="M5 24q4-5 8 0q-4 4-8 0" fill="#E08A35" />
          </>
        ),
      };
    case "circus":
      return {
        size: [28, 28],
        ground: CREAM,
        art: <><rect width="14" height="28" fill={a === "#FFFFFF" ? b : a} /><path d={STAR} transform={at(21, 9, 0.9)} fill="#EDB53A" /><path d={STAR} transform={at(7, 22, 0.9)} fill={CREAM} /></>,
      };
    case "dolly":
      return {
        size: [28, 28],
        ground: tint,
        art: [[8, 9, "#D93A3A"], [22, 22, "#3FB3AE"]].map(([x, y, c]) => (
          <g key={x} transform={at(+x, +y)}>
            <path d="M-5 0a5 5 0 0 1 10 0Q7 7 4 7H-4Q-7 7-5 0Z" fill={String(c)} />
            <circle cy="-.5" r="3" fill="#F9D7B5" /><path d="M-2.7-2q2.7 1.5 5.4 0A3 3 0 0 0-2.7-2Z" fill="#5A3A2A" />
            <circle cy="4.7" r="1.2" fill={CREAM} />
          </g>
        )),
      };
    case "spaceboy":
      return {
        size: [34, 34],
        ground: a === "#FFFFFF" || a === CREAM ? "#CFE6EE" : a,
        art: (
          <>
            <g transform="translate(9 10) rotate(35)">
              <path d="M0-9Q5-4 4 4H-4Q-5-4 0-9Z" fill={CREAM} /><circle cy="-2" r="1.8" fill="#4C86C6" /><path d="M-4 1L-7 5H7L4 1V4H-4Z" fill="#D93A3A" /><path d="M-2 5L0 9L2 5Z" fill="#F6B73C" />
            </g>
            <circle cx="25" cy="25" r="4.5" fill="#F6B73C" /><ellipse cx="25" cy="25" rx="8" ry="2" fill="none" stroke={CREAM} strokeWidth="1.4" transform="rotate(-20 25 25)" />
            <path d={STAR} transform={at(26, 7, 0.55)} fill={CREAM} /><path d={STAR} transform={at(7, 27, 0.45)} fill={CREAM} />
          </>
        ),
      };
    case "vintage":
      return {
        size: [28, 28],
        ground: tint,
        art: (
          <>
            <path d="M0 14L14 0L28 14L14 28Z" fill="none" stroke={a === "#FFFFFF" ? "#C9A98B" : a} strokeWidth="1.2" opacity=".6" />
            <g transform="translate(14 14)">
              <path d="M-4 3q-5-1-6-5q5 0 6 5M4 3q5-1 6-5q-5 0-6 5" fill="#7A9B6E" />
              <circle r="4.6" fill="#D8737A" /><path d="M-2.5 0a2.5 2.5 0 1 1 3 2.4" fill="none" stroke={CREAM} strokeWidth="1.2" />
            </g>
          </>
        ),
      };
    default:
      return null;
  }
}

export function Pattern({ id, name, a, b, tint }: { id: string; name: string; a: string; b: string; tint: string }) {
  const t = tile(name, a, b, tint);
  const [w, h] = t?.size ?? [10, 10];
  return (
    <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse" x={name === "flag" ? 4 : 2} y={name === "flag" ? 10 : 2}>
      <rect width={w + 1} height={h + 1} fill={t?.ground ?? a} />
      {t?.art}
    </pattern>
  );
}
