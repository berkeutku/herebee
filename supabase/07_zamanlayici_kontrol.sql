-- HEREBEE 7. kısım: bildirim zamanlayıcısının çalıştığını izlemek için "son çalışma" kaydı.
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.

create table if not exists public.hb_cron_heartbeat (
  id smallint primary key default 1 check (id = 1),
  ran_at timestamptz not null default now(),
  result jsonb
);

-- Yalnızca sunucu (service role) okur ve yazar; kullanıcılara kapalı
alter table public.hb_cron_heartbeat enable row level security;
grant all on public.hb_cron_heartbeat to service_role;
