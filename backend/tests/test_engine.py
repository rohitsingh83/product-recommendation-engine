"""Find, rank and arrange on the made-up shop."""
import numpy as np
import pytest


def ids(answer):
    return [p["id"] for p in answer["items"]]


@pytest.mark.parametrize("k", [1, 5, 12])
@pytest.mark.parametrize("explore", [0, 0.25, 0.5, 0.75, 1])
def test_explores_as_often_as_asked(small_engine, k, explore):
    answer = small_engine.recommend(None, [(3, "view")], k=k, explore=explore, variety=0)["items"]
    assert len({p["id"] for p in answer}) == k
    assert sum(p["explored"] for p in answer) == min(round(explore * k), len(small_engine.shop.kinds) - 1)
    assert all(p["explored"] == (p["reason"]["type"] == "explore") for p in answer)


def test_nothing_left_to_suggest_gives_an_empty_shelf(small_engine):
    everything = [(i, "view") for i in range(small_engine.shop.n_items)]
    assert small_engine.recommend(None, everything)["items"] == []


def test_ignored_kinds_lose_trust(small_engine):
    shop = small_engine.shop
    mugs = np.flatnonzero(shop.kind == shop.kinds.index("mug")).tolist()

    def tries(shown):  # vary the length of `shown`, because it seeds the dice
        picks = (small_engine.recommend(None, shown=shown + mugs[:1] * n, explore=0.2)["items"] for n in range(60))
        return sum(p["kind"] == "mug" for s in picks for p in s if p["explored"])

    assert tries(mugs * 50) < tries([])


def test_explanation_adds_up(small_engine):
    out = small_engine.explain(4, 2)
    assert out["score"] == pytest.approx(out["base"] + sum(f["effect"] for f in out["features"]), abs=1e-3) == 0.5
