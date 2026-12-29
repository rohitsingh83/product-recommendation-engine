"""Text: TF-IDF vectors from an inverted index, and search that forgives typing mistakes."""
import heapq
import math
import re
from collections import Counter

import numpy as np

STOP = {"of", "the", "and", "a", "in", "with", "for", "to", "set", "pack", "on", "design", "assorted", "small", "large"}


def _singular(word):
    if re.search(r"(x|ss|ch|sh)es$", word):
        return word[:-2]
    return word[:-1] if len(word) > 3 and word.endswith("s") and not word.endswith("ss") else word


def tokens(title):
    words = [_singular(w) for w in re.findall(r"[a-z]+", title.lower())]
    return [w for w in words if len(w) > 1 and w not in STOP]


def terms(title):
    words = tokens(title)
    return words + [f"{a} {b}" for a, b in zip(words, words[1:])]


class TfIdf:
    def __init__(self, titles, extra=()):
        """`extra` adds more words to each title, such as its kind and pattern."""
        docs = [Counter(terms(t) + list(e)) for t, e in zip(titles, extra or [()] * len(titles))]
        seen = Counter(t for d in docs for t in d)
        self.idf = {t: math.log((1 + len(docs)) / (1 + n)) + 1 for t, n in seen.items()}
        self.postings = {t: [] for t in seen}
        for i, d in enumerate(docs):
            for t, w in self._weigh(d).items():
                self.postings[t].append((i, w))
        self.n = len(docs)

    def _weigh(self, counts):
        w = {t: (1 + math.log(c)) * self.idf[t] for t, c in counts.items() if t in self.idf}
        size = math.sqrt(sum(x * x for x in w.values())) or 1.0
        return {t: x / size for t, x in w.items()}

    def similar(self, title, extra=()):
        """Cosine with every item, reading only the lists of the words that occur."""
        out = np.zeros(self.n)
        for t, w in self._weigh(Counter(terms(title) + list(extra))).items():
            for i, v in self.postings[t]:
                out[i] += w * v
        return out

    def dense(self, size=256, seed=7):
        """Random projection to short vectors that keep the cosines, roughly (Johnson-Lindenstrauss)."""
        rng = np.random.default_rng(seed)
        out = np.zeros((self.n, size))
        for t in sorted(self.postings):
            direction = rng.choice([-1.0, 1.0], size) / math.sqrt(size)
            for i, w in self.postings[t]:
                out[i] += w * direction
        return out


class Trie:
    """Every word of the shop, letter by letter, with the items that use it."""

    def __init__(self, titles):
        self.root = {}
        for i, title in enumerate(titles):
            for word in set(tokens(title)):
                node = self.root
                for ch in word:
                    node = node.setdefault(ch, {})
                node.setdefault("", (word, []))[1].append(i)

    def _below(self, node):
        if "" in node:
            yield node[""]
        for ch, child in node.items():
            if ch:
                yield from self._below(child)

    def starting(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return []
            node = node[ch]
        return list(self._below(node))

    def near(self, word, limit):
        """Words within `limit` edits, where two swapped neighbours are one edit. All words that share a beginning share the rows of the
        edit distance table, and a branch stops once its whole row is over the limit."""
        found = []

        def visit(node, row, last="", before=None):
            if "" in node and row[-1] <= limit:
                found.append((row[-1], *node[""]))
            for ch, child in node.items():
                if not ch:
                    continue
                new = [row[0] + 1]
                for j, letter in enumerate(word, 1):
                    new.append(min(new[j - 1] + 1, row[j] + 1, row[j - 1] + (letter != ch)))
                    if before and j > 1 and letter == last and word[j - 2] == ch:
                        new[j] = min(new[j], before[j - 2] + 1)
                if min(new) <= limit:
                    visit(child, new, ch, row)

        visit(self.root, list(range(len(word) + 1)))
        return found

    def search(self, query, sold, k):
        """Every word must match: whole, by its beginning, or with a typo. Popular items first."""
        total = None
        for word in tokens(query) or re.findall(r"[a-z]+", query.lower()):
            score = {}
            for w, items in self.starting(word):
                for i in items:
                    score[i] = max(score.get(i, 0), 3.0 if w == word else 2.0)
            if not score and len(word) > 3:
                for edits, _, items in self.near(word, 1 if len(word) < 6 else 2):
                    for i in items:
                        score[i] = max(score.get(i, 0), 1.0 / edits)
            total = score if total is None else {i: total[i] + s for i, s in score.items() if i in total}
        return heapq.nlargest(k, total or {}, key=lambda i: (total[i], sold[i], -i))
