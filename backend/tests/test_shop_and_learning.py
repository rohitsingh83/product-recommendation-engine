"""Counting facts about the shop, and never looking at the future."""
import numpy as np
import pytest

from pasand import features, learn
from pasand.find import find
from pasand.profile import Profile
from pasand.shop import Shop

CUT = 370


@pytest.fixture(scope="module")
def past(records, shop):
    return Shop(records, CUT, shop.text)


def altered(records):
    """The same past, with other products, amounts and shoppers from the cut day on."""
    rng = np.random.default_rng(0)
    first = np.searchsorted(records.order_day, CUT)
    item, units, who = records.line_item.copy(), records.line_units.copy(), records.order_shopper.copy()
    late = records.line_order >= first
    assert late.sum() > 500
    item[late], units[late] = rng.integers(0, len(records.items), late.sum()), 99
    who[first:] = rng.integers(0, len(records.shoppers), len(who) - first)
    return records._replace(line_item=item, line_units=units, order_shopper=who)


def test_later_orders_change_nothing_we_know(records, past):
    other = Shop(altered(records), CUT, past.text)
    cases = learn.month_ahead(past) + learn.baskets(past)
    assert len(cases) > 50
    for forget in (False, True):
        some = [c for c in cases if c[1] or not forget]
        for a, b in zip(learn.lists(past, some, forget), learn.lists(other, some, forget)):
            assert np.array_equal(a, b)


def test_answers_are_new_products_from_the_next_month(records, past):
    day, who = records.order_day[records.line_order], records.order_shopper[records.line_order]
    ahead = (day >= CUT) & (day < CUT + 30)
    for cases in (learn.month_ahead(past), learn.baskets(past)):
        for u, events, answers in cases:
            before = set(records.line_item[(who == u) & (day < CUT)].tolist())
            after = set(records.line_item[(who == u) & ahead].tolist())
            basket = {i for i, _ in events}
            assert len(answers) and not set(answers.tolist()) & (before | basket) and set(answers.tolist()) | basket <= after


def test_no_example_offers_an_owned_product(past):
    for u, events, _ in learn.month_ahead(past)[:40] + learn.baskets(past)[:40]:
        p = Profile(past, u, events)
        found = find(past, p, np.union1d(p.owned, p.visit))
        assert not np.isin(found.ids, np.concatenate([p.owned, p.visit])).any() and past.on_sale[found.ids].all()


def test_item_facts_equal_slow_counting(records, past):
    age, item = CUT - records.order_day[records.line_order], records.line_item
    who = records.order_shopper[records.line_order]
    for i in range(0, past.n_items, 7):
        def buyers(lo, hi):
            return len(set(who[(item == i) & (age >= lo) & (age <= hi)].tolist()))
        times = np.bincount(who[(item == i) & (age > 0)])
        assert past.buyers[i] == buyers(1, 9999) and past.month[i] == buyers(1, 30) and past.quarter[i] == buyers(1, 90)
        assert past.trend[i] == 2 * buyers(1, 7) + buyers(1, 14) + buyers(1, 30) / 2
        assert past.season[i] == pytest.approx((buyers(336, 365) + 1) / (buyers(306, 395) / 3 + 1))
        assert past.age[i] == age[(item == i) & (age > 0)].max() and past.idle[i] == age[(item == i) & (age > 0)].min()
        assert past.again[i] == pytest.approx((times > 1).sum() / (times > 0).sum())


def test_likeness_is_a_cosine(records):
    """together.py says the sums become a cosine, so no pair may go over 1, however old its orders."""
    pair = Shop(records._replace(
        order_day=np.zeros(20, int), order_shopper=np.arange(20), line_order=np.repeat(np.arange(20), 2),
        line_item=np.tile([0, 1], 20), line_units=np.ones(40, int)), until=730)
    assert pair.near_ids[0, 0] == 1 and pair.near_sims[0, 0] <= 1


def test_latest_step_counts_most_and_repeats_count_once(shop):
    p = Profile(shop, None, [(1, "view"), (2, "view"), (1, "view"), (3, "view")])
    w = dict(zip(p.items.tolist(), p.weights))
    assert w == pytest.approx({3: 1, 1: 0.92, 2: 0.92**2})
    assert Profile(shop).empty()


def test_table_has_a_finite_number_for_everything(shop):
    for user, events in ((None, []), (None, [(5, "cart")]), (3, []), (3, [(5, "view")] * 2000)):
        p = Profile(shop, user, events)
        found = find(shop, p, p.owned)
        x = features.table(shop, p, found)
        assert x.shape == (len(found.ids), len(features.NAMES)) and np.isfinite(x).all()
