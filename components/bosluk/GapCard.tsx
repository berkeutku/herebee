import Link from "next/link";
import { ChevronRight, Hourglass } from "lucide-react";
import type { loadGapCard } from "@/lib/bosluk";
import { activityLabel, clock } from "@/lib/gaps";
import { ICON } from "@/lib/ui";
import ActivityIcon from "./ActivityIcon";

/** Kaç kişinin boş olduğu. Çok az kişi varken tam sayı söylenmez: kim olduğu tahmin edilmesin. */
export const freeText = (n: number) =>
  n === 0 ? "Şimdilik kovanda tek boş sensin." : n < 3 ? "Birkaç Bee daha boş." : `${n} Bee daha boş.`;

/** Bugün ekranı: sıradaki boşluk ya da oturduğun masa */
export default function GapCard({ data }: { data: NonNullable<Awaited<ReturnType<typeof loadGapCard>>> }) {
  const { mine, gap, count } = data;
  return (
    <Link href="/panel/bosluk" className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-honey-400 text-[#2a1d05]">
        {mine ? <ActivityIcon id={mine.activity} size={21} /> : <Hourglass size={21} {...ICON} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[17px] leading-tight font-bold text-ink">
          {mine
            ? `Masan hazır: ${activityLabel(mine.activity)}, ${mine.place}`
            : `${clock(gap!.from)}-${clock(gap!.to)} ${gap!.now ? "arası boşsun" : "arası boş kalacaksın"}`}
        </span>
        <span className="mt-0.5 block text-sm text-muted">
          {mine ? `${clock(mine.to)} olunca masa kapanır.` : `${freeText(count)} Boşluğun boşa gitmesin.`}
        </span>
      </span>
      <ChevronRight size={18} {...ICON} className="shrink-0 text-muted" />
    </Link>
  );
}
