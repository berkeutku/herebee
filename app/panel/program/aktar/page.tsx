import ImportWizard from "@/components/import/ImportWizard";
import { CircleCheck } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { loadCourses } from "@/lib/data";
import { ClassProgramCard } from "@/components/ClassNotices";
import { gradeOfProfile } from "@/lib/import/core";
import { classKey, findClassProgram } from "@/lib/shared-program";
import { getUser } from "@/lib/supabase/server";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Programı içe aktar" };

export default async function ImportPage({ searchParams }: PageProps<"/panel/program/aktar">) {
  const { sinif } = await searchParams;
  const { supabase, user } = await getUser();
  let courses;
  try {
    courses = await loadCourses(supabase);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }
  const existing = courses.map((c) => ({
    id: c.id,
    name: c.name,
    slots: c.hb_slots.map((s) => ({
      weekday: s.weekday,
      start: s.start_time.slice(0, 5),
      end: s.end_time.slice(0, 5),
    })),
  }));

  const meta = user?.user_metadata ?? {};
  const classProgram = courses.length === 0 ? await findClassProgram(meta, user?.id).catch(() => null) : null;
  // Paylaşım yalnızca okul bilgileri tamamsa mümkün
  const shareLabel = classKey(meta) ? [meta.department, meta.grade].filter(Boolean).join(" · ") : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programı içe aktar"
        description="Ders programının görselini, PDF'ini veya Excel dosyasını yükle; dersleri senin için çıkaralım."
        back={{ href: "/panel/program", label: "Program" }}
        bee={{
          mood: "happy",
          say: "Fotoğrafı ver, dersleri ben ayıklayayım. Kaydetmeden önce sen kontrol edersin.",
        }}
      />
      {sinif === "bildirildi" && (
        <p className="alert alert-ok" role="status">
          <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
          Teşekkürler Bee, bildirdin. Kendi programını aşağıdan aktarabilirsin.
        </p>
      )}
      {classProgram && shareLabel && <ClassProgramCard program={classProgram} classLabel={shareLabel} from="aktar" />}
      <ImportWizard
        existing={existing}
        profileGrade={gradeOfProfile(String(meta.grade ?? ""))}
        shareLabel={shareLabel}
      />
    </div>
  );
}
