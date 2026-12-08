import ImportWizard from "@/components/import/ImportWizard";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { loadCourses } from "@/lib/data";
import { gradeOfProfile } from "@/lib/import/core";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Programı içe aktar" };

export default async function ImportPage() {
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
    slots: c.hb_slots.map((s) => ({ weekday: s.weekday, start: s.start_time.slice(0, 5), end: s.end_time.slice(0, 5) })),
  }));

  return (
    <div>
      <PageHeader
        title="Programı içe aktar"
        description="Ders programının görselini, PDF'ini veya Excel dosyasını yükle; dersleri senin için çıkaralım."
        back={{ href: "/panel/program", label: "Program" }}
      />
      <ImportWizard existing={existing} profileGrade={gradeOfProfile(String(user?.user_metadata?.grade ?? ""))} />
    </div>
  );
}
