"""Every endpoint against docs/API.md, on the real shop."""
import json
import re
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pytest

from pasand import catalog

ITEM = {"id": str, "title": str, "price": float, "kind": str, "pattern": str, "colours": list, "sold": int}
PICK = {**ITEM, "score": float, "reason": dict, "sources": list, "explored": bool, "rank_before": int}
SHOPPER = {"id": str, "country": str, "orders": int, "spent": float, "first": str, "last": str, "likes": list, "favourites": list}
SOURCES = {"together", "similar", "taste", "walk", "trending", "popular"}
DAY = re.compile(r"\d{4}-\d\d-\d\d")


def fits(x, shape):
    assert set(x) == set(shape)
    for key, kind in shape.items():
        assert isinstance(x[key], (int, float) if kind is float else kind), key


def is_item(x):
    fits(x, ITEM)
    assert x["kind"] in catalog.KIND_NAMES and x["price"] > 0 and len(x["colours"]) <= 2


def is_pick(x):
    fits(x, PICK)
    is_item({k: x[k] for k in ITEM})
    why = x["reason"]
    assert why["type"] in {"together", "similar", "taste", "again", "trending", "explore", "popular"} and len(why["text"]) > 10
    assert ("seed" in why) == (why["type"] in ("together", "similar"))
    if "seed" in why:
        is_item(why["seed"])
        assert why["text"].endswith(catalog.inside(why["seed"]["title"]))
    assert set(x["sources"]) <= SOURCES and x["sources"] and x["rank_before"] >= 0


def is_shopper(x):
    fits(x, SHOPPER)
    assert DAY.fullmatch(x["first"]) and DAY.fullmatch(x["last"]) and x["first"] <= x["last"]
    assert len(x["favourites"]) <= 4 and set(x["likes"]) <= set(catalog.KIND_NAMES)
    [is_item(i) for i in x["favourites"]]


def get(client, path, **params):
    r = client.get("/api" + path, params=params)
    assert r.status_code == 200, r.text
    return r.json()


def ask(client, **body):
    r = client.post("/api/recommend", json=body)
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture(scope="module")
def names(state):
    return [x["id"] for x in state.shop.rec.items]


@pytest.fixture(scope="module")
def people(state):
    """The biggest shopper, the smallest, and some in between."""
    size = np.argsort(np.diff(state.shop.ui.start))
    return [state.shop.rec.shoppers[u]["id"] for u in size[[0, 1000, 3000, 5000, -1]]]


def test_info(client, state):
    out = get(client, "/info")
    fits(out, {"shoppers": int, "items": int, "orders": int, "lines": int, "from": str, "to": str})
    assert (out["items"], out["from"], out["to"]) == (4191, "2009-12-01", "2011-12-09")


@pytest.mark.parametrize("q", ["", "france", "12", "UNITED", "nobody", "😀"])
def test_shoppers(client, q):
    out = get(client, "/shoppers", q=q)
    [is_shopper(x) for x in out]
    assert len(out) == len({x["id"] for x in out}) == (0 if q in ("nobody", "😀") else 12)


def test_one_shopper(client, people):
    for who in people:
        out = get(client, f"/shoppers/{who}")
        history = out.pop("history")
        is_shopper(out)
        dates = [h["date"] for h in history]
        assert len(history) == min(8, out["orders"]) and dates == sorted(dates, reverse=True) and dates[0] == out["last"]
        for h in history:
            fits(h, {"date": str, "total": float, "items": list, "more": int})
            [is_item(i) for i in h["items"]]


def test_letter(client, state, people):
    for who in people:
        out = get(client, f"/shoppers/{who}/letter")
        fits(out, {"subject": str, "seed": dict, "seed_date": str, "items": list})
        [is_pick(p) for p in out["items"]]
        u = state.eng.of_shopper[who]
        owned = {state.shop.rec.items[i]["id"] for i in state.shop.owned(u)}
        assert out["seed"]["id"] in owned and len(out["items"]) == 4 and not owned & {p["id"] for p in out["items"]}


