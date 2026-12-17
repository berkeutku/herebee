import Link from "next/link";
import { EyeOff } from "lucide-react";
import { ago, type Post } from "@/lib/kampus";
import { ICON } from "@/lib/ui";
import PostActions from "./PostActions";

// Kullanıcı adına göre sabit avatar rengi
const AVATAR = ["#6D45D9", "#2F80ED", "#E8577E", "#1E9E6A", "#E8853A", "#2BB5A8", "#8B5CF6", "#C2410C"];
function avatarColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length];
}

/** "Yönetim Bilişim Sistemleri" → "YBS" */
export function deptShort(d: string | null) {
  if (!d) return null;
  const words = d.split(/\s+/).filter((w) => w && !["ve", "ile", "(İÖ)"].includes(w));
  if (words.length === 1) return words[0];
  return words.map((w) => w.charAt(0).toLocaleUpperCase("tr-TR")).join("");
}

export default function PostCard({
  post,
  liked,
  viewerId,
  isMod,
  asLink = true,
  big = false,
}: {
  post: Post;
  liked: boolean;
  viewerId: string;
  isMod: boolean;
  /** Akışta gönderinin metni, gönderi sayfasına götürür */
  asLink?: boolean;
  /** Açık gönderi: daha büyük yazı */
  big?: boolean;
}) {
  const own = post.user_id === viewerId;
  const dept = deptShort(post.department);
  const text = (
    <p
      className={`mt-1 break-words whitespace-pre-wrap text-ink ${big ? "text-[18px] leading-relaxed" : "text-[15px] leading-relaxed"}`}
    >
      {post.body}
    </p>
  );
  return (
    <article className="flex gap-3 px-4 py-4 sm:px-5">
      <span
        className="grid size-10 shrink-0 place-items-center rounded-full font-display text-[15px] font-bold text-white"
        style={{ backgroundColor: avatarColor(post.username) }}
        aria-hidden="true"
      >
        {post.username.charAt(0).toLocaleUpperCase("tr-TR")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-[14px] leading-tight">
          <span className="font-bold text-ink">@{post.username}</span>
          {dept && (
            <span className="rounded-full bg-surface-2 px-1.5 py-px text-[11px] font-semibold text-muted">{dept}</span>
          )}
          <span className="text-subtle">· {ago(post.created_at)}</span>
        </p>
        {post.hidden && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-honey-100 px-2.5 py-0.5 text-[12px] font-semibold text-honey-700">
            <EyeOff size={13} {...ICON} />
            {own ? "Gizlendi: şikâyet aldı, moderatör inceliyor" : "Gizli gönderi"}
          </p>
        )}
        {asLink ? (
          <Link
            href={`/panel/kampus/${post.id}`}
            className="block rounded-md focus-visible:outline-2 focus-visible:outline-bee-400"
          >
            {text}
          </Link>
        ) : (
          text
        )}
        <div className="mt-1.5">
          <PostActions
            id={post.id}
            liked={liked}
            likeCount={post.like_count}
            replyCount={post.reply_count}
            replyHref={post.parent_id || !asLink ? undefined : `/panel/kampus/${post.id}`}
            canDelete={own || isMod}
            canReport={!own}
          />
        </div>
      </div>
    </article>
  );
}
