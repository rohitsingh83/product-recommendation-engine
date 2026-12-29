"""Showing what works against finding out what works."""
import numpy as np
from numba import njit

NAMES = ("greedy", "epsilon", "thompson")


@njit(cache=True)
def _play(policy, rates, rounds, epsilon, marks, seed):
    np.random.seed(seed)
    n = len(rates)
    clicks, shown = np.zeros(n, np.int64), np.zeros(n, np.int64)
    out_c, out_s = np.zeros(len(marks), np.int64), np.zeros((len(marks), n), np.int64)
    m = 0
    for t in range(1, rounds + 1):
        if policy == 2:  # draw a believable rate for each, and show the one with the highest draw
            best, arm = -1.0, 0
            for a in range(n):
                draw = np.random.beta(1 + clicks[a], 1 + shown[a] - clicks[a])
                if draw > best:
                    best, arm = draw, a
        elif t <= n:
            arm = t - 1  # greedy and epsilon-greedy try everything once
        elif policy == 1 and np.random.random() < epsilon:
            arm = np.random.randint(n)
        else:
            best, arm, ties = -1.0, 0, 0
            for a in range(n):
                r = clicks[a] / shown[a]
                if r > best:
                    best, arm, ties = r, a, 1
                elif r == best:
                    ties += 1
                    if np.random.randint(ties) == 0:
                        arm = a
        shown[arm] += 1
        clicks[arm] += np.random.random() < rates[arm]
        if t == marks[m]:
            out_c[m] = clicks.sum()
            out_s[m] = shown
            m += 1
    return out_c, out_s


def simulate(rates, rounds, seed=7, epsilon=0.1, points=60, runs=100):
    """Averages over many runs, because one run says more about luck than about the policy."""
    rates = np.asarray(rates, np.float64)
    marks = np.unique(np.linspace(1, rounds, min(points, rounds)).astype(np.int64))
    runs = max(1, min(runs, 1_000_000 // rounds))
    policies = []
    for p, name in enumerate(NAMES):
        clicks, shown = np.zeros(len(marks)), np.zeros((len(marks), len(rates)))
        for r in range(runs):
            c, s = _play(p, rates, rounds, epsilon, marks, (seed + r * 7919) % 2**31)
            clicks += c
            shown += s
        policies.append({"name": name, "clicks": np.round(clicks / runs, 1).tolist(), "shown": np.round(shown / runs, 1).tolist()})
    return {"checkpoints": marks.tolist(), "runs": runs, "policies": policies,
            "best": np.round(marks * rates.max(), 1).tolist()}
