"""Hierarchical navigable small world graph (Malkov and Yashunin, 2016): nearest neighbours
without comparing with everything.

Like a skip list for space. Few items live on the top layers, with long links. A search hops
greedily down the layers and explores more carefully only on the bottom one.
"""
import numpy as np
from numba import njit


@njit(cache=True)
def _dist(a, b):
    s = 0.0
    for i in range(len(a)):
        s += a[i] * b[i]
    return 1.0 - s


@njit(cache=True)
def _push(keys, ids, n, key, i):
    """Add to a min-heap."""
    while n > 0:
        up = (n - 1) // 2
        if keys[up] <= key:
            break
        keys[n], ids[n] = keys[up], ids[up]
        n = up
    keys[n], ids[n] = key, i


@njit(cache=True)
def _pop(keys, ids, n):
    """Take the smallest off a min-heap of n."""
    top, top_id = keys[0], ids[0]
    n -= 1
    key, i = keys[n], ids[n]
    at = 0
    while 2 * at + 1 < n:
        c = 2 * at + 1
        if c + 1 < n and keys[c + 1] < keys[c]:
            c += 1
        if keys[c] >= key:
            break
        keys[at], ids[at] = keys[c], ids[c]
        at = c
    keys[at], ids[at] = key, i
    return top, top_id


@njit(cache=True)
def search_layer(vecs, links, q, entry, ef, mark, stamp):
    """Best-first search on one layer. Returns ids and distances, nearest first, and the work done."""
    size = links.shape[0] + 1
    ck, ci = np.empty(size), np.empty(size, np.int64)  # to visit, nearest first
    rk, ri = np.empty(ef + 1), np.empty(ef + 1, np.int64)  # kept, furthest first (negated keys)
    nc = nr = seen = 0
    for e in entry:
        d = _dist(vecs[e], q)
        mark[e] = stamp
        seen += 1
        _push(ck, ci, nc, d, e)
        nc += 1
        _push(rk, ri, nr, -d, e)
        nr += 1
        if nr > ef:
            _pop(rk, ri, nr)
            nr -= 1
    while nc:
        d, c = _pop(ck, ci, nc)
        nc -= 1
        if nr == ef and d > -rk[0]:
            break  # nothing left to visit can beat what we have
        for x in links[c]:
            if x < 0:
                break
            if mark[x] == stamp:
                continue
            mark[x] = stamp
            dx = _dist(vecs[x], q)
            seen += 1
            if nr < ef or dx < -rk[0]:
                _push(ck, ci, nc, dx, x)
                nc += 1
                _push(rk, ri, nr, -dx, x)
                nr += 1
                if nr > ef:
                    _pop(rk, ri, nr)
                    nr -= 1
    ids, ds = np.empty(nr, np.int64), np.empty(nr)
    while nr:
        d, i = _pop(rk, ri, nr)
        nr -= 1
        ids[nr], ds[nr] = i, -d
    return ids, ds, seen


@njit(cache=True)
def _choose(vecs, ids, ds, m):
    """Keep a link only if it is closer to us than to a link already kept, so links spread out."""
    kept = np.empty(m, np.int64)
    n = 0
    for i in range(len(ids)):
        good = True
        for j in range(n):
            if _dist(vecs[ids[i]], vecs[kept[j]]) < ds[i]:
                good = False
                break
        if good:
            kept[n] = ids[i]
            n += 1
            if n == m:
                break
    return kept[:n]


@njit(cache=True)
def _connect(vecs, links, a, b, m):
    row = links[a]
    n = 0
    while n < len(row) and row[n] >= 0:
        if row[n] == b:
            return
        n += 1
    if n < m:
        row[n] = b
        return
    ids = np.empty(n + 1, np.int64)
    ids[:n] = row[:n]
    ids[n] = b
    ds = np.empty(n + 1)
    for i in range(n + 1):
        ds[i] = _dist(vecs[a], vecs[ids[i]])
    order = np.argsort(ds)
    kept = _choose(vecs, ids[order], ds[order], m)
    row[:] = -1
    row[:len(kept)] = kept


@njit(cache=True)
def _build(vecs, levels, links, m, ef):
    n = len(vecs)
    mark = np.zeros(n, np.int64)
    stamp = 0
    entry, top = 0, levels[0]
    for i in range(1, n):
        at = np.array([entry])
        for lev in range(top, levels[i], -1):
            stamp += 1
            at = search_layer(vecs, links[lev], vecs[i], at, 1, mark, stamp)[0]
        for lev in range(min(top, levels[i]), -1, -1):
            stamp += 1
            at, ds, _ = search_layer(vecs, links[lev], vecs[i], at, ef, mark, stamp)
            cap = links.shape[2] if lev == 0 else m
            kept = _choose(vecs, at, ds, m)
            links[lev, i, :len(kept)] = kept
            for b in kept:
                _connect(vecs, links[lev], b, i, cap)
        if levels[i] > top:
            entry, top = i, levels[i]
    return entry


@njit(cache=True)
def _search(vecs, links, entry, top, q, ef, mark, stamp):
    at = np.array([entry])
    seen = 0
    for lev in range(top, 0, -1):
        at, _, s = search_layer(vecs, links[lev], q, at, 1, mark, stamp + lev)
        seen += s
    ids, ds, s = search_layer(vecs, links[0], q, at, ef, mark, stamp)
    return ids, ds, seen + s


def unit(v):
    v = np.asarray(v, np.float32)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


class Index:
    """Cosine search. Vectors are scaled to length one on the way in."""

    def __init__(self, vecs, m=12, ef_build=80, seed=7):
        self.vecs = np.ascontiguousarray(unit(vecs))
        n = len(self.vecs)
        rng = np.random.default_rng(seed)
        self.levels = np.minimum((-np.log(1 - rng.random(n)) / np.log(m)).astype(np.int64), 6)
        self.links = np.full((self.levels.max() + 1, n, 2 * m), -1, np.int32)
        self.entry = _build(self.vecs, self.levels, self.links, m, ef_build)
        self.top = int(self.levels[self.entry])

    def search(self, q, k, ef=64):
        """The k nearest: ids, cosines, and how many vectors were compared."""
        mark = np.zeros(len(self.vecs), np.int64)
        ids, ds, seen = _search(self.vecs, self.links, self.entry, self.top,
                                unit(q).astype(np.float32), max(ef, k), mark, 1)
        return ids[:k], 1 - ds[:k], seen

