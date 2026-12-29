"""Matrix factorisation for implicit feedback (Hu, Koren and Volinsky, 2008).

Every shopper and every product gets a short vector, and their dot product says how well they fit.
With one side fixed, the best value of the other is a small linear system, so we alternate.
"""
import numpy as np
from numba import njit, prange


@njit(cache=True)
def cholesky_solve(a, b):
    """Solve a x = b for a symmetric positive definite a. Overwrites both."""
    n = len(b)
    for j in range(n):
        d = a[j, j]
        for k in range(j):
            d -= a[j, k] * a[j, k]
        d = np.sqrt(d)
        a[j, j] = d
        for i in range(j + 1, n):
            s = a[i, j]
            for k in range(j):
                s -= a[i, k] * a[j, k]
            a[i, j] = s / d
    for i in range(n):  # forward
        for k in range(i):
            b[i] -= a[i, k] * b[k]
        b[i] /= a[i, i]
    for i in range(n - 1, -1, -1):  # and back
        for k in range(i + 1, n):
            b[i] -= a[k, i] * b[k]
        b[i] /= a[i, i]
    return b


@njit(cache=True)
def gram(v):
    f = v.shape[1]
    g = np.zeros((f, f))
    for r in range(v.shape[0]):
        for i in range(f):
            for j in range(i + 1):
                g[i, j] += v[r, i] * v[r, j]
    return g


@njit(cache=True)
def fold_in(cols, vals, other, g, reg):
    """The vector of one shopper from what they touched. Works for someone never seen in training."""
    f = other.shape[1]
    a = g.copy()
    b = np.zeros(f)
    for p in range(len(cols)):
        v = other[cols[p]]
        c = vals[p]
        for i in range(f):
            b[i] += (1 + c) * v[i]
            cv = c * v[i]
            for j in range(i + 1):
                a[i, j] += cv * v[j]
    for i in range(f):
        a[i, i] += reg
    return cholesky_solve(a, b)


@njit(cache=True, parallel=True)
def _half(start, cols, vals, other, reg):
    n = len(start) - 1
    out = np.zeros((n, other.shape[1]))
    g = gram(other)
    for r in prange(n):
        s, e = start[r], start[r + 1]
        if e > s:
            out[r] = fold_in(cols[s:e], vals[s:e], other, g, reg)
    return out


def train(by_user, by_item, factors=48, reg=10.0, rounds=12, seed=7):
    """`vals` hold the extra confidence of each pair. Returns item vectors and shopper vectors."""
    rng = np.random.default_rng(seed)
    items = rng.normal(0, 0.1, (len(by_item.start) - 1, factors))
    users = None
    for _ in range(rounds):
        users = _half(by_user.start, by_user.cols, by_user.vals, items, reg)
        items = _half(by_item.start, by_item.cols, by_item.vals, users, reg)
    return items, users
