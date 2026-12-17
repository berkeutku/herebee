import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getUser } from "@/lib/supabase/server";
import { ICON } from "@/lib/ui";
import BeeMascot, { type BeeMood } from "./BeeMascot";
import HexRing from "./HexRing";
import PanelHero from "./PanelHero";

/** Panel sayfalarının ortak başlığı: mor üst alan, başlık ve sayfaya göre konuşan arı. */
export default async function PageHeader({
  title,
  description,
  back,
  actions,
  bee,
  ring,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  /** Arının bu sayfa için söylediği tek cümle */
  bee?: { mood: BeeMood; say: React.ReactNode };
  /** Verilirse arı, katılım oranını gösteren altıgen halkanın içinde durur */
  ring?: { rate: number | null; label: string };
}) {
  const { user } = await getUser();
  const meta = user?.user_metadata ?? {};
  const initial = String(meta.username ?? "B")
    .charAt(0)
    .toLocaleUpperCase("tr-TR");

  return (
    <PanelHero initial={initial}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          {back && (
            <Link
              href={back.href}
              className="mb-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/15 pr-3.5 pl-2.5 text-[13px] font-bold text-white hover:bg-white/25"
            >
              <ArrowLeft size={15} {...ICON} />
              {back.label}
            </Link>
          )}
          <h1 className="h-page">{title}</h1>
          {description && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/75">{description}</p>}
          {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
        </div>
        {bee && ring && (
          <div className="-mb-2 flex shrink-0 flex-col items-center">
            <HexRing rate={ring.rate} mood={bee.mood} size={116} label={ring.label} />
            <p className="mt-1 font-display text-[20px] leading-none font-bold">
              {ring.rate == null ? "–" : `%${ring.rate}`}
            </p>
          </div>
        )}
        {bee && !ring && (
          <BeeMascot
            mood={bee.mood}
            size={92}
            animated={false}
            className="-mb-3 shrink-0 drop-shadow-[0_12px_18px_rgb(20_8_60_/_0.35)] sm:size-[110px]"
          />
        )}
      </div>
      {bee && (
        <p className="mt-4 inline-flex max-w-xl items-start gap-2 rounded-[16px] bg-white/12 px-3.5 py-2.5 text-[14px] leading-snug font-medium text-white ring-1 ring-white/15 backdrop-blur-sm">
          {bee.say}
        </p>
      )}
    </PanelHero>
  );
}
