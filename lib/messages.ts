// HEREBEE marka dili: tüm bildirim mesaj havuzları tek yerde.
// Kural: kullanıcıya sadece "Bee" diye hitap edilir. Mesajlar kısa (5-12 kelime), tek vuruş.
// Bildirim BAŞLIĞI bu havuzlardan gelir (espri), İÇERİK ise her zaman net bilgi taşır
// (ders adı, saat, kalan hak...). Böylece mizah, önemli bilgiyi gölgelemez.

export type NotifyKind =
  | "pre15" // 1. Derse 15 dakika kala
  | "pre5" // 2. Derse 5 dakika kala
  | "start" // 3. Ders başladığında ("Derse gittin mi?")
  | "morning" // 4. Sabah karşılama
  | "attended" // 5. Derse katılım sonrası
  | "missed" // 6. Devamsızlık artışı
  | "longAbsent" // 7. Uzun süredir derse katılmayan kullanıcı
  | "lastClass" // 8. Günün son dersi
  | "monday" // 9a. Pazartesi
  | "friday" // 9b. Cuma
  | "exam" // 10. Sınav haftası
  | "weekly" // 11. Haftalık değerlendirme
  | "success" // 12. Akademik başarı
  | "eventTomorrow" // 13. Sınav / ödev yarın
  | "eventToday"; // 14. Sınav / ödev bugün

