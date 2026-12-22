import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import MarkSeen from "@/components/kampus/MarkSeen";
import { ago, getViewer, loadActivity, type Activity } from "@/lib/kampus";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Kampüs bildirimleri" };

/** "@ayse gönderini beğendi", "@ayse, @mert ve 3 kişi daha gönderini beğendi" */
function likeLine(a: Activity) {
  const names = a.who.slice(0, 2).map((n) => `@${n}`);
  const others = a.count - names.length;
  if (names.length === 0) return a.count === 1 ? "Biri gönderini beğendi" : `${a.count} kişi gönderini beğendi`;
  const head = names.join(", ");
  return others > 0 ? `${head} ve ${others} kişi daha gönderini beğendi` : `${head} gönderini beğendi`;
}

export default async function KampusNotificationsPage() {
  let v;
  try {
    v = await getViewer();
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }
  if (!v) return null;
  const { items, unread } = await loadActivity(v, v.seenAt);
  const fresh = (at: string) => at > v.seenAt;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bildirimler"
        description="Son 30 günde gönderilerine gelen beğeni ve yanıtlar."
        back={{ href: "/panel/kampus", label: "Kampüs" }}
      />
      <MarkSeen unread={unread} />
      <div className="mx-auto max-w-2xl">
        {items.length === 0 ? (
          <section className="card card-pad flex flex-col items-center py-10 text-center">
            <BeeMascot mood="sleepy" size={96} animated={false} />
            <p className="mt-3 font-display text-[20px] font-bold text-ink">Henüz bildirim yok</p>
            <p className="mt-1 max-w-xs text-muted">
              Biri gönderini beğenince ya da yanıt verince burada görürsün. Telefonuna da bildirim gelir.
            </p>
            <Link href="/panel/kampus" className="btn btn-primary mt-5">
              Kampüs&apos;e dön
            </Link>
          </section>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((a) => (
              <li key={`${a.kind}-${a.postId}-${a.at}`}>
                <Link
                  href={`/panel/kampus/${a.threadId}`}
                  className={`flex gap-3 px-4 py-4 hover:bg-tint/[0.03] sm:px-5 ${fresh(a.at) ? "bg-bee-50/60 dark:bg-bee-500/10" : ""}`}
                >
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-full ${
                      a.kind === "like" ? "bg-[#FDE7EE] text-[#D23C6B]" : "bg-bee-50 text-bee-600 dark:text-bee-700"
                    }`}
                    aria-hidden="true"
                  >
                    {a.kind === "like" ? (
                      <Heart size={18} {...ICON} fill="currentColor" />
                    ) : (
                      <MessageCircle size={18} {...ICON} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] leading-snug text-ink">
                      <b className="font-semibold">
                        {a.kind === "like" ? likeLine(a) : `@${a.who[0]} gönderine yanıt verdi`}
                      </b>
                      <span className="text-subtle"> · {ago(a.at)}</span>
                      {fresh(a.at) && <span className="sr-only"> (yeni)</span>}
                    </span>
                    {a.reply && <span className="mt-1 block text-[15px] text-ink">{a.reply}</span>}
                    <span className="mt-1 block truncate text-[13px] text-muted">Gönderin: {a.mine}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
