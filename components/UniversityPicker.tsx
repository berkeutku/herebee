"use client";

import { useId, useMemo, useRef, useState } from "react";
import { searchKey, UNIVERSITIES } from "@/lib/universities";

const INDEXED = UNIVERSITIES.map((name) => ({ name, key: searchKey(name) }));

/** Yazdıkça filtrelenen üniversite seçici. Seçilen değer "university" adıyla forma gider. */
export default function UniversityPicker({
  defaultValue = "",
  inputClassName,
}: {
  defaultValue?: string;
  inputClassName: string;
}) {
  const [selected, setSelected] = useState(defaultValue);
  const [query, setQuery] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listId = useId();

  const results = useMemo(() => {
    const words = searchKey(query).split(" ").filter(Boolean);
    if (words.length === 0) return INDEXED.slice(0, 60);
    return INDEXED.filter((u) => words.every((w) => u.key.includes(w))).slice(0, 60);
  }, [query]);

  function choose(name: string) {
    setSelected(name);
    setQuery(name);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) choose(results[active].name);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <input type="hidden" name="university" value={selected} />
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Üniversiteni ara, örn. Tarsus"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setSelected("");
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => {
          if (closeTimer.current) clearTimeout(closeTimer.current);
          setOpen(true);
        }}
        onBlur={() => {
          closeTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={onKeyDown}
        className={`${inputClassName} ${selected ? "border-ok/60" : ""}`}
      />
      {selected && (
        <span className="pointer-events-none absolute right-4 top-3 font-bold text-ok">✓</span>
      )}
      {open && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-2xl border-2 border-bee-100 bg-white py-1 shadow-xl"
        >
          {results.length === 0 ? (
            <li className="px-4 py-3 text-sm text-foreground/60">Eşleşen üniversite bulunamadı.</li>
          ) : (
            results.map((u, i) => (
              <li
                key={u.name}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(u.name);
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-4 py-2 text-sm ${
                  i === active ? "bg-bee-50 font-semibold text-bee-800" : ""
                }`}
              >
                {u.name}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
