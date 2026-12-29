"""Personalised PageRank on the graph of shoppers and products.

Imagine someone who starts at a product you liked, moves to a shopper who bought it, then to
another of their products, and so on, and now and then jumps back to the start. Products they
visit often are close to your taste, even without a single shared order.

Local push (Andersen, Chung and Lang, 2006) finds this without touching the whole graph: a queue
holds the nodes that still have enough probability to pass on.
"""
import numpy as np
from numba import njit


@njit(cache=True)
def push(seeds, weights, iu_start, iu_users, ui_start, ui_items, jump=0.25, eps=2e-6):
    n_items = len(iu_start) - 1
    n = n_items + len(ui_start) - 1  # products first, then shoppers
    settled = np.zeros(n)
    waiting = np.zeros(n)
    queued = np.zeros(n, np.bool_)
    queue = np.empty(n + 1, np.int64)  # ring buffer: a node is in it at most once
    head = tail = 0
    total = weights.sum()
    for i in range(len(seeds)):
        waiting[seeds[i]] += weights[i] / total
        if not queued[seeds[i]]:
            queued[seeds[i]] = True
            queue[tail] = seeds[i]
            tail = (tail + 1) % (n + 1)
    while head != tail:
        u = queue[head]
        head = (head + 1) % (n + 1)
        queued[u] = False
        mass, waiting[u] = waiting[u], 0.0
        if u < n_items:
            s, e, near, off = iu_start[u], iu_start[u + 1], iu_users, n_items
        else:
            s, e, near, off = ui_start[u - n_items], ui_start[u - n_items + 1], ui_items, 0
        if e == s:
            settled[u] += mass
            continue
        settled[u] += jump * mass
        share = (1 - jump) * mass / (e - s)
        for p in range(s, e):
            v = near[p] + off
            waiting[v] += share
            if not queued[v]:
                if v < n_items:
                    d = iu_start[v + 1] - iu_start[v]
                else:
                    d = ui_start[v - n_items + 1] - ui_start[v - n_items]
                if waiting[v] > eps * d:
                    queued[v] = True
                    queue[tail] = v
                    tail = (tail + 1) % (n + 1)
    return settled[:n_items], waiting.sum()
