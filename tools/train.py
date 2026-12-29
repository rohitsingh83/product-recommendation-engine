"""Train the ranker, measure everything on a month it has never seen, and save the files the app needs.

    python tools/train.py            # everything
    python tools/train.py measure    # keep data/ranker.json, only measure again

The calendar: the ranker learns from four months, stops by looking at a fifth, and is measured on
the last 30 days. For each month, all counts and vectors use only orders from before it starts.
"""
import json
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
from pathlib import Path

os.environ.setdefault("NUMBA_NUM_THREADS", str(os.cpu_count()))
import numba  # noqa: E402
import numpy as np  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from pasand import arrange, data, engine, features, learn, trees  # noqa: E402
from pasand.find import find  # noqa: E402
from pasand.profile import Profile  # noqa: E402
from pasand.shop import MONTH, Shop, Text  # noqa: E402

LABELS = {"popular": "Most popular", "trending": "Trending now", "similar": "Similar titles", "taste": "Matrix factorisation",
          "walk": "Graph walk", "together": "Bought together", "pasand": "Pasand", "shelf": "Pasand with variety"}
K = 10


def days():
    rec = data.load()
    test = int(rec.order_day[-1]) + 1 - MONTH
    return test, test - MONTH, [test - MONTH * n for n in (2, 3, 4, 5)]


def one_month(day):
    numba.set_num_threads(1)
    rec = data.load()
    return learn.examples(rec, Text(rec.items), day)


def measure(lists, answers, shop):
    """Averages over shoppers, and NDCG per shopper for the comparison."""
    recall, ndcg, ap, hits = [], [], [], []
    for picks, truth in zip(lists, answers):
        hit = np.isin(picks[:K], truth)
        gain = 1 / np.log2(np.arange(len(hit)) + 2)
        recall.append(hit.sum() / len(truth))
        hits.append(hit.sum())
        ndcg.append((hit * gain).sum() / (1 / np.log2(np.arange(min(K, len(truth))) + 2)).sum())
        ap.append((hit * np.cumsum(hit) / np.arange(1, len(hit) + 1)).sum() / min(K, len(truth)))
    hits = np.array(hits)
    out = dict(recall=np.mean(recall), ndcg=np.mean(ndcg), map=np.mean(ap), precision=hits.mean() / K, hit=(hits > 0).mean(),
               coverage=len(np.unique(np.concatenate(lists))) / shop.on_sale.sum(),
               variety=np.mean([len(set(shop.kind[p].tolist())) for p in lists]))
    return {k: round(float(v), 4) for k, v in out.items()}, np.array(ndcg)


def task(name):
    numba.set_num_threads(1)
    rec = data.load()
    shop = Shop(rec, days()[0], Text(rec.items))
    ranker = trees.Ranker.from_json((data.FOLDER / "ranker.json").read_text())
    if name == "month":
        cases = learn.month_ahead(shop)
    elif name == "basket":
        cases = learn.baskets(shop, seed=11)
    else:  # a stranger who has put one product in the basket
        cases = [(None, e, a) for _, e, a in learn.baskets(shop, seed=12, shown=1)]
    lists = {m: [] for m in LABELS}
    reach = []
    for user, events, answers in cases:
        profile = Profile(shop, user, events)
        found = find(shop, profile, np.union1d(profile.owned, profile.visit))
        score = ranker.predict(features.table(shop, profile, found))
        order = np.argsort(-score, kind="stable")
        ids = found.ids[order]
        reach.append(np.isin(answers, ids).mean())
        near = ids[:80]
        sims = shop.text.vecs[near] @ shop.text.vecs[near].T
        shelf, _ = arrange.mix(near.tolist(), score[order][:80].tolist(), lambda a, b: max(0.0, float(sims[a, b])), K, 0.18,
                               shop.kind[near].tolist(), 7)
        for m in LABELS:
            lists[m].append(ids[:K] if m == "pasand" else near[shelf] if m == "shelf" else found.lists[m][:K])
    answers = [a for _, _, a in cases]
    rows, per = [], {}
    for m, label in LABELS.items():
        numbers, per[m] = measure(lists[m], answers, shop)
        rows.append({"name": m, "label": label, "ours": m in ("pasand", "shelf"), **numbers})
    best = max((r for r in rows if not r["ours"]), key=lambda r: r["ndcg"])
    gap = per["pasand"] - per[best["name"]]
    rng = np.random.default_rng(5)
    draws = gap[rng.integers(0, len(gap), (2000, len(gap)))].mean(1)  # bootstrap
    lead = {"over": best["label"], "ndcg": round(float(gap.mean()), 4), "low": round(float(np.quantile(draws, 0.025)), 4),
            "high": round(float(np.quantile(draws, 0.975)), 4)}
    return name, {"shoppers": len(cases), "methods": rows, "lead": lead, "candidate_recall": round(float(np.mean(reach)), 4)}


