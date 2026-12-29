"""The small index that the Lab draws, and its search one step at a time."""
import numpy as np

from . import hnsw

SIZE = 300


class SmallIndex:
    def __init__(self, shop):
        self.shop = shop
        self.items = np.sort(np.argsort(-shop.buyers, kind="stable")[:SIZE])
        self.index = hnsw.Index(shop.text.vecs[self.items], m=5, ef_build=40)
        self.links = [[[int(x) for x in row if x >= 0] for row in layer] for layer in self.index.links]
        self.xy = self._flat()
        self.layers = [self._layer(lev) for lev in range(self.index.top, -1, -1)]

    def _flat(self, near=10, steps=500):
        """Draw many directions on paper: t-SNE (van der Maaten and Hinton, 2008). Near neighbours
        attract, everything repels, until distances on paper tell the same story."""
        v = self.index.vecs.astype(np.float64)
        n = len(v)
        d2 = 2 - 2 * v @ v.T
        np.fill_diagonal(d2, np.inf)
        width = np.sort(d2, axis=1)[:, near - 1:near]  # a crowded item looks less far
        p = np.exp(-3 * d2 / np.maximum(width, 1e-6))
        p /= p.sum(1, keepdims=True)
        p = (p + p.T) / (2 * n)
        _, _, axes = np.linalg.svd(v - v.mean(0), full_matrices=False)
        y = v @ axes[:2].T * 1e-2
        speed = np.zeros_like(y)
        for step in range(steps):
            gap = y[:, None] - y[None]
            q = 1 / (1 + (gap ** 2).sum(-1))
            np.fill_diagonal(q, 0)
            push = ((4 if step < 100 else 1) * p - q / q.sum()) * q
            speed = (0.5 if step < 100 else 0.8) * speed - 60 * 4 * (push[..., None] * gap).sum(1)
            y += speed
            y -= y.mean(0)
        # Half by position, half by rank, so that no corner is crowded.
        rank = np.argsort(np.argsort(y, axis=0), axis=0) / (n - 1)
        y = (y - y.min(0)) / (y.max(0) - y.min(0))
        return 0.02 + 0.96 * (y + rank) / 2

    def _name(self, n):
        return self.shop.rec.items[self.items[n]]

    def _layer(self, lev):
        at = np.flatnonzero(self.index.levels >= lev).tolist()
        spot = {n: s for s, n in enumerate(at)}
        edges = {tuple(sorted((spot[a], spot[b]))) for a in at for b in self.links[lev][a]}
        return {"level": lev, "edges": sorted(edges),
                "nodes": [{"id": self._name(n)["id"], "title": self._name(n)["title"],
                           "x": round(float(self.xy[n, 0]), 4), "y": round(float(self.xy[n, 1]), 4)} for n in at]}

    def walk(self, target, k=6, ef=12):
        """The same search as hnsw.py, but every hop is written down."""
        import heapq
        q = self.shop.text.vecs[target]
        dist = 1 - self.index.vecs @ q
        name = lambda n: self._name(n)["id"]
        steps, compared, at = [], 1, int(self.index.entry)
        for lev in range(self.index.top, 0, -1):
            seen = {at}
            while True:
                new = [x for x in self.links[lev][at] if x not in seen]
                seen.update(new)
                compared += len(new)
                best = min([at, *new], key=lambda n: dist[n])
                steps.append({"level": lev, "at": name(at), "looked_at": [name(x) for x in new], "best": name(best)})
                if best == at:
                    break
                at = best
        seen, to_visit, kept = {at}, [(dist[at], at)], [(-dist[at], at)]
        while to_visit:
            d, here = heapq.heappop(to_visit)
            if len(kept) == ef and d > -kept[0][0]:
                break
            new = [x for x in self.links[0][here] if x not in seen]
            seen.update(new)
            compared += len(new)
            for x in new:
                if len(kept) < ef or dist[x] < -kept[0][0]:
                    heapq.heappush(to_visit, (dist[x], x))
                    heapq.heappush(kept, (-dist[x], x))
                    if len(kept) > ef:
                        heapq.heappop(kept)
            best = max(kept)[1]
            steps.append({"level": 0, "at": name(here), "looked_at": [name(x) for x in new], "best": name(best)})
        found = [int(self.items[n]) for _, n in sorted(kept, reverse=True)]
        return steps, [i for i in found if i != target][:k], compared
