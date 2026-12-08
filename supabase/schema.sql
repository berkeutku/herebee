-- HEREBEE veritabanı şeması
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır.
-- Tekrar çalıştırmak güvenlidir (var olanları atlar). Eski projenin tablolarına dokunmaz.

-- 1) Dersler
create table if not exists public.hb_courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  code text,
  color text not null default '#7C3AED',
  absence_limit integer not null default 4 check (absence_limit between 0 and 200),
  created_at timestamptz not null default now()
);

-- 2) Haftalık ders saatleri (bir dersin birden fazla saati olabilir)
create table if not exists public.hb_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id uuid not null references public.hb_courses (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- 1 = Pazartesi
  start_time time not null,
  end_time time not null,
  room text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

-- 3) Yoklama cevapları ("Derse gittin mi?")
create table if not exists public.hb_attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id uuid not null references public.hb_courses (id) on delete cascade,
  slot_id uuid references public.hb_slots (id) on delete set null,
  class_date date not null,
  status text not null check (status in ('attended', 'missed', 'cancelled')),
  answered_at timestamptz not null default now(),
  unique (slot_id, class_date)
);

create index if not exists hb_slots_user_idx on public.hb_slots (user_id, weekday);
create index if not exists hb_attendance_user_idx on public.hb_attendance (user_id, class_date);

-- Giriş yapmış kullanıcılara tablo izni (yeni Supabase projelerinde otomatik verilmiyor)
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on public.hb_courses, public.hb_slots, public.hb_attendance
  to authenticated;

-- Satır düzeyi güvenlik: herkes yalnızca kendi verisini görür ve değiştirir
alter table public.hb_courses enable row level security;
alter table public.hb_slots enable row level security;
alter table public.hb_attendance enable row level security;

drop policy if exists "hb_courses_own" on public.hb_courses;
create policy "hb_courses_own" on public.hb_courses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "hb_slots_own" on public.hb_slots;
create policy "hb_slots_own" on public.hb_slots
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.hb_courses c where c.id = course_id and c.user_id = auth.uid())
  );

drop policy if exists "hb_attendance_own" on public.hb_attendance;
create policy "hb_attendance_own" on public.hb_attendance
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.hb_courses c where c.id = course_id and c.user_id = auth.uid())
  );
