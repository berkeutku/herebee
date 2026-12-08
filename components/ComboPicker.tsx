"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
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
        className={`${inputClassName} pr-10`}
      />
      {selected && (
        <Check size={16} strokeWidth={2.5} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ok" />
      )}
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="animate-rise absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-lift"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted">{emptyText}</li>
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
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                  i === active ? "bg-bee-50 text-bee-800" : "text-ink"
                }`}
              >
                <span>{o.label}</span>
                {o.hint && (
                  <span className="badge badge-neutral shrink-0">{o.hint}</span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
