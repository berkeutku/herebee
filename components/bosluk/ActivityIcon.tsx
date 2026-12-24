import { BookOpen, Coffee, Gamepad2, Utensils } from "lucide-react";
import { ICON } from "@/lib/ui";

const ICONS = { kahve: Coffee, ders: BookOpen, yemek: Utensils, oyun: Gamepad2 } as const;

export default function ActivityIcon({ id, size = 20 }: { id: string; size?: number }) {
  const Icon = ICONS[id as keyof typeof ICONS] ?? Coffee;
  return <Icon size={size} {...ICON} />;
}
