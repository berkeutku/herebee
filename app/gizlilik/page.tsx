import Link from "next/link";
import Logo from "@/components/Logo";
import { SUPPORT_EMAIL } from "@/lib/site";

export const metadata = { title: "Gizlilik ve Aydınlatma Metni" };

const UPDATED = "24 Aralık 2026";

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-display text-lg font-bold text-ink">{children}</h2>;
}

export default function PrivacyPage() {
  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Logo />
          <Link href="/giris" className="btn btn-ghost btn-sm">
            Giriş yap
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 py-10 text-[15px] leading-relaxed text-muted [&_b]:text-ink [&_li]:mt-1.5 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <p className="eyebrow">Son güncelleme: {UPDATED}</p>
        <h1 className="mt-2 font-display text-[28px] leading-tight font-bold text-ink">Gizlilik ve Aydınlatma Metni</h1>
        <p className="mt-4">
          HEREBEE, üniversite öğrencilerinin ders programını ve devamsızlığını takip etmesine yardım eden ücretsiz bir
          uygulamadır. Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında hangi verileri, neden
          ve nasıl işlediğimizi sade bir dille anlatır.
        </p>

        <H>Veri sorumlusu</H>
        <p className="mt-3">
          HEREBEE, <b>Berke Utku</b> tarafından geliştirilen bağımsız bir öğrenci projesidir. Sorularını ve taleplerini{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-bee-700 underline underline-offset-2">
            {SUPPORT_EMAIL}
          </a>{" "}
          adresine e-posta ile iletebilirsin.
        </p>

        <H>Topladığımız veriler</H>
        <ul>
          <li>
            <b>Hesap:</b> kullanıcı adın ve şifren. Şifre okunamaz biçimde (şifrelenmiş özet olarak) saklanır; biz dahil
            kimse göremez.
          </li>
          <li>
            <b>Okul bilgileri:</b> üniversite, bölüm ve sınıf.
          </li>
          <li>
            <b>Ders programı:</b> ders adları, kodları, gün ve saatler, derslikler, öğretim elemanı adı (girdiysen) ve
            devamsızlık hakları.
          </li>
          <li>
            <b>Yoklama cevapların:</b> hangi derse “gittim”, “gitmedim” ya da “ders yapılmadı” dediğin.
          </li>
          <li>
            <b>Bildirim bilgileri:</b> bildirim tercihlerin, tarayıcının sana bildirim ulaştırmak için verdiği abonelik
            adresi ve aynı bildirimin iki kez gitmemesi için tutulan gönderim kaydı.
          </li>
          <li>
            <b>Kurtarma kodu:</b> kodun kendisi değil, yalnızca doğrulamaya yarayan şifrelenmiş özeti.
          </li>
          <li>
            <b>Sınıf programı paylaşımı:</b> programını aktarırken “Sınıf arkadaşlarımla paylaş” seçili kalırsa ders
            adları, kodları, gün-saatler, derslikler ve öğretim elemanı adları; aynı üniversite, bölüm ve sınıftaki
            öğrencilere hazır program olarak önerilir. Paylaşan kişinin adı ya da kullanıcı adı gösterilmez. İşareti
            kaldırırsan paylaşılmaz.
          </li>
          <li>
            <b>Kampüs:</b> Kampüs&apos;te paylaştığın yazılar ve yanıtlar; kullanıcı adın, üniversiten ve bölümünle
            birlikte, profilinde aynı üniversiteyi seçmiş öğrencilere gösterilir. Beğenilerin ve şikâyetlerin de
            kaydedilir (şikâyet edenin kim olduğu gönderi sahibine gösterilmez). Gönderilerini istediğin an
            silebilirsin; hesabını silersen hepsi silinir.
          </li>
          <li>
            <b>Kampüs fotoğrafları:</b> bir gönderiye fotoğraf eklersen fotoğraf önce telefonunda küçültülür ve içindeki
            konum, cihaz ve tarih bilgileri silinir; sonra gönderiyle birlikte saklanır ve gönderiyi görebilen herkes
            görebilir. Gönderiyi ya da hesabını silince fotoğraf da silinir.
          </li>
          <li>
            <b>Boşluk:</b> ders programındaki boş saatler, aynı üniversitedeki kaç kişinin o saatte boş olduğunu saymak
            için kullanılır. Kimin boş olduğu kimseye gösterilmez, yalnızca sayı görünür. Bir masa açarsan ya da masaya
            oturursan kullanıcı adını yalnızca o masadakiler görür. Masa sohbeti boşluk bitince silinir; kimlerin aynı
            masada oturduğu, buluşma sonrası şikâyet edilebilsin diye 24 saat daha tutulur. Birini şikâyet edersen
            masadaki son mesajların bir kopyası, moderatör şikâyeti kapatana kadar saklanır. Engellediğin kişiler, sen
            engeli kaldırana kadar kaydedilir.
          </li>
          <li>
            <b>Davet:</b> bir arkadaşının davet bağlantısıyla kayıt olursan hesabına onun kullanıcı adı yazılır. Davet
            edenin hesabında yalnızca kaç kişinin geldiği sayılır; gelenlerin kim olduğu ona gösterilmez. Kendi davet
            bağlantını paylaşırsan, bağlantıyı açan kişi kullanıcı adını, üniversiteni ve bölümünü görür.
          </li>
          <li>
            <b>Öneri ve hata bildirimleri:</b> Profil sayfasından gönderdiğin mesaj, mesajın türü, hangi sayfadan
            gönderdiğin ve tarayıcı bilgisi (hatayı bulabilmemiz için).
          </li>
        </ul>
        <p className="mt-3">
          <b>Toplamadıklarımız:</b> e-posta, telefon numarası, gerçek adın, konumun, rehberin. Ders programı aktarırken
          yüklediğin fotoğraf, PDF ve Excel dosyaları <b>telefonunda okunur ve sunucumuza gönderilmez</b>; yalnızca
          önizlemede onayladığın dersler kaydedilir.
        </p>

        <H>Kampüs kuralları ve içerik kaldırma</H>
        <p className="mt-3">
          Kampüs&apos;te paylaşılanların sorumluluğu paylaşan kullanıcıya aittir. Hakaret, kişisel bilgi, nefret
          söylemi, spam ve hukuka aykırı içerik yasaktır. Bu tür bir gönderiyi uygulamadaki <b>Şikâyet et</b>{" "}
          seçeneğiyle ya da yukarıdaki e-posta adresiyle bildirebilirsin; incelenip kaldırılır. Üç şikâyet alan gönderi,
          inceleme bitene kadar otomatik olarak gizlenir. Kuralları tekrar tekrar ihlal eden hesaplar Kampüs&apos;te
          yazamaz. Üniversite seçimi doğrulanmaz; bir gönderiyi yazanın gerçekten o okulun öğrencisi olduğunu garanti
          etmeyiz.
        </p>

        <H>Neden işliyoruz</H>
        <p className="mt-3">
          Verileri yalnızca uygulamanın çalışması için işliyoruz: hesabını açmak, programını göstermek, ders saatinde
          bildirim göndermek ve devamsızlığını hesaplamak. Hukuki sebep, kullandığın hizmetin sunulmasıdır (KVKK m.
          5/2-c). Verilerini satmıyor, reklam için kullanmıyor, başkalarıyla paylaşmıyoruz. Tek istisna, senin seçtiğin
          ve adın olmadan yapılan sınıf programı paylaşımıdır.
        </p>

        <H>Hizmet sağlayıcılar ve yurt dışına aktarım</H>
        <ul>
          <li>
            <b>Supabase:</b> veritabanı ve giriş sistemi; verilerin burada saklanır.
          </li>
          <li>
            <b>Vercel:</b> sitenin çalıştığı sunucular ve çerezsiz, anonim ziyaret istatistiği (kaç sayfa görüntülendiği
            gibi toplu sayılar; seni tanımlayan bilgi içermez).
          </li>
          <li>
            <b>Tarayıcı bildirim servisleri</b> (Apple, Google, Mozilla): bildirimin telefonuna ulaşması için ders adı,
            saat ve derslik gibi bildirim içeriği bu servislerden geçer.
          </li>
        </ul>
        <p className="mt-3">
          Bu hizmetlerin sunucuları Türkiye dışında bulunabilir; bu nedenle verilerin yurt dışına aktarılmış olur.
        </p>

        <H>Çerezler ve cihazında saklananlar</H>
        <p className="mt-3">
          Yalnızca giriş yaptığını hatırlamak için zorunlu bir oturum çerezi kullanıyoruz. Gece/gündüz tema tercihin
          telefonunda saklanır. Reklam ya da takip çerezi kullanmıyoruz.
        </p>

        <H>Ne kadar saklıyoruz</H>
        <p className="mt-3">
          Verilerin hesabın açık kaldığı sürece saklanır. Profil sayfasındaki <b>Hesabı sil</b> ile hesabını ve tüm
          kayıtlarını istediğin an kalıcı olarak silebilirsin. Silinen veriler, hizmet sağlayıcıların yedekleme süreleri
          dolduğunda yedeklerden de kalkar.
        </p>

        <H>Hakların</H>
        <p className="mt-3">KVKK’nın 11. maddesine göre şunları isteyebilirsin:</p>
        <ul>
          <li>Verilerinin işlenip işlenmediğini ve hangi amaçla işlendiğini öğrenmek,</li>
          <li>Yanlış veya eksik verilerin düzeltilmesini, verilerinin silinmesini istemek,</li>
          <li>Verilerinin aktarıldığı üçüncü kişileri öğrenmek,</li>
          <li>İşlemeye itiraz etmek ve kanuna aykırı işleme nedeniyle zararının giderilmesini talep etmek.</li>
        </ul>
        <p className="mt-3">
          Bilgilerinin çoğunu uygulama içinden kendin görebilir, düzeltebilir ve silebilirsin. Profil sayfasındaki{" "}
          <b>Verilerimi indir</b> ile hakkında tutulan her şeyi tek dosya olarak alabilirsin. Diğer talepler için
          yukarıdaki e-posta adresine yazabilirsin.
        </p>

        <p className="mt-12 text-sm">
          <Link href="/" className="font-semibold text-bee-700 hover:text-bee-800">
            ← Ana sayfaya dön
          </Link>
        </p>
      </main>
    </div>
  );
}
