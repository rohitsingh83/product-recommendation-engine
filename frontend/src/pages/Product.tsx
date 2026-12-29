import { useEffect } from "react";
import { Drawing } from "../drawing/Drawing";
import { useApi } from "../lib/api";
import { count, inTen, money, plural } from "../lib/format";
import type { Item, ItemDetail } from "../lib/types";
import { useVisit } from "../lib/visit";
import { ItemRow, NicheLink } from "../parts/ItemCard";
import { MonthChart } from "../parts/MonthChart";
import { Niche } from "../parts/Niche";
import { Loading, Problem } from "../parts/Status";

export function Product({ id }: { id: string }) {
  const { data, error, retry } = useApi<ItemDetail>(`items/${encodeURIComponent(id)}`);
  const { basket, add, view } = useVisit();
  const item = data?.item;
  useEffect(() => {
    if (!item) return;
    view(item);
    document.title = `${item.title}, Pasand`;
  }, [item, view]);

  if (error) return <section className="page"><h1>This product did not load</h1><Problem text={error} retry={retry} /><p><a href="#/">Go to the shop</a></p></section>;
  if (!data || !item) return <section className="page"><Loading what="the product" /></section>;
  const has = (i: Item) => basket.some((b) => b.id === i.id);

  return (
    <>
      <section className="product">
        <div className="product-wall"><Niche item={item} decorative={false} /></div>
        <div className="product-text">
          <h1>{item.title}</h1>
          <p className="product-price">{money(item.price)}</p>
          <p>
            {has(item)
              ? <a className="button" href="#/basket">In basket, go to basket</a>
              : <button className="button" onClick={() => add([item])}>Add to basket</button>}
          </p>
          <h2>Sold each month</h2>
          <p>{count(item.sold)} sold to {plural(data.buyers, "shopper")}</p>
          <MonthChart months={data.months} />
        </div>
      </section>
      <div className="page">
        <section aria-labelledby="together" className="two">
          <div>
            <h2 id="together">Goes well with</h2>
            {data.together.length ? (
              <ul className="rows">
                {data.together.map((t) => (
                  <li key={t.item.id}><ItemRow item={t.item} note={`${inTen(t.share)} orders with this product had it too`} /></li>
                ))}
              </ul>
            ) : <p>Nothing is bought with this often enough to say.</p>}
          </div>
          {data.bundle && <Bundle items={data.bundle.items} orders={data.bundle.orders} lift={data.bundle.lift} />}
        </section>
      </div>
      {data.similar.length > 0 && (
        <section className="wall" aria-labelledby="similar">
          <h2 id="similar">Similar products</h2>
          <ul className="niches eight">{data.similar.map((s) => <li key={s.id}><NicheLink item={s} /></li>)}</ul>
        </section>
      )}
    </>
  );
}

function Bundle({ items, orders, lift }: { items: Item[]; orders: number; lift: number }) {
  const { basket, add } = useVisit();
  const all = items.every((i) => basket.some((b) => b.id === i.id));
  return (
    <div className="bundle">
      <h2>Bought as a set</h2>
      <div className="bundle-items">{items.map((i) => <Drawing key={i.id} item={i} />)}</div>
      <ul>{items.map((i) => <li key={i.id}>{i.title}<span className="note">{money(i.price)}</span></li>)}</ul>
      <p>
        <strong>{money(items.reduce((sum, i) => sum + i.price, 0))} for all {items.length}.</strong>{" "}
        {plural(orders, "order")} had them together{lift >= 1.5 && `, ${count(lift)} times more than chance would give`}.
      </p>
      {all ? <a className="button" href="#/basket">All in basket, go to basket</a> : <button className="button" onClick={() => add(items)}>Add all</button>}
    </div>
  );
}
