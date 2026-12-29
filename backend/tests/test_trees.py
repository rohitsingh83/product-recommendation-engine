import numpy as np
import pytest
from sklearn.metrics import ndcg_score

from pasand import trees


def lists(rng, n=30, features=4):
    """Lists of 1 to 24 rows whose labels follow a simple rule."""
    start = np.concatenate([[0], np.cumsum(rng.integers(1, 25, n))])
    x = rng.normal(size=(start[-1], features)).astype(np.float32)
    x[:, 3] = np.round(x[:, 3])  # few different values
    return x, ((x[:, 0] > 0.3) + (x[:, 1] > 0.8)).astype(float), start


def test_lambdas_equal_a_plain_loop(rng):
    x, label, start = lists(rng)
    score, depth = rng.normal(size=len(x)), 5
    g, h = np.zeros(len(x)), np.zeros(len(x))
    for s, e in zip(start, start[1:]):
        place = {i: r for r, i in enumerate(sorted(range(s, e), key=lambda i: -score[i]))}
        worth = lambda r: 1 / np.log2(r + 2) if r < depth else 0
        ideal = sum((2**v - 1) * worth(r) for r, v in enumerate(sorted(label[s:e], reverse=True)))
        for a in range(s, e):
            for b in range(s, e):
                if label[a] > label[b]:
                    change = abs((2 ** label[a] - 2 ** label[b]) * (worth(place[a]) - worth(place[b]))) / ideal
                    p = 1 / (1 + np.exp(score[a] - score[b]))
                    g[a] += change * p
                    g[b] -= change * p
                    h[[a, b]] += change * p * (1 - p)
    fast = trees.lambdas(score, label, start, depth)
    assert np.allclose(fast[0], g) and np.allclose(fast[1], h)


@pytest.mark.parametrize("values", [3, 63, 5000])
def test_bins_count_the_cuts_below(rng, values):
    x = (rng.integers(0, values, (500, 2)) / 7).astype(np.float32)
    cuts = trees.make_cuts(x)
    slow = (cuts[None] < x[:, :, None]).sum(2)
    assert (trees.to_bins(x, cuts) == slow).all()


def leaf_of(ranker, root, row):
    n, t = ranker.nodes, root
    while n["feat"][t] >= 0:
        t = n["left"][t] if row[n["feat"][t]] <= n["cut"][t] else n["right"][t]
    return t


def test_prediction_equals_the_training_score(rng):
    """Each leaf must hold the best step from the score so far, for just the rows that predict sends there."""
    x, label, start = lists(rng)
    ranker = trees.Ranker().fit(x, label, start, trees=8, leaves=6, rate=0.3, least=10)
    score = np.zeros(len(x))
    for root in ranker.roots:
        g, h = trees.lambdas(score, label, start, 20)
        leaves = np.array([leaf_of(ranker, root, row) for row in x])
        assert 1 < len(set(leaves.tolist())) <= 6
        for leaf in set(leaves.tolist()):
            at = leaves == leaf
            assert at.sum() >= 10
            assert ranker.nodes["value"][leaf] == pytest.approx(0.3 * g[at].sum() / (h[at].sum() + 1), abs=1e-9)
        score += ranker.nodes["value"][leaves]
    assert np.allclose(ranker.predict(x), score)


def test_explain_adds_up_and_json_keeps_everything(rng):
    x, label, start = lists(rng)
    ranker = trees.Ranker().fit(x, label, start, trees=20, least=10)
    score = ranker.predict(x)
    for row, s in zip(x[:40], score):
        base, effect = ranker.explain(row)
        assert base + sum(effect.values()) == pytest.approx(s)
    assert (trees.Ranker.from_json(ranker.to_json()).predict(x) == score).all()


def test_learns_a_simple_rule(rng):
    ranker = trees.Ranker().fit(*lists(rng, 200), valid=(v := lists(rng, 60)), trees=80, least=20, patience=20)
    guess = trees.ndcg(rng.random(len(v[0])), v[1], v[2], 10)
    learned = trees.ndcg(ranker.predict(v[0]), v[1], v[2], 10)
    assert learned > 0.97 > 0.85 > guess


@pytest.mark.parametrize("k", [1, 5, 10])
def test_ndcg_equals_scikit_learn(rng, k):
    label, score = rng.integers(0, 4, (30, 15)).astype(float), rng.random((30, 15))
    ours = trees.ndcg(score.ravel(), label.ravel(), np.arange(0, 451, 15), k)
    assert ours == pytest.approx(ndcg_score(2**label - 1, score, k=k))