def neighbours(text):
    """The graph index against comparing with everything."""
    from pasand.topk import top_k
    ask = np.random.default_rng(1).choice(len(text.vecs), 1000, replace=False)
    exact = [set(top_k(text.vecs @ text.vecs[q], K, -2.0).tolist()) for q in ask]
    t = time.perf_counter()
    for q in ask:
        top_k(text.vecs @ text.vecs[q], K, -2.0)
    exact_us = (time.perf_counter() - t) * 1e6 / len(ask)
    rows = []
    for ef in (10, 16, 24, 40, 64, 120):
        text.index.search(text.vecs[0], K, ef)
        t = time.perf_counter()
        got = [text.index.search(text.vecs[q], K, ef) for q in ask]
        us = (time.perf_counter() - t) * 1e6 / len(ask)
        right = np.mean([len(e & set(g[0].tolist())) / K for e, g in zip(exact, got)])
        rows.append({"ef": ef, "recall": round(float(right), 4), "us": round(us, 1), "compared": round(float(np.mean([g[2] for g in got])))})
    return rows, round(exact_us, 1)


def latency(eng):
    rng, took = np.random.default_rng(2), []
    for n in range(330):
        user = int(rng.integers(eng.shop.n_users))
        t = time.perf_counter()
        eng.recommend(user, [(int(rng.integers(eng.shop.n_items)), "view")], k=12, explore=0.1)
        took.append((time.perf_counter() - t) * 1000)
    took = took[30:]  # the first calls compile
    return {"p50": round(float(np.median(took)), 1), "p95": round(float(np.quantile(took, 0.95)), 1)}


def main():
    test, valid, train = days()
    pool = ProcessPoolExecutor(min(4, os.cpu_count()), mp_context=get_context("spawn"))
    t = time.time()

    def say(text):
        print(f"{time.time() - t:5.0f} s  {text}", flush=True)

    if "measure" not in sys.argv:
        parts = list(pool.map(one_month, [valid, *train]))
        say("examples ready")
        ranker = trees.Ranker().fit(*learn.join(sum(parts[1:], [])), valid=learn.join(parts[0]), trees=250, rate=0.08, least=200,
                                    patience=30, log=say)
        (data.FOLDER / "ranker.json").write_text(ranker.to_json())
        say(f"ranker saved, {len(ranker.roots)} trees")
    tasks = dict(pool.map(task, ["month", "basket", "stranger"]))
    pool.shutdown()
    say("measured")
    rec = data.load()
    shop = Shop(rec)
    np.savez_compressed(data.FOLDER / "model.npz", **shop.learned())
    eng = engine.load()
    ann, exact_us = neighbours(shop.text)
    out = {"window": {"from": rec.day(test), "to": rec.day(test + MONTH - 1)}, "k": K, "items": len(rec.items), **tasks.pop("month"),
           "basket": tasks["basket"], "cold": tasks["stranger"], "ann": ann, "exact_us": exact_us, "latency": latency(eng)}
    (data.FOLDER / "evaluation.json").write_text(json.dumps(out, indent=1))
    say("done")
    for part in (out, out["basket"], out["cold"]):
        print(part["shoppers"], part["lead"], part["candidate_recall"])
        for r in part["methods"]:
            print("  ", *r.values())
    print(ann, exact_us, out["latency"])


if __name__ == "__main__":
    main()
