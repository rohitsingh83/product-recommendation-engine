import type { ReactNode } from "react";
import { Drawing, type Drawable } from "../drawing/Drawing";

const ARCH =
  "M20 186V100A20 20 0 0 1 27 68A20 20 0 0 1 48 43A20 20 0 0 1 77 28Q96 27 100 8Q104 27 123 28A20 20 0 0 1 152 43A20 20 0 0 1 173 68A20 20 0 0 1 180 100V186Z";

const HANGS = new Set(["bunting", "garland", "sign", "heart", "star", "bauble", "necklace", "earrings", "lights", "hook", "towel"]);

const hangs = (item: Drawable) => HANGS.has(item.kind) || (item.kind === "tlight" && /heart/i.test(item.title));

/** A taak: an arched wall niche with one product on its ledge. */
export function Niche({ item, seed, decorative = true, children }: {
  item?: Drawable; seed?: Drawable; decorative?: boolean; children?: ReactNode;
}) {
  return (
    <span className="niche">
      <svg className="niche-wall" viewBox="0 0 200 206" aria-hidden="true">
        <path d={ARCH} className="niche-line" />
        <path d={ARCH} className="niche-gap" />
        <path d={ARCH} className="niche-side" />
        <path d="M27 186V102A20 20 0 0 1 34 72A20 20 0 0 1 54 48A20 20 0 0 1 81 34Q97 33 100 17Q104 27 123 28A20 20 0 0 1 152 43A20 20 0 0 1 173 68A20 20 0 0 1 180 100V186Z" className="niche-back" />
        <path d="M14 197H186L180 204H20Z" className="niche-under" />
        <path d="M8 185H192V197H8Z" className="niche-ledge" />
      </svg>
      {item && <Drawing item={item} decorative={decorative} className={hangs(item) ? "niche-item hangs" : "niche-item"} />}
      {seed && <span className="niche-seed"><Drawing item={seed} decorative /></span>}
      {children}
    </span>
  );
}
