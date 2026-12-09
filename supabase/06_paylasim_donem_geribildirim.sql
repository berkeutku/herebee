-- HEREBEE 6. kısım: sınıf programı paylaşımı, dönem arşivi ve geri bildirim
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.
-- Mevcut verileri silmez.

-- 1) Dersler: hangi döneme ait ve arşivlendi mi
alter table public.hb_courses add column if not exists term text;
alter table public.hb_courses add column if not exists archived boolean not null default false;
-- Şu an kayıtlı dersler bu döneme (2026-2027 Güz) aittir
update public.hb_courses set term = '2026-2027-guz' where term is null;
create index if not exists hb_courses_user_active_idx on public.hb_courses (user_id) where not archived;

-- 2) Sınıf programları: aynı üniversite, bölüm, sınıf ve dönemdeki öğrencilerle paylaşılan ders listesi.
-- Kimin paylaştığı kullanıcılara gösterilmez. Yalnızca sunucu (service role) okur ve yazar.
create table if not exists public.hb_shared_programs (
  id uuid primary key default gen_random_uuid(),
  university text not null,
  department text not null,
  grade text not null,
  term text not null,
  courses jsonb not null,              -- [{name, code, instructor, absence_limit, slots:[{weekday,start,end,room}]}]
  course_count int not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  use_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (university, department, grade, term)
);
alter table public.hb_shared_programs enable row level security;
grant all on public.hb_shared_programs to service_role;

-- 3) Geri bildirim: öneri ve hata bildirimleri (Supabase > Table Editor > hb_feedback'ten okunur)
create table if not exists public.hb_feedback (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  kind text not null check (kind in ('oneri', 'hata', 'diger')),
  message text not null check (char_length(message) between 3 and 2000),
  page text,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.hb_feedback enable row level security;
grant insert on public.hb_feedback to authenticated;
grant usage, select on sequence public.hb_feedback_id_seq to authenticated;
grant all on public.hb_feedback to service_role;
grant usage, select on sequence public.hb_feedback_id_seq to service_role;
drop policy if exists "hb_feedback_insert_own" on public.hb_feedback;
create policy "hb_feedback_insert_own" on public.hb_feedback
  for insert to authenticated with check (user_id = auth.uid());
