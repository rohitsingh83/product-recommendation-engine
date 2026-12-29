"""Find, rank, arrange: one recommendation from start to end."""
import json
import random
import time

import numpy as np

from . import arrange, features
from .catalog import inside
from .find import find
from .profile import Profile
from .shop import SOURCES, Shop
from .trees import Ranker

SENTENCES = {"taste": "Shoppers with your taste buy this", "trending": "Many shoppers bought this in the last month",
             "popular": "A favourite of our shoppers", "explore": "Something new to try"}


class Engine:
    def __init__(self, shop: Shop, ranker: Ranker):
        self.shop, self.ranker = shop, ranker
        self.of_id = {x["id"]: i for i, x in enumerate(shop.rec.items)}
        self.of_shopper = {x["id"]: i for i, x in enumerate(shop.rec.shoppers)}

    def item(self, i):
        return {**self.shop.rec.items[i], "sold": int(self.shop.units[i])}

    def reason(self, found, i):
        """The source that speaks loudest for this product, measured against its own best suggestion."""
        best, why = 0.0, "popular"
        for s, bonus in (("together", 1.3), ("similar", 1.0), ("taste", 0.9), ("walk", 0.8), ("trending", 0.6)):
            if s in found.lists and i in found.lists[s]:
                strength = bonus * found.scores[s][i] / found.scores[s][found.lists[s][0]]
                if strength > best:
                    best, why = strength, s
        if why in ("together", "similar"):
            seed = int(found.seeds[why][i])
            start = "Often bought with" if why == "together" else "Similar to"
            name = self.shop.rec.items[seed]["title"]
            return {"type": why, "seed": self.item(seed), "text": f"{start} {inside(name)}"}
        why = "taste" if why == "walk" else why
        return {"type": why, "text": SENTENCES[why]}

    def recommend(self, user=None, events=(), basket=(), shown=(), place="home", k=12, explore=0.0, variety=0.3):
        shop, t0 = self.shop, time.perf_counter()
        if place == "basket" and len(basket):
            events = [*events, *((i, "cart") for i in basket)]
        profile = Profile(shop, user, events)
        exclude = np.unique(np.concatenate([profile.owned, profile.visit, np.array(basket, np.int64)]))
        found, _, score = self._rank(profile, exclude, marks := [])
        order = np.argsort(-score, kind="stable")
        ids = found.ids[order]
        place_of = {int(i): r for r, i in enumerate(ids)}

        near = ids[:max(80, 4 * k)]
        sims = shop.text.vecs[near] @ shop.text.vecs[near].T
        most = max(2, round(k * (1 - variety))) if variety > 0 else None
        shelf, aside = arrange.mix(near.tolist(), score[order][:len(near)].tolist(), lambda a, b: max(0.0, float(sims[a, b])),
                                   k, variety * 0.6, shop.kind[near].tolist(), most)
        picks = [int(near[p]) for p in shelf]
        tries = self._explore(profile, ids, picks, shown, round(explore * k)) if explore else {}
        for spot, i in tries.items():
            picks[spot] = i
        t1 = time.perf_counter()

        explored = set(tries.values())
        out = []
        for i in picks:
            in_lists = [s for s in SOURCES if s in found.lists and i in found.lists[s]]
            reason = {"type": "explore", "text": SENTENCES["explore"]} if i in explored else self.reason(found, i)
            at = place_of[i]
            out.append({**self.item(i), "score": round(float(score[order[at]]), 4), "reason": reason, "sources": in_lists,
                        "explored": i in explored, "rank_before": at})
        kept = {s: sum(s in p["sources"] for p in out) for s in found.lists}
        ms = {"find": marks[0] - t0, "rank": marks[1] - marks[0], "arrange": t1 - marks[1]}
        return {"items": out, "trace": {
            "sources": [{"name": s, "found": len(l), "kept": kept[s]} for s, l in found.lists.items()],
            "merged": len(found.ids), "ranked": len(found.ids), "set_aside": aside,
            "ms": {n: round(v * 1000, 2) for n, v in ms.items()}}}

    def _rank(self, profile, exclude, marks):
        found = find(self.shop, profile, exclude)
        marks.append(time.perf_counter())
        x = features.table(self.shop, profile, found)
        score = self.ranker.predict(x)
        marks.append(time.perf_counter())
        return found, x, score

    def _explore(self, profile, ids, picks, shown, slots):
        """Thompson sampling over kinds of product. A kind that was shown and ignored loses trust, a
        kind that was opened gains it, and a kind never shown stays uncertain, so it gets its chance."""
        shop = self.shop
        dice = random.Random(f"{profile.user}|{profile.visit.tolist()}|{len(shown)}")
        shown_kind = np.bincount(shop.kind[list(shown)], minlength=len(shop.kinds)) if len(shown) else np.zeros(len(shop.kinds))
        liked = np.bincount(shop.kind[profile.visit], profile.visit_weight, len(shop.kinds)) if len(profile.visit) else 0 * shown_kind
        taken = set(picks)
        pools = {}
        for i in ids[len(picks):].tolist():
            if i not in taken:
                pools.setdefault(int(shop.kind[i]), []).append(i)
        out = {}
        spots = [len(picks) - 1 - 2 * s for s in range(slots) if 2 * s < len(picks)]  # from the end, every other place
        spots += [s for s in range(len(picks) - 1, -1, -1) if s not in spots]
        for spot in spots[:min(slots, len(picks))]:
            if not pools:
                break
            draw = {c: dice.betavariate(1 + float(liked[c]), 3 + float(max(shown_kind[c] - liked[c], 0))) for c in pools}
            kind = max(draw, key=draw.get)
            pool = pools.pop(kind)
            # Little-known products first: that is where there is something to learn.
            weights = [1 / (5 + shop.buyers[i]) for i in pool]
            out[spot] = dice.choices(pool, weights)[0]
        return out

    def explain(self, item, user=None, events=()):
        """Why the ranking model gave this score."""
        profile = Profile(self.shop, user, events)
        exclude = np.setdiff1d(np.concatenate([profile.owned, profile.visit]), [item])
        found = find(self.shop, profile, exclude)
        if item not in found.ids:
            found.ids = np.append(found.ids, item)
        x = features.table(self.shop, profile, found)[np.flatnonzero(found.ids == item)[0]]
        base, effect = self.ranker.explain(x)
        rows = []
        for f, e in effect.items():
            name = features.NAMES[f]
            value = float(features.LOGS.get(name, float)(x[f]))
            rows.append({"name": name, "label": features.LABELS[name], "value": round(value, 4), "effect": round(e, 4)})
        rows.sort(key=lambda r: -abs(r["effect"]))
        return {"features": rows, "base": round(base, 4), "score": round(base + sum(effect.values()), 4)}


def load(folder=None):
    from . import data
    folder = data.FOLDER if folder is None else folder
    with np.load(folder / "model.npz") as z:
        learned = {k: z[k] for k in z.files}
    ranker = Ranker.from_json((folder / "ranker.json").read_text())
    return Engine(Shop(data.load(folder), learned=learned), ranker)


def results(folder):
    path = folder / "evaluation.json"
    return json.loads(path.read_text()) if path.exists() else None
