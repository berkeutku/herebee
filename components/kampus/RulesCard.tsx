import { Ban, Camera, EyeOff, Flag, ShieldCheck } from "lucide-react";
import { acceptRules } from "@/app/panel/kampus/actions";
import { ICON } from "@/lib/ui";
import BeeMascot from "../BeeMascot";

const RULES = [
  { Icon: ShieldCheck, text: "Kimseye hakaret etme, kimseyi hedef gösterme. Hocalar da buna dahil." },
  { Icon: EyeOff, text: "Kişisel bilgi yok: telefon, adres, başkasının fotoğrafı ya da özel hayatı." },
  { Icon: Ban, text: "Küfür, nefret söylemi, spam ve reklam paylaşma." },
  {
    Icon: Camera,
    text: "Fotoğrafta izni olmayan kimse görünmesin; uygunsuz, şiddet içeren ya da başkasına ait görüntü paylaşma.",
  },
  {
    Icon: Flag,
    text: "Kurallara aykırı bir gönderi görürsen şikâyet et. Üç şikâyet alan gönderi incelenene kadar gizlenir.",
  },
];

/** Kampüs'e ilk girişte kurallar: kabul etmeden yazılamaz */
export default function RulesCard({ university }: { university: string }) {
  return (
    <section className="card card-raised mx-auto max-w-2xl p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <BeeMascot mood="happy" size={72} animated={false} className="shrink-0" />
        <div>
          <h2 className="font-display text-[24px] leading-tight font-bold text-ink">Kovanın kuralları</h2>
          <p className="mt-1 text-[14px] text-muted">
            Kampüs&apos;te paylaştıklarını {university} seçen herkes görür. Kullanıcı adınla görünürsün.
          </p>
        </div>
      </div>
      <ul className="mt-6 space-y-3.5">
        {RULES.map(({ Icon, text }) => (
          <li key={text} className="flex gap-3 text-[15px] text-ink">
            <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-bee-50 text-bee-600 dark:text-bee-700">
              <Icon size={16} {...ICON} />
            </span>
            <span className="pt-1">{text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 rounded-[14px] bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted">
        Kurallara uymayan gönderiler silinir, tekrarlayan hesaplar Kampüs&apos;te yazamaz. Hukuka aykırı içerik
        bildirildiğinde kaldırılır. Okulun gerçekten seçtiğin üniversite olduğu doğrulanmaz.
      </p>
      <form action={acceptRules} className="mt-6">
        <button className="btn btn-primary btn-lg w-full sm:w-auto">Kuralları kabul ediyorum</button>
      </form>
    </section>
  );
}
