import Link from "next/link";
import ExamImport from "@/components/import/ExamImport";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { loadCourses } from "@/lib/data";
import { classKey } from "@/lib/events";
import { getUser } from "@/lib/supabase/server";
import { istanbulParts } from "@/lib/time";

export const metadata = { title: "Sınav programını içe aktar" };

export default async function ExamImportPage() {
  const { supabase, user } = await getUser();
  if (!user) return null;
  let courses;
  try {
    courses = await loadCourses(supabase);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const shareLabel = classKey(meta) ? [meta.department, meta.grade].filter(Boolean).join(" · ") : null;
  // Aynı ad iki kez eklenmişse bir kez aranır
  const list = [...new Map(courses.map((c) => [c.name, { name: c.name, code: c.code }])).values()];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sınav programını içe aktar"
        description="Vize, final ya da bütünleme programını yükle; derslerinin sınavlarını takvimine ekleyelim."
        back={{ href: "/panel/program/takvim", label: "Sınav ve ödevler" }}
        bee={{
          mood: "happy",
          say: "Programı ver, senin derslerini ayıklayayım. Sonra her sınavdan önce hatırlatırım.",
        }}
      />
      {list.length === 0 ? (
        <section className="card card-pad">
          <h2 className="h-card">Önce ders programın lazım</h2>
          <p className="mt-1 text-sm text-muted">
            Sınav programında hangi dersleri arayacağımı programından öğreniyorum. Derslerini ekle, sonra buraya dön.
          </p>
          <Link href="/panel/program/aktar" className="btn btn-primary mt-4">
            Ders programını ekle
          </Link>
        </section>
      ) : (
        <ExamImport courses={list} today={istanbulParts().date} shareLabel={shareLabel} />
      )}
    </div>
  );
}
