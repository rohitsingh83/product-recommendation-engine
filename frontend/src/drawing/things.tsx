import type { ReactNode } from "react";
import { CREAM, GOLD, INK, METAL } from "./palette";
import { Body, box, Dot, Face, heart, Lines, Nail, round, Shine, star, Strap } from "./parts";
import type { Shapes } from "./shapes";

const SKIN = "#F9D7B5";
const PINK = "#F4A0B0";
const GEM = "#9FDCE0";

const ring = (n: number, draw: (x: number, y: number, i: number) => ReactNode, cx: number, cy: number, rx: number, ry: number) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2 - Math.PI / 2;
    return <g key={i}>{draw(cx + rx * Math.cos(t), cy + ry * Math.sin(t), i)}</g>;
  });

const owl = (fill: string, b: string) => (
  <>
    <path d="M44 106V111M52 106V111M68 106V111M76 106V111" strokeWidth="4" />
    <Body d="M22 14Q36 24 60 22Q84 24 98 14Q104 36 102 66C102 94 84 107 60 107S18 94 18 66Q16 36 22 14Z" fill={fill} shade={7} />
    <path d="M36 74Q60 62 84 74Q82 100 60 100T36 74Z" fill={CREAM} strokeWidth="2.5" />
    <Lines d="M46 80q4 4 8 0q4 4 8 0q4 4 8 0M52 89q4 4 8 0q4 4 8 0" />
    <Dot x={42} y={48} r={16} fill={CREAM} line={3} /><Dot x={78} y={48} r={16} fill={CREAM} line={3} />
    <Dot x={45} y={48} r={6} fill={INK} line={0} /><Dot x={75} y={48} r={6} fill={INK} line={0} /><Shine d="M43.5 46h.1M73.5 46h.1" />
    <path d="M54 56H66L60 68Z" fill={GOLD} strokeWidth="2.5" />
    <Body d="M18 60Q34 76 26 98Q14 84 18 60Z" fill={b} shade={0} /><Body d="M102 60Q86 76 94 98Q106 84 102 60Z" fill={b} shade={0} />
  </>
);

const seated = (fill: string, b: string, ears: ReactNode, face: ReactNode, tail?: ReactNode) => (
  <>
    {tail}
    <Body d="M38 64C22 84 26 111 34 111H86C94 111 98 84 82 64Z" fill={fill} shade={7} />
    <Lines d="M50 111V98M70 111V98" w={2.5} />
    {ears}
    <Body d="M60 22C86 22 94 38 92 50C90 68 76 74 60 74S30 68 28 50C26 38 34 22 60 22Z" fill={fill} shade={6} />
    {face}
    <path d="M38 73Q60 82 82 73V81Q60 90 38 81Z" fill={b} strokeWidth="2.5" /><Dot x={60} y={88} r={4.5} fill={GOLD} />
  </>
);

const muzzle = (
  <>
    <Dot x={46} y={46} r={3} fill={INK} line={0} /><Dot x={74} y={46} r={3} fill={INK} line={0} />
    <path d="M44 60Q48 52 60 52T76 60Q72 69 60 69T44 60Z" fill={CREAM} strokeWidth="2" />
    <path d="M55 54H65L60 60Z" fill={INK} strokeWidth="2" /><Lines d="M60 60Q58 65 53 64M60 60Q62 65 67 64" />
  </>
);

