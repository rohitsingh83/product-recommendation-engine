"""top_k, compressed rows, and products bought together."""
import numpy as np
import pytest

from pasand import sparse, together
from pasand.topk import top_k


@pytest.mark.parametrize("k", [0, 1, 7, 100, 500])
@pytest.mark.parametrize("values", [5, 10**6])  # 5 different values give many ties
def test_top_k_equals_a_full_sort(rng, k, values):
    scores = rng.integers(-values, values, 300) / 3.0
    slow = [i for i in sorted(range(300), key=lambda i: (-scores[i], i)) if scores[i] > 0][:k]
    assert top_k(scores, k).tolist() == slow


def test_top_k_floor(rng):
    scores = rng.normal(size=50)
    assert top_k(scores, 50, -np.inf).tolist() == np.argsort(-scores, kind="stable").tolist()
    assert len(top_k(np.zeros(5), 3)) == 0


def dense(rows, n_cols):
    out = np.zeros((len(rows.start) - 1, n_cols))
    for r in range(len(out)):
        at = slice(rows.start[r], rows.start[r + 1])
        out[r, rows.cols[at]] = rows.vals[at]
    return out


def test_build_and_merge_equal_a_dense_matrix(rng):
    r, c, v = rng.integers(0, 20, 400), rng.integers(0, 15, 400), rng.random(400)
    slow = np.zeros((20, 15))
    np.add.at(slow, (r, c), v)
    rows = sparse.build(*sparse.merge_repeats(r, c, v, 15), 20)
    assert np.allclose(dense(rows, 15), slow, atol=1e-6)


def test_build_keeps_empty_rows():
    rows = sparse.build([3, 1], [0, 2], [1, 2], 5)
    assert rows.start.tolist() == [0, 0, 1, 1, 2, 2]


@pytest.fixture
def orders(rng):
    return [np.sort(rng.choice(30, rng.integers(1, 9), replace=False)) for _ in range(120)]


def both_ways(orders, rng):
    o = np.repeat(np.arange(len(orders)), [len(x) for x in orders])
    i = np.concatenate(orders)
    w_io, w_oi = rng.random(len(o)) + 0.1, rng.random(len(o)) + 0.1
    return sparse.build(i, o, w_io, 30), sparse.build(o, i, w_oi, len(orders))


def test_neighbours_equal_the_dense_formula(rng, orders):
    io, oi = both_ways(orders, rng)
    a, b = dense(io, len(orders)), dense(oi, 30)
    met = (a > 0).astype(float) @ (b > 0)
    norm = (a**2).sum(1)
    slow = a @ b / np.sqrt(np.outer(norm, norm)) * met / (met + 5)
    slow[met < together.LEAST] = 0
    np.fill_diagonal(slow, 0)
    ids, sims = together.neighbours(*io, *oi, 30, 30, 5.0)
    fast = np.zeros((30, 30))
    for x in range(30):
        n = (ids[x] >= 0).sum()
        fast[x, ids[x, :n]] = sims[x, :n]
        assert (np.diff(sims[x, :n]) <= 0).all()
    assert np.allclose(fast, slow, atol=1e-5)


def test_votes_and_the_strongest_voter(rng):
    ids = np.array([rng.permutation(12)[:5] for _ in range(12)], np.int32)
    ids[3, 2:] = -1
    sims = np.sort(rng.random((12, 5)).astype(np.float32))[:, ::-1].copy()
    items, weights = np.array([1, 3, 8]), np.array([0.5, 2.0, 1.0])
    votes = np.zeros((3, 12))
    for x, (a, w) in enumerate(zip(items, weights)):
        for b, s in zip(ids[a], sims[a]):
            if b >= 0:
                votes[x, b] = w * s
    out, seed = together.score(items, weights, ids, sims, 12)
    assert np.allclose(out, votes.sum(0))
    assert seed.tolist() == [items[votes[:, b].argmax()] if votes[:, b].any() else -1 for b in range(12)]


def test_pair_counts_equal_sets(rng, orders):
    io, oi = both_ways(orders, rng)
    sets = [set(o.tolist()) for o in orders]
    for a in range(30):
        slow = [sum(a in s and b in s for s in sets) if a != b else 0 for b in range(30)]
        assert together.pair_counts(a, io, oi, 30).tolist() == slow
