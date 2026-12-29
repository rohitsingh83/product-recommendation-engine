"""Matrix factorisation, the graph walk and the vector index."""
import numpy as np
import pytest

from pasand import factors, hnsw, sparse, walk


@pytest.mark.parametrize("n", [1, 2, 10, 48])
def test_cholesky_equals_numpy(rng, n):
    m = rng.normal(size=(n, n))
    a, b = m @ m.T + np.eye(n), rng.normal(size=n)
    assert np.allclose(factors.cholesky_solve(a.copy(), b.copy()), np.linalg.solve(a, b))


def test_fold_in_equals_the_normal_equations(rng):
    v = rng.normal(size=(40, 8))
    cols, conf = np.array([3, 7, 30], np.int32), np.array([1.0, 4.0, 0.5], np.float32)
    c = np.ones(40)
    c[cols] += conf
    liked = np.zeros(40)
    liked[cols] = 1
    slow = np.linalg.solve(v.T @ (c[:, None] * v) + 2 * np.eye(8), v.T @ (c * liked))
    assert np.allclose(factors.fold_in(cols, conf, v, factors.gram(v), 2.0), slow)


def test_training_lowers_the_loss_every_round(rng):
    conf = rng.random((60, 40)) * 5 * (rng.random((60, 40)) < 0.15)
    u, i = np.nonzero(conf)
    by_user, by_item = sparse.build(u, i, conf[u, i], 60), sparse.build(i, u, conf[u, i], 40)

    def loss(rounds):
        items, users = factors.train(by_user, by_item, factors=6, reg=1.0, rounds=rounds)
        gap = (conf > 0) - users @ items.T
        return ((1 + conf) * gap**2).sum() + (users**2).sum() + (items**2).sum()

    losses = [loss(n) for n in (1, 2, 3, 5, 10)]
    assert losses == sorted(losses, reverse=True) and losses[-1] < 0.98 * losses[0]


@pytest.fixture
def graph(rng):
    """A random graph of 40 products and 25 shoppers where nobody is alone."""
    has = rng.random((40, 25)) < 0.1
    has[np.arange(40), np.arange(40) % 25] = True
    i, u = np.nonzero(has)
    iu, ui = sparse.build(i, u, np.ones(len(i)), 40), sparse.build(u, i, np.ones(len(i)), 25)
    return has, (iu.start, iu.cols, ui.start, ui.cols)


SEEDS, WEIGHTS = np.array([4, 9, 21]), np.array([1.0, 3.0, 0.5])


@pytest.mark.parametrize("eps", [1e-2, 1e-4, 1e-10])
def test_push_equals_exact_pagerank_within_its_bound(graph, eps):
    has, arrays = graph
    links = np.block([[np.zeros((40, 40)), has], [has.T, np.zeros((25, 25))]])
    degree = links.sum(1)
    start = np.zeros(65)
    start[SEEDS] = WEIGHTS / WEIGHTS.sum()
    exact = np.linalg.solve(np.eye(65) - 0.75 * (links / degree[:, None]).T, 0.25 * start)[:40]
    got, _ = walk.push(SEEDS, WEIGHTS, *arrays, jump=0.25, eps=eps)
    error = exact - got  # push never settles too much, and at most eps * degree too little
    assert (error > -1e-12).all() and (error <= eps * degree[:40] + 1e-12).all()


@pytest.mark.parametrize("eps", [1e-2, 1e-5, 1e-13])
def test_push_loses_no_probability(graph, eps):
    # In a two-sided graph with products as seeds, products end up with exactly 1 / (2 - jump).
    got, waiting = walk.push(SEEDS, WEIGHTS, *graph[1], jump=0.25, eps=eps)
    assert got.sum() <= 1 / 1.75 + 1e-9 <= got.sum() + waiting + 2e-9


def test_push_from_a_product_nobody_bought():
    iu, ui = sparse.build([0], [0], [1], 3), sparse.build([0], [0], [1], 1)
    got, waiting = walk.push(np.array([2]), np.array([5.0]), iu.start, iu.cols, ui.start, ui.cols)
    assert got.tolist() == [0, 0, 1] and waiting == 0


@pytest.fixture(scope="module")
def index():
    return hnsw.Index(np.random.default_rng(1).normal(size=(2000, 24)))


def test_hnsw_recall_and_order(index, rng):
    right = []
    for q in rng.normal(size=(100, 24)):
        ids, cos, compared = index.search(q, 10, ef=120)
        exact = index.vecs @ hnsw.unit(q)
        assert np.allclose(cos, exact[ids], atol=1e-5) and (np.diff(cos) <= 0).all()
        assert len(set(ids.tolist())) == 10 and compared < 2000
        right.append(len(set(ids.tolist()) & set(np.argsort(-exact)[:10].tolist())) / 10)
    assert np.mean(right) > 0.95


def test_hnsw_links_are_valid(index):
    for level, layer in enumerate(index.links):
        for a, row in enumerate(layer):
            n = (row >= 0).sum()
            to = row[:n]
            assert (row[n:] == -1).all() and a not in to and len(set(to.tolist())) == n
            assert (index.levels[to] >= level).all()
            assert n == 0 or index.levels[a] >= level
            assert n <= (24 if level == 0 else 12)


@pytest.mark.parametrize("vecs", [np.ones((1, 4)), np.ones((60, 4)), np.zeros((5, 4)), np.eye(3)])
def test_hnsw_on_odd_input(vecs):
    ids, cos, _ = hnsw.Index(vecs).search(vecs[0], 100)
    assert len(ids) == len(set(ids.tolist())) <= len(vecs) and len(ids) >= 1 and np.isfinite(cos).all()
