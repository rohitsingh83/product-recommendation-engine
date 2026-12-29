"""Sets of products that are bought together: FP-growth (Han, Pei and Yin, 2000)."""
from collections import defaultdict


class Node:
    __slots__ = ("item", "count", "up", "down", "twin")

    def __init__(self, item, up):
        self.item, self.up, self.count, self.down, self.twin = item, up, 0, {}, None


def _tree(orders, least):
    """Orders share a path as long as they share their most common items, so the tree stays small."""
    seen = defaultdict(int)
    for items, n in orders:
        for i in items:
            seen[i] += n
    rank = {i: r for r, i in enumerate(sorted((i for i, n in seen.items() if n >= least), key=lambda i: (-seen[i], i)))}
    root, first = Node(None, None), {}
    for items, n in orders:
        node = root
        for i in sorted((i for i in items if i in rank), key=rank.get):
            child = node.down.get(i)
            if child is None:
                child = node.down[i] = Node(i, node)
                child.twin, first[i] = first.get(i), child  # link nodes of the same item
            child.count += n
            node = child
    return rank, seen, first


def frequent(orders, least, longest=4):
    """{frozenset of items: number of orders that hold them all}, for sets of 1 to `longest`."""
    found = {}

    def grow(orders, suffix):
        rank, seen, first = _tree(orders, least)
        for item in sorted(rank, key=rank.get, reverse=True):
            here = suffix | {item}
            found[here] = seen[item]
            if len(here) == longest:
                continue
            paths, node = [], first[item]
            while node:
                path, up = [], node.up
                while up.item is not None:
                    path.append(up.item)
                    up = up.up
                if path:
                    paths.append((path, node.count))
                node = node.twin
            if paths:
                grow(paths, here)

    grow([(o, 1) for o in orders], frozenset())
    return found


def best(orders, least, longest=4):
    """For each item, the best set of 3 or more: often bought along with it, and larger if possible."""
    orders = [list(o) for o in orders]
    found, n = frequent(orders, least, longest), len(orders)
    out = {}
    for items, count in found.items():
        if len(items) < 3:
            continue
        lift = count / n
        for i in items:
            lift /= found[frozenset([i])] / n
        for i in items:
            share = count / found[frozenset([i])]
            entry = (share * len(items) ** 0.5, count, lift, tuple(sorted(items)))
            if i not in out or entry > out[i]:
                out[i] = entry
    return {i: {"items": list(e[3]), "orders": e[1], "lift": e[2]} for i, e in out.items()}
