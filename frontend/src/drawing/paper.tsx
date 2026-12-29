import { CREAM, GOLD, METAL, WOOD } from "./palette";
import { Body, box, Dot, heart, Label, Lines, round, Shine, star, Strap } from "./parts";
import type { Shapes } from "./shapes";

const KRAFT = "#D3A878";

export const paper: Shapes = {
  bag: (p) => (
    <>
      <Strap d="M40 44C38 4 82 4 80 44" colour={p.b} w={5} />
      <Body d="M14 40H106L111 104Q111 111 104 111H16Q9 111 9 104Z" fill={p.fill} shade={8} />
      <path d="M14 40H106L107 51H13Z" fill={p.b} strokeWidth="2.5" />
      <Strap d="M34 74V50C34 22 86 22 86 50V74" colour={p.b} w={5} />
      <Lines d="M31 74H37M83 74H89" w={3} />
    </>
  ),
  lunchbag: (p) => (
    <>
      <Strap d="M44 24C44 4 76 4 76 24" colour={p.b} w={5} />
      <Body d="M24 40H96L100 104Q100 111 93 111H27Q20 111 20 104Z" fill={p.fill} shade={8} />
      <Body d={box(18, 20, 84, 27, 5)} fill={p.fill} shade={5} />
      <path d={box(50, 38, 20, 15, 4)} fill={p.b} strokeWidth="2.5" /><Dot x={60} y={45.5} r={2.2} fill={METAL} line={1.5} />
      <Label d={box(39, 66, 42, 28, 5)}>
        <Lines d="M51 72V76Q51 80 54 80T57 76V72M54 72V89M68 89V72Q63 74 63 81H68" />
      </Label>
    </>
  ),
  purse: (p) => (
    <>
      <Body d="M22 46C-2 74 8 111 38 111H82C112 111 122 74 98 46Z" fill={p.fill} shade={8} />
      <Lines d="M36 52Q28 68 32 82M84 52Q92 68 88 82M60 52V66" />
      <Strap d="M20 50C20 26 100 26 100 50Z" colour={GOLD} w={5} />
      <Dot x={53} y={25} r={7} fill={GOLD} line={3} /><Dot x={67} y={22} r={7} fill={GOLD} line={3} />
      <Shine d="M20 78Q19 88 24 95" />
    </>
  ),
  box: (p) => (
    <>
      <Body d="M14 46H106V105Q106 111 100 111H20Q14 111 14 105Z" fill={p.fill} shade={8} />
      <Body d={box(7, 24, 106, 27, 4)} fill={p.b} shade={6} />
      <path d={box(40, 66, 40, 24, 3)} fill={METAL} strokeWidth="2.5" /><path d="M46 71H74V85H46Z" fill={CREAM} strokeWidth="1.5" />
      <Lines d="M51 78H69" w={2.5} />
    </>
  ),
  card: (p) => (
    <>
      <path d="M38 14L20 24V104L38 111Z" fill={CREAM} />
      <Body d="M38 8H100V111H38Z" fill={p.fill} shade={6} />
      <path d={box(48, 22, 42, 50, 3)} fill={CREAM} strokeWidth="2.5" />
      <path d={heart(69, 46, 1.3)} fill={p.a === "#FFFFFF" ? p.b : p.a} strokeWidth="2.5" />
      <path d="M8 76H64V111H8Z" fill={KRAFT} /><path d="M8 76L36 98L64 76" />
    </>
  ),
  wrap: (p) => {
    const roll = (x: number, top: number, fill: string, turn: number) => (
      <g transform={`rotate(${turn} ${x} 111)`}>
        <Body d={`M${x - 15} ${top}V106Q${x} 114 ${x + 15} 106V${top}Z`} fill={fill} shade={7} />
        <ellipse cx={x} cy={top} rx="15" ry="6" fill={CREAM} /><Lines d={`M${x - 7} ${top}Q${x} ${top - 5} ${x + 6} ${top}Q${x} ${top + 4} ${x - 2} ${top}`} />
      </g>
    );
    return (
      <>
        {roll(38, 16, p.b, -9)}{roll(86, 22, p.a, 9)}{roll(60, 12, p.fill, 0)}
        <path d="M20 72H100V84H20Z" fill={GOLD} strokeWidth="2.5" />
        <path d="M60 78C44 62 38 74 44 78C38 84 44 94 60 78C76 62 82 74 76 78C82 84 76 94 60 78Z" fill="#D93A3A" strokeWidth="2.5" /><Dot x={60} y={78} r={4} fill="#D93A3A" />
      </>
    );
  },
  notebook: (p) => (
    <>
      <path d={box(28, 10, 78, 101, 4)} fill={CREAM} />
      <Body d={box(20, 6, 80, 102, 5)} fill={p.fill} shade={6} />
      <path d="M80 6H89V108H80Z" fill={p.b} strokeWidth="2.5" />
      <Label d={box(34, 28, 38, 26, 3)}><Lines d="M41 37H65M41 45H58" /></Label>
      {[18, 32, 46, 60, 74, 88, 100].map((y) => <path key={y} d={`M12 ${y}H26`} strokeWidth="4" stroke="#17382F" />)}
      {[18, 32, 46, 60, 74, 88, 100].map((y) => <path key={y} d={`M12 ${y}H25`} strokeWidth="1.3" stroke={METAL} />)}
    </>
  ),
  pencils: (p) => {
    const pencil = (x: number, top: number, turn: number, colour: string) => (
      <g transform={`rotate(${turn} ${x} 100)`}>
        <path d={`M${x - 8} ${top + 18}L${x} ${top}L${x + 8} ${top + 18}Z`} fill="#F3D3A5" /><path d={`M${x - 3} ${top + 7}L${x} ${top}L${x + 3} ${top + 7}Z`} fill={colour} strokeWidth="2" />
        <path d={`M${x - 8} ${top + 18}H${x + 8}V100H${x - 8}Z`} fill={colour} /><Lines d={`M${x - 2} ${top + 20}V100`} w={1.8} />
      </g>
    );
    return (
      <>
        {pencil(42, 14, -14, "#4C86C6")}{pencil(78, 14, 14, "#D93A3A")}{pencil(51, 6, -4, GOLD)}{pencil(70, 10, 5, "#5BA36B")}
        <Body d="M24 56H96L91 106Q90 111 84 111H36Q30 111 29 106Z" fill={p.fill} shade={8} />
        <path d="M22 52H98V63H22Z" fill={p.b} strokeWidth="2.5" />
      </>
    );
  },
  stickers: (p) => (
    <>
      <path d="M12 8H88L108 28V111H12Z" fill={CREAM} />
      <Body d={star(38, 36, 19)} fill={p.a === "#FFFFFF" ? p.b : p.a} shade={4} />
      <Body d={heart(78, 50, 1.5)} fill="#E4647A" shade={4} />
      <Body d={round(38, 82, 17)} fill={p.fill} shade={4} />
      <Body d="M66 74H96V98H66Z" fill={GOLD} shade={4} /><Lines d="M72 82H90M72 90H84" />
      <path d="M88 8V28H108Z" fill={p.tint === "#FFFFFF" ? METAL : p.tint} />
    </>
  ),
  book: (p) => (
    <>
      <path d="M24 98H104V110H24Z" fill={CREAM} /><Lines d="M30 104H100" />
      <Body d="M16 14Q16 6 24 6H102V98H26Q16 98 16 108Z" fill={p.fill} shade={6} />
      <path d="M16 106V14Q16 6 25 6H30V98H26Q16 98 16 106ZM16 104Q16 111 25 111H104" fill="none" />
      <path d={box(42, 24, 48, 40, 3)} fill={CREAM} strokeWidth="2.5" />
      <Lines d="M50 36H82M56 46H76" w={3} /><path d={heart(66, 56, 0.3)} fill="#D93A3A" strokeWidth="1" />
      <path d="M84 98V119L89 114L94 119V98Z" fill="#D93A3A" strokeWidth="2.5" transform="translate(0 -4)" />
    </>
  ),
  tape: (p) => (
    <>
      <Body d="M50 92H108L103 98L110 104L104 111H50Z" fill={p.fill} shade={0} />
      <Body d={round(50, 63, 47)} fill={p.fill} shade={7} />
      <path d={round(50, 63, 25)} fill={KRAFT} /><path d={round(50, 63, 18)} fill="#FFF6F4" strokeWidth="2.5" />
    </>
  ),
  magnet: (p) => (
    <>
      <Body d="M12 104V56C12-8 108-8 108 56V104H78V56C78 32 42 32 42 56V104Z" fill={p.fill} shade={7} />
      <path d="M12 86H42V108H12ZM78 86H108V108H78Z" fill={METAL} />
      <Shine d="M24 54Q26 30 42 22" w={4.5} />
      <Lines d="M54 98L58 88M60 104V92M66 98L62 88" w={2.5} />
    </>
  ),
  kit: (p) => (
    <>
      <path d="M86 18L112 100" strokeWidth="6" /><path d="M86 18L111.5 99" stroke={METAL} strokeWidth="2" />
      <path d="M85 22C100 2 116 26 98 40S78 66 70 60" stroke={p.a === "#FFFFFF" ? p.b : p.a} strokeWidth="3" />
      <Body d="M22 40H76V94H22Z" fill={p.fill} shade={7} />
      <Lines d="M22 50H76M22 60H76M22 70H76M22 80H76" colour="#17382F" w={1.8} />
      <Body d="M12 24H86V34Q86 40 78 40H20Q12 40 12 34Z" fill={WOOD} shade={5} /><ellipse cx="49" cy="24" rx="37" ry="7" fill="#DDAA74" /><ellipse cx="49" cy="24" rx="8" ry="2.5" fill="#17382F" />
      <Body d="M20 94H78Q86 94 86 101V111H12V101Q12 94 20 94Z" fill={WOOD} shade={5} />
      <Body d={round(94, 99, 13)} fill={p.b} shade={3} />
      {[[90, 95], [98, 95], [90, 103], [98, 103]].map(([x, y]) => <Dot key={`${x}${y}`} x={x} y={y} r={1.7} fill="#17382F" line={0} />)}
    </>
  ),
  parcel: (p) => (
    <>
      <Body d={box(10, 34, 100, 77, 4)} fill={p.fill} shade={8} />
      <path d="M52 34H68V111H52ZM10 64H110V78H10Z" fill={p.b} strokeWidth="2.5" />
      <Body d="M60 34C36 4 14 12 22 28Q28 38 60 34C92 38 106 24 96 12C84 4 72 14 60 34Z" fill={p.b} shade={0} />
      <Lines d="M58 32Q44 18 32 22M62 32Q76 16 88 18" /><Dot x={60} y={33} r={6.5} fill={p.b} line={3} />
      <g transform="rotate(14 86 88)"><path d="M74 88L82 80H104V96H82Z" fill={CREAM} strokeWidth="2.5" /><Dot x={82} y={88} r={1.8} fill="#17382F" line={0} /></g>
    </>
  ),
};
