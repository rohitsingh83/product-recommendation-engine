import { useState } from "react";
import { Drawing } from "../drawing/Drawing";
import { useApi, useDebounced } from "../lib/api";
import { plural } from "../lib/format";
import type { NewItem } from "../lib/types";
import { shopperName } from "../lib/words";
import { ItemRow } from "../parts/ItemCard";
import { Niche } from "../parts/Niche";
import { Problem } from "../parts/Status";

const EXAMPLES = [
  { title: "Blue spotty teapot", price: "8.95" },
  { title: "Lunch bag woodland animals", price: "1.65" },
  { title: "Vintage union jack cushion", price: "6.50" },
];

export function NewProduct() {
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("2.95");
  const wanted = useDebounced(title.trim(), 350);
  const cost = useDebounced(Number(price), 350);
  const priceOk = Number(price) > 0 && Number.isFinite(Number(price));
  const ready = wanted.length > 1 && cost > 0;
  const { data, error, loading, retry } = useApi<NewItem>(ready ? "new-item" : null, { title: wanted, price: cost }, { keep: true });
  const result = title.trim() ? data : undefined;

  return (
    <>
      <section className="product">
        <div className="product-wall"><Niche item={result?.item} decorative={false} /></div>
        <div className="product-text">
          <h1>Add a product nobody has bought</h1>
          <p>Most shops have to wait for sales before they can recommend something new. Here the title and price are enough to start.</p>
          <form className="new-form" onSubmit={(e) => e.preventDefault()}>
            <label className="field grow"><span>Title</span><input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Blue spotty teapot" /></label>
            <label className="field"><span>Price in £</span><input value={price} inputMode="decimal" aria-invalid={!priceOk} onChange={(e) => setPrice(e.target.value)} /></label>
          </form>
          {!priceOk && <p role="alert">Enter a price above zero, like 2.95.</p>}
          <p className="examples">Or try{" "}
            {EXAMPLES.map((e) => <button key={e.title} className="button quiet" onClick={() => { setTitle(e.title); setPrice(e.price); }}>{e.title}</button>)}
          </p>
          <p role="status" className="note">
            {!title.trim() ? "Type a title and the drawing appears in the niche."
              : loading ? "Reading the title"
              : result && !error ? reading(result) : ""}
          </p>
          {error && <Problem text={error} retry={retry} />}
        </div>
      </section>
      {result && (
        <div className="page two">
          <section aria-labelledby="want">
            <h2 id="want">Most likely to want it</h2>
            <ul className="rows wants">
              {result.shoppers.map(({ shopper, because }) => (
                <li key={shopper.id}>
                  <Drawing item={because} decorative />
                  <div>
                    <strong>{shopperName(shopper)}</strong>
                    <span className="note">{shopper.country}, {plural(shopper.orders, "order")}</span>
                    <span>Because they bought {because.title}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="alike">
            <h2 id="alike">Similar products in the shop</h2>
            <ul className="rows">{result.similar.map((i) => <li key={i.id}><ItemRow item={i} /></li>)}</ul>
          </section>
        </div>
      )}
    </>
  );
}

const KINDS: Record<string, string> = {
  tlight: "t-light holder", cakestand: "cake stand", cakecases: "cake cases", lunchbag: "lunch bag", lunchbox: "lunch box",
  eggcup: "egg cup", hotwater: "hot water bottle", hairclip: "hair clip",
};
const PATTERNS: Record<string, string> = {
  bigspots: "big spots", flag: "Union Jack flag", leopard: "leopard print", dolly: "dolls", spaceboy: "spaceboy", vintage: "vintage roses",
};

function reading({ item }: NewItem) {
  const kind = item.kind === "parcel" ? "no known kind of product, so it is drawn as a parcel" : `a ${KINDS[item.kind] ?? item.kind}`.replace(/^a ([aeiou])/, "an $1");
  const pattern = item.pattern && item.pattern !== "plain" ? `, pattern: ${PATTERNS[item.pattern] ?? item.pattern}` : "";
  const colours = item.colours.length ? `, colour: ${item.colours.join(" and ")}` : "";
  return `The title was read as ${kind}${pattern}${colours}.`;
}
