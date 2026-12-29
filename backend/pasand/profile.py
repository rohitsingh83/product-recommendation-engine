"""What we know about one shopper right now: past orders plus what they did in this visit."""
import numpy as np

EVENT_WEIGHT = {"view": 1.0, "cart": 3.0, "purchase": 5.0}
PAST = 6.0  # all past orders together weigh as much as this many looks


class Profile:
    def __init__(self, shop, user=None, events=()):
        """`events` are (item, event) pairs of this visit, oldest first."""
        self.user = user
        self.owned = shop.owned(user) if user is not None else np.empty(0, np.int64)
        past = np.zeros(0)
        if len(self.owned):
            s = shop.ui.start[user]
            past = shop.ui.vals[s:s + len(self.owned)].astype(np.float64)

        visit = {}
        for back, (item, event) in enumerate(reversed(events)):
            weight = EVENT_WEIGHT[event] * 0.92 ** back  # the latest steps matter most
            visit[item] = max(visit.get(item, 0.0), weight)
        self.visit = np.array(list(visit), np.int64)
        self.visit_weight = np.array(list(visit.values()), np.float64)

        weights = dict(zip(self.owned.tolist(), (past / max(past.sum(), 1e-9) * PAST).tolist()))
        for i, w in visit.items():
            weights[i] = weights.get(i, 0.0) + w
        self.items = np.array(list(weights), np.int64)
        self.weights = np.array(list(weights.values()), np.float64)

        # How sure the taste model may be of each item.
        sure = dict(zip(self.owned.tolist(), (np.sqrt(past) * 0.7).tolist()))
        for i, w in visit.items():
            sure[i] = max(sure.get(i, 0.0), 0.0) + 0.5 * w
        self.sure = np.array([sure[i] for i in self.items.tolist()], np.float32)

        orders = shop.orders_of(user) if user is not None else []
        self.n_orders = len(orders)
        self.days_quiet = shop.today - int(shop.rec.order_day[orders[-1]]) if len(orders) else 999
        if len(self.visit):  # what to follow up on: this visit, or else the last order
            self.recent, self.recent_weight = self.visit, self.visit_weight
        elif len(orders):
            self.recent = shop.items_of(orders[-1])
            self.recent_weight = np.ones(len(self.recent))
        else:
            self.recent, self.recent_weight = self.visit, self.visit_weight
        total = self.weights.sum() or 1.0
        self.kind_share = np.bincount(shop.kind[self.items], self.weights, len(shop.kinds)) / total
        self.pattern_share = np.bincount(shop.pattern[self.items], self.weights, len(shop.patterns)) / total
        self.price = float(self.weights @ shop.log_price[self.items] / total) if len(self.items) else None
        self.country = int(shop.country[user]) if user is not None else None

    def empty(self):
        return not len(self.items)
