// Bilgisayarında geliştirme yaparken bildirim zamanlayıcısı.
// Her dakika /api/cron/bildirim adresini çağırır. Çalıştırmak için: npm run zamanlayici
// (Yayına alınca bu işi Supabase zamanlayıcısı yapacak.)

const BASE = process.env.HEREBEE_URL ?? "http://localhost:3000";
const SECRET = process.env.CRON_SECRET;

if (!SECRET) {
  console.error("CRON_SECRET bulunamadı. .env.local dosyasını kontrol et.");
  process.exit(1);
}

async function tick() {
  const time = new Date().toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul" });
  try {
    const res = await fetch(`${BASE}/api/cron/bildirim`, {
      headers: { authorization: `Bearer ${SECRET}` },
    });
    const data = await res.json();
    if (!res.ok) console.log(`[${time}] HATA`, res.status, data);
    else if (data.sent || data.removedDevices) console.log(`[${time}] 🐝 ${data.sent} bildirim gönderildi`, data);
    else console.log(`[${time}] kontrol edildi, gönderilecek bildirim yok (${data.checked} ders kontrol edildi)`);
  } catch (e) {
    console.log(`[${time}] Uygulamaya ulaşılamadı. "npm run dev" açık mı?`, e.message);
  }
}

console.log("🐝 HEREBEE zamanlayıcı başladı. Her dakika ders kontrolü yapılacak. Durdurmak için Ctrl+C.");
tick();
setInterval(tick, 60_000);
