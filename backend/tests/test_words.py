from functools import cache

import numpy as np
import pytest
from sklearn.feature_extraction.text import TfidfVectorizer

import toy
from pasand.hnsw import unit
from pasand.words import TfIdf, Trie, terms, tokens

TITLES = [t for _, t, _ in toy.rows()] + ["RED RED ROSE", "SET OF 6", "ROSE GLASSES"]


@pytest.mark.parametrize("query", ["red retrospot mug", "vintage vintage floral", "leopard thing", "zzz", "", *TITLES[::25]])
def test_tfidf_equals_scikit_learn(query):
    theirs = TfidfVectorizer(analyzer=terms, sublinear_tf=True)
    docs = theirs.fit_transform(TITLES)
    assert np.allclose(TfIdf(TITLES).similar(query), (docs @ theirs.transform([query]).T).toarray().ravel())


def test_short_vectors_keep_the_cosines():
    model = TfIdf(TITLES[:120])
    short = unit(model.dense())
    exact = np.array([model.similar(t) for t in TITLES[:120]])
    assert np.abs(short @ short.T - exact).mean() < 0.06


def edits(a, b):
    """The definition, word for word: insert, delete, replace, or swap two neighbours."""
    @cache
    def d(i, j):
        if not i or not j:
            return i + j
        best = min(d(i - 1, j) + 1, d(i, j - 1) + 1, d(i - 1, j - 1) + (a[i - 1] != b[j - 1]))
        if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
            best = min(best, d(i - 2, j - 2) + 1)
        return best
    return d(len(a), len(b))


@pytest.mark.parametrize("limit", [0, 1, 2, 3])
@pytest.mark.parametrize("word", ["mug", "retrospt", "polkadto", "unbrella", "x", "tining", "lunhc", "bnuting"])
def test_near_equals_edit_distance_to_every_word(word, limit):
    all_words = {w for t in TITLES for w in tokens(t)}
    slow = {(edits(word, w), w) for w in all_words if edits(word, w) <= limit}
    assert {(n, w) for n, w, _ in Trie(TITLES).near(word, limit)} == slow


@pytest.mark.parametrize("typed, meant", [
    ("red retrospot mug", "RED RETROSPOT MUG"), ("retrospto mug", "RED RETROSPOT MUG"), ("leopard umbrela", "LEOPARD UMBRELLA"),
    ("wodland lantrn", "WOODLAND LANTERN"), ("SPACE Lant", "SPACEBOY LANTERN"), ("jumbo bags, spaceboy!", "SPACEBOY JUMBO BAG")])
def test_search(typed, meant):
    assert TITLES[Trie(TITLES).search(typed, np.zeros(len(TITLES)), 5)[0]] == meant


def test_search_needs_every_word_and_puts_popular_first():
    trie, sold = Trie(TITLES), np.arange(len(TITLES))
    found = trie.search("mug", sold, 100)
    assert len(found) == 8 and found == sorted(found, reverse=True)
    assert trie.search("mug xylophone", sold, 100) == [] == trie.search("लाल 😀 42", sold, 5)