@pytest.mark.parametrize("q, word", [("lunch bag", "lunch bag"), ("umbrela", "umbrella"), ("retrospt bag", "retrospot"), ("LANTRN", "lantern")])
def test_search_finds(client, q, word):
    out = get(client, "/search", q=q, limit=5)
    [is_item(x) for x in out]
    assert len(out) == 5 and all(word in x["title"].lower() for x in out)


@pytest.mark.parametrize("q", ["", " ", "मग", "😀", "%$#", "zzzzzzzz", "a" * 100])
def test_search_finds_nothing(client, q):
    assert get(client, "/search", q=q) == []


@pytest.mark.parametrize("k", [1, 12, 48])
@pytest.mark.parametrize("explore, variety", [(0, 0), (0.3, 0.3), (0, 1)])
@pytest.mark.parametrize("place", ["home", "basket"])
def test_recommend(client, state, names, people, k, explore, variety, place):
    basket, seen = names[100:103], names[500]
    for who in [None, *people]:
        out = ask(client, shopper=who, events=[{"item": seen, "event": "view"}], basket=basket, shown=[names[7]] * 3,
                  place=place, k=k, explore=explore, variety=variety)
        fits(out, {"items": list, "trace": dict})
        [is_pick(p) for p in out["items"]]
        got = [p["id"] for p in out["items"]]
        owned = set() if who is None else {names[i] for i in state.shop.owned(state.eng.of_shopper[who])}
        assert len(got) == len(set(got)) == k and not set(got) & (owned | {*basket, seen})
        assert sum(p["explored"] for p in out["items"]) == round(k * explore)
        t = out["trace"]
        fits(t, {"sources": list, "merged": int, "ranked": int, "set_aside": int, "ms": dict})
        assert {s["name"] for s in t["sources"]} == SOURCES and set(t["ms"]) == {"find", "rank", "arrange"}
        for s in t["sources"]:
            assert s["kept"] == sum(s["name"] in p["sources"] for p in out["items"]) <= s["found"]


def test_without_variety_the_best_scores_come_first(client, people):
    out = ask(client, shopper=people[2], variety=0)["items"]
    assert [p["rank_before"] for p in out] == list(range(12))
    assert [p["score"] for p in out] == sorted((p["score"] for p in out), reverse=True)


def test_same_question_same_answer_also_at_the_same_time(client, people):
    body = {"shopper": people[1], "explore": 0.3, "shown": ["20725"]}
    with ThreadPoolExecutor(8) as pool:
        answers = list(pool.map(lambda _: ask(client, **body)["items"], range(24)))
    assert all(a == answers[0] for a in answers)


def test_reasons_are_true(client, state, names, people):
    """"Often bought with" needs a few orders with both, as on the product page, and "many shoppers" needs more than a few."""
    from pasand.together import pair_counts
    s, at, wrong = state.shop, state.eng.of_id, []
    visits = [{"shopper": who, "k": 48} for who in people] + [{"basket": [i], "place": "basket"} for i in names[::60]]
    for body in visits:
        for p in ask(client, **body)["items"]:
            i, why = at[p["id"]], p["reason"]
            if why["type"] == "together":
                n = pair_counts(at[why["seed"]["id"]], s.io, s.oi, s.n_items)[i]
                if n < 3:
                    wrong.append(f"{p['title']}: {why['text']} ({n} orders)")
            assert why["type"] != "trending" or s.month[i] >= 10
    assert not wrong


@pytest.mark.parametrize("body", [
    {}, {"events": [], "shown": [], "basket": []}, {"place": "basket"}, {"basket": ["22423"] * 100, "place": "basket"},
    {"events": [{"item": "22423", "event": e} for e in ("view", "cart", "purchase")] * 300}, {"shown": ["22423"] * 5000}])
def test_unusual_but_fine(client, body):
    got = [p["id"] for p in ask(client, **body)["items"]]
    assert len(set(got)) == 12 and ("22423" not in got or not (body.get("events") or body.get("basket")))


def test_a_basket_of_100(client, names):
    got = {p["id"] for p in ask(client, basket=names[::40][:100], place="basket")["items"]}
    assert len(got) == 12 and not got & set(names[::40][:100])


