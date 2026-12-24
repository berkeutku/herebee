-- HEREBEE 12. kısım: BOŞLUK (iki ders arasında boş olan aynı üniversitedeki öğrenciler için geçici masalar)
-- Önce 06 ve 09 çalışmış olmalı. Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır.
-- Tekrar çalıştırmak güvenlidir, mevcut verileri silmez. Her şeye yalnızca sunucu (service role) erişir.

-- 1) Masalar
create table if not exists public.hb_gap_tables (
  id uuid primary key default gen_random_uuid(),
  university text not null,
  activity text not null check (activity in ('kahve', 'ders', 'yemek', 'oyun')),
  place text not null check (char_length(place) between 1 and 40),
  seats smallint not null check (seats between 2 and 4),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index if not exists hb_gap_tables_open_idx on public.hb_gap_tables (university, ends_at);
create index if not exists hb_gap_tables_owner_idx on public.hb_gap_tables (created_by, created_at desc);

-- 2) Masadakiler (kalkan kişide left_at dolu)
create table if not exists public.hb_gap_members (
  table_id uuid not null references public.hb_gap_tables (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  username text not null,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (table_id, user_id)
);
create index if not exists hb_gap_members_user_idx on public.hb_gap_members (user_id);

-- 3) Masa sohbeti: boşluk bitince silinir
create table if not exists public.hb_gap_messages (
  id bigint generated always as identity primary key,
  table_id uuid not null references public.hb_gap_tables (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  username text not null,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists hb_gap_messages_table_idx on public.hb_gap_messages (table_id, id);

-- 4) Şikâyetler: moderatör kapatınca silinir. evidence: şikâyet anındaki son mesajlar
create table if not exists public.hb_gap_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  username text not null,
  university text not null,
  reason text not null check (reason in ('taciz', 'hakaret', 'ogrenci-degil', 'diger')),
  evidence jsonb not null default '[]',
  created_at timestamptz not null default now(),
  unique (reporter_id, user_id)
);
create index if not exists hb_gap_reports_user_idx on public.hb_gap_reports (user_id);

-- 5) Engeller: iki taraf da birbirinin masasını görmez
create table if not exists public.hb_blocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  blocked_username text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id)
);
create index if not exists hb_blocks_blocked_idx on public.hb_blocks (blocked_id);

alter table public.hb_gap_tables enable row level security;
alter table public.hb_gap_members enable row level security;
alter table public.hb_gap_messages enable row level security;
alter table public.hb_gap_reports enable row level security;
alter table public.hb_blocks enable row level security;
revoke all on public.hb_gap_tables, public.hb_gap_members, public.hb_gap_messages, public.hb_gap_reports,
  public.hb_blocks from anon, authenticated;
grant all on public.hb_gap_tables, public.hb_gap_members, public.hb_gap_messages, public.hb_gap_reports,
  public.hb_blocks to service_role;
grant usage, select on sequence public.hb_gap_messages_id_seq to service_role;

-- 6) Aynı üniversitede, verilen saat aralığında en az 30 dakika boşluğu olan başka kaç kişi var? Yalnızca sayı döner.
create or replace function public.hb_gap_count(
  p_user uuid, p_university text, p_date date, p_from time, p_to time
) returns integer
language sql stable security definer set search_path = '' as $$
  with ppl as (
    select u.id
    from auth.users u
    where u.id <> p_user
      and btrim(u.raw_user_meta_data ->> 'university') = p_university
      -- Derslere ara verenler sayılmaz
      and not exists (
        select 1
        from jsonb_array_elements(
          case when jsonb_typeof(u.raw_user_meta_data -> 'pauses') = 'array'
               then u.raw_user_meta_data -> 'pauses' else '[]'::jsonb end) x
        where x ->> 'from' <= p_date::text and x ->> 'until' >= p_date::text
      )
  ), s as (
    select sl.user_id, sl.start_time,
      max(sl.end_time) over (
        partition by sl.user_id order by sl.start_time, sl.end_time, sl.id
        rows between unbounded preceding and 1 preceding) as prev_end
    from public.hb_slots sl
    join ppl on ppl.id = sl.user_id
    join public.hb_courses c on c.id = sl.course_id and not c.archived
    where sl.weekday = extract(isodow from p_date)
  )
  select count(distinct user_id)::int from s
  where prev_end is not null
    and least(start_time, p_to) - greatest(prev_end, p_from) >= interval '30 minutes';
$$;

