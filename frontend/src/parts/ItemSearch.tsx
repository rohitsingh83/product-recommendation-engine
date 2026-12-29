import { useId, useState, type KeyboardEvent } from "react";
import { Drawing } from "../drawing/Drawing";
import { useApi, useDebounced } from "../lib/api";
import { money } from "../lib/format";
import type { Item } from "../lib/types";

/** A search box with a list of products to pick from. */
export function ItemSearch({ label, placeholder, onPick }: { label: string; placeholder?: string; onPick: (item: Item) => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const query = useDebounced(text.trim(), 200);
  const { data, error, loading } = useApi<Item[]>(query ? `search?q=${encodeURIComponent(query)}&limit=8` : null, undefined, { keep: true });
  const items = query ? (data ?? []) : [];
  const showing = open && text.trim() !== "";

  const pick = (item: Item) => {
    onPick(item);
    setText("");
    setOpen(false);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (!showing || !items.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setAt((n) => (n + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      pick(items[Math.min(at, items.length - 1)]);
    }
  };

  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type="search" role="combobox" autoComplete="off" placeholder={placeholder} value={text}
        aria-expanded={showing} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={showing && items.length ? `${id}-${Math.min(at, items.length - 1)}` : undefined}
        onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0); }}
        onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
      />
      {showing && (
        <div className="search-list">
          <ul id={`${id}-list`} role="listbox" aria-label="Products found">
            {items.map((item, i) => (
              <li
                key={item.id} id={`${id}-${i}`} role="option" aria-selected={i === at}
                onPointerDown={(e) => e.preventDefault()} onClick={() => pick(item)} onPointerMove={() => setAt(i)}
              >
                <Drawing item={item} decorative />
                <span>{item.title}</span>
                <span className="note">{money(item.price)}</span>
              </li>
            ))}
          </ul>
          {!items.length && <p className="note" role="status">{error ?? (loading || query !== text.trim() ? "Searching" : `Nothing found for "${query}". Try a shorter word, like mug or bag.`)}</p>}
        </div>
      )}
    </div>
  );
}
