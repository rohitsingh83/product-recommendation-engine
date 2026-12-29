import { useId } from "react";
import { CREAM, FLAME, INK, METAL } from "./palette";

const AROUND = "M-60-60H220V220H-60Z";

/** A filled, outlined shape with a crescent of shade down its right side. */
export function Body({ d, fill, shade = 6 }: { d: string; fill: string; shade?: number }) {
  const clip = "c" + useId().replace(/\W/g, "");
  return (
    <>
      <path d={d} fill={fill} stroke="none" />
      {shade > 0 && (
        <>
          <clipPath id={clip}><path d={d} /></clipPath>
          <g clipPath={`url(#${clip})`}>
            <path d={AROUND + d} fillRule="evenodd" transform={`translate(${-shade} ${-shade / 3})`} fill={INK} opacity=".17" stroke="none" />
          </g>
        </>
      )}
      <path d={d} />
    </>
  );
}

export const round = (x: number, y: number, r: number, ry = r) =>
  `M${x - r} ${y}A${r} ${ry} 0 1 1 ${x + r} ${y}A${r} ${ry} 0 1 1 ${x - r} ${y}Z`;

export const box = (x: number, y: number, w: number, h: number, r = 3) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

/** An outlined line, for handles, straps and stems. */
export const Strap = ({ d, colour, w = 5 }: { d: string; colour: string; w?: number }) => (
  <>
    <path d={d} strokeWidth={w + 5} strokeLinecap="butt" />
    <path d={d} stroke={colour} strokeWidth={w} strokeLinecap="butt" />
  </>
);

/** Fine inner line work. */
export const Lines = ({ d, colour = INK, w = 2, dash }: { d: string; colour?: string; w?: number; dash?: string }) => (
  <path d={d} stroke={colour} strokeWidth={w} strokeDasharray={dash} />
);

export const Dot = ({ x, y, r = 3, fill = METAL, line = 2 }: { x: number; y: number; r?: number; fill?: string; line?: number }) => (
  <circle cx={x} cy={y} r={r} fill={fill} strokeWidth={line} stroke={line ? INK : "none"} />
);

export const Shine = ({ d, w = 3.5 }: { d: string; w?: number }) => <path d={d} stroke="#fff" strokeWidth={w} opacity=".75" />;

export const Flame = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0-20C9-9 8 0 0 0S-9-9 0-20Z" fill={FLAME} />
    <path d="M0-10C4-5 3-2 0-2S-4-5 0-10Z" fill="#FFE27A" stroke="none" />
  </g>
);

export const Nail = ({ x = 60, y = 6 }: { x?: number; y?: number }) => <Dot x={x} y={y} r={3} fill={METAL} />;

export const heart = (x: number, y: number, s: number) =>
  `M${x} ${y + 9 * s}C${x - 13 * s} ${y} ${x - 11 * s} ${y - 9 * s} ${x - 5.5 * s} ${y - 9 * s}Q${x - 2 * s} ${y - 9 * s} ${x} ${y - 5 * s}Q${x + 2 * s} ${y - 9 * s} ${x + 5.5 * s} ${y - 9 * s}C${x + 11 * s} ${y - 9 * s} ${x + 13 * s} ${y} ${x} ${y + 9 * s}Z`;

export function star(x: number, y: number, r: number, inner = 0.5) {
  const p = Array.from({ length: 10 }, (_, i) => {
    const q = (i % 2 ? inner : 1) * r;
    const t = (i * Math.PI) / 5 - Math.PI / 2;
    return `${(x + q * Math.cos(t)).toFixed(1)} ${(y + q * Math.sin(t)).toFixed(1)}`;
  });
  return `M${p.join("L")}Z`;
}

export const Face = ({ x, y, gap = 8, smile = true }: { x: number; y: number; gap?: number; smile?: boolean }) => (
  <>
    <Dot x={x - gap} y={y} r={2.2} fill={INK} line={0} />
    <Dot x={x + gap} y={y} r={2.2} fill={INK} line={0} />
    {smile && <Lines d={`M${x - 4} ${y + 6}Q${x} ${y + 10} ${x + 4} ${y + 6}`} />}
  </>
);

export const Label = ({ d, children }: { d: string; children?: React.ReactNode }) => (
  <>
    <path d={d} fill={CREAM} strokeWidth="2" />
    {children}
  </>
);
