import Link from "next/link";
import { notFound } from "next/navigation";
import CourseForm from "@/components/CourseForm";
import DeleteCourseButton from "@/components/DeleteCourseButton";
import { getUser } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";

export const metadata = { title: "Dersi düzenle" };

export default async function EditCoursePage({ params }: PageProps<"/panel/program/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase } = await getUser();
  const { data } = await supabase
    .from("hb_courses")
    .select("id, name, code, color, absence_limit, created_at, hb_slots(id, course_id, weekday, start_time, end_time, room)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const course = data as Course;
  course.hb_slots.sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));

  return (
    <div className="space-y-6">
      <Link href="/panel/program" className="text-sm font-bold text-bee-600 hover:underline">
        ← Programa dön
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-bee-800">{course.name}</h1>
        <DeleteCourseButton id={course.id} />
      </div>
      <CourseForm course={course} />
    </div>
  );
}
