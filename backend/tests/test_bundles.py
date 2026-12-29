from itertools import combinations

import numpy as np
import pytest

from pasand import bundles


def random_orders(seed):
    rng = np.random.default_rng(seed)
    chance = 1 / (np.arange(14) + 1.5)
    return [np.flatnonzero(rng.random(14) < chance).tolist() for _ in range(150)]


@pytest.mark.parametrize("least, longest", [(2, 4), (5, 3), (20, 4), (1000, 4)])
@pytest.mark.parametrize("seed", [1, 2])
def test_frequent_equals_counting_every_set(seed, least, longest):
    orders = random_orders(seed)
    slow = {}
    for size in range(1, longest + 1):
        for items in map(frozenset, combinations(range(14), size)):
            n = sum(items.issubset(o) for o in orders)
            if n >= least:
                slow[items] = n
    assert bundles.frequent(orders, least, longest) == slow


def test_best_reports_true_counts_and_lift():
    orders = random_orders(3)
    found = bundles.best(orders, 4)
    assert found
    for item, b in found.items():
        chance = np.prod([np.mean([i in o for o in orders]) for i in b["items"]])
        n = sum(set(b["items"]).issubset(o) for o in orders)
        assert item in b["items"] and len(b["items"]) >= 3 and b["orders"] == n >= 4
        assert b["lift"] == pytest.approx(n / len(orders) / chance)
