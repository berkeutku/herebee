import Link from "next/link";
import { ChartColumn, ShieldAlert } from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import Composer from "@/components/kampus/Composer";
import PostCard from "@/components/kampus/PostCard";
import RulesCard from "@/components/kampus/RulesCard";
import { getViewer, loadFeed, TAGS } from "@/lib/kampus";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Kampüs" };

const SQL_MSG = "Kampüs tabloları henüz kurulmamış. Supabase'de supabase/09_kampus.sql dosyasını çalıştır.";

export default async function KampusPage({ searchParams }: PageProps<"/panel/kampus">) {
  const { bolum, once, etiket } = await searchParams;
  let v;
  try {
    v = await getViewer();
  } catch (e) {
    return <SetupNotice message={(e as Error).message === "KAMPUS_SQL" ? SQL_MSG : (e as Error).message} />;
  }
  if (!v) return null;

  if (!v.university) {
    return (
      <div className="space-y-6">
        <PageHeader title="Kampüs" description="Üniversitendeki öğrencilerle kısa yazılar paylaş." />
        <section className="card card-pad mx-auto flex max-w-xl flex-col items-center text-center">
          <BeeMascot mood="worried" size={90} animated={false} />
          <p className="mt-3 font-display text-[20px] font-bold text-ink">Hangi kovandansın?</p>
          <p className="mt-1 text-muted">Kampüs&apos;e girmek için profilinden üniversiteni seç.</p>
          <Link href="/panel/profil" className="btn btn-primary mt-5">
            Profile git
          </Link>
        </section>
      </div>
    );
  }

  const header = (
    <PageHeader
      title="Kampüs"
      description={v.university}
      bee={{ mood: "cool", say: "Kovanın sesi burada. Kibar ol, kısa yaz, güzel paylaş." }}
      actions={
        v.isMod ? (
          <>
            <Link href="/panel/kampus/moderasyon" className="btn btn-glass btn-sm">
              <ShieldAlert size={15} {...ICON} />
              Moderasyon
            </Link>
            <Link href="/panel/istatistik" className="btn btn-glass btn-sm">
              <ChartColumn size={15} {...ICON} />
              İstatistik
            </Link>
          </>
        ) : undefined
      }
    />
  );

  if (!v.rulesAccepted) {
    return (
      <div className="space-y-6">
        {header}
        <RulesCard university={v.university} />
      </div>
    );
  }

  const onlyDept = bolum === "1" && !!v.department;
  const tag = typeof etiket === "string" && TAGS.some((t) => t.id === etiket) ? etiket : undefined;
  const before = typeof once === "string" && /^\d{4}-\d{2}-\d{2}T/.test(once) ? once : undefined;
  let feed;
  try {
    feed = await loadFeed(v, { department: onlyDept, before, tag });
  } catch (e) {
    return <SetupNotice message={(e as Error).message === "KAMPUS_SQL" ? SQL_MSG : (e as Error).message} />;
  }
  const initial = v.username.charAt(0).toLocaleUpperCase("tr-TR");
  const muted = v.mutedUntil
    ? v.mutedUntil === "kalici"
      ? "Hesabın Kampüs'te yazamaz. Moderatör kararı."
      : `Kampüs'te ${new Date(v.mutedUntil).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })} tarihine kadar yazamazsın. Okumaya devam edebilirsin.`
    : null;
  const link = (o: { bolum?: boolean; etiket?: string }) => {
    const q = new URLSearchParams();
    if (o.bolum) q.set("bolum", "1");
    if (o.etiket) q.set("etiket", o.etiket);
    const qs = q.toString();
    return qs ? `/panel/kampus?${qs}` : "/panel/kampus";
  };
  const chip = (on: boolean) =>
    `inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[13px] font-semibold transition-colors ${
      on ? "bg-ink text-surface" : "bg-surface text-muted shadow-[var(--hb-shadow-soft)] hover:text-ink"
    }`;
  const tab = (on: boolean) =>
    `inline-flex h-9 items-center rounded-full px-4 text-[14px] font-semibold transition-colors ${
      on ? "bg-bee-600 text-white" : "bg-surface text-muted shadow-[var(--hb-shadow-soft)] hover:text-ink"
    }`;

  return (
    <div className="space-y-5">
      {header}
      <div className="mx-auto max-w-2xl space-y-5">
        {!before && <Composer initial={initial} disabledReason={muted} />}

        <div className="space-y-2.5">
          {v.department && (
            <nav className="flex gap-2" aria-label="Akış">
              <Link
                href={link({ etiket: tag })}
                className={tab(!onlyDept)}
                aria-current={!onlyDept ? "page" : undefined}
              >
                Tüm okul
              </Link>
              <Link
                href={link({ bolum: true, etiket: tag })}
                className={tab(onlyDept)}
                aria-current={onlyDept ? "page" : undefined}
              >
                Bölümüm
              </Link>
            </nav>
          )}
          <nav
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
            aria-label="Etiketler"
          >
            <Link href={link({ bolum: onlyDept })} className={chip(!tag)}>
              Hepsi
            </Link>
            {TAGS.map((t) => (
              <Link key={t.id} href={link({ bolum: onlyDept, etiket: t.id })} className={chip(tag === t.id)}>
                #{t.label}
              </Link>
            ))}
          </nav>
        </div>

        {feed.pinned.length > 0 && (
          <section
            className="card divide-y divide-line overflow-visible ring-2 ring-bee-200 dark:ring-bee-500/30"
            aria-label="Sabit gönderiler"
          >
            {feed.pinned.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                liked={feed.liked.has(p.id)}
                voted={feed.votes.get(p.id)}
                viewerId={v.id}
                isMod={v.isMod}
              />
            ))}
          </section>
        )}

        {feed.posts.length === 0 && feed.pinned.length > 0 && !before ? null : feed.posts.length === 0 ? (
          <section className="card card-pad flex flex-col items-center py-10 text-center">
            <BeeMascot mood="sleepy" size={96} animated={false} />
            <p className="mt-3 font-display text-[20px] font-bold text-ink">
              {before ? "Daha eskisi yok" : "Kovan sessiz"}
            </p>
            <p className="mt-1 max-w-xs text-muted">
              {before
                ? "Akışın başına döndün."
                : tag
                  ? "Bu etikette henüz gönderi yok. İlk sen yaz."
                  : onlyDept
                    ? "Bölümünden henüz kimse yazmadı. İlk sen yaz."
                    : "Burada henüz kimse yazmadı. İlk gönderi senden olsun."}
            </p>
          </section>
        ) : (
          <section className="card divide-y divide-line overflow-visible">
            {feed.posts.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                liked={feed.liked.has(p.id)}
                voted={feed.votes.get(p.id)}
                viewerId={v.id}
                isMod={v.isMod}
              />
            ))}
          </section>
        )}

        {(feed.more || before) && (
          <div className="flex justify-center gap-2">
            {before && (
              <Link href={link({ bolum: onlyDept, etiket: tag })} className="btn btn-secondary">
                En yeniye dön
              </Link>
            )}
            {feed.more && (
              <Link
                href={`/panel/kampus?${new URLSearchParams({ ...(onlyDept ? { bolum: "1" } : {}), ...(tag ? { etiket: tag } : {}), once: feed.last ?? "" })}`}
                className="btn btn-secondary"
              >
                Daha eski gönderiler
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
