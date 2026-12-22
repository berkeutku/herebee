"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, ChartColumn, House, User } from "lucide-react";
import { ICON } from "@/lib/ui";
import BeeIcon from "./icons/BeeIcon";

type Item = { href: string; label: string; Icon: typeof House | "bee" };

const items: Item[] = [
  { href: "/panel", label: "Bugün", Icon: House },
  { href: "/panel/program", label: "Program", Icon: CalendarDays },
  // Kampüs: kovanın sesi, arı simgesiyle
  { href: "/panel/kampus", label: "Kampüs", Icon: "bee" },
  { href: "/panel/devamsizlik", label: "Devamsızlık", Icon: ChartColumn },
  { href: "/panel/profil", label: "Profil", Icon: User },
];

function NavIcon({
  Icon,
  size,
  strokeWidth,
  active,
}: {
  Icon: Item["Icon"];
  size: number;
  strokeWidth: number;
  active: boolean;
}) {
  if (Icon === "bee") return <BeeIcon size={size} strokeWidth={strokeWidth} filled={active} />;
  return <Icon size={size} strokeWidth={strokeWidth} />;
}

export default function PanelNav({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  // Dokunulan sekme, sayfa gelmeden hemen seçili görünür (gerçek uygulama hissi).
  // Sayfa değişince (path farklılaşınca) bu geçici seçim kendiliğinden geçersiz olur.
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null);
  const current = tapped && tapped.from === path ? tapped.href : null;
  const isActive = (href: string) =>
    current ? current === href : href === "/panel" ? path === "/panel" : path.startsWith(href);
  const tap = (href: string) => () => {
    if (!isActive(href)) setTapped({ href, from: path });
    if (mobile && "vibrate" in navigator) navigator.vibrate?.(8);
  };

  if (mobile) {
    return (
      <ul className="grid grid-cols-5 gap-0.5">
        {items.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch
                onClick={tap(href)}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-1.5 text-[10.5px] font-semibold transition-[color,transform] duration-150 active:scale-95 ${
                  active ? "text-bee-600 dark:text-bee-700" : "text-subtle"
                }`}
              >
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${active ? "bg-bee-50" : ""}`}
                >
                  <NavIcon Icon={Icon} size={21} strokeWidth={active ? 2.4 : 2} active={active} />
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
            prefetch
            onClick={tap(href)}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-[14px] px-3 text-[15px] font-semibold transition-colors ${
              active ? "bg-bee-50 text-bee-700" : "text-muted hover:bg-tint/[0.05] hover:text-ink"
            }`}
          >
            <NavIcon Icon={Icon} size={18} strokeWidth={ICON.strokeWidth} active={active} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
