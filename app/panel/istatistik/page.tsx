import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { getViewer } from "@/lib/kampus";
import { loadStats } from "@/lib/stats";

export const metadata = { title: "İstatistik" };
export const dynamic = "force-dynamic";

const fmt = (n: number | null) => (n === null ? "–" : n.toLocaleString("tr-TR"));

function Stat({
  label,
  value,
  hint,
  strong,
}: {
  label: string;
  value: number | null;
  hint?: string;
  strong?: boolean;
}) {
  return (
    <div className={`card p-4 sm:p-5 ${strong ? "ring-2 ring-honey-400" : ""}`}>
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-[32px] leading-none font-bold text-ink tabular-nums">{fmt(value)}</p>
      {hint && <p className="mt-1.5 text-[12px] text-subtle">{hint}</p>}
    </div>
  );
}

function Ranking({ title, rows, total }: { title: string; rows: [string, number][]; total: number }) {
  return (
    <section className="card card-pad">
      <h2 className="h-card">{title}</h2>
      <ul className="mt-4 space-y-3">
        {rows.map(([name, n]) => (
          <li key={name}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="truncate font-semibold text-ink">{name}</span>
              <span className="shrink-0 font-bold text-muted tabular-nums">{n}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-bee-500"
                style={{ width: `${Math.max(3, (n / Math.max(1, total)) * 100)}%` }}
              />
            </div>
          </li>
        ))}
        {rows.length === 0 && <li className="text-muted">Henüz veri yok.</li>}
      </ul>
    </section>
  );
}

export default async function StatsPage() {
  const v = await getViewer().catch(() => null);
  if (!v?.isMod) notFound();
  const s = await loadStats();
  const max = Math.max(1, ...s.days.map((d) => d.n));

  return (
    <div className="space-y-6">
      <PageHeader
        title="İstatistik"
        description="Sadece sana görünür. Sayfayı yenileyince güncellenir."
        bee={{
          mood: (s.online5 ?? 0) > 0 ? "party" : "cool",
          say: `Şu an ${fmt(s.online5)} kişi uygulamada, toplam ${fmt(s.total)} hesap var.`,
        }}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Şu an aktif" value={s.online5} hint="son 5 dakikada uygulamayı açan" strong />
        <Stat label="Toplam hesap" value={s.total} hint={`bugün +${s.today}, bu hafta +${s.week}`} />
        <Stat label="Son 24 saatte aktif" value={s.active24} hint={`son 7 günde ${fmt(s.active7)}`} />
        <Stat label="Bugün yoklama veren" value={s.attendToday} hint="en güvenilir kullanım ölçüsü" />
        <Stat label="Bildirimi açık" value={s.pushUsers} hint="en az bir cihazda" />
        <Stat label="Kampüs gönderisi" value={s.postsAll} hint={`bugün ${fmt(s.postsToday)}`} />
        <Stat label="Takvim kaydı" value={s.events} hint="sınav ve ödev" />
        <Stat label="Davetle gelen" value={s.invited} hint={`bu hafta ${fmt(s.invitedWeek)}`} />
      </div>

      <section className="card card-pad">
        <h2 className="h-card">Son 14 gün kayıt</h2>
        <div className="mt-5 flex h-36 items-end gap-1.5">
          {s.days.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-[11px] font-bold text-muted tabular-nums">{d.n || ""}</span>
              <div
                className="w-full rounded-t-[6px] bg-bee-500"
                style={{ height: `${(d.n / max) * 100}px`, minHeight: d.n ? 4 : 2, opacity: d.n ? 1 : 0.25 }}
              />
              <span className="text-[10px] text-subtle tabular-nums">{d.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Ranking title="Üniversiteler" rows={s.universities} total={s.total} />
        <Ranking title="Bölümler" rows={s.departments} total={s.total} />
        <Ranking title="En çok davet getirenler" rows={s.topInviters} total={Math.max(1, s.invited)} />
      </div>

      <section className="card overflow-hidden">
        <h2 className="h-card px-5 pt-5">Son kayıt olanlar</h2>
        <ul className="mt-3 divide-y divide-line">
          {s.recent.map((u) => (
            <li
              key={u.username + u.created_at}
              className="flex items-center justify-between gap-3 px-5 py-3 text-[14px]"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold text-ink">@{u.username}</span>
                <span className="block truncate text-[12px] text-muted">
                  {u.university} · {u.department}
                </span>
              </span>
              <span className="shrink-0 text-[12px] text-subtle">
                {new Date(u.created_at).toLocaleString("tr-TR", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Europe/Istanbul",
                })}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
