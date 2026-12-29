import { useLayoutEffect, useRef } from "react";
import { money } from "../../lib/format";
import type { Item, Pick } from "../../lib/types";
import { Niche } from "../../parts/Niche";

type Props = {
  items: Pick[];
  chosen?: string;
  onOpen: (item: Item, pick: Pick, place: number) => void;
  onSeed: (id?: string) => void;
};

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Moves products that stay to their new places, and lets new ones step in. */
function useGlide(items: Pick[]) {
  const list = useRef<HTMLUListElement>(null);
  const spots = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const old = spots.current;
    const now = new Map<string, { x: number; y: number }>();
    for (const el of list.current?.children ?? []) {
      if (!(el instanceof HTMLElement) || !el.dataset.id) continue;
      const spot = { x: el.offsetLeft, y: el.offsetTop };
      now.set(el.dataset.id, spot);
      if (!old.size || calm()) continue;
      const from = old.get(el.dataset.id);
      if (!from) {
        el.animate([{ opacity: 0, transform: "scale(.82)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 260, easing: "ease-out", fill: "backwards" });
      } else if (from.x !== spot.x || from.y !== spot.y) {
        el.animate([{ transform: `translate(${from.x - spot.x}px, ${from.y - spot.y}px)`, zIndex: 1 }, { transform: "none", zIndex: 1 }], { duration: 560, easing: "cubic-bezier(.3,.8,.3,1)" });
      }
    }
    spots.current = now;
  }, [items]);
  useLayoutEffect(() => {
    if (!list.current) return;
    const watch = new ResizeObserver(() => {
      for (const el of list.current?.children ?? []) {
        if (el instanceof HTMLElement && el.dataset.id) spots.current.set(el.dataset.id, { x: el.offsetLeft, y: el.offsetTop });
      }
    });
    watch.observe(list.current);
    return () => watch.disconnect();
  }, []);
  return list;
}

export function Wall({ items, chosen, onOpen, onSeed }: Props) {
  const list = useGlide(items);
  return (
    <ul className="niches" ref={list}>
      {items.map((pick, place) => (
        <li key={pick.id} data-id={pick.id}>
          <button
            className={pick.id === chosen ? "shelf-item chosen" : "shelf-item"}
            onClick={() => onOpen(pick, pick, place)}
            onPointerEnter={() => onSeed(pick.reason.seed?.id)} onPointerLeave={() => onSeed()}
            onFocus={() => onSeed(pick.reason.seed?.id)} onBlur={() => onSeed()}
          >
            <Niche item={pick} seed={pick.reason.seed} />
            <span className="shelf-title">{pick.title}</span>
            <span className="shelf-price">{money(pick.price)}</span>
            <span className="shelf-note">{pick.reason.text}</span>
            {pick.explored && <span className="trying">Trying this out</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
