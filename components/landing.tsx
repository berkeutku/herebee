// Ana sayfadaki ürün görselleri: gerçek arayüz parçalarının örnek verili sürümleri.
import { Check, Clock, MapPin, X } from "lucide-react";
import { ICON } from "@/lib/ui";
import { LogoMark } from "./Logo";

/** Kilit ekranı bildirimi */
export function NotificationMock({
  className = "",
  title = "Bee, ders başladı. Sen neredesin?",
  body = "Veri Tabanı Yönetimi · 09:00 · Derse gittin mi?",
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
    <div className={`rounded-2xl border border-black/5 bg-white/95 p-3.5 shadow-lift backdrop-blur ${className}`}>
      <div className="flex items-center gap-2 text-[11px] font-semibold text-muted">
        <LogoMark size={18} />
        HEREBEE
        <span className="ml-auto font-medium text-subtle">{time}</span>
      </div>
      <p className="mt-2 text-[14px] leading-snug font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-[13px] text-muted">{body}</p>
      {actions && (
      <div className="mt-3 grid grid-cols-2 gap-2">
        <span className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-black/[0.05] text-[13px] font-semibold text-ink">
          <Check size={14} {...ICON} className="text-ok" /> Evet, gittim
        </span>
        <span className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-black/[0.05] text-[13px] font-semibold text-ink">
          <X size={14} {...ICON} className="text-miss" /> Hayır
        </span>
      </div>
      )}
    </div>
  );
}

const ABSENCE = [
  { name: "Veri Tabanı Yönetimi", color: "#6D45D9", missed: 1, limit: 4 },
  { name: "İstatistik II", color: "#2F80ED", missed: 3, limit: 4 },
  { name: "İşletme Yönetimi", color: "#E8577E", missed: 0, limit: 3 },
];

/** Dashboard penceresi (örnek veri) */
export function DashboardMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-background shadow-lift">
      <div className="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
        <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
        <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
        <span className="mx-auto rounded-md bg-black/[0.04] px-3 py-0.5 text-[11px] font-medium text-subtle">herebee.vercel.app/panel</span>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-5">
        <div className="space-y-1 sm:col-span-5">
          <p className="text-[11px] font-medium text-muted">Salı, 15 Eylül</p>
          <p className="font-display text-lg font-bold text-ink">Günaydın, Bee</p>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-line bg-surface p-4 sm:col-span-3">
          <span className="absolute inset-y-0 left-0 w-1 bg-bee-600" />
          <div className="flex items-center justify-between">
            <span className="badge badge-ok">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-ok" /> Şu an derste
            </span>
            <span className="text-[11px] font-semibold text-muted">38 dk kaldı</span>
          </div>
          <p className="mt-2.5 font-display text-[17px] font-bold text-ink">Veri Tabanı Yönetimi</p>
          <div className="mt-1 flex gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock size={12} {...ICON} /> 09:00 – 10:50
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} {...ICON} /> B-204
            </span>
          </div>
          <div className="mt-3 h-1 rounded-full bg-black/[0.06]">
            <div className="h-full w-2/3 rounded-full bg-bee-600" />
          </div>
          <div className="mt-3 flex gap-1.5">
            <span className="flex h-7 items-center gap-1 rounded-md bg-ok px-2.5 text-[11px] font-semibold text-white">
              <Check size={12} {...ICON} /> Gittim
            </span>
            <span className="flex h-7 items-center gap-1 rounded-md border border-line px-2.5 text-[11px] font-semibold text-ink">
              <X size={12} {...ICON} /> Gitmedim
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4 sm:col-span-2">
          <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">Bu hafta</p>
          <p className="mt-1 font-display text-3xl font-bold text-ink">%92</p>
          <div className="mt-3 grid grid-cols-7 gap-1">
            {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((d, i) => (
              <div key={d} className="flex flex-col items-center gap-1">
                <span className={`text-[9px] font-semibold ${i === 1 ? "text-bee-700" : "text-subtle"}`}>{d}</span>
                <span className={`h-1.5 w-1.5 rounded-full ${i === 0 ? "bg-ok" : i === 1 ? "bg-ok" : i < 5 ? "bg-black/10" : "bg-transparent"}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4 sm:col-span-5">
          <p className="text-[12px] font-bold text-ink">Devamsızlık</p>
          <div className="mt-2.5 space-y-2.5">
            {ABSENCE.map((a) => {
              const left = a.limit - a.missed;
              const tone = left <= 1 ? "badge-warn" : "badge-ok";
              const bar = left <= 1 ? "bg-honey-500" : "bg-ok";
              return (
                <div key={a.name} className="flex items-center gap-3">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
                  <span className="w-36 shrink-0 truncate text-[12px] font-medium text-ink">{a.name}</span>
                  <div className="h-1 flex-1 rounded-full bg-black/[0.06]">
                    <div className={`h-full rounded-full ${bar}`} style={{ width: `${(a.missed / a.limit) * 100}%` }} />
                  </div>
                  <span className={`badge ${tone} h-5 px-2 text-[10px]`}>{left} hak</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Basit telefon çerçevesi */
export function PhoneMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-[270px] rounded-[44px] border-[10px] border-ink bg-ink shadow-lift">
      <div className="absolute top-2 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
      <div className="relative h-[540px] overflow-hidden rounded-[34px] bg-gradient-to-b from-[#E9E3FA] to-[#F8F7F4]">
        {children}
      </div>
    </div>
  );
}
