import { useEffect, useRef } from "react";
import { useApi } from "./lib/api";
import { count, date } from "./lib/format";
import { useRoute } from "./lib/router";
import type { Info } from "./lib/types";
import { useVisit } from "./lib/visit";
import { Basket } from "./pages/Basket";
import { Lab } from "./pages/Lab";
import { NewProduct } from "./pages/NewProduct";
import { Product } from "./pages/Product";
import { Results } from "./pages/Results";
import { Shop } from "./pages/Shop";

const NAV = [
  { page: "", name: "Shop" },
  { page: "basket", name: "Basket" },
  { page: "new", name: "New product" },
  { page: "lab", name: "Lab" },
  { page: "results", name: "Results" },
];

function Page({ route }: { route: string[] }) {
  switch (route[0]) {
    case undefined: return <Shop />;
    case "item": return route[1] ? <Product key={route[1]} id={route[1]} /> : <Lost />;
    case "basket": return <Basket />;
    case "new": return <NewProduct />;
    case "lab": return <Lab tab={route[1]} />;
    case "results": return <Results />;
    default: return <Lost />;
  }
}

const Lost = () => (
  <section className="page"><h1>There is nothing at this address</h1><p><a href="#/">Go to the shop</a></p></section>
);

export function App() {
  const route = useRoute();
  const { basket } = useVisit();
  const { data: info } = useApi<Info>("info");
  const main = useRef<HTMLElement>(null);
  const page = route[0] ?? "";
  const place = page + (page === "item" ? route[1] : "");
  const first = useRef(place);
  useEffect(() => {
    const name = NAV.find((n) => n.page === page)?.name;
    document.title = page && name ? `${name}, Pasand` : "Pasand: product recommendations";
    if (first.current === place) return;
    first.current = place;
    scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [page, place]);

  return (
    <>
      <header className="top">
        <a className="logo" href="#/">Pasand <span lang="hi">पसंद</span></a>
        <nav aria-label="Pages">
          {NAV.map(({ page: to, name }) => (
            <a key={to} href={`#/${to}`} aria-current={page === to ? "page" : undefined}>
              {name}
              {to === "basket" && basket.length > 0 && <span className="badge" aria-label={`${basket.length} in it`}>{basket.length}</span>}
            </a>
          ))}
        </nav>
      </header>
      <main ref={main} tabIndex={-1}><Page route={route} /></main>
      <footer>
        <p>
          {info
            ? `Built on ${count(info.orders)} real orders by ${count(info.shoppers)} anonymous shoppers of a British online gift shop, ${date(info.from.slice(0, 7))} to ${date(info.to.slice(0, 7))}. `
            : "Built on real orders from a British online gift shop. "}
          Data: UCI Online Retail II. There were no photos, so each product is drawn from its title.
        </p>
      </footer>
    </>
  );
}
