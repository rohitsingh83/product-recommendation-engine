import { useState } from "react";
import { useApi } from "../lib/api";
import { count, date, percent, plural } from "../lib/format";
import type { Method, Results as Numbers } from "../lib/types";
import { SpeedChart } from "../parts/SpeedChart";
import { Loading, Problem } from "../parts/Status";

type Measure = { key: "recall" | "ndcg" | "map" | "precision" | "hit" | "coverage" | "variety"; name: string; about: (k: number) => string; show: (n: number) => string };

const share = (n: number) => percent(n, 1);
const score = (n: number) => n.toFixed(3);

const MEASURES: Measure[] = [
  { key: "hit", name: "Any hit", about: (k) => `Out of 100 shoppers, how many bought at least one of the ${k} products shown to them.`, show: share },
  { key: "recall", name: "Found", about: (k) => `Of everything a shopper went on to buy, the share that was among the ${k} shown.`, show: share },
  { key: "precision", name: "Right picks", about: (k) => `Of the ${k} products shown, the share the shopper went on to buy.`, show: share },
  { key: "ndcg", name: "Good order", about: () => "Whether the right products came near the front. 1 is a perfect order. Also called NDCG.", show: score },
  { key: "map", name: "Clean order", about: () => "Whether few wrong products come before each right one. 1 is perfect. Also called MAP.", show: score },
  { key: "coverage", name: "Shop used", about: () => "The share of all products that were shown to somebody. Low means the same few again and again.", show: share },
  { key: "variety", name: "Variety", about: () => "How many different kinds of product one list holds, out of 10.", show: (n) => n.toFixed(1) },
];

export function Results() {
  const { data, error, retry } = useApi<Numbers>("results");
  return (
    <section className="page results">
      <h1>Results</h1>
      {error && <Problem text={error} retry={retry} />}
      {!data && !error && <Loading what="the results" />}
      {data && (
        <>
          <p>
            The orders from {date(data.window.from)} to {date(data.window.to)} were hidden from the recommender. It then had to
            guess what {plural(data.shoppers, "known shopper")} would buy for the first time in those days, with {data.k} products
            each. Simple methods got the same test.
          </p>
          <Compare methods={data.methods} k={data.k} />
          <h2>The rest of a basket</h2>
          <p>
            {plural(data.basket.shoppers, "order")} from the same days were cut in two. The recommender saw the first part, and had
            to guess the other new products in the order.
          </p>
          <Small methods={data.basket.methods} />
          <h2>A stranger with one product</h2>
          <p>
            The hardest test: {plural(data.cold.shoppers, "order")}, but only one product in the basket is known, and nothing about
            the shopper.
          </p>
          <Small methods={data.cold.methods} />
          <h2>Finding similar products</h2>
          <p>
            The search index finds most of the closest products by looking at only a few of the {count(data.items)} in the shop.
            Each point is one setting. In a shop this small, comparing with every product is still quicker, at{" "}
            {count(data.exact_us)} microseconds. The index pays off when there are many more products.
          </p>
          <SpeedChart points={data.ann} all={data.items} />
          <h2>Waiting time</h2>
          <p>
            Half of all walls were ready within {data.latency.p50.toFixed(1)} milliseconds, and 95 in 100 within {data.latency.p95.toFixed(1)} milliseconds.
            A blink takes over 100.
          </p>
        </>
      )}
    </section>
  );
}

function Small({ methods }: { methods: Method[] }) {
  return (
    <div className="table-wrap">
      <table className="numbers">
        <thead><tr><th scope="col">Method</th><th scope="col">Any hit</th><th scope="col">Found</th><th scope="col">Good order</th></tr></thead>
        <tbody>{methods.map((m) => <tr key={m.name}><th scope="row">{m.label}</th><td>{share(m.hit)}</td><td>{share(m.recall)}</td><td>{score(m.ndcg)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function Compare({ methods, k }: { methods: Method[]; k: number }) {
  const [key, setKey] = useState<Measure["key"]>("hit");
  const measure = MEASURES.find((m) => m.key === key)!;
  const most = Math.max(1e-9, ...methods.map((m) => m[key]));
  return (
    <>
      <h2>Pasand against simple methods</h2>
      <fieldset className="choices">
        <legend>Measure</legend>
        {MEASURES.map((m) => (
          <label key={m.key}><input type="radio" name="measure" checked={m.key === key} onChange={() => setKey(m.key)} /><span>{m.name}</span></label>
        ))}
      </fieldset>
      <p aria-live="polite">{measure.about(k)}</p>
      <ul className="bars">
        {methods.map((m) => (
          <li key={m.name} className={m.ours ? "ours" : undefined}>
            <span>{m.label}</span>
            <span className="bars-track"><i style={{ width: `${(m[key] / most) * 100}%` }} /></span>
            <strong>{measure.show(m[key])}</strong>
          </li>
        ))}
      </ul>
      <ul className="key"><li><i className="key-ours" />All methods combined</li><li><i className="key-simple" />One method alone</li></ul>
      <details>
        <summary>All the numbers</summary>
        <div className="table-wrap">
          <table className="numbers">
            <thead><tr><th scope="col">Method</th>{MEASURES.map((m) => <th key={m.key} scope="col">{m.name}</th>)}</tr></thead>
            <tbody>{methods.map((m) => <tr key={m.name}><th scope="row">{m.label}</th>{MEASURES.map((x) => <td key={x.key}>{x.show(m[x.key])}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <dl className="meanings">{MEASURES.map((m) => <div key={m.key}><dt>{m.name}</dt><dd>{m.about(k)}</dd></div>)}</dl>
      </details>
    </>
  );
}
