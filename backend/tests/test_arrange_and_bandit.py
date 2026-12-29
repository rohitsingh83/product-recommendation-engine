from collections import Counter

import numpy as np
import pytest

from pasand import arrange, bandit


def greedy(scores, sims, k, variety, group, most):
    """Plain maximal marginal relevance: look at every product for every place."""
    scale, shelf = (max(scores) - min(scores)) or 1.0, []
    while len(shelf) < k:
        full = {g for g, n in Counter(group[i] for i in shelf).items() if most and n >= most}
        left = [i for i in range(len(scores)) if i not in shelf and group[i] not in full]
        if not left:
            break
        shelf.append(max(left, key=lambda i: ((1 - variety) * (scores[i] - min(scores)) / scale
                                              - variety * max([sims[i, j] for j in shelf], default=0), -i)))
    return shelf


@pytest.mark.parametrize("variety", [0, 0.2, 0.6, 1])
@pytest.mark.parametrize("most", [None, 1, 3])
@pytest.mark.parametrize("seed", range(4))
def test_lazy_greedy_equals_plain_greedy(seed, variety, most):
    rng = np.random.default_rng(seed)
    v = np.abs(rng.normal(size=(50, 4)))
    v /= np.linalg.norm(v, axis=1, keepdims=True)
    scores, sims, group = rng.normal(size=50).tolist(), v @ v.T, rng.integers(0, 6, 50).tolist()
    shelf, _ = arrange.mix(list(range(50)), scores, lambda a, b: sims[a, b], 12, variety, group, most)
    assert shelf == greedy(scores, sims, 12, variety, group, most)
    assert most is None or max(Counter(group[i] for i in shelf).values()) <= most


def test_equal_scores_and_short_lists():
    assert arrange.mix([7, 8, 9], [1, 1, 1], lambda a, b: 0, 10, 0.3) == ([0, 1, 2], 0)
    assert arrange.mix([7, 8, 9], [1, 3, 2], lambda a, b: 0, 10, 0.3, "aab", 1) == ([1, 2], 1)


@pytest.mark.parametrize("rates, rounds", [([0.1, 0.5], 10), ([0, 0, 0], 100), ([1, 0.2, 0.9, 0.4], 1000)])
def test_bandit_counts_add_up(rates, rounds):
    out = bandit.simulate(rates, rounds, runs=20)
    marks = np.array(out["checkpoints"])
    assert marks[-1] == rounds and (np.diff(marks) > 0).all() and [p["name"] for p in out["policies"]] == list(bandit.NAMES)
    for p in out["policies"]:
        shown, clicks = np.array(p["shown"]), np.array(p["clicks"])
        assert np.allclose(shown.sum(1), marks, atol=0.05 * len(rates) + 1e-6)  # each is rounded to 0.1
        assert (np.diff(clicks) >= 0).all() and (clicks <= marks).all()
    assert np.allclose(out["best"], marks * max(rates), atol=0.051)
    assert out == bandit.simulate(rates, rounds, runs=20)


def test_thompson_beats_epsilon_greedy_on_a_clear_case():
    clicks = {p["name"]: p["clicks"][-1] for p in bandit.simulate([0.05, 0.1, 0.3], 5000)["policies"]}
    assert clicks["thompson"] > clicks["epsilon"] > 5000 * 0.15
