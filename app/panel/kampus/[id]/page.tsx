import { notFound, redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import Composer from "@/components/kampus/Composer";
import PostCard from "@/components/kampus/PostCard";
import { getViewer, loadThread } from "@/lib/kampus";

export const metadata = { title: "Gönderi" };

export default async function PostPage({ params }: PageProps<"/panel/kampus/[id]">) {
  const { id } = await params;
  let v;
  try {
    v = await getViewer();
  } catch {
    return (
      <SetupNotice message="Kampüs tabloları henüz kurulmamış. Supabase'de supabase/09_kampus.sql dosyasını çalıştır." />
    );
  }
  if (!v) return null;
  if (!v.university || !v.rulesAccepted) redirect("/panel/kampus");
  const t = await loadThread(v, id);
  if (!t) notFound();
  // Yanıt açılırsa ana gönderiye git
  if (t.post.parent_id) redirect(`/panel/kampus/${t.post.parent_id}`);

  const muted = v.mutedUntil ? "Şu an Kampüs'te yazamazsın." : null;
  return (
    <div className="space-y-5">
      <PageHeader title="Gönderi" description={t.post.university} back={{ href: "/panel/kampus", label: "Kampüs" }} />
      <div className="mx-auto max-w-2xl space-y-5">
        <section className="card overflow-visible">
          <PostCard
            post={t.post}
            liked={t.liked.has(t.post.id)}
            voted={t.votes.get(t.post.id)}
            viewerId={v.id}
            isMod={v.isMod}
            asLink={false}
            big
          />
          <div className="border-t border-line px-4 py-4 sm:px-5">
            {muted ? (
              <p className="text-[14px] text-muted">{muted}</p>
            ) : (
              <Composer
                initial={v.username.charAt(0).toLocaleUpperCase("tr-TR")}
                parentId={t.post.id}
                placeholder={`@${t.post.username} kullanıcısına yanıt ver`}
              />
            )}
          </div>
        </section>

        {t.replies.length > 0 && (
          <section aria-label="Yanıtlar">
            <h2 className="mb-2 px-1 text-[14px] font-semibold text-muted">{t.replies.length} yanıt</h2>
            <div className="card divide-y divide-line overflow-visible">
              {t.replies.map((r) => (
                <PostCard
                  key={r.id}
                  post={r}
                  liked={t.liked.has(r.id)}
                  viewerId={v.id}
                  isMod={v.isMod}
                  asLink={false}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
