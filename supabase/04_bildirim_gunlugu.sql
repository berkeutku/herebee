-- HEREBEE 4. kısım: bildirim günlüğü
-- Hangi kullanıcıya hangi kategoride hangi mesajın gittiğini tutar:
--  * aynı hatırlatma iki kez gitmesin (ör. 15 dk kala bildirimi)
--  * aynı espri art arda gelmesin
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.
-- Mevcut tablolara dokunmaz.

create table if not exists public.hb_notify_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,          -- pre15, pre5, start, morning, weekly ...
  ref text not null,           -- ders saati id'si veya 'gun' / 'hafta'
  sent_on date not null,       -- İstanbul tarihi
  msg_index smallint not null, -- havuzdaki mesajın sırası
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref, sent_on)
);

create index if not exists hb_notify_log_recent_idx
  on public.hb_notify_log (user_id, kind, created_at desc);

-- Sadece sunucu (service role) kullanır; kullanıcılara erişim verilmez.
alter table public.hb_notify_log enable row level security;
grant all on public.hb_notify_log to service_role;
grant usage, select on sequence public.hb_notify_log_id_seq to service_role;
