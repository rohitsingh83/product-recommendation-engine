"""The shop's records: products, orders and order lines."""
import json
from datetime import date, timedelta
from pathlib import Path
from typing import NamedTuple

import numpy as np

from . import catalog

FOLDER = Path(__file__).resolve().parents[2] / "data"


class Records(NamedTuple):
    items: list  # dicts with id, title, price, kind, pattern, colours
    shoppers: list  # dicts with id, country
    order_shopper: np.ndarray
    order_day: np.ndarray  # days since `first_day`, never decreasing
    line_order: np.ndarray
    line_item: np.ndarray
    line_units: np.ndarray
    first_day: date

    def day(self, n):
        return (self.first_day + timedelta(days=int(n))).isoformat()


def make_items(rows):
    """rows of (id, title, price)."""
    return [{"id": i, "title": catalog.tidy(t), "price": p, **catalog.read(t)} for i, t, p in rows]


def save(folder, rows, shoppers, first_day, **arrays):
    folder = Path(folder)
    (folder / "shop.json").write_text(json.dumps(
        {"first_day": first_day.isoformat(), "items": rows, "shoppers": shoppers},
        ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    np.savez_compressed(folder / "orders.npz", **arrays)


def load(folder=FOLDER) -> Records:
    meta = json.loads((Path(folder) / "shop.json").read_text(encoding="utf-8"))
    with np.load(Path(folder) / "orders.npz") as z:
        arrays = {k: z[k].astype(np.int64) for k in z.files}
    return Records(make_items(meta["items"]), [{"id": i, "country": c} for i, c in meta["shoppers"]],
                   first_day=date.fromisoformat(meta["first_day"]), **arrays)
