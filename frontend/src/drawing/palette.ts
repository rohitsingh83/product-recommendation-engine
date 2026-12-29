export type Paint = {
  /** the patterned fill */
  fill: string;
  /** main and second colour, flat */
  a: string;
  b: string;
  /** a pale tint of the main colour */
  tint: string;
  title: string;
};

type Tone = { base: string; tint: string; partner: string };

export const INK = "#17382F";
export const CREAM = "#FFF9EC";
export const METAL = "#C3CFD2";
export const WOOD = "#CC935E";
export const GOLD = "#EDB53A";
export const GLASS = "#DDF0F0";
export const FLAME = "#F6921E";

const TONES: Record<string, Tone> = {
  red: { base: "#D93A3A", tint: "#F9D3CC", partner: "#FFF9EC" },
  pink: { base: "#F07FA0", tint: "#FDDDE5", partner: "#FFF9EC" },
  blue: { base: "#4C86C6", tint: "#D3E4F5", partner: "#FFF9EC" },
  green: { base: "#5BA36B", tint: "#D8EDD9", partner: "#FFF9EC" },
  white: { base: "#FFFFFF", tint: "#FFFFFF", partner: "#E4647A" },
  ivory: { base: "#FBEFCF", tint: "#FFF9EC", partner: "#C8785A" },
  black: { base: "#3B4147", tint: "#D9DDE0", partner: "#FFF9EC" },
  silver: { base: "#C3CFD2", tint: "#EDF2F3", partner: "#5F86A8" },
  gold: { base: "#E9B441", tint: "#FBEBC2", partner: "#A8443F" },
  yellow: { base: "#F8CF4A", tint: "#FDF1C6", partner: "#3F8F9B" },
  orange: { base: "#EF8636", tint: "#FCE0C6", partner: "#FFF9EC" },
  purple: { base: "#8C68B5", tint: "#E5DAF1", partner: "#FFF9EC" },
  turquoise: { base: "#3FB3AE", tint: "#CFEFEB", partner: "#FFF9EC" },
  brown: { base: "#A06A45", tint: "#EBD9CA", partner: "#FFF1D6" },
  grey: { base: "#98A3A8", tint: "#E4E9EB", partner: "#FFF9EC" },
  clear: { base: "#DDF0F0", tint: "#F3FBFB", partner: "#6FAEB5" },
};

/** Pairs used when the title names no colour. */
const PAIRS: [string, string][] = [
  ["red", "ivory"], ["turquoise", "yellow"], ["pink", "green"], ["blue", "ivory"], ["yellow", "red"],
  ["green", "ivory"], ["purple", "yellow"], ["orange", "ivory"], ["ivory", "blue"], ["turquoise", "ivory"],
  ["pink", "ivory"], ["ivory", "red"],
];

export function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function coloursFor(id: string, colours: string[]) {
  const known = colours.filter((c) => c in TONES);
  const names = known.length ? known : PAIRS[hash(id) % PAIRS.length];
  const main = TONES[names[0]];
  const second = names[1] ? TONES[names[1]].base : main.partner;
  return { a: main.base, b: second, tint: main.tint };
}