export const things: Shapes = {
  heart: (p) => (
    <>
      <path d="M60 6V30" strokeWidth="2.5" /><Nail />
      <Body d={heart(60, 68, 4.6)} fill={p.fill} shade={8} />
      <path d={heart(60, 68, 3.8)} strokeWidth="2" strokeDasharray="4 4" stroke={p.a === "#FFFFFF" ? INK : p.b} />
      <path d="M60 32C48 20 40 26 44 32S52 38 60 32C72 20 80 26 76 32S68 38 60 32Z" fill={p.b} strokeWidth="2.5" />
    </>
  ),
  star: (p) => (
    <>
      <path d="M60 6V22" strokeWidth="2.5" /><Nail />
      <Body d={star(60, 67, 50, 0.48)} fill={p.fill} shade={7} />
      <path d={star(60, 67, 22, 0.48)} fill={p.b} strokeWidth="2.5" />
    </>
  ),
  bauble: (p) => (
    <>
      <path d="M60 4V16" strokeWidth="2.5" /><Nail y={5} />
      <circle cx="60" cy="18" r="5" /><Body d={box(49, 22, 22, 13, 2)} fill={GOLD} shade={4} />
      <Body d={round(60, 72, 39)} fill={p.fill} shade={8} />
      <path d="M22 66Q60 80 98 66V79Q60 93 22 79Z" fill={p.b} strokeWidth="2.5" />
      <Shine d="M33 58Q37 46 47 42" w={4.5} />
    </>
  ),
  tree: (p) => (
    <>
      <Body d="M52 84H68V97H52Z" fill="#A06A45" shade={3} />
      <Body d="M38 94H82L77 111H43Z" fill="#D93A3A" shade={5} />
      <Body d="M60 46L106 88Q60 98 14 88Z" fill={p.fill} shade={6} />
      <Body d="M60 28L94 64Q60 74 26 64Z" fill={p.fill} shade={6} />
      <Body d="M60 10L82 42Q60 50 38 42Z" fill={p.fill} shade={5} />
      {[[50, 36, GOLD], [68, 57, "#D93A3A"], [44, 60, GOLD], [32, 83, "#D93A3A"], [60, 82, GOLD], [86, 82, "#D93A3A"]].map(([x, y, c]) => <Dot key={`${x}${y}`} x={+x} y={+y} r={4} fill={String(c)} />)}
      <path d={star(60, 11, 10)} fill={GOLD} strokeWidth="2.5" />
    </>
  ),
  flower: (p) => (
    <>
      <path d="M60 60C62 80 58 94 60 111" strokeWidth="8" /><path d="M60 60C62 80 58 94 60 111" stroke="#4F8F5D" strokeWidth="3.5" />
      <Body d="M60 98C42 100 30 90 28 76C46 74 58 82 60 98Z" fill="#6DB377" shade={4} /><Body d="M60 92C76 92 88 82 90 70C74 68 62 78 60 92Z" fill="#6DB377" shade={4} />
      {[0, 60, 120, 180, 240, 300].map((r) => <g key={r} transform={`rotate(${r} 60 38)`}><path d="M60 34C46 26 48 4 60 4S74 26 60 34Z" fill={p.fill} /></g>)}
      <Dot x={60} y={38} r={10} fill={GOLD} line={3} /><Lines d="M57 36h.1M63 36h.1M60 42h.1" w={3} />
    </>
  ),
  doll: (p) => (
    <>
      <Body d="M60 5C80 5 90 20 86 38C104 52 106 92 92 107Q88 111 82 111H38Q32 111 28 107C14 92 16 52 34 38C30 20 40 5 60 5Z" fill={p.fill} shade={7} />
      <path d={round(60, 30, 18)} fill={SKIN} strokeWidth="2.5" />
      <path d="M43 25Q48 10 60 12T77 25Q66 26 60 18Q54 26 43 25Z" fill="#6B4430" strokeWidth="2" />
      <Face x={60} y={31} gap={7} /><Dot x={49} y={37} r={2.5} fill={PINK} line={0} /><Dot x={71} y={37} r={2.5} fill={PINK} line={0} />
      <path d="M38 96C26 78 38 56 60 56S94 78 82 96Q60 104 38 96Z" fill={CREAM} strokeWidth="2.5" />
      {[0, 72, 144, 216, 288].map((r) => <circle key={r} cx="60" cy="69" r="5.5" fill={p.a === "#FFFFFF" ? p.b : p.a} strokeWidth="1.8" transform={`rotate(${r} 60 77)`} />)}<Dot x={60} y={77} r={4} fill={GOLD} line={1.8} />
    </>
  ),
  animal: (p) => {
    if (/owl/i.test(p.title)) return owl(p.fill, p.b);
    if (/cat|kitten/i.test(p.title))
      return seated(p.fill, p.b, <><Body d="M32 40L30 8L54 26Z" fill={p.a} shade={0} /><Body d="M88 40L90 8L66 26Z" fill={p.a} shade={0} /></>,
        <>{muzzle}<Lines d="M22 54L36 57M22 65L36 62M98 54L84 57M98 65L84 62" /></>,
        <Strap d="M84 104C108 106 112 84 102 72" colour={p.a} w={6} />);
    if (/rabbit|bunny|hare/i.test(p.title))
      return seated(p.fill, p.b, <><Body d="M50 30C36 20 32 4 41 3S57 14 56 28Z" fill={p.a} shade={0} /><Body d="M70 30C84 20 88 4 79 3S63 14 64 28Z" fill={p.a} shade={0} /></>, muzzle,
        <Dot x={92} y={98} r={9} fill={CREAM} line={3} />);
    if (/elephant/i.test(p.title))
      return (
        <>
          <path d="M104 62Q114 70 110 84" strokeWidth="4" />
          <Body d="M50 34H86C104 36 108 52 106 74V111H86V92Q74 98 62 92V111H42V84Z" fill={p.fill} shade={7} />
          <Body d="M54 34C54 14 14 12 14 48C14 72 14 86 6 92Q18 102 26 88C28 80 28 76 32 74C46 72 56 60 54 34Z" fill={p.fill} shade={0} />
          <Body d="M46 24C70 18 74 62 52 66C40 62 38 32 46 24Z" fill={p.b} shade={4} /><Dot x={29} y={44} r={3} fill={INK} line={0} />
        </>
      );
    return seated(p.fill, p.b, <><Body d="M36 28C16 22 12 44 18 62C28 62 34 52 38 40Z" fill={p.b} shade={0} /><Body d="M84 28C104 22 108 44 102 62C92 62 86 52 82 40Z" fill={p.b} shade={0} /></>, muzzle,
      <path d="M88 100Q106 96 106 80" strokeWidth="8" />);
  },
  bird: (p) =>
    /owl/i.test(p.title) ? owl(p.fill, p.b) : /butterfl/i.test(p.title) ? (
      <>
        <path d="M58 32Q52 14 40 12M62 32Q68 14 80 12" strokeWidth="3" /><Dot x={39} y={12} r={3} fill={INK} line={0} /><Dot x={81} y={12} r={3} fill={INK} line={0} />
        <Body d="M58 48C40 14 4 18 8 46C10 66 38 70 58 60Z" fill={p.fill} shade={5} /><Body d="M62 48C80 14 116 18 112 46C110 66 82 70 62 60Z" fill={p.fill} shade={5} />
        <Body d="M58 62C32 62 18 82 30 98C44 110 58 90 58 68Z" fill={p.b} shade={4} /><Body d="M62 62C88 62 102 82 90 98C76 110 62 90 62 68Z" fill={p.b} shade={4} />
        <Body d={box(54, 30, 12, 66, 6)} fill={INK} shade={0} />
      </>
    ) : (
      <>
        <path d="M54 90V108M68 90V108M46 110H60M61 110H75" strokeWidth="4" />
        <Body d="M94 56L118 42L112 66L92 74Z" fill={p.b} shade={0} />
        <Body d="M12 46C14 22 42 14 56 32C64 44 76 48 100 54C104 80 86 98 60 98C30 98 18 78 20 56Z" fill={p.fill} shade={7} />
        <path d="M17 40L2 47L18 53Z" fill={GOLD} />
        <Dot x={33} y={40} r={4} fill={INK} line={0} /><Shine d="M32 38.5h.1" w={2.5} />
        <Body d="M50 56C62 52 84 56 92 62C86 82 58 86 50 56Z" fill={p.b} shade={4} /><Lines d="M62 66Q70 70 80 67" />
      </>
    ),
  game: (p) => (
    <>
      <Body d="M4 96H116V105Q116 111 110 111H10Q4 111 4 105Z" fill={p.fill} shade={5} />
      <Body d="M88 30C100 30 104 46 95 52C96 66 100 78 108 84V96H68V84C76 78 80 66 81 52C72 46 76 30 88 30Z" fill={p.a} shade={5} />
      <Lines d="M80 54H96" w={3} />
      <Body d={box(10, 44, 52, 52, 9)} fill={CREAM} shade={6} />
      {[[23, 57], [48, 57], [36, 70], [23, 83], [48, 83]].map(([x, y]) => <Dot key={`${x}${y}`} x={x} y={y} r={4.3} fill={INK} line={0} />)}
      <g transform="rotate(-14 34 24)"><Body d={box(20, 10, 30, 30, 6)} fill={p.b} shade={4} /><Dot x={28} y={18} r={2.7} fill={INK} line={0} /><Dot x={35} y={25} r={2.7} fill={INK} line={0} /><Dot x={42} y={32} r={2.7} fill={INK} line={0} /></g>
    </>
  ),
  necklace: (p) => {
    const beads = [[14, 20], [18, 34], [25, 47], [35, 58], [47, 66], [73, 66], [85, 58], [95, 47], [102, 34], [106, 20]];
    return (
      <>
        <path d="M12 6Q14 68 60 70Q106 68 108 6" strokeWidth="2.5" /><Nail x={12} /><Nail x={108} />
        {beads.map(([x, y], i) => <Dot key={x} x={x} y={y} r={6.5} fill={i % 2 ? p.b : p.a} line={2.5} />)}
        <circle cx="60" cy="72" r="4" fill={GOLD} strokeWidth="2.5" />
        <Body d={heart(60, 93, 2)} fill={p.fill} shade={5} />
      </>
    );
  },
  bracelet: (p) => (
    <>
      {ring(16, (x, y, i) => <Dot x={x} y={y} r={8.2} fill={i % 4 === 0 ? GOLD : i % 2 ? p.a : p.b} line={2.5} />, 60, 48, 42, 38)}
      <path d="M60 94V100" /><Body d={heart(60, 101, 1.2)} fill={p.fill} shade={3} />
    </>
  ),
  ring: (p) => (
    <>
      <circle cx="60" cy="76" r="30" strokeWidth="14" /><circle cx="60" cy="76" r="30" stroke={p.a === "#FFFFFF" ? METAL : GOLD} strokeWidth="8" />
      <path d="M40 46L46 54H74L80 46Z" fill={GOLD} />
      <Body d="M42 12H78L94 28L60 56L26 28Z" fill={p.a === "#FFFFFF" ? GEM : p.fill} shade={5} />
      <Lines d="M26 28H94M42 12L49 28L60 56L71 28L78 12M49 28L60 12L71 28" />
      <Lines d="M104 10V20M99 15H109M14 14V22M10 18H18" w={2.5} />
    </>
  ),
  earrings: (p) => (
    <>
      {[32, 88].map((x) => (
        <g key={x}>
          <path d={`M${x} 30V18Q${x} 6 ${x - 9} 8T${x - 14} 22`} strokeWidth="3.5" />
          <Dot x={x} y={34} r={6} fill={GOLD} line={2.5} />
          <Body d={`M${x} 40C${x + 8} 56 ${x + 20} 66 ${x + 20} 82A20 20 0 0 1 ${x - 20} 82C${x - 20} 66 ${x - 8} 56 ${x} 40Z`} fill={p.fill} shade={6} />
          <path d={round(x, 84, 8)} fill={p.b} strokeWidth="2.5" />
        </g>
      ))}
    </>
  ),
  hairclip: (p) => (
    <>
      <Body d={box(14, 84, 92, 13, 6)} fill={METAL} shade={3} /><Lines d="M24 97V103M34 97V103M44 97V103M76 97V103M86 97V103M96 97V103" w={3} />
      <Body d="M50 66L28 108L44 104L56 110L62 74Z" fill={p.a} shade={0} /><Body d="M70 66L92 108L76 104L64 110L58 74Z" fill={p.a} shade={0} />
      <Body d="M58 54C40 18 8 18 8 32V80C8 92 40 90 58 62Z" fill={p.fill} shade={5} /><Body d="M62 54C80 18 112 18 112 32V80C112 92 80 90 62 62Z" fill={p.fill} shade={5} />
      <Lines d="M50 54Q36 44 24 44M50 62Q38 66 26 68M70 54Q84 44 96 44M70 62Q82 66 94 68" />
      <Body d={box(48, 44, 24, 28, 7)} fill={p.b} shade={5} />
    </>
  ),
};
