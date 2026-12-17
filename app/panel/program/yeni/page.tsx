import CourseForm from "@/components/CourseForm";
import PageHeader from "@/components/PageHeader";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Ders ekle" };

export default async function NewCoursePage() {
  const { supabase } = await getUser();
  const { count } = await supabase.from("hb_courses").select("id", { count: "exact", head: true });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Yeni ders"
        description="Dersi bir kez ekle, ders saatinde yoklamanı biz soralım."
        back={{ href: "/panel/program", label: "Program" }}
        bee={{
          mood: "cool",
          say: "Yeni ders mi? Saatini yaz, gerisini ben hatırlarım.",
        }}
      />
      <div className="mx-auto max-w-3xl">
        <CourseForm index={count ?? 0} />
      </div>
    </div>
  );
}
