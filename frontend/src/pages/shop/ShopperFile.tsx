import { useState } from "react";
import { Drawing } from "../../drawing/Drawing";
import { useApi } from "../../lib/api";
import { date, money, plural, roundMoney } from "../../lib/format";
import { itemLink } from "../../lib/router";
import type { Letter, ShopperDetail } from "../../lib/types";
import { Loading, Problem } from "../../parts/Status";

export function ShopperFile({ id }: { id: string }) {
  const { data, error, retry } = useApi<ShopperDetail>(`shoppers/${encodeURIComponent(id)}`);
  const [writing, setWriting] = useState(false);
  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title">Past orders of shopper {id}</h2>
      {error && <Problem text={error} retry={retry} />}
      {!data && !error && <Loading what="past orders" />}
      {data && (
        <>
          <p>{plural(data.orders, "order")} since {date(data.first)}, {roundMoney(data.spent)} in all. The last was on {date(data.last)}.</p>
          <ul className="orders">
            {data.history.map((order, i) => (
              <li key={i}>
                <div><strong>{date(order.date)}</strong><span className="note">{money(order.total)}</span></div>
                <div className="orders-items">
                  {order.items.map((item) => (
                    <a key={item.id} href={itemLink(item.id)} title={item.title} aria-label={item.title}><Drawing item={item} decorative /></a>
                  ))}
                  {order.more > 0 && <span className="note">and {order.more} more</span>}
                </div>
              </li>
            ))}
          </ul>
          <button className="button" aria-expanded={writing} onClick={() => setWriting(!writing)}>{writing ? "Put the email away" : "Write to them"}</button>
          {writing && <LetterPreview id={id} />}
        </>
      )}
    </section>
  );
}

function LetterPreview({ id }: { id: string }) {
  const { data, error, retry } = useApi<Letter>(`shoppers/${encodeURIComponent(id)}/letter`);
  if (error) return <Problem text={error} retry={retry} />;
  if (!data) return <Loading what="the email" />;
  return (
    <article className="letter" aria-label="Email preview">
      <p className="note">Preview only. Nothing is sent.</p>
      <h3>{data.subject}</h3>
      <div className="letter-seed">
        <Drawing item={data.seed} decorative />
        <p>Hello. On {date(data.seed_date)} you bought {data.seed.title}. You may like these too.</p>
      </div>
      <ul className="letter-items">
        {data.items.map((item) => (
          <li key={item.id}>
            <a href={itemLink(item.id)}><Drawing item={item} decorative />{item.title}</a>
            <span className="note">{money(item.price)}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
