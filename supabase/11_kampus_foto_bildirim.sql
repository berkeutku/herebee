-- HEREBEE 11. kısım: Kampüs fotoğrafları, beğeni bildirimleri listesi ve arama
-- Önce 09 ve 10 çalışmış olmalı. Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır.
-- Tekrar çalıştırmak güvenlidir, mevcut verileri silmez.

-- 1) Gönderide fotoğraf: kovadaki yol, küçük hali ve boyutları (fotoğrafsız gönderide boş)
alter table public.hb_posts add column if not exists image_path text;
alter table public.hb_posts add column if not exists thumb_path text;
alter table public.hb_posts add column if not exists image_w int;
alter table public.hb_posts add column if not exists image_h int;
create index if not exists hb_posts_photo_idx on public.hb_posts (user_id, created_at desc) where image_path is not null;

-- 2) Beğenide kullanıcı adı: "Bildirimler" listesinde "@x gönderini beğendi" yazabilmek için
alter table public.hb_post_likes add column if not exists username text;
create index if not exists hb_post_likes_recent_idx on public.hb_post_likes (post_id, created_at desc);

-- 3) Fotoğraf kovası: herkese açık okuma (dosya adları tahmin edilemez), en fazla 700 KB, yalnızca WebP ve JPEG.
--    Yazma ve silme yalnızca sunucudan (service role) yapılır; tarayıcı doğrudan yükleyemez.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kampus', 'kampus', true, 716800, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 4) Kampüs araması hızlı olsun (yazının içinde kelime arama)
create extension if not exists pg_trgm;
create index if not exists hb_posts_body_trgm_idx on public.hb_posts using gin (body gin_trgm_ops);
