import Link from "next/link";
import { CircleX, MapPin, UserPlus } from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import PageHeader from "@/components/PageHeader";
import ActivityIcon from "@/components/bosluk/ActivityIcon";
import { freeText } from "@/components/bosluk/GapCard";
import JoinButton from "@/components/bosluk/JoinButton";
import OpenTableForm from "@/components/bosluk/OpenTableForm";
import PersonMenu, { UnblockButton } from "@/components/bosluk/PersonMenu";
import TableRoom from "@/components/bosluk/TableRoom";
import RulesCard from "@/components/kampus/RulesCard";
import {
  countFree,
  isBarred,
  loadBlocks,
  loadMyTable,
  loadOpenTables,
  loadRecentPeople,
  loadRoom,
  myGaps,
} from "@/lib/bosluk";
import { activityLabel, clock } from "@/lib/gaps";
import { getViewer } from "@/lib/kampus";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Boşluk" };

const back = { href: "/panel", label: "Bugün" };

function Notice({ title, text, href, cta }: { title: string; text: string; href?: string; cta?: string }) {
  return (
    <section className="card card-pad mx-auto flex max-w-xl flex-col items-center py-10 text-center">
      <BeeMascot mood="sleepy" size={96} animated={false} />
      <p className="mt-3 font-display text-[20px] font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-muted">{text}</p>
      {href && (
        <Link href={href} className="btn btn-primary mt-5">
          {cta}
        </Link>
      )}
    </section>
  );
}

export default async function BoslukPage({ searchParams }: PageProps<"/panel/bosluk">) {
  const { saat } = await searchParams;
  try {
    return await render(typeof saat === "string" ? Number(saat) : NaN);
  } catch (e) {
    const m = (e as Error).message;
    if (m !== "BOSLUK_SQL" && m !== "KAMPUS_SQL") throw e;
    return (
      <div className="space-y-6">
        <PageHeader title="Boşluk" back={back} />
        <Notice title="Masalar daha gelmedi" text="Bu özellik henüz açılmadı. Biraz sonra tekrar bak, Bee." />
      </div>
    );
  }
}

