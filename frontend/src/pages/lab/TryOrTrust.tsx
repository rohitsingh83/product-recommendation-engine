import { useState } from "react";
import { Drawing, type Drawable } from "../../drawing/Drawing";
import { useApi } from "../../lib/api";
import { count, percent } from "../../lib/format";
import type { Bandit } from "../../lib/types";
import { LineChart } from "../../parts/LineChart";
import { Loading, Problem } from "../../parts/Status";

const draw = (kind: string, pattern: string, colour: string): Drawable => ({ id: kind, title: kind, kind, pattern, colours: [colour] });
const ARMS = [
  { name: "Mug", art: draw("mug", "spots", "green") },
  { name: "Clock", art: draw("clock", "plain", "purple") },
  { name: "Teapot", art: draw("teapot", "plain", "yellow") },
  { name: "Bag", art: draw("bag", "stripes", "blue") },
  { name: "Cushion", art: draw("cushion", "hearts", "pink") },
];

const RULES = {
  greedy: { name: "Trust", about: "Always show the product with the best record so far." },
  epsilon: { name: "Mostly trust", about: "Show the best so far, but now and then show any product at random." },
  thompson: { name: "Try while unsure", about: "Show a product more often the more likely it is to be the best. This is Thompson sampling, the way the shop wall tries new things." },
};

type Run = { rates: number[]; rounds: number; seed: number };

export function TryOrTrust() {
  const [rates, setRates] = useState(["4", "6", "9"]);
  const [rounds, setRounds] = useState(5000);
  const [run, setRun] = useState<Run>({ rates: [0.04, 0.06, 0.09], rounds: 5000, seed: 1 });
  const { data, error, loading, retry } = useApi<Bandit>("lab/bandit", run, { keep: true });
  const [answered, setAnswered] = useState<{ data?: Bandit; run: Run }>({ run });
  if (data && !loading && answered.data !== data) setAnswered({ data, run });
  const ok = rates.every((r) => r.trim() !== "" && Number(r) >= 0 && Number(r) <= 100);

  return (
    <>
      <h2>When should a shop try something new?</h2>
      <p>
        The shop has room to show one product to each visitor, and does not know which one people click most. Showing the best so
        far is safe, but a better one may never get its chance. Set how often each product would really be clicked, then see
        three ways of choosing.
      </p>
      <form className="arms" onSubmit={(e) => { e.preventDefault(); if (ok) setRun({ rates: rates.map((r) => Number(r) / 100), rounds, seed: run.seed + 1 }); }}>
        <ul>
          {rates.map((rate, i) => (
            <li key={i}>
              <Drawing item={ARMS[i].art} decorative />
              <label className="field">
                <span>{ARMS[i].name}</span>
                <span className="percent"><input type="number" min="0" max="100" step="any" value={rate} aria-label={`${ARMS[i].name}, clicks per 100 visitors`} onChange={(e) => setRates(rates.map((r, j) => (j === i ? e.target.value : r)))} />%</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="arms-buttons">
          <button type="button" className="button quiet" disabled={rates.length >= 5} onClick={() => setRates([...rates, "5"])}>Add a product</button>
          <button type="button" className="button quiet" disabled={rates.length <= 3} onClick={() => setRates(rates.slice(0, -1))}>Remove one</button>
          <label className="field row"><span>Visitors</span>
            <select value={rounds} onChange={(e) => setRounds(Number(e.target.value))}>{[1000, 5000, 20000].map((n) => <option key={n} value={n}>{count(n)}</option>)}</select>
          </label>
          <button className="button" disabled={!ok}>{loading ? "Running" : "Run"}</button>
        </div>
        {!ok && <p role="alert">Each rate must be a number from 0 to 100.</p>}
      </form>
      {error && <Problem text={error} retry={retry} />}
      {!data && !error && <Loading what="the visitors" />}
      {answered.data && <Outcome key={answered.run.seed} result={answered.data} rates={answered.run.rates} />}
    </>
  );
}

function Outcome({ result, rates }: { result: Bandit; rates: number[] }) {
  const { checkpoints, policies, best } = result;
  const [at, setAt] = useState(checkpoints.length - 1);
  if (!checkpoints.length) return <p>The run had no visitors. Choose more and run it again.</p>;
  return (
    <div className="outcome">
      {result.runs > 1 && <p>Average of {count(result.runs)} runs, because a single run is partly luck.</p>}
      <LineChart
        label="Clicks as visitors arrive, for each way of choosing. The table below has the numbers."
        x={checkpoints} at={at} onMove={setAt} xName="Visitors" yName="Clicks" format={count}
        series={[{ name: "best", values: best, className: "line-best" }, ...policies.map((p) => ({ name: p.name, values: p.clicks, className: `line-${p.name}` }))]}
      />
      <label className="slider">
        <span className="slider-label">After {count(checkpoints[at])} visitors</span>
        <input type="range" min={0} max={checkpoints.length - 1} value={at} onChange={(e) => setAt(Number(e.target.value))} />
      </label>
      <ul className="rules">
        <li>
          <h3><i className="swatch line-best" />Knowing the answer</h3>
          <p>Always shows the product people click most. No shop can do this. It is the line to beat.</p>
          <p className="rules-clicks"><strong>{count(best[at])}</strong> clicks</p>
        </li>
        {policies.map((p) => (
          <li key={p.name}>
            <h3><i className={`swatch line-${p.name}`} />{RULES[p.name].name}</h3>
            <p>{RULES[p.name].about}</p>
            <p className="rules-clicks"><strong>{count(p.clicks[at])}</strong> clicks</p>
            <Shares shown={p.shown[at]} rates={rates} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How often each product was shown, as one split bar. */
function Shares({ shown, rates }: { shown: number[]; rates: number[] }) {
  const total = Math.max(1, shown.reduce((a, b) => a + b, 0));
  const top = Math.max(...rates);
  return (
    <figure className="shares">
      <figcaption>How often each was shown. Dark is the best one.</figcaption>
      <div className="shares-bar" aria-hidden="true">{shown.map((n, i) => <i key={i} className={rates[i] === top ? "top-arm" : undefined} style={{ flexGrow: n }} />)}</div>
      <ul>
        {shown.map((n, i) => <li key={i}>{ARMS[i].name} {percent(n / total)}</li>)}
      </ul>
    </figure>
  );
}
