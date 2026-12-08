"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/panel", label: "Bugün", icon: "🐝" },
  { href: "/panel/program", label: "Program", icon: "📅" },
  { href: "/panel/devamsizlik", label: "Devamsızlık", icon: "📊" },
  { href: "/panel/profil", label: "Profil", icon: "👤" },
];

export default function PanelNav({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  const isActive = (href: string) =>
    href === "/panel" ? path === "/panel" : path.startsWith(href);

  if (mobile) {
    return (
      <ul className="grid grid-cols-4">
        {items.map((it) => (
          <li key={it.href}>
            <Link
              href={it.href}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${
                isActive(it.href) ? "text-bee-700" : "text-foreground/50"
              }`}
            >
              <span className="text-xl">{it.icon}</span>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className={`rounded-full px-4 py-2 font-bold transition ${
            isActive(it.href) ? "bg-bee-600 text-white" : "text-bee-700 hover:bg-bee-50"
          }`}
        >
          {it.label}
        </Link>
      ))}
    </>
  );
}
