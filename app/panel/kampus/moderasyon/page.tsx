import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import ModActions from "@/components/kampus/ModActions";
import PhotoView from "@/components/kampus/PhotoView";
import { deptShort } from "@/components/kampus/PostCard";
import { ago, getViewer, loadReported, photoUrl } from "@/lib/kampus";

export const metadata = { title: "Moderasyon" };

const REASON_LABEL: Record<string, string> = {
  hakaret: "hakaret",
  kisisel: "kişisel bilgi",
  spam: "spam",
  diger: "diğer",
};

export default async function ModPage() {
  const v = await getViewer().catch(() => null);
  if (!v?.isMod) notFound();
  const { posts, reasons, mutes } = await loadReported();
  const mutedIds = new Set(mutes.map((m) => m.user_id));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Moderasyon"
        description="Şikâyet alan gönderiler. Tüm üniversiteler."
        back={{ href: "/panel/kampus", label: "Kampüs" }}
        bee={{
          mood: posts.length ? "worried" : "party",
          say: posts.length ? `${posts.length} gönderi seni bekliyor.` : "Kovan tertemiz. Bakılacak şikâyet yok.",
        }}
      />
      <div className="mx-auto max-w-3xl space-y-4">
        {posts.map((p) => {
          const r = reasons.get(p.id) ?? {};
          return (
            <article key={p.id} className="card card-pad">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="font-bold text-ink">@{p.username}</span>
                {p.department && <span className="text-muted">{deptShort(p.department)}</span>}
                <span className="text-subtle">
                  · {p.university} · {ago(p.created_at)}
                </span>
                {p.parent_id && <span className="badge badge-neutral">yanıt</span>}
                {p.hidden && <span className="badge badge-warn">gizli</span>}
                {mutedIds.has(p.user_id) && <span className="badge badge-miss">susturulmuş</span>}
              </div>
              <p className="mt-2 break-words whitespace-pre-wrap text-[15px] text-ink">{p.body}</p>
              {p.image_path && (
                <PhotoView
                  thumb={photoUrl(p.thumb_path ?? p.image_path)}
                  full={photoUrl(p.image_path)}
                  w={p.image_w}
                  h={p.image_h}
                  owner={p.username}
                />
              )}
              <p className="mt-3 text-[13px] font-semibold text-miss">
                {p.report_count} şikâyet:{" "}
                {Object.entries(r)
                  .map(([k, n]) => `${REASON_LABEL[k] ?? k} (${n})`)
                  .join(", ")}
              </p>
              <div className="mt-4 border-t border-line pt-4">
                <ModActions postId={p.id} userId={p.user_id} muted={mutedIds.has(p.user_id)} />
              </div>
            </article>
          );
        })}
        {posts.length === 0 && <p className="card card-pad text-center text-muted">Şikâyet edilmiş gönderi yok.</p>}
      </div>
    </div>
  );
}
