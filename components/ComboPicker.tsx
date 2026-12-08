"use client";

import { useId, useMemo, useRef, useState } from "react";
import { searchKey } from "@/lib/universities";

export type ComboOption = { value: string; label: string; hint?: string };

/**
 * Yazdıkça filtrelenen seçim kutusu. Seçilen değer `name` adıyla forma gider.
 * allowCustom açıksa listede olmayan bir değer de yazılıp seçilebilir.
 */
export default function ComboPicker({
  name,
  options,
  defaultValue = "",
  placeholder,
  inputClassName,
  allowCustom = false,
  emptyText = "Eşleşen sonuç bulunamadı.",
}: {
  name: string;
  options: ComboOption[];
  defaultValue?: string;
  placeholder?: string;
  inputClassName: string;
  allowCustom?: boolean;
  emptyText?: string;
}) {
  const indexed = useMemo(
    () => options.map((o) => ({ ...o, key: searchKey(`${o.label} ${o.hint ?? ""}`) })),
    [options],
  );
  const initial = options.find((o) => o.value === defaultValue);
  const [selected, setSelected] = useState(defaultValue);
  const [query, setQuery] = useState(initial?.label ?? defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listId = useId();

  const results = useMemo(() => {
    const words = searchKey(query).split(" ").filter(Boolean);
    const list: ComboOption[] =
      words.length === 0
        ? indexed.slice(0, 80)
        : indexed.filter((o) => words.every((w) => o.key.includes(w))).slice(0, 80);
    const typed = query.trim();
    const exact = list.some((o) => searchKey(o.label) === searchKey(typed));
    if (allowCustom && typed.length >= 2 && !exact) {
      return [...list, { value: typed, label: `“${typed}”`, hint: "Listede yok, bunu kullan" }];
    }
    return list;
  }, [query, indexed, allowCustom]);

  function choose(o: ComboOption) {
    setSelected(o.value);
    setQuery(o.hint === "Listede yok, bunu kullan" ? o.value : o.label);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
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
      if (results[active]) choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected} />
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={placeholder}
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
        className={`${inputClassName} pr-10 ${selected ? "border-ok/60" : ""}`}
      />
      {selected && (
        <span className="pointer-events-none absolute right-4 top-3 font-bold text-ok">✓</span>
      )}
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-2xl border-2 border-bee-100 bg-white py-1 shadow-xl"
        >
          {results.length === 0 ? (
            <li className="px-4 py-3 text-sm text-foreground/60">{emptyText}</li>
          ) : (
            results.map((o, i) => (
              <li
                key={`${o.value}|${o.hint ?? ""}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(o);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-2 px-4 py-2 text-sm ${
                  i === active ? "bg-bee-50 font-semibold text-bee-800" : ""
                }`}
              >
                <span>{o.label}</span>
                {o.hint && (
                  <span className="shrink-0 rounded-full bg-honey-100 px-2 py-0.5 text-xs font-bold text-honey-600">
                    {o.hint}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
