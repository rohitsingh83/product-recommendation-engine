"""Step two: what the ranking model gets to know about a shopper and a product."""
import numpy as np

from .shop import SOURCES

LABELS = {
    "together": "Bought together with their products", "similar": "Similar title to a recent product",
    "taste": "Fits their taste (matrix factorisation)", "walk": "Close in the shopper graph",
    "trending": "Selling well this month", "popular": "Popular in the kinds they like",
    "together_best": "Together, against the best suggestion", "taste_best": "Taste, against the best suggestion",
    "walk_best": "Graph, against the best suggestion",
    "recent_likeness": "Title likeness to recent products", "recent_together": "Bought with recent products",
    "found_by": "How many sources suggest it",
    "buyers": "Shoppers who ever bought it", "month": "Shoppers who bought it this month",
    "growth": "Is it rising or fading?", "season": "Did it sell at this time last year?",
    "age": "Days since it came to the shop", "idle": "Days since it last sold", "again": "How often people buy it again",
    "price": "Price", "price_gap": "Price, in times what they usually pay",
    "kind_share": "How much they buy of this kind", "pattern_share": "How much they buy of this pattern",
    "country": "Popular in their country",
    "orders": "Number of past orders", "owned": "Number of different products bought",
    "quiet": "Days since their last order", "visit": "Products touched in this visit",
}
NAMES = list(LABELS)
LOGS = {"price": np.exp, "price_gap": np.exp, "buyers": np.expm1, "month": np.expm1}  # kept as logarithms in the table


def table(shop, profile, found):
    ids = found.ids
    zero = np.zeros(len(ids))
    col = {s: found.scores[s][ids] if s in found.scores else zero for s in SOURCES}
    for s in ("together", "taste", "walk"):
        col[s + "_best"] = col[s] / max(col[s].max(initial=0), 1e-12)
    col["taste"] = np.maximum(col["taste"], -1)
    likeness, recent = zero, zero
    if len(profile.recent):
        likeness = (shop.text.vecs[ids] @ shop.text.vecs[profile.recent].T).max(axis=1)
        votes = np.zeros(shop.n_items)
        share = profile.recent_weight / profile.recent_weight.sum()
        np.add.at(votes, shop.near_ids[profile.recent], shop.near_sims[profile.recent] * share[:, None])
        recent = votes[ids]
    col["recent_likeness"], col["recent_together"] = likeness, recent
    count = np.zeros(shop.n_items)
    for chosen in found.lists.values():
        count[chosen] += 1
    col["found_by"] = count[ids]
    col["buyers"] = np.log1p(shop.buyers[ids])
    col["month"] = np.log1p(shop.month[ids])
    col["growth"] = (shop.month[ids] + 1) / (shop.quarter[ids] / 3 + 1)
    col["season"] = shop.season[ids]
    col["age"], col["idle"], col["again"] = shop.age[ids], shop.idle[ids], shop.again[ids]
    col["price"] = shop.log_price[ids]
    col["price_gap"] = zero if profile.price is None else shop.log_price[ids] - profile.price
    col["kind_share"] = profile.kind_share[shop.kind[ids]]
    col["pattern_share"] = profile.pattern_share[shop.pattern[ids]]
    col["country"] = zero if profile.country is None else (
        shop.by_country[profile.country][ids] / (shop.by_country[profile.country].max() + 1))
    col["orders"] = zero + profile.n_orders
    col["owned"] = zero + len(profile.owned)
    col["quiet"] = zero + profile.days_quiet
    col["visit"] = zero + len(profile.visit)
    return np.column_stack([col[n] for n in NAMES]).astype(np.float32)
