-- HEREBEE 8. kısım: sahte hesap koruması + "Bu program yanlış" bildirimi.
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.

-- 1) Kayıt sınırı: aynı bağlantıdan kısa sürede açılan hesap sayısı.
--    IP adresi açık halde tutulmaz, yalnızca geri çevrilemeyen özeti (ip_hash). 2 günden eskiler silinir.
create table if not exists public.hb_signup_log (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists hb_signup_log_ip_time on public.hb_signup_log (ip_hash, created_at);
create index if not exists hb_signup_log_time on public.hb_signup_log (created_at);
alter table public.hb_signup_log enable row level security; -- yalnızca sunucu erişir
grant all on public.hb_signup_log to service_role;

-- 2) Paylaşılan sınıf programı için "yanlış" bildirimleri
alter table public.hb_shared_programs add column if not exists hidden boolean not null default false;
alter table public.hb_shared_programs add column if not exists report_count integer not null default 0;

create table if not exists public.hb_shared_program_reports (
  program_id uuid not null references public.hb_shared_programs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (program_id, user_id)
);
alter table public.hb_shared_program_reports enable row level security; -- yalnızca sunucu erişir
grant all on public.hb_shared_program_reports to service_role;

-- 3) Zamanlayıcı kontrolü (07) için: tablo yoksa oluştur ve sunucuya okuma/yazma izni ver
create table if not exists public.hb_cron_heartbeat (
  id smallint primary key default 1 check (id = 1),
  ran_at timestamptz not null default now(),
  result jsonb
);
alter table public.hb_cron_heartbeat enable row level security;
grant all on public.hb_cron_heartbeat to service_role;
