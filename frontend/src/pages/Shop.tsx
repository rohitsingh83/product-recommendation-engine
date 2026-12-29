import { useEffect, useMemo, useRef, useState } from "react";
import { Drawing } from "../drawing/Drawing";
import { plural } from "../lib/format";
import type { Item, Pick } from "../lib/types";
import { useRecommendations, useVisit } from "../lib/visit";
import { shopperName } from "../lib/words";
import { ItemSearch } from "../parts/ItemSearch";
import { ShopperDialog } from "../parts/ShopperDialog";
import { Slider } from "../parts/Slider";
import { Loading, Problem } from "../parts/Status";
import { Counter, type Chosen } from "./shop/Counter";
import { ShopperFile } from "./shop/ShopperFile";
import { TracePanel } from "./shop/TracePanel";
import { Wall } from "./shop/Wall";

const PLACES = 12;
const DID = { view: "Opened", cart: "In basket", purchase: "Bought" };

export function Shop() {
  const visit = useVisit();
  const { data, error, loading, retry } = useRecommendations("home", PLACES);
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [seed, setSeed] = useState<string>();
  const news = useNews(data?.items, visit.shopper?.id);

  const open = (item: Item, pick?: Pick, place?: number) => {
    setChosen({ item, pick, place });
    visit.view(item);
  };
  const startAgain = () => { setChosen(null); visit.reset(); };

  const touched = useMemo(() => {
    const last = new Map<string, keyof typeof DID>();
    for (const e of visit.events) {
      if (e.event !== "view" || !last.has(e.item)) last.set(e.item, e.event);
    }
    return [...last].reverse().slice(0, 8);
  }, [visit.events]);

  return (
    <>
      <section className="wall" aria-labelledby="wall-title">
        <div className="controls">
          <div className="who">
            <span className="who-label">At the counter</span>
            <strong>{shopperName(visit.shopper)}</strong>
            <span className="note">
              {visit.shopper ? `${visit.shopper.country}, ${plural(visit.shopper.orders, "order")}` : "Nothing is known about them yet"}
            </span>
            <button className="button" onClick={() => setChoosing(true)}>Change shopper</button>
          </div>
          <ItemSearch label="Show them a product" placeholder="Try mug or bunting" onPick={(item) => open(item)} />
          <Slider label="Variety" low="More alike" high="More mixed" value={visit.variety} onChange={(variety) => visit.tune({ variety })} />
          <Slider label="Try something new" low="Play safe" high="Take chances" value={visit.explore} onChange={(explore) => visit.tune({ explore })} />
        </div>

        <div className="wall-head">
          <h1 id="wall-title">{visit.shopper ? `Picked for shopper ${visit.shopper.id}` : "Picked for a new visitor"}</h1>
          <p role="status">{loading && data ? "Rearranging the wall" : news}</p>
        </div>

        {(touched.length > 0 || visit.shopper) && (
          <div className="touched">
            <span>{touched.length ? "This visit" : "Nothing opened yet in this visit"}</span>
            <ul>
              {touched.map(([id, event]) => visit.seen[id] && (
                <li key={id} className={seed === id ? "lit" : undefined}>
                  <button onClick={() => open(visit.seen[id])} aria-label={`${DID[event]}: ${visit.seen[id].title}`} title={`${DID[event]}: ${visit.seen[id].title}`}>
                    <Drawing item={visit.seen[id]} decorative />
                    <span>{DID[event]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="button quiet" onClick={startAgain}>Start again</button>
          </div>
        )}

        {error && <Problem text={data ? `${error} The wall below is from before.` : error} retry={retry} />}
        {!data && loading && !error && <Loading what="the wall" />}
        {data?.items.length === 0 && <p>No recommendations came back. Move the sliders or choose another shopper.</p>}
        {data && <Wall items={data.items} chosen={chosen?.item.id} onOpen={open} onSeed={setSeed} />}
      </section>

      {chosen && <Counter chosen={chosen} onClose={() => setChosen(null)} />}

      <div className="page">
        {data && <TracePanel trace={data.trace} shown={data.items} chosen={chosen?.item.id} />}
        {visit.shopper && <ShopperFile key={visit.shopper.id} id={visit.shopper.id} />}
      </div>

      {choosing && <ShopperDialog visitor onClose={() => setChoosing(false)} onPick={(s) => { setChosen(null); visit.choose(s); }} />}
    </>
  );
}

/** Says what changed on the wall since the last answer. */
function useNews(items: Pick[] | undefined, shopper: string | undefined) {
  const [news, setNews] = useState("");
  const before = useRef<{ ids: Set<string>; shopper?: string }>(undefined);
  useEffect(() => {
    if (!items) return;
    const old = before.current;
    before.current = { ids: new Set(items.map((i) => i.id)), shopper };
    if (!old || old.shopper !== shopper) return setNews("Open a product and the wall changes to match");
    const fresh = items.filter((i) => !old.ids.has(i.id)).length;
    setNews(fresh ? `${plural(fresh, "new product")} on the wall` : "Same products, checked again");
  }, [items]);
  return news;
}
