import { CREAM, GLASS, GOLD, INK, METAL, WOOD } from "./palette";
import { Body, box, Dot, Flame, heart, Lines, Nail, round, Shine, star, Strap } from "./parts";
import type { Shapes } from "./shapes";

const WAX = "#FFF1CF";

export const home: Shapes = {
  candle: (p) => (
    <>
      <Flame x={60} y={27} s={1.1} />
      <Lines d="M60 27V38" w={3} />
      <Body d="M36 40Q60 30 84 40V98H36Z" fill={p.fill} shade={7} />
      <path d="M36 40Q60 30 84 40V50Q81 60 77 51Q72 46 69 56Q65 70 61 56Q57 46 53 52Q48 62 44 52Q40 48 36 54Z" fill={WAX} strokeWidth="2.5" />
      <Body d="M16 92H104Q102 111 84 111H36Q18 111 16 92Z" fill={p.b} shade={6} />
      <Strap d="M101 97Q117 91 113 105Q108 110 97 105" colour={p.b} w={3} />
    </>
  ),
  lantern: (p) => (
    <>
      <circle cx="60" cy="12" r="8" strokeWidth="7" /><circle cx="60" cy="12" r="8" stroke={METAL} strokeWidth="3" />
      <Body d="M60 18C70 30 88 32 98 46H22C32 32 50 30 60 18Z" fill={p.fill} shade={6} />
      <path d="M28 46H92V98H28Z" fill={GLASS} />
      <path d="M50 78H70V98H50Z" fill={WAX} strokeWidth="2.5" /><Flame x={60} y={76} s={0.9} />
      <Lines d="M44 46V98M76 46V98" w={3} />
      <Shine d="M34 56V72" />
      <Body d={box(18, 97, 84, 14, 3)} fill={p.a} shade={6} />
    </>
  ),
  lights: (p) => {
    const rows = [
      { d: "M4 14Q60 62 116 14", at: [[18, 25], [39, 36], [60, 39], [81, 36], [102, 25]] },
      { d: "M4 58Q60 106 116 58", at: [[18, 69], [39, 80], [60, 83], [81, 80], [102, 69]] },
    ];
    const colours = [p.a, p.b, GOLD];
    return (
      <>
        {rows.map((row, i) => (
          <g key={row.d}>
            <path d={row.d} strokeWidth="2.5" />
            {row.at.map(([x, y], j) => (
              <g key={x}>
                <path d={`M${x - 4} ${y - 2}H${x + 4}V${y + 6}H${x - 4}Z`} fill="#4F8F5D" strokeWidth="2" />
                <Body d={`M${x - 5} ${y + 6}H${x + 5}C${x + 12} ${y + 16} ${x + 6} ${y + 25} ${x} ${y + 26}C${x - 6} ${y + 25} ${x - 12} ${y + 16} ${x - 5} ${y + 6}Z`} fill={colours[(i + j) % 3]} shade={4} />
                <Shine d={`M${x - 4} ${y + 13}v4`} w={2.5} />
              </g>
            ))}
            <Dot x={4} y={i ? 58 : 14} /><Dot x={116} y={i ? 58 : 14} />
          </g>
        ))}
      </>
    );
  },
  clock: (p) => /wall|diner|station/i.test(p.title) ? (
    <>
      <Body d={round(60, 58, 53)} fill={p.fill} shade={6} />
      <path d={round(60, 58, 38)} fill={CREAM} />
      <Lines d="M60 26V33M60 83V90M28 58H35M85 58H92M37.4 35.4L42 40M82.6 35.4L78 40M37.4 80.6L42 76M82.6 80.6L78 76" w={2.5} />
      <path d="M60 58L44 47M60 58L76 38" strokeWidth="5" /><Dot x={60} y={58} r={4.5} fill="#D93A3A" />
    </>
  ) : (
    <>
      <path d="M32 96L22 111M88 96L98 111" strokeWidth="9" /><path d="M32 96L23 109M88 96L97 109" stroke={p.a} strokeWidth="4" />
      <Strap d="M42 16Q60 2 78 16" colour={METAL} w={3} />
      <Body d="M14 40C8 22 30 8 46 20Z" fill={p.b} shade={4} /><Body d="M106 40C112 22 90 8 74 20Z" fill={p.b} shade={4} />
      <path d="M60 10V24" strokeWidth="4" /><Dot x={60} y={13} r={4} fill={p.a} line={2.5} />
      <Body d={round(60, 65, 43)} fill={p.fill} shade={6} />
      <path d={round(60, 65, 31)} fill={CREAM} />
      <Lines d="M60 39V45M60 85V91M34 65H40M80 65H86M41.6 46.6L45 50M78.4 46.6L75 50M41.6 83.4L45 80M78.4 83.4L75 80" w={2.5} />
      <path d="M60 65L47 55M60 65L73 49" strokeWidth="4.5" /><Dot x={60} y={65} r={4} fill="#D93A3A" />
    </>
  ),
  frame: (p) => (
    <>
      <Body d={box(14, 6, 92, 105, 4)} fill={p.fill} shade={6} />
      <path d={box(28, 20, 64, 77, 2)} fill={CREAM} strokeWidth="2.5" />
      <path d="M36 28H84V89H36Z" fill="#BFE3EC" strokeWidth="2.5" />
      <Dot x={70} y={43} r={7} fill={GOLD} />
      <path d="M36 74Q48 54 60 68Q72 58 84 70V89H36Z" fill="#6FAF73" strokeWidth="2.5" />
      <Lines d="M50 89Q58 80 54 70" colour={CREAM} w={3} />
    </>
  ),
  mirror: (p) => (
    <>
      <Body d="M60 3C68 3 68 10 78 9C80 16 100 22 100 58C100 94 82 104 76 105C72 113 48 113 44 105C38 104 20 94 20 58C20 22 40 16 42 9C52 10 52 3 60 3Z" fill={p.fill} shade={6} />
      <ellipse cx="60" cy="58" rx="28" ry="38" fill={GLASS} />
      <path d="M42 66L70 32M50 80L82 42" stroke="#fff" strokeWidth="5" />
      <path d={heart(60, 12, 0.5)} fill={p.b} strokeWidth="1.8" />
    </>
  ),
  sign: (p) => (
    <>
      <path d="M22 44L60 8L98 44" strokeWidth="2.5" /><Nail y={8} />
      <Body d={box(6, 42, 108, 62, 6)} fill={p.fill} shade={6} />
      <path d={box(16, 51, 88, 44, 4)} fill={CREAM} strokeWidth="2" />
      <SignText word={signWord(p.title)} />
      <Dot x={22} y={46} r={2} fill={INK} line={0} /><Dot x={98} y={46} r={2} fill={INK} line={0} />
    </>
  ),
  bunting: (p) => {
    const flag = (x: number, y: number, r: number, fill: string) => (
      <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${r})`}><Body d="M-12 0H12L0 31Z" fill={fill} shade={4} /></g>
    );
    const plain = p.b;
    return (
      <>
        {flag(17, 21, 20, p.fill)}{flag(45, 32, 7, plain)}{flag(75, 32, -7, p.fill)}{flag(103, 21, -20, plain)}
        <path d="M3 13Q60 54 117 13" strokeWidth="3.5" />
        {flag(17, 69, 20, plain)}{flag(45, 80, 7, p.fill)}{flag(75, 80, -7, plain)}{flag(103, 69, -20, p.fill)}
        <path d="M3 61Q60 102 117 61" strokeWidth="3.5" />
        <Nail x={4} y={13} /><Nail x={116} y={13} /><Nail x={4} y={61} /><Nail x={116} y={61} />
      </>
    );
  },
  garland: (p) => (
    <>
      <path d="M8 10Q60 88 112 10M8 10V84M112 10V84" strokeWidth="2.5" />
      <Body d={heart(60, 58, 2)} fill={p.fill} shade={5} />
      <Body d={star(34, 45, 13)} fill={p.b} shade={3} /><Body d={star(86, 45, 13)} fill={p.b} shade={3} />
      <Body d={heart(8 + 7, 46, 1)} fill={p.a} shade={3} /><Body d={heart(105, 46, 1)} fill={p.a} shade={3} />
      <Body d={star(14, 74, 11)} fill={p.b} shade={3} /><Body d={star(106, 74, 11)} fill={p.b} shade={3} />
      <Body d={heart(15, 100, 1)} fill={p.fill} shade={3} /><Body d={heart(105, 100, 1)} fill={p.fill} shade={3} />
      <Nail x={8} y={10} /><Nail x={112} y={10} />
    </>
  ),
  cushion: (p) => (
    <>
      <Body d="M16 24Q60 34 104 24Q96 64 106 104Q60 96 14 104Q24 64 16 24Z" fill={p.fill} shade={8} />
      <path d="M26 34Q60 42 94 34Q88 64 95 95Q60 88 25 95Q32 64 26 34Z" strokeWidth="2" strokeDasharray="4 4" stroke={p.b === CREAM ? INK : p.b} />
      {[[16, 24], [104, 24], [14, 104], [106, 104]].map(([x, y]) => <Dot key={`${x}${y}`} x={x} y={y} r={6} fill={p.b} line={3} />)}
      <Dot x={60} y={64} r={5} fill={p.b} line={2.5} />
      <Lines d="M48 58L54 62M72 58L66 62M50 74L55 68M70 74L65 68" />
    </>
  ),
  towel: (p) => (
    <>
      <Strap d="M6 16H114" colour={WOOD} w={6} />
      <Dot x={7} y={16} r={6} fill={WOOD} line={3} /><Dot x={113} y={16} r={6} fill={WOOD} line={3} />
      <Body d="M66 12H94V84H66Z" fill={p.tint} shade={6} />
      <Body d="M24 12Q26 9 30 9H72Q78 9 78 14V102H24Z" fill={p.fill} shade={8} />
      <path d="M24 78H78V88H24Z" fill={p.b} strokeWidth="2.5" />
      <Lines d="M28 102V110M37 102V110M46 102V110M55 102V110M64 102V110M74 102V110" w={3} />
    </>
  ),
  apron: (p) => (
    <>
      <Strap d="M42 26C40 0 80 0 78 26" colour={p.b} w={4} />
      <path d="M24 60Q8 62 6 76M96 60Q112 62 114 76" strokeWidth="8" /><path d="M24 60Q8 62 6 75M96 60Q112 62 114 75" stroke={p.b} strokeWidth="3.5" />
      <Body d="M38 24H82C82 44 88 52 100 56V104Q100 111 92 111H28Q20 111 20 104V56C32 52 38 44 38 24Z" fill={p.fill} shade={7} />
      <path d="M38 24H82V33H38Z" fill={p.b} strokeWidth="2.5" />
      <path d="M36 70H84V88Q84 96 76 96H44Q36 96 36 88Z" fill={p.b} strokeWidth="2.5" /><Lines d="M60 70V96" />
    </>
  ),
  umbrella: (p) => (
    <>
      <path d="M60 58V96Q60 108 71 108T82 97" strokeWidth="8" /><path d="M60 58V96Q60 108 71 108T82 98" stroke={WOOD} strokeWidth="3.5" />
      <path d="M60 4V14" strokeWidth="5" />
      <Body d="M4 66C6 30 30 12 60 12S114 30 116 66Q107 54 97 66Q89 54 78 66Q69 54 60 66Q51 54 42 66Q31 54 23 66Q13 54 4 66Z" fill={p.fill} shade={8} />
      <Lines d="M60 12C44 26 42 46 42 64M60 12C76 26 78 46 78 64M60 12C32 22 24 46 23 64M60 12C88 22 96 46 97 64" />
    </>
  ),
  hotwater: (p) => (
    <>
      <Body d={box(48, 4, 24, 11, 4)} fill={METAL} shade={3} />
      <Body d="M46 14H74L70 32H50Z" fill={p.b} shade={4} />
      <Body d="M46 30H74Q98 32 98 52V96Q98 111 84 111H36Q22 111 22 96V52Q22 32 46 30Z" fill={p.fill} shade={8} />
      <path d="M42 26H78V36H42Z" fill={p.b} strokeWidth="2.5" /><Lines d="M50 26V36M60 26V36M70 26V36" />
      <Body d={heart(60, 73, 1.9)} fill={p.b} shade={4} />
    </>
  ),
  doormat: (p) => (
    <>
      <Lines d="M10 104V111M20 104V111M30 104V111M40 104V111M50 104V111M60 104V111M70 104V111M80 104V111M90 104V111M100 104V111M110 104V111" w={3} />
      <Body d="M22 52H98L116 104H4Z" fill="#C79A63" shade={0} />
      <path d="M29 59H91L105 97H15Z" fill={p.fill} strokeWidth="2.5" />
      <Lines d="M26 52V46M36 52V46M46 52V46M56 52V46M66 52V46M76 52V46M86 52V46M95 52V46" w={3} />
    </>
  ),
  knob: (p) => (
    <>
      <Body d={box(4, 14, 112, 97, 4)} fill={WOOD} shade={6} />
      <path d={box(14, 24, 92, 77, 3)} fill="#DDAA74" strokeWidth="2.5" />
      <Lines d="M22 36H34M86 90H98M22 88H30M90 36H98" colour="#A06A45" w={2.5} />
      <path d={round(66, 70, 32)} fill={INK} opacity=".2" stroke="none" />
      <Body d={petals(60, 62, 25, 8)} fill={p.fill} shade={6} />
      <Lines d={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = ((i + 0.5) * Math.PI) / 4; return `M${60 + 13 * Math.cos(t)} ${62 + 13 * Math.sin(t)}L${60 + 25 * Math.cos(t)} ${62 + 25 * Math.sin(t)}`; }).join("")} />
      <Dot x={60} y={62} r={9} fill={GOLD} line={3} /><Lines d="M56 62H64" />
    </>
  ),
  hook: (p) => (
    <>
      {[26, 60, 94].map((x) => (
        <g key={x}>
          <path d={`M${x} 44V84Q${x} 100 ${x + 9} 100T${x + 17} 84`} strokeWidth="11" transform={`translate(-6 0)`} />
          <path d={`M${x} 44V84Q${x} 100 ${x + 9} 100T${x + 17} 84`} stroke={METAL} strokeWidth="5.5" transform={`translate(-6 0)`} />
          <Dot x={x + 11} y={80} r={6} fill={p.b} line={3} />
        </g>
      ))}
      <Body d={box(4, 20, 112, 36, 8)} fill={p.fill} shade={6} />
      {[20, 54, 88].map((x) => <Dot key={x} x={x} y={38} r={8} fill={METAL} line={3} />)}
      <Lines d="M17 38H23M51 38H57M85 38H91" />
    </>
  ),
  drawers: (p) => (
    <>
      <path d="M22 104V111M98 104V111" strokeWidth="9" />
      <Body d={box(12, 12, 96, 94, 4)} fill={WOOD} shade={5} />
      <Body d="M6 6H114V17H6Z" fill={WOOD} shade={0} />
      {[23, 50, 77].map((y) => (
        <g key={y}>
          <Body d={box(20, y, 80, 23, 3)} fill={p.fill} shade={4} />
          <Dot x={60} y={y + 11.5} r={5} fill={p.b} line={2.5} />
        </g>
      ))}
    </>
  ),
  stool: (p) => (
    <>
      <path d="M32 50L18 109M88 50L102 109M60 52V104" strokeWidth="11" />
      <path d="M32 50L19 107M88 50L101 107M60 52V102" stroke={WOOD} strokeWidth="6" />
      <path d="M26 84H94" strokeWidth="9" /><path d="M27 84H93" stroke={WOOD} strokeWidth="4" />
      <Body d="M8 32V44C8 60 112 60 112 44V32Z" fill={p.b} shade={6} />
      <ellipse cx="60" cy="32" rx="52" ry="16" fill={p.fill} />
    </>
  ),
  thermometer: (p) => (
    <>
      <Body d={box(30, 5, 60, 106, 12)} fill={p.fill} shade={6} />
      <path d={box(42, 15, 36, 86, 8)} fill={CREAM} strokeWidth="2" />
      <path d="M50 24Q50 19 55 19T60 24V76A10 10 0 1 1 50 76Z" fill={GLASS} strokeWidth="2.5" />
      <path d="M55 44V84" stroke="#D93A3A" strokeWidth="5" /><Dot x={55} y={84} r={6.5} fill="#D93A3A" line={0} />
      <Lines d="M66 26H73M66 36H70M66 46H73M66 56H70M66 66H73" w={2.5} />
    </>
  ),
  incense: (p) => (
    <>
      <path d="M50 100L30 40M60 100V32M70 100L90 40" strokeWidth="6" /><path d="M50 100L30 41M60 100V33M70 100L90 41" stroke="#B06B45" strokeWidth="2.5" />
      {[[30, 40], [60, 32], [90, 40]].map(([x, y]) => <Dot key={x} x={x} y={y} r={3.5} fill="#F6921E" />)}
      <Lines d="M30 32C20 24 38 18 29 8M60 24C50 17 70 12 60 3M90 32C80 24 98 18 89 8" colour="#8FA5A3" w={3} />
      <Body d="M14 84H106C106 102 90 111 60 111S14 102 14 84Z" fill={p.fill} shade={7} />
      <path d="M14 84Q60 74 106 84Q60 94 14 84Z" fill={p.b} strokeWidth="2.5" />
    </>
  ),
};

function signWord(title: string) {
  const word = title.match(/\b(home|love|kitchen|bath|toilet|gin|tea|cook|garden|shop|beach|party)\b/i)?.[0];
  return word && word[0].toUpperCase() + word.slice(1).toLowerCase();
}

/** A sign says a word only when its title has one. */
const SignText = ({ word }: { word?: string }) =>
  word ? (
    <>
      <text x="60" y="80" textAnchor="middle" fontFamily="'Yatra One', serif" fontSize="23" fill={INK} stroke="none">{word}</text>
      <Lines d="M36 87H84" colour="#D93A3A" w={2.5} />
    </>
  ) : (
    <>
      <Lines d="M28 62H92M34 72H86" w={3} />
      <path d={heart(60, 85, 0.6)} fill="#D93A3A" strokeWidth="2" />
    </>
  );

/** A round flower outline with n lobes. */
function petals(x: number, y: number, r: number, n: number) {
  const at = (i: number) => {
    const t = ((i + 0.5) * 2 * Math.PI) / n;
    return `${(x + r * Math.cos(t)).toFixed(1)} ${(y + r * Math.sin(t)).toFixed(1)}`;
  };
  const lobe = (r * Math.sin(Math.PI / n) * 1.02).toFixed(1);
  return `M${at(0)}${Array.from({ length: n }, (_, i) => `A${lobe} ${lobe} 0 0 1 ${at(i + 1)}`).join("")}Z`;
}
