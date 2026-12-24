# HEREBEE

**Show Up. Bee Awesome.**

Üniversite öğrencileri için devamsızlık asistanı. Öğrenci ders programını bir kez yükler; ders saatinde telefonuna "Derse gittin mi?" bildirimi gelir, tek dokunuşla cevaplar ve HEREBEE her ders için kalan devamsızlık hakkını sayar.

Canlı: [herebee.vercel.app](https://herebee.vercel.app) · Web + PWA (iPhone ve Android'de ana ekrana eklenir)

## Özellikler

**Hesap ve gizlilik**
- E-posta istemeyen kayıt: yalnızca kullanıcı adı ve şifre; üniversite, bölüm ve sınıf seçimi
- Şifre kurtarma kodu (veritabanında yalnızca özeti tutulur), hesap silme, gizlilik sayfası
- Sahte hesap koruması: aynı bağlantıdan kısa sürede açılan hesap sınırı, bot tuzağı (IP yalnızca özet olarak, 2 gün tutulur)
- Oturum telefonda kalır; ana ekrandan açınca doğrudan panel gelir

**Ders programı**
- Elle ders ekleme: ders adı, kodu, öğretim elemanı, derslik, haftada birden fazla saat, devamsızlık sınırı
- Akıllı içe aktarma (ücretsiz, tamamen tarayıcıda): ekran görüntüsü, fotoğraf, PDF ve Excel
  - Metin okuma Tesseract.js ile telefonda/tarayıcıda yapılır; dosya sunucuya gönderilmez
  - Bölüm programlarında yalnızca öğrencinin kendi sınıf sütunu okunur
  - Küçük yazılı görsellerde alan seçip yalnızca o kısmı okuma
  - Okunan her ders kaydetmeden önce gözden geçirilir; emin olunmayan alanlar işaretlenir
- Sınıf programı paylaşımı: aynı üniversite, bölüm ve sınıftaki öğrencilere "Sınıfının programı hazır" önerisi (paylaşanın adı görünmez); yanlış programlar "Bu program yanlış" ile bildirilip öneriden kaldırılır
- Dönem geçişi: eski dönem programını arşivleme, Eylül'de "Sınıf atladın mı?" sorusu

**Bildirim ve devamsızlık**
- Web Push bildirimleri: dersten 15 ve 5 dakika önce hatırlatma, ders başında "Derse gittin mi?", dersli günlerde sabah mesajı, pazar akşamı haftalık değerlendirme, uzun süre derse gitmeyenlere "kayıp ilanı". Soru dışındaki bildirimler Profil'den kapatılabilir
- Sınav haftası modu
- Resmi tatillerde bildirim gitmez ve dersler cevapsız sayılmaz (arife günleri öğleden sonra)
- Ders bazında devamsızlık sayacı, sınıra yaklaşınca uyarı, geçmiş
- Paylaşılabilir dönem özeti kartı ("Bu dönem derslerin %92'sine gittin" + dönem unvanı)

**Boşluk**
- İki ders arasındaki boş saatleri kendisi bulur; aynı okuldan kaç kişinin boş olduğunu yalnızca sayı olarak gösterir
- 2-4 kişilik geçici masalar (kahve, ders, yemek, oyun); buluşma yeri yalnızca hazır listeden
- Adlar ancak aynı masada görünür; masa ve sohbet boşluk bitince kapanır; engelleme ve şikâyet

**Uygulama**
- Gece / gündüz teması
- İnternet yokken son açılan panel sayfaları; çevrimdışı ve hata sayfaları
- Profilden öneri / hata bildirimi
- Zamanlayıcı izleme: `/api/durum` (UptimeRobot ile)

## Teknoloji

Next.js 16 (App Router, server actions) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, RLS, pg_cron) · Web Push · Tesseract.js · pdf.js · SheetJS · Vercel

Proje bütçesi 0 TL: ücretli API, OCR ya da yapay zekâ servisi kullanılmaz.

## Klasör yapısı

```
app/                    Sayfalar ve sunucu işlemleri
  panel/                Giriş yapmış kullanıcının ekranları (Bugün, Program, Devamsızlık, Profil)
  api/cron/bildirim     Her dakika çağrılan bildirim zamanlayıcısı
  api/durum             Zamanlayıcı sağlık kontrolü
components/             Arayüz bileşenleri (import/ altında içe aktarma sihirbazı)
lib/                    İş mantığı: veri, dönem, tatiller, bildirim metinleri, içe aktarma motoru
public/sw.js            Service worker (bildirimler + çevrimdışı)
supabase/               Veritabanı kurulum dosyaları (sırayla çalıştırılır)
scripts/                OCR dosyalarını hazırlama, yerel zamanlayıcı
```

## Kurulum

1. Bağımlılıklar: `npm install`
2. Proje klasöründe `.env.local` dosyası:
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   NEXT_PUBLIC_VAPID_PUBLIC_KEY=
   VAPID_PRIVATE_KEY=
   VAPID_SUBJECT=mailto:destek.eventra@gmail.com
   CRON_SECRET=
   ```
   VAPID anahtarları için: `npx web-push generate-vapid-keys`. `CRON_SECRET` uzun, rastgele bir metin olmalı.
3. Supabase > SQL Editor'da bu dosyaları sırayla çalıştır:
   | Dosya | İçerik |
   |---|---|
   | `schema.sql` | Dersler, ders saatleri, yoklama |
   | `02_bildirimler.sql` | Bildirim abonelikleri |
   | `03_zamanlayici.example.sql` | Her dakika bildirim kontrolü (kopyala, adını `03_zamanlayici.local.sql` yap, `CRON_SECRET` değerini yaz) |
   | `04_bildirim_gunlugu.sql` | Gönderilen bildirimlerin günlüğü |
   | `05_ogretim_elemani.sql` | Öğretim elemanı alanı |
   | `06_paylasim_donem_geribildirim.sql` | Sınıf programı paylaşımı, dönem, geri bildirim |
   | `07_zamanlayici_kontrol.sql` | Zamanlayıcı "son çalışma" kaydı |
   | `08_koruma_ve_bildirim.sql` | Kayıt sınırı, "Bu program yanlış" bildirimi |
   | `09_kampus.sql` | Kampüs |
   | `10_istatistik_takvim_kampus.sql` | İstatistik, takvim, Kampüs ekleri |
   | `11_kampus_foto_bildirim.sql` | Kampüs fotoğrafları ve bildirimleri |
   | `12_bosluk.sql` | Boşluk masaları, sohbet, engelleme, şikâyet |
4. Geliştirme: `npm run dev`. Bildirimleri yerelde denemek için başka bir terminalde `npm run zamanlayici`.

## Yayın

- Vercel'e bağlı: `main` dalına her `git push` sonrası otomatik yayınlanır. Ortam değişkenleri Vercel > Settings > Environment Variables'a da girilir.
- Bildirim zamanlayıcısı Supabase'de (pg_cron) çalışır ve her dakika `/api/cron/bildirim` adresini çağırır.
- İzleme: UptimeRobot `https://herebee.vercel.app/api/durum` adresini 5 dakikada bir kontrol eder; zamanlayıcı durursa e-posta gönderir.

## Bakım notları

- Resmi tatiller `lib/holidays.ts` içinde. Dini bayram tarihleri 2027 sonuna kadar girili; her yıl sonunda bir sonraki yılın tarihleri eklenmeli.
- Geri bildirimler Supabase > Table Editor > `hb_feedback` tablosunda.
- Bildirim metinleri `lib/messages.ts` dosyasında.

## İletişim

destek.eventra@gmail.com
