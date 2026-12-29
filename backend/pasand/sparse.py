"""Compressed rows: all neighbours of row r are in cols[start[r]:start[r + 1]]."""
from typing import NamedTuple

import numpy as np
from numba import njit


class Rows(NamedTuple):
    start: np.ndarray
    cols: np.ndarray
    vals: np.ndarray


@njit(cache=True)
def _fill(rows, cols, vals, n):
    start = np.zeros(n + 1, np.int64)
    for r in rows:
        start[r + 1] += 1
    for r in range(n):
        start[r + 1] += start[r]
    at = start[:-1].copy()
    out_c = np.empty(len(rows), np.int32)
    out_v = np.empty(len(rows), np.float32)
    for i in range(len(rows)):
        p = at[rows[i]]
        out_c[p], out_v[p] = cols[i], vals[i]
        at[rows[i]] += 1
    return start, out_c, out_v


def build(rows, cols, vals, n) -> Rows:
    """Counting sort by row, O(rows + entries)."""
    return Rows(*_fill(np.asarray(rows, np.int64), np.asarray(cols, np.int32),
                       np.asarray(vals, np.float32), n))


def merge_repeats(rows, cols, vals, n_cols):
    """Add up the values of equal (row, col) pairs."""
    key = np.asarray(rows, np.int64) * n_cols + cols
    unique, where = np.unique(key, return_inverse=True)
    return unique // n_cols, unique % n_cols, np.bincount(where, weights=vals)
