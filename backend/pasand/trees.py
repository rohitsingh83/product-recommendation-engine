"""LambdaMART: gradient boosted regression trees that learn to order lists (Burges, 2010)."""
import json

import numpy as np
from numba import njit, prange

BINS = 64


def make_cuts(x):
    """At most 63 cut points per feature, at its quantiles."""
    cuts = np.full((x.shape[1], BINS - 1), np.inf, np.float32)
    for f in range(x.shape[1]):
        c = np.unique(np.quantile(x[:, f], np.linspace(0, 1, BINS + 1)[1:-1], method="lower"))
        cuts[f, :len(c)] = c
    return cuts


@njit(cache=True, parallel=True)
def to_bins(x, cuts):
    out = np.empty(x.shape, np.uint8)
    for f in prange(x.shape[1]):
        for i in range(x.shape[0]):
            lo, hi = 0, BINS - 1  # binary search: the number of cuts below x
            while lo < hi:
                mid = (lo + hi) // 2
                if cuts[f, mid] < x[i, f]:
                    lo = mid + 1
                else:
                    hi = mid
            out[i, f] = lo
    return out


@njit(cache=True, parallel=True)
def lambdas(score, label, start, depth):
    """For each pair in the wrong or a shaky order, push the better one up and the other down,
    as hard as swapping them would change NDCG."""
    n = len(score)
    g, h = np.zeros(n), np.zeros(n)
    for q in prange(len(start) - 1):
        s, e = start[q], start[q + 1]
        order = np.argsort(-score[s:e])
        place = np.empty(e - s, np.int64)
        for r in range(e - s):
            place[order[r]] = r
        ideal = 0.0
        ranked = np.sort(label[s:e])[::-1]
        for r in range(min(depth, e - s)):
            ideal += (2.0 ** ranked[r] - 1) / np.log2(r + 2)
        if ideal == 0:
            continue
        for a in range(e - s):
            if label[s + a] == 0:
                continue
            da = 1 / np.log2(place[a] + 2) if place[a] < depth else 0.0
            for b in range(e - s):
                if label[s + b] >= label[s + a] or (place[a] >= depth and place[b] >= depth):
                    continue
                db = 1 / np.log2(place[b] + 2) if place[b] < depth else 0.0
                gain = abs((2.0 ** label[s + a] - 2.0 ** label[s + b]) * (da - db)) / ideal
                p = 1 / (1 + np.exp(score[s + a] - score[s + b]))
                g[s + a] += gain * p
                g[s + b] -= gain * p
                h[s + a] += gain * p * (1 - p)
                h[s + b] += gain * p * (1 - p)
    return g, h


@njit(cache=True, parallel=True)
def _histogram(bins, rows, g, h):
    f = bins.shape[1]
    out = np.zeros((f, BINS, 3))
    for j in prange(f):
        for r in rows:
            b = bins[r, j]
            out[j, b, 0] += g[r]
            out[j, b, 1] += h[r]
            out[j, b, 2] += 1
    return out


@njit(cache=True)
def _best_split(hist, use, least, reg):
    g, h, n = hist[0, :, 0].sum(), hist[0, :, 1].sum(), hist[0, :, 2].sum()
    whole = g * g / (h + reg)
    best, feat, cut = 1e-9, -1, 0
    for f in range(hist.shape[0]):
        if not use[f]:
            continue
        gl = hl = nl = 0.0
        for b in range(BINS - 1):
            gl += hist[f, b, 0]
            hl += hist[f, b, 1]
            nl += hist[f, b, 2]
            if nl < least or n - nl < least:
                continue
            gain = gl * gl / (hl + reg) + (g - gl) ** 2 / (h - hl + reg) - whole
            if gain > best:
                best, feat, cut = gain, f, b
    return best, feat, cut


@njit(cache=True)
def _run(x, feat, cut, left, right, value, roots):
    out = np.zeros(len(x))
    for i in range(len(x)):
        for t in roots:
            while feat[t] >= 0:
                t = left[t] if x[i, feat[t]] <= cut[t] else right[t]
            out[i] += value[t]
    return out


