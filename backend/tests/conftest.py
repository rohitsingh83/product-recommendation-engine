import numpy as np
import pytest

import toy
from pasand import engine, trees
from pasand.shop import Shop


@pytest.fixture
def rng():
    return np.random.default_rng(42)


@pytest.fixture(scope="session")
def records(tmp_path_factory):
    return toy.write(tmp_path_factory.mktemp("shop"))


@pytest.fixture(scope="session")
def shop(records):
    """The made-up shop, seen from its last day."""
    return Shop(records)


@pytest.fixture(scope="session")
def small_engine(shop):
    """The made-up shop with a ranker that gives every product the same score."""
    leaf = {"feat": [-1], "cut": [0.0], "left": [0], "right": [0], "value": [0.5]}
    ranker = trees.Ranker()
    ranker._freeze(leaf, [0])
    return engine.Engine(shop, ranker)


@pytest.fixture(scope="session")
def state():
    """The real shop with everything the app loads."""
    from pasand import api
    return api.state()


@pytest.fixture(scope="session")
def client(state):
    from fastapi.testclient import TestClient

    from pasand import api
    return TestClient(api.app, raise_server_exceptions=False)
