# API

`Item`: `{id: string, title: string, price: number, kind: string, pattern: string, colours: string[], sold: number}`
`title` is tidy sentence case. `price` is in pounds, the usual price. Order totals and `spent` are worked out from it. `kind`, `pattern` and `colours` come from the title and drive the drawing.

- kinds: bag, lunchbag, purse, box, lunchbox, tin, mug, teacup, plate, bowl, jar, bottle, jug, teapot, tray, cutlery, cakestand, cakecases, eggcup, coaster, basket, heart, tlight, candle, lantern, lights, clock, frame, mirror, sign, bunting, garland, card, wrap, napkins, notebook, pencils, stickers, book, tape, magnet, doll, animal, bird, game, cushion, towel, apron, umbrella, hotwater, doormat, knob, hook, drawers, stool, necklace, bracelet, ring, earrings, hairclip, flower, star, tree, bauble, kit, scales, thermometer, incense, soap, parcel (anything else)
- patterns: plain, spots, bigspots, stripes, flowers, hearts, stars, check, flag (Union Jack), leopard, skulls, birds, strawberries, apples, paisley, lace, letters, woodland, circus, dolly, spaceboy, vintage
- colours: red, pink, blue, green, white, ivory, black, silver, gold, yellow, orange, purple, turquoise, brown, grey, clear (0 to 2 of them)

`GET /api/info` -> `{shoppers, items, orders, lines, from, to}`

`GET /api/shoppers?q=` -> `Shopper[]`, at most 12. Without `q`, a hand-picked varied set.
`Shopper`: `{id: string, country: string, orders: number, spent: number, first: "YYYY-MM-DD", last: "YYYY-MM-DD", likes: string[] /* kinds */, favourites: Item[] /* up to 4 */}`

`GET /api/shoppers/{id}` -> `Shopper & {history: {date: string, total: number, items: Item[], more: number}[]}`, newest first, 8 orders at most

`GET /api/shoppers/{id}/letter` -> `{subject: string, seed: Item, seed_date: string, items: Pick[]}` a "because you bought" email

`GET /api/search?q=&limit=24` -> `Item[]` (typo tolerant)

`POST /api/recommend`
```
{ shopper?: string,                         // absent = a new visitor
  events: {item: string, event: "view"|"cart"|"purchase"}[],   // this visit, oldest first
  shown: string[],                          // items already shown in this visit, repeats allowed
  basket: string[],                         // non-empty with place "basket"
  place: "home"|"basket",
  k: number, explore: 0..1, variety: 0..1 }
-> { items: Pick[],
     trace: { sources: {name: string, found: number, kept: number}[],  // kept = made the final list
              merged: number, ranked: number, set_aside: number,        // set_aside = by the variety rules
              ms: {find: number, rank: number, arrange: number} } }
```
`Pick`: `Item & {score: number, reason: Reason, sources: string[], explored: boolean, rank_before: number}`
`rank_before` is the place by score alone, before variety and exploration (0-based).
`Reason`: `{type: "together"|"similar"|"taste"|"trending"|"explore"|"popular", seed?: Item, text: string}`; `text` is a full short sentence, e.g. "Often bought with Red spotty mug".
Source names: together, similar, taste, walk, trending, popular.

`GET /api/items/{id}` -> `{item, buyers: number, months: {month: "2010-01", sold: number}[], similar: Pick[] /* up to 8 */, together: {item: Item, orders: number, share: number, lift: number}[] /* up to 8; share = of orders with this item, those that also had the other */, bundle: {items: Item[], orders: number, lift: number} | null}`

`POST /api/new-item` `{title, price}` -> `{item: Item, similar: Item[] /* 6 */, shoppers: {shopper: Shopper, score: number, because: Item}[] /* 5 */}` a product nobody has bought yet

`GET /api/lab/hnsw?item=` -> `{layers: {level: number, nodes: {id: string, title: string, x: number, y: number}[], edges: [number, number][]}[] /* top first, a small index of about 300 items, x and y in 0..1 */, steps: {level: number, at: string, looked_at: string[], best: string}[], found: Item[], target: Item, compared: number, total: number}`

`POST /api/lab/bandit` `{rates: number[], rounds: number, seed: number}` -> averages over `runs` simulated runs: `{checkpoints: number[], runs: number, policies: {name: "greedy"|"epsilon"|"thompson", clicks: number[] /* at checkpoints */, shown: number[][] /* per checkpoint, times each arm was shown */}[], best: number[] /* clicks of a perfect policy at checkpoints */}`

`GET /api/lab/tree?item=&shopper=` -> `{features: {name: string, label: string, value: number, effect: number}[], base: number, score: number}` why the ranker gave this score

`GET /api/results` -> evaluation numbers
```
{ window: {from, to}, shoppers: number, k: 10, items: number,
  methods: {name: string, label: string, ours: boolean, recall: number, ndcg: number, map: number, precision: number, hit: number, coverage: number, variety: number}[],
  lead: {over: string, ndcg: number, low: number, high: number},   // Pasand minus the best simple method, 95% interval
  candidate_recall: number,                                         // share of the answers that step one finds at all
  basket: {shoppers /* orders, in fact */, methods, lead, candidate_recall},              // guess the rest of an order from part of it
  ann: {ef: number, recall: number, us: number, compared: number}[], exact_us: number,
  cold: {shoppers, methods, lead, candidate_recall},                // a stranger with one product in the basket
  latency: {p50: number, p95: number} }
```
