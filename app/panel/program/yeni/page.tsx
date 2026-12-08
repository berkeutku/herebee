import Link from "next/link";
import CourseForm from "@/components/CourseForm";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Ders ekle" };

export default async function NewCoursePage() {
  const { supabase } = await getUser();
  const { count } = await supabase.from("hb_courses").select("id", { count: "exact", head: true });

  return (
    <div className="space-y-6">
      <Link href="/panel/program" className="text-sm font-bold text-bee-600 hover:underline">
        ← Programa dön
      </Link>
      <h1 className="font-display text-3xl font-bold text-bee-800">Yeni ders ekle 🐝</h1>
      <CourseForm index={count ?? 0} />
    </div>
  );
}
