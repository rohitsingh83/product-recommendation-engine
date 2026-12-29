export const SOURCES: Record<string, { name: string; about: string }> = {
  together: { name: "Bought together", about: "Often in the same order as something they looked at or bought" },
  similar: { name: "Looks alike", about: "Close in name, colour, pattern and price" },
  taste: { name: "Same taste", about: "Liked by shoppers who buy similar things" },
  walk: { name: "A few steps away", about: "Reached by hopping from order to order" },
  trending: { name: "Selling fast", about: "Sales are rising right now" },
  popular: { name: "Popular", about: "Bought by many shoppers" },
};

export const sourceName = (name: string) => SOURCES[name]?.name ?? name;

export const shopperName = (s: { id: string } | null) => (s ? `Shopper ${s.id}` : "New visitor");
