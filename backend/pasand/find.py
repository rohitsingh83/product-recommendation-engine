"""Step one: a few hundred products worth ranking, from six very different sources."""
import numpy as np

from . import factors, together, walk
from .shop import CONFIDENCE, SOURCES
from .topk import top_k

EACH = 80  # how many a source may suggest
LEAST_LIKE = 0.2  # below this, two titles only seem alike by accident
SEEDS = 6  # look for similar titles around this many recent products


class Found:
    """`scores[source]` covers all products; `ids` are the merged suggestions."""

    def __init__(self, scores, seeds, lists):
        self.scores, self.seeds, self.lists = scores, seeds, lists
        self.ids = np.unique(np.concatenate(list(lists.values()))) if lists else np.empty(0, np.int64)


def seeds_of(profile):
    order = np.argsort(-profile.recent_weight, kind="stable")[:SEEDS]
    return profile.recent[order], profile.recent_weight[order]


def similar_titles(shop, profile):
    out, seed = np.zeros(shop.n_items), np.full(shop.n_items, -1, np.int32)
    items, weights = seeds_of(profile)
    if len(items):
        weights = np.sqrt(weights / weights.max())
        for i, w in zip(items.tolist(), weights):
            ids, cos, _ = shop.text.index.search(shop.text.vecs[i], EACH)
            better = (cos > LEAST_LIKE) & (cos * w > out[ids]) & (ids != i)
            out[ids[better]], seed[ids[better]] = cos[better] * w, i
    return out, seed


def find(shop, profile, exclude, each=EACH):
    allowed = shop.on_sale.copy()
    allowed[exclude] = False
    scores, seeds = {}, {}
    if not profile.empty():
        scores["together"], seeds["together"] = together.score(
            profile.items, profile.weights, shop.near_ids, shop.near_sims, shop.n_items)
        scores["similar"], seeds["similar"] = similar_titles(shop, profile)
        me = factors.fold_in(profile.items, CONFIDENCE * profile.sure, shop.vecs, shop.gram, 10.0)
        scores["taste"] = shop.vecs @ me
        rank, _ = walk.push(profile.items, profile.weights, shop.iu.start, shop.iu.cols, shop.ui.start, shop.ui.cols)
        # Everyone's walks end at bestsellers. Dividing by popularity keeps what is special here.
        scores["walk"] = rank / (shop.buyers + 5) ** 0.5
        liked = np.sqrt(profile.kind_share[shop.kind]) + 0.02
    else:
        liked = 1.0
    scores["trending"] = shop.trend
    popular = shop.quarter + (0 if profile.country is None else 2 * shop.by_country[profile.country])
    scores["popular"] = popular * liked
    lists = {}
    for name in SOURCES:
        if name in scores:
            lists[name] = top_k(np.where(allowed, scores[name], 0.0), each)
    return Found(scores, seeds, lists)