def test_items(client, state, names):
    for name in ["22423", "85123A", *names[::200]]:
        out = get(client, f"/items/{name}")
        fits(out, {"item": dict, "buyers": int, "months": list, "similar": list, "together": list, "bundle": (dict, type(None))})
        is_item(out["item"])
        [is_pick(p) for p in out["similar"]]
        assert name not in {p["id"] for p in out["similar"]} and len(out["similar"]) <= 8 and len(out["together"]) <= 8
        assert out["months"][0]["month"] == "2009-12" and len(out["months"]) == 25
        assert sum(m["sold"] for m in out["months"]) == out["item"]["sold"] >= out["buyers"]
        for t in out["together"]:
            fits(t, {"item": dict, "orders": int, "share": float, "lift": float})
            assert 0 < t["share"] <= 1 and t["orders"] > 0 and t["item"]["id"] != name
        if out["bundle"]:
            fits(out["bundle"], {"items": list, "orders": int, "lift": float})
            assert name in {x["id"] for x in out["bundle"]["items"]} and out["bundle"]["lift"] > 1


def test_together_numbers_equal_sets(client, state):
    s, at = state.shop, state.eng.of_id
    orders = [set(s.items_of(o).tolist()) for o in range(s.n_orders)]
    a = at["22423"]
    mine = [o for o in orders if a in o]
    for t in get(client, "/items/22423")["together"]:
        b = at[t["item"]["id"]]
        both, his = sum(b in o for o in mine), sum(b in o for o in orders)
        assert t["orders"] == both and t["share"] == pytest.approx(both / len(mine), abs=1e-4)
        assert t["lift"] == pytest.approx(both * len(orders) / len(mine) / his, abs=0.01)


def test_similar_list_is_mostly_full_when_enough_similar_titles_are_on_sale(client, state, names):
    s, some, full = state.shop, range(0, len(names), 40), 0
    for i in some:
        x = s.rec.items[i]
        like = s.text.tfidf.similar(x["title"], s.text.extra(x))
        like[i] = 0
        full += len(get(client, f"/items/{names[i]}")["similar"]) >= min(8, ((like > 0.2) & s.on_sale).sum())
    assert full >= 0.9 * len(some)  # the index is approximate, so a few may be missed


@pytest.mark.parametrize("title", ["Red retrospot teapot", "लाल मग", "😀😀", "!!", "42", "x" * 80])
def test_new_item(client, title):
    r = client.post("/api/new-item", json={"title": title, "price": 2.5})
    assert r.status_code == 200
    out = r.json()
    fits(out, {"item": dict, "similar": list, "shoppers": list})
    is_item(out["item"])
    [is_item(x) for x in out["similar"]]
    for x in out["shoppers"]:
        fits(x, {"shopper": dict, "score": float, "because": dict})
        is_shopper(x["shopper"]), is_item(x["because"])
    if title.startswith("Red"):
        assert len(out["similar"]) == 6 and len(out["shoppers"]) == 5 and out["item"]["kind"] == "teapot"


def test_lab_hnsw(client, state, names):
    for name in ["22423", names[5], names[-1]]:
        out = get(client, "/lab/hnsw", item=name)
        fits(out, {"layers": list, "steps": list, "found": list, "target": dict, "compared": int, "total": int})
        assert out["total"] == 300 and [x["level"] for x in out["layers"]] == list(range(len(out["layers"])))[::-1]
        for layer in out["layers"]:
            assert all(0 <= n["x"] <= 1 and 0 <= n["y"] <= 1 for n in layer["nodes"])
            assert all(0 <= a < b < len(layer["nodes"]) for a, b in layer["edges"])
        on = {x["level"]: {n["id"] for n in x["nodes"]} for x in out["layers"]}
        for step in out["steps"]:
            assert {step["at"], step["best"], *step["looked_at"]} <= on[step["level"]]
        assert len(out["found"]) == 6 and name not in {x["id"] for x in out["found"]} and out["target"]["id"] == name


