"""Turn the UCI "Online Retail II" workbook into the small files in data/.

    python tools/prepare.py online_retail_II.xlsx

The workbook: https://archive.ics.uci.edu/dataset/502/online+retail+ii (CC BY 4.0).
"""
import sys
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from pasand import data  # noqa: E402

LEAST_BUYERS = 5


def main(path):
    if path.endswith(".pkl"):
        df = pd.read_pickle(path)
    else:
        df = pd.concat(pd.read_excel(path, sheet_name=[0, 1]).values())
    df.columns = ["order", "code", "title", "units", "ts", "price", "shopper", "country"]
    df["order"], df["code"] = df["order"].astype(str), df["code"].astype(str).str.strip().str.upper()
    print(f"{len(df):,} lines")
    df = df[df.shopper.notna() & df.code.str.fullmatch(r"\d{5}[A-Z]{0,2}")].copy()
    df["shopper"] = df.shopper.astype(int).astype(str)
    print(f"{len(df):,} with a known shopper and a real product")

    # A return is its own order, with a C in front. Take out the purchase it undoes.
    back = df[df.order.str.startswith("C")]
    df = df[~df.order.str.startswith("C") & (df.units > 0) & (df.price > 0)]
    df = df.drop_duplicates(["order", "code", "units", "price", "ts"])  # the two sheets overlap by 9 days
    undone = back.assign(units=-back.units)[["shopper", "code", "units", "ts"]].rename(columns={"ts": "back_ts"})
    same = ["shopper", "code", "units"]
    df = df.sort_values("ts", kind="stable").reset_index(drop=True)
    bought = {k: list(zip(g.index, g.ts)) for k, g in df[df.set_index(same).index.isin(undone.set_index(same).index)].groupby(same)}
    gone = []
    for *key, ts in undone.sort_values("back_ts").itertuples(index=False):
        earlier = [n for n, at in bought.get(tuple(key), []) if at <= ts]
        if earlier:  # each return undoes one purchase, the latest before it
            gone.append(earlier[-1])
            bought[tuple(key)] = [x for x in bought[tuple(key)] if x[0] != earlier[-1]]
    df = df.drop(index=gone)
    print(f"{len(gone):,} lines were returned in full")

    lines = df.groupby(["order", "code"], as_index=False).agg(
        units=("units", "sum"), ts=("ts", "min"), shopper=("shopper", "first"), country=("country", "first"))
    buyers = lines.groupby("code").shopper.nunique()
    lines = lines[lines.code.isin(buyers.index[buyers >= LEAST_BUYERS])]

    facts = df[df.code.isin(lines.code)].groupby("code").agg(
        title=("title", lambda t: t.dropna().astype(str).value_counts().index[0]), price=("price", "median"))
    codes = facts.index.to_list()
    rows = [[c, t.strip(), round(float(p), 2)] for c, t, p in zip(codes, facts.title, facts.price)]
    shoppers = lines.groupby("shopper").country.agg(lambda c: c.value_counts().index[0])

    orders = lines.groupby("order").agg(ts=("ts", "min"), shopper=("shopper", "first")).sort_values("ts")
    first = orders.ts.iloc[0].date()
    at_order = {o: n for n, o in enumerate(orders.index)}
    at_code, at_shopper = {c: n for n, c in enumerate(codes)}, {s: n for n, s in enumerate(shoppers.index)}
    lines = lines.assign(o=lines.order.map(at_order), i=lines.code.map(at_code)).sort_values(["o", "i"])
    day = (orders.ts.dt.normalize() - pd.Timestamp(first)).dt.days
    data.save(data.FOLDER, rows, [[s, c] for s, c in shoppers.items()], date.fromisoformat(first.isoformat()),
              order_shopper=orders.shopper.map(at_shopper).to_numpy(np.uint16), order_day=day.to_numpy(np.uint16),
              line_order=lines.o.to_numpy(np.uint16), line_item=lines.i.to_numpy(np.uint16),
              line_units=lines.units.clip(upper=65535).to_numpy(np.uint16))
    print(f"kept {len(codes):,} products, {len(shoppers):,} shoppers, {len(orders):,} orders, {len(lines):,} lines")


main(sys.argv[1])
