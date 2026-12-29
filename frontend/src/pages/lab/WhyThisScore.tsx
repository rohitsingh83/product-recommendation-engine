import { useState } from "react";
import { Drawing } from "../../drawing/Drawing";
import { useApi } from "../../lib/api";
import { count, plain, signed } from "../../lib/format";
import type { Tree } from "../../lib/types";
import { useLabItem, useLabShopper } from "../../lib/useDefaults";
import { shopperName } from "../../lib/words";
import { ItemSearch } from "../../parts/ItemSearch";
import { ShopperDialog } from "../../parts/ShopperDialog";
import { Loading, Problem } from "../../parts/Status";

const MOST_ROWS = 12;

export function WhyThisScore() {
  const product = useLabItem();
  const person = useLabShopper();
  const [choosing, setChoosing] = useState(false);
  const { item } = product;
  const { shopper } = person;
  const { data, error, retry } = useApi<Tree>(item && shopper ? `lab/tree?item=${encodeURIComponent(item.id)}&shopper=${encodeURIComponent(shopper.id)}` : null);
  return (
    <>
      <h2>What pushed a product up or down</h2>
      <p>
        Every product on the wall gets a score for the shopper in front of it. The score is a sum of small effects. Each fact
        about the product and the shopper pushes it up or down.
      </p>
      <div className="lab-pick">
        {item && <Drawing item={item} decorative />}
        <p>{item && <><strong>{item.title}</strong> for <strong>{shopper ? shopperName(shopper) : "a shopper"}</strong></>}</p>
        <ItemSearch label="Choose another product" placeholder="Try clock or heart" onPick={product.pick} />
        <button className="button quiet" onClick={() => setChoosing(true)}>Change shopper</button>
      </div>
      {product.error && <Problem text={product.error} retry={product.retry} />}
      {!product.error && person.error && <Problem text={person.error} retry={person.retry} />}
      {error && <Problem text={error} retry={retry} />}
      {!data && !error && !product.error && !person.error && <Loading what="the score" />}
      {data && <Steps tree={data} />}
      {choosing && <ShopperDialog onClose={() => setChoosing(false)} onPick={(s) => s && person.pick(s)} />}
    </>
  );
}

const readable = (v: number) => (Number.isInteger(v) ? count(v) : Math.abs(v) >= 100 ? count(v) : plain(v));

function Steps({ tree }: { tree: Tree }) {
  const sorted = [...tree.features].filter((f) => Math.abs(f.effect) >= 0.005).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const rest = sorted.slice(MOST_ROWS);
  const rows = sorted.slice(0, MOST_ROWS).map((f) => ({ label: f.label, value: readable(f.value), effect: f.effect }));
  if (rest.length) rows.push({ label: `${rest.length} smaller facts`, value: "", effect: rest.reduce((sum, f) => sum + f.effect, 0) });
  let level = tree.base;
  const bars = rows.map((r) => { const from = level; level += r.effect; return { ...r, from, to: level }; });
  const ends = [tree.base, tree.score, ...bars.map((b) => b.to)];
  const low = Math.min(...ends);
  const span = Math.max(...ends) - low || 1;
  const x = (v: number) => ((v - low) / span) * 100;
  const gap = tree.score - tree.base;
  return (
    <table className="steps">
      <caption>
        This product starts at the usual score of {plain(tree.base)} and {gap >= 0 ? "climbs" : "falls"} to <strong>{plain(tree.score)}</strong>. Only the order matters: a higher score earns a better place.
      </caption>
      <thead><tr><th scope="col">Fact</th><th scope="col">Value</th><th scope="col"><span className="hidden">Push, drawn</span></th><th scope="col">Push</th></tr></thead>
      <tbody>
        <tr className="steps-end"><th scope="row">Usual score</th><td /><td className="steps-track"><i className="mark" style={{ left: `${x(tree.base)}%` }} /></td><td>{plain(tree.base)}</td></tr>
        {bars.map((b) => (
          <tr key={b.label}>
            <th scope="row">{b.label}</th>
            <td>{b.value}</td>
            <td className="steps-track"><i className={b.effect >= 0 ? "up" : "down"} style={{ left: `${x(Math.min(b.from, b.to))}%`, width: `${Math.max(0.6, (Math.abs(b.effect) / span) * 100)}%` }} /></td>
            <td>{signed(b.effect)}</td>
          </tr>
        ))}
        <tr className="steps-end"><th scope="row">Final score</th><td /><td className="steps-track"><i className="mark" style={{ left: `${x(tree.score)}%` }} /></td><td>{plain(tree.score)}</td></tr>
      </tbody>
    </table>
  );
}
