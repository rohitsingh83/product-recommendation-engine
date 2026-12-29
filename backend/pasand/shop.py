"""Everything learned from the orders before one day. Nothing here may look at later orders."""
import numpy as np

from . import factors, hnsw, sparse, together, words
from .data import Records

SOURCES = ("together", "similar", "taste", "walk", "trending", "popular")
MONTH = 30
HALF_LIFE = 120  # days until an old purchase counts half
CONFIDENCE = 8.0


class Text:
    """What titles alone can say. It needs no orders, so it also works for a product nobody has bought."""

    def __init__(self, items):
        titles = [i["title"] for i in items]
        self.tfidf = words.TfIdf(titles, [self.extra(i) for i in items])
        self.vecs = hnsw.unit(self.tfidf.dense())
        self.index = hnsw.Index(self.vecs)
        self.trie = words.Trie(titles)

    @staticmethod
    def extra(item):
        out = [] if item["kind"] == "parcel" else ["kind:" + item["kind"]]
        return out + ([] if item["pattern"] == "plain" else ["pattern:" + item["pattern"]])


class Shop:
    def __init__(self, rec: Records, until=None, text=None, learned=None):
        self.rec, self.text = rec, text or Text(rec.items)
        self.today = int(rec.order_day[-1]) + 1 if until is None else until
        n_orders = int(np.searchsorted(rec.order_day, self.today))
        keep = rec.line_order < n_orders
        o, i, units = rec.line_order[keep], rec.line_item[keep], rec.line_units[keep]
        u, day = rec.order_shopper[o], rec.order_day[o]
        age = self.today - day
        self.n_items, self.n_users, self.n_orders = len(rec.items), len(rec.shoppers), n_orders
        n = self.n_items

        size = np.bincount(o, minlength=n_orders)
        weight = 0.5 ** (age / 365) / np.log2(2 + size[o])  # old and very large orders count less
        self.oi = sparse.build(o, i, weight, n_orders)
        self.io = sparse.build(i, o, weight, n)
        self.uo = sparse.build(rec.order_shopper[:n_orders], np.arange(n_orders), np.ones(n_orders), self.n_users)

        # One row per shopper and product, with how often and how lately.
        ur, ic, w = sparse.merge_repeats(u, i, 0.5 ** (age / HALF_LIFE), n)
        times = sparse.merge_repeats(u, i, np.ones(len(u)), n)[2]
        self.ui = sparse.build(ur, ic, w, self.n_users)
        self.iu = sparse.build(ic, ur, w, n)
        self.pair_user, self.pair_item = ur, ic

        self.units = np.bincount(i, units, self.n_items)
        self._item_facts(i, u, age, times, ic, ur)
        self._user_facts(ur, ic)
        if learned is None:
            learned = self._learn(ur, ic, times, w)
        self.near_ids, self.near_sims = learned["near_ids"], learned["near_sims"]
        self.vecs = learned["vecs"].astype(np.float64)
        self.gram = factors.gram(self.vecs)

    def _learn(self, ur, ic, times, w):
        ids, sims = together.neighbours(self.io.start, self.io.cols, self.io.vals,
                                        self.oi.start, self.oi.cols, self.oi.vals, self.n_items, 60, 5.0)
        conf = CONFIDENCE * np.log1p(times) * np.sqrt(w)
        vecs, _ = factors.train(sparse.build(ur, ic, conf, self.n_users), sparse.build(ic, ur, conf, self.n_items))
        return {"near_ids": ids, "near_sims": sims, "vecs": vecs}

    def learned(self):
        return {"near_ids": self.near_ids, "near_sims": self.near_sims.astype(np.float32),
                "vecs": self.vecs.astype(np.float32)}

    def _item_facts(self, i, u, age, times, ic, ur):
        n = self.n_items

        def buyers(mask):  # different shoppers, so one big buyer cannot make a trend
            pairs = np.unique(i[mask] * self.n_users + u[mask]) // self.n_users
            return np.bincount(pairs, minlength=n).astype(np.float64)

        self.buyers = np.bincount(ic, minlength=n).astype(np.float64)
        self.month = buyers(age <= MONTH)
        self.quarter = buyers(age <= 3 * MONTH)
        self.trend = buyers(age <= 7) * 2 + buyers(age <= 14) + self.month * 0.5
        # Did it sell unusually well in the coming month one year ago?
        season = buyers((age > 365 - MONTH) & (age <= 365))
        around = buyers((age > 365 - 2 * MONTH) & (age <= 365 + MONTH))
        self.season = (season + 1) / (around / 3 + 1)
        self.age = np.zeros(n)
        np.maximum.at(self.age, i, age)
        self.idle = np.full(n, 999.0)
        np.minimum.at(self.idle, i, age)
        self.again = np.bincount(ic, weights=times > 1, minlength=n) / np.maximum(self.buyers, 1)
        self.price = np.array([x["price"] for x in self.rec.items])
        self.log_price = np.log(self.price)
        self.kinds = sorted({x["kind"] for x in self.rec.items})
        self.patterns = sorted({x["pattern"] for x in self.rec.items})
        k, p = {x: j for j, x in enumerate(self.kinds)}, {x: j for j, x in enumerate(self.patterns)}
        self.kind = np.array([k[x["kind"]] for x in self.rec.items])
        self.pattern = np.array([p[x["pattern"]] for x in self.rec.items])
        self.on_sale = (self.idle <= 3 * MONTH) & (self.buyers > 0)

    def _user_facts(self, ur, ic):
        countries = sorted({x["country"] for x in self.rec.shoppers})
        c = {x: j for j, x in enumerate(countries)}
        self.country = np.array([c[x["country"]] for x in self.rec.shoppers])
        by_country = np.bincount(self.country[ur] * self.n_items + ic, minlength=len(countries) * self.n_items)
        self.by_country = by_country.reshape(len(countries), -1).astype(np.float64)

    def owned(self, user):
        return self.ui.cols[self.ui.start[user]:self.ui.start[user + 1]].astype(np.int64)

    def orders_of(self, user):
        return self.uo.cols[self.uo.start[user]:self.uo.start[user + 1]].astype(np.int64)

    def items_of(self, order):
        return self.oi.cols[self.oi.start[order]:self.oi.start[order + 1]].astype(np.int64)
