import { useEffect, useState } from "react";
import { Drawing } from "../../drawing/Drawing";
import { count, ordinal, plain, plural } from "../../lib/format";
import type { Pick, Trace } from "../../lib/types";
import { SOURCES, sourceName } from "../../lib/words";

const ms = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} ms`;

export function TracePanel({ trace, shown, chosen }: { trace: Trace; shown: Pick[]; chosen?: string }) {
  const most = Math.max(1, ...trace.sources.map((s) => s.found));
  const total = trace.ms.find + trace.ms.rank + trace.ms.arrange;
  const [id, setId] = useState("");
  useEffect(() => { if (chosen) setId(chosen); }, [chosen]);
  const place = Math.max(0, shown.findIndex((p) => p.id === id));
  const pick = shown[place];

  return (
    <section className="trace" aria-labelledby="trace-title">
      <h2 id="trace-title">How this wall was chosen</h2>
      <p>Three steps, done again after everything the shopper does. This wall took {ms(total)}.</p>
      <ol className="flow">
        <li className="flow-find">
          <h3>Find</h3>
          <p>Several simple ideas each suggest products. One product can come from several.</p>
          <table className="sources">
            <thead className="hidden"><tr><th>Idea</th><th>Suggested</th><th>Reached the wall</th></tr></thead>
            <tbody>
              {trace.sources.map((s) => (
                <tr key={s.name}>
                  <th scope="row" title={SOURCES[s.name]?.about}>{sourceName(s.name)}</th>
                  <td className="sources-bar" aria-hidden="true"><i style={{ width: `${(s.found / most) * 100}%` }} /></td>
                  <td>{count(s.found)} found</td>
                  <td>{s.kept ? <strong>{count(s.kept)} used</strong> : "0 used"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">{ms(trace.ms.find)}</p>
        </li>
        <li>
          <h3>Rank</h3>
          <p className="flow-number">{count(trace.merged)}</p>
          <p>different products after removing repeats. {trace.ranked === trace.merged ? "Each one" : count(trace.ranked) + " of them"} got a score for how likely this shopper is to want it.</p>
          <p className="note">{ms(trace.ms.rank)}</p>
        </li>
        <li>
          <h3>Arrange</h3>
          <p className="flow-number">{count(shown.length)}</p>
          <p>
            went on the wall.{" "}
            {trace.set_aside ? `${plural(trace.set_aside, "good match", "good matches")} stepped aside so the wall is not all the same thing.` : "None had to step aside for variety."}
          </p>
          <p className="note">{ms(trace.ms.arrange)}</p>
        </li>
      </ol>
      {pick && (
        <div className="one">
          <Drawing item={pick} decorative />
          <div>
            <label className="field">
              <span>Look closer at</span>
              <select value={pick.id} onChange={(e) => setId(e.target.value)}>
                {shown.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </label>
            <dl className="facts">
              <div><dt>Reason</dt><dd>{pick.reason.text}</dd></div>
              <div><dt>Found by</dt><dd>{pick.sources.map(sourceName).join(", ") || "None"}</dd></div>
              <div><dt>Score</dt><dd>{plain(pick.score)}</dd></div>
              <div><dt>By score alone</dt><dd>{ordinal(pick.rank_before + 1)}</dd></div>
              <div><dt>On the wall</dt><dd>{ordinal(place + 1)}{pick.explored && ", as a try"}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
