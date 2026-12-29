"""Which products share orders: item-to-item collaborative filtering."""
import numpy as np
from numba import njit, prange

from .topk import top_k

LEAST = 3  # orders two products must share before we call them companions


@njit(cache=True, parallel=True)
def neighbours(io_start, io_orders, io_w, oi_start, oi_items, oi_w, n_items, k, shrink):
    """The k closest items of each item.

    For item a, walk to its orders and from each order to its other items, adding up as we go.
    Only pairs that really met are ever touched. Large orders say less about each pair in them,
    so order weights carry 1/log(size). The sum is then turned into a cosine, and `shrink` pulls
    pairs that met only a few times towards zero. Fewer than `LEAST` meetings are no evidence at all.
    """
    norm = np.zeros(n_items)
    for i in range(n_items):
        for p in range(io_start[i], io_start[i + 1]):
            norm[i] += io_w[p] * io_w[p]
    ids = np.full((n_items, k), -1, np.int32)
    sims = np.zeros((n_items, k), np.float32)
    for a in prange(n_items):
        acc = np.zeros(n_items)
        met = np.zeros(n_items)
        for p in range(io_start[a], io_start[a + 1]):
            o = io_orders[p]
            for q in range(oi_start[o], oi_start[o + 1]):
                b = oi_items[q]
                acc[b] += io_w[p] * oi_w[q]
                met[b] += 1
        acc[a] = 0
        for b in range(n_items):
            if met[b] < LEAST:
                acc[b] = 0
            elif acc[b] > 0:
                acc[b] = acc[b] / np.sqrt(norm[a] * norm[b]) * met[b] / (met[b] + shrink)
        best = top_k(acc, k)
        for j in range(len(best)):
            ids[a, j] = best[j]
            sims[a, j] = acc[best[j]]
    return ids, sims


@njit(cache=True)
def score(items, weights, ids, sims, n_items):
    """Every shopper item votes for its neighbours. Also returns the strongest voter of each."""
    out = np.zeros(n_items)
    seed = np.full(n_items, -1, np.int32)
    most = np.zeros(n_items)
    for x in range(len(items)):
        a = items[x]
        for j in range(ids.shape[1]):
            b = ids[a, j]
            if b < 0:
                break
            vote = weights[x] * sims[a, j]
            out[b] += vote
            if vote > most[b]:
                most[b], seed[b] = vote, a
    return out, seed


def pair_counts(item, io, oi, n_items):
    """In how many orders each other product was bought with this one."""
    met = np.zeros(n_items, np.int64)
    for o in io.cols[io.start[item]:io.start[item + 1]]:
        met[oi.cols[oi.start[o]:oi.start[o + 1]]] += 1
    met[item] = 0
    return met