class Ranker:
    """Nodes of all trees sit in flat arrays. A leaf has feature -1. `value` of an inner node is the
    average of the rows that passed it, which lets us explain a score step by step."""

    def __init__(self, nodes=None, roots=None):
        self.nodes, self.roots = nodes, roots

    def predict(self, x):
        n = self.nodes
        return _run(np.asarray(x, np.float32), n["feat"], n["cut"], n["left"], n["right"], n["value"], self.roots)

    def explain(self, row):
        """Follow one row down every tree and credit each change of value to the feature asked."""
        n, effect = self.nodes, {}
        base = float(n["value"][self.roots].sum())
        for t in self.roots:
            while n["feat"][t] >= 0:
                f = int(n["feat"][t])
                down = n["left"][t] if row[f] <= n["cut"][t] else n["right"][t]
                effect[f] = effect.get(f, 0.0) + float(n["value"][down] - n["value"][t])
                t = down
        return base, effect

    def fit(self, x, label, start, valid=None, trees=300, leaves=31, rate=0.05, least=50, reg=1.0,
            depth=20, share=0.7, patience=40, seed=7, log=None):
        x, label, start = np.asarray(x, np.float32), np.asarray(label, np.float64), np.asarray(start, np.int64)
        rng = np.random.default_rng(seed)
        cuts = make_cuts(x)
        bins = to_bins(x, cuts)
        score = np.zeros(len(x))
        if valid:
            valid_score, best, best_at = np.zeros(len(valid[0])), -1.0, 0
        nodes = {k: [] for k in ("feat", "cut", "left", "right", "value")}
        roots = []

        def add(value):
            for k, v in zip(nodes, (-1, 0.0, 0, 0, value)):
                nodes[k].append(v)
            return len(nodes["feat"]) - 1

        for round_ in range(trees):
            g, h = lambdas(score, label, start, depth)
            use = rng.random(x.shape[1]) < share
            use[rng.integers(x.shape[1])] = True
            rows = np.arange(len(x))
            hist = _histogram(bins, rows, g, h)

            def leaf(hist):
                return float(rate * hist[0, :, 0].sum() / (hist[0, :, 1].sum() + reg))

            root = add(leaf(hist))
            roots.append(root)
            open_ = [(root, rows, hist, _best_split(hist, use, least, reg))]
            done = []
            while len(open_) + len(done) < leaves and open_:  # split the most promising leaf first
                at = max(range(len(open_)), key=lambda i: open_[i][3][0])
                node, rows, hist, (gain, f, b) = open_.pop(at)
                if f < 0:
                    done.append((node, rows))
                    continue
                goes_left = bins[rows, f] <= b
                parts = [rows[goes_left], rows[~goes_left]]
                # Build the smaller histogram. The other one is the parent minus it.
                small = int(len(parts[1]) < len(parts[0]))
                hs = _histogram(bins, parts[small], g, h)
                hists = [hs, hist - hs] if small == 0 else [hist - hs, hs]
                nodes["feat"][node], nodes["cut"][node] = f, float(cuts[f, b])
                for side, r, hi in zip(("left", "right"), parts, hists):
                    child = nodes[side][node] = add(leaf(hi))
                    open_.append((child, r, hi, _best_split(hi, use, least, reg)))
            for node, rows, *_ in open_ + done:
                score[rows] += nodes["value"][node]
            if valid:
                self._freeze(nodes, roots[-1:])
                valid_score += self.predict(valid[0])
                now = ndcg(valid_score, valid[1], valid[2], 10)
                if now > best:
                    best, best_at = now, len(roots)
                if log and round_ % 20 == 0:
                    log(f"tree {round_ + 1}: ndcg@10 {now:.4f}")
                if len(roots) - best_at >= patience:
                    break
        self._freeze(nodes, roots[:best_at] if valid else roots)
        return self

    def _freeze(self, nodes, roots):
        kinds = dict(feat=np.int32, cut=np.float32, left=np.int32, right=np.int32, value=np.float64)
        self.nodes = {k: np.array(v, kinds[k]) for k, v in nodes.items()}
        self.roots = np.array(roots, np.int64)

    def to_json(self):
        """Trees after the last one in use were tried and dropped. Children always come after their
        parent, and trees come one after another, so the last subtree ends the part we need."""
        end = int(self.roots[-1])
        last = end
        while last <= end:
            if self.nodes["feat"][last] >= 0:
                end = max(end, int(self.nodes["right"][last]), int(self.nodes["left"][last]))
            last += 1
        return json.dumps({"roots": self.roots.tolist(), **{k: v[:end + 1].tolist() for k, v in self.nodes.items()}})

    @classmethod
    def from_json(cls, text):
        d = json.loads(text)
        r = cls()
        r._freeze({k: d[k] for k in ("feat", "cut", "left", "right", "value")}, d["roots"])
        return r


@njit(cache=True)
def ndcg(score, label, start, k):
    """Average over the lists that have something to find."""
    total, n = 0.0, 0
    for q in range(len(start) - 1):
        s, e = start[q], start[q + 1]
        ideal, got = 0.0, 0.0
        ranked = np.sort(label[s:e])[::-1]
        if ranked[0] == 0:
            continue
        order = np.argsort(-score[s:e])
        for r in range(min(k, e - s)):
            ideal += (2.0 ** ranked[r] - 1) / np.log2(r + 2)
            got += (2.0 ** label[s + order[r]] - 1) / np.log2(r + 2)
        total += got / ideal
        n += 1
    return total / max(n, 1)
