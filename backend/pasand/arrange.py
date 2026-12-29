"""The last step: from the best single products to the best shelf."""
import heapq


def mix(ids, scores, alike, k, variety, group_of=None, most=None):
    """Maximal marginal relevance (Carbonell and Goldstein, 1998): each pick balances its own score
    against its likeness to what is already on the shelf.

    A product's value can only fall as the shelf fills up. So a heap of old values is enough: take
    the top, bring it up to date, and if it still beats the next one, it is the best (lazy greedy).
    `most` limits how many products of one group may appear. Returns positions, and how many were
    skipped by that limit.
    """
    if not ids:
        return [], 0
    top, low = max(scores), min(scores)
    scale = (top - low) or 1.0
    near = [0.0] * len(ids)  # likeness to the closest product on the shelf
    checked = [0] * len(ids)  # how many shelf products `near` takes into account
    heap = [(-(1 - variety) * (s - low) / scale, i) for i, s in enumerate(scores)]
    heapq.heapify(heap)
    shelf, count, skipped = [], {}, 0
    while heap and len(shelf) < k:
        _, i = heapq.heappop(heap)
        if most and count.get(group_of[i], 0) >= most:
            skipped += 1
            continue
        for j in shelf[checked[i]:]:
            near[i] = max(near[i], alike(i, j))
        checked[i] = len(shelf)
        value = -((1 - variety) * (scores[i] - low) / scale - variety * near[i])
        if heap and (value, i) > heap[0]:
            heapq.heappush(heap, (value, i))
            continue
        shelf.append(i)
        if most:
            count[group_of[i]] = count.get(group_of[i], 0) + 1
    return shelf, skipped
