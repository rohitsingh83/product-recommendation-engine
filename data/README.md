# Data

**Source.** "Online Retail II" by Daqing Chen, from the UCI Machine Learning Repository: <https://archive.ics.uci.edu/dataset/502/online+retail+ii>. Licence: CC BY 4.0. It holds the orders of a real British online gift shop from December 2009 to December 2011. Shoppers are numbers, and many of them are small resellers.

`tools/prepare.py` made these changes:

- kept only lines with a known shopper and a real product code (820,626 of 1,067,371)
- removed lines that were later returned in full (6,270). Some came back after a cut day of the test, so this step knows a little about the future
- removed repeated lines, since the two sheets overlap by nine days
- kept products with at least 5 different shoppers over the two years
- tidied the capital letters of the titles. Spelling mistakes in the source are still there.

| File | What it holds |
|---|---|
| `shop.json` | 4,191 products (code, title, usual price) and 5,838 shoppers (number, country) |
| `orders.npz` | 36,303 orders with 758,900 lines |
| `model.npz` | What was learned from all orders: product neighbours and taste vectors |
| `ranker.json` | The trees of the ranking model |
| `evaluation.json` | The numbers on the Results page |

**What the data does not have.** There are purchases, but no page views and no baskets that were left behind. The weights for looking (1), adding (3) and buying (5) come from the project brief and only act inside a visit. Products have no photos and no brand.

**A small caution.** The price of a product is its median over both years, and the rule of 5 shoppers also counts later orders. Both are the same for every method that is compared.
