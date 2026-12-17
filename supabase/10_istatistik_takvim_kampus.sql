-- HEREBEE 10. kısım: istatistik (aktiflik sinyali), Kampüs ekleri (etiket, sabitleme, anket) ve sınav/ödev takvimi
-- Önce 09_kampus.sql çalışmış olmalı. Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır.
-- Tekrar çalıştırmak güvenlidir, mevcut verileri silmez. Tablolara yalnızca sunucu (service role) erişir.

-- 1) Aktiflik sinyali: uygulama açıkken dakikada bir "buradayım" yazar (son görülme zamanı, tek satır)
create table if not exists public.hb_presence (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
create index if not exists hb_presence_seen_idx on public.hb_presence (seen_at desc);

-- 2) Kampüs ekleri
alter table public.hb_posts add column if not exists tag text;
alter table public.hb_posts add column if not exists pinned boolean not null default false;
alter table public.hb_posts add column if not exists poll jsonb; -- {"options": ["A", "B"], "counts": [0, 0]}
create index if not exists hb_posts_tag_idx on public.hb_posts (university, tag, created_at desc) where parent_id is null;
create index if not exists hb_posts_pinned_idx on public.hb_posts (university) where pinned;
create index if not exists hb_posts_username_idx on public.hb_posts (university, username, created_at desc);

create table if not exists public.hb_poll_votes (
  post_id uuid not null references public.hb_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  option smallint not null check (option between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 3) Sınav ve ödev takvimi: kişinin kendi kayıtları
create table if not exists public.hb_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_name text not null check (char_length(course_name) between 1 and 120),
  kind text not null check (kind in ('vize', 'final', 'butunleme', 'quiz', 'odev', 'proje', 'diger')),
  on_date date not null,
  at_time time,
  place text check (char_length(place) <= 120),
  note text check (char_length(note) <= 200),
  class_event_id uuid,               -- sınıftan eklendiyse kaynağı
  created_at timestamptz not null default now()
);
create index if not exists hb_events_user_date_idx on public.hb_events (user_id, on_date);
create index if not exists hb_events_date_idx on public.hb_events (on_date);

-- 4) Sınıfla paylaşılan tarihler (aynı üniversite, bölüm, sınıf ve dönem). Paylaşanın kim olduğu gösterilmez.
create table if not exists public.hb_class_events (
  id uuid primary key default gen_random_uuid(),
  university text not null,
  department text not null,
  grade text not null,
  term text not null,
  course_name text not null,
  course_key text not null,           -- küçük harf, sadeleştirilmiş ders adı (aynı sınavı tekrar eklememek için)
  kind text not null,
  on_date date not null,
  at_time time,
  place text,
  created_by uuid references auth.users (id) on delete set null,
  use_count int not null default 0,
  report_count int not null default 0,
  created_at timestamptz not null default now(),
  unique (university, department, grade, term, course_key, kind, on_date)
);
create table if not exists public.hb_class_event_reports (
  event_id uuid not null references public.hb_class_events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

alter table public.hb_presence enable row level security;
alter table public.hb_poll_votes enable row level security;
alter table public.hb_events enable row level security;
alter table public.hb_class_events enable row level security;
alter table public.hb_class_event_reports enable row level security;
grant all on public.hb_presence, public.hb_poll_votes, public.hb_events, public.hb_class_events,
  public.hb_class_event_reports to service_role;
