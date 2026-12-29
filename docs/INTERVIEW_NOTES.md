# Interview notes

Read this with the app open. Each answer names the file to look at.

## The project in 30 seconds

"Pasand is a recommendation engine for an online gift shop, built on 36,303 real orders. Six methods suggest products, a ranking model puts them in order, and a last step keeps the list varied and tries new things. I wrote the algorithms from scratch: matrix factorisation, a graph walk, an HNSW index, LambdaMART and more. On 30 days it had never seen, 56 of 100 known shoppers bought at least one of its 10 picks. The best simple method reached 45."

## A two-minute demo

1. **Shop:** open a product, then watch the wall change. Hover over a niche to see which product caused it.
2. **Change shopper:** pick 17018, who buys doormats. Scroll down to the past orders and to "How this wall was chosen".
3. **Sliders:** move Variety to the right, then Try something new.
4. **New product:** type "Blue spotty teapot". It is drawn from its title, and the shop already knows who may want it.
5. **Lab:** step through Find neighbours. Then show Results.

## How one wall is made

1. **Profile.** Past orders fade with time (half after 120 days). A look counts 1, a basket 3, a purchase 5. (`profile.py`)
2. **Find.** Six sources suggest up to 80 products each. (`find.py`)
3. **Rank.** 28 facts per product go into the ranking model. (`features.py`, `trees.py`)
4. **Arrange.** Variety, a limit per kind of product, and a few experiments. (`arrange.py`, `engine.py`)

## Questions you should expect

**Why two stages, find and then rank?**
The ranking model is careful but slow per product. The sources are rough but quick. They cut 4,191 products to about 300. This is how large shops do it too.

**What is collaborative filtering, and what is content-based?**
Collaborative filtering uses who bought what. Content-based uses what the product is, here its title. The first is stronger, the second works for products without sales. Pasand uses both.

**How does "bought together" work?**
For product A, go to its orders, and from each order to the other products, and count. Only pairs that really met are touched. Then divide by the size of both products (cosine), or bestsellers would go with everything. Pairs that met only a few times are pulled towards zero. (`together.py`)

**What is matrix factorisation?**
Give each shopper and product a vector of 48 numbers so that the dot product is high where a purchase happened. If the products are fixed, the best shopper vector is a small linear system, and the other way round. So I alternate (ALS), and solve each system with Cholesky. A new visitor gets a vector the same way from what they clicked. No retraining. (`factors.py`)

**Why not just treat "not bought" as "disliked"?**
Because mostly they never saw it. Every empty cell counts as a weak 0, and each purchase as a 1 with higher confidence. That is the method of Hu, Koren and Volinsky.

**What does the graph walk add?**
Shoppers and products form a bipartite graph. A random walk with restarts reaches products two or more steps away that never shared an order with yours. That is personalised PageRank. I use local push: a queue holds the nodes that still have probability to pass on, so most of the graph is not touched. (`walk.py`)

**What is HNSW?**
A graph in layers, like a skip list for space. The top layers have few products and long links. The search moves to the closest neighbour, drops down a layer, and on the bottom keeps the best `ef` candidates in heaps. (`hnsw.py`)

**Is it faster than comparing with everything?**
Not at 4,191 products. A plain loop is quicker here because reading memory in order is cheap. The index finds 97% of the true neighbours by comparing about 300 products instead of 4,191, so it wins as the shop grows. Say this openly. It shows that you measured.

**What is TF-IDF, and what is the inverted index for?**
Rare words say more than common ones. The index stores, for each word, the products that have it, so a search reads only the lists of its own words. (`words.py`)

**How does search forgive typing mistakes?**
All words sit in a trie. Words with the same beginning share the rows of the edit distance table, and a branch stops when the whole row is over the limit.

**What is LambdaMART?**
Many small trees, each fixing the errors of those before it (gradient boosting). It trains on pairs: for each bought and not bought product in the wrong order, push one up and one down, as hard as the swap would change NDCG. (`trees.py`)

**How are the trees built quickly?**
Values go into 64 bins, so a split needs only a histogram. The histogram of one child is the parent minus the other child, which saves half the work.

**What is NDCG?**
It rewards right products, more so near the top: a hit at place r counts 1 / log2(r + 1). Then divide by the best possible total. 1 is perfect.

**How do you keep the list varied?**
Maximal marginal relevance: each pick is score minus likeness to what is already on the wall. The value of a product can only fall as the wall fills. So a heap of old values is enough, and I only update the top one (lazy greedy). (`arrange.py`)

**Why Thompson sampling and not epsilon-greedy?**
Epsilon-greedy tries things blindly for ever. Thompson sampling draws a believable click rate for each option and shows the highest. Unsure options get chances, bad ones fade out. See Lab, Try or trust. (`bandit.py`)

**How are bundles found?**
FP-growth puts orders into a tree where common beginnings are shared, then grows sets from it without making candidate lists as Apriori does. (`bundles.py`)

**What about cold start?**
A new visitor sees what sells well now, and after one click everything works. A new product is matched by its title.

**How did you avoid cheating in the test?**
Time order. The ranker learned from four months, stopped by a fifth, and was measured on the last 30 days. For each month, all counts and vectors use only earlier orders. A test changes later orders and checks that nothing moves.

**Why are the scores not higher?**
People choose from 4,191 products, and I only count products that are new to them. Buying the same thing again would be easier to guess and less useful.

**What did you change from the sample code in the brief?**
- Its first "popular" source sorts by price, not by sales.
- It counts pairs over a shopper's whole history, so bestsellers win. I count per order and use a cosine.
- It picks negatives at random, which is too easy. Mine are the other candidates.
- Its rank features leave out the candidate scores, so the ranker cannot use them.

**Which libraries did you use?**
NumPy for arrays, Numba to compile the Python loops, FastAPI for the web server. No recommendation, search or machine learning library. scikit-learn appears only in the tests, as a referee.

**What was the hardest bug?**
The likeness of two products went above 1, which a cosine never can. I had put the fading of old orders on one side of the formula only, so old pairs were boosted. A test that compares with the plain formula caught it. The method became better once it was fixed.

**What are the limits?**
The data has purchases but no views, so the weights for looking and adding are the brief's and not learned. It is one shop from 2009 to 2011, with many resellers. The test is on past orders, not on live shoppers. Visits live in the browser and do not retrain the model.

**How would you scale it?**
Learn the vectors and neighbours every night, keep them in memory on several servers, use the index for taste vectors too, and stream clicks into the profile.

## Try these before the interview

- In `arrange.py`, call `mix` with variety 1 and then 0 for the same list. Explain the change.
- In `together.py`, set `shrink` to 0, run `python tools/train.py measure`, and see which pairs win.
- In Lab, set all click rates equal. Why do the three lines meet?
- Follow one product by hand: pick it under "Why this score" and say which fact pushed it most, and why.
