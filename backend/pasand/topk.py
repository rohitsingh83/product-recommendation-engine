"""The k largest numbers, with a small min-heap instead of a full sort: O(n log k)."""
import numpy as np
from numba import njit


@njit(cache=True)
def _sift_down(keys, ids, n):
    i = 0
    while True:
        small = i
        for child in (2 * i + 1, 2 * i + 2):
            if child < n and (keys[child] < keys[small]
                              or (keys[child] == keys[small] and ids[child] > ids[small])):
                small = child
        if small == i:
            return
        keys[i], keys[small] = keys[small], keys[i]
        ids[i], ids[small] = ids[small], ids[i]
        i = small


@njit(cache=True)
def _sift_up(keys, ids, i):
    while i > 0:
        up = (i - 1) // 2
        if keys[up] < keys[i] or (keys[up] == keys[i] and ids[up] > ids[i]):
            return
        keys[i], keys[up] = keys[up], keys[i]
        ids[i], ids[up] = ids[up], ids[i]
        i = up


@njit(cache=True)
def top_k(scores, k, floor=0.0):
    """Positions of the k largest scores above `floor`, best first. Equal scores: lower position first."""
    keys = np.empty(k, np.float64)
    ids = np.empty(k, np.int64)
    n = 0
    for i in range(len(scores)):
        s = scores[i]
        if not s > floor:
            continue
        if n < k:
            keys[n], ids[n] = s, i
            _sift_up(keys, ids, n)
            n += 1
        elif k > 0 and s > keys[0]:  # the root is the weakest one kept
            keys[0], ids[0] = s, i
            _sift_down(keys, ids, n)
    out = np.empty(n, np.int64)
    while n > 0:  # empty the heap, weakest first, filling the answer from the back
        n -= 1
        out[n] = ids[0]
        keys[0], ids[0] = keys[n], ids[n]
        _sift_down(keys, ids, n)
    return out
