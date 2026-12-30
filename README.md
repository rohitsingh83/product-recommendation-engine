# Pasand पसंद: a shop that learns what you like

**[Try it live](https://pasand-recommendations.vercel.app)** (the first visit after a quiet spell takes a few seconds to start)

Open a product and the whole shop wall changes to match. Pasand is a recommendation engine on 36,303 real orders from an online gift shop, with every algorithm written from scratch in Python. *Pasand* means liking, or choice.

![The shop wall for one shopper, with a reason under each product](docs/screenshots/shopper.jpg)

The data has no photos, so every product is drawn from the words in its title. "Jumbo bag paisley park" becomes a bag with paisleys.

## What it does

**Shop.** Be a new visitor or one of 5,838 real shoppers. Look, add to the basket or buy, and the wall is chosen again in about 10 ms. Every product says why it is there. Two sliders set how mixed the wall is, and how often it tries something new.

![Every step from 4,191 products to 12](docs/screenshots/chosen.jpg)

**Product and basket.** What goes well with it, what is similar, and sets that people buy together.

![A cake stand with the teacups people buy with it](docs/screenshots/product.jpg)

**New product.** Type the title of a product that nobody has bought. Pasand draws it, and finds the shoppers who may want it.

![A new blue spotty teapot and who may want it](docs/screenshots/new-product.jpg)

**Lab.** Walk through the neighbour index one step at a time, compare three ways to try new things, and take one score apart.

![The layers of the HNSW index](docs/screenshots/neighbours.jpg)

![Three ways to choose what to show](docs/screenshots/try-or-trust.jpg)

**Results.** Pasand against simple methods, on a month it had never seen.

![Results](docs/screenshots/results.jpg)

## Algorithms

| Problem | Method | File |
|---|---|---|
| Keep the best k of many | A heap of size k | `backend/pasand/topk.py` |
| Orders as a table that is almost empty | Compressed sparse rows, both directions | `backend/pasand/sparse.py` |
| Bought together | Co-occurrence counts, cosine, shrinkage for rare pairs | `backend/pasand/together.py` |
| Same taste | Matrix factorisation (implicit ALS) solved with Cholesky, instant vectors for new visitors | `backend/pasand/factors.py` |
| A few steps away | Personalised PageRank by local push on the shopper and product graph | `backend/pasand/walk.py` |
| Similar titles | TF-IDF, inverted index, random projection | `backend/pasand/words.py` |
| Search that forgives typing mistakes | Trie with edit distance, swapped letters included | `backend/pasand/words.py` |
| Nearest neighbours in a large shop | HNSW, a layered graph | `backend/pasand/hnsw.py` |
| Put products in order | LambdaMART: gradient boosted trees on histograms, 28 facts per product | `backend/pasand/trees.py` |
| A varied wall | Maximal marginal relevance with a lazy greedy heap | `backend/pasand/arrange.py` |
| Try something new | Thompson sampling, with epsilon-greedy to compare | `backend/pasand/bandit.py` |
| Sets bought together | FP-growth | `backend/pasand/bundles.py` |

Numba compiles these Python loops to machine code, and NumPy holds the arrays. No recommendation, search or machine learning library is used.

## Results

The last 30 days of orders were hidden. Each method then showed 10 products to 1,330 known shoppers, and only products new to the shopper counted. Written by `tools/train.py`.

| Method | Any hit | Found | NDCG |
|---|---:|---:|---:|
| Most popular | 30.0% | 3.5% | 0.055 |
| Trending now | 44.9% | 5.6% | 0.095 |
| Similar titles | 24.3% | 3.7% | 0.049 |
| Matrix factorisation | 39.3% | 5.1% | 0.078 |
| Graph walk | 22.6% | 3.7% | 0.048 |
| Bought together | 35.2% | 4.9% | 0.073 |
| **Pasand** | 56.5% | 10.1% | 0.150 |
| **Pasand with variety** | 56.8% | 10.0% | 0.149 |

*Any hit*: shoppers who bought at least one of the 10. *Found*: the share of their new purchases that was among the 10. *NDCG*: right products, with more credit near the top.

- Pasand's NDCG is 59% higher than that of Trending now, the best simple method. The lead is 0.056, with a 95% interval of 0.046 to 0.067.

It also had to guess in two harder places:

| Task | Cases | Pasand, any hit | Best simple method | NDCG |
|---|---:|---:|---:|---:|
| The rest of an order, from its first part | 2,019 | 65.6% | 58.7% (Bought together) | 0.225 against 0.194 |
| A stranger who has picked one product | 2,058 | 47.3% | 39.7% (Bought together) | 0.125 against 0.107 |

- **Speed.** Half of the walls take under 5.0 ms to choose, and 95 of 100 under 5.6 ms.
- **Index.** HNSW finds 97% of the true neighbours by comparing 303 of 4,191 products.

## Tests

```bash
pip install -r requirements-dev.txt
python -m pytest -n auto
```

333 tests. The fast versions are compared with the plain formulas: the graph walk with exact PageRank, bundles with every possible set, the index with a full search, edit distance with the full table. scikit-learn is a referee for some of them, in the tests only. One test changes later orders and checks that nothing learned earlier moves.

## Run it

With Docker:

```bash
docker build -t pasand . && docker run -p 8000:8000 pasand
```

Or with Python 3.13 and Node 22:

```bash
pip install -r requirements.txt
cd frontend && npm ci && npm run build && cd ..
uvicorn pasand.api:app --app-dir backend --port 8000
```

Then open http://localhost:8000. The first start compiles the algorithms, which can take a minute. Later starts take seconds.

The trained model is in `data/`. To train and measure it again:

```bash
python tools/train.py
```

The API is described in [docs/API.md](docs/API.md), and at http://localhost:8000/docs while the app runs.

## How it fits together

```
past orders + this visit -> profile
  -> find:    six sources, up to 80 products each
  -> rank:    28 facts per product, LambdaMART
  -> arrange: variety, limits per kind, a few experiments
  -> 12 products, each with its reason
```

The visit stays in the browser and is sent with each request, so the server keeps no state about visitors.

## Limits

- The data has purchases, but no page views. The weights for looking (1), adding (3) and buying (5) are chosen, not learned.
- It is one British shop from 2009 to 2011, and many of its shoppers are small resellers.
- The test uses past orders. Only a live shop could show that people buy more.
- At 4,191 products, comparing with everything is quicker than the HNSW index. The index pays off in a larger shop.
- Three small steps know a little about the future: removing returned lines, the usual price, and the rule of at least 5 shoppers per product. They are the same for every method in the table. See [data/README.md](data/README.md).
- The product drawings are guesses from the title, and some are wrong.
- What visitors do in the app does not retrain the model.

Data: "Online Retail II" by Daqing Chen, UCI Machine Learning Repository, CC BY 4.0. See [data/README.md](data/README.md).

Tech: Python, Numba, NumPy, FastAPI, React, TypeScript, Docker, GitHub Actions.