def test_lab_walk_equals_the_index(state):
    small, same = state.small, 0
    for t in range(0, state.shop.n_items, 40):
        found = small.walk(t)[1]
        ids = [int(small.items[x]) for x in small.index.search(state.shop.text.vecs[t], 12, 12)[0]]
        same += set(found) == set([i for i in ids if i != t][:6])
    assert same >= 0.9 * len(range(0, state.shop.n_items, 40))  # equal distances may swap


def test_lab_bandit(client):
    r = client.post("/api/lab/bandit", json={"rates": [0.1, 0.3], "rounds": 500, "seed": 3})
    fits(r.json(), {"checkpoints": list, "runs": int, "policies": list, "best": list})


def test_lab_tree_explains_the_score_that_was_shown(client, people):
    for p in ask(client, shopper=people[2], k=5)["items"]:
        out = get(client, "/lab/tree", item=p["id"], shopper=people[2])
        fits(out, {"features": list, "base": float, "score": float})
        assert out["score"] == pytest.approx(p["score"], abs=2e-4)
        assert out["base"] + sum(f["effect"] for f in out["features"]) == pytest.approx(out["score"], abs=5e-3)
    get(client, "/lab/tree", item=p["id"])


def test_results(client):
    out = get(client, "/results")
    for part in (out, out["basket"], out["cold"]):
        assert part["lead"]["low"] <= part["lead"]["ndcg"] <= part["lead"]["high"] and 0 < part["candidate_recall"] <= 1
        for m in part["methods"]:
            assert all(0 <= m[k] <= 1 for k in ("recall", "ndcg", "map", "precision", "hit", "coverage"))
    assert {"window", "shoppers", "k", "ann", "exact_us", "latency"} <= set(out)


@pytest.mark.parametrize("path", ["/shoppers/nobody", "/shoppers/nobody/letter", "/items/nothing", "/items/😀", "/lab/hnsw?item=nothing",
                                  "/lab/tree?item=nothing", "/lab/tree?item=22423&shopper=nobody"])
def test_unknown_gives_404(client, path):
    assert client.get("/api" + path).status_code == 404


@pytest.mark.parametrize("body", [{"shopper": "x"}, {"basket": ["x"]}, {"shown": ["x"]}, {"events": [{"item": "x", "event": "view"}]}])
def test_unknown_in_recommend_gives_404(client, body):
    assert client.post("/api/recommend", json=body).status_code == 404


@pytest.mark.parametrize("path, body", [
    ("recommend", {"k": 0}), ("recommend", {"k": 49}), ("recommend", {"explore": 2}), ("recommend", {"variety": -1}),
    ("recommend", {"place": "moon"}), ("recommend", {"events": [{"item": "22423", "event": "sneeze"}]}), ("recommend", []),
    ("recommend", {"variety": float("nan")}), ("recommend", {"shopper": "\ud83d"}),
    ("new-item", {}), ("new-item", {"title": "??", "price": 1}), ("new-item", {"title": "Red mug", "price": 0}),
    ("new-item", {"title": "x" * 81, "price": 1}), ("new-item", {"title": "Red mug", "price": float("nan")}),
    ("new-item", {"title": "Red mug", "price": float("inf")}), ("new-item", {"title": "Mug \ud83d", "price": 1}),
    ("lab/bandit", {"rates": [0.1]}), ("lab/bandit", {"rates": [0.1, 1.5]}), ("lab/bandit", {"rates": [0.1, float("nan")]}),
    ("lab/bandit", {"rates": [0.1, 0.2], "rounds": 1})], ids=lambda x: ascii(x)[:60])
def test_bad_input_is_refused(client, path, body):
    r = client.post(f"/api/{path}", content=json.dumps(body), headers={"content-type": "application/json"})
    assert r.status_code == (404 if "shopper" in body else 422)


@pytest.mark.parametrize("path", ["/search?limit=0", "/search?limit=61", "/search?q=" + "a" * 101, "/shoppers?q=" + "a" * 61, "/lab/hnsw", "/lab/tree"])
def test_bad_questions_give_422(client, path):
    assert client.get("/api" + path).status_code == 422
