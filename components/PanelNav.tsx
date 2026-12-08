"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartColumn, House, User } from "lucide-react";
import { ICON } from "@/lib/ui";

const items = [
  { href: "/panel", label: "Bugün", Icon: House },
  { href: "/panel/program", label: "Program", Icon: CalendarDays },
  { href: "/panel/devamsizlik", label: "Devamsızlık", Icon: ChartColumn },
  { href: "/panel/profil", label: "Profil", Icon: User },
];

export default function PanelNav({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/panel" ? path === "/panel" : path.startsWith(href));

  if (mobile) {
    return (
      <ul className="grid grid-cols-4">
        {items.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-semibold transition-colors ${
                  active ? "text-bee-700" : "text-subtle"
                }`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${active ? "bg-bee-50" : ""}`}>
                  <Icon size={20} {...ICON} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <nav className="flex flex-col gap-0.5">
      {items.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold transition-colors ${
              active ? "bg-bee-50 text-bee-700" : "text-muted hover:bg-black/[0.04] hover:text-ink"
            }`}
          >
            <Icon size={18} {...ICON} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