export const MESSAGES: Record<NotifyKind, readonly string[]> = {
  pre15: [
    "Bee, 15 dakika var. Ayakkabılar kendini bağlamıyor. 👟",
    "Bee, ders 15 dakika sonra. Yorganı ikna et.",
    "Bee, saçlar 'bugün olmaz' diyor. Dinleme, çık.",
    "Bee, kahveyi termosa koy, yola çıkıyoruz. ☕",
    "Bee, son çağrı: kampüs uçuşu kalkıyor. ✈️",
    "Bee, yan sekmeleri kapat, ders sekmesini aç.",
    "Bee, 15 dakika: tam 3 Reels'lik süre. İzleme.",
    "Bee, harita uygulaması 'acele et' diyor. Biz de.",
    "Bee, şarj aleti çantada mı? Kontrol et, çık. 🔌",
    "Bee, 15 dakika sonra akademik DLC başlıyor.",
    "Bee, otobüs beklemez. Hoca da pek beklemez.",
    "Bee, aynada yeterince iyisin. Kapıdan çık. 🪞",
    "Bee, 15 dakika, bir loading ekranı kadar kısa. 🔄",
    "Bee, bugünün side quest'i: derse vaktinde varmak.",
    "Bee, ders yaklaşıyor. Ana sahne ışıkları yanıyor. 🎬",
    "Bee, montunu al, bahaneni evde bırak.",
  ],
  pre5: [
    "Bee, 5 dakika! Koşar adım modu açıldı. 🏃",
    "Bee, hoca kapıda. Sen neredesin?",
    "Bee, asansörü bekleme. Merdiven seni seviyor.",
    "Bee, telefonu sessize al ve süzül içeri. 🤫",
    "Bee, şu an geç değilsin. 5 dakikaya olursun.",
    "Bee, yoklama kağıdı ısınıyor. 📝",
    "Bee, arka sıra hâlâ boş. Fırsat bu fırsat.",
    "Bee, ninja modu: hızlı, sessiz, zamanında. 🥷",
    "Bee, speedrun zamanı. Rekor kırılabilir. ⏱️",
    "Bee, bahane hazırlama, adım at.",
    "Bee, ders başlıyor ve sen hâlâ bildirim okuyorsun.",
    "Bee, kantinden çık. Tost seninle gelebilir. 🥪",
    "Bee, son anons. Gerçekten son. 📣",
    "Bee, koridor senin pistin. Kalkışa geç.",
    "Bee, kapıyı yavaş aç, kimse fark etmesin.",
  ],
  start: [
    "Bee, ders başladı. Sen neredesin? 👀",
    "Bee, ders açık. Peki sen?",
    "Bee, sınıfta mısın yoksa sınıfın hayalinde mi?",
    "Bee, konum kontrolü: sıra mı, yatak mı?",
    "Bee, hoca slaytı açtı. Sen gözünü açtın mı?",
    "Bee, ders canlı yayında. Katıldın mı? 🔴",
    "Bee, dürüst ol: şu an derste misin?",
    "Bee, sandalyen seni soruyor. Orada mısın?",
    "Bee, check-in zamanı. Buradasın değil mi? 🐝",
    "Bee, hoca 'herkes burada mı' dedi. Sen?",
    "Bee, bu ders sana ulaşabildi mi?",
    "Bee, varlık kontrolü: sinyal ver. 📡",
    "Bee, ders başladı. Yoklama raporu lütfen.",
    "Bee, kampüs radarı seni arıyor. Neredesin?",
    "Bee, sınıfa ışınlanabildin mi? 🛸",
  ],
  morning: [
    "Günaydın Bee. Plan basit: ders, kahve, tekrar. ☕",
    "Bee, uyan. Bugün yeni bir akademik bölüm başlıyor. ☀️",
    "Günaydın Bee. Alarmı ertelemek bir yaşam tarzı değil.",
    "Bee, güneş doğdu. Sen de doğrul.",
    "Bee, bugünkü programın hazır. Sen hazır mısın?",
    "Günaydın Bee. Yastıkla vedalaşma vakti. 👋",
    "Bee, kahvaltı et, sonra dünyayı kurtar. Ya da dersi.",
    "Günaydın Bee. Bugün yoklamalar senden korksun.",
    "Bee, yeni gün, yeni save dosyası. 💾",
    "Bee, bugün derslerin var. Pijamayı emekliye ayır.",
    "Günaydın Bee. Telefon değil, önce sen şarj ol. 🔋",
    "Bee, uyanmak zor, biliyoruz. Yine de uyan.",
    "Bee, bugün kampüs senin ana haritan. 🗺️",
    "Günaydın Bee. Su iç, ders kaçırma, parla. ✨",
    "Bee, bugün ana karakter sensin. Kostümü giy.",
  ],
  attended: [
    "Bee, oradaydın. Tarih bunu yazacak. 📜",
    "Bee, bir ders daha cepte. 🍯",
    "Bee, katılım onaylandı. Hoca gururlu (muhtemelen).",
    "Bee, sandalye ısındı, puanı sen aldın.",
    "Bee, disiplin görevi tamamlandı. ✅",
    "Bee, varlığın resmen tescillendi. 🏅",
    "Bee, +10 XP. Seviye atlamaya az kaldı. 🎮",
    "Bee, gittin, gördün, yoklamayı yendin.",
    "Bee, bal gibi katılım. 🐝",
    "Bee, vibe check geçti: akademik mod açık.",
    "Bee, bugün sahne tamamen senindi.",
    "Bee, bu tutarlılık ciddi ciddi etkileyici.",
    "Bee, sıra arkadaşın sana kavuştu. 🫶",
    "Bee, bir ders daha, bir dert daha az.",
    "Bee, devamsızlık defteri bugün sana küstü. Güzel.",
  ],
  missed: [
    "Bee, bu derse ghosting attın. 👻",
    "Bee, yatak bu raundu kazandı. 🛏️",
    "Bee, devamsızlık sayacı ısınıyor. 🔥",
    "Bee, bir hak gitti. Kalanlara iyi bak.",
    "Bee, hoca seni sormuş olabilir. Bilemeyiz.",
    "Bee, yokluğun kaydedildi. Biraz da kalbimize.",
    "Bee, kayıp bir ders daha. Bulan getirsin.",
    "Bee, bu sefer pas. Bir dahakine sahadasın.",
    "Bee, sandalyen boş kaldı, biraz alındı. 🪑",
    "Bee, devamsızlık barı dolmaya başladı. 👀",
    "Bee, sorun yok ama alışkanlık olmasın.",
    "Bee, hoca slaytları sensiz geçti. Üzücü.",
    "Bee, bu bölüm atlandı. Seriye zarar.",
    "Bee, telafi görevi açıldı: bir sonraki ders.",
    "Bee, yokluğun not edildi. Dram yok, plan var.",
  ],
  longAbsent: [
    "Bee, kampüs seni kayıp ilanına koymak üzere. 📢",
    "Bee, seni en son derste kim gördü?",
    "Bee, sınıf seni unutmadı. Henüz.",
    "Bee, uzun zamandır yoksun. Her şey yolunda mı? 🐝",
    "Bee, sıra arkadaşın seni hayali arkadaş sanıyor.",
    "Bee, hoca yoklamada seni hatırlamakta zorlanıyor.",
    "Bee, kampüse dönüş fragmanı ne zaman? 🎞️",
    "Bee, bu sessizlik fazla uzadı. Geri gel.",
    "Bee, derslerin seni özledi. Ciddiyiz.",
    "Bee, geri dönüş sezonu açılsın mı?",
    "Bee, öğrenci kartın hâlâ geçerli. Kullan.",
    "Bee, uzun bir mola verdin. Şimdi play'e bas. ▶️",
    "Bee, bir derse uğrasan yeter. Küçük adım.",
    "Bee, sınıftaki sandalyen toz tuttu.",
    "Bee, kampüs Wi-Fi'ı bile seni sordu. 📶",
  ],
  lastClass: [
    "Bee, günün son dersi. Final boss geldi. 🎮",
    "Bee, son ders! Bitiş çizgisi göründü. 🏁",
    "Bee, son raunt. Sonra özgürsün.",
    "Bee, bugünün son durağı. Kaçırma.",
    "Bee, son ders, son efor. Sonra dizi. 📺",
    "Bee, bu bitince akşam tamamen senin.",
    "Bee, jenerikten önceki son sahne bu.",
    "Bee, bir ders daha ve gün kapanıyor.",
    "Bee, son dersi alırsan bugün tam puan.",
    "Bee, eve dönüş biletin bu derste. 🎟️",
    "Bee, günün son bölümü yükleniyor.",
    "Bee, son ders. Sonra kendine bir ödül al. 🧋",
    "Bee, son düzlük. Hızlan.",
    "Bee, son ders geldi. Pes etmek yok.",
    "Bee, bugünü güzel kapat. Son ders seni bekliyor.",
  ],
  monday: [
    "Bee, pazartesi geldi. Kaçış yok, sadece ders var.",
    "Bee, yeni hafta, yeni sen. Ya da uyanık sen.",
    "Bee, pazartesi sendromu bir mazeret değil.",
    "Bee, haftanın ilk bölümü başlıyor. ▶️",
    "Bee, pazartesi: hayatın eğitim seviyesi.",
    "Bee, hafta sonu bitti. Kabullenme evresi.",
    "Bee, pazartesiyi yenersen haftayı yenersin.",
    "Bee, bugün pazartesi. Kahveni çift yap. ☕☕",
    "Bee, hafta resetlendi. Sen de resetlen.",
    "Bee, pazartesi geldi, ruh hali hâlâ yükleniyor.",
    "Bee, haftanın ilk yoklaması seni bekliyor.",
    "Bee, pazartesiyi sevmek zorunda değilsin. Gitmek zorundasın.",
    "Bee, temiz başlangıç: sıfır devamsızlık haftası?",
    "Bee, pazartesi motivasyonu: cuma geliyor.",
    "Bee, yeni haftanın ana karakteri sensin.",
  ],
  friday: [
    "Bee, cuma geldi. Son düzlük, gaz ver. 🏎️",
    "Bee, hafta sonu kapıda ama önce dersler.",
    "Bee, cuma dersini al, hafta sonun hak etsin.",
    "Bee, enerji %20 ama bugün cuma, yeter.",
    "Bee, cuma: haftanın sezon finali. 🎬",
    "Bee, son gün. Güzel bitirelim.",
    "Bee, cuma dersleri karakter testidir.",
    "Bee, hafta sonuna son birkaç ders kaldı.",
    "Bee, bu hafta iyi gitti. Cumayı da al.",
    "Bee, cuma öğleden sonra dersi: gerçek kahramanlık. 🦸",
    "Bee, hafta sonu planını teneffüste yap.",
    "Bee, cumaya kadar dayandın. Bırakmak yok.",
    "Bee, bugün cuma. Yoklamayı kap, hafta sonuna koş. 🏃",
    "Bee, hafta biterken sen bitme.",
    "Bee, cuma vibe'ı açıldı. Önce dersler. 🎶",
  ],
  exam: [
    "Bee, sınav haftası. Ana görev: hayatta kalmak. 📚",
    "Bee, notlar seni bekliyor. Telefonu bırak.",
    "Bee, sınav haftası: kahve resmen serbest. ☕",
    "Bee, bugün çalışırsan yarınki sen teşekkür eder.",
    "Bee, son gece mucizesi bir strateji değil.",
    "Bee, slaytlar seni çağırıyor. 'Kabul et'e bas.",
    "Bee, uyku da çalışmanın parçası. 😴",
    "Bee, özet çıkar, panik değil.",
    "Bee, bu hafta biter. Sen bitme.",
    "Bee, kütüphane senin yeni üssün. 🏛️",
    "Bee, 25 dakika odak, 5 dakika mola. Tekrarla.",
    "Bee, sınav haftası boss fight. Ekipmanını kuşan. 🛡️",
    "Bee, formülleri ezberle, dramı değil.",
    "Bee, bugün bir konu bitir. Sadece bir tane.",
    "Bee, sınav çıkışı ödülün: uzun bir uyku.",
  ],
  weekly: [
    "Bee, haftalık rapor geldi. Gerilme. 📊",
    "Bee, haftanın özeti hazır. Bakalım ne yaptık?",
    "Bee, haftalık karne zamanı. 🗂️",
    "Bee, bu hafta nasıl geçti? Rakamlar konuşsun.",
    "Bee, haftanın tekrarını izliyoruz. 🎬",
    "Bee, haftalık check-up sonuçları çıktı.",
    "Bee, hafta kapandı. Skor tablosu açıldı.",
    "Bee, bu haftanın istatistikleri sızdırıldı. 🕵️",
    "Bee, haftalık yolculuğunun özeti burada.",
    "Bee, haftanın recap'i yayında.",
    "Bee, haftayı kapattık. İşte durum.",
    "Bee, dürüst ama sevgi dolu haftalık değerlendirme.",
    "Bee, bu hafta da geçti. Peki sen?",
    "Bee, haftanın veri analizi tamam. 📈",
    "Bee, yeni haftadan önce kısa bir bakış.",
  ],
  success: [
    "Bee, seri devam ediyor! 🔥",
    "Bee, akademik efsane modu açıldı.",
    "Bee, bu katılım oranı müzelik. 🏛️",
    "Bee, hoca seni örnek öğrenci ilan etsin.",
    "Bee, bu seriye saygı. 🏆",
    "Bee, katılımda boss seviyesi. 👑",
    "Bee, bu tutarlılık CV'ye yazılmalı.",
    "Bee, devamsızlık nedir unuttun galiba.",
    "Bee, bu sezonun MVP'si sensin.",
    "Bee, rozet kazandın. Hayali ama gerçek. 🥇",
    "Bee, akademik glow up tamamlandı. ✨",
    "Bee, bu seri efsaneler arasına girdi.",
    "Bee, yoklama listesi seni ezbere biliyor.",
    "Bee, sen bu işi çözdün. 🧠",
    "Bee, durdurulamaz modda ilerliyorsun. 🚀",
  ],
  eventTomorrow: [
    "Bee, yarın büyük gün. Bu akşam bir tekrar yeter.",
    "Bee, yarın sınav var. Erken yat, kahveyi abartma.",
    "Bee, takvim yarını işaretledi. Hazırlık zamanı.",
    "Bee, yarın kendini göstereceksin. Notlar masaya.",
    "Bee, son tekrar gecesi. Dizi bekleyebilir.",
    "Bee, yarın için hatırlatma: sen hazırsın, biraz daha hazır ol.",
  ],
  eventToday: [
    "Bee, bugün o gün. Derin nefes, sakin kafa.",
    "Bee, bugün sınav günü. Kalemi unutma.",
    "Bee, bugün teslim var. Son kontrol senden.",
    "Bee, hazırsın. Git ve kovanı gururlandır.",
    "Bee, bugün işaretli gün. Başarılar şimdiden.",
  ],
};

/**
 * Havuzdan rastgele bir mesaj seçer; son kullanılanları (recent) atlar.
 * recent: bu kullanıcıya bu kategoride en son gönderilen mesaj sıra numaraları.
 */
export function pickIndex(kind: NotifyKind, recent: number[] = []): number {
  const pool = MESSAGES[kind];
  const avoid = new Set(recent.slice(0, Math.max(0, pool.length - 1)));
  const candidates = pool.map((_, i) => i).filter((i) => !avoid.has(i));
  const list = candidates.length ? candidates : pool.map((_, i) => i);
  return list[Math.floor(Math.random() * list.length)];
}

export function messageAt(kind: NotifyKind, index: number) {
  const pool = MESSAGES[kind];
  return pool[((index % pool.length) + pool.length) % pool.length];
}

/** Başarı serisi eşikleri: bu sayılara ulaşınca "akademik başarı" mesajı gider. */
export function isStreakMilestone(n: number) {
  return n === 3 || n === 5 || (n >= 10 && n % 5 === 0);
}
