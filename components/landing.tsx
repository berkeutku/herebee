// Ana sayfadaki ürün görselleri: gerçek arayüz parçalarının örnek verili sürümleri.
import { Check, X } from "lucide-react";
import { ICON } from "@/lib/ui";
import { LogoMark } from "./Logo";

/** Kilit ekranı bildirimi */
export function NotificationMock({
  className = "",
  title = "Bee, ders başladı. Peki sen?",
  body = "Sistem Analizi ve Tasarımı · 09:00 · B-202",
  time = "şimdi",
  actions = true,
}: {
  className?: string;
  title?: string;
  body?: string;
  time?: string;
  actions?: boolean;
}) {
  return (
    <div
      className={`rounded-[22px] bg-white/95 p-3.5 text-[#1d1730] shadow-[0_24px_48px_-20px_rgb(20_8_60_/_0.55)] backdrop-blur ${className}`}
    >
      <div className="flex items-center gap-2 text-[12px] font-semibold text-[#6a6280]">
        <LogoMark size={20} className="rounded-[6px]" />
        HEREBEE
        <span className="ml-auto font-medium text-[#8e86a0]">{time}</span>
      </div>
      <p className="mt-2 text-[15px] leading-snug font-bold">{title}</p>
      <p className="mt-0.5 text-[13px] text-[#6a6280]">{body}</p>
      {actions && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span className="flex h-9 items-center justify-center gap-1.5 rounded-[12px] bg-[#FFC943] text-[13px] font-bold text-[#2a1d05]">
            <Check size={15} {...ICON} /> Evet, gittim
          </span>
          <span className="flex h-9 items-center justify-center gap-1.5 rounded-[12px] bg-[#f3effa] text-[13px] font-bold">
            <X size={15} {...ICON} className="text-[#cf3448]" /> Hayır
          </span>
        </div>
      )}
    </div>
  );
}

/** Telefon çerçevesi */
export function PhoneMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-[280px] rounded-[46px] bg-[#0f0b18] p-2.5 shadow-[0_40px_80px_-30px_rgb(10_4_40_/_0.8)] ring-1 ring-white/10">
      <div className="absolute top-4 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-[#0f0b18]" />
      <div className="hero relative h-[560px] overflow-hidden rounded-[37px]">{children}</div>
    </div>
  );
}
