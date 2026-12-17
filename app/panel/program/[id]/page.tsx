import { notFound } from "next/navigation";
import CourseForm from "@/components/CourseForm";
import DeleteCourseButton from "@/components/DeleteCourseButton";
import PageHeader from "@/components/PageHeader";
import { getUser } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";

export const metadata = { title: "Dersi düzenle" };

export default async function EditCoursePage({ params }: PageProps<"/panel/program/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase } = await getUser();
  const { data } = await supabase
    .from("hb_courses")
    .select(
      "id, name, code, color, absence_limit, created_at, hb_slots(id, course_id, weekday, start_time, end_time, room)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const course = data as Course;
  course.hb_slots.sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));

  return (
    <div className="space-y-6">
      <PageHeader
        title={course.name}
        description="Ders bilgilerini ve saatlerini düzenle."
        back={{ href: "/panel/program", label: "Program" }}
        actions={<DeleteCourseButton id={course.id} />}
      />
      <div className="mx-auto max-w-3xl">
        <CourseForm course={course} />
      </div>
    </div>
  );
}
