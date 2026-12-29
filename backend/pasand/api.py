"""The web API. docs/API.md describes every answer."""
import threading
from contextlib import asynccontextmanager
from functools import lru_cache
from pathlib import Path
from typing import Literal

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import bandit, bundles, catalog, data, engine, together
from .lab import SmallIndex

WEB = Path(__file__).resolve().parents[2] / "frontend" / "dist"
Id = Field(max_length=20)


class State:
    def __init__(self, folder):
        self.eng = engine.load(folder)
        self.shop = shop = self.eng.shop
        self.small = SmallIndex(shop)
        self.results = engine.results(folder)
        month = np.array([int(shop.rec.day(d)[:4]) * 12 + int(shop.rec.day(d)[5:7]) - 1 for d in range(shop.today)])
        self.month0 = int(month[0])
        self.line_month = month[shop.rec.order_day[shop.rec.line_order]] - self.month0
        self.months = [f"{m // 12}-{m % 12 + 1:02}" for m in range(month[0], month[-1] + 1)]
        self.item_order = np.argsort(shop.rec.line_item, kind="stable")
        self.item_start = np.searchsorted(shop.rec.line_item[self.item_order], np.arange(shop.n_items + 1))
        self.order_total = np.bincount(shop.rec.line_order, shop.rec.line_units * shop.price[shop.rec.line_item], shop.n_orders)
        self.bundles = bundles.best([shop.items_of(o).tolist() for o in range(shop.n_orders) if shop.rec.order_day[o] >= shop.today - 365],
                                    least=max(4, shop.n_orders // 400))
        self.shopper = lru_cache(4096)(self._shopper)
        self.warm()

    def warm(self):
        """Run each path once, so that the first visitor does not wait for the compiler."""
        self.eng.recommend(0, [(0, "view")], explore=0.2)
        self.eng.recommend()
        bandit.simulate([0.1, 0.2], 10)

    def item(self, item_id):
        if item_id not in self.eng.of_id:
            raise HTTPException(404, "There is no such product.")
        return self.eng.of_id[item_id]

    def user(self, shopper_id):
        if shopper_id is None:
            return None
        if shopper_id not in self.eng.of_shopper:
            raise HTTPException(404, "There is no such shopper.")
        return self.eng.of_shopper[shopper_id]

    def _shopper(self, u):
        shop = self.shop
        orders = shop.orders_of(u)
        owned = shop.owned(u)
        weight = shop.ui.vals[shop.ui.start[u]:shop.ui.start[u + 1]]
        kinds = np.bincount(shop.kind[owned], weight, len(shop.kinds))
        best = owned[np.argsort(-weight, kind="stable")][:4]
        parcel = shop.kinds.index("parcel") if "parcel" in shop.kinds else -1
        return {**shop.rec.shoppers[u], "orders": len(orders), "spent": round(float(self.order_total[orders].sum()), 2),
                "first": shop.rec.day(shop.rec.order_day[orders[0]]), "last": shop.rec.day(shop.rec.order_day[orders[-1]]),
                "likes": [shop.kinds[k] for k in np.argsort(-kinds, kind="stable")[:4] if kinds[k] > 0 and k != parcel][:3],
                "favourites": [self.eng.item(i) for i in best.tolist()]}

    @lru_cache(1)
    def varied(self):
        """Twelve different regulars: the most focused shoppers, one per favourite kind, then other countries."""
        shop, out, used = self.shop, [], set()
        size, orders = np.diff(shop.ui.start), np.diff(shop.uo.start)
        last = np.array([shop.rec.order_day[shop.orders_of(u)[-1]] for u in range(shop.n_users)])
        ok = np.flatnonzero((size >= 15) & (size <= 150) & (orders >= 4) & (last > shop.today - 60))
        rows = []
        for u in ok.tolist():
            share = np.bincount(shop.kind[shop.owned(u)], minlength=len(shop.kinds)) / size[u]
            rows.append((float(share.max()), u, int(share.argmax())))
        rows.sort(reverse=True)
        abroad = [r for r in rows if shop.rec.shoppers[r[1]]["country"] != "United Kingdom"]
        for group, most in ((rows, 8), (abroad, 12), (rows, 12)):
            for _, u, kind in group:
                key = kind if group is rows else shop.rec.shoppers[u]["country"]
                if len(out) < most and u not in out and key not in used:
                    out.append(u)
                    used.add(key)
        return out or list(range(min(12, shop.n_users)))


STATE: State | None = None
LOCK = threading.Lock()


def state() -> State:
    global STATE
    with LOCK:
        if STATE is None:
            STATE = State(data.FOLDER)
    return STATE


@asynccontextmanager
async def ready(_):
    state()
    yield


app = FastAPI(title="Pasand", description="Product recommendations, with every algorithm written from scratch.", lifespan=ready)
app.add_middleware(GZipMiddleware, minimum_size=1000)


@app.exception_handler(RequestValidationError)
async def refuse(_, error):
    """Say what is wrong without repeating the bad value, which may not even be valid text."""
    return JSONResponse({"detail": [{"loc": [str(x) for x in e["loc"]], "msg": e["msg"]} for e in error.errors()]}, 422)


class Event(BaseModel):
    item: str = Id
    event: Literal["view", "cart", "purchase"]


class Ask(BaseModel):
    shopper: str | None = None
    events: list[Event] = Field([], max_length=2000)
    shown: list[str] = Field([], max_length=5000)
    basket: list[str] = Field([], max_length=500)
    place: Literal["home", "basket"] = "home"
    k: int = Field(12, ge=1, le=48)
    explore: float = Field(0, ge=0, le=1)
    variety: float = Field(0.3, ge=0, le=1)


class NewItem(BaseModel):
    title: str = Field(min_length=2, max_length=80)
    price: float = Field(gt=0, le=100000)


class Trial(BaseModel):
    rates: list[float] = Field(min_length=2, max_length=8)
    rounds: int = Field(2000, ge=10, le=200000)
    seed: int = Field(7, ge=0, le=2**31 - 1)


@app.get("/api/info")
def info():
    s = state().shop
    return {"shoppers": s.n_users, "items": s.n_items, "orders": s.n_orders, "lines": len(s.rec.line_item),
            "from": s.rec.day(s.rec.order_day[0]), "to": s.rec.day(s.today - 1)}


@app.get("/api/shoppers")
def shoppers(q: str = Query("", max_length=60)):
    s, q = state(), q.strip().lower()
    if not q:
        return [s.shopper(u) for u in s.varied()]
    hits = [u for u, x in enumerate(s.shop.rec.shoppers) if x["id"].startswith(q) or x["country"].lower().startswith(q)]
    hits.sort(key=lambda u: -(s.shop.uo.start[u + 1] - s.shop.uo.start[u]))
    return [s.shopper(u) for u in hits[:12]]


@app.get("/api/shoppers/{shopper}")
def shopper(shopper: str):
    s = state()
    u = s.user(shopper)
    history = []
    for o in s.shop.orders_of(u)[::-1][:8].tolist():
        items = s.shop.items_of(o)
        history.append({"date": s.shop.rec.day(s.shop.rec.order_day[o]), "total": round(float(s.order_total[o]), 2),
                        "items": [s.eng.item(i) for i in items[:8].tolist()], "more": max(0, len(items) - 8)})
    return {**s.shopper(u), "history": history}


@app.get("/api/shoppers/{shopper}/letter")
def letter(shopper: str):
    s = state()
    u = s.user(shopper)
    order = s.shop.orders_of(u)[-1]
    items = s.shop.items_of(order)
    # Build on the product of their last order that has the clearest companions.
    seed = int(items[np.argmax(s.shop.near_sims[items, :5].sum(1))])
    picks = s.eng.recommend(u, [(seed, "purchase")], k=4, variety=0.3)["items"]
    return {"subject": f"Because you bought {catalog.inside(s.shop.rec.items[seed]['title'])}", "seed": s.eng.item(seed),
            "seed_date": s.shop.rec.day(s.shop.rec.order_day[order]), "items": picks}


@app.get("/api/search")
def search(q: str = Query("", max_length=100), limit: int = Query(24, ge=1, le=60)):
    s = state()
    if (code := q.strip().upper()) in s.eng.of_id:
        return [s.eng.item(s.eng.of_id[code])]
    return [s.eng.item(i) for i in s.shop.text.trie.search(q, s.shop.buyers, limit)]


@app.post("/api/recommend")
def recommend(ask: Ask):
    s = state()
    return s.eng.recommend(
        s.user(ask.shopper), [(s.item(e.item), e.event) for e in ask.events], [s.item(i) for i in ask.basket],
        [s.item(i) for i in ask.shown], ask.place, ask.k, ask.explore, ask.variety)


def similar(s, i, k):
    """The index finds the candidates, and the exact word vectors put them in order."""
    ids, _, _ = s.shop.text.index.search(s.shop.text.vecs[i], 150)
    x = s.shop.rec.items[i]
    exact = s.shop.text.tfidf.similar(x["title"], s.shop.text.extra(x))
    out = []
    for j in ids[np.argsort(-exact[ids], kind="stable")].tolist():
        c = float(exact[j])
        if j != i and c > 0.15 and s.shop.on_sale[j] and len(out) < k:
            out.append({**s.eng.item(j), "score": round(c, 4), "sources": ["similar"], "explored": False, "rank_before": len(out),
                        "reason": {"type": "similar", "seed": s.eng.item(i),
                                   "text": f"Similar to {catalog.inside(s.shop.rec.items[i]['title'])}"}})
    return out


@app.get("/api/items/{item}")
def one_item(item: str):
    s = state()
    shop, i = s.shop, s.item(item)
    lines = s.item_order[s.item_start[i]:s.item_start[i + 1]]
    sold = np.bincount(s.line_month[lines], shop.rec.line_units[lines], len(s.months)).astype(int)
    met = together.pair_counts(i, shop.io, shop.oi, shop.n_items)
    mine = shop.io.start[i + 1] - shop.io.start[i]
    near = [j for j in shop.near_ids[i].tolist() if j >= 0 and shop.on_sale[j] and met[j] >= 3][:8]
    pairs = [{"item": s.eng.item(j), "orders": int(met[j]), "share": round(float(met[j] / mine), 4),
              "lift": round(float(met[j] * shop.n_orders / (mine * (shop.io.start[j + 1] - shop.io.start[j]))), 2)} for j in near]
    b = s.bundles.get(i)
    return {"item": s.eng.item(i), "buyers": int(shop.buyers[i]), "similar": similar(s, i, 8), "together": pairs,
            "months": [{"month": m, "sold": int(n)} for m, n in zip(s.months, sold)],
            "bundle": b and {"items": [s.eng.item(j) for j in sorted(b["items"], key=lambda j: j != i)],
                             "orders": b["orders"], "lift": round(b["lift"], 1)}}


@app.post("/api/new-item")
def new_item(new: NewItem):
    """A product without a single order: all we have is its title."""
    s = state()
    shop = s.shop
    title = catalog.tidy(new.title)
    if not title:
        raise HTTPException(422, "Type a title with some letters in it.")
    item = {"id": "new", "title": title, "price": new.price, **catalog.read(new.title), "sold": 0}
    like = shop.text.tfidf.similar(title, shop.text.extra(item))
    near = [i for i in np.argsort(-like, kind="stable")[:40].tolist() if like[i] > 0 and shop.on_sale[i]][:6]
    # A shopper scores by how much of what they buy looks like this. The cube favours a few close
    # matches over many vague ones, and the constant favours shoppers we know well.
    each = like[shop.pair_item] ** 3 * shop.ui.vals
    total = np.bincount(shop.pair_user, each, shop.n_users) / (np.bincount(shop.pair_user, shop.ui.vals, shop.n_users) + 3)
    out = []
    for u in np.argsort(-total, kind="stable")[:5].tolist():
        if total[u] > 0:
            at = slice(shop.ui.start[u], shop.ui.start[u + 1])
            because = shop.ui.cols[at][np.argmax(like[shop.ui.cols[at]] ** 3 * shop.ui.vals[at])]
            out.append({"shopper": s.shopper(u), "score": round(float(total[u]), 4), "because": s.eng.item(int(because))})
    return {"item": item, "similar": [s.eng.item(i) for i in near], "shoppers": out}


@app.get("/api/lab/hnsw")
def lab_hnsw(item: str):
    s = state()
    i = s.item(item)
    steps, found, compared = s.small.walk(i)
    return {"layers": s.small.layers, "steps": steps, "found": [s.eng.item(j) for j in found], "target": s.eng.item(i),
            "compared": compared, "total": len(s.small.items)}


@app.post("/api/lab/bandit")
def lab_bandit(trial: Trial):
    if any(not 0 <= r <= 1 for r in trial.rates):
        raise HTTPException(422, "Every click rate must be between 0 and 1.")
    return bandit.simulate(trial.rates, trial.rounds, trial.seed)


@app.get("/api/lab/tree")
def lab_tree(item: str, shopper: str | None = None):
    s = state()
    return s.eng.explain(s.item(item), s.user(shopper))


@app.get("/api/results")
def results():
    found = state().results
    if found is None:
        raise HTTPException(404, "Nothing has been measured yet. Run tools/train.py first.")
    return found


if WEB.is_dir():
    app.mount("/", StaticFiles(directory=WEB, html=True))
