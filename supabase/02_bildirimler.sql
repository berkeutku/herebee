-- HEREBEE 2. kısım: bildirimler
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.

-- Kullanıcının bildirim alacağı cihazlar (telefon, bilgisayar...)
create table if not exists public.hb_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- Hangi dersin bildirimi gönderildi (aynı ders için iki kez bildirim gitmesin)
create table if not exists public.hb_notifications_sent (
  slot_id uuid not null references public.hb_slots (id) on delete cascade,
  class_date date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (slot_id, class_date)
);

grant select, insert, update, delete on public.hb_push_subscriptions to authenticated;

alter table public.hb_push_subscriptions enable row level security;
alter table public.hb_notifications_sent enable row level security;

drop policy if exists "hb_push_own" on public.hb_push_subscriptions;
create policy "hb_push_own" on public.hb_push_subscriptions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- hb_notifications_sent tablosunu yalnızca sunucu (service role) kullanır;
-- kullanıcılara izin verilmez.
grant all on public.hb_notifications_sent to service_role;
grant all on public.hb_push_subscriptions, public.hb_slots, public.hb_courses, public.hb_attendance to service_role;
