import { useState } from "react";
import { money, plural } from "../lib/format";
import { useRecommendations, useVisit } from "../lib/visit";
import { ItemRow, NicheLink } from "../parts/ItemCard";
import { Loading, Problem } from "../parts/Status";

export function Basket() {
  const { basket, remove, buy } = useVisit();
  const [receipt, setReceipt] = useState("");
  const total = basket.reduce((sum, i) => sum + i.price, 0);
  const pay = () => {
    setReceipt(`You bought ${plural(basket.length, "product")} for ${money(total)}. The shop wall has changed to match.`);
    buy(basket);
  };
  return (
    <>
      <section className="page narrow">
        <h1>Basket</h1>
        <div role="status">{receipt && !basket.length && <p className="receipt">{receipt}</p>}</div>
        {basket.length ? (
          <>
            <ul className="rows">
              {basket.map((item) => (
                <li key={item.id}>
                  <ItemRow item={item}><button className="button quiet" onClick={() => remove(item.id)} aria-label={`Remove ${item.title}`}>Remove</button></ItemRow>
                </li>
              ))}
            </ul>
            <div className="total"><span>Total</span><strong>{money(total)}</strong><button className="button" onClick={pay}>Buy</button></div>
            <p className="note">This is a demo. Nothing is charged.</p>
          </>
        ) : (
          <p>{!receipt && "Your basket is empty. "}<a href="#/">Go to the shop wall</a></p>
        )}
      </section>
      {basket.length > 0 && <BeforeYouGo />}
    </>
  );
}

function BeforeYouGo() {
  const { data, error, loading, retry } = useRecommendations("basket", 6);
  return (
    <section className="wall" aria-labelledby="before">
      <h2 id="before">Before you go</h2>
      {error && <Problem text={error} retry={retry} />}
      {!data && loading && <Loading what="ideas" />}
      {data?.items.length === 0 && <p>Nothing to add to this basket.</p>}
      {data && (
        <ul className="niches">
          {data.items.map((p) => <li key={p.id}><NicheLink item={p} seed={p.reason.seed} note={p.reason.text} /></li>)}
        </ul>
      )}
    </section>
  );
}
