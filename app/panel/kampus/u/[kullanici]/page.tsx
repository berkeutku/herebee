import { redirect } from "next/navigation";
import BeeMascot from "@/components/BeeMascot";
import PageHeader from "@/components/PageHeader";
import PostCard from "@/components/kampus/PostCard";
import { getViewer, loadUserPosts } from "@/lib/kampus";

export const metadata = { title: "Kampüs" };

/** @kullanıcı sayfası: bu kişinin aynı üniversitedeki Kampüs gönderileri */
export default async function UserPage({ params }: PageProps<"/panel/kampus/u/[kullanici]">) {
  const { kullanici } = await params;
  const username = decodeURIComponent(kullanici).slice(0, 40);
  const v = await getViewer().catch(() => null);
  if (!v) return null;
  if (!v.university || !v.rulesAccepted) redirect("/panel/kampus");
  const u = await loadUserPosts(v, username);
  const me = username === v.username;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`@${username}`}
        description={[u.department ?? (me ? v.department : null), v.university].filter(Boolean).join(" · ")}
        back={{ href: "/panel/kampus", label: "Kampüs" }}
        actions={
          <p className="text-[14px] font-semibold text-white/85">
            {u.posts.length} gönderi · {u.replies} yanıt
          </p>
        }
      />
      <div className="mx-auto max-w-2xl">
        {u.posts.length === 0 ? (
          <section className="card card-pad flex flex-col items-center py-10 text-center">
            <BeeMascot mood="sleepy" size={90} animated={false} />
            <p className="mt-3 font-display text-[20px] font-bold text-ink">Henüz gönderi yok</p>
            <p className="mt-1 text-muted">
              {me ? "İlk gönderini Kampüs'te paylaş." : "Bu kovanda henüz bir şey yazmamış."}
            </p>
          </section>
        ) : (
          <section className="card divide-y divide-line overflow-visible">
            {u.posts.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                liked={u.liked.has(p.id)}
                voted={u.votes.get(p.id)}
                viewerId={v.id}
                isMod={v.isMod}
              />
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