-- 7) Masa aç: kişi aynı anda tek masada olabilir, günde en fazla 6 masa açar
create or replace function public.hb_gap_open(
  p_user uuid, p_username text, p_university text, p_activity text, p_place text,
  p_seats int, p_starts timestamptz, p_ends timestamptz
) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if exists (select 1 from public.hb_gap_members m join public.hb_gap_tables t on t.id = m.table_id
             where m.user_id = p_user and m.left_at is null and t.ends_at > now()) then
    return 'masada';
  end if;
  if (select count(*) from public.hb_gap_tables
      where created_by = p_user and created_at > now() - interval '24 hours') >= 6 then
    return 'sinir';
  end if;
  insert into public.hb_gap_tables (university, activity, place, seats, starts_at, ends_at, created_by)
  values (p_university, p_activity, p_place, p_seats, p_starts, p_ends, p_user) returning id into v_id;
  insert into public.hb_gap_members (table_id, user_id, username) values (v_id, p_user, p_username);
  return 'ok';
end $$;

-- 8) Masaya otur: son sandalyeye iki kişi aynı anda oturamaz
create or replace function public.hb_gap_join(p_user uuid, p_username text, p_university text, p_table uuid)
returns text
language plpgsql security definer set search_path = '' as $$
declare t public.hb_gap_tables;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  select * into t from public.hb_gap_tables
    where id = p_table and university = p_university and ends_at > now() for update;
  if not found then return 'yok'; end if;
  if exists (select 1 from public.hb_gap_members m join public.hb_gap_tables x on x.id = m.table_id
             where m.user_id = p_user and m.left_at is null and x.ends_at > now()) then
    return 'masada';
  end if;
  if exists (select 1 from public.hb_gap_members m
             join public.hb_blocks b on (b.user_id = p_user and b.blocked_id = m.user_id)
                                     or (b.user_id = m.user_id and b.blocked_id = p_user)
             where m.table_id = p_table and m.left_at is null) then
    return 'yok';
  end if;
  if (select count(*) from public.hb_gap_members where table_id = p_table and left_at is null) >= t.seats then
    return 'dolu';
  end if;
  insert into public.hb_gap_members (table_id, user_id, username) values (p_table, p_user, p_username)
  on conflict (table_id, user_id) do update
    set left_at = null, joined_at = now(), username = excluded.username;
  return 'ok';
end $$;

-- 9) Masadan kalk: son kişi de kalkarsa masa kapanır, sohbet silinir
create or replace function public.hb_gap_leave(p_user uuid, p_table uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.hb_gap_tables where id = p_table for update;
  update public.hb_gap_members set left_at = now()
    where table_id = p_table and user_id = p_user and left_at is null;
  if not exists (select 1 from public.hb_gap_members where table_id = p_table and left_at is null) then
    update public.hb_gap_tables set ends_at = now(), starts_at = least(starts_at, now())
      where id = p_table and ends_at > now();
    delete from public.hb_gap_messages where table_id = p_table;
  end if;
end $$;

-- 10) Temizlik (bildirim zamanlayıcısı her dakika çağırır): biten masanın sohbeti hemen,
--     masanın kendisi 24 saat sonra silinir (buluşma sonrası şikâyet edilebilsin diye).
create or replace function public.hb_gap_cleanup() returns void
language sql security definer set search_path = '' as $$
  delete from public.hb_gap_messages m using public.hb_gap_tables t where t.id = m.table_id and t.ends_at <= now();
  delete from public.hb_gap_tables where ends_at < now() - interval '24 hours';
$$;

revoke all on function public.hb_gap_count(uuid, text, date, time, time) from public, anon, authenticated;
revoke all on function public.hb_gap_open(uuid, text, text, text, text, int, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.hb_gap_join(uuid, text, text, uuid) from public, anon, authenticated;
revoke all on function public.hb_gap_leave(uuid, uuid) from public, anon, authenticated;
revoke all on function public.hb_gap_cleanup() from public, anon, authenticated;
grant execute on function public.hb_gap_count(uuid, text, date, time, time) to service_role;
grant execute on function public.hb_gap_open(uuid, text, text, text, text, int, timestamptz, timestamptz) to service_role;
grant execute on function public.hb_gap_join(uuid, text, text, uuid) to service_role;
grant execute on function public.hb_gap_leave(uuid, uuid) to service_role;
grant execute on function public.hb_gap_cleanup() to service_role;
notify pgrst, 'reload schema';
