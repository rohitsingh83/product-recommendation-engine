import { useEffect, useRef, useState } from "react";
import { Drawing } from "../drawing/Drawing";
import { useApi, useDebounced } from "../lib/api";
import { plural, roundMoney } from "../lib/format";
import type { Shopper } from "../lib/types";
import { shopperName } from "../lib/words";
import { Loading, Problem } from "./Status";

type Props = { onPick: (shopper: Shopper | null) => void; onClose: () => void; visitor?: boolean };

export function ShopperDialog({ onPick, onClose, visitor }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const query = useDebounced(text.trim(), 200);
  const { data, error, loading, retry } = useApi<Shopper[]>(`shoppers${query ? `?q=${encodeURIComponent(query)}` : ""}`, undefined, { keep: true });
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const pick = (s: Shopper | null) => { onPick(s); onClose(); };

  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="who" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 id="who">Who is at the counter?</h2>
          <button className="button quiet" onClick={onClose}>Close</button>
        </div>
        <p className="note">These are real shoppers from the shop's records. They are known only by a number.</p>
        <label className="field">
          <span>Search by number or country</span>
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="France" />
        </label>
        {error && <Problem text={error} retry={retry} />}
        {!data && loading && <Loading what="shoppers" />}
        <ul className="shoppers">
          {visitor && !query && (
            <li><button onClick={() => pick(null)}><strong>New visitor</strong><span className="note">Nothing is known about them yet</span></button></li>
          )}
          {data?.map((s) => (
            <li key={s.id}>
              <button onClick={() => pick(s)}>
                <strong>{shopperName(s)}</strong>
                <span className="note">{s.country}. {plural(s.orders, "order")}, {roundMoney(s.spent)} spent</span>
                <span className="shoppers-likes">{s.favourites.map((f) => <Drawing key={f.id} item={f} />)}</span>
              </button>
            </li>
          ))}
        </ul>
        {data?.length === 0 && <p role="status">No shopper matches "{query}". Try a country, like Germany.</p>}
      </div>
    </dialog>
  );
}
