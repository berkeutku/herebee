-- HEREBEE 5. kısım: derslere öğretim elemanı alanı (isteğe bağlı)
-- Programı içe aktarırken okunan öğretim elemanı adını saklamak için.
-- Çalıştırmasan da aktarma çalışır; sadece öğretim elemanı kaydedilmez.
-- Supabase > SQL Editor > New query içine yapıştırıp "Run". Tekrar çalıştırmak güvenlidir.

alter table public.hb_courses add column if not exists instructor text;
