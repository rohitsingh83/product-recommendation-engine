import { useState } from "react";
import { Drawing } from "../../drawing/Drawing";
import { money, ordinal } from "../../lib/format";
import { itemLink } from "../../lib/router";
import type { Item, Pick } from "../../lib/types";
import { useVisit } from "../../lib/visit";

export type Chosen = { item: Item; pick?: Pick; place?: number };

/** The opened product, on a counter along the bottom of the window. */
export function Counter({ chosen: { item, pick, place }, onClose }: { chosen: Chosen; onClose: () => void }) {
  const { basket, add, buy } = useVisit();
  const [bought, setBought] = useState("");
  const inBasket = basket.some((b) => b.id === item.id);
  return (
    <section className="counter" aria-label="Opened product">
      <Drawing item={item} decorative />
      <div className="counter-text">
        <h2>{item.title}</h2>
        <p>
          <strong>{money(item.price)}</strong>
          {pick && place !== undefined && (
            <span> {pick.reason.text}. {standing(place, pick.rank_before)}</span>
          )}
        </p>
      </div>
      <div className="counter-buttons">
        {bought === item.id ? <span role="status">Bought</span> : (
          <>
            {inBasket ? <a className="button light" href="#/basket">In basket</a> : <button className="button light" onClick={() => add([item])}>Add to basket</button>}
            <button className="button outline" onClick={() => { buy([item]); setBought(item.id); }}>Buy now</button>
          </>
        )}
        <a className="button outline" href={itemLink(item.id)}>Full page</a>
        <button className="button outline" onClick={onClose}>Close</button>
      </div>
    </section>
  );
}

function standing(place: number, before: number) {
  if (place === before) return `It stood ${ordinal(place + 1)}, the same as by score alone.`;
  return `It stood ${ordinal(place + 1)}. By score alone it would be ${ordinal(before + 1)}.`;
}
