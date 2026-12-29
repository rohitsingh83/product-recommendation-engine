"""Training lists for the ranker, cut from the past so that no feature ever sees the answer."""
import numpy as np

from . import features
from .find import find
from .profile import Profile
from .shop import MONTH, Shop

VISIT_LEAST = 4  # orders smaller than this cannot be split into "in the basket" and "still to come"


def month_ahead(shop, days=MONTH):
    """(user, events, answers): what each known shopper bought for the first time after `shop.today`."""
    rec = shop.rec
    lo, hi = np.searchsorted(rec.order_day, [shop.today, shop.today + days])
    lines = (rec.line_order >= lo) & (rec.line_order < hi)
    bought = {}
    for u, i in zip(rec.order_shopper[rec.line_order[lines]].tolist(), rec.line_item[lines].tolist()):
        bought.setdefault(u, set()).add(i)
    known = np.flatnonzero(shop.buyers > 0)
    out = []
    for u, items in sorted(bought.items()):
        old = shop.owned(u)
        answers = np.setdiff1d(np.intersect1d(list(items), known), old)
        if len(old) and len(answers):
            out.append((u, [], answers))
    return out


def baskets(shop, days=MONTH, seed=7, shown=None):
    """The same for one order: some products are already in the basket, guess the others."""
    rec, rng = shop.rec, np.random.default_rng(seed)
    lo, hi = np.searchsorted(rec.order_day, [shop.today, shop.today + days])
    s, e = np.searchsorted(rec.line_order, [lo, hi])
    starts = np.searchsorted(rec.line_order, np.arange(lo, hi + 1))
    known = shop.buyers > 0
    out = []
    for o in range(lo, hi):
        items = np.unique(rec.line_item[starts[o - lo]:starts[o - lo + 1]])
        items = rng.permutation(items[known[items]])
        u = int(rec.order_shopper[o])
        if len(items) < VISIT_LEAST:
            continue
        n = shown or int(rng.integers(1, min(len(items) // 2, 10) + 1))
        answers = np.setdiff1d(items[n:], shop.owned(u))
        if len(answers):
            out.append((u, [(int(i), "cart") for i in items[:n]], answers))
    return out


def lists(shop, cases, forget=False):
    """`forget` hides who the shopper is, which gives examples of brand new visitors."""
    xs, ys, start = [], [], [0]
    for u, events, answers in cases:
        profile = Profile(shop, None if forget else u, events)
        found = find(shop, profile, np.union1d(profile.owned, profile.visit))
        y = np.isin(found.ids, answers)
        if not y.any():
            continue
        xs.append(features.table(shop, profile, found))
        ys.append(y)
        start.append(start[-1] + len(y))
    return np.concatenate(xs), np.concatenate(ys).astype(np.float64), np.array(start)


def join(parts):
    start = [np.array([0])]
    for _, _, s in parts:
        start.append(s[1:] + start[-1][-1])
    return np.concatenate([p[0] for p in parts]), np.concatenate([p[1] for p in parts]), np.concatenate(start)


def examples(rec, text, day, seed=7):
    shop = Shop(rec, day, text)
    cases = baskets(shop, seed=seed)
    third = len(cases) // 3
    return [lists(shop, month_ahead(shop)), lists(shop, cases[third:]), lists(shop, cases[:third], forget=True)]
