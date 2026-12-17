-- HEREBEE 9. kısım: Kampüs (aynı üniversitedeki öğrencilerin yazı paylaştığı akış)
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.
-- Mevcut verileri silmez. Tablolara yalnızca sunucu (service role) erişir; tarayıcıdan doğrudan okunamaz.

-- 1) Gönderiler ve yanıtlar (yanıtta parent_id dolu)
create table if not exists public.hb_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  university text not null,
  department text,
  username text not null,
  body text not null check (char_length(body) between 1 and 280),
  parent_id uuid references public.hb_posts (id) on delete cascade,
  like_count int not null default 0,
  reply_count int not null default 0,
  report_count int not null default 0,
  hidden boolean not null default false,      -- şikâyetle ya da moderatörce gizlendi
  reviewed boolean not null default false,    -- moderatör baktı, "sorun yok" dedi
  created_at timestamptz not null default now()
);
create index if not exists hb_posts_feed_idx on public.hb_posts (university, created_at desc) where parent_id is null;
create index if not exists hb_posts_replies_idx on public.hb_posts (parent_id, created_at);
create index if not exists hb_posts_user_idx on public.hb_posts (user_id, created_at desc);
create index if not exists hb_posts_reported_idx on public.hb_posts (report_count) where report_count > 0;

-- 2) Beğeniler
create table if not exists public.hb_post_likes (
  post_id uuid not null references public.hb_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 3) Şikâyetler (bir kişi bir gönderiyi bir kez şikâyet eder)
create table if not exists public.hb_post_reports (
  post_id uuid not null references public.hb_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('hakaret', 'kisisel', 'spam', 'diger')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 4) Susturulan hesaplar (Kampüs'te yazamaz; until boşsa kalıcı)
create table if not exists public.hb_mutes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text,
  until timestamptz,
  created_at timestamptz not null default now()
);

-- 5) Moderatörler
create table if not exists public.hb_moderators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.hb_posts enable row level security;
alter table public.hb_post_likes enable row level security;
alter table public.hb_post_reports enable row level security;
alter table public.hb_mutes enable row level security;
alter table public.hb_moderators enable row level security;
grant all on public.hb_posts, public.hb_post_likes, public.hb_post_reports, public.hb_mutes, public.hb_moderators to service_role;

-- 6) Kendini moderatör yap: aşağıdaki satırda KULLANICI_ADIN yerine HEREBEE kullanıcı adını yaz
--    (örnek: 'berke.utku'), sonra çalıştır.
insert into public.hb_moderators (user_id)
select id from auth.users where raw_user_meta_data ->> 'username' = 'KULLANICI_ADIN'
on conflict do nothing;
