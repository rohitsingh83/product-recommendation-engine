import { CREAM, GLASS, GOLD, INK, METAL, WOOD } from "./palette";
import { Body, box, Dot, Flame, heart, Label, Lines, round, Shine, Strap } from "./parts";
import type { Shapes } from "./shapes";

const CUP_DARK = "#7A4A33";

export const kitchen: Shapes = {
  mug: (p) => /glass|goblet/i.test(p.title) && !/mug|beaker/i.test(p.title) ? (
    <>
      <path d="M60 74V104" strokeWidth="9" /><path d="M60 74V104" stroke={GLASS} strokeWidth="4" />
      <Body d="M32 103Q60 96 88 103V111H32Z" fill={GLASS} shade={4} />
      <path d="M30 8H90C96 48 84 74 60 76C36 74 24 48 30 8Z" fill={GLASS} />
      <Body d="M28 32H92C92 58 82 74 60 76C38 74 28 58 28 32Z" fill={p.fill} shade={6} />
      <Shine d="M38 18V26M38 40Q40 54 47 62" />
    </>
  ) : (
    <>
      <Strap d="M82 54C112 48 112 94 82 90" colour={p.a} w={7} />
      <Body d="M20 34V98Q20 110 34 110H72Q86 110 86 98V34Z" fill={p.fill} shade={8} />
      <ellipse cx="53" cy="34" rx="33" ry="9" fill={CREAM} />
      <path d="M27 36C34 29 72 29 79 36C72 43 34 43 27 36Z" fill={CUP_DARK} strokeWidth="2" />
    </>
  ),
  teacup: (p) => (
    <>
      <Body d="M8 98H112C106 112 84 112 60 112S14 112 8 98Z" fill={p.b} shade={4} />
      <Strap d="M88 54C114 48 108 84 80 82" colour={p.b} w={5} />
      <Body d="M44 92H70L74 102H40Z" fill={p.a} shade={4} />
      <Body d="M16 44H94C94 74 80 94 55 94S16 74 16 44Z" fill={p.fill} shade={8} />
      <ellipse cx="55" cy="44" rx="39" ry="9" fill={CREAM} />
      <path d="M24 46C32 39 78 39 86 46C78 52 32 52 24 46Z" fill={CUP_DARK} strokeWidth="2" />
      <Lines d="M44 28q-5-6 0-11t0-11M62 28q-5-6 0-11t0-11" w={2.5} />
    </>
  ),
  plate: (p) => (
    <>
      <path d="M30 112L44 88M90 112L76 88" strokeWidth="7" />
      <path d="M30 112L44 88M90 112L76 88" stroke={WOOD} strokeWidth="3" />
      <Body d={round(60, 58, 50)} fill={p.fill} shade={6} />
      <path d={round(60, 58, 31)} fill={CREAM} strokeWidth="2" />
      <Lines d={round(60, 58, 25)} colour={p.b === CREAM ? p.a : p.b} w={2.5} />
      <path d={heart(60, 58, 1.1)} fill={p.a} strokeWidth="2" />
    </>
  ),
  bowl: (p) => (
    <>
      <Body d="M42 100H78L82 111H38Z" fill={p.b} shade={5} />
      <Body d="M8 50H112C112 82 92 104 70 104H50C28 104 8 82 8 50Z" fill={p.fill} shade={9} />
      <ellipse cx="60" cy="50" rx="52" ry="12" fill={p.tint} />
      <path d="M20 53C34 46 86 46 100 53C86 60 34 60 20 53Z" fill="#17382F" opacity=".14" stroke="none" />
    </>
  ),
  jar: (p) => (
    <>
      <Body d="M32 34Q20 40 20 54V98Q20 111 34 111H86Q100 111 100 98V54Q100 40 88 34Z" fill={p.fill} shade={8} />
      <Body d={box(28, 20, 64, 15, 5)} fill={p.b} shade={5} />
      <Body d={round(60, 13, 8, 7)} fill={p.b} shade={3} />
      <Label d={box(36, 60, 48, 30, 6)} />
      <Lines d="M46 71H74M52 79H68" w={2.5} />
    </>
  ),
  bottle: (p) => (
    <>
      <Body d="M49 22H71V38C71 48 86 52 86 66V101Q86 111 76 111H44Q34 111 34 101V66C34 52 49 48 49 38Z" fill={p.fill} shade={7} />
      <Body d={box(46, 7, 28, 15, 4)} fill={p.b} shade={4} />
      <Label d="M34 70H86V96H34Z" />
      <path d={heart(60, 83, 0.9)} fill={p.a} strokeWidth="2" />
      <Shine d="M42 62Q44 56 50 53" />
    </>
  ),
  jug: (p) => (
    <>
      <Strap d="M84 30C116 26 114 80 90 82" colour={p.a} w={7} />
      <Body d="M14 18C24 28 34 16 48 16H86C82 34 80 40 90 56C100 74 94 98 84 110H36C24 98 20 74 30 54C36 40 24 34 14 18Z" fill={p.fill} shade={8} />
      <path d="M14 18C24 28 34 16 48 16H86C80 27 34 34 14 18Z" fill={p.b} />
      <Lines d="M30 101H90" w={2.5} />
    </>
  ),
  teapot: (p) => (
    <>
      <Strap d="M88 52C122 42 118 96 86 94" colour={p.b} w={6} />
      <Body d="M34 88C14 84 18 58 4 48L16 40C30 50 28 60 38 62Z" fill={p.b} shade={4} />
      <Body d="M36 106H82V112H36Z" fill={p.b} shade={0} />
      <Body d="M59 38C88 38 100 58 98 76C96 96 82 108 72 108H46C36 108 22 96 22 76C22 58 32 38 59 38Z" fill={p.fill} shade={8} />
      <Body d="M38 42C40 24 78 24 80 42Q59 50 38 42Z" fill={p.b} shade={4} />
      <Body d={round(59, 20, 7)} fill={p.a} shade={3} />
    </>
  ),
  tray: (p) => (
    <>
      <Body d={box(4, 34, 112, 76, 20)} fill={p.b} shade={6} />
      <path d={box(20, 45, 80, 54, 10)} fill={p.fill} strokeWidth="2.5" />
      <path d={box(9, 60, 6, 24, 3)} fill={CREAM} strokeWidth="2" />
      <path d={box(105, 60, 6, 24, 3)} fill={CREAM} strokeWidth="2" />
    </>
  ),
  cutlery: (p) => (
    <>
      <path d="M16 12V34Q16 44 25 45V62H33V45Q42 44 42 34V12M25 12V32M33 12V32" fill={METAL} />
      <path d="M54 62V12Q70 14 70 40V62Z" fill={METAL} />
      <path d="M90 62V46C78 42 78 12 94 12S110 42 98 46V62Z" fill={METAL} />
      <Shine d="M61 24V52M89 22V32" w={3} />
      <Body d={box(21, 60, 16, 51, 7)} fill={p.fill} shade={4} />
      <Body d={box(54, 60, 16, 51, 7)} fill={p.fill} shade={4} />
      <Body d={box(86, 60, 16, 51, 7)} fill={p.fill} shade={4} />
      {[29, 62, 94].map((x) => <Dot key={x} x={x} y={102} r={1.8} fill={CREAM} line={1.5} />)}
    </>
  ),
  cakestand: (p) =>
    /\b(3|three|2|two) ?tier|regency/i.test(p.title) ? (
      <>
        <Strap d="M60 16V110" colour={GOLD} w={4} />
        <circle cx="60" cy="10" r="6" fill="none" strokeWidth="6.5" /><circle cx="60" cy="10" r="6" fill="none" stroke={GOLD} strokeWidth="2.5" />
        {[[40, 22], [68, 35], [97, 50]].map(([y, w], i) => (
          <g key={y}>
            {i > 0 && [-0.55, 0.55].map((s) => (
              <g key={s} transform={`translate(${60 + s * w} ${y})`}>
                <path d="M-9-7H9L6 1H-6Z" fill={p.b} strokeWidth="2" /><path d="M-9-7Q-9-15 0-16Q9-15 9-7Z" fill="#F7B7C6" strokeWidth="2" /><Dot x={0} y={-17} r={2.5} fill="#D93A3A" line={1.5} />
              </g>
            ))}
            <Body d={`M${60 - w} ${y}H${60 + w}C${60 + w - 6} ${y + 14} ${60 + w * 0.5} ${y + 13} 60 ${y + 13}S${60 - w + 6} ${y + 14} ${60 - w} ${y}Z`} fill={p.fill} shade={5} />
          </g>
        ))}
      </>
    ) : (
      <>
        <Body d="M50 72H70C70 94 78 100 88 111H32C42 100 50 94 50 72Z" fill={p.a} shade={6} />
        <Body d="M26 26H94V54H26Z" fill="#C98A56" shade={6} />
        <path d="M22 28Q22 16 40 16H80Q98 16 98 28V36Q92 46 86 36Q80 46 73 36Q66 48 60 36Q54 46 47 36Q40 46 34 36Q28 46 22 36Z" fill={CREAM} />
        <Dot x={60} y={11} r={6} fill="#D93A3A" line={3} />
        <Body d="M6 54H114V62Q108 74 102 64Q96 76 88 65Q80 77 70 65Q60 77 50 65Q40 77 32 65Q24 76 18 64Q12 74 6 62Z" fill={p.fill} shade={5} />
      </>
    ),
  cakecases: (p) => (
    <>
      <path d="M22 60C10 44 26 34 34 36C34 16 60 8 74 22C90 20 98 34 92 42C104 46 104 58 98 62Z" fill="#FBC7D3" />
      <Lines d="M36 50Q52 60 66 48M56 32Q68 40 80 32" />
      <Dot x={58} y={12} r={7} fill="#D93A3A" line={3} />
      <Body d="M14 58L22 64L30 58L38 64L46 58L53 64L60 58L67 64L74 58L82 64L90 58L98 64L106 58L92 111H28Z" fill={p.fill} shade={8} />
      <Lines d="M30 66L38 108M46 66L50 108M74 66L70 108M90 66L82 108" />
    </>
  ),
  eggcup: (p) => (
    <>
      <Body d="M54 82H66C66 98 76 102 86 111H34C44 102 54 98 54 82Z" fill={p.a} shade={5} />
      <Body d="M60 8C78 8 88 34 88 52H32C32 34 42 8 60 8Z" fill="#F3CFA8" shade={6} />
      <Lines d="M44 28q3-1 3 2M74 24q2 2 0 4M58 40q3-2 4 1" />
      <Body d="M24 48H96C96 74 82 90 60 90S24 74 24 48Z" fill={p.fill} shade={8} />
    </>
  ),
  coaster: (p) => (
    <>
      <Body d={round(60, 50, 43)} fill={p.b} shade={5} />
      <path d={round(60, 50, 35)} fill={p.fill} strokeWidth="2.5" />
      <Lines d="M41 38A23 23 0 1 0 76 33" w={3} colour={CREAM} />
      <Body d="M14 84H106V104Q106 111 99 111H21Q14 111 14 104Z" fill={WOOD} shade={6} />
      <Lines d="M24 94H58M70 100H92" />
    </>
  ),
  basket: (p) => (
    <>
      <Strap d="M24 58C22 2 98 2 96 58" colour={WOOD} w={6} />
      <Body d="M12 58H108L97 105Q96 111 89 111H31Q24 111 23 105Z" fill="#D9A566" shade={8} />
      <Lines d="M18 80H102M22 95H98M36 66V80M60 66V80M84 66V80M48 80V95M72 80V95M27 80V95M94 80V95M38 95V110M60 95V110M82 95V110" />
      <Body d="M8 50H112V62Q106 76 99 64Q92 78 83 64Q76 78 68 64Q60 78 52 64Q44 78 36 64Q28 78 21 64Q14 76 8 62Z" fill={p.fill} shade={5} />
    </>
  ),
  tin: (p) => (
    <>
      <Body d="M10 72V100C10 114 110 114 110 100V72Z" fill={p.fill} shade={8} />
      <Body d="M7 62C7 50 113 50 113 62V72C113 86 7 86 7 72Z" fill={p.b} shade={6} />
      <Body d="M28 30V60C28 70 92 70 92 60V30Z" fill={p.fill} shade={7} />
      <Body d="M25 20C25 10 95 10 95 20V29C95 40 25 40 25 29Z" fill={p.b} shade={5} />
      <ellipse cx="60" cy="19" rx="35" ry="7" fill={p.b} strokeWidth="2" />
      <Body d={round(60, 13, 6, 5)} fill={p.a} shade={0} />
    </>
  ),
  lunchbox: (p) => (
    <>
      <Strap d="M42 40V28Q42 19 51 19H69Q78 19 78 28V40" colour={p.b} w={5} />
      <Body d={box(8, 38, 104, 73, 15)} fill={p.fill} shade={7} />
      <path d="M8 62H112" />
      <path d={box(25, 54, 14, 19, 3)} fill={METAL} strokeWidth="2.5" /><path d={box(81, 54, 14, 19, 3)} fill={METAL} strokeWidth="2.5" />
      <Label d={box(44, 74, 32, 22, 4)}><Lines d="M51 82H69M51 89H63" /></Label>
    </>
  ),
  scales: (p) => (
    <>
      <Body d="M10 16H110C108 34 92 40 60 40S12 34 10 16Z" fill={METAL} shade={6} />
      <Shine d="M24 23Q30 30 42 32" />
      <Body d="M52 39H68V50H52Z" fill={METAL} shade={0} />
      <Body d="M38 48H82Q92 48 95 60L105 104Q106 111 98 111H22Q14 111 15 104L25 60Q28 48 38 48Z" fill={p.fill} shade={7} />
      <path d={round(60, 78, 23)} fill={CREAM} />
      <Lines d="M60 59V64M41 78H46M79 78H74M46.5 64.5L50 68M73.5 64.5L70 68M46.5 91.5L50 88M73.5 91.5L70 88" />
      <path d="M60 78L70 66" stroke="#D93A3A" strokeWidth="3.5" /><Dot x={60} y={78} r={3.5} fill="#D93A3A" />
    </>
  ),
  napkins: (p) => (
    <>
      <path d={box(24, 27, 88, 84, 4)} fill={CREAM} /><path d={box(18, 21, 88, 84, 4)} fill={p.tint} />
      <Body d="M16 14H74L100 40V95Q100 99 96 99H16Q12 99 12 95V18Q12 14 16 14Z" fill={p.fill} shade={5} />
      <path d="M22 24H66M90 50V89H22V24" stroke={INK} strokeWidth="2" strokeDasharray="1 5" />
      <Body d="M74 14V36Q74 40 78 40H100Z" fill={p.b} shade={0} />
    </>
  ),
  tlight: (p) =>
    /candle ?stick|candelabra/i.test(p.title) ? (
      <>
        <Flame x={60} y={27} />
        <Lines d="M60 27V32" w={3} />
        <Body d="M51 32H69V66H51Z" fill="#FFF1CF" shade={4} />
        <Body d="M54 70H66C64 80 74 82 66 90C64 96 72 100 90 104V111H30V104C48 100 56 96 54 90C46 82 56 80 54 70Z" fill={p.fill} shade={5} />
        <Body d="M36 62H84Q82 73 70 73H50Q38 73 36 62Z" fill={p.fill} shade={5} />
      </>
    ) : /heart/i.test(p.title) ? (
      <>
        <Lines d="M60 6V24" w={3} />
        <path d="M60 110C16 80 8 60 12 44C16 20 48 18 60 40C72 18 104 20 108 44C112 60 104 80 60 110ZM60 94C88 74 95 60 93 49C89 32 68 36 60 58C52 36 31 32 27 49C25 60 32 74 60 94Z" fill={p.fill} fillRule="evenodd" />
        <circle cx="60" cy="27" r="4" fill="none" />
        <path d="M46 74H74V87Q74 91 69 91H51Q46 91 46 87Z" fill={METAL} />
        <path d="M60 70C67 63 66 56 60 48C54 56 53 63 60 70Z" fill="#F6921E" strokeWidth="2.5" />
        <Lines d="M60 70V74" w={2.5} />
        <Dot x={60} y={6} />
      </>
    ) : (
      <>
        <path d="M60 34C70 24 68 14 60 2C52 14 50 24 60 34Z" fill="#F6921E" /><path d="M60 30C64 26 63 22 60 17C57 22 56 26 60 30Z" fill="#FFE27A" stroke="none" />
        <Lines d="M60 32V42" w={3} />
        <Body d="M38 40H82V60H38Z" fill={METAL} shade={5} />
        <Body d="M16 50Q23 40 30 50Q37 60 45 50Q52 40 60 50Q68 60 75 50Q83 40 90 50Q97 60 104 50L95 98Q93 111 80 111H40Q27 111 25 98Z" fill={p.fill} shade={8} />
        <Shine d="M29 66L33 90" />
      </>
    ),
  soap: (p) => (
    <>
      <Body d={box(20, 50, 80, 44, 16)} fill={p.fill} shade={7} />
      <path d={round(60, 71, 25, 12)} fill={p.tint} strokeWidth="2" /><path d={heart(60, 71, 0.7)} fill={p.a} strokeWidth="1.5" />
      <Body d="M8 88H112Q108 111 90 111H30Q12 111 8 88Z" fill={p.b} shade={6} />
      {[[82, 34, 11], [100, 18, 7], [66, 22, 6]].map(([x, y, r]) => <g key={x}><Dot x={x} y={y} r={r} fill={GLASS} line={2.5} /><Shine d={`M${x - r * 0.4} ${y - r * 0.4}h.1`} /></g>)}
    </>
  ),
};
