import Link from "next/link";
import { LogoMark } from "./Logo";
import { ThemeButton } from "./ThemeToggle";

/**
 * Panel sayfalarının mor üst alanı. Kenarlara kadar uzanır; telefonda logo, tema ve profil
 * düğmesi bu alanın içinde durur. Altta içerik "sayfası" yuvarlak kenarla başlar.
 */
export default function PanelHero({
  initial,
  children,
  className = "",
}: {
  /** Telefondaki profil düğmesinin harfi; verilmezse sağ üst boş kalır (yükleme iskeleti) */
  initial?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`hero relative -mx-4 mb-2 overflow-hidden px-5 pt-[max(10px,env(safe-area-inset-top))] pb-12 sm:-mx-6 sm:px-7 lg:-mx-10 lg:-mt-10 lg:px-10 lg:pt-10 lg:pb-14 ${className}`}
    >
      <div className="mb-4 flex h-12 items-center justify-between lg:hidden">
        <Link href="/panel" className="flex items-center gap-2" aria-label="HEREBEE">
          <LogoMark size={30} className="rounded-[9px] ring-2 ring-white/25" />
          <span className="font-display text-[18px] font-bold tracking-[-0.01em]">HEREBEE</span>
        </Link>
        <div className="flex items-center gap-1.5">
          <ThemeButton className="text-white/85! hover:bg-white/15! hover:text-white!" />
          {initial && (
            <Link
              href="/panel/profil"
              aria-label="Profil"
              className="grid size-9 place-items-center rounded-full bg-white/18 font-display text-[15px] font-bold ring-1 ring-white/25"
            >
              {initial}
            </Link>
          )}
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-6xl">{children}</div>
      <div className="hero-sheet" aria-hidden="true" />
    </section>
  );
}
