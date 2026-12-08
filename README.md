# HEREBEE 🐝

**Show Up. Bee Awesome.** — Derse git, bal gibi başar.

Öğrencinin kişisel ders programını yüklediği, ders saatlerinde "Derse gittin mi?" bildirimi alıp verdiği cevaba göre devamsızlığını takip ettiği web uygulaması ve PWA.

## Özellikler
- E-posta ile kayıt / giriş (Supabase Auth)
- Ders programı: ders, renk, devamsızlık sınırı, haftalık birden fazla saat
- Bugünkü dersler ve son 7 günün cevaplanmamış dersleri
- Ders başladıktan 10 dk sonra push bildirimi: "Derse gittin mi?" (Evet / Hayır butonlu)
- Ders bazında devamsızlık sayacı, sınır uyarıları ve geçmiş

## Kurulum
1. `npm install`
2. `.env.local` dosyasını oluştur:
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   NEXT_PUBLIC_VAPID_PUBLIC_KEY=
   VAPID_PRIVATE_KEY=
   VAPID_SUBJECT=mailto:ornek@mail.com
   CRON_SECRET=
   ```
   VAPID anahtarları: `npx web-push generate-vapid-keys`
3. Supabase SQL Editor'de sırayla `supabase/schema.sql` ve `supabase/02_bildirimler.sql` dosyalarını çalıştır.
4. `npm run dev` ve başka bir terminalde `npm run zamanlayici`

## Teknoloji
Next.js 16 · TypeScript · Tailwind CSS 4 · Supabase · Web Push
