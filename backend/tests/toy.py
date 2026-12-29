"""A small made-up shop with a pattern to find: each shopper sticks to a few themes."""
from datetime import date

import numpy as np

THEMES = ["Red retrospot", "Pink polkadot", "Union jack", "Vintage floral", "Spaceboy", "Blue stripe", "Leopard", "Woodland"]
THINGS = ["mug", "lunch bag", "cake tin", "bunting", "apron", "tea towel", "alarm clock", "notebook", "cushion", "umbrella",
          "t-light holder", "plate", "bowl", "lantern", "jumbo bag"]


def rows():
    return [[f"T{a:02}{b:02}", f"{t} {x}".upper(), round(1 + (a * 7 + b * 3) % 11 + 0.95, 2)]
            for a, t in enumerate(THEMES) for b, x in enumerate(THINGS)]


def orders(shoppers=150, days=420, seed=3):
    rng = np.random.default_rng(seed)
    likes = [rng.choice(len(THEMES), 2, replace=False) for _ in range(shoppers)]
    day = np.sort(rng.integers(0, days, shoppers * 9))
    who = rng.integers(0, shoppers, len(day))
    lo, li = [], []
    for o, u in enumerate(who):
        n = rng.integers(2, 9)
        theme = np.where(rng.random(n) < 0.85, rng.choice(likes[u], n), rng.integers(0, len(THEMES), n))
        thing = np.minimum(rng.geometric(0.15, n) - 1, len(THINGS) - 1)
        for i in np.unique(theme * len(THINGS) + thing):
            lo.append(o)
            li.append(i)
    return dict(order_shopper=who, order_day=day, line_order=np.array(lo), line_item=np.array(li), line_units=np.ones(len(lo)))


def write(folder):
    from pasand import data
    o = orders()
    data.save(folder, rows(), [[str(1000 + u), "France" if u % 7 == 0 else "United Kingdom"] for u in range(150)], date(2010, 1, 1), **o)
    return data.load(folder)