async function render(wanted: number) {
  const v = await getViewer();
  if (!v) return null;
  const header = (say: string, mood: "cool" | "sleepy" | "party" = "cool") => (
    <PageHeader title="Boşluk" description="Boşluğun boşa gitmesin." back={back} bee={{ mood, say }} />
  );

  if (!v.university)
    return (
      <div className="space-y-6">
        {header("Hangi kovanda boşsun, onu bilmem lazım.")}
        <Notice
          title="Önce okulunu seç"
          text="Aynı okuldaki boş Bee'leri bulabilmem için profilinden üniversiteni seç."
          href="/panel/profil"
          cta="Profile git"
        />
      </div>
    );
  if (!v.rulesAccepted)
    return (
      <div className="space-y-6">
        {header("Masaya oturmadan önce kovanın kuralları.")}
        <RulesCard university={v.university} />
      </div>
    );

  const [mine, blocks, recent] = await Promise.all([loadMyTable(v.id), loadBlocks(v.id), loadRecentPeople(v.id)]);
  const room = mine ? await loadRoom(v.id, mine.id) : null;
  if (room)
    return (
      <div className="space-y-5">
        {header("Masan burada. Geç kalan çayları ısmarlar.", "party")}
        <TableRoom
          key={room.table.id}
          table={room.table}
          viewerId={v.id}
          initialMembers={room.members}
          initialMessages={room.messages}
        />
      </div>
    );

  const people = (recent.length > 0 || blocks.length > 0) && (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      {recent.length > 0 && (
        <section className="card card-pad">
          <h2 className="h-card">Son masandakiler</h2>
          <p className="mt-1 text-[13px] text-muted">Bir sorun yaşadıysan 24 saat içinde buradan bildir.</p>
          <ul className="mt-2 divide-y divide-line">
            {recent.map((p) => (
              <PersonMenu key={p.id} tableId={p.tableId} userId={p.id} username={p.username} />
            ))}
          </ul>
        </section>
      )}
      {blocks.length > 0 && (
        <section className="card card-pad">
          <h2 className="h-card">Engellediklerin</h2>
          <ul className="mt-2 divide-y divide-line">
            {blocks.map((b) => (
              <UnblockButton key={b.id} userId={b.id} username={b.username} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );

  const gaps = await myGaps();
  if (gaps.length === 0)
    return (
      <div className="space-y-5">
        {header("Bugün boşluk yok. Program nefes aldırmıyor.", "sleepy")}
        <Notice
          title="Bugün ders arası boşluğun yok"
          text="İki dersin arasında en az 30 dakika olunca burada masaları görürsün."
          href="/panel/program"
          cta="Programıma bak"
        />
        {people}
      </div>
    );

  const gap = gaps.find((g) => g.from === wanted) ?? gaps[0];
  const [count, tables, barred] = await Promise.all([
    countFree(v.id, v.university, gap),
    loadOpenTables(v, gap),
    isBarred(v.id),
  ]);
  const closed = v.mutedUntil
    ? "Hesabın susturulmuş, masalara katılamazsın. Moderatör kararı."
    : barred
      ? "Hakkında şikâyet var. Moderatör bakana kadar masalara katılamazsın."
      : null;

  return (
    <div className="space-y-5">
      {header(`${gap.nextCourse} dersine kadar vaktin var. ${freeText(count)}`)}

      {gaps.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Bugünkü boşlukların">
          {gaps.map((g) => (
            <Link
              key={g.from}
              href={`/panel/bosluk?saat=${g.from}`}
              aria-current={g === gap ? "page" : undefined}
              className={`inline-flex h-10 items-center rounded-full px-4 text-[14px] font-semibold tabular-nums transition-colors ${
                g === gap ? "bg-bee-600 text-white" : "bg-surface text-muted shadow-soft hover:text-ink"
              }`}
            >
              {clock(g.from)}-{clock(g.to)}
            </Link>
          ))}
        </nav>
      )}

      {closed && (
        <p className="alert alert-miss" role="alert">
          <CircleX size={16} {...ICON} className="mt-0.5 shrink-0" />
          {closed}
        </p>
      )}

      <div className={closed ? "" : "grid items-start gap-5 lg:grid-cols-2"}>
        <section className="card card-pad">
          <h2 className="h-card">
            {clock(gap.from)}-{clock(gap.to)} için açık masalar
          </h2>
          {tables.length === 0 ? (
            <div className="mt-4 rounded-[16px] bg-surface-2 px-4 py-4 text-[14px] text-muted">
              <p>Henüz masa yok. İlk masayı sen aç, sandalyeler dolsun.</p>
              {count === 0 && (
                <Link href="/panel/profil#davet" className="btn btn-secondary btn-sm mt-3 bg-surface">
                  <UserPlus size={15} {...ICON} />
                  Bölüm arkadaşını çağır
                </Link>
              )}
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {tables.map((t) => (
                <li key={t.id} className="flex items-center gap-3.5 py-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-bee-50 text-bee-600 dark:text-bee-700">
                    <ActivityIcon id={t.activity} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{activityLabel(t.activity)}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} {...ICON} />
                        {t.place}
                      </span>
                      <span className="tabular-nums">
                        {clock(t.from)}-{clock(t.to)}
                      </span>
                      <span className="font-semibold text-ink tabular-nums">
                        {t.taken}/{t.seats} dolu
                      </span>
                    </p>
                  </div>
                  {!closed && <JoinButton id={t.id} label={`${activityLabel(t.activity)}, ${t.place}`} />}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Kimin boş olduğunu kimse göremez. Kullanıcı adın, masaya oturunca yalnızca o masadakilere görünür.
            Öğrencilik doğrulanmaz: kalabalık ve açık yerlerde buluş.
          </p>
        </section>
        {!closed && <OpenTableForm key={gap.from} gapFrom={gap.from} />}
      </div>
      {people}
    </div>
  );
}
