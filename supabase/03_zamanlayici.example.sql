-- HEREBEE 3. kısım: Supabase zamanlayıcısı (her dakika ders bildirimi kontrolü)
-- Örnek dosya: kopyalayıp adını 03_zamanlayici.local.sql yap, CRON_SECRET_DEGERIN yerine kendi CRON_SECRET değerini yaz.
-- .local.sql dosyaları GitHub'a gönderilmez (.gitignore).
-- Supabase > SQL Editor > New query içine yapıştırıp "Run" ile çalıştır. Tekrar çalıştırmak güvenlidir.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Eski zamanlayıcı varsa kaldır
select cron.unschedule(jobid) from cron.job where jobname = 'herebee-bildirim';

-- Her dakika HEREBEE'ye "bildirim gönderilecek ders var mı?" diye sor
select cron.schedule(
  'herebee-bildirim',
  '* * * * *',
  $$
  select net.http_get(
    url := 'https://herebee.vercel.app/api/cron/bildirim',
    headers := jsonb_build_object('Authorization', 'Bearer CRON_SECRET_DEGERIN'),
    timeout_milliseconds := 20000
  );
  $$
);

-- Kontrol: zamanlayıcı listede görünmeli
select jobid, jobname, schedule, active from cron.job where jobname = 'herebee-bildirim';
