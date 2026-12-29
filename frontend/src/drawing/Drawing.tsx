import { memo, useId } from "react";
import { coloursFor, INK } from "./palette";
import { Pattern } from "./patterns";
import { shapes } from "./shapes";

export type Drawable = { id: string; title: string; kind: string; pattern: string; colours: string[] };

/** Patterns that only repeat the shape, like "hearts" on a heart, are left out. */
const ECHO: Record<string, string> = { heart: "hearts", star: "stars", bird: "birds", flower: "flowers", doll: "dolly" };

const isPlain = ({ kind, pattern, title }: Drawable) =>
  !pattern || pattern === "plain" || ECHO[kind] === pattern || (pattern === "hearts" && kind === "tlight" && /heart/i.test(title));

type Props = {
  item: Drawable;
  /** Set when the title is already written next to the drawing. */
  decorative?: boolean;
  className?: string;
};

/** A product, drawn from what its title says. */
export const Drawing = memo(function Drawing({ item, decorative, className }: Props) {
  const id = "p" + useId().replace(/\W/g, "");
  const colours = coloursFor(item.id, item.colours);
  const plain = isPlain(item);
  const draw = shapes[item.kind] ?? shapes.parcel;
  const name = decorative ? { "aria-hidden": true } : { role: "img", "aria-label": `Drawing of ${item.title}` };
  return (
    <svg className={className ? `drawing ${className}` : "drawing"} viewBox="0 0 120 116" {...name}>
      {!plain && <defs><Pattern id={id} name={item.pattern} {...colours} /></defs>}
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {draw({ ...colours, fill: plain ? colours.a : `url(#${id})`, title: item.title })}
      </g>
    </svg>
  );
});
