import type { ReactNode } from "react";
import { Drawing } from "../drawing/Drawing";
import { money } from "../lib/format";
import { itemLink } from "../lib/router";
import type { Item } from "../lib/types";
import { Niche } from "./Niche";

/** A plain row: small drawing, title, price and a note. */
export function ItemRow({ item, note, children }: { item: Item; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="item-row">
      <Drawing item={item} decorative />
      <div className="item-row-text">
        <a href={itemLink(item.id)}>{item.title}</a>
        <span className="note">{money(item.price)}</span>
        {note && <span className="note">{note}</span>}
      </div>
      {children}
    </div>
  );
}

/** A niche that links to the product's page. */
export function NicheLink({ item, note, seed }: { item: Item; note?: ReactNode; seed?: Item }) {
  return (
    <a className="shelf-item" href={itemLink(item.id)}>
      <Niche item={item} seed={seed} />
      <span className="shelf-title">{item.title}</span>
      <span className="shelf-price">{money(item.price)}</span>
      {note && <span className="shelf-note">{note}</span>}
    </a>
  );
}
